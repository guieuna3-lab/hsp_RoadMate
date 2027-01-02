import { expect, expectNoHorizontalOverflow, expectTouchTargets, test } from './fixtures'
import type { Page } from '@playwright/test'

function requiredItems(page: Page, track: string) {
  return page.getByRole('list', { name: track + ' 필수과목' }).getByRole('listitem')
}

function requiredItem(page: Page, track: string, name: string) {
  return requiredItems(page, track).filter({ hasText: name })
}

async function recordLastTerm(page: Page, query: string, name: RegExp) {
  await page.goto('/credits/search')
  await page
    .getByRole('group', { name: '학기 필터' })
    .getByRole('button', { name: '1학년 1학기' })
    .click()
  await page.getByRole('searchbox', { name: '과목명 또는 학수번호' }).fill(query)
  await page.getByRole('link', { name }).click()
  await expect(page).toHaveURL(/\/credits\/record\/RM\d+\?term=1-1/)
  await page.getByRole('button', { name: '이수 기록 저장' }).click()
  await expect(page).toHaveURL(/\/credits\/search/)
}

// 지식의 세계(2학년 1학기 계획)를 학기별 계획에서 지운다.
async function removeKnowledgeWorld(page: Page) {
  await page.goto('/roadmap/semesters?term=2-1')
  await page.getByRole('button', { name: '지식의 세계 삭제' }).click()
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeHidden()
}

test('새 계획의 남은 필수과목 버튼은 실제 계획으로 센 개수를 보이고 상세에 과목별 상태를 보여 준다', async ({
  page,
}) => {
  await page.goto('/credits')
  const knowledge = page.getByRole('link', { name: '지식정보문화 남은 필수과목 5개' })
  await expect(knowledge).toBeVisible()
  await expect(page.getByRole('link', { name: '빅데이터 남은 필수과목 4개' })).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await knowledge.click()

  await expect(page).toHaveURL(/\/credits\/details$/)
  await expect(page.getByText('이수 0 · 계획 2 · 남음 5')).toBeVisible()
  await expect(page.getByText('이수 0 · 계획 2 · 남음 4')).toBeVisible()
  await expect(requiredItems(page, '지식정보문화')).toHaveText([
    /지식의 세계\s*계획 · 2학년 1학기/,
    /서지정보의 이해\s*계획 · 2학년 2학기/,
    /지식문화경영\s*남음/,
    /도서관과 지식자원 관리\s*남음/,
    /도서관 데이터 구축 실습\s*남음/,
    /문헌정보학 캡스톤디자인\s*남음/,
    /문헌정보학 현장실습\s*2026년 미개설/,
  ])
  await expect(requiredItem(page, '빅데이터', '데이터마이닝')).toContainText('계획 · 3학년 1학기')
  await expectNoHorizontalOverflow(page)
})

test('필수과목을 계획에 담으면 그 학기로, 계획에서 지우면 남음으로 바뀐다', async ({ page }) => {
  await page.goto('/roadmap/courses?term=3-1')
  await page.getByRole('searchbox', { name: '과목명 또는 학수번호' }).fill('지식문화경영')
  await page.getByRole('checkbox', { name: '지식문화경영', exact: true }).check()
  await page.getByRole('button', { name: '1과목 추가하기' }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=3-1/)
  await page.goto('/credits/details')
  await expect(requiredItem(page, '지식정보문화', '지식문화경영')).toContainText(
    '계획 · 3학년 1학기',
  )
  await expect(page.getByText('이수 0 · 계획 3 · 남음 4')).toBeVisible()

  await removeKnowledgeWorld(page)
  await page.goto('/credits')
  await page.getByRole('link', { name: '지식정보문화 남은 필수과목 5개' }).click()
  await expect(requiredItem(page, '지식정보문화', '지식의 세계')).toContainText('남음')
  await expect(page.getByText('이수 0 · 계획 2 · 남음 5')).toBeVisible()
})

test('필수과목을 이수로 기록하면 이수 완료가 되고 기록을 지우면 남음으로 돌아간다', async ({
  page,
}) => {
  await removeKnowledgeWorld(page)
  await recordLastTerm(page, '지식의', /지식의 세계.*추가/)
  await page.goto('/credits')
  await page.getByRole('link', { name: '지식정보문화 남은 필수과목 5개' }).click()
  await expect(requiredItem(page, '지식정보문화', '지식의 세계')).toContainText('이수 완료')
  await expect(page.getByText('이수 1 · 계획 1 · 남음 5')).toBeVisible()

  await page.goto('/credits/record/RM007')
  await page.getByRole('button', { name: '이수 기록 삭제' }).click()
  await page.getByRole('button', { name: '삭제', exact: true }).click()
  await expect(page).toHaveURL(/\/credits\/search/)
  await page.goto('/credits/details')
  await expect(requiredItem(page, '지식정보문화', '지식의 세계')).toContainText('남음')
  await expect(page.getByText('이수 0 · 계획 1 · 남음 6')).toBeVisible()
})

test('트랙 순서를 바꿔도 필수과목 버튼과 목록은 각자의 트랙 아래에 표시된다', async ({ page }) => {
  await page.goto('/start?step=tracks')
  await page.getByRole('button', { name: /^지식정보문화트랙/ }).click()
  await page.getByRole('button', { name: /^빅데이터트랙/ }).click()
  await page.getByRole('button', { name: '순서 바꾸기' }).click()
  await expect(page.getByText('1트랙 · 빅데이터')).toBeVisible()
  await page.getByRole('button', { name: '이 조합으로 내 로드맵 만들기' }).click()
  await expect(page).toHaveURL(/\/roadmap$/)

  for (const path of ['/credits', '/credits/details']) {
    await page.goto(path)
    const first = page.locator('section', {
      has: page.getByRole('heading', { name: '1트랙 · 빅데이터' }),
    })
    const second = page.locator('section', {
      has: page.getByRole('heading', { name: '2트랙 · 지식정보문화' }),
    })
    if (path === '/credits') {
      await expect(first.getByRole('link', { name: '빅데이터 남은 필수과목 4개' })).toBeVisible()
      await expect(
        second.getByRole('link', { name: '지식정보문화 남은 필수과목 5개' }),
      ).toBeVisible()
    } else {
      await expect(first.getByRole('list', { name: '빅데이터 필수과목' })).toBeVisible()
      await expect(first.getByRole('list', { name: '지식정보문화 필수과목' })).toHaveCount(0)
      await expect(second.getByRole('list', { name: '지식정보문화 필수과목' })).toContainText(
        '문헌정보학 현장실습',
      )
    }
  }
})

test('학수번호가 같은 데이터마이닝과 데이터베이스를 따로 담고 따로 이수로 기록한다', async ({
  page,
}) => {
  await page.goto('/roadmap/courses?term=3-1')
  await page.getByRole('searchbox', { name: '과목명 또는 학수번호' }).fill('V022003')
  await expect(page.getByRole('heading', { name: '시연 과목 2개' })).toBeVisible()
  await page.getByRole('checkbox', { name: '데이터베이스', exact: true }).check()
  await page.getByRole('button', { name: '1과목 추가하기' }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=3-1/)
  await expect(page.getByRole('button', { name: '데이터마이닝 상세 보기' })).toBeVisible()
  await expect(page.getByRole('button', { name: '데이터베이스 상세 보기' })).toBeVisible()

  // 두 과목을 계획에서 빼고 지난 학기 이수로 각각 기록한다.
  for (const name of ['데이터마이닝', '데이터베이스']) {
    await page.getByRole('button', { name: name + ' 삭제' }).click()
    await expect(page.getByRole('button', { name: name + ' 상세 보기' })).toBeHidden()
  }
  await recordLastTerm(page, 'V022003', /데이터마이닝.*추가/)
  await recordLastTerm(page, 'V022003', /데이터베이스.*추가/)
  await expect(page.getByText('2과목 등록')).toBeVisible()
  await expect(page.getByRole('link', { name: /데이터마이닝.*1학년 1학기/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /데이터베이스.*1학년 1학기/ })).toBeVisible()

  await page.goto('/credits/details')
  await expect(page.getByText('등록한 교과목 6학점')).toBeVisible()
  await expect(requiredItem(page, '빅데이터', '데이터마이닝')).toContainText('이수 완료')
  await expect(page.getByText('이수 1 · 계획 1 · 남음 4')).toBeVisible()
})
