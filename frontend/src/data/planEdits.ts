import type { PlanState } from './plan'
import { placements, terms } from './roadmate'
import { activities, resolveActivities } from './seniors'

export function isUpcoming(plan: PlanState, term: string) {
  const current = terms.indexOf(plan.studentTerm)
  return current >= 0 && terms.indexOf(term) > current
}

export function setCalendar(plan: PlanState, term: string): PlanState {
  if (!terms.includes(term)) return plan
  return {
    ...plan,
    term,
    receipts: plan.receipts?.map((receipt) => ({ ...receipt, previousTerm: undefined })),
  }
}

export function rememberImport(
  plan: PlanState,
  key: string | undefined,
  added: string[],
  previousTerm?: string,
): PlanState {
  const next = previousTerm && plan.receipts ? setCalendar(plan, plan.term) : plan
  if (!key) return next
  const receipts = [...(next.receipts ?? []), { key, added, active: added, previousTerm }]
  return { ...next, receipts }
}

export function addItem(plan: PlanState, id: string): PlanState {
  const course = placements.find((item) => item.id === id)
  if (course) {
    if (
      course.slotType !== 'plan' ||
      !isUpcoming(plan, course.term) ||
      placements.some((row) => row.courseId === course.courseId && plan.ids.includes(row.id))
    )
      return plan
    return { ...setCalendar(plan, course.term), ids: [...plan.ids, id] }
  }
  const activity = activities.find((item) => item.id === id)
  if (
    !activity ||
    !isUpcoming(plan, activity.term) ||
    resolveActivities(plan.activityIds).some((row) => row.activityId === activity.activityId)
  )
    return plan
  return { ...plan, activityIds: [...(plan.activityIds ?? []), id] }
}

function editable(plan: PlanState, id: string) {
  return (
    (plan.ids.includes(id) &&
      placements.some((item) => item.id === id && item.slotType === 'plan')) ||
    plan.activityIds?.includes(id)
  )
}

export function togglePriority(plan: PlanState, id: string): PlanState {
  if (!editable(plan, id)) return plan
  const ids = plan.priorityIds ?? []
  return { ...plan, priorityIds: ids.includes(id) ? ids.filter((v) => v !== id) : [id, ...ids] }
}

// 삭제한 배치의 소속도 해제해, 같은 항목을 다시 담아도 이전 결과의 취소 대상이 되지 않게 한다.
function remove(plan: PlanState, requested: string[]): PlanState {
  const ids = new Set(requested.filter((id) => editable(plan, id)))
  if (!ids.size) return plan
  const keep = (id: string) => !ids.has(id)
  return {
    ...plan,
    ids: plan.ids.filter(keep),
    activityIds: plan.activityIds?.filter(keep),
    priorityIds: plan.priorityIds?.filter(keep),
    receipts: plan.receipts?.map((row) => ({ ...row, active: row.active.filter(keep) })),
  }
}

export function removeItem(plan: PlanState, id: string) {
  return remove(plan, [id])
}

export function undoImport(plan: PlanState, key: string): PlanState {
  const receipt = plan.receipts?.find((row) => row.key === key)
  if (!receipt || receipt.undone) return plan
  const next = remove(plan, receipt.active)
  return {
    ...next,
    term: receipt.previousTerm ?? next.term,
    receipts: next.receipts?.map((row) => (row.key === key ? { ...row, undone: true } : row)),
  }
}
