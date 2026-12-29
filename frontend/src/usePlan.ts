import { useEffect, useState } from 'react'
import { restoreDraft, type Draft } from './data/onboarding'
import { applyImport, type ImportResult } from './data/importPlan'
import { resolveActivities } from './data/seniors'
import { createPlan, defaultPlan, replaceCourse, restorePlan, type PlanState } from './data/plan'
import { placements, studentTerm } from './data/roadmate'
import type { Placement } from './data/roadmate'

const key = 'roadmate:demo:v1'

type Session = { saved?: PlanState; draft: Draft; lastImport?: ImportResult & { key: string } }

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
  const [{ saved, draft, lastImport }, setSession] = useState(readSession)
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

  function assign(courseId: string, next?: Placement) {
    setSession((prev) => {
      const current = prev.saved ?? defaultPlan
      return {
        draft: prev.draft,
        saved: {
          ...current,
          term: next?.term ?? current.term,
          ids: replaceCourse(current.ids, courseId, next),
        },
      }
    })
  }

  function importItems(seniorId: string, ids: string[], key?: string) {
    setSession((prev) => {
      const { plan, result } = applyImport(prev.saved ?? defaultPlan, seniorId, ids)
      if (!result) return prev
      return { draft: prev.draft, saved: plan, lastImport: key ? { ...result, key } : undefined }
    })
  }

  function removeActivity(id: string) {
    setSession((prev) => {
      if (!prev.saved?.activityIds?.includes(id)) return prev
      return {
        draft: prev.draft,
        saved: { ...prev.saved, activityIds: prev.saved.activityIds.filter((item) => item !== id) },
      }
    })
  }

  function setTerm(term: string) {
    setSession((prev) => ({ draft: prev.draft, saved: { ...(prev.saved ?? defaultPlan), term } }))
  }

  return {
    state: plan,
    activities: resolveActivities(plan.activityIds),
    lastImport,
    importItems,
    removeActivity,
    draft,
    updateDraft,
    confirmTracks,
    studentTerm: plan.studentTerm,
    tracks: plan.tracks,
    term: plan.term,
    selected: placements.filter((item) => plan.ids.includes(item.id)),
    setTerm,
    assign,
  }
}

export type Plan = ReturnType<typeof usePlan>
