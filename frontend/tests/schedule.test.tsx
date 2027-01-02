import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { ConflictNotice } from '../src/components/ConflictNotice'
import { placements } from '../src/data/roadmate'
import {
  candidateConflicts,
  describeConflict,
  findConflicts,
  overlapReason,
} from '../src/data/schedule'

const monday = (start: string, end: string) => [{ isoWeekday: 1, start, end }]
const a = { id: 'a', courseId: 'RM003', term: '2-1', meetings: monday('09:00', '10:30') }
const b = { id: 'b', courseId: 'RM005', term: '2-1', meetings: monday('10:00', '11:30') }
// a가 끝나는 10:30에 시작하므로 a와는 겹치지 않고 b와만 겹친다.
const c = { id: 'c', courseId: 'RM006', term: '2-1', meetings: monday('10:30', '12:00') }
const otherTerm = { ...b, id: 'd', term: '2-2' }
const otherDay = { ...b, id: 'e', meetings: [{ isoWeekday: 2, start: '09:00', end: '10:30' }] }

test('같은 학기·요일에서 겹치는 구간만 찾고 끝나는 시각에 시작하는 수업은 겹치지 않는다', () => {
  const conflicts = findConflicts([a, b, c, otherTerm, otherDay])
  expect(conflicts.map(({ ids, start, end }) => [ids, start, end])).toEqual([
    [['a', 'b'], '10:00', '10:30'],
    [['b', 'c'], '10:30', '11:30'],
  ])
  expect(describeConflict(conflicts[0])).toBe('월 10:00–10:30 · 자료구조 · 분류의 이해')
})

test('시연 데이터의 같은 학기 배치끼리는 수업 시간이 겹치지 않는다', () => {
  expect(findConflicts(placements)).toEqual([])
})

test('담거나 옮길 과목은 자신을 빼고 그 학기의 다른 수업과만 비교한다', () => {
  const moving = candidateConflicts([a, b, otherTerm], { ...a, meetings: monday('09:30', '10:15') })
  expect(moving.map((conflict) => conflict.ids)).toEqual([['a', 'b']])
  expect(overlapReason(moving, 'RM003')).toBe('시간 겹침 · 분류의 이해(월 10:00)')
  expect(overlapReason([], 'RM003')).toBe('')
  expect(candidateConflicts([b], { ...a, term: '3-1' })).toEqual([])
})

test('시간표 안내는 겹치는 수업이 있을 때만 표시한다', () => {
  const html = renderToStaticMarkup(<ConflictNotice conflicts={findConflicts([a, b])} />)
  expect(html).toContain('수업 시간이 겹쳐요')
  expect(html).toContain('월 10:00–10:30 · 자료구조 · 분류의 이해')
  expect(html).toContain('role="status"')
  expect(renderToStaticMarkup(<ConflictNotice conflicts={[]} />)).toBe('')
})
