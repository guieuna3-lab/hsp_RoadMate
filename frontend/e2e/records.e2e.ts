import { expect, expectNoHorizontalOverflow, expectTouchTargets, test } from './fixtures'

test('지난 학기 과목을 검색해 이수로 기록하고 시간표·이수 현황에 반영한 뒤 삭제한다', async ({
  page,
}) => {
  await page.goto('/credits/search')
  await page
    .getByRole('group', { name: '학기 필터' })
    .getByRole('button', { name: '1학년 1학기' })
    .click()
  await page.getByRole('searchbox', { name: '과목명 또는 학수번호' }).fill('자료')
  await expect(page.getByText('시연 과목 1개')).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await page.getByRole('link', { name: /자료구조.*추가/ }).click()

  await expect(page).toHaveURL(/\/credits\/record\/RM003\?term=1-1/)
  await expect(page.getByRole('button', { name: '1학년 1학기' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: /1학년 2학기/ })).toBeDisabled()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await page.getByRole('button', { name: '이수 기록 저장' }).click()

  await expect(page).toHaveURL(/\/credits\/search/)
  await expect(page.getByText('1과목 등록')).toBeVisible()
  await expect(page.getByRole('link', { name: /자료구조.*1학년 1학기/ })).toBeVisible()

  await page.goto('/timetable')
  await expect(page.getByText('수업 시간 기록 없음')).toBeVisible()
  await page.goto('/credits/details')
  await expect(page.getByText('등록한 교과목 3학점')).toBeVisible()

  await page.goto('/credits/record/RM003')
  await page.getByRole('button', { name: '이수 기록 삭제' }).click()
  await expect(page.getByText('자료구조 이수 기록을 삭제할까요?')).toBeVisible()
  await page.getByRole('button', { name: '삭제', exact: true }).click()
  await expect(page).toHaveURL(/\/credits\/search/)
  await expect(page.getByText('0과목 등록')).toBeVisible()
})

test('수강 계획에 있는 과목은 이수 기록으로 추가하지 않고 계획으로 안내한다', async ({ page }) => {
  await page.goto('/credits/search?q=지식의')
  await expect(page.getByText('계획에 있음')).toBeVisible()
  await expect(page.getByRole('link', { name: /지식의 세계/ })).toHaveCount(0)

  await page.goto('/credits/record/RM007')
  await expect(page.getByRole('heading', { name: '계획에 있는 과목이에요' })).toBeVisible()
  await page.getByRole('link', { name: '학기별 계획으로 이동' }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=2-1/)
})
