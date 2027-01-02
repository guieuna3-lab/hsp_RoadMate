import { demoTracks } from './plan'
import { studentTerm as demoStudentTerm, terms } from './roadmate'

export const tracks = [
  { name: '지식정보문화', college: '크리에이티브인문예술대학', filter: '인문예술' },
  { name: '빅데이터', college: 'IT공과대학', filter: 'IT공과' },
  { name: '문학문화콘텐츠학과', college: '창의융합대학', filter: '창의융합' },
] as const

export const collegeFilters = ['전체', ...new Set(tracks.map((track) => track.filter))] as const

// Figma 시연 안내용이다. 실제 학사 기준과 적용 학년도는 연동 전에 확인한다.
export const demoTrackNote = { track: '빅데이터', courseId: 'RM001', minimumGrade: 'B0' }

// 추천 조합을 이루는 트랙. 문학문화콘텐츠는 과목 데이터가 없어 시연에서 고를 수 없다.
export type ComboTrack = '지식정보문화' | '빅데이터' | '문학문화콘텐츠'
type KeywordLink = { track: ComboTrack; reason: string }

// 관심 키워드가 이어지는 트랙과 그 이유. 한 키워드가 여러 트랙에 이어질 수 있다.
export const keywordLinks = {
  데이터: [{ track: '빅데이터', reason: '데이터 해석' }],
  공공기관: [{ track: '지식정보문화', reason: '공공 정보 정리' }],
  개발: [{ track: '빅데이터', reason: '프로그래밍' }],
  도서관: [{ track: '지식정보문화', reason: '자료 분류·찾기' }],
  콘텐츠: [
    { track: '지식정보문화', reason: '디지털 자료 관리' },
    { track: '문학문화콘텐츠', reason: '문화 콘텐츠 제작' },
  ],
  기획: [
    { track: '지식정보문화', reason: '정보 서비스 기획' },
    { track: '문학문화콘텐츠', reason: '문화 콘텐츠 기획' },
  ],
  인공지능: [{ track: '빅데이터', reason: '데이터 학습' }],
  연구: [{ track: '빅데이터', reason: '통계 분석' }],
  교육: [{ track: '지식정보문화', reason: '정보 활용 교육' }],
} satisfies Record<string, KeywordLink[]>
export type Keyword = keyof typeof keywordLinks
export const keywords = Object.keys(keywordLinks) as Keyword[]

function isKeyword(value: string): value is Keyword {
  return value in keywordLinks
}

// 점수가 같으면 이 순서를 따른다. 지금 체험할 수 있는 조합은 지식정보문화 + 빅데이터뿐이다.
const combos: [ComboTrack, ComboTrack][] = [
  ['지식정보문화', '빅데이터'],
  ['지식정보문화', '문학문화콘텐츠'],
  ['빅데이터', '문학문화콘텐츠'],
]

export type TrackMatch = { track: ComboTrack; matches: { keyword: Keyword; reason: string }[] }
export type ComboScore = {
  tracks: [ComboTrack, ComboTrack]
  // 두 트랙에 각각 연결된 키워드 수의 합. 두 트랙에 모두 이어진 키워드는 양쪽에서 센다.
  score: number
  available: boolean
  byTrack: TrackMatch[]
}

export function rankCombos(selected: string[]): ComboScore[] {
  const picked = [...new Set(selected)].filter(isKeyword)
  return combos
    .map((tracks) => {
      const byTrack = tracks.map((track) => ({
        track,
        matches: picked.flatMap((keyword) =>
          keywordLinks[keyword]
            .filter((link) => link.track === track)
            .map(({ reason }) => ({ keyword, reason })),
        ),
      }))
      return {
        tracks,
        byTrack,
        score: byTrack.reduce((sum, row) => sum + row.matches.length, 0),
        available: tracks.every((track) => demoTracks.includes(track)),
      }
    })
    .sort((a, b) => b.score - a.score)
}

// 1위 조합, 지금 체험할 수 있는 조합, 그 밖에 연결된 키워드가 있는 조합
export function recommendCombos(selected: string[]) {
  const ranked = rankCombos(selected)
  const best = ranked[0]
  const playable = ranked.find((combo) => combo.available) ?? best
  const others = ranked.filter((combo) => combo !== best && combo !== playable && combo.score > 0)
  return { best, playable, others }
}

export type Draft = {
  tracks: string[]
  keywords: string[]
  filter: string
  query: string
  // 온보딩에서 고른 현재 학기. 트랙을 확정할 때 계획의 학적 학기로 반영한다.
  studentTerm: string
}

function validChoices(value: unknown, options: string[], limit: number) {
  if (!Array.isArray(value)) return []
  const choices = value.filter((item): item is string => options.includes(item))
  return [...new Set(choices)].slice(0, limit)
}

// 이전 세션에 학기가 없으면 확정한 계획의 학적 학기, 그마저 없으면 시연 학기를 쓴다.
export function restoreDraft(
  value: unknown,
  confirmed: string[] = [],
  confirmedTerm = demoStudentTerm,
): Draft {
  const draft = value && typeof value === 'object' ? value : {}
  return {
    studentTerm:
      'studentTerm' in draft &&
      typeof draft.studentTerm === 'string' &&
      terms.includes(draft.studentTerm)
        ? draft.studentTerm
        : confirmedTerm,
    tracks: 'tracks' in draft ? validChoices(draft.tracks, demoTracks, 2) : confirmed,
    keywords: 'keywords' in draft ? validChoices(draft.keywords, keywords, 3) : [],
    filter:
      'filter' in draft &&
      typeof draft.filter === 'string' &&
      collegeFilters.some((filter) => filter === draft.filter)
        ? draft.filter
        : '전체',
    query: 'query' in draft && typeof draft.query === 'string' ? draft.query : '',
  }
}

export function toggleChoice(items: string[], item: string, limit: number) {
  if (items.includes(item)) return items.filter((value) => value !== item)
  return items.length < limit ? [...items, item] : items
}
