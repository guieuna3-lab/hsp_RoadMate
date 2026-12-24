import { expect, test } from 'vitest'
import { credits, replaceCourse } from '../src/data/plan'
import { initialIds, placements } from '../src/data/roadmate'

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
