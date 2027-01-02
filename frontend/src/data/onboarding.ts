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

export const interests: Record<string, string> = {
  데이터: '빅데이터 · 데이터 해석',
  공공기관: '지식정보문화 · 공공 정보 정리',
  개발: '빅데이터 · 프로그래밍',
  도서관: '지식정보문화 · 자료 분류·찾기',
  콘텐츠: '지식정보문화 · 디지털 자료 관리',
  기획: '지식정보문화 · 정보 서비스 기획',
  인공지능: '빅데이터 · 데이터 학습',
  연구: '빅데이터 · 통계 분석',
  교육: '지식정보문화 · 정보 활용 교육',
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
    keywords: 'keywords' in draft ? validChoices(draft.keywords, Object.keys(interests), 3) : [],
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
