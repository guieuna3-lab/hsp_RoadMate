import type { Page } from '@playwright/test'
import {
  expect,
  expectNoHorizontalOverflow,
  expectTouchTargets,
  intentionalError,
  seedSession,
  test,
} from './fixtures'

test('없는 주소는 404 안내를 보여 주고 내 로드맵으로 이동할 수 있다', async ({ page }) => {
  for (const route of ['/없는-화면', '/courses/RM999']) {
    await page.goto(route)
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(encodeURI(route) + '$'))
    const bar = page.getByRole('banner')
    await expect(bar).toContainText('청사진')
    await expect(bar.getByText('404', { exact: true })).toBeVisible()
  }
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await page.getByRole('link', { name: '내 로드맵으로 이동' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)
})

test('화면 하나에서 오류가 나면 복구 화면을 보여 주고 다른 화면으로 이동하면 다시 그린다', async ({
  page,
  consoleErrors,
}) => {
  // 개발 서버의 선배 탐색 모듈만 렌더링 중 오류가 나는 코드로 바꾼다.
  await page.route(/\/src\/pages\/Seniors\.tsx/, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `export function Seniors() { throw new Error(${JSON.stringify(intentionalError)}) }`,
    }),
  )
  await page.goto('/seniors')
  const alert = page.getByRole('alert').filter({ hasText: '화면을 표시하지 못했어요' })
  await expect(alert).toBeVisible()
  await expect(alert).toContainText('저장한 계획은 그대로 있어요.')
  await expect(page.getByRole('banner')).toContainText('청사진')
  await expect(alert.getByRole('button', { name: '다시 시도' })).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  expect(consoleErrors.some((message) => message.includes(intentionalError))).toBe(true)
  consoleErrors.splice(0)

  await alert.getByRole('link', { name: '내 로드맵으로 이동' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)
  await expect(alert).toBeHidden()
  await expect(page.getByRole('navigation', { name: '주요 메뉴' })).toBeVisible()
})

// 선배 탐색 모듈을 window.__e2eBroken이 참인 동안만 오류를 내는 코드로 바꾼다.
async function breakSeniors(page: Page) {
  await page.addInitScript(() => {
    ;(window as Window & { __e2eBroken?: boolean }).__e2eBroken = true
  })
  await page.route(/\/src\/pages\/Seniors\.tsx/, (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `export function Seniors() {
        if (window.__e2eBroken) throw new Error(${JSON.stringify(intentionalError)})
        return 'E2E 복구된 선배 탐색'
      }`,
    }),
  )
}

test('다시 시도는 주소를 유지한 채 현재 화면만 다시 그린다', async ({ page }) => {
  await breakSeniors(page)
  await page.goto('/seniors?view=list')
  const alert = page.getByRole('alert').filter({ hasText: '화면을 표시하지 못했어요' })
  await expect(alert).toBeVisible()

  // 새로고침하지 않았는지 확인하려고 페이지에 표식을 남긴다.
  await page.evaluate(() => {
    const win = window as Window & { __e2eBroken?: boolean; __e2eSamePage?: boolean }
    win.__e2eBroken = false
    win.__e2eSamePage = true
  })
  await alert.getByRole('button', { name: '다시 시도' }).click()
  await expect(page.getByText('E2E 복구된 선배 탐색')).toBeVisible()
  await expect(alert).toBeHidden()
  await expect(page).toHaveURL(/\/seniors\?view=list$/)
  await expect(page.getByRole('navigation', { name: '주요 메뉴' })).toBeVisible()
  expect(
    await page.evaluate(() => (window as Window & { __e2eSamePage?: boolean }).__e2eSamePage),
  ).toBe(true)
})

test('다시 시도해도 실패하면 새로고침을 안내하고 새로고침 버튼은 앱을 다시 불러온다', async ({
  page,
}) => {
  await breakSeniors(page)
  await page.goto('/seniors')
  const alert = page.getByRole('alert')
  const retry = alert.getByRole('button', { name: '다시 시도' })
  await retry.click()
  await expect(
    alert.getByRole('heading', { name: '다시 시도해도 표시하지 못했어요' }),
  ).toBeVisible()
  await expect(alert).toContainText('새로고침해서 앱을 처음부터 다시 불러와 주세요.')
  await expect(retry).toBeHidden()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)

  // 새로고침했는지 확인하려고 표식을 남긴 뒤 새 문서가 열릴 때까지 기다린다.
  await page.evaluate(() => {
    ;(window as Window & { __e2eSamePage?: boolean }).__e2eSamePage = true
  })
  await Promise.all([
    page.waitForEvent('load'),
    alert.getByRole('button', { name: '새로고침' }).click(),
  ])
  expect(
    await page.evaluate(() => (window as Window & { __e2eSamePage?: boolean }).__e2eSamePage),
  ).toBeUndefined()
  await expect(page).toHaveURL(/\/seniors$/)
})

test('다시 시도가 실패한 뒤 다른 화면에 다녀오면 처음 안내부터 보여 준다', async ({ page }) => {
  await breakSeniors(page)
  await page.goto('/seniors')
  const alert = page.getByRole('alert')
  const retry = alert.getByRole('button', { name: '다시 시도' })
  await retry.click()
  await expect(retry).toBeHidden()

  await alert.getByRole('link', { name: '내 로드맵으로 이동' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)
  await page
    .getByRole('navigation', { name: '주요 메뉴' })
    .getByRole('link', { name: '선배 탐색' })
    .click()
  await expect(alert.getByRole('heading', { name: '화면을 표시하지 못했어요' })).toBeVisible()
  await expect(retry).toBeVisible()
})

test('저장이 차단된 브라우저에서는 메모리로 동작하고 닫은 안내는 다시 띄우지 않는다', async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, name, {
        configurable: true,
        get() {
          throw new DOMException('저장 차단', 'SecurityError')
        },
      })
    }
  })
  await page.goto('/roadmap/semesters?term=2-1')
  const notice = page.getByRole('alert').filter({ hasText: '브라우저가 저장을 막고 있어요.' })
  await expect(notice).toBeVisible()
  await expectTouchTargets(page)

  // 저장되지 않아도 편집과 실행 취소는 같은 탭에서 동작한다.
  await page.getByRole('button', { name: '지식의 세계 삭제' }).click()
  await page.getByRole('button', { name: '실행 취소' }).click()
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeVisible()

  await notice.getByRole('button', { name: '닫기' }).click()
  await expect(notice).toBeHidden()
  await page.getByRole('link', { name: '계획 항목 관리' }).first().click()
  await expect(page).toHaveURL(/\/roadmap\/manage/)
  await expect(notice).toBeHidden()
})

test('읽을 수 없는 저장값은 보존하다가 사용자가 고르면 지금 계획으로 새로 저장한다', async ({
  page,
}) => {
  const newer = { version: 3, saved: { tracks: [] }, draft: {} }
  await seedSession(page, 'roadmate:demo:v2', newer)
  await page.goto('/roadmap')
  const notice = page.getByRole('alert').filter({ hasText: '이전에 저장된 계획을 읽지 못했어요.' })
  await expect(notice).toBeVisible()
  const kept = await page.evaluate(() => localStorage.getItem('roadmate:demo:v2'))
  expect(JSON.parse(kept ?? 'null')).toEqual(newer)

  await notice.getByRole('button', { name: '지금 계획으로 새로 저장' }).click()
  await expect(notice).toBeHidden()
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('roadmate:demo:v2') ?? 'null'),
  )
  expect(saved.version).toBe(2)
  await page.reload()
  await expect(notice).toBeHidden()
})
