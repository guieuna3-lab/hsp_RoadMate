import { credits, type PlanState, type TermChange } from './plan'
import { isUpcoming, rememberImport } from './planEdits'
import { getCourse, placements, terms } from './roadmate'
import { getSeniorTerms } from './seniors'
import {
  activityInPlan,
  activityRows,
  courseInPlan,
  courseRows,
  courseEligibility,
  itemFromDemo,
} from './personalization'

export type ImportOption = {
  id: string
  kind: 'course' | 'activity' | 'unavailable'
  name: string
  category: string
  credits: number
  status: 'available' | 'added' | 'past' | 'unavailable'
  sourceId: string
  existingTerm?: string
  completed?: boolean
  seniorTerm?: string
}

export type ImportResult = {
  added: string[]
  firstTerm: string
  courseCount: number
  activityCount: number
  credits: number
}

// 화면과 확정 시점에 동일한 기준을 사용한다. 학기별 배치와 과목·활동 자체의 ID를 구분한다.
export function importOptions(plan: PlanState, seniorId: string, timingId?: string) {
  const current = terms.indexOf(plan.studentTerm)
  const semesters = getSeniorTerms(seniorId).map(
    ({ term, courses, activities, unavailable }, index) => {
      const past = current < 0 || index <= current
      const items: ImportOption[] = []
      for (const row of courses) {
        const course = getCourse(row.courseId)
        const { existing, allowed } = courseEligibility(plan, row.courseId, term)
        items.push({
          id: row.id,
          sourceId: row.courseId,
          kind: 'course',
          existingTerm: existing?.term,
          completed: existing?.slotType === 'record',
          name: course.name,
          category: course.credits + '학점',
          credits: course.credits,
          status:
            past || row.slotType !== 'plan'
              ? 'past'
              : existing
                ? 'added'
                : allowed
                  ? 'available'
                  : 'unavailable',
        })
      }
      for (const row of activities) {
        const existing = activityInPlan(plan, row.activityId)
        items.push({
          id: row.id,
          sourceId: row.activityId,
          kind: 'activity',
          existingTerm: existing?.term,
          name: row.name,
          category: row.category,
          credits: 0,
          status: past ? 'past' : existing ? 'added' : 'available',
        })
      }
      for (const row of unavailable) {
        items.push({
          id: row.id,
          sourceId: row.id,
          kind: 'unavailable',
          name: row.name,
          category: row.status,
          credits: 0,
          status: 'unavailable',
        })
      }
      return { term, items }
    },
  )
  // 수강 시점 비교에서 명시적으로 고른 실제 사례만 허용한다. 선배 원래 학기는 따로 표기한다.
  if (timingId && !courseInPlan(plan, 'RM011')) {
    const target = timingOptions.find((row) => row.id === timingId && isUpcoming(plan, row.term))
    const from = semesters.find(({ items }) => items.some((item) => item.sourceId === 'RM011'))
    const to = semesters.find(({ term }) => term === target?.term)
    if (target && from && to && from !== to) {
      const index = from.items.findIndex((item) => item.sourceId === 'RM011')
      const [item] = from.items.splice(index, 1)
      to.items.push({ ...item, id: target.id, seniorTerm: from.term, status: 'available' })
    }
  }
  return semesters
}

export const timingOptions = placements.filter(
  (row) => row.courseId === 'RM011' && row.slotType === 'plan' && row.seniorIds.length > 0,
)

export function selectTiming(ids: string[], id?: string | null) {
  const others = ids.filter((value) => !timingOptions.some((row) => row.id === value))
  return id && timingOptions.some((row) => row.id === id) ? [...others, id] : others
}

// 외부에서 받은 ID를 그대로 저장하지 않고 해당 선배의 목록을 학기 순으로 확인한다.
export function applyImport(
  plan: PlanState,
  seniorId: string,
  ids: string[],
  key?: string,
  timingId?: string,
): { plan: PlanState; result?: ImportResult } {
  const requested = new Set(ids)
  const courses = new Map<string, string>()
  const activities = new Map<string, string>()
  let firstTerm: string | undefined
  let firstCourseTerm: string | undefined
  let credits = 0
  for (const { term, items } of importOptions(plan, seniorId, timingId)) {
    for (const item of items) {
      if (!requested.has(item.id) || item.status !== 'available') continue
      if (item.kind === 'course' && !courses.has(item.sourceId)) {
        courses.set(item.sourceId, item.id)
        credits += item.credits
        firstCourseTerm ??= term
      } else if (item.kind === 'activity' && !activities.has(item.sourceId)) {
        activities.set(item.sourceId, item.id)
      } else continue
      firstTerm ??= term
    }
  }
  if (!firstTerm) return { plan }
  const added = [...courses.values(), ...activities.values()]
  const items = { ...plan.items }
  for (const id of added) {
    const item = itemFromDemo(id, 'senior', seniorId)
    if (!item) return { plan }
    items[id] = item
  }
  const updated: PlanState = {
    ...plan,
    items,
    ids: [...plan.ids, ...courses.values()],
    activityIds: [...(plan.activityIds ?? []), ...activities.values()],
    term: firstCourseTerm ?? plan.term,
  }
  return {
    plan: key
      ? rememberImport(updated, {
          key,
          added,
          active: added,
          previousTerm: firstCourseTerm ? plan.term : undefined,
          changes: termChanges(plan, updated),
        })
      : updated,
    result: {
      added,
      firstTerm,
      courseCount: courses.size,
      activityCount: activities.size,
      credits,
    },
  }
}

// 미리보기와 확정 모두 applyImport로 검증한 결과만 비교한다.
export function termTotal(plan: PlanState, term: string) {
  return {
    credits: credits(
      courseRows(plan).filter((row) => row.term === term && row.slotType === 'plan'),
    ),
    activities: activityRows(plan).filter((row) => row.term === term).length,
  }
}

export function termChanges(before: PlanState, after: PlanState): TermChange[] {
  return terms
    .map((term) => ({ term, before: termTotal(before, term), after: termTotal(after, term) }))
    .filter(
      (row) =>
        row.before.credits !== row.after.credits || row.before.activities !== row.after.activities,
    )
}
