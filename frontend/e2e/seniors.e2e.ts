import { expect, expectNoHorizontalOverflow, test } from './fixtures'

// 세 선배의 이름·조언과 그 선배에게만 있는 활동(seniors.demo.json)
const seniors = [
  {
    id: 'S01',
    name: '공공기관 데이터·정보 관리',
    advice: 'SQLD는 2학년 때 따두는 걸 추천해요.',
    activity: '공공기관 IPP 현장실습',
  },
  {
    id: 'S02',
    name: '도서관 시스템 개발',
    advice: '1학년 때 컴퓨터프로그래밍 B0 이상을 꼭 챙기세요.',
    activity: '도서관시스템 기업 인턴',
  },
  {
    id: 'S03',
    name: '데이터 분석가',
    advice: '통계와 선형대수를 미리 배워 둔 게 데이터마이닝 수업을 들을 때 큰 도움이 됐어요.',
    activity: '취업 캠프 참여',
  },
]

for (const senior of seniors) {
  const others = seniors.filter((row) => row !== senior)

  test(`${senior.id} 선배는 상세와 내 계획과 비교하기가 자기 데이터로 열린다`, async ({ page }) => {
    await page.goto('/seniors')
    await expect(page.getByText('내가 고른 두 트랙을 공부한 선배 3명')).toBeVisible()
    await page.getByRole('link', { name: new RegExp(senior.name) }).click()

    await expect(page).toHaveURL(new RegExp(`/seniors/${senior.id}$`))
    await expect(page.getByText(senior.name, { exact: true })).toBeVisible()
    await expect(page.getByText(senior.advice)).toBeVisible()
    await expect(page.getByText(senior.activity, { exact: true })).toBeVisible()
    for (const other of others) {
      await expect(page.getByText(other.advice)).toHaveCount(0)
      await expect(page.getByText(other.activity, { exact: true })).toHaveCount(0)
    }
    await expectNoHorizontalOverflow(page)

    await page.getByRole('link', { name: '내 계획과 비교하기' }).click()
    await expect(page).toHaveURL(new RegExp(`/seniors/${senior.id}/import$`))
    await expect(page.getByRole('heading', { name: '내 계획과 비교' })).toBeVisible()
    await expect(page.getByText(senior.name, { exact: true })).toBeVisible()

    await page.getByRole('button', { name: '전체 과목·활동 보기' }).click()
    await expect(page.getByRole('heading', { name: '내 계획에 무엇을 더할까요?' })).toBeVisible()
    await expect(page.getByText(senior.name, { exact: true })).toBeVisible()
    await expect(page.getByRole('checkbox', { name: senior.activity })).toBeEnabled()
    for (const other of others) {
      await expect(page.getByRole('checkbox', { name: other.activity })).toHaveCount(0)
    }
    await expectNoHorizontalOverflow(page)
  })
}
