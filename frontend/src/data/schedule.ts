import { getCourse, type Meeting } from './roadmate'

type Scheduled = { id: string; courseId: string; term: string; meetings: Meeting[] }

export type Conflict = {
  term: string
  isoWeekday: number
  start: string
  end: string
  ids: [string, string]
  courseIds: [string, string]
  // 겹친 두 수업 각각의 원래 시간. 시간표에서 해당 블록만 표시하는 데 쓴다.
  meetings: [Meeting, Meeting]
}

const weekdays = '일월화수목금토'

function minutes(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

function clock(value: number) {
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`
}

// 같은 학기·요일에 수업 시간이 조금이라도 겹치면 충돌로 본다. 한 수업이 끝나는 시각에
// 다음 수업이 시작하면 겹치지 않는다. 시간이 없는 항목은 비교하지 않는다.
export function findConflicts(rows: Scheduled[]): Conflict[] {
  const result: Conflict[] = []
  rows.forEach((a, index) => {
    for (const b of rows.slice(index + 1)) {
      if (a.term !== b.term || a.courseId === b.courseId) continue
      for (const x of a.meetings)
        for (const y of b.meetings) {
          if (x.isoWeekday !== y.isoWeekday) continue
          const start = Math.max(minutes(x.start), minutes(y.start))
          const end = Math.min(minutes(x.end), minutes(y.end))
          if (start < end)
            result.push({
              term: a.term,
              isoWeekday: x.isoWeekday,
              start: clock(start),
              end: clock(end),
              ids: [a.id, b.id],
              courseIds: [a.courseId, b.courseId],
              meetings: [x, y],
            })
        }
    }
  })
  return result
}

// 새로 담거나 옮길 한 과목이 그 학기의 기존 수업과 겹치는지 확인한다. 옮기는 항목 자신은 제외한다.
export function candidateConflicts(
  rows: Scheduled[],
  candidate: Scheduled,
  excludeId = candidate.id,
): Conflict[] {
  const others = rows.filter((row) => row.term === candidate.term && row.id !== excludeId)
  return findConflicts([candidate, ...others]).filter((conflict) =>
    conflict.ids.includes(candidate.id),
  )
}

// 시간표 블록 키(배치 ID + 요일 + 시작 시각)로 실제로 겹친 수업만 고른다.
export function conflictSlots(conflicts: Conflict[]) {
  return new Set(
    conflicts.flatMap((conflict) =>
      conflict.ids.map(
        (id, index) => id + conflict.meetings[index].isoWeekday + conflict.meetings[index].start,
      ),
    ),
  )
}

export function conflictDay(conflict: Conflict) {
  return `${weekdays[conflict.isoWeekday % 7]} ${conflict.start}–${conflict.end}`
}

// 예: 월 09:00–10:30 · 자료구조 · 분류의 이해
export function describeConflict(conflict: Conflict) {
  return [conflictDay(conflict), ...conflict.courseIds.map((id) => getCourse(id).name)].join(' · ')
}

// 후보 과목 기준 안내. 예: 시간 겹침 · 지식의 세계(월 09:00)
export function overlapReason(conflicts: Conflict[], candidateCourseId: string) {
  if (!conflicts.length) return ''
  const names = conflicts.map((conflict) => {
    const other = conflict.courseIds.find((id) => id !== candidateCourseId) ?? conflict.courseIds[1]
    return `${getCourse(other).name}(${weekdays[conflict.isoWeekday % 7]} ${conflict.start})`
  })
  return '시간 겹침 · ' + [...new Set(names)].join(', ')
}
