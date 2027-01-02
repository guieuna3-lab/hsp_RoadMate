import { useEffect, useRef, useState } from 'react'
import { restoreDraft, type Draft } from './data/onboarding'
import { applyImport } from './data/importPlan'
import * as edits from './data/planEdits'
import { createPlan, defaultPlan, type Goal, type PlanState } from './data/plan'
import { activityRows, courseRows, type ActivityInput } from './data/personalization'
import {
  clearSession,
  moveSession,
  readSession,
  saveSession,
  sessionKey,
  storedStatus,
  type SaveResult,
  type Session,
} from './data/session'
import { clearViews } from './viewHistory'

// 계획·이수 기록·목표는 탭을 닫아도 남도록 localStorage에 둔다. 스크롤 위치는 viewHistory가 탭별로 둔다.
// blocked: 브라우저가 localStorage 접근을 막아 이 탭의 메모리에서만 동작한다.
export type StorageStatus = SaveResult | 'blocked'

function persist(session: Session, replaceUnreadable = false): StorageStatus {
  try {
    return saveSession(localStorage, session, replaceUnreadable)
  } catch {
    return 'blocked'
  }
}

// sessionStorage에 남은 이전 계획을 한 번 옮기고, 이전 버전 세션은 첫 화면을 그리기 전에 v2로 저장한다.
// 같은 값은 다시 쓰지 않는다.
function initialState(): { session: Session; storage: StorageStatus } {
  let session: Session
  try {
    const stored = localStorage
    try {
      moveSession(sessionStorage, stored)
    } catch {
      // 이전 탭의 값을 옮기지 못해도 새 저장소로 계속한다.
    }
    session = readSession(stored)
  } catch {
    return { session: freshSession(), storage: 'blocked' }
  }
  return { session, storage: persist(session) }
}

function freshSession(): Session {
  return { draft: restoreDraft(undefined) }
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

  // 다른 탭에서 계획을 바꾸거나 지우면 같은 값으로 맞춰, 이 탭의 오래된 계획으로 덮어쓰지 않는다.
  // 받은 값을 다시 저장하지 않아 탭끼리 번갈아 쓰지 않는다.
  useEffect(() => {
    function reload() {
      try {
        const next = readSession(localStorage)
        latest.current = next
        setSession(next)
        setStorage(storedStatus(localStorage))
        setNotice(undefined)
      } catch {
        // 저장소를 읽을 수 없으면 이 탭의 계획을 그대로 둔다.
      }
    }
    function sync(event: StorageEvent) {
      if (event.key !== null && event.key !== sessionKey) return
      try {
        if (event.storageArea !== localStorage) return
      } catch {
        return
      }
      reload()
    }
    // 뒤로 가기 캐시에서 되살아난 화면은 그사이 바뀐 저장값을 다시 읽는다.
    function resume(event: PageTransitionEvent) {
      if (event.persisted) reload()
    }
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', resume)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', resume)
    }
  }, [])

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
  // 시연 데이터(계획·이수 기록·목표·입력 중인 온보딩 값과 화면 위치)만 지우고 첫 방문 상태로 돌아간다.
  function resetDemo() {
    for (const area of ['localStorage', 'sessionStorage'] as const) {
      try {
        clearSession(window[area])
      } catch {
        // 막힌 저장소에는 지울 값이 없다.
      }
    }
    clearViews()
    setNotice(undefined)
    commit(freshSession())
  }
  function updateDraft(changes: Partial<Draft>) {
    const prev = latest.current
    commit({ ...prev, draft: { ...prev.draft, ...changes } })
  }
  // 온보딩에서 고른 학기로 확정한다. 기존 계획이 있으면 학기 변경 규칙을 먼저 적용한다.
  function confirmTracks(tracks: string[]) {
    const prev = latest.current
    const term = prev.draft.studentTerm
    const base = prev.saved && edits.changeStudentTerm(prev.saved, term).plan
    commit({
      saved: createPlan(tracks, term, base),
      draft: { ...prev.draft, tracks, query: '', filter: '전체' },
    })
  }
  // 내 정보에서 바꾼 학기는 온보딩 입력값에도 반영해 트랙 재선택 시 되돌아가지 않게 한다.
  function setStudentTerm(term: string) {
    const prev = latest.current
    const result = edits.changeStudentTerm(prev.saved ?? defaultPlan, term)
    if (result.ok) commit({ saved: result.plan, draft: { ...prev.draft, studentTerm: term } })
    return result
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
    resetDemo,
    togglePriority: (id: string) => update((current) => edits.togglePriority(current, id)),
    saveGoal: (goal: Goal | undefined, fiveYearPlan: string) =>
      update((current) => edits.saveGoal(current, goal, fiveYearPlan)),
    setTerm: (term: string) => update((current) => edits.setCalendar(current, term)),
    setStudentTerm,
    recordsAfter: (term: string) => edits.recordsAfter(plan, term),
    draft,
    updateDraft,
    confirmTracks,
    studentTerm: plan.studentTerm,
    tracks: plan.tracks,
    term: plan.term,
    // 이수 관리 전용. 계획 삭제는 removeItem으로 처리한다.
    recordCourse: (courseId: string, term: string | null) =>
      edit((current) => edits.recordCourse(current, courseId, term)),
  }
}
export type Plan = ReturnType<typeof usePlan>
