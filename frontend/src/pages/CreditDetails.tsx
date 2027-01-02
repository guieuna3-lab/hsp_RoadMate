import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, FileDown, Search } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import blueprint from '../assets/blueprint.svg'
import { TrackNotice } from '../components/SeniorFrame'
import {
  earnedCredits,
  requiredCourses,
  trackSummary,
  trackTarget,
  type RequiredState,
} from '../data/credits'
import { filterCourses, recordEligibility } from '../data/personalization'
import { roadmapDocument } from '../data/document'
import { termLabel } from '../data/plan'
import { courses, getCourse, terms } from '../data/roadmate'
import type { Plan } from '../usePlan'
import { CreditBar } from './Student'

// 이수 기록은 지난 학기와 이번 학기에만 둘 수 있다.
function recordTerms(studentTerm: string) {
  return terms.slice(0, terms.indexOf(studentTerm) + 1)
}

type Props = { plan: Plan }

function useBack(fallback: string) {
  const navigate = useNavigate()
  const location = useLocation()
  return () => {
    if (location.key === 'default' || location.state?.direct) navigate(fallback, { replace: true })
    else navigate(-1)
  }
}

function CreditFrame({
  title,
  badge,
  children,
  footer,
  back,
}: {
  title: string
  badge?: string
  children: ReactNode
  footer: ReactNode
  back: () => void
}) {
  return (
    <div className="flex h-full flex-col bg-canvas">
      <header className="flex min-h-[62px] shrink-0 items-center gap-1 border-b border-line pr-5 pl-2 compact:min-h-[52px]">
        <button
          type="button"
          className="grid size-11 place-items-center"
          aria-label="뒤로"
          onClick={back}
        >
          <ChevronLeft size={22} />
        </button>
        <strong className="flex-1">{title}</strong>
        {badge && <span className="text-xs font-medium text-sub">{badge}</span>}
      </header>
      <main className="min-h-0 flex-1 overflow-auto px-5 py-5 [scrollbar-width:none]">
        {children}
      </main>
      <footer className="shrink-0 border-t border-line px-5 pt-3 pb-[18px] compact:pb-3">
        {footer}
      </footer>
    </div>
  )
}

function CreditFilter({
  label,
  items,
  value,
  onChange,
}: {
  label: string
  items: { id: string; name: string }[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label={label}>
      {[{ id: '', name: '전체' }, ...items].map((item) => (
        <button
          type="button"
          key={item.id}
          aria-pressed={item.id === value}
          onClick={() => onChange(item.id)}
          className="min-h-11 min-w-11 grow rounded-xl bg-soft px-1 text-[13px] font-medium text-sub aria-pressed:bg-pale aria-pressed:text-brand"
        >
          {item.name}
        </button>
      ))}
    </div>
  )
}

export function CreditSearch({ plan }: Props) {
  const back = useBack('/credits')
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const term = params.get('term') ?? ''
  const available = recordTerms(plan.studentTerm)
  const selectedTerm = available.includes(term) ? term : ''
  const selected = plan.selected.filter((item) => item.slotType === 'record')
  const filtered = selected.filter((row) => !selectedTerm || row.term === selectedTerm)
  const results = filterCourses({
    query,
    track: '',
    category: '',
    offered: selectedTerm ? selectedTerm.split('-')[1] + '학기' : '',
  })

  function filter(key: string, id: string) {
    const next = new URLSearchParams(params)
    if (id) next.set(key, id)
    else next.delete(key)
    setParams(next, {
      replace: true,
      state: { direct: location.key === 'default' || location.state?.direct },
    })
  }
  return (
    <CreditFrame
      title="이수 과목"
      back={back}
      footer={
        <>
          <strong className="text-sm text-ocean">
            등록한 교과목 {earnedCredits(selected)}학점
          </strong>
          <p className="mt-1 text-[13px] text-sub">같은 과목은 한 번만 계산해요.</p>
        </>
      }
    >
      <h1 className="page-title">이수 과목 찾기</h1>
      <p className="mt-3 mb-3 text-sm text-sub">
        학기를 고르고 들은 과목을 찾아 이수 기록을 관리하세요.
      </p>
      <h2 className="text-[15px] font-bold">학년·학기</h2>
      <CreditFilter
        label="학기 필터"
        items={available.map((id) => ({ id, name: termLabel(id) }))}
        value={selectedTerm}
        onChange={(id) => filter('term', id)}
      />
      <section className="my-3 rounded-[20px] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between">
          <h2 className="text-lg font-bold">등록한 이수 과목</h2>
          <span className="text-sm text-brand">{selected.length}과목 등록</span>
        </div>
        {!filtered.length && <p className="mt-3 text-sm text-sub">이 조건에 맞는 기록이 없어요.</p>}
        {filtered.map((row) => (
          <Link
            key={row.id}
            to={'/credits/record/' + row.courseId}
            className="mt-2 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-mint px-3 py-2 text-sm"
          >
            <span>
              <strong>{getCourse(row.courseId).name}</strong>
              <span className="block text-xs text-ocean">{termLabel(row.term)}</span>
            </span>
            <span className="shrink-0 font-medium text-deep">수정</span>
          </Link>
        ))}
      </section>
      <section className="rounded-[20px] bg-white p-4">
        <h2 className="text-lg font-bold">교과목 추가</h2>
        <p className="my-3 text-[13px] text-sub">
          지난 학기와 이번 학기에 들은 과목을 등록할 수 있어요.
          {selectedTerm && ' ' + termLabel(selectedTerm) + '에 개설되는 과목만 보여요.'}
        </p>
        <label className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 text-sub">
          <Search size={19} aria-hidden />
          <input
            type="search"
            aria-label="과목명 또는 학수번호"
            placeholder="과목명 또는 학수번호"
            enterKeyHint="search"
            className="min-h-11 min-w-0 flex-1 text-base text-ink placeholder:text-muted"
            value={query}
            onChange={(event) => filter('q', event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing)
                event.currentTarget.blur()
            }}
          />
        </label>
        <p aria-live="polite" className="mt-3 text-sm font-bold">
          시연 과목 {results.length}개
        </p>
        {!results.length && (
          <p className="mt-2 text-sm text-sub">
            검색 결과가 없어요. 과목명이나 학기를 바꿔 보세요.
          </p>
        )}
        {results.map((course) => {
          const existing = plan.selected.find((row) => row.courseId === course.id)
          const recorded = existing?.slotType === 'record'
          const detail =
            course.track.replace('트랙', '') +
            ' · ' +
            course.category +
            ' · ' +
            course.credits +
            '학점'
          if (existing && !recorded)
            return (
              <div
                key={course.id}
                className="mt-2 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-soft px-3 py-2 text-sm text-sub"
              >
                <span>
                  <strong className="block text-[15px] text-ink">{course.name}</strong>
                  {detail}
                </span>
                <span className="shrink-0 text-right text-xs">
                  {termLabel(existing.term)}
                  <br />
                  계획에 있음
                </span>
              </div>
            )
          return (
            <Link
              key={course.id}
              to={
                '/credits/record/' +
                course.id +
                (selectedTerm && !recorded ? '?term=' + selectedTerm : '')
              }
              className="mt-2 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-soft px-3 py-2 text-sm text-sub"
            >
              <span>
                <strong className="block text-[15px] text-ink">{course.name}</strong>
                {detail}
              </span>
              <span className="shrink-0 font-medium text-deep">
                {recorded ? '등록됨 · 수정' : '＋ 추가'}
              </span>
            </Link>
          )
        })}
      </section>
    </CreditFrame>
  )
}

export function CreditRecord({ plan }: Props) {
  const { courseId } = useParams()
  const [params] = useSearchParams()
  const back = useBack('/credits/search')
  const [selection, setSelection] = useState<string>()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const course = courses.find((row) => row.id === courseId)
  if (!course) return <Navigate replace to="/credits/search" />
  const current = plan.selected.find((row) => row.courseId === course.id)
  const options = recordTerms(plan.studentTerm).map((term) => ({
    term,
    ...recordEligibility(plan.state, course.id, term),
  }))
  const allowed = options.filter((row) => row.allowed).map((row) => row.term)
  const requested = params.get('term')
  const choice =
    selection ??
    (current?.slotType === 'record' ? current.term : undefined) ??
    allowed.find((term) => term === requested) ??
    allowed[0]

  // 수강 계획에 있는 과목은 계획에서 먼저 삭제해야 이수로 기록할 수 있다.
  if (current && current.slotType !== 'record')
    return (
      <CreditFrame
        title="이수 과목 기록"
        back={back}
        footer={
          <button className="primary" onClick={back}>
            돌아가기
          </button>
        }
      >
        <h1 className="page-title">계획에 있는 과목이에요</h1>
        <p className="mt-3 text-sm/[21px] text-sub">
          {course.name}은 {termLabel(current.term)} 수강 계획에 있어요. 이수 기록으로 바꾸려면
          학기별 계획에서 먼저 삭제해 주세요.
        </p>
        <Link
          to={'/roadmap/semesters?term=' + current.term}
          className="mt-4 flex min-h-11 items-center justify-center rounded-xl bg-pale text-sm font-bold text-brand"
        >
          학기별 계획으로 이동
        </Link>
      </CreditFrame>
    )

  function save() {
    if (!course || !choice) return
    const result = plan.recordCourse(course.id, choice)
    if (result.ok) back()
    else setError(result.error ?? '이수 기록을 저장하지 못했어요.')
  }
  function remove() {
    if (!course) return
    const result = plan.recordCourse(course.id, null)
    if (result.ok) back()
    else setError(result.error ?? '이수 기록을 삭제하지 못했어요.')
  }
  return (
    <CreditFrame
      title="이수 과목 기록"
      back={back}
      footer={
        <>
          {error && (
            <p role="alert" className="mb-2 text-sm text-red">
              {error}
            </p>
          )}
          {deleting ? (
            <div className="flex gap-2">
              <button
                className="primary flex-1 bg-soft text-sub"
                onClick={() => setDeleting(false)}
              >
                취소
              </button>
              <button className="primary flex-1 bg-red" onClick={remove}>
                삭제
              </button>
            </div>
          ) : (
            <button className="primary" disabled={!choice} onClick={save}>
              이수 기록 저장
            </button>
          )}
        </>
      }
    >
      <h1 className="page-title">이수 과목 기록</h1>
      <p className="my-4 text-sm text-sub">이미 들은 과목을 학기별로 관리해요.</p>
      <section className="rounded-[20px] bg-white p-4">
        <p className="text-[13px] text-sub">교과목</p>
        <h2 className="my-3 text-[21px] font-bold">{course.name}</h2>
        <p className="text-[13px] text-sub">
          {course.track.replace('트랙', '')} · {course.category} · {course.credits}학점
        </p>
      </section>
      <section className="my-3 rounded-[20px] bg-white p-4">
        <h2 className="text-lg font-bold">이수 학기</h2>
        {!allowed.length && (
          <p className="mt-2 text-sm text-sub">
            지난 학기와 이번 학기 중 이 과목의 개설 학기({course.offered})가 없어요.
          </p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          {options.map((row) => (
            <button
              className="min-h-11 rounded-xl bg-soft px-2 py-1.5 text-sm font-medium text-sub aria-pressed:bg-pale aria-pressed:text-brand disabled:text-muted"
              key={row.term}
              aria-pressed={row.term === choice}
              onClick={() => setSelection(row.term)}
              disabled={deleting || !row.allowed}
            >
              {termLabel(row.term)}
              {!row.allowed && <span className="block text-xs">개설 학기 아님</span>}
            </button>
          ))}
        </div>
      </section>
      <aside className="rounded-[20px] bg-pale p-4">
        <h2 className="text-[15px] font-bold text-deep">학점은 한 번만 반영돼요</h2>
        <p className="mt-1 text-[13px]/5 text-sub">
          저장하면 해당 트랙의 {course.category}에 {course.credits}학점이 반영돼요. 학기를 바꿔도
          같은 과목은 한 번만 계산해요.
        </p>
      </aside>
      {current &&
        (deleting ? (
          <p role="alert" className="mt-4 text-center font-bold text-red">
            {course.name} 이수 기록을 삭제할까요?
          </p>
        ) : (
          <button
            className="mt-3 min-h-11 w-full text-sm font-medium text-red"
            onClick={() => setDeleting(true)}
          >
            이수 기록 삭제
          </button>
        ))}
    </CreditFrame>
  )
}

function progress(value: number, target: number, applied: number) {
  return value + ' / ' + target + '학점 · ' + Math.round((applied * 100) / target) + '%'
}

const requiredTone: Record<RequiredState, string> = {
  earned: 'text-ocean',
  planned: 'text-brand',
  remaining: 'text-sub',
  unavailable: 'text-sub',
}

// 전공필수 학점을 채워도 빠진 필수과목이 있는지 트랙별로 보여 준다.
function RequiredList({
  track,
  target,
  selected,
}: {
  track: string
  target: number
  selected: Plan['selected']
}) {
  const { courses, earned, planned, remaining } = requiredCourses(track, selected)
  if (!courses.length) return null
  return (
    <div className="mt-3 space-y-2 border-t border-line pt-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h3 className="text-sm/[21px] font-medium">트랙 필수과목 {courses.length}개</h3>
        <p className="text-xs/[18px] font-bold">
          이수 {earned} · 계획 {planned} · 남음 {remaining}
        </p>
      </div>
      <p className="text-xs/[18px] font-bold text-sub">
        전공필수 {target}학점을 채워도 남은 필수과목이 있는지 확인하세요.
      </p>
      <ul aria-label={track + ' 필수과목'} className="space-y-2">
        {courses.map((course) => (
          <li
            key={course.id}
            className="flex items-center justify-between gap-2 text-sm/[21px] font-medium"
          >
            <span className="min-w-0">{course.name}</span>
            <span className={'shrink-0 text-xs/[18px] font-bold ' + requiredTone[course.state]}>
              {course.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function CreditDetails({ plan }: Props) {
  const back = useBack('/credits')
  return (
    <CreditFrame
      title="트랙별 이수 현황"
      back={back}
      footer={
        <Link className="primary bg-pale text-deep" to="/credits" replace>
          이수 관리로 이동
        </Link>
      }
    >
      <h1 className="page-title">트랙별 이수 현황</h1>
      <p className="mt-2 text-sm text-sub">시연 기준 · 트랙별 {trackTarget}학점</p>
      <div className="my-2 rounded-[20px] bg-mint px-4 py-3">
        <strong className="text-[15px] text-ocean">
          등록한 교과목 {earnedCredits(plan.selected)}학점
        </strong>
        <p className="mt-1 text-[13px] text-sub">같은 과목은 한 번만 계산해요.</p>
      </div>
      {trackSummary(plan.tracks, plan.selected).map(
        ({ track, earned, appliedEarned, target, rows }, i) => (
          <section className="mb-2 rounded-[20px] bg-white px-4 py-3" key={track}>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <h2 className="text-lg font-bold">
                {i + 1}트랙 · {track}
              </h2>
              <span className="text-sm text-ocean">{progress(earned, target, appliedEarned)}</span>
            </div>
            {rows.map((row) => (
              <div key={row.category} className="mt-2">
                <p className="flex justify-between text-[13px] font-medium">
                  {row.category}
                  <span className="text-sub">
                    {progress(row.earned, row.target, row.appliedEarned)}
                  </span>
                </p>
                <CreditBar earned={row.appliedEarned} target={row.target} />
              </div>
            ))}
            <RequiredList
              track={track}
              target={rows.find((row) => row.category === '전공필수')?.target ?? 0}
              selected={plan.selected}
            />
            {i === plan.tracks.length - 1 && (
              <p className="mt-3 text-[13px]/5 text-sub">
                선배에게서 가져온 과목은 수강 예정으로 표시돼요. 이수 학점에는 포함되지 않아요.
              </p>
            )}
          </section>
        ),
      )}
      <TrackNotice />
    </CreditFrame>
  )
}

type RoadmapDoc = ReturnType<typeof roadmapDocument>

// 화면 미리보기와 인쇄본이 같은 내용을 쓴다. 인쇄본은 테두리 없이 A4 흐름으로 그린다.
function RoadmapDocument({ doc, print = false }: { doc: RoadmapDoc; print?: boolean }) {
  return (
    <article
      className={
        'bg-white text-[13px] text-sub ' +
        (print ? 'text-[11pt]' : 'rounded-[14px] border-[12px] border-soft px-4 py-4')
      }
    >
      <header className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-brand">청사진 / HSU</p>
          <h2 className="my-1 text-[21px] font-bold text-ink">나의 진로 청사진</h2>
          <p className="text-xs">{doc.basis} · 시연용 요약</p>
        </div>
        <img width="48" height="36" src={blueprint} alt="" />
      </header>
      <section className="my-3 space-y-2 border-y border-line py-3">
        <h3 className="text-[15px] font-bold text-ink">선택한 트랙</h3>
        {doc.tracks.map(({ track, earned, planned, target }, index) => (
          <p key={track}>
            {index + 1}트랙 · {track}
            <span className="block text-xs">
              이수 {earned}학점 · 계획 {planned}학점 / 기준 {target}학점
            </span>
          </p>
        ))}
        {doc.goal && (
          <p className="text-xs">
            졸업 후 {doc.goal.years}년 목표 · {doc.goal.name}
          </p>
        )}
      </section>
      <section className="space-y-2.5">
        <h3 className="text-[15px] font-bold text-ink">학기별 수강 계획</h3>
        {!doc.semesters.length && <p>저장된 수강 계획이 없어요.</p>}
        {doc.semesters.map(({ term, planned, courses, activities }) => (
          <div key={term} className="break-inside-avoid">
            <p className="flex justify-between">
              {termLabel(term)}
              <strong className="text-brand">{planned}학점</strong>
            </p>
            {(courses.length > 0 || activities.length > 0) && (
              <p className="mt-0.5 text-xs/[18px]">
                {courses.join(', ')}
                {activities.length > 0 && (
                  <span className="text-purple">
                    {courses.length > 0 && ' · '}비교과 {activities.join(', ')}
                  </span>
                )}
              </p>
            )}
          </div>
        ))}
      </section>
      <section className="mt-3 space-y-2 border-t border-line pt-3">
        <h3 className="text-[15px] font-bold text-ink break-after-avoid">졸업 후 5년 계획</h3>
        {/* 줄바꿈을 그대로 보여 주고 띄어 쓰지 않은 긴 글도 줄을 바꿔 잘리지 않게 한다. */}
        <p className="text-sm font-medium whitespace-pre-wrap wrap-anywhere">
          {doc.fiveYearPlan || '아직 작성하지 않았어요'}
        </p>
      </section>
      <section className="mt-3 space-y-2 border-t border-line pt-3">
        <h3 className="text-[15px] font-bold text-ink">실제 이수 학점</h3>
        <strong className="block text-ocean">등록한 교과목 {doc.earned}학점</strong>
        <p className="text-xs">공식 성적표 또는 졸업요건 판정 자료가 아니에요.</p>
      </section>
    </article>
  )
}

export function PdfPreview({ plan }: Props) {
  const back = useBack('/credits')
  const doc = roadmapDocument(plan.state, plan.selected, plan.activities)

  // 브라우저 인쇄 창에서 'PDF로 저장'을 고르면 문서 제목이 기본 파일 이름이 된다.
  function save() {
    const previous = document.title
    const restore = () => {
      document.title = previous
      window.removeEventListener('afterprint', restore)
    }
    document.title = doc.fileName
    window.addEventListener('afterprint', restore)
    window.print()
  }

  return (
    <CreditFrame
      title="대표 로드맵 PDF"
      badge="문서 미리보기"
      back={back}
      footer={
        <div className="space-y-2">
          <button type="button" className="primary gap-2" onClick={save}>
            <FileDown size={18} aria-hidden /> PDF로 저장
          </button>
          <Link
            className="flex min-h-11 items-center justify-center text-sm font-bold text-deep"
            to="/credits"
            replace
          >
            이수 관리로 돌아가기
          </Link>
        </div>
      }
    >
      <h1 className="page-title">나의 로드맵 요약</h1>
      <p className="mt-2 mb-3 text-sm text-sub">학기별 계획과 지금까지 이수한 학점을 확인하세요.</p>
      <RoadmapDocument doc={doc} />
      <p className="mt-3 text-[13px] text-sub">
        PDF로 저장을 누르면 인쇄 창이 열려요. 대상에서 ‘PDF로 저장’을 고르면 이 문서만 저장돼요.
      </p>
      {/* 인쇄할 때는 앱(#root)을 숨기고 body 바로 아래의 이 사본만 출력해 빈 페이지가 생기지 않게 한다. */}
      {createPortal(
        <div className="print-only" aria-hidden>
          <RoadmapDocument doc={doc} print />
        </div>,
        document.body,
      )}
    </CreditFrame>
  )
}
