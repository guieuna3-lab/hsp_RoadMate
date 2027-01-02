import {
  getCourse,
  initialCalendarTerm,
  initialPlacements,
  placements,
  studentTerm as demoStudentTerm,
  terms,
} from './roadmate'
import type { Placement } from './roadmate'
import { resolveActivities } from './seniors'
import { itemFromDemo, restoreEntries, type PersonalItem } from './personalization'

export const goalNames = [
  '공공기관 정보 관리 직무 탐색',
  '데이터 분석 포트폴리오 완성',
  '도서관 시스템 프로젝트 참여',
]
export type Goal = { name: string; years: 1 | 3 | 5 }

// 졸업 후 5년 계획은 목표 선택과 별개인 선택 입력이다. 줄바꿈은 그대로 두고 앞뒤 공백만 지운다.
export const fiveYearPlanLimit = 500
export function cleanFiveYearPlan(value: unknown) {
  if (typeof value !== 'string') return ''
  return value.replace(/\r\n?/g, '\n').trim().slice(0, fiveYearPlanLimit)
}

type TermTotal = { credits: number; activities: number }
export type TermChange = { term: string; before: TermTotal; after: TermTotal }

// added는 당시 결과, active는 그중 아직 같은 추가 작업에 속한 배치다.
export type Receipt = {
  key: string
  added: string[]
  active: string[]
  undone?: boolean
  previousTerm?: string
  changes?: TermChange[]
}

export type PlanState = {
  tracks: string[]
  ids: string[]
  activityIds?: string[]
  items?: Record<string, PersonalItem>
  priorityIds?: string[]
  goal?: Goal
  fiveYearPlan?: string
  receipts?: Receipt[]
  term: string
  studentTerm: string
}

export const demoTracks: string[] = ['지식정보문화', '빅데이터']
const placementsById = new Map(placements.map((row) => [row.id, row]))

function isTrackPair(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value[0] !== value[1] &&
    value.every((name) => demoTracks.includes(name))
  )
}

function isTerm(value: unknown): value is string {
  return typeof value === 'string' && terms.includes(value)
}

// 같은 과목의 여러 배치가 저장돼 있으면 먼저 저장한 학기를 유지한다.
function uniquePlacementIds(ids: unknown[]) {
  const byCourse = new Map<string, string>()
  for (const id of ids) {
    if (typeof id !== 'string') continue
    const row = placementsById.get(id)
    if (row && !byCourse.has(row.courseId)) byCourse.set(row.courseId, id)
  }
  return [...byCourse.values()]
}

export function createPlan(tracks: string[], studentTerm: string, previous?: PlanState): PlanState {
  if (!isTrackPair(tracks)) throw new Error('서로 다른 시연 트랙 두 개를 선택해 주세요.')
  if (!isTerm(studentTerm)) throw new Error('등록되지 않은 학기입니다.')

  // 기본 과목은 최초 생성에만 사용한다. 빈 계획도 사용자가 확정한 계획이다.
  if (previous) return { ...previous, tracks: [...tracks], studentTerm }
  const currentIndex = terms.indexOf(studentTerm)
  const trackNames = tracks.map((name) => name + '트랙')
  const defaults = initialPlacements
    .filter(
      (row) =>
        terms.indexOf(row.term) > currentIndex &&
        trackNames.includes(getCourse(row.courseId).track),
    )
    .map((row) => row.id)
  const firstTerm =
    studentTerm === demoStudentTerm ? initialCalendarTerm : (terms[currentIndex + 1] ?? studentTerm)
  return {
    tracks: [...tracks],
    ids: uniquePlacementIds(defaults),
    items: Object.fromEntries(defaults.map((id) => [id, itemFromDemo(id, 'initial')!])),
    activityIds: [],
    term: firstTerm,
    studentTerm,
  }
}

export const defaultPlan = createPlan(demoTracks, demoStudentTerm)

function validTotal(value: unknown): value is TermTotal {
  if (!value || typeof value !== 'object' || !('credits' in value && 'activities' in value))
    return false
  return [value.credits, value.activities].every(
    (n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0,
  )
}

function validChange(change: unknown): change is TermChange {
  return (
    !!change &&
    typeof change === 'object' &&
    'term' in change &&
    isTerm(change.term) &&
    'before' in change &&
    validTotal(change.before) &&
    'after' in change &&
    validTotal(change.after)
  )
}

function restoreReceipts(raw: unknown, present: Set<string>): Receipt[] {
  if (!Array.isArray(raw)) return []
  const result: Receipt[] = []
  for (const entry of raw) {
    if (
      !entry ||
      typeof entry.key !== 'string' ||
      !Array.isArray(entry.added) ||
      !Array.isArray(entry.active)
    )
      continue
    const added = [
      ...new Set<string>(
        entry.added.filter(
          (id: unknown) =>
            typeof id === 'string' &&
            (placementsById.get(id)?.slotType === 'plan' || resolveActivities([id]).length),
        ),
      ),
    ]
    if (!added.length) continue
    const active = added.filter((id) => present.has(id) && entry.active.includes(id))
    result.push({
      key: entry.key,
      added,
      active,
      ...(entry.undone === true ? { undone: true } : {}),
      ...(isTerm(entry.previousTerm) ? { previousTerm: entry.previousTerm } : {}),
      ...(Array.isArray(entry.changes) && entry.changes.every(validChange)
        ? { changes: entry.changes }
        : {}),
    })
  }
  return result
}

export function restorePlan(value: unknown): PlanState | undefined {
  if (
    !value ||
    typeof value !== 'object' ||
    !('tracks' in value && 'ids' in value && 'term' in value)
  )
    return
  const { tracks, ids, term } = value
  // v1에는 시간표에서 보고 있던 학기만 저장했다.
  const studentTerm = 'studentTerm' in value ? value.studentTerm : demoStudentTerm
  if (!isTrackPair(tracks) || !Array.isArray(ids) || !isTerm(term) || !isTerm(studentTerm)) return
  const entries = restoreEntries(
    'items' in value ? value.items : undefined,
    ids,
    'activityIds' in value ? value.activityIds : undefined,
    studentTerm,
  )
  const plan: PlanState = { tracks: [...tracks], ids: entries.ids, term, studentTerm }
  if ('activityIds' in value) plan.activityIds = entries.activityIds
  if ('items' in value) plan.items = entries.items
  const present = new Set([...plan.ids, ...(plan.activityIds ?? [])])
  if ('priorityIds' in value && Array.isArray(value.priorityIds)) {
    plan.priorityIds = [
      ...new Set(
        value.priorityIds.filter(
          (id): id is string =>
            typeof id === 'string' &&
            present.has(id) &&
            placementsById.get(id)?.slotType !== 'record',
        ),
      ),
    ]
  }
  if (
    'goal' in value &&
    value.goal &&
    typeof value.goal === 'object' &&
    'name' in value.goal &&
    'years' in value.goal
  ) {
    const { name, years } = value.goal
    if (
      typeof name === 'string' &&
      goalNames.includes(name) &&
      (years === 1 || years === 3 || years === 5)
    )
      plan.goal = { name, years }
  }
  // 이전에 저장한 값에는 5년 계획이 없다. 문자열이 아니면 무시하고 나머지는 그대로 복원한다.
  const fiveYearPlan = cleanFiveYearPlan('fiveYearPlan' in value ? value.fiveYearPlan : undefined)
  if (fiveYearPlan) plan.fiveYearPlan = fiveYearPlan
  if ('receipts' in value) plan.receipts = restoreReceipts(value.receipts, present)
  return plan
}

function semesterTag(offset: number) {
  if (offset < 0) return '지난 학기'
  if (offset === 0) return '이번 학기'
  return offset === 1 ? '다음 학기' : ''
}

export function buildSemesters<T extends Pick<Placement, 'id' | 'term' | 'slotType' | 'courseId'>>(
  selected: T[],
  tracks: string[],
  studentTerm: string,
) {
  const currentIndex = terms.indexOf(studentTerm)
  const trackNames = tracks.map((name) => name + '트랙')
  const trackOrder = (row: T) => trackNames.indexOf(getCourse(row.courseId).track)

  return terms.map((term, index) => {
    const items = selected
      .filter((row) => row.term === term)
      .sort((a, b) => trackOrder(a) - trackOrder(b))
    // 학적 학기가 바뀌어도 수강 계획은 이수 기록으로 자동 전환하지 않는다.
    const earned = credits(items.filter((row) => row.slotType === 'record'))
    const planned = credits(items.filter((row) => row.slotType === 'plan'))
    return {
      term,
      tag: semesterTag(index - currentIndex),
      items,
      credits: earned + planned,
      earned,
      planned,
      isUpcoming: index > currentIndex,
      canRecord:
        index <= currentIndex &&
        placements.some((row) => row.term === term && row.slotType === 'record'),
    }
  })
}

export function termLabel(term: string) {
  const [year, semester] = term.split('-')
  return `${year}학년 ${semester}학기`
}

export function credits(items: Pick<Placement, 'courseId'>[]) {
  return items.reduce((sum, item) => sum + getCourse(item.courseId).credits, 0)
}

// 한 과목은 한 학기에만 둔다. 학기를 바꾸면 기존 배치를 교체한다.
export function replaceCourse(ids: string[], courseId: string, next: Placement | null | undefined) {
  // 조회 실패(undefined)는 무시하고 명시적인 삭제(null)만 허용한다.
  if (next === undefined) return ids
  const target = next && placementsById.get(next.id)
  if (
    next &&
    (!target ||
      next.courseId !== courseId ||
      target.courseId !== courseId ||
      target.term !== next.term ||
      target.slotType !== next.slotType)
  )
    return ids
  const keep = placements
    .filter((row) => ids.includes(row.id) && row.courseId !== courseId)
    .map((row) => row.id)
  return next ? [...keep, next.id] : keep
}
