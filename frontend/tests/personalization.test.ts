import { expect, test } from 'vitest'
import { earnedCredits } from '../src/data/credits'
import { applyImport, importOptions, termTotal } from '../src/data/importPlan'
import {
  activityRows,
  courseEligibility,
  courseRows,
  filterCourses,
  matchingUnavailable,
  type ActivityInput,
} from '../src/data/personalization'
import { defaultPlan, restorePlan, type PlanState } from '../src/data/plan'
import {
  addCourses,
  addItem,
  deletion,
  moveCourse,
  removeItem,
  restoreDeleted,
  saveActivity,
  togglePriority,
  undoImport,
} from '../src/data/planEdits'
import { placements } from '../src/data/roadmate'
import { pendingLabel } from '../src/pages/roadmapItems'

const hackathon: ActivityInput = {
  name: '  교내 해커톤 ',
  category: '비교과',
  term: '2-2',
  status: '계획',
  memo: ' 팀원 모집 ',
}
const withRecord: PlanState = { ...defaultPlan, ids: ['1-1-RM001', ...defaultPlan.ids] }

test('과목 검색은 띄어쓰기·대소문자를 무시하고 트랙·구분·개설 학기 필터를 함께 적용한다', () => {
  const ids = (filters: Partial<Parameters<typeof filterCourses>[0]>) =>
    filterCourses({ query: '', track: '', category: '', offered: '', ...filters }).map(
      (course) => course.id,
    )
  expect(ids({})).toHaveLength(40)
  expect(ids({ query: '데이터 베이스' })).toEqual(['RM020', 'RM022', 'RM025'])
  expect(ids({ query: '데이터베이스', track: '빅데이터트랙' })).toEqual(['RM020', 'RM025'])
  expect(ids({ query: '데이터베이스', offered: '2학기' })).toEqual(['RM025'])
  expect(ids({ query: 'v020002' })).toEqual(['RM003'])
  expect(ids({ category: '전공기초' })).toEqual(['RM001', 'RM002'])
  expect(ids({ query: '없는 과목' })).toEqual([])
})

test('미개설 안내는 검색어가 없거나 검색어가 그 과목명과 맞을 때만 보여 준다', () => {
  const names = (query: string) => matchingUnavailable(query).map((item) => item.name)
  expect(names('')).toEqual(['문헌정보학 현장실습'])
  expect(names('   ')).toEqual(['문헌정보학 현장실습'])
  expect(names('현장 실습')).toEqual(['문헌정보학 현장실습'])
  expect(names('문헌정보')).toEqual(['문헌정보학 현장실습'])
  expect(names('데이터베이스')).toEqual([])
  expect(names('v020002')).toEqual([])
})

test('직접 담기는 다음 학기 이후의 개설 학기만 허용하고 실제 배치가 없으면 확인을 요구한다', () => {
  expect(courseEligibility(defaultPlan, 'RM003', '2-1')).toMatchObject({
    allowed: true,
    needsConfirmation: false,
    reason: '',
    placement: { id: '2-1-RM003' },
  })
  expect(courseEligibility(defaultPlan, 'RM002', '2-1')).toMatchObject({
    allowed: true,
    needsConfirmation: true,
    reason: '개설 미확정 · 시간 미정',
    placement: undefined,
  })
  expect(courseEligibility(defaultPlan, 'RM003', '2-2').reason).toBe(
    '개설 학기가 아니에요. 개설 가능 학기 · 1학기',
  )
  expect(courseEligibility(defaultPlan, 'RM003', '1-2').reason).toBe(
    '다음 학기부터 담을 수 있어요.',
  )
  expect(courseEligibility(defaultPlan, 'RM007', '3-1')).toMatchObject({
    allowed: false,
    reason: '2학년 1학기에 이미 담았어요.',
  })
  expect(courseEligibility(withRecord, 'RM001', '2-1')).toMatchObject({
    allowed: false,
    reason: '이미 이수한 과목이에요.',
  })
  expect(courseEligibility(defaultPlan, 'RM999', '2-1').reason).toBe('과목 정보를 찾을 수 없어요.')
})

test('여러 과목을 한 번에 담고 시간 미정 과목은 확인한 경우에만 저장하며 이수로 계산하지 않는다', () => {
  expect(addCourses(defaultPlan, [], '2-1')).toMatchObject({
    ok: false,
    error: '과목을 선택해 주세요.',
  })
  const unconfirmed = addCourses(defaultPlan, ['RM003', 'RM002'], '2-1')
  expect(unconfirmed).toMatchObject({ ok: false, error: '개설 미확정 · 시간 미정' })
  expect(unconfirmed.plan).toBe(defaultPlan)

  const before = { ...defaultPlan, term: '4-2' }
  const { ok, plan } = addCourses(before, ['RM003', 'RM002', 'RM003'], '2-1', true)
  expect(ok).toBe(true)
  expect(plan.term).toBe('2-1')
  const added = courseRows(plan).slice(defaultPlan.ids.length)
  expect(added.map(({ courseId, source, placementId }) => [courseId, source, placementId])).toEqual(
    [
      ['RM003', 'direct', '2-1-RM003'],
      ['RM002', 'direct', undefined],
    ],
  )
  // 개인 ID는 배치 ID와 겹치지 않고, 실제 배치가 없는 과목에는 다른 학기의 시간을 붙이지 않는다.
  expect(added.every(({ id }) => !placements.some((row) => row.id === id))).toBe(true)
  expect(added.map(pendingLabel)).toEqual([null, '개설 미확정 · 시간 미정'])
  expect(added[1]).toMatchObject({ slotType: 'plan', meetings: [] })
  expect(termTotal(plan, '2-1').credits).toBe(9)
  expect(earnedCredits(courseRows(plan))).toBe(0)
  expect(addCourses(plan, ['RM003'], '3-1', true)).toMatchObject({
    ok: false,
    error: '2학년 1학기에 이미 담았어요.',
  })
})

test('학기를 옮겨도 개인 ID를 유지하고 도착 학기의 실제 배치 시간만 사용한다', () => {
  const one = addItem(defaultPlan, '2-1-RM011')
  const moved = moveCourse(one, '2-1-RM011', '3-1')
  expect(moved.ok).toBe(true)
  expect(moved.plan.ids).toEqual(one.ids)
  expect(moved.plan.term).toBe('3-1')
  const row = courseRows(moved.plan).find((item) => item.courseId === 'RM011')!
  expect(row).toMatchObject({ id: '2-1-RM011', term: '3-1', placementId: '3-1-RM011' })
  expect(row.meetings.map((meeting) => meeting.isoWeekday)).toEqual([1, 3])

  expect(moveCourse(defaultPlan, '2-1-RM007', '3-1')).toMatchObject({
    ok: false,
    error: '개설 미확정 · 시간 미정',
    plan: defaultPlan,
  })
  const pending = moveCourse(defaultPlan, '2-1-RM007', '3-1', true).plan
  expect(courseRows(pending).find((item) => item.id === '2-1-RM007')).toMatchObject({
    term: '3-1',
    placementId: undefined,
    meetings: [],
  })
  expect(moveCourse(defaultPlan, '2-1-RM007', '2-1').error).toBe('현재 담긴 학기예요.')
  expect(moveCourse(defaultPlan, '2-1-RM007', '2-2').error).toBe(
    '개설 학기가 아니에요. 개설 가능 학기 · 1학기',
  )
  expect(moveCourse(defaultPlan, '2-1-RM007', '1-2').error).toBe('다음 학기부터 담을 수 있어요.')
  expect(moveCourse(defaultPlan, '2-1-RM003', '3-1').error).toBe('과목을 찾을 수 없어요.')
  expect(moveCourse(withRecord, '1-1-RM001', '2-1').error).toBe('이미 이수한 과목이에요.')
})

test('직접 작성한 활동은 이름·메모를 정리해 저장하고 같은 이름은 확인 후에만 따로 저장한다', () => {
  expect(saveActivity(defaultPlan, { ...hackathon, name: '  ' }).error).toBe(
    '활동명을 입력해 주세요.',
  )
  const invalid: ActivityInput[] = [
    { ...hackathon, category: '봉사' },
    { ...hackathon, term: '5-1' },
  ]
  for (const input of invalid) {
    expect(saveActivity(defaultPlan, input).error).toBe('활동 유형, 학기와 상태를 확인해 주세요.')
  }
  expect(saveActivity(defaultPlan, hackathon, 'item-none').error).toBe('활동을 찾을 수 없어요.')

  const first = saveActivity(defaultPlan, hackathon)
  expect(first.ok).toBe(true)
  const [row] = activityRows(first.plan)
  expect(row).toMatchObject({ name: '교내 해커톤', memo: '팀원 모집', source: 'direct' })
  expect(row.activityId).toBeUndefined()
  expect(termTotal(first.plan, '2-2')).toEqual({ credits: 6, activities: 1 })

  const same = { ...hackathon, name: '교내해커톤' }
  expect(saveActivity(first.plan, same)).toMatchObject({
    ok: false,
    duplicate: true,
    plan: first.plan,
  })
  expect(activityRows(saveActivity(first.plan, same, undefined, true).plan)).toHaveLength(2)

  const done = saveActivity(first.plan, { ...hackathon, status: '완료', memo: '' }, row.id).plan
  expect(done.activityIds).toEqual(first.plan.activityIds)
  expect(activityRows(done)).toEqual([
    expect.objectContaining({ id: row.id, status: '완료', memo: '' }),
  ])
})

test('가져온 항목을 직접 고치면 출처는 유지하고 해당 반영 결과의 일괄 취소 대상에서 뺀다', () => {
  const ids = ['2-1-RM003', '3-1-RM020', 'S01-2-2-sqld']
  const imported = applyImport(defaultPlan, 'S01', ids, 'k').plan
  const moved = moveCourse(imported, '2-1-RM003', '3-1', true).plan
  const sqld = { name: 'SQLD 취득', category: '자격증', term: '2-2', memo: '' }
  const edited = saveActivity(moved, { ...sqld, status: '진행 중' }, 'S01-2-2-sqld').plan
  expect(edited.receipts?.[0].active).toEqual(['3-1-RM020'])

  const undone = undoImport(edited, 'k')
  expect(courseRows(undone).map((row) => row.courseId)).not.toContain('RM020')
  expect(courseRows(undone).find((row) => row.id === '2-1-RM003')).toMatchObject({
    term: '3-1',
    source: 'senior',
    seniorId: 'S01',
  })
  expect(activityRows(undone)).toEqual([
    expect.objectContaining({ id: 'S01-2-2-sqld', status: '진행 중', activityId: 'sqld' }),
  ])
  const option = importOptions(undone, 'S01')
    .flatMap((semester) => semester.items)
    .find((item) => item.sourceId === 'sqld')
  expect(option?.status).toBe('added')
})

test('삭제 직후 실행 취소하면 원래 순서·우선순위로 복원하고 다시 담은 항목은 중복 복원하지 않는다', () => {
  const target = defaultPlan.ids[1]
  const plan = togglePriority(defaultPlan, target)
  const removed = deletion(plan, target)!
  expect(removed).toMatchObject({ index: 1, priority: 0, item: { id: target, source: 'initial' } })
  const after = removeItem(plan, target)
  expect(after.ids).not.toContain(target)
  expect(after.items?.[target]).toBeUndefined()

  const restored = restoreDeleted(after, removed)
  expect(restored.ok).toBe(true)
  expect(restored.plan.ids).toEqual(plan.ids)
  expect(restored.plan.priorityIds).toEqual([target])
  expect(restored.plan.items?.[target]).toEqual(plan.items?.[target])
  const readded = addItem(after, target)
  expect(restoreDeleted(readded, removed)).toMatchObject({
    ok: false,
    error: '이미 담긴 항목이라 복원하지 않았어요.',
    plan: readded,
  })

  const withActivity = saveActivity(plan, hackathon).plan
  const [activityId] = withActivity.activityIds!
  const gone = deletion(withActivity, activityId)!
  const back = restoreDeleted(removeItem(withActivity, activityId), gone).plan
  expect(activityRows(back)).toEqual(activityRows(withActivity))

  expect(deletion(withRecord, '1-1-RM001')).toBeUndefined()
  expect(removeItem(withRecord, '1-1-RM001')).toBe(withRecord)
})

test('저장한 개인 항목은 실제 과목·배치와 일치할 때만 복원하고 같은 과목은 한 번만 남긴다', () => {
  const direct = addCourses(defaultPlan, ['RM003', 'RM002'], '2-1', true).plan
  const plan = saveActivity(direct, hackathon).plan
  const saved = JSON.parse(JSON.stringify(plan))
  const restored = restorePlan(saved)!
  expect(restored.ids).toEqual(plan.ids)
  expect(restored.activityIds).toEqual(plan.activityIds)
  expect(restored.items).toEqual(saved.items)

  const [scheduled, pending] = plan.ids.slice(defaultPlan.ids.length)
  const [activity] = plan.activityIds!
  const tamper = (id: string, change: object) =>
    restorePlan({ ...saved, items: { ...saved.items, [id]: { ...saved.items[id], ...change } } })!
  for (const change of [{ term: '3-1' }, { id: 'other' }, { courseId: 'RM999' }]) {
    expect(tamper(scheduled, change).ids).not.toContain(scheduled)
  }
  // 이수 기록은 학적 학기 이후에 둘 수 없다. 시연 학적은 1학년 2학기다.
  expect(tamper(pending, { source: 'record' }).ids).not.toContain(pending)
  for (const change of [{ status: '보류' }, { name: ' ' }, { activityId: 'unknown' }]) {
    expect(tamper(activity, change).activityIds).toEqual([])
  }

  const copy = { ...saved.items[scheduled], id: 'item-copy' }
  const duplicate = restorePlan({
    ...saved,
    ids: [...saved.ids, 'item-copy'],
    items: { ...saved.items, 'item-copy': copy },
  })!
  expect(duplicate.ids).toEqual(plan.ids)
  expect(restorePlan({ ...saved, ids: [...saved.ids, 'item-unknown'] })!.ids).toEqual(plan.ids)
})
