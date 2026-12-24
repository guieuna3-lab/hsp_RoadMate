import { BriefcaseBusiness, ChartColumn, ChevronRight, LibraryBig } from 'lucide-react'
import { Link } from 'react-router'
import { Header } from '../components/Layout'
import { seniors } from '../data/roadmate'
import type { Plan } from '../usePlan'

const examples = [
  {
    icon: BriefcaseBusiness,
    style: 'bg-pale text-brand',
    keywords: '데이터 · 공공기관 · DB',
    classes: '자료구조 · 분류의 이해',
    activity: 'SQLD 취득',
  },
  {
    icon: LibraryBig,
    style: 'bg-mint text-ocean',
    keywords: '데이터 · 도서관 시스템',
    classes: '컴퓨터구조 · 지식정보서비스',
    activity: '코딩 스터디 소모임',
  },
  {
    icon: ChartColumn,
    style: 'bg-lavender text-purple',
    keywords: 'AI · 검색 · 소셜데이터',
    classes: '확률및통계 · 정보학의 이해',
    activity: '데이터 시각화 공모전',
  },
]

export function Seniors({ plan }: { plan: Plan }) {
  return (
    <>
      <Header title="선배 탐색">가상 사례</Header>
      <h2 className="font-bold">내 트랙과 같은 선배 {seniors.length}명</h2>
      <div className="mt-2.5 flex gap-2">
        {plan.tracks.map((track, i) => (
          <span key={track} className={i ? 'pill bg-mint text-ocean' : 'pill bg-pale text-deep'}>
            {track}
          </span>
        ))}
      </div>
      {seniors.map((senior, i) => {
        const { icon: Icon, style, keywords, classes, activity } = examples[i]
        return (
          <Link
            key={senior.id}
            className="panel mt-3.5 block"
            to={'/timetable?senior=' + senior.id}
          >
            <div className="mb-2.5 flex items-center gap-3 border-b border-line pb-2.5">
              <span className={'rounded-[14px] p-2.5 ' + style}>
                <Icon size={20} />
              </span>
              <div>
                <h2 className="font-bold">{senior.name}</h2>
                <p className="mt-0.5 text-[13px] text-muted">{keywords}</p>
              </div>
              <ChevronRight className="ml-auto text-muted" size={18} />
            </div>
            <p className="text-sm text-sub">
              <span className="inline-block w-11">2학년</span>
              {classes}
            </p>
            <p className="mt-1 text-[13px] text-purple">
              <span className="inline-block w-11">활동</span>
              {activity}
            </p>
            <p className="mt-2.5 text-[13px] font-medium text-deep">선배 시간표 보기 ›</p>
          </Link>
        )
      })}
    </>
  )
}
