import { buildSemesters } from '../data/plan'
import { isUpcoming, type PlannedCourse } from '../data/personalization'
import { getCourse, placements, type Placement } from '../data/roadmate'
import { activities, type ActivityPlacement } from '../data/seniors'
import type { Plan } from '../usePlan'

type CourseRow = Pick<Placement, 'id' | 'term' | 'courseId' | 'slotType'>
type ActivityRow = Pick<ActivityPlacement, 'id' | 'term' | 'name' | 'category'> & {
  status?: string
}

function toItem(row: CourseRow | ActivityRow) {
  if ('courseId' in row) {
    const course = getCourse(row.courseId)
    return {
      id: row.id,
      term: row.term,
      name: course.name,
      category: course.category,
      course,
      isRecord: row.slotType === 'record',
    }
  }
  return {
    id: row.id,
    term: row.term,
    name: row.name,
    category: row.category,
    status: row.status,
    course: undefined,
    isRecord: false,
  }
}

export type RoadmapItem = ReturnType<typeof toItem>

// 실제 배치가 없는 계획에 같은 과목의 다른 학기 시간을 가져오지 않는다.
export function pendingLabel(row: Placement | PlannedCourse) {
  if ('source' in row && !row.placementId)
    return row.slotType === 'record' ? '수업 시간 기록 없음' : '개설 미확정 · 시간 미정'
  return row.meetings.length ? null : '시간 미정'
}

export function meetingLabels(row: PlannedCourse) {
  const pending = pendingLabel(row)
  if (pending) return [pending]
  return row.meetings.map(
    ({ isoWeekday, start, end }) =>
      '일월화수목금토'[isoWeekday % 7] + '요일 ' + start + ' – ' + end,
  )
}

// 이수와 계획이 섞인 학기도 두 상태를 나눠 보여준다. 빈 학기에는 해당 학기의 기본 지표만 표시한다.
export function semesterLabels({
  earned,
  planned,
  isUpcoming,
}: ReturnType<typeof buildSemesters>[number]) {
  const labels = []
  if (earned || (!planned && !isUpcoming))
    labels.push({ text: '이수 ' + earned + '학점', recorded: true })
  if (planned || (!earned && isUpcoming))
    labels.push({ text: '계획 ' + planned + '학점', recorded: false })
  return labels
}

// 교과·비교과는 표시할 때만 합친다. 학점 계산에는 교과목 배치만 전달한다.
export function roadmapTerms(plan: Plan) {
  const priority = new Set(plan.state.priorityIds)
  return buildSemesters(plan.selected, plan.tracks, plan.studentTerm).map((semester) => {
    const extras = plan.activities.filter((item) => item.term === semester.term)
    const rows = [...semester.items, ...extras]
      .map(toItem)
      .sort((a, b) => Number(priority.has(b.id)) - Number(priority.has(a.id)))
    return { ...semester, rows }
  })
}

export function availableItems(plan: Plan) {
  const courseIds = new Set(plan.selected.map((row) => row.courseId))
  const activityIds = new Set(plan.activities.map((row) => row.activityId))
  const courses = placements.filter(
    (row) =>
      row.slotType === 'plan' && isUpcoming(plan.state, row.term) && !courseIds.has(row.courseId),
  )
  // 여러 선배가 공유하는 활동은 기존 배치 중 하나만 제시한다.
  const extras = activities.filter((row) => {
    if (!isUpcoming(plan.state, row.term) || activityIds.has(row.activityId)) return false
    activityIds.add(row.activityId)
    return true
  })
  const featured = [
    courses.find((row) => row.courseId === 'RM013'),
    extras.find((row) => row.activityId === 'data-lecture'),
  ].filter((row) => row !== undefined)
  const rest = [...courses, ...extras].filter((row) => !featured.includes(row))
  return { featured: featured.map(toItem), rest: rest.map(toItem) }
}
