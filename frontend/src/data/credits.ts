import { getCourse, type Placement } from './roadmate'

type CreditRow = Pick<Placement, 'courseId' | 'slotType'>

// 공모전 시연 기준이다. 실제 학년도별 졸업 요건은 별도 확인이 필요하다.
export const demoRequirements = [
  { category: '전공기초', target: 3 },
  { category: '전공필수', target: 15 },
  { category: '전공선택', target: 21 },
]
export const trackTarget = demoRequirements.reduce((total, row) => total + row.target, 0)

// 분반·요일·학수번호와 무관하게 과목당 한 번만 세고, 이수 기록을 우선한다.
function byCourse(selected: CreditRow[]) {
  const distinct = new Map<string, CreditRow>()
  for (const row of selected) {
    if (row.slotType === 'record' || !distinct.has(row.courseId)) distinct.set(row.courseId, row)
  }
  return Array.from(distinct.values())
}

export function earnedCredits(selected: CreditRow[]) {
  return byCourse(selected).reduce(
    (total, row) => (row.slotType === 'record' ? total + getCourse(row.courseId).credits : total),
    0,
  )
}

export function trackSummary(tracks: string[], selected: CreditRow[]) {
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
      // 표에는 실제 합계를, 진행률에는 이수를 먼저 반영한 구분별 충족분만 쓴다.
      const appliedEarned = Math.min(earned, target)
      const appliedPlanned = Math.min(planned, target - appliedEarned)
      return {
        category,
        target,
        earned,
        planned,
        appliedEarned,
        appliedPlanned,
        remaining: target - appliedEarned - appliedPlanned,
      }
    })
    // 한 구분의 초과 학점으로 다른 구분의 부족분을 채우지 않는다.
    return {
      track,
      rows,
      target: trackTarget,
      earned: rows.reduce((n, row) => n + row.earned, 0),
      planned: rows.reduce((n, row) => n + row.planned, 0),
      appliedEarned: rows.reduce((n, row) => n + row.appliedEarned, 0),
      appliedPlanned: rows.reduce((n, row) => n + row.appliedPlanned, 0),
      remaining: rows.reduce((n, row) => n + row.remaining, 0),
    }
  })
}
