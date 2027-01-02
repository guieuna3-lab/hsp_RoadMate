import { expect, expectNoHorizontalOverflow, expectTouchTargets, test } from './fixtures'
import type { Page } from '@playwright/test'

const planKey = 'roadmate:demo:v2'

// 이수 기록 1과목과 졸업 후 목표를 저장한다.
async function saveRecordAndGoal(page: Page) {
  await page.goto('/credits/record/RM001')
  await page.getByRole('button', { name: '이수 기록 저장' }).click()
  await page.goto('/roadmap/goal')
  await page.getByRole('button', { name: '데이터 분석 포트폴리오 완성' }).click()
  await page.getByRole('button', { name: '목표 저장' }).click()
}

test('계획·이수 기록·목표는 localStorage에 남아 새 탭에서도 이어지고 스크롤 위치만 탭별로 둔다', async ({
  page,
  context,
}) => {
  await saveRecordAndGoal(page)

  const other = await context.newPage()
  await other.goto('/credits')
  await expect(other.getByText('등록한 교과목 3학점').first()).toBeVisible()
  await other.goto('/roadmap?view=timeline')
  await expect(other.getByText('데이터 분석 포트폴리오 완성').first()).toBeVisible()
  const keys = await other.evaluate(() => ({
    local: Object.keys(localStorage).sort(),
    session: Object.keys(sessionStorage).sort(),
  }))
  expect(keys.local).toEqual([planKey])
  expect(keys.session).toEqual(['roadmate:views:v1'])
})

test('이전 버전의 sessionStorage 계획은 한 번만 옮기고 이후에는 localStorage 값을 연다', async ({
  page,
}) => {
  await saveRecordAndGoal(page)
  await page.goto('/credits')
  // 이전 버전처럼 계획이 sessionStorage에만 있는 상태를 만든다.
  await page.evaluate((key) => {
    const raw = localStorage.getItem(key) ?? ''
    localStorage.removeItem(key)
    sessionStorage.setItem(key, raw)
  }, planKey)
  await page.reload()
  await expect(page.getByText('등록한 교과목 3학점').first()).toBeVisible()
  const moved = await page.evaluate((key) => {
    return { local: localStorage.getItem(key), session: sessionStorage.getItem(key) }
  }, planKey)
  expect(JSON.parse(moved.local ?? 'null').saved.goal).toEqual({
    name: '데이터 분석 포트폴리오 완성',
    years: 1,
  })
  expect(moved.session).toBeNull()

  // 옮긴 뒤 sessionStorage에 다른 값이 생겨도 localStorage 계획을 덮어쓰지 않는다.
  await page.evaluate((key) => {
    sessionStorage.setItem(key, JSON.stringify({ version: 2, draft: {} }))
  }, planKey)
  await page.reload()
  await expect(page.getByText('등록한 교과목 3학점').first()).toBeVisible()
})

test('형식이 깨진 저장값은 보존하고 앱은 새 계획으로 계속 동작한다', async ({ page }) => {
  await page.addInitScript((key) => {
    if (sessionStorage.getItem('e2e:seeded')) return
    localStorage.setItem(key, '{깨진 값')
    sessionStorage.setItem('e2e:seeded', '1')
  }, planKey)
  await page.goto('/roadmap/semesters?term=2-1')
  const notice = page.getByRole('alert').filter({ hasText: '이전에 저장된 계획을 읽지 못했어요.' })
  await expect(notice).toBeVisible()
  await page.getByRole('button', { name: '지식의 세계 삭제' }).click()
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeHidden()
  expect(await page.evaluate((key) => localStorage.getItem(key), planKey)).toBe('{깨진 값')
  await page.reload()
  await expect(notice).toBeVisible()
  await expect(page.getByRole('navigation', { name: '주요 메뉴' })).toBeVisible()
})

test('저장 공간이 가득 차 쓰지 못해도 안내하고 같은 탭에서 편집을 이어 간다', async ({ page }) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (key: string, value: string) {
      if (this === window.localStorage) throw new DOMException('가득 참', 'QuotaExceededError')
      return setItem.call(this, key, value)
    }
  })
  await page.goto('/roadmap/semesters?term=2-1')
  const notice = page.getByRole('alert').filter({ hasText: '계획을 저장하지 못했어요.' })
  await expect(notice).toBeVisible()
  await page.getByRole('button', { name: '지식의 세계 삭제' }).click()
  await page.getByRole('button', { name: '실행 취소' }).click()
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeVisible()
  await expectTouchTargets(page)
})

test('다른 탭에서 바꾼 계획을 따라가 이 탭의 오래된 계획으로 덮어쓰지 않는다', async ({
  page,
  context,
}) => {
  await page.goto('/roadmap/semesters?term=2-1')
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeVisible()

  const other = await context.newPage()
  await other.goto('/credits/record/RM001')
  await other.getByRole('button', { name: '이수 기록 저장' }).click()
  await expect(other).toHaveURL(/\/credits/)

  // 새로고침 없이 다른 탭의 이수 기록이 보이고, 이 탭에서 편집해도 그 기록이 남는다.
  await page.getByRole('button', { name: '지식의 세계 삭제' }).click()
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeHidden()
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null').saved,
    planKey,
  )
  expect(saved.ids).toContain('1-1-RM001')
  expect(saved.ids).not.toContain('2-1-RM007')
  await other.goto('/credits')
  await expect(other.getByText('등록한 교과목 3학점').first()).toBeVisible()
  await page
    .getByRole('navigation', { name: '주요 메뉴' })
    .getByRole('link', { name: '이수 관리' })
    .click()
  await expect(page.getByText('등록한 교과목 3학점').first()).toBeVisible()
})

test('내 정보에서 확인을 받은 뒤 시연 데이터만 지우고 첫 화면으로 이동한다', async ({
  page,
  context,
}) => {
  await saveRecordAndGoal(page)
  await page.evaluate(() => localStorage.setItem('같은 사이트의 다른 값', '유지'))
  const other = await context.newPage()
  await other.goto('/credits')
  await expect(other.getByText('등록한 교과목 3학점').first()).toBeVisible()

  await page.goto('/profile')
  const open = page.getByRole('button', { name: '처음부터 다시 시작' })
  await open.click()
  const dialog = page.getByRole('dialog', { name: '처음부터 다시 시작할까요?' })
  await expect(dialog).toContainText('되돌릴 수 없어요')
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)

  // 취소하면 아무것도 지우지 않는다.
  await dialog.getByRole('button', { name: '취소' }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/\/profile$/)
  await expect(page.getByText('등록한 교과목 3학점').first()).toBeVisible()

  await open.click()
  await dialog.getByRole('button', { name: '모두 지우고 다시 시작' }).click()
  await expect(page.getByRole('link', { name: '내 로드맵 만들기' })).toBeVisible()
  expect(new URL(page.url()).pathname).toBe('/')
  const stored = await page.evaluate((key) => {
    return {
      plan: JSON.parse(localStorage.getItem(key) ?? 'null'),
      other: localStorage.getItem('같은 사이트의 다른 값'),
    }
  }, planKey)
  expect(stored.plan?.saved).toBeUndefined()
  expect(stored.other).toBe('유지')

  // 새로 열어도 지운 계획이 돌아오지 않고, 열려 있던 다른 탭도 처음 상태를 따른다.
  await page.goto('/credits')
  await expect(page.getByText('등록한 교과목 0학점').first()).toBeVisible()
  await expect(other.getByText('등록한 교과목 0학점').first()).toBeVisible()
  await page.goto('/roadmap?view=timeline')
  await expect(page.getByText('데이터 분석 포트폴리오 완성')).toHaveCount(0)
})
