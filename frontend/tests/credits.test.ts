import { expect, test } from 'vitest'
import { earnedCredits, trackSummary } from '../src/data/credits'
import { demoTracks } from '../src/data/plan'
import { getCourse, initialPlacements, placements } from '../src/data/roadmate'

test('시연 4과목은 각 트랙의 계획에만 6학점씩 집계한다', () => {
  const summary = trackSummary(demoTracks, initialPlacements)
  expect(earnedCredits(initialPlacements)).toBe(0)
  for (const track of summary) {
    expect(track).toMatchObject({ target: 39, earned: 0, planned: 6, remaining: 33 })
    expect(track.rows.map((row) => row.target)).toEqual([3, 15, 21])
    expect(track.rows.map((row) => row.planned)).toEqual([0, 6, 0])
  }
})

test('학기를 바꾸거나 같은 과목을 중복 전달해도 한 번만 집계하며 서로 다른 과목 ID는 보존한다', () => {
  const rows = placements.filter((row) =>
    ['RM001', 'RM011', 'RM019', 'RM020'].includes(row.courseId),
  )
  const [bigData] = trackSummary([...demoTracks].reverse(), rows)
  expect(earnedCredits(rows)).toBe(3)
  expect(bigData).toMatchObject({ track: '빅데이터', earned: 3, planned: 9, remaining: 27 })
  expect(bigData.rows.map((row) => row.remaining)).toEqual([0, 12, 15])
})

test('전공선택이 기준을 넘더라도 다른 구분의 잔여 학점을 임의로 차감하지 않는다', () => {
  const options = placements.filter((row) => getCourse(row.courseId).category === '전공선택')
  const [, bigData] = trackSummary(demoTracks, options)
  const elective = bigData.rows[2]
  expect(elective.planned).toBeGreaterThan(elective.target)
  expect(elective.remaining).toBe(0)
  expect(bigData.remaining).toBe(18)
})
