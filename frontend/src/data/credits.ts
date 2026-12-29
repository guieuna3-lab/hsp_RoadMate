import { getCourse, type Placement } from './roadmate'

// 공모전 시연 기준이다. 실제 학년도별 졸업 요건은 별도 확인이 필요하다.
export const demoRequirements = [
  { category: '전공기초', target: 3 },
  { category: '전공필수', target: 15 },
  { category: '전공선택', target: 21 },
]
export const trackTarget = demoRequirements.reduce((total, row) => total + row.target, 0)

// 분반·요일·학수번호와 무관하게 과목당 한 번만 세고, 이수 기록을 우선한다.
function byCourse(selected: Placement[]) {
  const distinct = new Map<string, Placement>()
  for (const row of selected) {
    if (row.slotType === 'record' || !distinct.has(row.courseId)) distinct.set(row.courseId, row)
  }
  return Array.from(distinct.values())
}

export function earnedCredits(selected: Placement[]) {
  return byCourse(selected).reduce(
    (total, row) => (row.slotType === 'record' ? total + getCourse(row.courseId).credits : total),
    0,
  )
}

export function trackSummary(tracks: string[], selected: Placement[]) {
  const courses = byCourse(selected).map(({ courseId, slotType }) => ({
    ...getCourse(courseId),
    slotType,
  }))
  return tracks.map((track) => {
    const rows = demoRequirements.map(({ category, target }) => {
      let earned = 0
      let planned = 0
      for (const course of courses) {
        if (course.track !== track + '트랙' || course.category !== category) continue
        if (course.slotType === 'record') earned += course.credits
        if (course.slotType === 'plan') planned += course.credits
      }
      return {
        category,
        target,
        earned,
        planned,
        remaining: Math.max(0, target - earned - planned),
      }
    })
    // 한 구분의 초과 학점으로 다른 구분의 부족분을 채우지 않는다.
    return {
      track,
      rows,
      target: trackTarget,
      earned: rows.reduce((n, row) => n + row.earned, 0),
      planned: rows.reduce((n, row) => n + row.planned, 0),
      remaining: rows.reduce((n, row) => n + row.remaining, 0),
    }
  })
}
