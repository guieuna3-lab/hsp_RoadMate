import { expect, test } from 'vitest'
import { courses, getCourse, initialIds, placements, seniors, terms } from '../src/data/roadmate'

test('학수번호가 같은 과목도 개별 과목 ID로 구분한다', () => {
  const sharedCode = courses.filter((course) => course.courseCode === 'V022003')
  const names = sharedCode.map(({ id }) => getCourse(id).name)
  expect(names.sort()).toEqual(['데이터마이닝', '데이터베이스'])
  expect(new Set(courses.map((course) => course.id)).size).toBe(courses.length)
})

test('처음에는 계획 과목 4개만 선택되며 다음 학기에는 지식의 세계가 표시된다', () => {
  const selected = placements.filter((item) => initialIds.includes(item.id))
  expect(selected).toHaveLength(4)
  expect(selected.every((item) => item.slotType === 'plan')).toBe(true)
  const next = selected.filter((item) => item.term === '2-1')
  expect(next.map((item) => getCourse(item.courseId).name)).toEqual(['지식의 세계'])
})

test('선배별 2학년 1학기 수업은 주 2회여도 학점을 한 번만 센다', () => {
  const totals = seniors.map(({ id }) => {
    const plan = placements.filter((item) => item.term === '2-1' && item.seniorIds.includes(id))
    return plan.reduce((sum, item) => sum + getCourse(item.courseId).credits, 0)
  })
  expect(totals).toEqual([15, 15, 12])
})

test('각 학기의 시연 수업은 평일 09시부터 18시 안에 겹치지 않게 배치된다', () => {
  expect(new Set(placements.map((item) => item.id)).size).toBe(placements.length)
  for (const { courseId, term, meetings } of placements) {
    expect(getCourse(courseId).id).toBe(courseId)
    expect(terms).toContain(term)
    expect(meetings).toHaveLength(2)
    for (const { isoWeekday, start, end } of meetings) {
      expect([1, 2, 3, 4, 5]).toContain(isoWeekday)
      expect('09:00' <= start && start < end && end <= '18:00').toBe(true)
    }
  }

  for (const term of terms) {
    const week = placements
      .filter((item) => item.term === term)
      .flatMap((item) => item.meetings)
      .sort((a, b) => a.start.localeCompare(b.start))
    for (const day of [1, 2, 3, 4, 5]) {
      const slots = week.filter((item) => item.isoWeekday === day)
      let previousEnd = '09:00'
      for (const { start, end } of slots) {
        expect(previousEnd <= start).toBe(true)
        previousEnd = end
      }
    }
  }
})
