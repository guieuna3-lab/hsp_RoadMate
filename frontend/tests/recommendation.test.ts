import { expect, test } from 'vitest'
import { keywordLinks, keywords, rankCombos, recommendCombos } from '../src/data/onboarding'
import { profiles, recommendSenior } from '../src/data/seniors'

const summary = (selected: string[]) =>
  rankCombos(selected).map(
    ({ tracks, score, byTrack }) =>
      tracks.join('+') +
      ' ' +
      score +
      ' (' +
      byTrack.map((row) => row.matches.length).join('+') +
      ')',
  )

test('9개 키워드는 기존 트랙 연결을 유지하고 콘텐츠·기획만 문학문화콘텐츠에도 이어진다', () => {
  const table = Object.fromEntries(
    keywords.map((keyword) => [keyword, keywordLinks[keyword].map((link) => link.track)]),
  )
  expect(table).toEqual({
    데이터: ['빅데이터'],
    공공기관: ['지식정보문화'],
    개발: ['빅데이터'],
    도서관: ['지식정보문화'],
    콘텐츠: ['지식정보문화', '문학문화콘텐츠'],
    기획: ['지식정보문화', '문학문화콘텐츠'],
    인공지능: ['빅데이터'],
    연구: ['빅데이터'],
    교육: ['지식정보문화'],
  })
})

test('조합 점수는 두 트랙에 연결된 키워드 수의 합이고 여러 트랙에 이어진 키워드는 양쪽에서 센다', () => {
  expect(summary(['콘텐츠', '기획', '교육'])).toEqual([
    '지식정보문화+문학문화콘텐츠 5 (3+2)',
    '지식정보문화+빅데이터 3 (3+0)',
    '빅데이터+문학문화콘텐츠 2 (0+2)',
  ])
  expect(summary(['데이터', '공공기관', '도서관'])).toEqual([
    '지식정보문화+빅데이터 3 (2+1)',
    '지식정보문화+문학문화콘텐츠 2 (2+0)',
    '빅데이터+문학문화콘텐츠 1 (1+0)',
  ])
})

test('동점이면 지식정보문화+빅데이터를 먼저 두고 잘못된·중복 키워드는 세지 않는다', () => {
  expect(summary(['데이터', '콘텐츠'])[0]).toBe('지식정보문화+빅데이터 2 (1+1)')
  expect(summary(['데이터', '콘텐츠'])[1]).toBe('지식정보문화+문학문화콘텐츠 2 (1+1)')
  expect(summary([])[0]).toBe('지식정보문화+빅데이터 0 (0+0)')
  expect(summary(['데이터', '데이터', '없는 키워드'])[0]).toBe('지식정보문화+빅데이터 1 (0+1)')
})

test('문학문화콘텐츠 조합이 1위여도 지금 체험할 수 있는 조합을 따로 고른다', () => {
  const content = recommendCombos(['콘텐츠', '기획', '교육'])
  expect(content.best.tracks).toEqual(['지식정보문화', '문학문화콘텐츠'])
  expect(content.best.available).toBe(false)
  expect(content.playable.tracks).toEqual(['지식정보문화', '빅데이터'])
  expect(content.playable.available).toBe(true)
  expect(content.others.map((combo) => combo.tracks)).toEqual([['빅데이터', '문학문화콘텐츠']])

  const data = recommendCombos(['데이터', '공공기관', '도서관'])
  expect(data.best).toBe(data.playable)
  expect(data.best.tracks).toEqual(['지식정보문화', '빅데이터'])
})

test('추천 이유에는 그 트랙에 실제로 연결된 키워드만 남는다', () => {
  const { best, playable } = recommendCombos(['콘텐츠', '기획', '교육'])
  expect(best.byTrack).toEqual([
    {
      track: '지식정보문화',
      matches: [
        { keyword: '콘텐츠', reason: '디지털 자료 관리' },
        { keyword: '기획', reason: '정보 서비스 기획' },
        { keyword: '교육', reason: '정보 활용 교육' },
      ],
    },
    {
      track: '문학문화콘텐츠',
      matches: [
        { keyword: '콘텐츠', reason: '문화 콘텐츠 제작' },
        { keyword: '기획', reason: '문화 콘텐츠 기획' },
      ],
    },
  ])
  expect(playable.byTrack[1]).toEqual({ track: '빅데이터', matches: [] })
})

test('맞춤 선배는 가장 많이 겹치는 선배 중 S01·S02·S03 순서로 고르고 겹침이 없으면 S01이다', () => {
  // 선배의 관심 분야는 온보딩 9개 키워드로만 적는다.
  for (const senior of profiles) {
    expect(senior.interests.every((interest) => (keywords as string[]).includes(interest))).toBe(
      true,
    )
  }
  const pick = (selected: string[]) => {
    const { senior, matches } = recommendSenior(selected)
    return senior.seniorId + ' ' + matches.join('·')
  }
  // S01·S02가 2개씩 같으면 앞 순서인 S01이다.
  expect(pick(['데이터', '공공기관', '도서관'])).toBe('S01 데이터·공공기관')
  // S02·S03이 1개씩 같고 S01은 0개면, 동점인 두 명 중 앞 순서인 S02다.
  expect(pick(['개발', '연구'])).toBe('S02 개발')
  // 셋 다 1개씩 같으면 S01이다.
  expect(pick(['데이터'])).toBe('S01 데이터')
  expect(pick(['개발', '도서관'])).toBe('S02 도서관·개발')
  expect(pick(['인공지능', '연구'])).toBe('S03 인공지능·연구')
  // 겹치는 선배가 없거나 키워드가 없을 때만 S01이다.
  expect(pick(['콘텐츠', '기획', '교육'])).toBe('S01 ')
  expect(pick([])).toBe('S01 ')
})
