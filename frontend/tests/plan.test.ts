import { expect, test } from 'vitest'
import {
  buildSemesters,
  createPlan,
  credits,
  demoTracks,
  replaceCourse,
  restorePlan,
} from '../src/data/plan'
import {
  initialCalendarTerm,
  initialIds,
  placements,
  studentTerm,
  terms,
} from '../src/data/roadmate'

test('확정한 트랙의 기본 계획 4개로 8학기를 만들고 이수 기록은 비워 둔다', () => {
  const plan = createPlan(demoTracks, studentTerm)
  expect(plan.term).toBe(initialCalendarTerm)
  expect(plan.ids).toEqual(initialIds)
  const selected = placements.filter((row) => plan.ids.includes(row.id))
  const semesters = buildSemesters(selected, plan.tracks, plan.studentTerm)

  expect(semesters).toHaveLength(8)
  expect(semesters.map(({ term }) => term)).toEqual(terms)
  expect(semesters.map(({ credits }) => credits)).toEqual([0, 0, 3, 6, 3, 0, 0, 0])
  expect(credits(selected)).toBe(12)
  expect(credits(selected.filter((row) => row.slotType === 'record'))).toBe(0)
  expect(semesters.map(({ tag }) => tag)).toEqual([
    '지난 학기',
    '이번 학기',
    '다음 학기',
    '',
    '',
    '',
    '',
    '',
  ])
  expect(semesters[7].items).toEqual([])
})

test('트랙을 바꾸면 같은 학기에서 1트랙 과목이 먼저 보인다', () => {
  const selected = placements.filter((row) => row.initiallySelected)
  const order = (tracks: string[]) => {
    const plan = createPlan(tracks, studentTerm)
    const semesters = buildSemesters(selected, plan.tracks, plan.studentTerm)
    return semesters.find((s) => s.term === '2-2')!.items.map((row) => row.courseId)
  }
  expect(order(['지식정보문화', '빅데이터'])).toEqual(['RM014', 'RM012'])
  expect(order(['빅데이터', '지식정보문화'])).toEqual(['RM012', 'RM014'])
})

test('현재 학기에 따라 다음 학기와 신규 기본 배치의 범위가 바뀐다', () => {
  const plan = createPlan(demoTracks, '2-2')
  expect(plan.term).toBe('3-1')
  expect(plan.ids).toEqual(['3-1-RM019'])
  const semesters = buildSemesters([], plan.tracks, plan.studentTerm)
  expect(semesters[3]).toMatchObject({ tag: '이번 학기', isRecord: true })
  expect(semesters[4]).toMatchObject({ tag: '다음 학기', isRecord: false })
  expect(createPlan(demoTracks, '4-2')).toMatchObject({ term: '4-2', ids: [] })
})

test('기존 세션은 누락된 기본 과목을 재생성하지 않고 원래 표시 학기를 복원한다', () => {
  const legacy = { tracks: demoTracks, term: '1-1', ids: ['1-1-RM001', '2-1-RM003'] }
  const restored = restorePlan(legacy)
  expect(restored).toEqual({ ...legacy, studentTerm })
  expect(restorePlan({ ...legacy, studentTerm: '2-2' })).toEqual({ ...legacy, studentTerm: '2-2' })
})

test('재확정해도 기존 이수·추가 과목과 동일 학수번호의 다른 과목을 보존한다', () => {
  const previous = {
    ...createPlan(demoTracks, studentTerm),
    term: '1-2',
    ids: ['1-2-RM001', '2-1-RM003', '3-1-RM020', '2-1-RM007'],
  }
  const tracks = ['빅데이터', '지식정보문화']
  const plan = createPlan(tracks, studentTerm, previous)
  expect(plan.tracks).toEqual(tracks)
  expect(plan.term).toBe('1-2')
  expect(plan.ids).toEqual([...new Set([...previous.ids, ...initialIds])])
  expect(plan.ids).toContain('3-1-RM019')
  expect(createPlan(tracks, studentTerm, plan)).toEqual(plan)
})

test('복원 시 알 수 없는 배치와 같은 과목의 중복 배치를 걸러낸다', () => {
  const ids = ['3-1-RM011', '2-1-RM011', '3-1-RM011', '1-2-RM001', '삭제된 배치', null]
  expect(restorePlan({ ids, tracks: demoTracks, term: '3-1' })?.ids).toEqual([
    '3-1-RM011',
    '1-2-RM001',
  ])
})

test('잘못된 학기 또는 중복·미지원 트랙으로 계획을 만들거나 복원하지 않는다', () => {
  for (const tracks of [[], ['빅데이터'], ['빅데이터', '빅데이터'], ['빅데이터', '미지원']]) {
    expect(() => createPlan(tracks, studentTerm)).toThrow()
    expect(restorePlan({ ids: [], tracks, term: '1-1' })).toBeUndefined()
  }
  expect(() => createPlan(demoTracks, '5-1')).toThrow()
  expect(
    restorePlan({ tracks: demoTracks, term: '1-1', studentTerm: '5-1', ids: [] }),
  ).toBeUndefined()
  expect(restorePlan(null)).toBeUndefined()
})

test('선배 과목을 두 번 담아도 중복되지 않고 이수 학점에는 포함되지 않는다', () => {
  const item = placements.find((row) => !row.initiallySelected && row.term === '2-1')!
  const once = replaceCourse(initialIds, item.courseId, item)
  const twice = replaceCourse(once, item.courseId, item)
  const rows = placements.filter((row) => twice.includes(row.id))
  expect(twice).toEqual(once)
  expect(credits(rows.filter((row) => row.term === '2-1'))).toBe(6)
  expect(credits(rows.filter((row) => row.slotType === 'record'))).toBe(0)
  expect(replaceCourse(twice, item.courseId)).toEqual(initialIds)
})

test('이수 학기를 변경하면 이전 학기의 배치를 지운다', () => {
  const first = placements.find((row) => row.term === '1-1')!
  const next = placements.find((row) => row.courseId === first.courseId && row.term === '1-2')!
  const changed = replaceCourse([first.id], next.courseId, next)
  expect(changed).toEqual([next.id])
  expect(replaceCourse(changed, next.courseId)).toEqual([])
})
