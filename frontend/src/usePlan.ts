import { useEffect, useState } from 'react'
import { defaultPlan, replaceCourse } from './data/plan'
import { placements, terms } from './data/roadmate'
import type { Placement } from './data/roadmate'

const key = 'roadmate:demo:v1'

function readPlan(): typeof defaultPlan {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved?.ids) && Array.isArray(saved.tracks) && terms.includes(saved.term)) {
      return saved
    }
  } catch {
    // 저장소를 사용할 수 없는 브라우저에서는 메모리에서만 진행한다.
  }
  return defaultPlan
}

export function usePlan() {
  const [plan, setPlan] = useState(readPlan)
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(plan))
    } catch {
      // 저장 실패 시에도 현재 화면의 수강 계획은 유지한다.
    }
  }, [plan])

  function assign(courseId: string, next?: Placement) {
    setPlan((prev) => ({
      ...prev,
      term: next?.term ?? prev.term,
      ids: replaceCourse(prev.ids, courseId, next),
    }))
  }

  return {
    tracks: plan.tracks,
    term: plan.term,
    selected: placements.filter((item) => plan.ids.includes(item.id)),
    setTerm: (term: string) => setPlan((prev) => ({ ...prev, term })),
    setTracks: (tracks: string[]) => setPlan((prev) => ({ ...prev, tracks })),
    assign,
  }
}

export type Plan = ReturnType<typeof usePlan>
