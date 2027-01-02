import { expect, test } from 'vitest'
import { earnedCredits, trackSummary } from '../src/data/credits'
import { importOptions } from '../src/data/importPlan'
import { courseEligibility, courseRows, recordEligibility } from '../src/data/personalization'
import { defaultPlan, restorePlan, type PlanState } from '../src/data/plan'
import { recordCourse } from '../src/data/planEdits'
import { pendingLabel } from '../src/pages/roadmapItems'

const row = (plan: PlanState, courseId: string) =>
  courseRows(plan).find((item) => item.courseId === courseId)

test('지난 학기 개설 과목은 실제 배치가 없어도 이수로 기록하고 해당 트랙 구분에 반영한다', () => {
  const { ok, plan } = recordCourse({ ...defaultPlan, term: '3-1' }, 'RM003', '1-1')
  expect(ok).toBe(true)
  expect(plan.term).toBe('1-1')
  const record = row(plan, 'RM003')!
  expect(record).toMatchObject({ source: 'record', slotType: 'record', term: '1-1', meetings: [] })
  expect(record.placementId).toBeUndefined()
  expect(record.id.startsWith('item-')).toBe(true)
  expect(pendingLabel(record)).toBe('수업 시간 기록 없음')
  expect(earnedCredits(courseRows(plan))).toBe(3)
  const bigData = trackSummary(plan.tracks, courseRows(plan)).find((t) => t.track === '빅데이터')!
  expect(bigData.rows.find((r) => r.category === '전공선택')).toMatchObject({ earned: 3 })
})

test('실제 이수 배치가 있으면 그 ID와 시간을 쓰고 학기를 바꾸면 같은 위치에서 교체한다', () => {
  const first = recordCourse(defaultPlan, 'RM001', '1-1').plan
  const index = first.ids.indexOf('1-1-RM001')
  expect(index).toBeGreaterThanOrEqual(0)
  expect(row(first, 'RM001')!.meetings).toHaveLength(2)

  const changed = recordCourse(first, 'RM001', '1-2').plan
  expect(changed.ids.indexOf('1-2-RM001')).toBe(index)
  expect(changed.ids).not.toContain('1-1-RM001')
  expect(changed.items?.['1-1-RM001']).toBeUndefined()
  expect(earnedCredits(courseRows(changed))).toBe(3)
  expect(recordCourse(changed, 'RM001', '1-2').plan).toBe(changed)

  const removed = recordCourse(changed, 'RM001', null)
  expect(removed.ok).toBe(true)
  expect(row(removed.plan, 'RM001')).toBeUndefined()
  expect(removed.plan.items?.['1-2-RM001']).toBeUndefined()
})

test('이후 학기, 개설 학기가 아닌 학기, 수강 계획에 있는 과목은 이수로 기록하지 않는다', () => {
  const error = (courseId: string, term: string | null) =>
    recordCourse(defaultPlan, courseId, term).error
  expect(error('RM003', '2-1')).toBe('지난 학기와 이번 학기만 기록할 수 있어요.')
  expect(error('RM003', '1-2')).toBe('개설 학기가 아니에요. 개설 가능 학기 · 1학기')
  expect(error('RM007', '1-1')).toBe(
    '2학년 1학기 수강 계획에 있어요. 계획에서 삭제한 뒤 기록해 주세요.',
  )
  expect(error('RM999', '1-1')).toBe('과목 정보를 찾을 수 없어요.')
  expect(error('RM003', null)).toBe('삭제할 이수 기록이 없어요.')
  expect(recordEligibility(defaultPlan, 'RM002', '1-2')).toMatchObject({
    allowed: true,
    reason: '',
    placement: { id: '1-2-RM002' },
  })
})

test('이수로 기록한 과목은 계획과 선배 가져오기에서 이수 완료로 보고 다시 담지 않는다', () => {
  const plan = recordCourse(defaultPlan, 'RM003', '1-1').plan
  expect(courseEligibility(plan, 'RM003', '2-1')).toMatchObject({
    allowed: false,
    reason: '이미 이수한 과목이에요.',
  })
  const option = importOptions(plan, 'S01')
    .flatMap((semester) => semester.items)
    .find((item) => item.sourceId === 'RM003')
  expect(option).toMatchObject({ completed: true, existingTerm: '1-1' })
})

test('저장한 이수 기록은 복원하되 학적 학기 이후에 놓인 기록은 버린다', () => {
  const withRecords = recordCourse(
    recordCourse(defaultPlan, 'RM003', '1-1').plan,
    'RM002',
    '1-2',
  ).plan
  const saved = JSON.parse(JSON.stringify(withRecords))
  const restored = restorePlan(saved)!
  expect(courseRows(restored)).toEqual(courseRows(withRecords))

  const earlier = restorePlan({ ...saved, studentTerm: '1-1' })!
  expect(row(earlier, 'RM003')).toMatchObject({ slotType: 'record', term: '1-1' })
  expect(row(earlier, 'RM002')).toBeUndefined()
})
