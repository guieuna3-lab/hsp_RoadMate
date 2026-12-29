import { useEffect, useState } from 'react'
import { restoreDraft, type Draft } from './data/onboarding'
import { applyImport } from './data/importPlan'
import * as edits from './data/planEdits'
import type { Goal } from './data/plan'
import { resolveActivities } from './data/seniors'
import { createPlan, defaultPlan, replaceCourse, restorePlan, type PlanState } from './data/plan'
import { placements, studentTerm } from './data/roadmate'
import type { Placement } from './data/roadmate'

const key = 'roadmate:demo:v1'

type Session = { saved?: PlanState; draft: Draft }

function readSession(): Session {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    const saved = restorePlan(value)
    const draft = value && typeof value === 'object' && 'draft' in value ? value.draft : undefined
    return { saved, draft: restoreDraft(draft, saved?.tracks) }
  } catch {
    // 저장소를 사용할 수 없는 브라우저에서는 메모리에서만 진행한다.
    return { draft: restoreDraft(undefined) }
  }
}

export function usePlan() {
  const [{ saved, draft }, setSession] = useState(readSession)
  // 기존 탭으로 바로 들어온 경우에도 시연 화면을 열 수 있게 한다.
  const plan = saved ?? defaultPlan

  useEffect(() => {
    try {
      // 이전 버전의 최상위 tracks, ids, term은 확정된 계획에만 사용한다.
      sessionStorage.setItem(key, JSON.stringify({ ...saved, draft }))
    } catch {
      // 저장 실패 시에도 현재 화면의 수강 계획은 유지한다.
    }
  }, [saved, draft])

  function updateDraft(changes: Partial<Draft>) {
    setSession((prev) => ({ ...prev, draft: { ...prev.draft, ...changes } }))
  }

  function confirmTracks(tracks: string[]) {
    setSession((prev) => ({
      saved: createPlan(tracks, prev.saved?.studentTerm ?? studentTerm, prev.saved),
      draft: { ...prev.draft, tracks, query: '', filter: '전체' },
    }))
  }

  function update(change: (current: PlanState) => PlanState) {
    setSession((prev) => {
      const current = prev.saved ?? defaultPlan
      const next = change(current)
      return next === current ? prev : { ...prev, saved: next }
    })
  }

  // 이수 관리 화면 전용. 계획 삭제는 배치 ID를 명시해 removeItem으로 처리한다.
  function assign(courseId: string, next: Placement | null) {
    update((current) => {
      const original = placements.find(
        (row) => current.ids.includes(row.id) && row.courseId === courseId,
      )
      if (original?.slotType === 'plan' || (!next && !original)) return current
      if (
        next &&
        (next.courseId !== courseId || next.slotType !== 'record' || !placements.includes(next))
      )
        return current
      return {
        ...(next ? edits.setCalendar(current, next.term) : current),
        ids: replaceCourse(current.ids, courseId, next),
      }
    })
  }

  function importItems(seniorId: string, ids: string[], timingId?: string) {
    // 같은 탭의 방문 기록에서 각 반영 결과를 식별한다. 모바일 HTTP 시연에서도 동작한다.
    const key = crypto.getRandomValues(new Uint32Array(4)).join('-')
    update((current) => applyImport(current, seniorId, ids, key, timingId).plan)
    return key
  }

  return {
    state: plan,
    activities: resolveActivities(plan.activityIds),
    importItems,
    undoImport: (key: string) => update((current) => edits.undoImport(current, key)),
    addItem: (id: string) => update((current) => edits.addItem(current, id)),
    removeItem: (id: string) => update((current) => edits.removeItem(current, id)),
    togglePriority: (id: string) => update((current) => edits.togglePriority(current, id)),
    saveGoal: (goal: Goal) => update((current) => ({ ...current, goal })),
    setTerm: (term: string) => update((current) => edits.setCalendar(current, term)),
    draft,
    updateDraft,
    confirmTracks,
    studentTerm: plan.studentTerm,
    tracks: plan.tracks,
    term: plan.term,
    selected: placements.filter((item) => plan.ids.includes(item.id)),
    assign,
  }
}

export type Plan = ReturnType<typeof usePlan>
