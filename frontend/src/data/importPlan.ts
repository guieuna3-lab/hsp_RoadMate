import type { PlanState } from './plan'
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
}

export type ImportResult = {
  firstTerm: string
  courseCount: number
  activityCount: number
  credits: number
}

// 화면과 확정 시점에 동일한 기준을 사용한다. 학기별 배치와 과목·활동 자체의 ID를 구분한다.
export function importOptions(plan: PlanState, seniorId: string) {
  const existingCourses = new Set(
    placements.filter((row) => plan.ids.includes(row.id)).map((row) => row.courseId),
  )
  const existingActivities = new Set(
    resolveActivities(plan.activityIds).map((row) => row.activityId),
  )
  const current = terms.indexOf(plan.studentTerm)
  return getSeniorTerms(seniorId).map(({ term, courses, activities, unavailable }, index) => {
    const past = current < 0 || index <= current
    const items: ImportOption[] = []
    for (const row of courses) {
      const course = getCourse(row.courseId)
      items.push({
        id: row.id,
        sourceId: row.courseId,
        kind: 'course',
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
  return {
    plan: {
      ...plan,
      ids: [...plan.ids, ...courses.values()],
      activityIds: [...(plan.activityIds ?? []), ...activities.values()],
      term: firstCourseTerm ?? plan.term,
    },
    result: { firstTerm, courseCount: courses.size, activityCount: activities.size, credits },
  }
}
