import { expect, test } from 'vitest'
import { earnedCredits } from '../src/data/credits'
import { restoreDraft } from '../src/data/onboarding'
import { courseRows } from '../src/data/personalization'
import { createPlan, defaultPlan, demoTracks } from '../src/data/plan'
import { changeStudentTerm, recordCourse, recordsAfter } from '../src/data/planEdits'
import { decodeSession } from '../src/data/session'

const withRecords = recordCourse(
  recordCourse(defaultPlan, 'RM001', '1-1').plan,
  'RM002',
  '1-2',
).plan
const recorded = (ids: string[]) =>
  courseRows({ ...withRecords, ids })
    .filter((row) => row.slotType === 'record')
    .map((row) => row.courseId)

test('학적 학기를 앞당기면 그 이후의 이수 기록만 지우고 계획은 그대로 둔다', () => {
  expect(recordsAfter(withRecords, '1-1').map((row) => row.courseId)).toEqual(['RM002'])
  const { ok, plan } = changeStudentTerm(withRecords, '1-1')
  expect(ok).toBe(true)
  expect(plan.studentTerm).toBe('1-1')
  expect(plan.term).toBe('1-2')
  expect(recorded(plan.ids)).toEqual(['RM001'])
  expect(plan.items?.['1-2-RM002']).toBeUndefined()
  expect(plan.ids).toEqual(expect.arrayContaining(defaultPlan.ids))
})

test('학적 학기를 늦춰도 지난 학기가 된 계획을 이수로 바꾸지 않는다', () => {
  const { plan } = changeStudentTerm(withRecords, '2-2')
  expect(plan.studentTerm).toBe('2-2')
  expect(plan.term).toBe('3-1')
  expect(recorded(plan.ids)).toEqual(['RM001', 'RM002'])
  expect(earnedCredits(courseRows(plan))).toBe(6)
  expect(courseRows(plan).filter((row) => row.term === '2-1')).toEqual([
    expect.objectContaining({ courseId: 'RM007', slotType: 'plan' }),
  ])
  expect(changeStudentTerm(withRecords, '4-2').plan.term).toBe('4-2')
  expect(changeStudentTerm(withRecords, '1-2').plan).toBe(withRecords)
  expect(changeStudentTerm(withRecords, '5-1')).toMatchObject({
    ok: false,
    error: '등록되지 않은 학기예요.',
  })
})

test('새 계획은 고른 학기의 다음 학기부터 기본 과목을 담는다', () => {
  expect(createPlan(demoTracks, '2-2')).toMatchObject({
    studentTerm: '2-2',
    term: '3-1',
    ids: ['3-1-RM019'],
  })
})

test('온보딩 입력값은 고른 학기를 보존하고 이전 세션에는 계획의 학적 학기를 쓴다', () => {
  expect(restoreDraft({ studentTerm: '3-1' }).studentTerm).toBe('3-1')
  expect(restoreDraft({ studentTerm: '5-1' }, [], '2-2').studentTerm).toBe('2-2')
  expect(restoreDraft(undefined).studentTerm).toBe('1-2')

  const saved = changeStudentTerm(defaultPlan, '2-1').plan
  const draft = { tracks: demoTracks, keywords: [], filter: '전체', query: '' }
  const session = decodeSession(JSON.stringify({ version: 2, saved, draft }))
  expect(session?.draft.studentTerm).toBe('2-1')
})
