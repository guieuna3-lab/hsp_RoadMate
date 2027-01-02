import { restoreDraft, type Draft } from './onboarding'
import { restorePlan, type PlanState } from './plan'
import { entry } from './personalization'

export const legacyKey = 'roadmate:demo:v1'
export const sessionKey = 'roadmate:demo:v2'
export type Session = { saved?: PlanState; draft: Draft }
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>

// v1에는 배치 ID만 있을 수 있다. 출처를 단정하지 않고 당시의 계획과 선택 순서를 그대로 옮긴다.
export function decodeSession(raw: string): Session | undefined {
  try {
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object') return
    const versioned = 'version' in data
    if (versioned && data.version !== 2) return
    const source = versioned
      ? 'saved' in data
        ? data.saved
        : undefined
      : 'ids' in data
        ? data
        : undefined
    const saved = restorePlan(source)
    if (source !== undefined && !saved) return
    if (saved) {
      const ids = [...saved.ids, ...(saved.activityIds ?? [])]
      const items = { ...saved.items }
      for (const id of ids) {
        const item = entry(saved, id)
        if (!item) return
        items[id] = item
      }
      saved.items = items
      if (versioned) {
        // 개인 항목이 누락되거나 손상됐을 때 일부만 복구한 값을 다시 저장하지 않는다.
        if (
          !source ||
          typeof source !== 'object' ||
          !('ids' in source && 'items' in source) ||
          !source.items ||
          typeof source.items !== 'object' ||
          ids.some((id) => !Object.hasOwn(source.items as object, id)) ||
          JSON.stringify(source.ids) !== JSON.stringify(saved.ids) ||
          JSON.stringify('activityIds' in source ? source.activityIds : []) !==
            JSON.stringify(saved.activityIds ?? [])
        )
          return
      }
    }
    const draft = restoreDraft(
      'draft' in data ? data.draft : undefined,
      saved?.tracks,
      saved?.studentTerm,
    )
    return { saved, draft }
  } catch {
    return
  }
}

export function readSession(storage: StoragePort): Session {
  for (const key of [sessionKey, legacyKey]) {
    const raw = storage.getItem(key)
    if (raw) {
      const decoded = decodeSession(raw)
      if (decoded) return decoded
    }
  }
  return { draft: restoreDraft(undefined) }
}

// saved: 저장 완료, unreadable: 읽을 수 없는 v2 값이 있어 보존함, failed: 검증·쓰기 실패
export type SaveResult = 'saved' | 'unreadable' | 'failed'

// 이전 키는 읽기 전용이다. 새 저장값은 변환과 재조회 양쪽에서 검증한다.
// 읽을 수 없는 v2 값은 다른 버전일 수 있어 사용자가 새로 저장을 선택한 경우에만 덮어쓴다.
export function saveSession(
  storage: StoragePort,
  session: Session,
  replaceUnreadable = false,
): SaveResult {
  try {
    const previous = storage.getItem(sessionKey)
    if (previous && !replaceUnreadable && !decodeSession(previous)) return 'unreadable'
    const raw = JSON.stringify({ version: 2, ...session })
    if (!decodeSession(raw)) return 'failed'
    if (previous === raw) return 'saved'
    storage.setItem(sessionKey, raw)
    const stored = storage.getItem(sessionKey)
    return stored === raw && decodeSession(stored) ? 'saved' : 'failed'
  } catch {
    return 'failed'
  }
}
