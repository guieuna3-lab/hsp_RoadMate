import { expect, test } from 'vitest'
import { restoreDraft } from '../src/data/onboarding'
import { activityRows, courseRows } from '../src/data/personalization'
import { defaultPlan, demoTracks } from '../src/data/plan'
import { addCourses, saveActivity } from '../src/data/planEdits'
import {
  decodeSession,
  legacyKey,
  readSession,
  saveSession,
  sessionKey,
  type Session,
} from '../src/data/session'

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

// 이전 버전은 확정한 계획을 최상위에, 입력 중인 온보딩 값을 draft에 저장했다.
const legacy = JSON.stringify({
  tracks: demoTracks,
  term: '2-2',
  studentTerm: '1-2',
  ids: ['1-1-RM001', '2-1-RM003', '2-2-RM012'],
  activityIds: ['S01-2-2-sqld'],
  priorityIds: ['2-1-RM003'],
  draft: { tracks: demoTracks, keywords: [], filter: '전체', query: '' },
})

function personalPlan() {
  const courses = addCourses(defaultPlan, ['RM003', 'RM002'], '2-1', true).plan
  return saveActivity(courses, {
    name: '교내 해커톤',
    category: '비교과',
    term: '2-2',
    status: '진행 중',
    memo: '팀원 모집',
  }).plan
}

test('v1 세션은 배치 ID의 순서와 출처를 보존해 읽고 v2 키에만 다시 저장한다', () => {
  const storage = memory({ [legacyKey]: legacy })
  const session = readSession(storage)
  const saved = session.saved!
  expect(saved.ids).toEqual(['1-1-RM001', '2-1-RM003', '2-2-RM012'])
  expect(saved.priorityIds).toEqual(['2-1-RM003'])
  expect(saved.items?.['1-1-RM001']).toMatchObject({ source: 'record', placementId: '1-1-RM001' })
  expect(saved.items?.['2-1-RM003']).toMatchObject({ source: 'legacy', placementId: '2-1-RM003' })
  expect(activityRows(saved)).toEqual([
    expect.objectContaining({
      id: 'S01-2-2-sqld',
      activityId: 'sqld',
      seniorId: 'S01',
      source: 'legacy',
      status: '계획',
    }),
  ])
  expect(session.draft.tracks).toEqual(demoTracks)

  expect(saveSession(storage, session)).toBe('saved')
  expect(storage.data.get(legacyKey)).toBe(legacy)
  expect(JSON.parse(storage.data.get(sessionKey)!)).toMatchObject({ version: 2 })
  expect(readSession(storage)).toEqual(session)
})

test('직접 담은 과목과 작성한 활동은 v2로 저장한 뒤 같은 순서와 내용으로 복원한다', () => {
  const plan = personalPlan()
  const session: Session = { saved: plan, draft: restoreDraft(undefined, plan.tracks) }
  const storage = memory({ [legacyKey]: legacy })
  expect(saveSession(storage, session)).toBe('saved')

  const restored = readSession(storage)
  expect(restored.saved?.ids).toEqual(plan.ids)
  expect(restored.saved?.activityIds).toEqual(plan.activityIds)
  expect(courseRows(restored.saved!)).toEqual(courseRows(plan))
  expect(activityRows(restored.saved!)).toEqual(activityRows(plan))
  expect(restored.draft).toEqual(session.draft)
})

test('손상되거나 다른 버전인 v2 값은 일부만 복구하지 않고 덮어쓰지도 않는다', () => {
  const plan = personalPlan()
  const raw = JSON.parse(
    JSON.stringify({ version: 2, saved: plan, draft: restoreDraft(undefined) }),
  )
  // 실제 배치가 있는 과목이어야 학기 변조를 배치 불일치로 판별할 수 있다.
  const id = plan.ids.at(-2)!
  const items = raw.saved.items
  expect(items[id]).toMatchObject({ courseId: 'RM003', placementId: '2-1-RM003' })
  const withoutItem = Object.fromEntries(Object.entries(items).filter(([key]) => key !== id))
  const broken = [
    { ...raw, version: 3 },
    { ...raw, saved: { ...raw.saved, items: withoutItem } },
    { ...raw, saved: { ...raw.saved, items: { ...items, [id]: { ...items[id], term: '3-2' } } } },
    { ...raw, saved: { ...raw.saved, tracks: ['빅데이터'] } },
  ]
  for (const value of broken) expect(decodeSession(JSON.stringify(value))).toBeUndefined()
  expect(decodeSession('{')).toBeUndefined()
  expect(decodeSession('null')).toBeUndefined()

  // 읽을 수 없는 v2가 있으면 v1 계획으로 열되, 새 버전일 수 있는 v2 값은 보존한다.
  const newer = JSON.stringify(broken[0])
  const storage = memory({ [sessionKey]: newer, [legacyKey]: legacy })
  const session = readSession(storage)
  expect(session.saved?.ids).toEqual(['1-1-RM001', '2-1-RM003', '2-2-RM012'])
  expect(saveSession(storage, session)).toBe('unreadable')
  expect(storage.data.get(sessionKey)).toBe(newer)

  // 사용자가 새로 저장을 고른 경우에만 지금 계획으로 바꾼다. v1 키는 계속 읽기 전용이다.
  expect(saveSession(storage, session, true)).toBe('saved')
  expect(readSession(storage)).toEqual(session)
  expect(storage.data.get(legacyKey)).toBe(legacy)

  expect(readSession(memory())).toEqual({ draft: restoreDraft(undefined) })
})

test('저장소 쓰기에 실패하면 failed를 반환하고 예외를 던지지 않는다', () => {
  const full = {
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError')
    },
  }
  const session = { saved: defaultPlan, draft: restoreDraft(undefined) }
  expect(saveSession(full, session)).toBe('failed')
  expect(saveSession(full, session, true)).toBe('failed')
})
