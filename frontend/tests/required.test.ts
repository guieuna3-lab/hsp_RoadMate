import { expect, test } from 'vitest'
import { earnedCredits, requiredCourses, trackSummary } from '../src/data/credits'
import { courseRows, unavailableCourses } from '../src/data/personalization'
import { defaultPlan, demoTracks } from '../src/data/plan'
import { addCourses, moveCourse, recordCourse, removeItem } from '../src/data/planEdits'
import { courses, getCourse } from '../src/data/roadmate'

const status = (track: string, plan = defaultPlan) => requiredCourses(track, courseRows(plan))
const labels = (track: string, plan = defaultPlan) =>
  Object.fromEntries(status(track, plan).courses.map((course) => [course.name, course.label]))
const itemOf = (plan: typeof defaultPlan, courseId: string) =>
  courseRows(plan).find((row) => row.courseId === courseId)!.id

test('필수과목은 RM-06 목록 순서대로 시연 데이터의 전공필수 과목과 미개설 참고 항목을 잇는다', () => {
  expect(status('지식정보문화').courses.map((course) => course.name)).toEqual([
    '지식의 세계',
    '서지정보의 이해',
    '지식문화경영',
    '도서관과 지식자원 관리',
    '도서관 데이터 구축 실습',
    '문헌정보학 캡스톤디자인',
    '문헌정보학 현장실습',
  ])
  expect(status('빅데이터').courses.map((course) => course.name)).toEqual([
    '빅데이터기초',
    '데이터마이닝',
    '데이터베이스설계',
    '빅데이터프로그래밍',
    '인공지능',
    '빅데이터 캡스톤디자인',
  ])
  // 목록의 시연 과목은 그 트랙의 전공필수 과목과 정확히 같고, 미개설 항목은 선배 자료에만 있다.
  for (const track of demoTracks) {
    const listed = status(track).courses.filter((course) => course.state !== 'unavailable')
    const required = courses.filter(
      (course) => course.track === track + '트랙' && course.category === '전공필수',
    )
    expect(listed.map((course) => course.id).sort()).toEqual(required.map((c) => c.id).sort())
  }
  expect(courses.some((course) => course.name === '문헌정보학 현장실습')).toBe(false)
  expect(unavailableCourses.map(({ id, status }) => [id, status])).toEqual([
    ['library-practice-2026', '2026년 미개설'],
  ])
})

test('새 계획은 계획 2과목씩이고 남음에는 미개설 과목도 센다', () => {
  expect(status('지식정보문화')).toMatchObject({ earned: 0, planned: 2, remaining: 5 })
  expect(status('빅데이터')).toMatchObject({ earned: 0, planned: 2, remaining: 4 })
  expect(labels('지식정보문화')).toEqual({
    '지식의 세계': '계획 · 2학년 1학기',
    '서지정보의 이해': '계획 · 2학년 2학기',
    지식문화경영: '남음',
    '도서관과 지식자원 관리': '남음',
    '도서관 데이터 구축 실습': '남음',
    '문헌정보학 캡스톤디자인': '남음',
    '문헌정보학 현장실습': '2026년 미개설',
  })
  expect(labels('빅데이터')).toMatchObject({
    빅데이터기초: '계획 · 2학년 2학기',
    데이터마이닝: '계획 · 3학년 1학기',
    데이터베이스설계: '남음',
  })
})

test('과목을 계획에 담고 옮기고 지우면 상태와 개수가 따라 바뀐다', () => {
  const added = addCourses(defaultPlan, ['RM024'], '3-1').plan
  expect(status('지식정보문화', added)).toMatchObject({ planned: 3, remaining: 4 })
  expect(labels('지식정보문화', added)['지식문화경영']).toBe('계획 · 3학년 1학기')

  const moved = moveCourse(added, itemOf(added, 'RM024'), '4-1').plan
  expect(labels('지식정보문화', moved)['지식문화경영']).toBe('계획 · 4학년 1학기')

  const removed = removeItem(moved, itemOf(moved, 'RM024'))
  expect(status('지식정보문화', removed)).toMatchObject({ planned: 2, remaining: 5 })
  expect(labels('지식정보문화', removed)['지식문화경영']).toBe('남음')
})

test('이수로 기록하면 이수 완료가 되고 기록을 지우면 다시 남음이 된다', () => {
  const unplanned = removeItem(defaultPlan, itemOf(defaultPlan, 'RM007'))
  expect(status('지식정보문화', unplanned)).toMatchObject({ earned: 0, planned: 1, remaining: 6 })

  const recorded = recordCourse(unplanned, 'RM007', '1-1')
  expect(recorded.ok).toBe(true)
  expect(status('지식정보문화', recorded.plan)).toMatchObject({
    earned: 1,
    planned: 1,
    remaining: 5,
  })
  expect(labels('지식정보문화', recorded.plan)['지식의 세계']).toBe('이수 완료')

  const erased = recordCourse(recorded.plan, 'RM007', null).plan
  expect(status('지식정보문화', erased)).toMatchObject({ earned: 0, planned: 1, remaining: 6 })
  expect(labels('지식정보문화', erased)['지식의 세계']).toBe('남음')
})

test('이수 기록과 수강 계획에 모두 있으면 이수 완료로 한 번만 센다', () => {
  const both = requiredCourses('지식정보문화', [
    { courseId: 'RM007', slotType: 'plan', term: '2-1' },
    { courseId: 'RM007', slotType: 'record', term: '1-1' },
  ])
  expect(both.courses[0]).toMatchObject({ name: '지식의 세계', label: '이수 완료' })
  expect(both).toMatchObject({ earned: 1, planned: 0, remaining: 6 })
})

test('트랙 순서를 바꿔도 각 트랙의 필수과목을 그 트랙에만 표시한다', () => {
  const reversed = [...demoTracks].reverse()
  const [first, second] = reversed.map((track) => status(track))
  expect(first.track).toBe('빅데이터')
  expect(
    first.courses.every(
      (c) => c.state === 'unavailable' || getCourse(c.id).track === '빅데이터트랙',
    ),
  ).toBe(true)
  expect(second.courses.map((course) => course.name)).toContain('문헌정보학 현장실습')
})

test('학수번호가 같은 데이터마이닝과 데이터베이스는 따로 담기고 따로 기록된다', () => {
  expect(getCourse('RM019').courseCode).toBe(getCourse('RM020').courseCode)
  const planned = addCourses(defaultPlan, ['RM020'], '3-1')
  expect(planned.ok).toBe(true)
  const rows = courseRows(planned.plan).filter((row) => ['RM019', 'RM020'].includes(row.courseId))
  expect(rows.map((row) => [row.courseId, row.term, row.slotType])).toEqual([
    ['RM019', '3-1', 'plan'],
    ['RM020', '3-1', 'plan'],
  ])
  expect(new Set(rows.map((row) => row.id)).size).toBe(2)
  const [, bigData] = trackSummary(demoTracks, courseRows(planned.plan))
  expect(bigData.rows.map((row) => row.planned)).toEqual([0, 6, 3])

  // 데이터마이닝을 계획에서 빼고 두 과목을 지난 학기 이수로 각각 기록한다.
  const unplanned = removeItem(planned.plan, itemOf(planned.plan, 'RM019'))
  const mining = recordCourse(unplanned, 'RM019', '1-1')
  expect(mining.ok).toBe(true)
  const database = recordCourse(
    removeItem(mining.plan, itemOf(mining.plan, 'RM020')),
    'RM020',
    '1-1',
  )
  expect(database.ok).toBe(true)
  const records = courseRows(database.plan).filter((row) => row.slotType === 'record')
  expect(records.map((row) => row.courseId).sort()).toEqual(['RM019', 'RM020'])
  expect(new Set(records.map((row) => row.id)).size).toBe(2)
  expect(earnedCredits(courseRows(database.plan))).toBe(6)
  expect(labels('빅데이터', database.plan)['데이터마이닝']).toBe('이수 완료')
  expect(status('빅데이터', database.plan)).toMatchObject({ earned: 1, planned: 1, remaining: 4 })
})
