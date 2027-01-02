import { cleanFiveYearPlan, type Goal, type PlanState, type Receipt } from './plan'
import { terms } from './roadmate'
import {
  activityCategories,
  activityInPlan,
  activityRows,
  activityStatuses,
  courseEligibility,
  courseInPlan,
  courseRows,
  entry,
  isUpcoming,
  itemFromDemo,
  normalizeName,
  recordEligibility,
  type ActivityInput,
  type CourseItem,
  type PersonalItem,
  type PlannedActivity,
} from './personalization'

export { isUpcoming } from './personalization'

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

export type EditResult = { ok: boolean; error?: string; duplicate?: boolean; plan: PlanState }
function fail(plan: PlanState, error: string, duplicate = false): EditResult {
  return { ok: false, error, duplicate, plan }
}
function success(plan: PlanState): EditResult {
  return { ok: true, plan }
}

function nextId() {
  return 'item-' + crypto.getRandomValues(new Uint32Array(4)).join('-')
}

// 한 번 직접 고친 항목은 원래 선배의 출처만 유지하고 일괄 취소 대상에서는 뺀다.
function detach(plan: PlanState, ids: Set<string>) {
  return plan.receipts?.map((receipt) => ({
    ...receipt,
    active: receipt.active.filter((id) => !ids.has(id)),
  }))
}

function updateEntry(plan: PlanState, item: PersonalItem): PlanState {
  return {
    ...plan,
    items: { ...plan.items, [item.id]: item },
    receipts: detach(plan, new Set([item.id])),
  }
}

export function addCourses(
  plan: PlanState,
  courseIds: string[],
  term: string,
  confirmed = false,
): EditResult {
  if (!courseIds.length) return fail(plan, '과목을 선택해 주세요.')
  const items = { ...plan.items }
  const ids = [...plan.ids]
  for (const courseId of new Set(courseIds)) {
    const check = courseEligibility(plan, courseId, term)
    if (!check.allowed || (check.needsConfirmation && !confirmed)) return fail(plan, check.reason)
    const id = nextId()
    items[id] = { id, courseId, term, placementId: check.placement?.id, source: 'direct' }
    ids.push(id)
  }
  return success({ ...setCalendar(plan, term), items, ids })
}

// 학적 학기 이후에 놓인 이수 기록. 학기를 바꾸기 전에 삭제될 항목을 안내하는 데 쓴다.
export function recordsAfter(plan: PlanState, term: string) {
  const index = terms.indexOf(term)
  return courseRows(plan).filter(
    (row) => row.slotType === 'record' && terms.indexOf(row.term) > index,
  )
}

// 학적 학기를 바꾸면 그 이후의 이수 기록만 지운다. 계획은 지난 학기가 돼도 이수로 바꾸지 않는다.
// 시간표는 새 학기의 다음 학기부터 보여 준다.
export function changeStudentTerm(plan: PlanState, term: string): EditResult {
  if (!terms.includes(term)) return fail(plan, '등록되지 않은 학기예요.')
  if (term === plan.studentTerm) return success(plan)
  const removed = new Set(recordsAfter(plan, term).map((row) => row.id))
  const items = { ...plan.items }
  removed.forEach((id) => delete items[id])
  const next = terms[terms.indexOf(term) + 1] ?? term
  return success({
    ...setCalendar(plan, next),
    studentTerm: term,
    ids: plan.ids.filter((id) => !removed.has(id)),
    items,
  })
}

// 이수 관리 전용. 같은 과목의 기존 기록은 같은 위치에서 교체하고 null이면 기록을 지운다.
// 실제 이수 배치가 있으면 그 ID를 그대로 써서 이전 세션과 같은 ID를 유지한다.
export function recordCourse(plan: PlanState, courseId: string, term: string | null): EditResult {
  const existing = courseInPlan(plan, courseId)
  if (term === null) {
    if (existing?.slotType !== 'record') return fail(plan, '삭제할 이수 기록이 없어요.')
    const items = { ...plan.items }
    delete items[existing.id]
    return success({ ...plan, items, ids: plan.ids.filter((id) => id !== existing.id) })
  }
  const check = recordEligibility(plan, courseId, term)
  if (!check.allowed) return fail(plan, check.reason)
  if (existing?.term === term) return success(plan)
  const id = check.placement?.id ?? nextId()
  const item: CourseItem = {
    id,
    courseId,
    term,
    placementId: check.placement?.id,
    source: 'record',
  }
  const items = { ...plan.items }
  if (existing) delete items[existing.id]
  items[id] = item
  const ids = existing
    ? plan.ids.map((value) => (value === existing.id ? id : value))
    : [...plan.ids, id]
  return success({ ...setCalendar(plan, term), items, ids })
}

export function moveCourse(
  plan: PlanState,
  id: string,
  term: string,
  confirmed = false,
): EditResult {
  const original = entry(plan, id)
  if (!original || !('courseId' in original) || !plan.ids.includes(id))
    return fail(plan, '과목을 찾을 수 없어요.')
  const check = courseEligibility(plan, original.courseId, term, id)
  if (!check.allowed || (check.needsConfirmation && !confirmed)) return fail(plan, check.reason)
  const next = updateEntry(plan, { ...original, term, placementId: check.placement?.id })
  return success(setCalendar(next, term))
}

export function saveActivity(
  plan: PlanState,
  input: ActivityInput,
  itemId?: string,
  confirmedDuplicate = false,
): EditResult {
  const name = input.name.trim()
  if (!name) return fail(plan, '활동명을 입력해 주세요.')
  if (
    !terms.includes(input.term) ||
    !activityCategories.includes(input.category) ||
    !activityStatuses.includes(input.status)
  )
    return fail(plan, '활동 유형, 학기와 상태를 확인해 주세요.')
  const rows = activityRows(plan)
  const current = rows.find((row) => row.id === itemId)
  if (itemId && !current) return fail(plan, '활동을 찾을 수 없어요.')
  if (
    !confirmedDuplicate &&
    normalizeName(name) !== normalizeName(current?.name ?? '') &&
    rows.some((row) => row.id !== itemId && normalizeName(row.name) === normalizeName(name))
  )
    return fail(plan, '같은 이름의 활동이 있어요. 별도의 활동으로 저장할까요?', true)
  const id = current?.id ?? nextId()
  const item: PlannedActivity = {
    id,
    name,
    term: input.term,
    category: input.category,
    status: input.status,
    memo: input.memo.trim(),
    source: current?.source ?? 'direct',
    seniorId: current?.seniorId,
    activityId: current?.activityId,
  }
  const saved = updateEntry(plan, item)
  return success(current ? saved : { ...saved, activityIds: [...(plan.activityIds ?? []), id] })
}

export function addItem(plan: PlanState, id: string): PlanState {
  const item = itemFromDemo(id, 'direct')
  if (!item || !isUpcoming(plan, item.term)) return plan
  if ('courseId' in item) {
    const check = courseEligibility(plan, item.courseId, item.term)
    if (!check.allowed || check.placement?.id !== id) return plan
    return {
      ...setCalendar(plan, item.term),
      ids: [...plan.ids, id],
      items: { ...plan.items, [id]: item },
    }
  }
  if (!item.activityId || activityInPlan(plan, item.activityId)) return plan
  return {
    ...plan,
    activityIds: [...(plan.activityIds ?? []), id],
    items: { ...plan.items, [id]: item },
  }
}

function editable(plan: PlanState, id: string) {
  const item = entry(plan, id)
  return (
    !!item &&
    item.source !== 'record' &&
    (plan.ids.includes(id) || !!plan.activityIds?.includes(id))
  )
}

// 목표와 5년 계획은 각각 선택 사항이다. 고르지 않았거나 비운 항목은 저장값에서 뺀다.
export function saveGoal(plan: PlanState, goal: Goal | undefined, fiveYearPlan: string) {
  const next: PlanState = { ...plan, goal, fiveYearPlan: cleanFiveYearPlan(fiveYearPlan) }
  if (!next.goal) delete next.goal
  if (!next.fiveYearPlan) delete next.fiveYearPlan
  return next
}

export function togglePriority(plan: PlanState, id: string): PlanState {
  if (!editable(plan, id)) return plan
  const ids = plan.priorityIds ?? []
  return {
    ...plan,
    priorityIds: ids.includes(id) ? ids.filter((v) => v !== id) : [id, ...ids],
    receipts: detach(plan, new Set([id])),
  }
}

function remove(plan: PlanState, requested: string[]): PlanState {
  const ids = new Set(requested.filter((id) => editable(plan, id)))
  if (!ids.size) return plan
  const keep = (id: string) => !ids.has(id)
  const items = { ...plan.items }
  ids.forEach((id) => delete items[id])
  return {
    ...plan,
    items,
    ids: plan.ids.filter(keep),
    activityIds: plan.activityIds?.filter(keep),
    priorityIds: plan.priorityIds?.filter(keep),
    receipts: detach(plan, ids),
  }
}

export function removeItem(plan: PlanState, id: string) {
  return remove(plan, [id])
}

export type RemovedItem = { item: PersonalItem; index: number; priority: number }

export function deletion(plan: PlanState, id: string): RemovedItem | undefined {
  const item = entry(plan, id)
  if (!item || !editable(plan, id)) return
  return {
    item,
    index: ('courseId' in item ? plan.ids : (plan.activityIds ?? [])).indexOf(id),
    priority: plan.priorityIds?.indexOf(id) ?? -1,
  }
}

export function restoreDeleted(plan: PlanState, deleted: RemovedItem): EditResult {
  const { item, index, priority } = deleted
  const course = 'courseId' in item
  if (
    item.source === 'record' ||
    plan.ids.includes(item.id) ||
    plan.activityIds?.includes(item.id) ||
    (course
      ? courseInPlan(plan, item.courseId)
      : item.activityId && activityInPlan(plan, item.activityId))
  )
    return fail(plan, '이미 담긴 항목이라 복원하지 않았어요.')
  const restored = updateEntry(plan, item)
  const ids = [...(course ? plan.ids : (plan.activityIds ?? []))]
  ids.splice(index, 0, item.id)
  if (course) restored.ids = ids
  else restored.activityIds = ids
  if (priority >= 0) {
    restored.priorityIds = [...(plan.priorityIds ?? [])]
    restored.priorityIds.splice(priority, 0, item.id)
  }
  return success(restored)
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
