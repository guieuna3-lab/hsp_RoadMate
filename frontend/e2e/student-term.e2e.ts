import { expect, expectNoHorizontalOverflow, expectTouchTargets, test } from './fixtures'

test('온보딩에서 현재 학기를 바꾸면 다음 학기부터 계획을 만들고 새로고침해도 유지한다', async ({
  page,
}) => {
  await page.goto('/start')
  await page.getByRole('button', { name: '학기 변경' }).click()
  const sheet = page.getByRole('dialog', { name: '현재 학기 선택' })
  await expect(sheet.getByRole('button', { name: '현재 학기예요' })).toBeDisabled()
  await sheet.getByRole('button', { name: '2학년 2학기', exact: true }).click()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await sheet.getByRole('button', { name: '2학년 2학기로 변경' }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByText('2학년 2학기', { exact: true })).toBeVisible()

  await page.reload()
  await expect(page.getByText('2학년 2학기', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: /정해 둔 트랙이 있어요/ }).click()
  await page.getByRole('button', { name: /^지식정보문화트랙/ }).click()
  await page.getByRole('button', { name: /^빅데이터트랙/ }).click()
  await page.getByRole('button', { name: '이 조합으로 내 로드맵 만들기' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)

  await page.goto('/roadmap/semesters')
  await expect(page.getByText('전체 계획 1과목 · 3학점')).toBeVisible()
  await page.goto('/profile')
  await expect(page.getByText('2학년 2학기', { exact: true })).toBeVisible()
})

test('내 정보에서 학기를 앞당기면 이후 이수 기록 삭제를 안내하고 온보딩에도 반영한다', async ({
  page,
}) => {
  await page.goto('/credits/record/RM002?term=1-2')
  await page.getByRole('button', { name: '이수 기록 저장' }).click()
  await expect(page).toHaveURL(/\/credits\/search/)
  await expect(page.getByText('1과목 등록')).toBeVisible()

  await page.goto('/profile')
  await page.getByRole('button', { name: '변경', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: '현재 학기 선택' })
  await sheet.getByRole('button', { name: '1학년 1학기', exact: true }).click()
  await expect(sheet.getByRole('alert')).toHaveText(
    '1학년 1학기 이후의 이수 기록 1과목이 삭제돼요.',
  )
  await sheet.getByRole('button', { name: '1학년 1학기로 변경' }).click()
  await expect(page.getByText('1학년 1학기', { exact: true })).toBeVisible()

  await page.goto('/credits/search')
  await expect(page.getByText('0과목 등록')).toBeVisible()
  await page.goto('/start')
  await expect(page.getByText('1학년 1학기', { exact: true })).toBeVisible()
})
