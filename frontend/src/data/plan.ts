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

export type PlanState = {
  tracks: string[]
  ids: string[]
  activityIds?: string[]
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

// 저장된 배치를 기본 배치보다 먼저 처리해 사용자가 정한 학기를 유지한다.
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
    ids: uniquePlacementIds([...(previous?.ids ?? []), ...defaults]),
    activityIds: previous?.activityIds ?? [],
    term: previous?.term ?? firstTerm,
    studentTerm,
  }
}

export const defaultPlan = createPlan(demoTracks, demoStudentTerm)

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
  const plan: PlanState = { tracks: [...tracks], ids: uniquePlacementIds(ids), term, studentTerm }
  if ('activityIds' in value) {
    plan.activityIds = resolveActivities(value.activityIds).map((row) => row.id)
  }
  return plan
}

function semesterTag(offset: number) {
  if (offset < 0) return '지난 학기'
  if (offset === 0) return '이번 학기'
  return offset === 1 ? '다음 학기' : ''
}

export function buildSemesters(selected: Placement[], tracks: string[], studentTerm: string) {
  const currentIndex = terms.indexOf(studentTerm)
  const trackNames = tracks.map((name) => name + '트랙')
  const trackOrder = (row: Placement) => trackNames.indexOf(getCourse(row.courseId).track)

  return terms.map((term, index) => {
    const items = selected
      .filter((row) => row.term === term)
      .sort((a, b) => trackOrder(a) - trackOrder(b))
    return {
      term,
      tag: semesterTag(index - currentIndex),
      items,
      credits: credits(items),
      isRecord: index <= currentIndex,
    }
  })
}

export function termLabel(term: string) {
  const [year, semester] = term.split('-')
  return `${year}학년 ${semester}학기`
}

export function credits(items: Placement[]) {
  return items.reduce((sum, item) => sum + getCourse(item.courseId).credits, 0)
}

// 한 과목은 한 학기에만 둔다. 학기를 바꾸면 기존 배치를 교체한다.
export function replaceCourse(ids: string[], courseId: string, next?: Placement) {
  const keep = placements
    .filter((row) => ids.includes(row.id) && row.courseId !== courseId)
    .map((row) => row.id)
  return next ? [...keep, next.id] : keep
}
