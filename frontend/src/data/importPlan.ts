import { credits, type PlanState } from './plan'
import { rememberImport } from './planEdits'
import { getCourse, placements, terms } from './roadmate'
import { getSeniorTerms, resolveActivities } from './seniors'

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
}

export type ImportResult = {
  added: string[]
  firstTerm: string
  courseCount: number
  activityCount: number
  credits: number
}

// 화면과 확정 시점에 동일한 기준을 사용한다. 학기별 배치와 과목·활동 자체의 ID를 구분한다.
export function importOptions(plan: PlanState, seniorId: string) {
  const existingCourses = new Map(
    placements.filter((row) => plan.ids.includes(row.id)).map((row) => [row.courseId, row]),
  )
  const existingActivities = new Map(
    resolveActivities(plan.activityIds).map((row) => [row.activityId, row.term]),
  )
  const current = terms.indexOf(plan.studentTerm)
  return getSeniorTerms(seniorId).map(({ term, courses, activities, unavailable }, index) => {
    const past = current < 0 || index <= current
    const items: ImportOption[] = []
    for (const row of courses) {
      const course = getCourse(row.courseId)
      const existing = existingCourses.get(row.courseId)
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
            : existingCourses.has(row.courseId)
              ? 'added'
              : 'available',
      })
    }
    for (const row of activities) {
      items.push({
        id: row.id,
        sourceId: row.activityId,
        kind: 'activity',
        existingTerm: existingActivities.get(row.activityId),
        name: row.name,
        category: row.category,
        credits: 0,
        status: past ? 'past' : existingActivities.has(row.activityId) ? 'added' : 'available',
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
  })
}

// 외부에서 받은 ID를 그대로 저장하지 않고 해당 선배의 목록을 학기 순으로 확인한다.
export function applyImport(
  plan: PlanState,
  seniorId: string,
  ids: string[],
  key?: string,
): { plan: PlanState; result?: ImportResult } {
  const requested = new Set(ids)
  const courses = new Map<string, string>()
  const activities = new Map<string, string>()
  let firstTerm: string | undefined
  let firstCourseTerm: string | undefined
  let credits = 0
  for (const { term, items } of importOptions(plan, seniorId)) {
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
  const updated: PlanState = {
    ...plan,
    ids: [...plan.ids, ...courses.values()],
    activityIds: [...(plan.activityIds ?? []), ...activities.values()],
    term: firstCourseTerm ?? plan.term,
  }
  return {
    plan: rememberImport(updated, key, added, firstCourseTerm ? plan.term : undefined),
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
export function termChanges(before: PlanState, after: PlanState) {
  function values(plan: PlanState, term: string) {
    return {
      credits: credits(
        placements.filter(
          (row) => row.term === term && row.slotType === 'plan' && plan.ids.includes(row.id),
        ),
      ),
      activities: resolveActivities(plan.activityIds).filter((row) => row.term === term).length,
    }
  }
  return terms
    .map((term) => ({ term, before: values(before, term), after: values(after, term) }))
    .filter(
      (row) =>
        row.before.credits !== row.after.credits || row.before.activities !== row.after.activities,
    )
}
