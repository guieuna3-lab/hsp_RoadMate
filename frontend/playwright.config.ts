import { defineConfig } from '@playwright/test'

const port = 5180

// 설치된 Chrome을 기본으로 사용한다. Chrome이 없으면 `npx playwright install chromium` 후
// E2E_BROWSER=chromium으로 실행한다.
const channel = process.env.E2E_BROWSER === 'chromium' ? undefined : 'chrome'

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    channel,
    isMobile: true,
    hasTouch: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  // AGENTS.md의 UI 점검 기준 크기
  projects: [
    { name: '320x568', use: { viewport: { width: 320, height: 568 } } },
    { name: '390x844', use: { viewport: { width: 390, height: 844 } } },
    { name: '430x932', use: { viewport: { width: 430, height: 932 } } },
  ],
  webServer: {
    command: `npm run dev -- --port ${port} --strictPort --bypass-lock`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
