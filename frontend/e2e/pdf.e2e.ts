import { expect, expectNoHorizontalOverflow, expectTouchTargets, test } from './fixtures'

test('PDF로 저장은 문서 제목을 파일 이름으로 바꿔 인쇄 창을 열고 닫히면 되돌린다', async ({
  page,
}) => {
  // 실제 인쇄 창 대신 호출 당시의 문서 제목을 기록한다.
  await page.addInitScript(() => {
    window.print = () => {
      document.documentElement.dataset.printedTitle = document.title
    }
  })
  await page.goto('/credits/preview')
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  const original = await page.title()
  await page.getByRole('button', { name: 'PDF로 저장' }).click()
  await expect(page.locator('html')).toHaveAttribute(
    'data-printed-title',
    '로드메이트_대표로드맵_1학년2학기',
  )
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await expect(page).toHaveTitle(original)
})

test('인쇄할 때는 앱을 숨기고 대표 로드맵 문서만 한 장으로 출력한다', async ({ page }) => {
  await page.goto('/credits/preview')
  await expect(page.locator('.print-only')).toBeHidden()

  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#root')).toBeHidden()
  const printed = page.locator('.print-only')
  await expect(printed).toBeVisible()
  await expect(printed).toContainText('나의 진로 청사진')
  await expect(printed).toContainText('지식의 세계')
  await expect(printed).toContainText('등록한 교과목 0학점')

  const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true })
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []
  expect(pages).toHaveLength(1)
})

test.describe('넓은 화면', () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false })

  test('인쇄본은 넓은 화면에서도 가운데로 줄지 않고 용지 폭을 모두 쓴다', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== '390x844', '화면 크기와 관계없어 한 번만 실행한다.')
    await page.goto('/credits/preview')
    await page.emulateMedia({ media: 'print' })
    const [printed, body] = await page.evaluate(() => [
      document.querySelector('.print-only')?.getBoundingClientRect().width,
      document.body.getBoundingClientRect().width,
    ])
    expect(printed).toBe(body)
  })
})
