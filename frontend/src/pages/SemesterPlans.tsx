import { ChevronRight, Minus, Plus, Star, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Header } from '../components/Layout'
import { SeniorIcon } from '../components/SeniorProfile'
import { credits, termLabel } from '../data/plan'
import { recommendSenior, sameTracks } from '../data/seniors'
import type { Plan } from '../usePlan'
import { AddButton, ItemButton } from './ItemSheets'
import { roadmapTerms, semesterLabels } from './roadmapItems'

type RoadmapView = { from?: string; year?: string; openTerms?: string[]; preferred?: string }

export function SemesterPlans({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { search, state } = useLocation()
  const view: RoadmapView = state ?? {}
  const semesters = roadmapTerms(plan)
  const target = semesters.find(({ term }) => term === params.get('term'))
  const year = view.year ?? (target ? target.term.split('-')[0] + '학년' : '전체')
  const openTerms = view.openTerms ?? [
    target?.term ?? plan.term,
    ...(view.preferred ? [view.preferred] : []),
  ]
  const years = [...new Set(semesters.map(({ term }) => term.split('-')[0] + '학년'))]
  const planned = plan.selected.filter((item) => item.slotType === 'plan')
  const { senior: recommended, matches } = recommendSenior(plan.draft.keywords)

  function updateView(changes: RoadmapView) {
    navigate('/roadmap/semesters' + search, {
      replace: true,
      state: { ...view, year, openTerms, ...changes },
    })
  }

  return (
    <>
      <Header title="내 로드맵">{'현재 ' + termLabel(plan.studentTerm)}</Header>
      <Link
        className="flex min-h-11 items-center justify-between rounded-xl bg-pale px-3 text-sm font-bold text-brand"
        to="/roadmap"
      >
        다음 학기 요약 보기 <ChevronRight size={16} aria-hidden />
      </Link>
      {sameTracks(recommended, plan.tracks) && (
        <Link
          to={'/seniors/' + recommended.seniorId}
          state={{ from: 'roadmap' }}
          className="mt-3 block rounded-[20px] bg-pale p-4"
        >
          <div className="flex items-center justify-between text-sm font-bold text-brand">
            맞춤 선배 추천 <span className="pill bg-white">같은 트랙</span>
          </div>
          <div className="my-2 flex items-center gap-2.5">
            <SeniorIcon
              seniorId={recommended.seniorId}
              className="size-10 shrink-0 rounded-xl bg-brand/10 p-[9px] text-brand"
            />
            <div>
              <h2 className="text-[clamp(16px,5.3vw,21px)]/[30px] font-bold">{recommended.name}</h2>
              <p className="text-[13px]/5 font-medium text-sub">
                같은 트랙을 공부한 선배의 {recommended.isFictional ? '가상 사례' : '사례'}
              </p>
              {matches.length > 0 && (
                <p className="text-[13px]/5 font-semibold text-brand">
                  관심 분야 겹침 · {matches.join('·')}
                </p>
              )}
            </div>
          </div>
          <span className="text-sm font-bold text-brand">추천 로드맵 보기 ›</span>
        </Link>
      )}
      <div className="my-3 flex flex-wrap items-center justify-between gap-x-2">
        <h2 className="text-[21px] font-bold">학기별 계획</h2>
        <span className="text-[13px] font-medium text-sub">
          전체 계획 {planned.length}과목 · {credits(planned)}학점
        </span>
      </div>
      <div className="mb-3 flex gap-1.5" role="group" aria-label="학년 필터">
        {['전체', ...years].map((item) => (
          <button
            key={item}
            className="choice"
            aria-pressed={item === year}
            onClick={() => updateView({ year: item })}
          >
            {item}
          </button>
        ))}
      </div>
      {semesters
        .filter(({ term }) => year === '전체' || term.startsWith(year.replace('학년', '-')))
        .map((semester) => {
          const { term, rows, tag, canRecord, isUpcoming } = semester
          return (
            <details
              key={term}
              open={openTerms.includes(term)}
              className="group mb-2 rounded-2xl bg-white px-3.5"
            >
              <summary
                className="flex min-h-[50px] flex-wrap items-center gap-x-1.5"
                onClick={(e) => {
                  e.preventDefault()
                  updateView({
                    openTerms: openTerms.includes(term)
                      ? openTerms.filter((t) => t !== term)
                      : [...openTerms, term],
                  })
                }}
              >
                <strong className="mr-auto">{termLabel(term)}</strong>
                <span className="flex flex-col items-end text-[13px]/5 font-medium">
                  {semesterLabels(semester).map(({ text, recorded }) => (
                    <span key={text} className={recorded ? 'text-ocean' : 'text-brand'}>
                      {text}
                    </span>
                  ))}
                </span>
                <span
                  className={
                    'pill ' +
                    (tag === '이번 학기'
                      ? 'bg-cream text-orange'
                      : isUpcoming
                        ? 'bg-pale text-brand'
                        : 'bg-soft text-sub')
                  }
                >
                  {tag || '수강 예정'}
                </span>
                <Plus size={16} className="text-sub group-open:hidden" aria-hidden />
                <Minus size={16} className="hidden text-sub group-open:block" aria-hidden />
              </summary>
              <div className="space-y-3 pb-3.5">
                {!rows.length && (
                  <p className="text-sm text-muted">
                    {isUpcoming ? '아직 계획한 과목이 없어요.' : '등록한 이수 과목이 없어요.'}
                  </p>
                )}
                {rows.map((item) => {
                  const { id, course, name, category, isRecord } = item
                  return (
                    <div key={id} className="flex items-center justify-between gap-2">
                      <ItemButton
                        plan={plan}
                        item={item}
                        className="flex flex-1 items-center justify-between gap-2"
                      >
                        <span className="min-w-0">
                          <strong
                            className={
                              'flex items-center gap-1 text-[15px]/[22px] ' +
                              (!course ? 'text-purple' : '')
                            }
                          >
                            {plan.state.priorityIds?.includes(id) && (
                              <Star
                                size={14}
                                className="shrink-0 fill-current text-brand"
                                aria-label="우선"
                              />
                            )}
                            {name}
                          </strong>
                          {course ? (
                            <span className="mt-0.5 block text-[13px]/5 font-medium text-sub">
                              {course.track.replace('트랙', '')} · {category} · {course.credits}학점
                            </span>
                          ) : (
                            <span className="pill bg-lavender text-purple">
                              {category}
                              {item.status && ' · ' + item.status}
                            </span>
                          )}
                        </span>
                        {isRecord ? (
                          <span className="pill shrink-0 bg-mint text-ocean">이수 완료</span>
                        ) : (
                          <ChevronRight size={16} className="shrink-0 text-sub" aria-hidden />
                        )}
                      </ItemButton>
                      {!isRecord && (
                        <button
                          aria-label={name + ' 삭제'}
                          className="grid size-11 shrink-0 place-items-center text-sub"
                          onClick={() => plan.removeItem(id)}
                        >
                          <X size={18} aria-hidden />
                        </button>
                      )}
                    </div>
                  )
                })}
                <AddButton term={term} plan={plan} />
                {canRecord && (
                  <Link
                    to={'/credits/search?term=' + term}
                    state={{ from: 'roadmap' }}
                    className="flex min-h-11 items-center justify-center rounded-xl bg-mint text-sm font-bold text-ocean"
                  >
                    이수 과목 추가·수정
                  </Link>
                )}
                {(isUpcoming || rows.some((row) => !row.isRecord)) && (
                  <Link
                    to={'/roadmap/manage?term=' + term}
                    state={{ from: 'roadmap' }}
                    className="flex min-h-11 items-center justify-center rounded-xl text-sm font-bold text-brand"
                  >
                    계획 항목 관리
                  </Link>
                )}
              </div>
            </details>
          )
        })}
      <Link
        to="/timetable"
        className="flex min-h-11 items-center justify-center text-sm font-bold text-brand"
      >
        시간표 보기 ›
      </Link>
    </>
  )
}
