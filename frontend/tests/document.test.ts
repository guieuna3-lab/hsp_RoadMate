import { expect, test } from 'vitest'
import { roadmapDocument } from '../src/data/document'
import { activityRows, courseRows } from '../src/data/personalization'
import { defaultPlan, goalNames, type PlanState } from '../src/data/plan'
import { changeStudentTerm, recordCourse, saveActivity } from '../src/data/planEdits'

const build = (plan: PlanState) => roadmapDocument(plan, courseRows(plan), activityRows(plan))

test('새 계획은 다음 학기부터 학기별 과목과 트랙별 계획 학점을 담는다', () => {
  const doc = build(defaultPlan)
  expect(doc.fileName).toBe('로드메이트_대표로드맵_1학년2학기')
  expect(doc.basis).toBe('1학년 2학기')
  expect(doc.semesters.map(({ term, planned }) => [term, planned])).toEqual([
    ['2-1', 3],
    ['2-2', 6],
    ['3-1', 3],
    ['3-2', 0],
    ['4-1', 0],
    ['4-2', 0],
  ])
  expect(doc.semesters[0].courses).toEqual(['지식의 세계'])
  expect(doc.semesters[1].courses).toEqual(['서지정보의 이해', '빅데이터기초'])
  expect(doc.tracks).toEqual([
    { track: '지식정보문화', earned: 0, planned: 6, target: 39 },
    { track: '빅데이터', earned: 0, planned: 6, target: 39 },
  ])
  expect(doc.earned).toBe(0)
  expect(doc.goal).toBeUndefined()
})

test('이수 기록은 실제 이수 학점에만 넣고 비교과 활동과 목표를 함께 적는다', () => {
  const recorded = recordCourse(defaultPlan, 'RM001', '1-1').plan
  const withActivity = saveActivity(recorded, {
    name: '교내 해커톤',
    category: '비교과',
    term: '2-2',
    status: '계획',
    memo: '',
  }).plan
  const doc = build({ ...withActivity, goal: { name: goalNames[0], years: 3 } })
  expect(doc.earned).toBe(3)
  expect(doc.tracks[1]).toMatchObject({ track: '빅데이터', earned: 3 })
  expect(doc.semesters.some((row) => row.term === '1-1')).toBe(false)
  expect(doc.semesters.find((row) => row.term === '2-2')?.activities).toEqual(['교내 해커톤'])
  expect(doc.goal).toEqual({ name: goalNames[0], years: 3 })
})

test('학적 학기가 늦어지면 계획이 남은 지난 학기만 문서에 남긴다', () => {
  const doc = build(changeStudentTerm(defaultPlan, '4-2').plan)
  expect(doc.fileName).toBe('로드메이트_대표로드맵_4학년2학기')
  expect(doc.semesters.map((row) => row.term)).toEqual(['2-1', '2-2', '3-1'])
})
