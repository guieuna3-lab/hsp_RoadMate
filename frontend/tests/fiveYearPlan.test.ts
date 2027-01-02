import { expect, test } from 'vitest'
import { roadmapDocument } from '../src/data/document'
import { restoreDraft } from '../src/data/onboarding'
import { activityRows, courseRows } from '../src/data/personalization'
import {
  createPlan,
  defaultPlan,
  fiveYearPlanLimit,
  goalNames,
  restorePlan,
  type PlanState,
} from '../src/data/plan'
import { changeStudentTerm, saveGoal } from '../src/data/planEdits'
import { decodeSession, readSession, saveSession, sessionKey } from '../src/data/session'

const note = '1년 차: 정보처리기사 취득\n\n3년 차: 공공기관 데이터 직무 이직 준비'
const build = (plan: PlanState) => roadmapDocument(plan, courseRows(plan), activityRows(plan))

function memory() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

test('목표를 고르지 않아도 5년 계획 글만 저장하고 줄바꿈은 그대로, 앞뒤 공백만 지운다', () => {
  const saved = saveGoal(defaultPlan, undefined, '\n  ' + note + '  \n')
  expect(saved.fiveYearPlan).toBe(note)
  expect(saved).not.toHaveProperty('goal')

  // 목표와 함께 저장했다가 글을 모두 지우면 목표만 남는다.
  const goal = { name: goalNames[1], years: 5 } as const
  const both = saveGoal(saved, goal, note)
  expect(both).toMatchObject({ goal, fiveYearPlan: note })
  const cleared = saveGoal(both, goal, '   ')
  expect(cleared.goal).toEqual(goal)
  expect(cleared).not.toHaveProperty('fiveYearPlan')
})

test('5년 계획은 500자까지만 저장하고 Windows 줄바꿈도 한 줄바꿈으로 맞춘다', () => {
  const long = '가'.repeat(fiveYearPlanLimit + 20)
  expect(saveGoal(defaultPlan, undefined, long).fiveYearPlan).toHaveLength(fiveYearPlanLimit)
  expect(saveGoal(defaultPlan, undefined, '첫 줄\r\n둘째 줄').fiveYearPlan).toBe('첫 줄\n둘째 줄')
})

test('5년 계획이 없던 예전 저장값도 그대로 복원하고 잘못된 값은 버린다', () => {
  // 이 기능 전의 저장값에는 fiveYearPlan이 없다.
  const before = { ...defaultPlan, goal: { name: goalNames[0], years: 3 } }
  const restored = restorePlan(JSON.parse(JSON.stringify(before)))!
  expect(restored.goal).toEqual(before.goal)
  expect(restored.ids).toEqual(defaultPlan.ids)
  expect(restored).not.toHaveProperty('fiveYearPlan')

  for (const broken of [42, null, ['목표'], { text: note }, '   ']) {
    const plan = restorePlan({ ...before, fiveYearPlan: broken })!
    expect(plan.goal).toEqual(before.goal)
    expect(plan).not.toHaveProperty('fiveYearPlan')
  }
  const tooLong = restorePlan({ ...before, fiveYearPlan: 'A'.repeat(fiveYearPlanLimit + 1) })!
  expect(tooLong.fiveYearPlan).toHaveLength(fiveYearPlanLimit)
})

test('예전 v2 문자열을 읽고 5년 계획을 더해 저장해도 다시 읽을 수 있다', () => {
  const storage = memory()
  const draft = restoreDraft(undefined, defaultPlan.tracks, defaultPlan.studentTerm)
  const old = JSON.stringify({ version: 2, saved: defaultPlan, draft })
  expect(decodeSession(old)?.saved).not.toHaveProperty('fiveYearPlan')

  storage.setItem(sessionKey, old)
  const session = readSession(storage)
  const saved = saveGoal(session.saved!, undefined, note)
  expect(saveSession(storage, { ...session, saved })).toBe('saved')
  expect(readSession(storage).saved?.fiveYearPlan).toBe(note)
})

test('트랙을 다시 고르거나 학적 학기를 바꿔도 5년 계획을 유지한다', () => {
  const saved = saveGoal(defaultPlan, undefined, note)
  expect(createPlan([...saved.tracks].reverse(), saved.studentTerm, saved).fiveYearPlan).toBe(note)
  expect(changeStudentTerm(saved, '2-2').plan.fiveYearPlan).toBe(note)
})

test('대표 로드맵 문서는 5년 계획 글을 그대로 담고 없으면 빈 값을 준다', () => {
  expect(build(defaultPlan).fiveYearPlan).toBe('')
  expect(build(saveGoal(defaultPlan, undefined, note)).fiveYearPlan).toBe(note)
})
