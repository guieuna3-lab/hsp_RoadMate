import { useEffect, useRef, useState } from 'react'
import { restoreDraft, type Draft } from './data/onboarding'
import { applyImport } from './data/importPlan'
import * as edits from './data/planEdits'
import { createPlan, defaultPlan, type Goal, type PlanState } from './data/plan'
import { placements, studentTerm, type Placement } from './data/roadmate'
import {
  activityRows,
  courseInPlan,
  courseRows,
  itemFromDemo,
  type ActivityInput,
} from './data/personalization'
import { readSession, saveSession, type SaveResult, type Session } from './data/session'

// blocked: 브라우저가 sessionStorage 접근을 막아 이 탭의 메모리에서만 동작한다.
export type StorageStatus = SaveResult | 'blocked'

function persist(session: Session, replaceUnreadable = false): StorageStatus {
  try {
    return saveSession(sessionStorage, session, replaceUnreadable)
  } catch {
    return 'blocked'
  }
}

// 이전 버전 세션은 첫 화면을 그리기 전에 v2로 옮겨 저장한다. 같은 값은 다시 쓰지 않는다.
function initialState(): { session: Session; storage: StorageStatus } {
  let session: Session
  try {
    session = readSession(sessionStorage)
  } catch {
    return { session: { draft: restoreDraft(undefined) }, storage: 'blocked' }
  }
  return { session, storage: persist(session) }
}

type Notice = { message: string; removed?: edits.RemovedItem; expires: number }

export function usePlan() {
  const [initial] = useState(initialState)
  const [session, setSession] = useState(initial.session)
  const [storage, setStorage] = useState(initial.storage)
  const latest = useRef(session)
  const [notice, setNotice] = useState<Notice>()
  const { saved, draft } = session
  const plan = saved ?? defaultPlan

  useEffect(() => {
    if (!notice) return
    const timeout = window.setTimeout(
      () => setNotice(undefined),
      Math.max(0, notice.expires - Date.now()),
    )
    return () => window.clearTimeout(timeout)
  }, [notice])

  // 빠른 연속 입력도 직전 확정 결과에서 재검증하고 성공한 경우에만 화면을 전환한다.
  // 모든 변경이 이 함수를 거치므로 바뀔 때마다 저장하고 결과를 화면에 알린다.
  function commit(next: Session) {
    latest.current = next
    setSession(next)
    setStorage(persist(next))
  }
  function replaceUnreadableStorage() {
    setStorage(persist(latest.current, true))
  }
  function updateDraft(changes: Partial<Draft>) {
    const prev = latest.current
    commit({ ...prev, draft: { ...prev.draft, ...changes } })
  }
  function confirmTracks(tracks: string[]) {
    const prev = latest.current
    commit({
      saved: createPlan(tracks, prev.saved?.studentTerm ?? studentTerm, prev.saved),
      draft: { ...prev.draft, tracks, query: '', filter: '전체' },
    })
  }
  function update(change: (current: PlanState) => PlanState) {
    const current = latest.current.saved ?? defaultPlan
    const next = change(current)
    if (next !== current) commit({ ...latest.current, saved: next })
  }
  function edit(change: (current: PlanState) => edits.EditResult) {
    const result = change(latest.current.saved ?? defaultPlan)
    if (result.ok) commit({ ...latest.current, saved: result.plan })
    return result
  }

  function removeItem(id: string) {
    update((current) => {
      const removed = edits.deletion(current, id)
      if (!removed) return current
      setNotice({ message: '계획에서 삭제했어요.', removed, expires: Date.now() + 5000 })
      return edits.removeItem(current, id)
    })
  }
  function undoDelete() {
    const removed = notice?.removed
    if (!removed || Date.now() >= notice.expires) return
    const result = edit((current) => edits.restoreDeleted(current, removed))
    setNotice({ message: result.error ?? '삭제한 항목을 복원했어요.', expires: Date.now() + 2200 })
  }

  // 기록 편집은 실제 이수용 배치만 허용하며 다른 개인 항목의 ID와 순서를 유지한다.
  function assign(courseId: string, next: Pick<Placement, 'id'> | null) {
    update((current) => {
      const original = courseInPlan(current, courseId)
      if (original?.slotType === 'plan' || (!next && !original)) return current
      const target = placements.find(
        (row) => row.id === next?.id && row.courseId === courseId && row.slotType === 'record',
      )
      if (next !== null && !target) return current
      const ids = current.ids.filter((id) => id !== original?.id)
      const items = { ...current.items }
      if (original) delete items[original.id]
      if (target) {
        ids.push(target.id)
        items[target.id] = itemFromDemo(target.id, 'record')!
      }
      return { ...(target ? edits.setCalendar(current, target.term) : current), ids, items }
    })
  }

  function importItems(seniorId: string, ids: string[], timingId?: string) {
    const key = crypto.getRandomValues(new Uint32Array(4)).join('-')
    update((current) => applyImport(current, seniorId, ids, key, timingId).plan)
    return key
  }

  return {
    state: plan,
    activities: activityRows(plan),
    selected: courseRows(plan),
    importItems,
    undoImport: (key: string) => update((current) => edits.undoImport(current, key)),
    addItem: (id: string) => update((current) => edits.addItem(current, id)),
    addCourses: (ids: string[], term: string, confirmed = false) =>
      edit((current) => edits.addCourses(current, ids, term, confirmed)),
    moveCourse: (id: string, term: string, confirmed = false) =>
      edit((current) => edits.moveCourse(current, id, term, confirmed)),
    saveActivity: (input: ActivityInput, id?: string, confirmed = false) =>
      edit((current) => edits.saveActivity(current, input, id, confirmed)),
    removeItem,
    notice,
    undoDelete,
    storage,
    replaceUnreadableStorage,
    togglePriority: (id: string) => update((current) => edits.togglePriority(current, id)),
    saveGoal: (goal: Goal) => update((current) => ({ ...current, goal })),
    setTerm: (term: string) => update((current) => edits.setCalendar(current, term)),
    draft,
    updateDraft,
    confirmTracks,
    studentTerm: plan.studentTerm,
    tracks: plan.tracks,
    term: plan.term,
    assign,
  }
}
export type Plan = ReturnType<typeof usePlan>
