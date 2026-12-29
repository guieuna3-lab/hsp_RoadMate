import { expect, test } from 'vitest'
import { applyImport, importOptions } from '../src/data/importPlan'
import { createPlan, credits, demoTracks, replaceCourse, restorePlan } from '../src/data/plan'
import { courses, placements, studentTerm, terms } from '../src/data/roadmate'
import { activities, getSeniorTerms, profiles, sameTracks } from '../src/data/seniors'

const fresh = () => createPlan(demoTracks, studentTerm)
const selected = (ids: string[]) => placements.filter((row) => ids.includes(row.id))

test('교과 40개와 배치 47개를 유지하고 선배별 활동 배치 10개를 활동 9개에 연결한다', () => {
  expect(courses).toHaveLength(40)
  expect(placements).toHaveLength(47)
  expect(activities).toHaveLength(10)
  expect(new Set(activities.map((row) => row.id)).size).toBe(10)
  expect(new Set(activities.map((row) => row.activityId)).size).toBe(9)
  expect(profiles).toHaveLength(3)
  for (const profile of profiles) {
    const semesters = getSeniorTerms(profile.seniorId)
    expect(semesters.map((row) => row.term)).toEqual(terms)
    expect(semesters.flatMap((row) => row.courses)).toHaveLength(28)
    expect(semesters.find((row) => row.term === '1-2')?.courses).toEqual([])
    expect(sameTracks(profile, [...demoTracks].reverse())).toBe(true)
    expect(sameTracks(profile, ['빅데이터', '다른 트랙'])).toBe(false)
  }
})

test.each([
  { senior: 'S01', count: 26 },
  { senior: 'S02', count: 25 },
  { senior: 'S03', count: 25 },
])(
  '$senior 신규 세션에서 $count개 선택 가능하며 확정 전에는 원본을 유지한다',
  ({ senior, count }) => {
    const plan = fresh()
    const items = importOptions(plan, senior).flatMap((row) => row.items)
    const available = items.filter((item) => item.status === 'available')
    expect(available).toHaveLength(count)
    expect(available.filter((item) => item.kind === 'course')).toHaveLength(22)
    expect(available.filter((item) => item.kind === 'activity')).toHaveLength(count - 22)
    expect(items.filter((item) => item.status === 'added')).toHaveLength(4)
    expect(items.find((item) => item.name === '문헌정보학 현장실습')?.status).toBe('unavailable')
    expect(applyImport(plan, senior, []).plan).toEqual(fresh())
    expect(plan).toEqual(fresh())
  },
)

test('자료구조를 한 번만 담고 삭제하면 수업과 학점이 원래 상태로 돌아온다', () => {
  const initial = fresh()
  const ids = ['2-1-RM003', '2-1-RM003']
  const { plan, result } = applyImport(initial, 'S01', ids)
  expect(result).toMatchObject({ courseCount: 1, activityCount: 0, credits: 3 })
  expect(credits(selected(plan.ids).filter((row) => row.term === '2-1'))).toBe(6)
  expect(applyImport(plan, 'S01', ids).plan).toEqual(plan)
  expect(replaceCourse(plan.ids, 'RM003', null)).toEqual(initial.ids)
  expect(initial).toEqual(fresh())
})

test('이전·현재 학기, 미개설, 다른 선배의 항목과 알 수 없는 ID는 저장하지 않는다', () => {
  const initial = createPlan(demoTracks, '2-2')
  const before = { ...initial, ids: [...initial.ids, '1-2-RM001'] }
  const { plan } = applyImport(before, 'S01', [
    '1-1-RM001',
    '1-1-RM002',
    '2-1-RM003',
    '2-2-RM013',
    'S01-2-2-sqld',
    'library-practice-2026',
    '3-2-RM030',
    'S03-4-1-career-camp',
    'unknown',
    '3-1-RM020',
  ])
  expect(plan.ids).toEqual([...before.ids, '3-1-RM020'])
  expect(plan.activityIds ?? []).toEqual([])
  expect(credits(selected(plan.ids).filter((row) => row.slotType === 'record'))).toBe(3)
})

test('혼합 선택 시 로드맵은 첫 추가 항목, 시간표는 첫 신규 수업의 학기를 연다', () => {
  const { plan, result } = applyImport(fresh(), 'S01', [
    '4-2-RM038',
    '3-1-RM020',
    '2-1-RM007',
    'S01-2-2-sqld',
  ])
  expect(result).toMatchObject({ courseCount: 2, activityCount: 1, credits: 6, firstTerm: '2-2' })
  expect(plan.term).toBe('3-1')
  expect(plan.activityIds).toEqual(['S01-2-2-sqld'])
  expect(plan.ids).toEqual(expect.arrayContaining(['3-1-RM019', '3-1-RM020', '4-2-RM038']))
  expect(credits(selected(plan.ids))).toBe(18)
})

test('다른 선배가 추천한 확률및통계와 ADsP는 먼저 담은 배치를 유지한다', () => {
  const before = applyImport(fresh(), 'S01', ['3-1-RM011', 'S01-3-2-adsp']).plan
  const ids = ['2-1-RM011', 'S03-3-2-adsp']
  const items = importOptions(before, 'S03').flatMap((row) => row.items)
  for (const id of ids) expect(items.find((item) => item.id === id)?.status).toBe('added')
  expect(applyImport(before, 'S03', ids).plan).toEqual(before)
  expect(before.term).toBe('3-1')
})

test('기존 세션에 활동만 더하면 시간표가 유지되고 복원·트랙 재선택 후에도 남는다', () => {
  const legacy = restorePlan({
    tracks: demoTracks,
    ids: [...fresh().ids, '1-1-RM002'],
    term: '4-2',
  })!
  const { plan, result } = applyImport(legacy, 'S01', ['S01-3-2-adsp'])
  expect(result).toMatchObject({ courseCount: 0, activityCount: 1, credits: 0, firstTerm: '3-2' })
  expect(plan).toMatchObject({ ids: legacy.ids, term: '4-2', activityIds: ['S01-3-2-adsp'] })
  const restored = restorePlan({
    ...plan,
    activityIds: ['S01-3-2-adsp', null, 'S03-3-2-adsp', 'unknown'],
  })
  expect(restored).toEqual(plan)
  const tracks = [...demoTracks].reverse()
  expect(createPlan(tracks, studentTerm, restored)).toEqual({ ...plan, tracks })
})
