import { useState } from 'react'
import { BriefcaseBusiness, Minus, Plus, X } from 'lucide-react'
import { Link } from 'react-router'
import { Header } from '../components/Layout'
import { credits, termLabel } from '../data/plan'
import { getCourse, terms } from '../data/roadmate'
import type { Plan } from '../usePlan'
import { Progress } from './Student'

export function Roadmap({ plan }: { plan: Plan }) {
  const [year, setYear] = useState('전체')
  return (
    <>
      <Header title="내 로드맵">현재 1학년 2학기</Header>
      <Progress plan={plan} />
      <Link to="/seniors" className="panel my-3 block bg-pale">
        <div className="flex items-center justify-between text-sm font-bold text-deep">
          맞춤 선배 추천 <span className="pill bg-white">같은 두 트랙</span>
        </div>
        <div className="my-2 flex items-center gap-3">
          <span className="rounded-[14px] bg-blue-100 p-2.5 text-brand">
            <BriefcaseBusiness size={20} />
          </span>
          <div>
            <h2 className="text-lg font-bold">공공기관 데이터·정보 관리</h2>
            <p className="mt-0.5 text-[13px] text-sub">같은 트랙을 공부한 선배의 가상 사례</p>
          </div>
        </div>
        <p className="text-[15px] font-bold text-deep">추천 로드맵 보기 ›</p>
      </Link>
      <div className="my-3 flex items-center justify-between">
        <h2 className="text-[21px] font-bold">학기별 계획</h2>
        <Link to="/timetable" className="-my-3 py-3 text-[13px] text-sub">
          시간표 보기 ›
        </Link>
      </div>
      <div className="mb-3 flex gap-1.5" aria-label="학년 필터">
        {['전체', '1학년', '2학년', '3학년', '4학년'].map((item) => (
          <button
            key={item}
            className="choice"
            aria-pressed={item === year}
            onClick={() => setYear(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {terms
        .filter((term) => year === '전체' || year[0] === term[0])
        .map((term) => {
          const items = plan.selected.filter((item) => item.term === term)
          const record = term.startsWith('1-')
          const tag = { '1-1': '지난 학기', '1-2': '이번 학기', '2-1': '다음 학기' }[term]
          return (
            <details
              key={term}
              open={term === plan.term}
              className="group mb-2 rounded-[20px] bg-white px-3.5"
            >
              <summary className="flex min-h-13 items-center gap-2">
                <strong className="mr-auto">{termLabel(term)}</strong>
                {!!items.length && (
                  <span className="text-[13px] text-sub">{credits(items)}학점</span>
                )}
                {tag && (
                  <span className={record ? 'pill bg-mint text-ocean' : 'pill bg-pale text-deep'}>
                    {tag}
                  </span>
                )}
                <Plus size={16} className="text-sub group-open:hidden" />
                <Minus size={16} className="hidden text-sub group-open:block" />
              </summary>
              <div className="space-y-3 pb-3.5">
                {items.map((row) => {
                  const course = getCourse(row.courseId)
                  return (
                    <div className="flex items-center justify-between gap-2" key={row.id}>
                      <div>
                        <strong className="text-sm">{course.name}</strong>
                        <p className="mt-1 text-xs text-sub">
                          {course.track.replace('트랙', '')} · {course.category} · {course.credits}
                          학점
                        </p>
                      </div>
                      {row.initiallySelected || record ? (
                        <span className="pill shrink-0 bg-soft text-sub">
                          {record ? '이수 완료' : '수강 예정'}
                        </span>
                      ) : (
                        <button
                          aria-label={course.name + ' 삭제'}
                          className="grid size-11 place-items-center text-sub"
                          onClick={() => plan.assign(row.courseId)}
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>
                  )
                })}
                <Link
                  to={record ? '/credits' : '/seniors'}
                  className="flex min-h-11 items-center justify-center rounded-xl bg-pale text-sm font-bold text-deep"
                >
                  {record ? '이수 과목 관리' : '+ 선배 과목 추가'}
                </Link>
              </div>
            </details>
          )
        })}
    </>
  )
}
