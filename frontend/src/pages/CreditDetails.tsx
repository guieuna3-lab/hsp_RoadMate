import { useState, type ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import blueprint from '../assets/blueprint.svg'
import { TrackNotice } from '../components/SeniorFrame'
import { earnedCredits, trackSummary, trackTarget } from '../data/credits'
import { buildSemesters, termLabel } from '../data/plan'
import { getCourse, placements, terms } from '../data/roadmate'
import type { Plan } from '../usePlan'
import { CreditBar } from './Student'

const records = placements.filter((item) => item.slotType === 'record')
const recordCourses = [...new Set(records.map((row) => row.courseId))]
const recordTerms = [...new Set(records.map((row) => row.term))]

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
  const course = params.get('course') ?? ''
  const term = params.get('term') ?? ''
  const available = recordTerms.filter(
    (item) => terms.indexOf(item) <= terms.indexOf(plan.studentTerm),
  )
  const selectedCourse = recordCourses.includes(course) ? course : ''
  const selectedTerm = available.includes(term) ? term : ''
  const selected = plan.selected.filter((item) => item.slotType === 'record')
  const filtered = selected.filter(
    (row) =>
      (!selectedCourse || row.courseId === selectedCourse) &&
      (!selectedTerm || row.term === selectedTerm),
  )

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
      <p className="mt-3 mb-3 text-sm text-sub">과목과 학기를 선택해 이수 기록을 확인하세요.</p>
      <section className="rounded-[20px] bg-white px-4 py-3">
        <h2 className="text-[15px] font-bold">과목별로 보기</h2>
        <p className="mt-2 text-[13px] text-sub">아래 과목을 누르면 이수 기록을 볼 수 있어요.</p>
        <CreditFilter
          label="과목 필터"
          items={recordCourses.map(getCourse)}
          value={selectedCourse}
          onChange={(id) => filter('course', id)}
        />
      </section>
      <h2 className="mt-3 text-[15px] font-bold">학년·학기</h2>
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
          시연에서는 1학년 전공기초 두 과목을 등록할 수 있어요.
        </p>
        {recordCourses.map((id) => {
          const registered = selected.some((row) => row.courseId === id)
          const query = selectedTerm && !registered ? '?term=' + selectedTerm : ''
          return (
            <Link
              key={id}
              to={'/credits/record/' + id + query}
              className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-xl bg-soft px-3 text-[15px] font-bold"
            >
              {getCourse(id).name}
              <span className="shrink-0 text-sm font-medium text-deep">
                {registered ? '등록됨 · 수정' : '＋ 추가'}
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
  const options = records.filter(
    (row) =>
      row.courseId === courseId && terms.indexOf(row.term) <= terms.indexOf(plan.studentTerm),
  )
  const current = plan.selected.find((row) => row.courseId === courseId)
  const [selection, setSelection] = useState<string>()
  const [deleting, setDeleting] = useState(false)
  if (!courseId || !options.length || (current && current.slotType !== 'record'))
    return <Navigate replace to="/credits/search" />
  const choice = selection
    ? options.find((row) => row.id === selection)
    : (current ?? options.find((row) => row.term === params.get('term')) ?? options[0])
  const course = getCourse(courseId)
  function save() {
    if (!choice || choice.courseId !== course.id || choice.slotType !== 'record') return
    plan.assign(course.id, choice)
    back()
  }
  function remove() {
    if (!current || current.slotType !== 'record') return
    plan.assign(course.id, null)
    back()
  }
  return (
    <CreditFrame
      title="이수 과목 기록"
      back={back}
      footer={
        deleting ? (
          <div className="flex gap-2">
            <button className="primary flex-1 bg-soft text-sub" onClick={() => setDeleting(false)}>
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
        )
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
        <div className="mt-3 flex gap-2">
          {options.map((row) => (
            <button
              className="min-h-11 flex-1 rounded-xl bg-soft text-sm font-medium text-sub aria-pressed:bg-pale aria-pressed:text-brand"
              key={row.id}
              aria-pressed={row.id === choice?.id}
              onClick={() => setSelection(row.id)}
              disabled={deleting}
            >
              {termLabel(row.term)}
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

export function PdfPreview({ plan }: Props) {
  const back = useBack('/credits')
  const semesters = buildSemesters(plan.selected, plan.tracks, plan.studentTerm).filter(
    (row) => row.isUpcoming || row.planned > 0,
  )
  return (
    <CreditFrame
      title="대표 로드맵 PDF"
      badge="문서 미리보기"
      back={back}
      footer={
        <Link className="primary bg-pale text-deep" to="/credits" replace>
          이수 관리로 돌아가기
        </Link>
      }
    >
      <h1 className="page-title">나의 로드맵 요약</h1>
      <p className="mt-2 mb-3 text-sm text-sub">학기별 계획과 지금까지 이수한 학점을 확인하세요.</p>
      <article className="rounded-[14px] border-[12px] border-soft bg-white px-4 py-4 text-[13px] text-sub">
        <header className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-brand">ROAD MATE / HSU</p>
            <h2 className="my-1 text-[21px] font-bold text-ink">나의 진로 청사진</h2>
            <p className="text-xs">{termLabel(plan.studentTerm)} · 시연용 요약</p>
          </div>
          <img width="48" height="36" src={blueprint} alt="" />
        </header>
        <section className="my-3 space-y-2 border-y border-line py-3">
          <h3 className="text-[15px] font-bold text-ink">선택한 트랙</h3>
          {plan.tracks.map((track, index) => (
            <p key={track}>
              {index + 1}트랙 · {track}
            </p>
          ))}
        </section>
        <section className="space-y-2.5">
          <h3 className="text-[15px] font-bold text-ink">학기별 수강 계획</h3>
          {!semesters.length && <p>저장된 수강 계획이 없어요.</p>}
          {semesters.map(({ term, planned }) => (
            <p key={term} className="flex justify-between">
              {termLabel(term)}
              <strong className="text-brand">{planned}학점</strong>
            </p>
          ))}
        </section>
        <section className="mt-3 space-y-2 border-t border-line pt-3">
          <h3 className="text-[15px] font-bold text-ink">실제 이수 학점</h3>
          <strong className="block text-ocean">
            등록한 교과목 {earnedCredits(plan.selected)}학점
          </strong>
          <p className="text-xs">공식 성적표 또는 졸업요건 판정 자료가 아니에요.</p>
        </section>
      </article>
      <p className="mt-3 text-[13px] text-sub">시연에서는 미리보기만 제공해요.</p>
    </CreditFrame>
  )
}
