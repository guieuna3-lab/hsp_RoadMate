import { useState } from 'react'
import { BriefcaseBusiness, Minus, Plus, X } from 'lucide-react'
import { Link } from 'react-router'
import { Header } from '../components/Layout'
import { buildSemesters, termLabel } from '../data/plan'
import { getCourse, seniors } from '../data/roadmate'
import type { Plan } from '../usePlan'
import { Progress } from './Student'

export function Roadmap({ plan }: { plan: Plan }) {
  const [year, setYear] = useState('전체')
  const semesters = buildSemesters(plan.selected, plan.tracks, plan.studentTerm)
  const years = [...new Set(semesters.map(({ term }) => term.split('-')[0] + '학년'))]
  return (
    <>
      <Header title="내 로드맵">{`현재 ${termLabel(plan.studentTerm)}`}</Header>
      <Progress plan={plan} />
      <Link to="/seniors" className="my-3 block rounded-[20px] bg-pale p-4">
        <div className="flex items-center justify-between text-sm font-bold text-deep">
          맞춤 선배 추천 <span className="pill bg-white">같은 두 트랙</span>
        </div>
        <div className="my-2 flex items-center gap-2.5">
          <span className="rounded-xl bg-brand/10 p-[9px] text-brand">
            <BriefcaseBusiness size={22} strokeWidth={1.8} aria-hidden />
          </span>
          <div>
            <h2 className="text-[clamp(17px,5.4vw,21px)]/[30px] font-bold tracking-[-0.03em]">
              {seniors[0].name}
            </h2>
            <p className="mt-0.5 text-[13px]/5 font-medium text-sub">
              같은 트랙을 공부한 선배의 가상 사례
            </p>
          </div>
        </div>
        <p className="text-[15px] font-bold text-deep">추천 로드맵 보기 ›</p>
      </Link>
      <div className="my-3 flex items-center justify-between">
        <h2 className="text-[21px] font-bold">학기별 계획</h2>
        <Link
          to="/timetable"
          className="-my-1.5 flex min-h-11 items-center text-[13px] font-medium text-sub"
        >
          시간표 보기 ›
        </Link>
      </div>
      <div className="mb-3 flex gap-1.5" role="group" aria-label="학년 필터">
        {['전체', ...years].map((item) => (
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
      {semesters
        .filter(({ term }) => year === '전체' || term.startsWith(year.replace('학년', '-')))
        .map(({ term, items, credits, tag, isRecord }) => (
          <details
            key={term}
            open={term === plan.term}
            className="group mb-2 rounded-2xl bg-white px-3.5"
          >
            <summary className="flex min-h-[50px] items-center gap-1.5">
              <strong className="mr-auto">{termLabel(term)}</strong>
              <span className="text-[13px]/5 font-medium text-sub">{credits}학점</span>
              {tag && (
                <span
                  className={
                    tag === '지난 학기' ? 'pill bg-mint text-ocean' : 'pill bg-pale text-deep'
                  }
                >
                  {tag}
                </span>
              )}
              <Plus size={16} className="text-sub group-open:hidden" aria-hidden />
              <Minus size={16} className="hidden text-sub group-open:block" aria-hidden />
            </summary>
            <div className="space-y-3 pb-3.5">
              {items.length === 0 && (
                <p className="text-sm text-muted">
                  {isRecord ? '등록한 이수 과목이 없어요.' : '아직 계획한 과목이 없어요.'}
                </p>
              )}
              {items.map((row) => {
                const course = getCourse(row.courseId)
                const record = row.slotType === 'record'
                return (
                  <div className="flex items-center justify-between gap-2" key={row.id}>
                    <div>
                      <strong className="text-[15px]/[22px]">{course.name}</strong>
                      <p className="mt-0.5 text-[13px]/5 font-medium text-sub">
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
                to={isRecord ? '/credits' : '/seniors'}
                className="flex min-h-11 items-center justify-center rounded-xl bg-pale text-sm font-bold text-deep"
              >
                {isRecord ? '이수 과목 관리' : '+ 선배 과목 추가'}
              </Link>
            </div>
          </details>
        ))}
    </>
  )
}
