import { expect, expectNoHorizontalOverflow, test } from './fixtures'

test('직접 선택 경로로 두 트랙을 고르고 순서를 바꿔 임시 로드맵을 만든다', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: '내 로드맵 만들기' }).click()
  await page.getByRole('button', { name: /정해 둔 트랙이 있어요/ }).click()
  await expect(page).toHaveURL(/step=tracks/)
  await page.getByRole('button', { name: /^지식정보문화트랙/ }).click()
  await page.getByRole('button', { name: /^빅데이터트랙/ }).click()
  await expect(page.getByText('1트랙 · 지식정보문화')).toBeVisible()
  await page.getByRole('button', { name: '순서 바꾸기' }).click()
  await expect(page.getByText('1트랙 · 빅데이터')).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await page.getByRole('button', { name: '이 조합으로 내 로드맵 만들기' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)

  await page.goto('/roadmap/semesters')
  await expect(page.getByText('전체 계획 4과목 · 12학점')).toBeVisible()
})

test('관심 분야 경로로 추천을 받고 임시 로드맵을 만든다', async ({ page }) => {
  await page.goto('/start')
  await page.getByRole('button', { name: /아직 고민 중이에요/ }).click()
  // 데이터·콘텐츠는 두 문학문화콘텐츠 조합에도 두 트랙 모두 이어져 준비 중 조합이 함께 나온다.
  await page.getByRole('button', { name: /^데이터/ }).click()
  await page.getByRole('button', { name: /^콘텐츠/ }).click()
  await page.getByRole('button', { name: '내게 맞는 트랙 보기' }).click()
  await expect(page).toHaveURL(/step=result/)
  await expectNoHorizontalOverflow(page)

  // 문학문화콘텐츠 조합은 고를 수 없는 안내로 흐리게 표시하고 버튼·링크로 만들지 않는다.
  const combos = page.getByRole('list', { name: '시연 준비 중인 조합' }).getByRole('listitem')
  await expect(combos).toHaveCount(2)
  await expect(combos.nth(0)).toContainText('지식정보문화(콘텐츠) + 문학문화콘텐츠(콘텐츠)')
  await expect(combos.nth(1)).toContainText('빅데이터(데이터) + 문학문화콘텐츠(콘텐츠)')
  for (const combo of await combos.all()) {
    await expect(combo).toContainText('문학문화콘텐츠')
    await expect(combo).toContainText(/^.+2점 · .+ · 시연 준비 중$/)
    await expect(combo).toHaveCSS('opacity', '0.6')
    await expect(combo.locator('button, a, [role="button"]')).toHaveCount(0)
    await expect(combo).toHaveCSS('cursor', 'auto')
  }
  await page.getByRole('button', { name: '임시 로드맵 만들기' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)
})

// 화면에 남으면 안 되는 이전 서비스 이름. 'ROAD MATE'처럼 띄어 쓰거나 붙임표를 넣은 형태도 잡는다.
const oldName = /road[\s-]*mate|로드\s*메이트/i

// 새 세션에서 각 화면이 오류 없이 열리고 가로로 넘치지 않는지 확인한다.
const routes = [
  '/',
  '/start',
  '/start?step=tracks',
  '/roadmap',
  '/roadmap/semesters',
  '/roadmap/manage',
  '/roadmap/goal',
  '/roadmap/courses?term=2-1',
  '/roadmap/move/2-1-RM007',
  '/roadmap/activity?term=2-2',
  '/seniors',
  '/seniors/S01',
  '/seniors/S01/import',
  '/courses/RM011',
  '/timetable',
  '/timetable?senior=S01',
  '/credits',
  '/credits/search',
  '/credits/details',
  '/credits/preview',
  '/profile',
]

for (const route of routes) {
  test(`${route} 화면이 열린다`, async ({ page }) => {
    await page.goto(route)
    await expect(page).toHaveURL(new RegExp(route.replace(/[?]/g, '\\?') + '$'))
    await expect(page.locator('h1:visible, h2:visible').first()).toBeVisible()
    await expectNoHorizontalOverflow(page)
    // 화면에는 서비스 이름 대신 청사진을 표시한다. 저장 키·파일 이름은 검사하지 않는다.
    await expect(page.locator('body')).not.toContainText(oldName)
    const alts = await page
      .locator('img')
      .evaluateAll((images) => images.map((image) => image.getAttribute('alt') ?? ''))
    expect(alts.filter((alt) => oldName.test(alt))).toEqual([])
    expect(await page.title()).toBe('청사진')
  })
}

test('홈 상단에는 청사진 글자 로고를 표시한다', async ({ page }) => {
  await page.goto('/roadmap')
  await expect(page.getByRole('heading', { level: 1, name: '청사진' })).toBeVisible()
})

test('대표 로드맵 문서의 미리보기와 인쇄본 머리글에 청사진을 표시한다', async ({ page }) => {
  await page.goto('/credits/preview')
  const preview = page.locator('#root article').first()
  await expect(preview).toContainText('청사진 / HSU')
  await expect(preview).not.toContainText(oldName)

  await page.emulateMedia({ media: 'print' })
  const printed = page.locator('.print-only')
  await expect(printed).toBeVisible()
  await expect(printed).toContainText('청사진 / HSU')
  await expect(printed).not.toContainText(oldName)
})
