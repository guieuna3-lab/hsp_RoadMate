import demo from './seniors.demo.json'
import { getCourse, placements, seniors, terms, type Placement } from './roadmate'

// 진로명과 가상 사례 여부는 시간표와 같은 원본을 쓴다.
export const profiles = demo.profiles.map((profile) => {
  const senior = seniors.find((item) => item.id === profile.seniorId)
  if (!senior) throw new Error('선배 정보를 찾을 수 없습니다.')
  return { ...senior, ...profile }
})
export type SeniorProfile = (typeof profiles)[number]

export function getSenior(id: string | undefined | null) {
  return profiles.find((profile) => profile.seniorId === id)
}

// 키워드가 없거나 추천이 한 명으로 정해지지 않을 때 보여 주는 선배
export const defaultSeniorId = 'S01'

// 맞춤 선배: 온보딩에서 고른 관심 키워드가 선배의 관심 분야(interests)와 겹치는 수로 고른다.
// 가장 많이 겹치는 선배들 중에서 S01, S02, S03 순서로 고른다.
// 겹치는 선배가 아무도 없거나 키워드가 없을 때만 S01을 보여 준다.
export function recommendSenior(keywords: string[]) {
  const scored = profiles
    .map((senior) => ({
      senior,
      matches: senior.interests.filter((interest) => keywords.includes(interest)),
    }))
    .sort((a, b) => a.senior.seniorId.localeCompare(b.senior.seniorId))
  const best = Math.max(...scored.map((row) => row.matches.length))
  const top = scored.find((row) => row.matches.length === best)
  if (best > 0 && top) return top
  const fallback = scored.find((row) => row.senior.seniorId === defaultSeniorId)
  if (!fallback) throw new Error('기본 선배 정보를 찾을 수 없습니다.')
  return fallback
}

export function sameTracks(profile: SeniorProfile, tracks: string[]) {
  return (
    profile.tracks.length === tracks.length &&
    profile.tracks.every((track) => tracks.includes(track))
  )
}

export const activities = demo.activityPlacements.map((row) => {
  const activity = demo.activities.find((item) => item.id === row.activityId)
  if (!activity) throw new Error('활동 정보를 찾을 수 없습니다.')
  return { ...row, name: activity.name, category: activity.category }
})
export type ActivityPlacement = (typeof activities)[number]

export function getSeniorTerms(seniorId: string) {
  const tracks = getSenior(seniorId)?.tracks.map((name) => name + '트랙') ?? []
  const order = (row: Placement) => tracks.indexOf(getCourse(row.courseId).track)
  return terms.map((term) => ({
    term,
    courses: placements
      .filter((row) => row.term === term && row.seniorIds.includes(seniorId))
      .sort(
        (a, b) => order(a) - order(b) || Number(b.initiallySelected) - Number(a.initiallySelected),
      ),
    activities: activities.filter((row) => row.term === term && row.seniorId === seniorId),
    unavailable: demo.unavailable.filter(
      (row) => row.term === term && row.seniorIds.includes(seniorId),
    ),
  }))
}

// 같은 활동을 여러 선배가 추천해도 처음 담은 배치와 학기를 유지한다.
export function resolveActivities(ids: unknown) {
  const byActivity = new Map<string, ActivityPlacement>()
  if (Array.isArray(ids)) {
    for (const id of ids) {
      const row = activities.find((activity) => activity.id === id)
      if (row && !byActivity.has(row.activityId)) byActivity.set(row.activityId, row)
    }
  }
  return [...byActivity.values()]
}
