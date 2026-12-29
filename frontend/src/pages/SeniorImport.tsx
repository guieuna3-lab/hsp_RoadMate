import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeftRight, Check, Minus } from 'lucide-react'
import { MissingSenior, SeniorFrame, TrackNotice } from '../components/SeniorFrame'
import {
  applyImport,
  importOptions,
  selectTiming,
  termChanges,
  timingOptions,
  type ImportOption,
} from '../data/importPlan'
import { credits, termLabel } from '../data/plan'
import { terms } from '../data/roadmate'
import { getSenior, type SeniorProfile } from '../data/seniors'
import type { Plan } from '../usePlan'
import { readView, viewKey } from '../viewHistory'

type SelectionState = { from?: string; picks?: string[]; full?: boolean }

function statusText(item: ImportOption, term: string) {
  if (item.status === 'unavailable') return item.category + ' · 가져오기 제외'
  if (item.completed) return '이미 이수함 · 이수 기록에 등록됨'
  if (item.existingTerm)
    return item.existingTerm === term
      ? '같은 학기에 있음 · ' + (item.kind === 'course' ? item.category : '이미 담김')
      : '다른 학기에 있음 · 내 계획 ' + termLabel(item.existingTerm)
  if (item.status === 'past') return '지난 학기·이번 학기 · 참고용'
  return item.kind === 'activity' ? '비교과 활동 · 학점 제외' : item.category + ' · 추가 가능'
}

function Option({
  item,
  term,
  full,
  selected,
  toggle,
}: {
  item: ImportOption
  term: string
  full: boolean
  selected: boolean
  toggle: () => void
}) {
  const disabled = item.status !== 'available'
  const location = useLocation()
  const activity = item.kind === 'activity'
  const unavailable = item.kind === 'unavailable'
  const different = item.existingTerm && item.existingTerm !== term && !item.completed
  const same = item.existingTerm === term && !item.completed
  const compact = full && (!disabled || same) && !item.seniorTerm
  const text =
    (item.seniorTerm
      ? '선배 ' + termLabel(item.seniorTerm) + ' · 내 선택 ' + termLabel(term) + ' · '
      : !full && item.sourceId === 'RM011'
        ? '선배의 ' + termLabel(term) + ' · '
        : '') + statusText(item, term)
  const color = unavailable
    ? 'text-red'
    : item.completed
      ? 'text-ocean'
      : activity
        ? 'text-purple'
        : disabled && !item.existingTerm
          ? 'text-sub'
          : 'text-brand'
  return (
    <div
      className={
        'flex items-center gap-1 ' +
        (unavailable ? 'rounded-xl bg-rose pr-2 ' : '') +
        (full ? '' : 'border-b border-line last:border-0')
      }
    >
      <label
        className={
          'flex min-w-0 flex-1 items-center gap-2 py-1.5 ' +
          (full ? 'min-h-[54px]' : 'min-h-[62px]') +
          (disabled ? '' : ' cursor-pointer')
        }
      >
        <span className="relative grid size-11 shrink-0 place-items-center">
          <input
            aria-label={item.name}
            aria-describedby={'status-' + item.id}
            type="checkbox"
            checked={selected || !!item.existingTerm}
            disabled={disabled}
            onChange={toggle}
            className="peer absolute inset-0 size-11 appearance-none rounded-xl"
          />
          <span
            aria-hidden
            className={
              'pointer-events-none grid size-6 place-items-center rounded-full ' +
              (disabled
                ? color
                : selected
                  ? 'bg-brand text-white'
                  : 'border border-slate-300 bg-white')
            }
          >
            {different ? (
              <ArrowLeftRight size={16} />
            ) : item.existingTerm || selected ? (
              <Check size={17} />
            ) : disabled ? (
              <Minus size={17} />
            ) : null}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <strong
            className={
              'block text-[15px]/[22px] ' +
              (activity ? 'text-purple' : disabled && full ? 'text-sub' : '')
            }
          >
            {item.name}
          </strong>
          <span
            id={'status-' + item.id}
            className={compact ? 'sr-only' : 'block text-[13px]/5 ' + color}
          >
            {text}
            {item.existingTerm && activity ? ' · 비교과' : ''}
          </span>
        </span>
        {compact && (
          <span
            className={
              'pill shrink-0 ' +
              (same
                ? 'bg-pale text-brand'
                : activity
                  ? 'bg-lavender text-purple'
                  : 'bg-white text-sub')
            }
          >
            {same ? '이미 담김' : item.category}
          </span>
        )}
      </label>
      {item.sourceId === 'RM011' && (
        <Link
          to="/courses/RM011"
          state={{
            from: 'compare',
            comparison: viewKey(location),
            choice: selected ? item.id : null,
          }}
          className="grid min-h-11 min-w-11 place-items-center text-sm font-semibold text-brand"
        >
          보기 ›
        </Link>
      )}
    </div>
  )
}

export function SeniorImport({ plan }: { plan: Plan }) {
  const { seniorId } = useParams()
  const senior = getSenior(seniorId)
  if (!senior) return <MissingSenior />
  return <Comparison plan={plan} senior={senior} />
}

function Comparison({ plan, senior }: { plan: Plan; senior: SeniorProfile }) {
  const navigate = useNavigate()
  const location = useLocation()
  const state: SelectionState = location.state ?? {}
  const preferred = new URLSearchParams(location.search).get('term')
  const current = terms.indexOf(plan.studentTerm)
  const next = terms[current + 1]
  const timing = readView(viewKey(location))?.timing
  const initialPicks = state.picks ?? []
  const picks = timing === undefined ? initialPicks : selectTiming(initialPicks, timing)
  const timingId = timingOptions.find((row) => picks.includes(row.id))?.id
  const all = importOptions(plan.state, senior.seniorId, timingId)
  const priority = all.find((s) => s.term === preferred && terms.indexOf(s.term) > current)
  const initialFull = !!priority || state.from === 'timetable'
  const full = state.full ?? initialFull
  const ordered = [...all.slice(current + 1), ...all.slice(0, current + 1)].sort(
    (a, b) => Number(b === priority) - Number(a === priority),
  )
  const rows = ordered.flatMap(({ term, items }) => items.map((item) => ({ term, item })))
  const preview = applyImport(plan.state, senior.seniorId, picks, undefined, timingId)
  const changes = termChanges(plan.state, preview.plan)
  const count = preview.result?.added.length ?? 0
  const unavailable = rows.filter(({ item }) => item.kind === 'unavailable')
  const checkRows = rows.filter(
    ({ item }) =>
      item.sourceId === 'RM011' || item.sourceId === 'RM001' || item.kind === 'unavailable',
  )
  const focus = rows.filter(
    ({ term, item }) =>
      !checkRows.some((row) => row.item.id === item.id) &&
      (picks.includes(item.id) ||
        (term === next &&
          (item.existingTerm || senior.representativeCourseIds.includes(item.sourceId))) ||
        (item.kind === 'activity' && item.sourceId === senior.representativeActivityId)),
  )
  function update(changes: SelectionState) {
    if (changes.full !== undefined) document.querySelector('main')?.scrollTo(0, 0)
    navigate(location.pathname + location.search, {
      replace: true,
      state: { ...state, picks, ...changes },
    })
  }
  function toggle(id: string) {
    update({ picks: picks.includes(id) ? picks.filter((v) => v !== id) : [...picks, id] })
  }
  function option({ item, term }: { item: ImportOption; term: string }) {
    return (
      <Option
        key={item.id}
        item={item}
        term={term}
        full={full}
        selected={picks.includes(item.id)}
        toggle={() => toggle(item.id)}
      />
    )
  }
  function confirm() {
    if (!count) return
    const key = plan.importItems(senior.seniorId, picks, timingId)
    navigate('/imports/' + key, { replace: true, state: { preferred: priority?.term } })
  }
  const nextCredits = credits(plan.selected.filter((p) => p.term === next && p.slotType === 'plan'))
  return (
    <SeniorFrame
      title={full ? '내 로드맵으로 가져오기' : '선배 로드맵'}
      cancel={full}
      badge={!full && senior.isFictional ? '가상 사례' : undefined}
      footer={
        <>
          <div aria-live="polite" className="text-[13px]/5">
            <div className="max-h-[14dvh] overflow-y-auto">
              {changes.length ? (
                changes.map(({ term, before, after }) => (
                  <div
                    className="flex flex-wrap items-center justify-between gap-x-1 py-0.5"
                    key={term}
                  >
                    <strong>{termLabel(term)}</strong>
                    {before.credits !== after.credits && (
                      <span className="font-bold text-brand">
                        계획 {before.credits} → {after.credits}학점
                      </span>
                    )}
                    {before.activities !== after.activities && (
                      <span className="font-bold text-purple">
                        비교과 {before.activities} → {after.activities}개
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <p className="flex justify-between text-sm">
                  <strong>{next ? termLabel(next) + ' 계획' : '다음 학기 계획'}</strong>
                  {nextCredits}학점
                </p>
              )}
            </div>
            <p className="mt-1 flex flex-wrap justify-between font-semibold">
              <span>
                교과목 {preview.result?.courseCount ?? 0}개 · 비교과{' '}
                {preview.result?.activityCount ?? 0}개 추가
              </span>
              <span className="text-brand">{count}개 선택</span>
            </p>
            <p className="text-sub">계획에 담아도 이수 학점은 바뀌지 않아요.</p>
          </div>
          <div className="mt-2 flex gap-2">
            <button
              className={
                'primary bg-pale px-2 text-brand ' + (full || count ? 'w-[32%] text-sm' : '')
              }
              onClick={() => update({ full: !full })}
            >
              {full ? '요약 보기' : count ? '전체 보기' : '전체 과목·활동 보기'}
            </button>
            {(full || count > 0) && (
              <button
                className="primary min-w-0 flex-1 px-1 text-[15px]"
                disabled={!count}
                onClick={confirm}
              >
                {full ? '선택 항목 가져오기' : '선택 항목 반영'}
              </button>
            )}
          </div>
        </>
      }
    >
      {full ? (
        <>
          <h1 className="page-title">내 계획에 무엇을 더할까요?</h1>
          <p className="mt-1 font-semibold text-brand">{senior.name}</p>
          <p className="mb-3 mt-1 text-sm/6 text-sub">
            다음 학기부터 담을 수 있어요. 이미 담은 항목은 제외돼요. 활동과 자격증은 학점에 포함되지
            않아요.
          </p>
          <TrackNotice />
          {unavailable.map(({ item }) => (
            <p key={item.id} className="mt-3 rounded-xl bg-rose p-3 text-[13px] text-red">
              {item.name} · {statusText(item, '')}
            </p>
          ))}
          <div className="mt-3">
            {ordered.map(
              ({ term, items }) =>
                items.length > 0 && (
                  <section key={term} className="mb-3 rounded-2xl bg-soft p-3.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold">{termLabel(term)}</h2>
                      {term === next ? (
                        <span className="pill bg-pale text-brand">다음 학기</span>
                      ) : terms.indexOf(term) <= current ? (
                        <span className="pill bg-white text-sub">참고</span>
                      ) : null}
                    </div>
                    {items.map((item) => option({ item, term }))}
                  </section>
                ),
            )}
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 text-sm font-semibold text-brand">{senior.name}</p>
          <h1 className="page-title mt-3">내 계획과 비교</h1>
          <p className="mt-2.5 text-sm text-sub">선택한 과목의 학점을 아래에서 미리 확인하세요.</p>
          {ordered.map(({ term }) => {
            const items = focus.filter((x) => x.term === term)
            if (!items.length) return null
            return (
              <section key={term} className="mt-3.5">
                <h2 className="mb-1 text-lg font-bold">
                  {termLabel(term)}
                  {term === next
                    ? ' · 다음 학기'
                    : items.every((x) => x.item.kind === 'activity')
                      ? ' · 비교과'
                      : ''}
                </h2>
                {items.map(option)}
              </section>
            )
          })}
          <h2 className="mt-5 text-lg font-bold">선택 전 확인할 항목</h2>
          <p className="mt-1 text-[13px] text-sub">
            이수했거나 이미 담은 과목은 중복으로 추가되지 않아요.
          </p>
          <div className="my-2">{checkRows.map(option)}</div>
          <TrackNotice />
        </>
      )}
    </SeniorFrame>
  )
}
