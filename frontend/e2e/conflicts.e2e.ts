import type { Page } from '@playwright/test'
import { expect, expectNoHorizontalOverflow, test } from './fixtures'

type Meeting = { isoWeekday: number; start: string; end: string }

// 시연 데이터에는 겹치는 수업이 없어서 이 파일의 시나리오에서만 일부 배치의 시간을 바꾼다.
// 형식이 바뀌어 바꿀 수 없으면 조용히 통과하지 않도록 오류를 낸다.
async function overrideMeetings(page: Page, changes: Record<string, Meeting[]>) {
  await page.route(/\/src\/data\/timetable\.demo\.json/, async (route) => {
    const response = await route.fetch()
    let body = await response.text()
    for (const [placementId, meetings] of Object.entries(changes)) {
      const at = body.indexOf(`"id":"${placementId}"`)
      const start = body.indexOf('"meetings":[', at)
      const end = body.indexOf(']', start)
      if (at < 0 || start < 0 || end < 0)
        throw new Error(`${placementId}의 수업 시간을 찾을 수 없어요.`)
      body = body.slice(0, start) + `"meetings":${JSON.stringify(meetings)}` + body.slice(end + 1)
    }
    await route.fulfill({ response, body })
  })
}

test('수업 시간이 겹치면 과목 추가와 시간표에서 안내하고 담기는 막지 않는다', async ({ page }) => {
  // 분류의 이해(2-1)를 지식의 세계(월·수 09:00–10:30)와 겹치게 한다.
  await overrideMeetings(page, {
    '2-1-RM005': [{ isoWeekday: 1, start: '09:30', end: '11:00' }],
  })
  await page.goto('/roadmap/courses?term=2-1')
  await expect(page.getByText('시간 겹침 · 지식의 세계(월 09:30)')).toBeVisible()
  await page.getByRole('checkbox', { name: '분류의 이해', exact: true }).check()
  await page.getByRole('button', { name: '1과목 추가하기' }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=2-1/)

  await page.goto('/timetable')
  const notice = page.getByRole('status').filter({ hasText: '수업 시간이 겹쳐요' })
  await expect(notice).toContainText('월 09:30–10:30')
  await expect(notice).toContainText('지식의 세계')
  await expect(notice).toContainText('분류의 이해')
  await expect(
    page.getByRole('button', { name: '분류의 이해 월요일 09:30–11:00 · 시간 겹침' }),
  ).toBeVisible()
  // 실제로 겹친 월요일 수업만 표시하고 수요일 수업은 그대로 둔다.
  await expect(
    page.getByRole('button', { name: '지식의 세계 월요일 09:00–10:30 · 시간 겹침' }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: '지식의 세계 수요일 09:00–10:30', exact: true }),
  ).toBeVisible()
  await expectNoHorizontalOverflow(page)

  // 블록이 포개져 가려져도 안내의 과목명으로 상세를 열 수 있다.
  await notice.getByRole('button', { name: '지식의 세계' }).click()
  await expect(page.getByRole('dialog')).toContainText('지식의 세계')
})

test('학기를 옮길 때 도착 학기의 수업과 겹치면 안내하고 이동은 막지 않는다', async ({ page }) => {
  // 데이터마이닝(3-1)을 확률및통계 3-1 배치(월·수 09:00–10:30)와 겹치게 한다.
  await overrideMeetings(page, {
    '3-1-RM019': [{ isoWeekday: 1, start: '10:00', end: '11:30' }],
  })
  await page.goto('/roadmap/courses?term=2-1')
  await page.getByRole('checkbox', { name: '확률및통계', exact: true }).check()
  await page.getByRole('button', { name: '1과목 추가하기' }).click()
  await page.getByRole('button', { name: '확률및통계 상세 보기' }).click()
  await page
    .getByRole('dialog', { name: '과목 상세' })
    .getByRole('link', { name: '학기 변경' })
    .click()

  await expect(page).toHaveURL(/\/roadmap\/move\//)
  const option = page.getByRole('button', { name: /3학년 1학기/ })
  await expect(option).toContainText('시간 겹침 · 데이터마이닝(월 10:00)')
  await option.click()
  await page.getByRole('button', { name: '학기 변경하기' }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=3-1/)
  await expect(page.getByRole('button', { name: '확률및통계 상세 보기' })).toBeVisible()
})
