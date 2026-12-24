import { getCourse, initialIds, placements } from './roadmate'
import type { Placement } from './roadmate'

export const defaultPlan = {
  tracks: ['지식정보문화', '빅데이터'],
  ids: initialIds,
  term: '2-1',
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
