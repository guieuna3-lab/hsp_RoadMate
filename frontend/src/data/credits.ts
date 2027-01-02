import { unavailableCourses } from './personalization'
import { termLabel } from './plan'
import { getCourse, terms, type Placement } from './roadmate'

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

// RM-06 시안의 트랙별 필수과목과 표시 순서. 시연 과목은 과목 ID로 잇는다.
// 과목 데이터가 없는 미개설 과목은 선배 자료에 있는 미개설 참고 항목의 ID로 잇는다.
const requiredIds: Record<string, string[]> = {
  지식정보문화: ['RM007', 'RM014', 'RM024', 'RM026', 'RM039', 'RM036', 'library-practice-2026'],
  빅데이터: ['RM012', 'RM019', 'RM025', 'RM034', 'RM038', 'RM033'],
}

export type RequiredState = 'earned' | 'planned' | 'remaining' | 'unavailable'
export type RequiredCourse = { id: string; name: string; state: RequiredState; label: string }
type RequiredRow = Pick<Placement, 'courseId' | 'slotType' | 'term'>

function requiredCourse(id: string, selected: RequiredRow[]): RequiredCourse {
  const closed = unavailableCourses.find((item) => item.id === id)
  if (closed) return { id, name: closed.name, state: 'unavailable', label: closed.status }
  const name = getCourse(id).name
  const rows = selected.filter((row) => row.courseId === id)
  // 이수 기록과 수강 계획에 모두 있으면 이수 완료로 본다.
  if (rows.some((row) => row.slotType === 'record'))
    return { id, name, state: 'earned', label: '이수 완료' }
  const [term] = rows
    .filter((row) => row.slotType === 'plan')
    .map((row) => row.term)
    .sort((a, b) => terms.indexOf(a) - terms.indexOf(b))
  if (term) return { id, name, state: 'planned', label: '계획 · ' + termLabel(term) }
  return { id, name, state: 'remaining', label: '남음' }
}

// 트랙 이름으로 필수과목을 찾으므로 트랙 순서와 무관하다. 남음에는 미개설 과목도 센다.
// 트랙별 학점 합계(trackSummary)와는 따로 계산한다.
export function requiredCourses(track: string, selected: RequiredRow[]) {
  const courses = (requiredIds[track] ?? []).map((id) => requiredCourse(id, selected))
  const earned = courses.filter((course) => course.state === 'earned').length
  const planned = courses.filter((course) => course.state === 'planned').length
  return { track, courses, earned, planned, remaining: courses.length - earned - planned }
}
