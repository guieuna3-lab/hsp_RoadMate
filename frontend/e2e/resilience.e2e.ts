import {
  expect,
  expectNoHorizontalOverflow,
  expectTouchTargets,
  seedSession,
  test,
} from './fixtures'

test('없는 주소는 404 안내를 보여 주고 내 로드맵으로 이동할 수 있다', async ({ page }) => {
  for (const route of ['/없는-화면', '/courses/RM999']) {
    await page.goto(route)
    await expect(page.getByRole('heading', { name: '페이지를 찾을 수 없어요' })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(encodeURI(route) + '$'))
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
      body: "export function Seniors() { throw new Error('E2E 화면 오류') }",
    }),
  )
  await page.goto('/seniors')
  const alert = page.getByRole('alert').filter({ hasText: '화면을 표시하지 못했어요' })
  await expect(alert).toBeVisible()
  await expect(alert).toContainText('저장한 계획은 그대로 있어요.')
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  expect(consoleErrors.some((message) => message.includes('E2E 화면 오류'))).toBe(true)
  consoleErrors.splice(0)

  await alert.getByRole('link', { name: '내 로드맵으로 이동' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)
  await expect(alert).toBeHidden()
  await expect(page.getByRole('navigation', { name: '주요 메뉴' })).toBeVisible()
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
