import { expect, test } from 'vitest'
import { applyImport, importOptions, selectTiming, termChanges } from '../src/data/importPlan'
import {
  createPlan,
  defaultPlan,
  restorePlan,
  type PlanState,
  goalNames,
  replaceCourse,
} from '../src/data/plan'
import { addItem, removeItem, setCalendar, togglePriority, undoImport } from '../src/data/planEdits'
import { placements } from '../src/data/roadmate'
import { earnedCredits, trackSummary } from '../src/data/credits'

const s01 = ['2-1-RM005', '2-1-RM003', 'S01-2-2-sqld']
const selected = (plan: PlanState) => placements.filter((row) => plan.ids.includes(row.id))

test('S01 미리보기와 확정은 새 항목만 반영하며 새로고침 후에도 한 번만 취소한다', () => {
  const before = { ...defaultPlan, ids: [...defaultPlan.ids, '1-1-RM001'] }
  const ids = [...s01, ...s01, '1-1-RM001', '2-1-RM007', 'library-practice-2026']
  const preview = applyImport(before, 'S01', ids)
  expect(termChanges(before, preview.plan)).toEqual([
    { term: '2-1', before: { credits: 3, activities: 0 }, after: { credits: 9, activities: 0 } },
    { term: '2-2', before: { credits: 6, activities: 0 }, after: { credits: 6, activities: 1 } },
  ])
  expect(before.ids).toHaveLength(5)
  expect(preview.plan.receipts).toBeUndefined()
  const { plan, result } = applyImport(before, 'S01', ids, 'confirm')
  expect(new Set(result?.added)).toEqual(new Set(s01))
  expect(earnedCredits(selected(plan))).toBe(3)
  expect(earnedCredits(selected(before))).toBe(3)
  const restored = restorePlan(JSON.parse(JSON.stringify(plan)))!
  const undone = undoImport(restored, 'confirm')
  expect(undone.ids).toEqual(before.ids)
  expect(undone.activityIds).toEqual([])
  expect(undoImport(undone, 'confirm')).toBe(undone)
})

test('선택 후 다른 경로로 추가한 과목은 재검증 시 이번 결과에서 빠진다', () => {
  const plan = addItem(defaultPlan, '2-1-RM003')
  const added = applyImport(plan, 'S01', s01, 'batch')
  expect(added.result?.courseCount).toBe(1)
  expect(undoImport(added.plan, 'batch').ids).toEqual(plan.ids)
})

test('이전 작업 취소는 나중에 다시 담은 같은 배치, 다른 선배 항목과 학기·목표·이수 기록을 보존한다', () => {
  const first = applyImport(defaultPlan, 'S01', s01, 'first').plan
  const readded = addItem(removeItem(first, s01[0]), s01[0])
  const later = applyImport(readded, 'S03', ['2-1-RM011', 'S03-3-2-adsp'], 'later').plan
  const changed = addItem(later, '3-1-RM020')
  const plan = restorePlan({
    ...changed,
    ids: [...changed.ids, '1-2-RM001'],
    goal: { name: goalNames[0], years: 5 },
    priorityIds: [s01[0], s01[1]],
  })!
  const result = undoImport(plan, 'first')
  expect(result.ids).toEqual([...defaultPlan.ids, s01[0], '2-1-RM011', '3-1-RM020', '1-2-RM001'])
  expect(result.activityIds).toEqual(['S03-3-2-adsp'])
  expect(result.goal).toEqual(plan.goal)
  expect(result.priorityIds).toEqual([s01[0]])
  expect(result.term).toBe('3-1')
  expect(undoImport(result, 'later').ids).not.toContain('2-1-RM011')
})

test('기본 과목 전체 삭제 후 트랙을 다시 골라도 빈 계획이 유지된다', () => {
  const empty = defaultPlan.ids.reduce(removeItem, defaultPlan)
  const restored = restorePlan(empty)!
  expect(createPlan([...restored.tracks].reverse(), restored.studentTerm, restored).ids).toEqual([])
  expect(addItem(restored, '2-1-RM007').ids).toEqual(['2-1-RM007'])
})

test('실제 배치가 없는 계획과 이수 기록은 편집하지 않는다', () => {
  const plan = { ...defaultPlan, ids: [...defaultPlan.ids, '1-2-RM002'] }
  expect(removeItem(plan, '1-2-RM002')).toBe(plan)
  expect(togglePriority(plan, '1-2-RM002')).toBe(plan)
  expect(addItem(plan, '3-1-RM007')).toBe(plan)
  expect(addItem(plan, 'library-practice-2026')).toBe(plan)
  expect(addItem(plan, '1-1-RM001')).toBe(plan)
  expect(addItem({ ...plan, studentTerm: '2-1' }, '2-1-RM003').ids).toEqual(plan.ids)
  expect(replaceCourse(plan.ids, 'RM007', undefined)).toEqual(plan.ids)
  const other = placements.find((row) => row.id === '2-1-RM003')!
  expect(replaceCourse(plan.ids, 'RM007', { ...other, courseId: 'RM007' })).toBe(plan.ids)
  expect(replaceCourse(plan.ids, 'RM003', { ...other, term: '4-2' })).toBe(plan.ids)
})

test('비교 중 고른 확률및통계의 학기는 다른 선택과 함께 확정하고 한 번에 취소한다', () => {
  const original = [...s01, '3-1-RM011']
  const choice = '2-1-RM011'
  const picks = selectTiming(original, choice)
  expect(selectTiming(picks, null)).toEqual(s01)
  expect(selectTiming(picks, '4-2-RM011')).toEqual(s01)
  const preview = applyImport(defaultPlan, 'S01', picks, undefined, choice)
  expect(preview.result?.credits).toBe(9)
  expect(preview.plan.receipts).toBeUndefined()
  expect(defaultPlan.ids).toHaveLength(4)
  expect(applyImport(defaultPlan, 'S01', [choice]).result).toBeUndefined()
  const { plan } = applyImport(defaultPlan, 'S01', picks, 'confirmed', choice)
  expect(plan.ids).toContain(choice)
  expect(plan.ids).not.toContain('3-1-RM011')
  expect(undoImport(plan, 'confirmed').ids).toEqual(defaultPlan.ids)
  const earlier = addItem(defaultPlan, '3-1-RM011')
  expect(applyImport(earlier, 'S01', [choice], 'changed', choice).plan).toBe(earlier)
  const later = { ...defaultPlan, studentTerm: '2-1' }
  expect(applyImport(later, 'S01', [choice], 'past', choice).plan).toBe(later)
})

test('여러 학기의 반영 당시 증감과 이후 편집을 구분하고 기존 결과도 복원한다', () => {
  const { plan } = applyImport(defaultPlan, 'S01', [...s01, '3-1-RM020'], 'multi')
  const changed = removeItem(plan, '2-1-RM003')
  const restored = restorePlan(JSON.parse(JSON.stringify(changed)))!
  const receipt = restored.receipts![0]
  expect(receipt.changes).toEqual(termChanges(defaultPlan, plan))
  expect(receipt.changes?.map(({ term }) => term)).toEqual(['2-1', '2-2', '3-1'])
  expect(receipt.changes?.[0].after.credits).toBe(9)
  expect(receipt.active).not.toContain('2-1-RM003')
  for (const changes of [undefined, [null], [{ term: '1-2', before: {}, after: null }]]) {
    const legacy = restorePlan({ ...changed, receipts: [{ ...receipt, changes }] })!
    expect(legacy.receipts![0].changes).toBeUndefined()
    expect(undoImport(legacy, receipt.key).ids).toEqual(defaultPlan.ids)
  }
})

test('여러 번 자동 전환한 시간표는 취소 순서와 관계없이 원래 학기로 복귀하고 수동 선택은 보존한다', () => {
  const first = applyImport({ ...defaultPlan, term: '4-2' }, 'S01', ['2-1-RM003'], 'a').plan
  const second = applyImport(first, 'S01', ['3-1-RM020'], 'b').plan
  const mixed = applyImport(second, 'S01', ['S01-2-2-sqld'], 'c').plan
  expect(undoImport(mixed, 'a').term).toBe('3-1')
  expect(undoImport(mixed, 'b').term).toBe('2-1')
  for (const [a, b] of [
    ['a', 'b'],
    ['b', 'a'],
  ]) {
    const partial = restorePlan(undoImport(mixed, a))!
    expect(undoImport(partial, b).term).toBe('4-2')
    expect(undoImport(setCalendar(partial, '4-1'), b).term).toBe('4-1')
  }
})

test('확률및통계는 자동 이동하지 않고 선택한 배치의 예시 시간만 사용한다', () => {
  const one = addItem(defaultPlan, '2-1-RM011')
  expect(addItem(one, '3-1-RM011')).toBe(one)
  const other = importOptions(one, 'S01')
    .flatMap((s) => s.items)
    .find((v) => v.sourceId === 'RM011')
  expect(other).toMatchObject({ status: 'added', existingTerm: '2-1', completed: false })
  const two = addItem(removeItem(one, '2-1-RM011'), '3-1-RM011')
  const days = (p: PlanState) =>
    selected(p)
      .filter((i) => i.courseId === 'RM011')
      .flatMap((r) => r.meetings.map((m) => m.isoWeekday))
  expect(days(one)).toEqual([1, 4])
  expect(days(two)).toEqual([1, 3])
  expect(two.term).toBe('3-1')
})

test('서로 다른 학수번호가 없어도 두 과목은 별도로 집계하며 같은 자격증은 한 번만 담는다', () => {
  const both = addItem(defaultPlan, '3-1-RM020')
  expect(selected(both).map((r) => r.courseId)).toEqual(expect.arrayContaining(['RM019', 'RM020']))
  const withActivity = addItem(both, 'S01-3-2-adsp')
  expect(addItem(withActivity, 'S03-3-2-adsp')).toBe(withActivity)
  expect(trackSummary(both.tracks, selected(withActivity)).map((track) => track.planned)).toEqual([
    6, 9,
  ])
})
