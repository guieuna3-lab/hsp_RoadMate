import { Check, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { SeniorFrame, TrackNotice } from '../components/SeniorFrame'
import { demoTrackNote } from '../data/onboarding'
import { courseEligibility, filterCourses, matchingUnavailable } from '../data/personalization'
import { buildSemesters, termLabel } from '../data/plan'
import { candidateConflicts, overlapReason } from '../data/schedule'
import { courses, getCourse } from '../data/roadmate'
import type { Plan } from '../usePlan'
import { CourseAction } from './CourseAction'

const emptyFilters = { query: '', track: '', category: '', offered: '' }
const filters = [
  {
    key: 'track',
    label: '전공트랙',
    all: '트랙 전체',
    values: [...new Set(courses.map((course) => course.track))],
  },
  {
    key: 'category',
    label: '이수 구분',
    all: '구분 전체',
    values: [...new Set(courses.map((course) => course.category))],
  },
  { key: 'offered', label: '개설 학기', all: '개설 전체', values: ['1학기', '2학기'] },
] as const

type Selection = typeof emptyFilters & { ids: string[] }

export function CoursePicker({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const upcoming = buildSemesters(plan.selected, plan.tracks, plan.studentTerm).filter(
    (row) => row.isUpcoming,
  )
  const target = upcoming.find((row) => row.term === params.get('term')) ?? upcoming[0]
  const term = target?.term ?? ''
  const [notice, setNotice] = useState('')
  // 검색·선택은 현재 방문 기록에만 저장한다. 학기 이동을 취소해도 이 화면이 그대로 복원된다.
  const [selection, setSelection] = useState<Selection>(
    () => location.state?.selection ?? { ...emptyFilters, ids: [] },
  )
  const results = filterCourses(selection)
  // 시간 겹침은 이 학기의 기존 수업과 지금 고른 과목을 함께 비교한다. 담기는 막지 않는다.
  const scheduled = [
    ...plan.selected,
    ...selection.ids.flatMap((id) => {
      const placement = courseEligibility(plan.state, id, term).placement
      return placement
        ? [{ id: 'pick-' + id, courseId: id, term, meetings: placement.meetings }]
        : []
    }),
  ]
  const chosen = selection.ids.map(getCourse)
  const extra = chosen.reduce((sum, course) => sum + course.credits, 0)
  const unconfirmed = chosen.filter(
    (course) => courseEligibility(plan.state, course.id, term).needsConfirmation,
  )
  const back = () =>
    location.state?.from ? navigate(-1) : navigate('/roadmap/semesters', { replace: true })

  function change(values: Partial<Selection>, nextTerm = term) {
    const next = { ...selection, ...values }
    setSelection(next)
    setNotice('')
    navigate(
      { search: '?term=' + nextTerm },
      { replace: true, state: { ...location.state, selection: next } },
    )
  }

  function changeTerm(nextTerm: string) {
    const ids = selection.ids.filter((id) => courseEligibility(plan.state, id, nextTerm).allowed)
    change({ ids }, nextTerm)
    if (ids.length !== selection.ids.length)
      setNotice('새 학기에 담을 수 없는 과목은 선택에서 제외했어요.')
  }

  function toggle(id: string) {
    change({
      ids: selection.ids.includes(id)
        ? selection.ids.filter((value) => value !== id)
        : [...selection.ids, id],
    })
  }

  return (
    <SeniorFrame
      title="과목 추가"
      cancel
      onBack={back}
      footer={
        target ? (
          <CourseAction
            key={term + selection.ids.join(',')}
            term={term}
            label={chosen.length ? chosen.length + '과목 추가하기' : '과목 추가하기'}
            disabled={!chosen.length}
            unconfirmed={unconfirmed}
            submit={(confirmed) => plan.addCourses(selection.ids, term, confirmed)}
          >
            <p role="status" className="mb-2 flex justify-between gap-1 text-sm text-sub">
              <span>{termLabel(term)} 계획</span>
              <strong className="text-brand">
                {target.planned}학점 → {target.planned + extra}학점
              </strong>
            </p>
          </CourseAction>
        ) : (
          <button className="primary" onClick={back}>
            돌아가기
          </button>
        )
      }
    >
      <h1 className="page-title">어떤 과목을 담을까요?</h1>
      {target ? (
        <label className="mt-3 flex items-center justify-between rounded-xl bg-pale px-3 py-1 text-sm font-semibold text-brand">
          담을 학기
          <select
            aria-label="담을 학기"
            className="min-h-11 text-base font-bold"
            value={term}
            onChange={(event) => changeTerm(event.target.value)}
          >
            {upcoming.map((row) => (
              <option key={row.term} value={row.term}>
                {termLabel(row.term)}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="mt-3 text-sm text-sub">현재 학기 이후에 계획할 수 있는 학기가 없어요.</p>
      )}
      {notice && (
        <p role="status" className="mt-2 text-sm text-orange">
          {notice}
        </p>
      )}
      <label className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-white px-3 text-sub">
        <Search size={19} aria-hidden />
        <input
          type="search"
          aria-label="과목명 또는 학수번호"
          placeholder="과목명 또는 학수번호"
          enterKeyHint="search"
          className="min-h-11 min-w-0 flex-1 text-base text-ink placeholder:text-muted"
          value={selection.query}
          onChange={(event) => change({ query: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur()
          }}
        />
      </label>
      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {filters.map(({ key, label, all, values }) => (
          <select
            key={key}
            aria-label={label}
            value={selection[key]}
            onChange={(event) => change({ [key]: event.target.value })}
            className={
              'min-h-11 min-w-0 truncate rounded-xl px-1.5 text-sm font-semibold ' +
              (selection[key] ? 'bg-brand text-white' : 'border border-line bg-white text-sub')
            }
          >
            <option value="">{all}</option>
            {values.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        ))}
      </div>
      <div className="flex min-h-11 items-center justify-between text-sm">
        <h2 aria-live="polite" className="font-bold">
          시연 과목 {results.length}개
        </h2>
        <button className="min-h-11 font-medium text-brand" onClick={() => change(emptyFilters)}>
          필터 초기화
        </button>
      </div>
      {chosen.length > 0 && (
        <div aria-label="선택한 과목" className="mb-2 flex gap-2 overflow-x-auto p-1">
          {chosen.map((course) => (
            <button
              key={course.id}
              aria-label={course.name + ' 선택 해제'}
              onClick={() => toggle(course.id)}
              className="flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-pale px-3 text-sm font-bold text-brand"
            >
              {course.name}
              <X size={16} aria-hidden />
            </button>
          ))}
        </div>
      )}
      {results.some((course) => course.id === demoTrackNote.courseId) && <TrackNotice />}
      {matchingUnavailable(selection.query).map((item) => (
        <aside key={item.id} className="mt-2 rounded-xl bg-rose px-3 py-2 text-[13px]/5 text-red">
          <strong>{item.name}</strong> · {termLabel(item.term)}
          <br />
          {item.status} · 계획 추가 불가
        </aside>
      ))}
      {results.length ? (
        <ul className="mt-3 divide-y divide-line rounded-[14px] bg-white px-3">
          {results.map((course) => {
            const { allowed, existing, reason, needsConfirmation, placement } = courseEligibility(
              plan.state,
              course.id,
              term,
            )
            const overlap =
              allowed && placement
                ? overlapReason(
                    candidateConflicts(scheduled, {
                      id: 'pick-' + course.id,
                      courseId: course.id,
                      term,
                      meetings: placement.meetings,
                    }),
                    course.id,
                  )
                : ''
            const selected = selection.ids.includes(course.id)
            const planned = existing?.slotType === 'plan'
            const infoId = 'course-info-' + course.id
            return (
              <li key={course.id} className="flex items-center gap-2">
                <label
                  className={
                    'flex min-w-0 flex-1 items-center gap-3 py-3.5 ' +
                    (allowed ? 'cursor-pointer' : '')
                  }
                >
                  <span className="min-w-0 flex-1">
                    <strong className="block text-base">{course.name}</strong>
                    <span id={infoId} className="mt-1 block text-[13px]/5 text-sub">
                      {course.track} · {course.category} · {course.credits}학점
                      <br />
                      {course.courseCode} · {course.offered}
                      {existing ? (
                        <span
                          className={
                            'mt-1 block font-bold ' + (planned ? 'text-brand' : 'text-ocean')
                          }
                        >
                          {termLabel(existing.term)} {planned ? '계획에 있음' : '이수 완료'}
                        </span>
                      ) : (
                        reason && (
                          <span
                            className={
                              'mt-1 block font-semibold ' +
                              (!allowed
                                ? 'text-red'
                                : needsConfirmation
                                  ? 'text-orange'
                                  : 'text-brand')
                            }
                          >
                            {reason}
                          </span>
                        )
                      )}
                      {overlap && (
                        <span className="mt-1 block font-semibold text-red">{overlap}</span>
                      )}
                    </span>
                  </span>
                  {!planned && (
                    <span className="relative grid size-11 shrink-0 place-items-center">
                      <input
                        type="checkbox"
                        aria-label={course.name}
                        aria-describedby={infoId}
                        checked={selected}
                        disabled={!allowed}
                        onChange={() => toggle(course.id)}
                        className="peer absolute inset-0 size-11 appearance-none enabled:cursor-pointer"
                      />
                      <span className="pointer-events-none grid size-6 place-items-center rounded-lg border border-muted text-white peer-checked:border-brand peer-checked:bg-brand peer-disabled:border-line peer-disabled:bg-soft">
                        {selected && <Check size={16} aria-hidden />}
                      </span>
                    </span>
                  )}
                </label>
                {planned && (
                  <Link
                    className="grid size-11 shrink-0 place-items-center rounded-xl bg-pale text-sm font-bold text-brand"
                    aria-label={course.name + ' 학기 이동'}
                    state={{ from: 'picker' }}
                    to={'/roadmap/move/' + encodeURIComponent(existing.id)}
                  >
                    이동
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p role="status" className="panel mt-3 text-center text-sm text-sub">
          검색 결과가 없어요. 과목명이나 필터를 바꿔 보세요.
        </p>
      )}
    </SeniorFrame>
  )
}
