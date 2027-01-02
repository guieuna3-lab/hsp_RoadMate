import {
  expect,
  expectNoHorizontalOverflow,
  expectTouchTargets,
  seedSession,
  test,
} from './fixtures'

test('추가 시트는 이번 학기에는 비교과 등록만 허용하고 다음 학기는 과목 추가로 연결한다', async ({
  page,
}) => {
  await page.goto('/roadmap')
  await page.getByRole('button', { name: '+ 과목·활동 추가' }).first().click()
  const sheet = page.getByRole('dialog', { name: '과목·활동 추가' })
  await expect(sheet).toBeVisible()
  await expectNoHorizontalOverflow(page)

  await sheet.getByRole('combobox').selectOption('1-2')
  await expect(sheet.getByText('이번 학기까지는 비교과 활동만')).toBeVisible()
  await expect(sheet.getByRole('button', { name: '교과목 직접 추가' })).toBeDisabled()
  await expect(sheet.getByRole('link', { name: '비교과 활동 등록' })).toBeVisible()

  await sheet.getByRole('combobox').selectOption('2-1')
  await sheet.getByRole('link', { name: '교과목 직접 추가' }).click()
  await expect(page).toHaveURL(/\/roadmap\/courses\?term=2-1/)
})

test('여러 과목을 담고 개설 미확정 과목은 확인 후 시간 미정으로 저장한다', async ({ page }) => {
  await page.goto('/roadmap/courses?term=2-1')
  const search = page.getByRole('searchbox', { name: '과목명 또는 학수번호' })
  await search.fill('데이터 베이스')
  await expect(page.getByRole('heading', { name: '시연 과목 3개' })).toBeVisible()
  await page.getByRole('button', { name: '필터 초기화' }).click()
  await expect(page.getByRole('heading', { name: '시연 과목 40개' })).toBeVisible()

  await page.getByRole('checkbox', { name: '자료구조', exact: true }).check()
  await page.getByRole('checkbox', { name: '정보미디어와 리터러시', exact: true }).check()
  await expect(page.getByText('3학점 → 9학점')).toBeVisible()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)

  await page.getByRole('button', { name: '2과목 추가하기' }).click()
  const confirm = page.getByRole('dialog', { name: '개설이 확정되지 않았어요' })
  await confirm.getByRole('button', { name: '확인하고 2과목 추가하기' }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=2-1/)
  await expect(page.getByRole('button', { name: '자료구조 상세 보기' })).toBeVisible()
  await expect(page.getByRole('button', { name: '정보미디어와 리터러시 상세 보기' })).toBeVisible()

  // 새로고침해도 v2 저장값에서 복원되고 시간표에는 시간 미정으로 표시된다.
  await page.goto('/timetable')
  await expect(page.getByText('개설 미확정 · 시간 미정').first()).toBeVisible()
  const stored = await page.evaluate(() => ({
    v2: localStorage.getItem('roadmate:demo:v2'),
    v1: localStorage.getItem('roadmate:demo:v1'),
  }))
  expect(JSON.parse(stored.v2 ?? '{}').version).toBe(2)
  expect(stored.v1).toBeNull()
})

test('과목 추가의 미개설 안내는 검색어가 없거나 그 과목과 맞을 때만 보인다', async ({ page }) => {
  await page.goto('/roadmap/courses?term=2-1')
  const search = page.getByRole('searchbox', { name: '과목명 또는 학수번호' })
  const notice = page.getByRole('complementary').filter({ hasText: '문헌정보학 현장실습' })
  await expect(notice).toContainText('2026년 미개설 · 계획 추가 불가')

  await search.fill('데이터 베이스')
  await expect(page.getByRole('heading', { name: '시연 과목 3개' })).toBeVisible()
  await expect(notice).toHaveCount(0)

  // 미개설 과목은 시연 과목 목록에 없어 결과가 0개여도 안내로 알려 준다.
  await search.fill('현장 실습')
  await expect(page.getByRole('heading', { name: '시연 과목 0개' })).toBeVisible()
  await expect(notice).toBeVisible()

  await search.fill('')
  await expect(notice).toBeVisible()
  await expectNoHorizontalOverflow(page)
})

test('계획 과목의 학기를 옮기면 개설 학기만 고를 수 있고 배치가 없으면 확인을 거친다', async ({
  page,
}) => {
  await page.goto('/roadmap/semesters?term=2-1')
  await page.getByRole('button', { name: '지식의 세계 상세 보기' }).click()
  const detail = page.getByRole('dialog', { name: '과목 상세' })
  await expect(detail.getByText('출처 · 초기 계획')).toBeVisible()
  await expectTouchTargets(page)
  await detail.getByRole('link', { name: '학기 변경' }).click()

  await expect(page).toHaveURL(/\/roadmap\/move\//)
  await expect(page.getByRole('button', { name: /2학년 2학기/ })).toBeDisabled()
  await page.getByRole('button', { name: /3학년 1학기/ }).click()
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await page.getByRole('button', { name: '학기 변경하기' }).click()
  await page
    .getByRole('dialog', { name: '개설이 확정되지 않았어요' })
    .getByRole('button', { name: '확인하고 학기 변경하기' })
    .click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=3-1/)
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeVisible()
})

test('비교과 활동을 등록하고 같은 이름은 별도 저장 전에 확인한다', async ({ page }) => {
  await page.goto('/roadmap/activity?term=2-2')
  await page.getByLabel('활동명').fill('교내 해커톤')
  await page.getByRole('button', { name: '비교과', exact: true }).click()
  await page.getByRole('button', { name: '진행 중', exact: true }).click()
  await page.locator('textarea').fill('팀원 모집')
  await expectNoHorizontalOverflow(page)
  await expectTouchTargets(page)
  await page.getByRole('button', { name: '활동 등록', exact: true }).click()
  await expect(page).toHaveURL(/\/roadmap\/semesters\?term=2-2/)
  await page.getByRole('button', { name: '교내 해커톤 상세 보기' }).click()
  await expect(page.getByRole('dialog', { name: '비교과 활동 상세' })).toContainText('팀원 모집')

  await page.goto('/roadmap/activity?term=2-2')
  await page.getByLabel('활동명').fill('교내해커톤')
  await page.getByRole('button', { name: '활동 등록', exact: true }).click()
  await expect(page.getByRole('dialog', { name: '같은 이름의 활동이 있어요' })).toBeVisible()
})

test('삭제하면 하단 탭 위에 실행 취소가 표시되고 5초 뒤 닫힌다', async ({ page }) => {
  await page.clock.install()
  await page.goto('/roadmap/semesters?term=2-1')
  await page.getByRole('button', { name: '지식의 세계 삭제' }).click()
  const toast = page.getByRole('status').filter({ hasText: '계획에서 삭제했어요.' })
  await expect(toast).toBeVisible()
  const box = await toast.boundingBox()
  const nav = await page.getByRole('navigation', { name: '주요 메뉴' }).boundingBox()
  expect(box!.y).toBeGreaterThanOrEqual(0)
  expect(box!.y + box!.height).toBeLessThanOrEqual(nav!.y + 1)

  await toast.getByRole('button', { name: '실행 취소' }).click()
  await expect(page.getByText('삭제한 항목을 복원했어요.')).toBeVisible()
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeVisible()

  await page.getByRole('button', { name: '지식의 세계 삭제' }).click()
  await expect(toast).toBeVisible()
  await page.clock.fastForward(5100)
  await expect(toast).toBeHidden()
  await expect(page.getByRole('button', { name: '지식의 세계 상세 보기' })).toBeHidden()
})

test('탭 밖 화면에서 삭제해도 알림이 화면 안에 표시된다', async ({ page }) => {
  await page.goto('/roadmap/manage?term=2-1')
  await page.getByRole('button', { name: '지식의 세계 상세 보기' }).first().click()
  await page
    .getByRole('dialog', { name: '과목 상세' })
    .getByRole('button', { name: '삭제' })
    .click()
  const toast = page.getByRole('status').filter({ hasText: '계획에서 삭제했어요.' })
  await expect(toast).toBeInViewport({ ratio: 1 })
})

test('v1 세션은 순서와 출처를 보존해 열고 v2에 다시 저장한다', async ({ page }) => {
  await seedSession(page, 'roadmate:demo:v1', {
    tracks: ['지식정보문화', '빅데이터'],
    term: '2-1',
    studentTerm: '1-2',
    ids: ['1-1-RM001', '2-1-RM003', '2-2-RM012'],
    activityIds: ['S01-2-2-sqld'],
    draft: { tracks: ['지식정보문화', '빅데이터'], keywords: [], filter: '전체', query: '' },
  })
  await page.goto('/roadmap/semesters?term=2-1')
  const item = page.getByRole('button', { name: '자료구조 상세 보기' })
  await expect(item).toBeVisible()
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('roadmate:demo:v2') ?? 'null'),
  )
  expect(saved.version).toBe(2)
  expect(saved.saved.ids).toEqual(['1-1-RM001', '2-1-RM003', '2-2-RM012'])
  // sessionStorage의 v1 값은 localStorage로 옮긴 뒤 지운다.
  expect(await page.evaluate(() => sessionStorage.getItem('roadmate:demo:v1'))).toBeNull()
  await item.click()
  await expect(page.getByText('출처 · 이전 계획 · 출처 미확인')).toBeVisible()

  await page.goto('/roadmap/semesters?term=1-1')
  await page.getByRole('button', { name: '컴퓨터프로그래밍 상세 보기' }).click()
  const record = page.getByRole('dialog', { name: '과목 상세' })
  await expect(record.getByRole('link', { name: '이수 관리에서 수정' })).toBeVisible()
  await expect(record.getByRole('button', { name: '삭제' })).toHaveCount(0)
})
