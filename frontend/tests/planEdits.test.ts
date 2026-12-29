import { expect, test } from 'vitest'
import { applyImport, importOptions, termChanges } from '../src/data/importPlan'
import {
  createPlan,
  defaultPlan,
  restorePlan,
  type PlanState,
  goalNames,
  replaceCourse,
} from '../src/data/plan'
import { addItem, removeItem, togglePriority, undoImport } from '../src/data/planEdits'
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
