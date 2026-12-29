import type { PlanState, Receipt } from './plan'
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

export function rememberImport(plan: PlanState, receipt: Receipt): PlanState {
  return { ...plan, receipts: [...(plan.receipts ?? []), receipt] }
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
  const receipts = plan.receipts ?? []
  const index = receipts.findIndex((row) => row.key === key)
  const receipt = receipts[index]
  if (!receipt || receipt.undone || !receipt.active.length) return plan
  const next = remove(plan, receipt.active)
  // 이후 자동 전환이 있으면 다음 작업에 복귀 학기를 넘긴다. 수동 조회는 setCalendar에서 이 연결을 끊는다.
  const later = receipt.previousTerm
    ? receipts.findIndex((row, i) => i > index && !row.undone && !!row.previousTerm)
    : -1
  return {
    ...next,
    term: later < 0 ? (receipt.previousTerm ?? next.term) : next.term,
    receipts: next.receipts?.map((row, i) => {
      if (i === index) return { ...row, undone: true, previousTerm: undefined }
      if (i === later) return { ...row, previousTerm: receipt.previousTerm }
      return row
    }),
  }
}
