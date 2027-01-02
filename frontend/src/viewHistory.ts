import type { Location } from 'react-router'

// 같은 탭에서 뒤로 돌아왔을 때만 쓰는 화면 상태다. 확정된 계획과 별도로 보관한다.
type ViewState = { top?: number; timing?: string | null }
const storageKey = 'roadmate:views:v1'

function restore() {
  const views = new Map<string, ViewState>()
  try {
    const entries: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? '[]')
    const navigation = performance.getEntriesByType('navigation')[0] as
      PerformanceNavigationTiming | undefined
    if (Array.isArray(entries) && navigation?.type !== 'navigate') {
      for (const row of entries.slice(-32)) {
        if (!Array.isArray(row) || typeof row[0] !== 'string' || !row[1]) continue
        const { top, timing } = row[1]
        views.set(row[0], {
          top: Number.isFinite(top) ? top : 0,
          timing: timing === null || typeof timing === 'string' ? timing : undefined,
        })
      }
    }
  } catch {
    // 저장이 차단된 탭에서는 메모리만 사용한다.
  }
  return views
}

const views = restore()

export function viewKey({ key, pathname, search }: Location) {
  return key + pathname + search
}

export function readView(key: string) {
  return views.get(key)
}

// 처음부터 다시 시작하면 이전 비교에서 고른 수강 시점과 스크롤 위치도 남기지 않는다.
export function clearViews() {
  views.clear()
  try {
    sessionStorage.removeItem(storageKey)
  } catch {
    // 저장이 차단된 탭에서는 메모리만 비운다.
  }
}

export function saveView(key: string, changes: ViewState) {
  const previous = views.get(key)
  views.delete(key)
  views.set(key, { ...previous, ...changes })
  if (views.size > 32) views.delete(views.keys().next().value ?? '')
  try {
    sessionStorage.setItem(storageKey, JSON.stringify([...views]))
  } catch {
    // 메모리에 남은 위치와 선택은 그대로 유지한다.
  }
}
