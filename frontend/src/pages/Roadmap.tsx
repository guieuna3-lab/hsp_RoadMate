import { ArrowUpRight, ChevronRight, Clock3, GraduationCap, Layers, Star } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { BrandHeader } from '../components/Layout'
import { demoTrackNote } from '../data/onboarding'
import { termLabel } from '../data/plan'
import { getCourse } from '../data/roadmate'
import { recommendSenior, sameTracks } from '../data/seniors'
import type { Plan } from '../usePlan'
import { AddButton, ItemButton } from './ItemSheets'
import { roadmapTerms, semesterLabels } from './roadmapItems'

export function Roadmap({ plan }: { plan: Plan }) {
  const [params] = useSearchParams()
  const timeline = params.get('view') === 'timeline'
  return (
    <>
      <div className="sticky top-0 z-10 bg-canvas">
        <BrandHeader term={plan.studentTerm} />
        <div
          className="-mx-5 grid h-[50px] grid-cols-2 border-b border-line"
          role="group"
          aria-label="로드맵 보기 전환"
        >
          {['학기별 계획', '4년 타임라인'].map((label, index) => (
            <Link
              key={label}
              to={index === 0 ? '/roadmap' : '/roadmap?view=timeline'}
              aria-current={timeline === (index === 1) ? 'page' : undefined}
              className="grid place-items-center border-b-2 border-transparent font-medium text-sub aria-[current=page]:border-brand aria-[current=page]:font-bold aria-[current=page]:text-brand"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
      {timeline ? <Timeline plan={plan} /> : <NextSemester plan={plan} />}
    </>
  )
}

function NextSemester({ plan }: { plan: Plan }) {
  const next = roadmapTerms(plan).find(({ isUpcoming }) => isUpcoming)
  const planned = next?.rows.filter((row) => !row.isRecord) ?? []
  const { senior, matches } = recommendSenior(plan.draft.keywords)
  return (
    <>
      <section className="pt-3.5">
        {next ? (
          <>
            <div className="flex min-h-11 flex-wrap items-center gap-x-2.5">
              <h1 className="font-display text-[clamp(18px,5.6vw,22px)] font-bold">
                {termLabel(next.term)}
              </h1>
              <p className="text-[13px] font-medium text-sub">
                계획 <strong className="text-[15px] text-brand">{next.planned}학점</strong>
              </p>
              <Link
                className="ml-auto flex min-h-11 items-center text-[13px] font-bold text-brand"
                to={'/roadmap/manage?term=' + next.term}
                state={{ from: 'roadmap' }}
              >
                추가·편집
              </Link>
            </div>
            {!planned.length && (
              <p className="py-4 text-sm text-sub">다음 학기에 담은 과목이나 활동이 없어요.</p>
            )}
            {planned.map((item) => {
              const { id, name, course, category } = item
              const Icon = course ? Layers : GraduationCap
              return (
                <ItemButton
                  key={id}
                  plan={plan}
                  item={item}
                  className="flex min-h-[72px] w-full items-center gap-3 py-2"
                >
                  <Icon
                    className={
                      course
                        ? 'size-10 shrink-0 rounded-2xl bg-pale p-2.5 text-brand'
                        : 'size-10 shrink-0 rounded-2xl bg-lavender p-2.5 text-purple'
                    }
                    strokeWidth={1.8}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <strong
                      className={
                        'flex items-center gap-1 text-[17px]/6 ' + (!course ? 'text-purple' : '')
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
                    <span className="mt-0.5 block text-[13px]/5 font-medium text-sub">
                      {course
                        ? course.track.replace('트랙', '') + ' · ' + category
                        : category + (item.status ? ' · ' + item.status : '') + ' · 학점 제외'}
                    </span>
                  </span>
                  <strong className={'text-sm ' + (!course ? 'text-purple' : '')}>
                    {course ? course.credits + '학점' : '활동'}
                  </strong>
                  <ChevronRight size={16} aria-hidden />
                </ItemButton>
              )
            })}
            <div className="my-2">
              <AddButton plan={plan} term={next.term} />
            </div>
          </>
        ) : (
          <>
            <h1 className="page-title mb-4">학기별 계획</h1>
            <AddButton plan={plan} term={plan.studentTerm} />
          </>
        )}
        <Link
          to="/roadmap/semesters"
          state={{ openTerms: [plan.term] }}
          className="flex min-h-[47px] items-center justify-between border-t border-line text-sm font-medium text-sub"
        >
          전체 학기 계획 보기 <ChevronRight size={17} aria-hidden />
        </Link>
      </section>

      <section className="pt-2 pb-3">
        <div className="mb-[5px] flex min-h-11 items-center justify-between">
          <h2 className="text-[21px]/[30px] font-bold">선배의 발자취</h2>
          <Link
            className="flex min-h-11 items-center text-[13px] font-bold text-brand"
            to={'/seniors/' + senior.seniorId}
            state={{ from: 'roadmap' }}
          >
            선배 로드맵 <ChevronRight size={14} aria-hidden />
          </Link>
        </div>
        {sameTracks(senior, plan.tracks) && (
          <Link
            to={'/seniors/' + senior.seniorId + '/import'}
            state={{ from: 'roadmap' }}
            className="flex min-h-[104px] items-stretch rounded-2xl bg-brand text-white"
          >
            <div className="flex flex-1 flex-col justify-center gap-1.5 px-[18px] py-4">
              <strong className="text-[19px]/7">내 계획과 비교하기</strong>
              <span className="text-[13px]/5">
                {senior.name}
                {senior.isFictional && ' · 가상 사례'}
              </span>
              {matches.length > 0 && (
                <span className="text-[13px]/5 font-semibold text-white/85">
                  관심 분야 겹침 · {matches.join('·')}
                </span>
              )}
            </div>
            <span className="relative grid w-[24%] place-items-center border-l border-dashed border-white/40 before:absolute before:top-0 before:left-0 before:size-4 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-canvas after:absolute after:bottom-0 after:left-0 after:size-4 after:-translate-x-1/2 after:translate-y-1/2 after:rounded-full after:bg-canvas">
              <ArrowUpRight
                className="size-12 rounded-full bg-paper p-2.5 text-ink"
                strokeWidth={2.5}
                aria-hidden
              />
            </span>
          </Link>
        )}
        <Link
          to="/courses/RM011"
          state={{ from: 'roadmap' }}
          className="mt-[5px] flex min-h-12 items-center gap-2 text-sm font-medium"
        >
          <Clock3 size={17} className="text-sub" aria-hidden />
          {getCourse('RM011').name}는 언제 들었을까?
          <ChevronRight size={17} className="ml-auto text-sub" aria-hidden />
        </Link>
      </section>

      <section className="-mx-5 border-t border-line px-5 pt-[18px]">
        <h2 className="text-[21px]/[30px] font-bold">미리 확인할 조건</h2>
        <aside className="mt-[9px] rounded-[14px] bg-cream p-3">
          <h3 className="text-[15px]/[22px] font-bold text-orange">
            {demoTrackNote.track}트랙 선택 조건
          </h3>
          <p className="mt-1 text-[13px]/5 font-medium">
            {getCourse(demoTrackNote.courseId).name} {demoTrackNote.minimumGrade} 이상이 필요해요.
            <br />
            계획에 과목을 담을 때는 성적을 확인하지 않아요.
          </p>
        </aside>
      </section>
    </>
  )
}

function Timeline({ plan }: { plan: Plan }) {
  const semesters = roadmapTerms(plan)
  const years = [...new Set(semesters.map(({ term }) => term.split('-')[0]))]
  const goal = plan.state.goal
  return (
    <>
      <h1 className="sr-only">4년 타임라인</h1>
      <div className="my-[17px] flex min-h-5 flex-wrap items-center justify-between gap-1 pt-[3px] text-[clamp(11px,3.3vw,13px)]/5 font-semibold">
        <span className="text-ocean">● 이수 기록</span>
        <span className="text-orange">◎ 이번 학기</span>
        <span className="text-brand">○ 수강 계획</span>
        <span className="text-purple">◆ 비교과</span>
      </div>
      <div className="space-y-[15px]">
        {years.map((year) => (
          <section key={year} className="border-b border-line">
            <h2 className="font-display text-xl/[30px] font-bold">{year}학년</h2>
            {semesters
              .filter(({ term }) => term.startsWith(year + '-'))
              .map((semester) => {
                const { term, rows, tag, isUpcoming, earned, planned } = semester
                const current = plan.studentTerm === term
                const courses = rows.filter((row) => row.course)
                const extras = rows.filter((row) => !row.course)
                return (
                  <Link
                    key={term}
                    state={{ from: 'timeline' }}
                    to={'/roadmap/semesters?term=' + term}
                    className="relative flex min-h-[46px] flex-col justify-center gap-1 py-2 pl-8 text-[clamp(12px,3.6vw,14px)]/5 font-medium first-of-type:after:absolute first-of-type:after:top-6 first-of-type:after:-bottom-3 first-of-type:after:left-[11px] first-of-type:after:border-l first-of-type:after:border-dashed first-of-type:after:border-line"
                  >
                    <span
                      className={
                        'absolute top-[17px] left-1.5 size-[11px] rounded-full border-2 ' +
                        (current
                          ? 'border-canvas bg-current-term ring-2 ring-current-term'
                          : earned
                            ? 'border-ocean bg-ocean'
                            : planned || isUpcoming
                              ? 'border-brand'
                              : 'border-muted')
                      }
                    />
                    <span className="flex items-center justify-between gap-1">
                      <strong className="flex-1">{termLabel(term)}</strong>
                      <span className="flex flex-col items-end">
                        {semesterLabels(semester).map(({ text, recorded }) => (
                          <span key={text} className={recorded ? 'text-ocean' : 'text-brand'}>
                            {text}
                          </span>
                        ))}
                      </span>
                      <span
                        className={
                          'flex min-w-[28%] items-center justify-end gap-1 text-[12px] font-bold ' +
                          (current ? 'text-orange' : isUpcoming ? 'text-brand' : 'text-sub')
                        }
                      >
                        {tag || '수강 계획'}{' '}
                        <ChevronRight size={13} className="text-sub" aria-hidden />
                      </span>
                    </span>
                    {!!courses.length && (
                      <span className="text-[13px] text-sub">
                        {courses[0].name}
                        {courses.length > 1 && ' 외 ' + (courses.length - 1) + '과목'}
                      </span>
                    )}
                    {extras.map((activity) => (
                      <span key={activity.id} className="flex gap-1 text-[13px] text-purple">
                        <span aria-hidden>◆</span>
                        <span className="sr-only">비교과</span>
                        {activity.name}
                      </span>
                    ))}
                  </Link>
                )
              })}
          </section>
        ))}
      </div>
      <Link
        className="primary mt-[17px] justify-between"
        state={{ from: 'timeline' }}
        to="/roadmap/goal"
      >
        <span className="py-1">
          졸업 후 5년 계획
          {goal && <span className="ml-2 text-xs font-medium">저장한 목표</span>}
          {goal && (
            <span className="block text-xs/5 font-medium" role="status">
              졸업 후 {goal.years}년 · {goal.name}
            </span>
          )}
        </span>
        <ChevronRight className="shrink-0" size={18} aria-hidden />
      </Link>
      <p className="mt-4 text-center text-xs text-sub">
        선택 사항이에요. 재학 중 학점에는 영향을 주지 않아요.
      </p>
    </>
  )
}
