import type { PlanState } from './plan'
import { courses, getCourse, placements, terms, type Placement } from './roadmate'
import { activities } from './seniors'
import seniorDemo from './seniors.demo.json'

export const activityCategories = [...new Set(seniorDemo.activities.map((entry) => entry.category))]
export const activityStatuses = ['계획', '진행 중', '완료'] as const
export const unavailableCourses = seniorDemo.unavailable

export type ActivityInput = {
  name: string
  category: string
  term: string
  status: (typeof activityStatuses)[number]
  memo: string
}

export type PlannedActivity = ActivityInput & {
  id: string
  activityId?: string
  source: 'direct' | 'senior' | 'legacy'
  seniorId?: string
}

export type CourseItem = {
  id: string
  courseId: string
  term: string
  placementId?: string
  source: 'initial' | 'direct' | 'senior' | 'legacy' | 'record'
  seniorId?: string
}

export type PersonalItem = CourseItem | PlannedActivity
export type PlannedCourse = CourseItem &
  Pick<Placement, 'slotType' | 'meetings' | 'colorIndex' | 'gridLabel'>

const byPlacement = new Map(placements.map((row) => [row.id, row]))
const byActivity = new Map(activities.map((row) => [row.id, row]))

// 배치 ID로 시작한 기존 항목도 이동할 때는 개인 ID를 그대로 유지한다.
export function itemFromDemo(
  id: string,
  source: CourseItem['source'],
  seniorId?: string,
): PersonalItem | undefined {
  const course = byPlacement.get(id)
  if (course)
    return {
      id,
      courseId: course.courseId,
      term: course.term,
      placementId: course.id,
      source: course.slotType === 'record' ? 'record' : source,
      seniorId,
    }
  const activity = byActivity.get(id)
  if (activity && (source === 'legacy' || source === 'direct' || source === 'senior'))
    return {
      id,
      name: activity.name,
      category: activity.category,
      term: activity.term,
      activityId: activity.activityId,
      source,
      seniorId: seniorId ?? activity.seniorId,
      status: '계획',
      memo: '',
    }
}

export function entry(plan: PlanState, id: string) {
  return plan.items?.[id] ?? itemFromDemo(id, 'legacy')
}

export function courseRows(plan: PlanState): PlannedCourse[] {
  return plan.ids.flatMap((id) => {
    const item = entry(plan, id)
    if (!item || !('courseId' in item)) return []
    const row = item.placementId ? byPlacement.get(item.placementId) : undefined
    const target = row?.courseId === item.courseId && row.term === item.term ? row : undefined
    // 시간은 현재 배치에서만 읽는다. 미확정 항목과 시간 기록이 없는 이수에는 그리드 수업이 없다.
    return [
      {
        ...item,
        placementId: target?.id,
        slotType: item.source === 'record' ? 'record' : (target?.slotType ?? 'plan'),
        meetings: target?.meetings ?? [],
        gridLabel: target?.gridLabel ?? getCourse(item.courseId).name,
        colorIndex: target?.colorIndex ?? 0,
      },
    ]
  })
}

export function activityRows(plan: PlanState): PlannedActivity[] {
  return (plan.activityIds ?? []).flatMap((id) => {
    const item = entry(plan, id)
    return item && !('courseId' in item) ? [item] : []
  })
}

export function courseInPlan(plan: PlanState, courseId: string) {
  return courseRows(plan).find((row) => row.courseId === courseId)
}
export function activityInPlan(plan: PlanState, activityId: string) {
  return activityRows(plan).find((row) => row.activityId === activityId)
}

export function normalizeName(text: string) {
  return text.normalize('NFC').replace(/\s+/g, '').toLowerCase()
}

type Filters = { query: string; track: string; category: string; offered: string }
function matchesSemester(offered: string, semester: string) {
  return offered.split(',').some((value) => value.trim() === semester)
}
function offeredIn(offered: string, term: string) {
  return matchesSemester(offered, term.split('-')[1] + '학기')
}
function termName(term: string) {
  const [year, semester] = term.split('-')
  return year + '학년 ' + semester + '학기'
}
export function filterCourses({ query, track, category, offered }: Filters) {
  const key = normalizeName(query)
  return courses.filter(
    (course) =>
      (!key || [course.name, course.courseCode].some((v) => normalizeName(v).includes(key))) &&
      (!track || track === course.track) &&
      (!category || category === course.category) &&
      (!offered || matchesSemester(course.offered, offered)),
  )
}

// 과목 추가에서 미개설 안내는 검색어가 없거나 검색어가 그 과목명과 맞을 때만 보여 준다.
export function matchingUnavailable(query: string) {
  const key = normalizeName(query)
  return unavailableCourses.filter((item) => !key || normalizeName(item.name).includes(key))
}

type Eligibility = {
  allowed: boolean
  reason: string
  needsConfirmation: boolean
  placement?: Placement
  existing?: PlannedCourse
}

export function isUpcoming(plan: PlanState, term: string) {
  const current = terms.indexOf(plan.studentTerm)
  return current >= 0 && terms.indexOf(term) > current
}

// 시연 정책. offered는 개설 가능 학기만 뜻하며 분반과 수업 시간은 배치로만 판단한다.
export function courseEligibility(
  plan: PlanState,
  courseId: string,
  term: string,
  movingId?: string,
): Eligibility {
  const blocked = (reason: string, existing?: PlannedCourse) => ({
    allowed: false,
    reason,
    needsConfirmation: false,
    existing,
  })
  const course = courses.find((row) => row.id === courseId)
  if (unavailableCourses.some((item) => item.id === courseId)) return blocked('미개설 과목이에요.')
  if (!course) return blocked('과목 정보를 찾을 수 없어요.')
  const existing = courseInPlan(plan, courseId)
  if (existing?.slotType === 'record') return blocked('이미 이수한 과목이에요.', existing)
  if (movingId && existing?.id !== movingId) return blocked('이동할 과목을 찾을 수 없어요.')
  if (existing && !movingId) return blocked(termName(existing.term) + '에 이미 담았어요.', existing)
  if (existing?.term === term) return blocked('현재 담긴 학기예요.', existing)
  if (!isUpcoming(plan, term)) return blocked('다음 학기부터 담을 수 있어요.')
  if (!offeredIn(course.offered, term))
    return blocked('개설 학기가 아니에요. 개설 가능 학기 · ' + course.offered)
  const placement = placements.find(
    (row) => row.term === term && row.courseId === courseId && row.slotType === 'plan',
  )
  return {
    allowed: true,
    placement,
    needsConfirmation: !placement,
    reason: !placement ? '개설 미확정 · 시간 미정' : !placement.meetings.length ? '시간 미정' : '',
  }
}

export type RecordEligibility = {
  allowed: boolean
  reason: string
  placement?: Placement
  existing?: PlannedCourse
}

// 이수 기록은 지난 학기와 이번 학기 중 개설 학기에만 둔다. 시간은 실제 이수 배치가 있을 때만 쓴다.
// 수강 계획에 있는 과목은 계획에서 삭제한 뒤 기록해 중복 집계를 막는다.
export function recordEligibility(
  plan: PlanState,
  courseId: string,
  term: string,
): RecordEligibility {
  const course = courses.find((row) => row.id === courseId)
  if (!course) return { allowed: false, reason: '과목 정보를 찾을 수 없어요.' }
  const existing = courseInPlan(plan, courseId)
  if (existing && existing.slotType !== 'record')
    return {
      allowed: false,
      reason: termName(existing.term) + ' 수강 계획에 있어요. 계획에서 삭제한 뒤 기록해 주세요.',
      existing,
    }
  const current = terms.indexOf(plan.studentTerm)
  if (!terms.includes(term) || current < 0 || terms.indexOf(term) > current)
    return { allowed: false, reason: '지난 학기와 이번 학기만 기록할 수 있어요.', existing }
  if (!offeredIn(course.offered, term))
    return {
      allowed: false,
      reason: '개설 학기가 아니에요. 개설 가능 학기 · ' + course.offered,
      existing,
    }
  const placement = placements.find(
    (row) => row.term === term && row.courseId === courseId && row.slotType === 'record',
  )
  return { allowed: true, reason: placement ? '' : '수업 시간 기록 없음', placement, existing }
}

// 저장한 개인 항목은 실제 과목과 배치의 일치 여부를 다시 확인한 뒤에만 사용한다.
// 이수 기록은 학적 학기 이후에 둘 수 없다.
function validItem(value: unknown, id: string, studentTerm?: string): value is PersonalItem {
  if (!value || typeof value !== 'object' || !('id' in value) || value.id !== id) return false
  const row = value as Record<string, unknown>
  if (
    typeof row.term !== 'string' ||
    !terms.includes(row.term) ||
    (row.seniorId !== undefined && typeof row.seniorId !== 'string')
  )
    return false
  if ('courseId' in row) {
    if (
      !courses.some((c) => c.id === row.courseId) ||
      !['direct', 'initial', 'record', 'legacy', 'senior'].some((source) => source === row.source)
    )
      return false
    if (
      row.source === 'record' &&
      studentTerm !== undefined &&
      terms.indexOf(row.term) > terms.indexOf(studentTerm)
    )
      return false
    if (row.placementId === undefined) return true
    const placement =
      typeof row.placementId === 'string' ? byPlacement.get(row.placementId) : undefined
    return (
      !!placement &&
      placement.courseId === row.courseId &&
      placement.term === row.term &&
      (placement.slotType === 'record') === (row.source === 'record')
    )
  }
  return (
    typeof row.name === 'string' &&
    !!row.name.trim() &&
    typeof row.memo === 'string' &&
    typeof row.category === 'string' &&
    row.category.length > 0 &&
    activityStatuses.some((s) => s === row.status) &&
    ['direct', 'legacy', 'senior'].some((s) => s === row.source) &&
    (row.activityId === undefined || seniorDemo.activities.some((a) => a.id === row.activityId))
  )
}

export function restoreEntries(
  value: unknown,
  ids: unknown[],
  activityIds: unknown,
  studentTerm?: string,
) {
  const items: Record<string, PersonalItem> = {}
  const restored: string[] = []
  const extras: string[] = []
  const knownCourses = new Set<string>()
  const knownActivities = new Set<string>()
  for (const id of [...ids, ...(Array.isArray(activityIds) ? activityIds : [])]) {
    if (typeof id !== 'string' || id in items) continue
    const saved =
      value && typeof value === 'object' && Object.hasOwn(value, id)
        ? (value as Record<string, unknown>)[id]
        : undefined
    const row =
      saved === undefined
        ? itemFromDemo(id, 'legacy')
        : validItem(saved, id, studentTerm)
          ? saved
          : undefined
    if (!row) continue
    if ('courseId' in row) {
      if (knownCourses.has(row.courseId)) continue
      knownCourses.add(row.courseId)
      restored.push(id)
    } else {
      if (row.activityId && knownActivities.has(row.activityId)) continue
      if (row.activityId) knownActivities.add(row.activityId)
      extras.push(id)
    }
    if (saved !== undefined) items[id] = row
  }
  return { ids: restored, activityIds: extras, items }
}
