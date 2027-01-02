import { test as base, expect, type Page } from '@playwright/test'

// 시나리오에서 일부러 낸 화면 오류. React가 남기는 로그는 늦게 도착할 수 있어 마지막 검사에서만 뺀다.
export const intentionalError = 'E2E 화면 오류'

// 모든 시나리오에서 콘솔 오류와 처리되지 않은 예외가 없어야 한다.
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      page.on('pageerror', (error) => errors.push(error.message))
      await use(errors)
      expect(
        errors.filter((message) => !message.includes(intentionalError)),
        '콘솔 오류',
      ).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

// 문서와 세로 스크롤 영역이 가로로 넘치지 않는지 확인한다. 잘림 처리된 영역의 장식과
// 의도적으로 가로 스크롤하는 .overflow-x-auto 목록은 제외한다.
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const label = (element: Element) =>
      element.tagName + ' ' + (element.textContent ?? '').trim().slice(0, 24)
    const clipped = (element: Element) => {
      for (let node = element.parentElement; node; node = node.parentElement) {
        const { overflowX } = getComputedStyle(node)
        if (overflowX !== 'visible') return true
      }
      return false
    }
    const scrollers = [...document.querySelectorAll('body *')].filter((element) => {
      const { overflowX } = getComputedStyle(element)
      return (
        (overflowX === 'auto' || overflowX === 'scroll') &&
        !element.matches('.overflow-x-auto') &&
        element.scrollWidth > element.clientWidth + 1
      )
    })
    const outside = [...document.querySelectorAll('body *')].filter((element) => {
      const rect = element.getBoundingClientRect()
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        (rect.right > window.innerWidth + 1 || rect.left < -1) &&
        !clipped(element)
      )
    })
    const root = document.documentElement
    return [
      ...(root.scrollWidth > root.clientWidth ? ['document'] : []),
      ...scrollers.map((element) => 'scroll ' + label(element)),
      ...outside.slice(0, 3).map(label),
    ]
  })
  expect(overflow, '가로로 넘친 요소').toEqual([])
}

// 화면에 보이는 조작 요소가 44 × 44px 이상인지 확인한다.
export async function expectTouchTargets(page: Page) {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, a[href], input, select, textarea, summary')]
      .filter((element) => {
        const rect = element.getBoundingClientRect()
        if (!rect.width || !rect.height || getComputedStyle(element).visibility === 'hidden')
          return false
        if (rect.bottom < 0 || rect.top > window.innerHeight) return false
        return rect.height < 43.5 || rect.width < 43.5
      })
      .map((element) => {
        const rect = element.getBoundingClientRect()
        const name =
          element.getAttribute('aria-label') || (element.textContent ?? '').trim().slice(0, 20)
        return `${element.tagName}「${name}」${Math.round(rect.width)}×${Math.round(rect.height)}`
      }),
  )
  expect(small, '44px 미만 터치 영역').toEqual([])
}

// 이전 버전처럼 sessionStorage에 저장된 값을 첫 방문 전에 한 번만 넣는다.
// 앱은 이 값을 localStorage로 옮기고, 새로고침 시에는 앱이 저장한 값을 유지한다.
export async function seedSession(page: Page, key: string, value: unknown) {
  await page.addInitScript(
    ([storageKey, raw]) => {
      if (sessionStorage.getItem('e2e:seeded')) return
      sessionStorage.setItem(storageKey, raw)
      sessionStorage.setItem('e2e:seeded', '1')
    },
    [key, JSON.stringify(value)] as const,
  )
}
