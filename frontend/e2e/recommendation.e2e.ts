import type { Page } from '@playwright/test'
import { expect, expectNoHorizontalOverflow, expectTouchTargets, test } from './fixtures'

async function recommend(page: Page, keywords: string[]) {
  await page.goto('/start')
  await page.getByRole('button', { name: /아직 고민 중이에요/ }).click()
  for (const keyword of keywords) {
    await page.getByRole('button', { name: keyword, exact: true }).click()
  }
  await page.getByRole('button', { name: '내게 맞는 트랙 보기' }).click()
  await expect(page).toHaveURL(/step=result/)
}

async function savedTracks(page: Page) {
  const raw = await page.evaluate(() => localStorage.getItem('roadmate:demo:v2'))
  return JSON.parse(raw ?? '{}').saved?.tracks
}

const compare = (page: Page) => page.getByRole('link', { name: /내 계획과 비교하기/ })

test('데이터·공공기관·도서관은 지식정보문화+빅데이터를 추천하고 맞춤 선배는 S01이다', async ({
  page,
}) => {
  await recommend(page, ['데이터', '공공기관', '도서관'])
  const best = page.getByRole('region', { name: '가장 잘 맞는 조합' })
  await expect(best.getByRole('heading', { name: '지식정보문화 + 빅데이터' })).toBeVisible()
  await expect(best).toContainText('연결 점수 3점')
  await expect(best).toContainText('지식정보문화 2개 연결')
  await expect(best).toContainText('공공기관 → 공공 정보 정리')
  await expect(best).toContainText('도서관 → 자료 분류·찾기')
  await expect(best).toContainText('빅데이터 1개 연결')
  await expect(best).toContainText('데이터 → 데이터 해석')
  await expect(page.getByRole('region', { name: '가장 잘 맞지만 시연 준비 중' })).toHaveCount(0)
  // 문학문화콘텐츠에 이어진 키워드가 없어 다른 조합을 권하지 않는다.
  await expect(page.getByRole('list', { name: '시연 준비 중인 조합' })).toHaveCount(0)
  await expectNoHorizontalOverflow(page)

  await page.getByRole('button', { name: '임시 로드맵 만들기' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)
  await expect(compare(page)).toHaveAttribute('href', '/seniors/S01/import')
  await expect(compare(page)).toContainText('공공기관 데이터·정보 관리')
  await expect(compare(page)).toContainText('관심 분야 겹침 · 데이터·공공기관')
})

test('콘텐츠·기획·교육은 문학문화콘텐츠 조합을 준비 중으로 보여 주고 체험 가능한 조합을 따로 안내한다', async ({
  page,
}) => {
  await recommend(page, ['콘텐츠', '기획', '교육'])
  const best = page.getByRole('region', { name: '가장 잘 맞지만 시연 준비 중' })
  await expect(best.getByText('가장 잘 맞지만 시연 준비 중')).toBeVisible()
  await expect(best.getByRole('heading', { name: '지식정보문화 + 문학문화콘텐츠' })).toBeVisible()
  await expect(best).toContainText('연결 점수 5점')
  await expect(best).toContainText('문학문화콘텐츠 2개 연결')
  await expect(best).toContainText('콘텐츠 → 문화 콘텐츠 제작')
  await expect(best).toContainText('기획 → 문화 콘텐츠 기획')
  // 고를 수 없는 조합이라 누를 수 있는 요소가 없고 흐리게 보인다.
  await expect(best.locator('button, a, input, [role="button"]')).toHaveCount(0)
  await expect(best.locator('.opacity-60')).toHaveCSS('opacity', '0.6')

  const playable = page.getByRole('region', { name: '지금 체험할 수 있는 조합' })
  await expect(page.getByRole('heading', { name: '지금 체험할 수 있는 조합' })).toBeVisible()
  await expect(playable.getByRole('heading', { name: '지식정보문화 + 빅데이터' })).toBeVisible()
  await expect(playable).toContainText('연결 점수 3점')
  await expect(playable).toContainText('빅데이터 0개 연결')
  await expect(playable).toContainText('고른 키워드와 연결된 분야가 없어요')
  await expect(playable).not.toContainText('→ 데이터')
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)

  // 빅데이터+문학문화콘텐츠는 빅데이터와 이어진 키워드가 없어 권하지 않는다.
  await expect(page.getByRole('list', { name: '시연 준비 중인 조합' })).toHaveCount(0)

  await page.getByRole('button', { name: '임시 로드맵 만들기' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)
  expect(await savedTracks(page)).toEqual(['지식정보문화', '빅데이터'])
  await expect(compare(page)).toHaveAttribute('href', '/seniors/S01/import')
  await expect(compare(page)).not.toContainText('관심 분야 겹침')
})

test('데이터·콘텐츠처럼 다른 조합에도 두 트랙이 모두 이어지면 흐린 목록으로 함께 보여 준다', async ({
  page,
}) => {
  await recommend(page, ['데이터', '콘텐츠'])
  // 2점 동점이면 지금 체험할 수 있는 조합이 먼저다.
  const best = page.getByRole('region', { name: '가장 잘 맞는 조합' })
  await expect(best.getByRole('heading', { name: '지식정보문화 + 빅데이터' })).toBeVisible()
  await expect(best).toContainText('연결 점수 2점')
  const others = page.getByRole('list', { name: '시연 준비 중인 조합' }).getByRole('listitem')
  await expect(others).toHaveCount(2)
  await expect(others.nth(0)).toContainText('지식정보문화 + 문학문화콘텐츠')
  await expect(others.nth(0)).toContainText(
    '2점 · 지식정보문화(콘텐츠) + 문학문화콘텐츠(콘텐츠) · 시연 준비 중',
  )
  await expect(others.nth(1)).toContainText(
    '2점 · 빅데이터(데이터) + 문학문화콘텐츠(콘텐츠) · 시연 준비 중',
  )
  await expect(others.nth(0)).toHaveCSS('opacity', '0.6')
  await expect(others.locator('button, a')).toHaveCount(0)
})

// 탭 간 저장값 공유는 storage.e2e.ts에서 확인한다. 여기서는 새로고침 한 번만 한다.
test('추천 선배는 새로고침 후에도 고른 키워드대로 유지된다', async ({ page }) => {
  await recommend(page, ['개발', '도서관'])
  await page.getByRole('button', { name: '임시 로드맵 만들기' }).click()
  await expect(compare(page)).toHaveAttribute('href', '/seniors/S02/import')
  await expect(compare(page)).toContainText('도서관 시스템 개발')
  await expect(compare(page)).toContainText('관심 분야 겹침 · 도서관·개발')

  await page.reload()
  await expect(compare(page)).toHaveAttribute('href', '/seniors/S02/import')
  await expect(compare(page)).toContainText('관심 분야 겹침 · 도서관·개발')
  await expect(page.getByRole('link', { name: /선배 로드맵/ })).toHaveAttribute(
    'href',
    '/seniors/S02',
  )

  // 학기별 계획의 맞춤 선배 추천도 같은 선배를 보여 준다.
  await page.getByRole('link', { name: '전체 학기 계획 보기' }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters/)
  const card = page.getByRole('link', { name: /맞춤 선배 추천/ })
  await expect(card).toHaveAttribute('href', '/seniors/S02')
  await expect(card).toContainText('도서관 시스템 개발')
  await expect(card).toContainText('관심 분야 겹침 · 도서관·개발')
})
