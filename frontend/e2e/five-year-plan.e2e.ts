import { expect, expectNoHorizontalOverflow, expectTouchTargets, test } from './fixtures'
import type { Page } from '@playwright/test'

const note = '1년 차: 정보처리기사 취득\n\n3년 차: 공공기관 데이터 직무로 이직 준비'

function planInput(page: Page) {
  return page.getByRole('textbox', { name: '나의 5년 계획 (선택)' })
}

// 미리보기(#root)와 인쇄본(.print-only)에서 '졸업 후 5년 계획' 아래 문단을 찾는다.
// 인쇄본은 화면 낭독기에서 숨겨(aria-hidden) 역할 대신 제목 글자로 찾는다.
function planText(page: Page, scope: '#root' | '.print-only') {
  return page
    .locator(scope + ' article h3', { hasText: '졸업 후 5년 계획' })
    .locator('xpath=following-sibling::p[1]')
}

test('목표를 고르지 않고 5년 계획만 적어도 저장되고 새로고침 후에도 줄바꿈까지 남는다', async ({
  page,
}) => {
  await page.goto('/roadmap/goal')
  const save = page.getByRole('button', { name: '목표 저장' })
  await expect(save).toBeDisabled()
  await expect(page.getByText('0 / 500자')).toBeVisible()
  // 공백만 적으면 저장할 내용이 없다.
  await planInput(page).fill('   ')
  await expect(save).toBeDisabled()
  await planInput(page).fill(note)
  await expect(page.getByText(`${note.length} / 500자`)).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await save.click()
  await expect(page).toHaveURL(/\/roadmap\?view=timeline$/)

  await page.goto('/roadmap/goal')
  await page.reload()
  await expect(planInput(page)).toHaveValue(note)
  await expect(page.getByText('아직 목표를 정하지 않았어요')).toBeVisible()

  await page.goto('/credits/preview')
  await page.reload()
  const shown = planText(page, '#root')
  await expect(shown).toHaveCSS('white-space', 'pre-wrap')
  expect(await shown.evaluate((node) => (node as HTMLElement).innerText)).toBe(note)
})

test('5년 계획은 500자에서 멈추고 띄어 쓰지 않은 긴 글도 미리보기와 인쇄본에서 잘리지 않는다', async ({
  page,
}) => {
  await page.goto('/credits/preview')
  await expect(planText(page, '#root')).toHaveText('아직 작성하지 않았어요')

  const long = 'A'.repeat(160) + '\n' + '데이터 분석 역량을 쌓고 포트폴리오를 정리한다. '.repeat(20)
  await page.goto('/roadmap/goal')
  await planInput(page).fill(long)
  const typed = long.slice(0, 500)
  await expect(planInput(page)).toHaveValue(typed)
  await expect(page.getByText('500 / 500자')).toBeVisible()
  await page.getByRole('button', { name: '목표 저장' }).click()

  await page.goto('/credits/preview')
  await expectNoHorizontalOverflow(page)
  for (const scope of ['#root', '.print-only'] as const) {
    if (scope === '.print-only') await page.emulateMedia({ media: 'print' })
    const text = planText(page, scope)
    await expect(text).toBeVisible()
    const box = await text.evaluate((node) => {
      const element = node as HTMLElement
      const article = element.closest('article')!.getBoundingClientRect()
      const own = element.getBoundingClientRect()
      return {
        text: element.innerText,
        overflowX: element.scrollWidth - element.clientWidth,
        overflowY: element.scrollHeight - element.clientHeight,
        inside: own.right <= article.right + 0.5 && own.bottom <= article.bottom + 0.5,
      }
    })
    expect(box).toEqual({ text: typed.trim(), overflowX: 0, overflowY: 0, inside: true })
  }
  // 긴 글이 들어가도 PDF로 저장할 인쇄본을 만들 수 있다.
  const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true })
  expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length).toBeGreaterThan(0)
})
