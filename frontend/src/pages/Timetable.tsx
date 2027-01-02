import { useRef, useState } from 'react'
import { Check, ChevronDown, ChevronLeft, Clock, Info, UsersRound, X } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Header } from '../components/Layout'
import { ConflictNotice } from '../components/ConflictNotice'
import { MissingSenior } from '../components/SeniorFrame'
import { conflictSlots, findConflicts } from '../data/schedule'
import { importOptions } from '../data/importPlan'
import type { PlannedCourse } from '../data/personalization'
import { buildSemesters, credits, termLabel } from '../data/plan'
import { getCourse, placements, terms } from '../data/roadmate'
import type { Placement } from '../data/roadmate'
import { getSenior, profiles, sameTracks } from '../data/seniors'
import type { Plan } from '../usePlan'
import { pendingLabel, semesterLabels } from './roadmapItems'

const days = ['월', '화', '수', '목', '금']
const colors = [
  'bg-pale text-deep',
  'bg-mint text-ocean',
  'bg-lavender text-purple',
  'bg-cream text-orange',
  'bg-rose text-red',
]
type TimetableCourse = Placement | PlannedCourse

function minutesFromNine(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return (hour - 9) * 60 + minute
}

function Week({
  items,
  semester,
  onOpen,
}: {
  items: TimetableCourse[]
  semester: ReturnType<typeof buildSemesters>[number]
  onOpen: (item: TimetableCourse) => void
}) {
  const pending = items.filter(pendingLabel)
  const scheduled = items.filter((item) => !pendingLabel(item))
  const conflicts = findConflicts(scheduled)
  const overlapping = conflictSlots(conflicts)
  const { term, canRecord, isUpcoming } = semester
  return (
    <>
      <ConflictNotice
        conflicts={conflicts}
        onOpen={(id) => {
          const item = scheduled.find((row) => row.id === id)
          if (item) onOpen(item)
        }}
      />
      <section
        aria-label="주간 시간표"
        className="-mx-1 mt-3.5 rounded-[19px] bg-white pt-2.5 pr-2.5 pb-4.5 pl-[38px] [&_button]:min-w-11"
      >
        <div className="grid h-[30px] grid-cols-5 text-center text-sm font-bold text-sub">
          {days.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="relative grid h-[432px] grid-cols-5 grid-rows-[repeat(540,1fr)] border-r border-line">
          {Array.from({ length: 10 }, (_, i) => (
            <div
              key={i}
              className="absolute w-full border-t border-slate-200"
              style={{ top: (i * 100) / 9 + '%' }}
            >
              <span className="absolute -top-2.5 -left-8 w-6 text-center text-[11px]/5 text-sub">
                {String(i + 9).padStart(2, '0')}
              </span>
            </div>
          ))}
          {days.map((day, i) => (
            <div
              key={day}
              className="absolute inset-y-0 border-l border-slate-200"
              style={{ left: i * 20 + '%' }}
            />
          ))}
          {scheduled.flatMap((item) =>
            item.meetings.map(({ isoWeekday, start, end }) => (
              <button
                key={item.id + isoWeekday + start}
                className={
                  'z-1 m-px flex min-h-11 flex-col items-center justify-evenly rounded-lg text-[clamp(10px,3vw,11px)]/3.5 ' +
                  colors[item.colorIndex] +
                  (overlapping.has(item.id + isoWeekday + start)
                    ? ' opacity-90 ring-2 ring-red ring-inset'
                    : '')
                }
                style={{
                  gridColumn: isoWeekday,
                  gridRow: `${minutesFromNine(start) + 1} / ${minutesFromNine(end) + 1}`,
                }}
                aria-label={
                  `${getCourse(item.courseId).name} ${days[isoWeekday - 1]}요일 ${start}–${end}` +
                  (overlapping.has(item.id + isoWeekday + start) ? ' · 시간 겹침' : '')
                }
                onClick={() => onOpen(item)}
              >
                <strong className="break-all whitespace-pre-line">{item.gridLabel}</strong>
                <span>{start}</span>
              </button>
            )),
          )}
          {!items.length && (
            <div className="absolute inset-x-1 top-1/2 -translate-y-1/2 rounded-2xl border border-line bg-white p-4 text-center">
              <p className="font-bold">
                {canRecord ? '등록한 이수 과목이 없어요' : '이 학기에 등록한 수업이 없어요'}
              </p>
              <Link
                className="mt-3 flex min-h-11 items-center justify-center rounded-xl bg-pale text-sm font-bold text-deep"
                to={
                  canRecord
                    ? '/credits/search?term=' + term
                    : isUpcoming
                      ? '/seniors?term=' + term
                      : '/credits'
                }
              >
                {canRecord
                  ? '이수 기록 등록'
                  : isUpcoming
                    ? '선배 탐색으로 이동'
                    : '이수 관리로 이동'}
              </Link>
            </div>
          )}
        </div>
        {pending.length > 0 && (
          <div className="mt-4 -ml-6 space-y-1">
            {pending.map((item) => (
              <button
                key={item.id}
                className="flex min-h-11 w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-soft px-3 py-2 text-left text-sm font-medium"
                onClick={() => onOpen(item)}
              >
                <span className="pill bg-cream text-orange">{pendingLabel(item)}</span>
                <span>{getCourse(item.courseId).name}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

export function Timetable({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const [detail, setDetail] = useState<TimetableCourse>()
  const dialog = useRef<HTMLDialogElement>(null)
  const senior = getSenior(params.get('senior'))
  if (params.has('senior') && !senior) return <MissingSenior />

  const suggested = profiles.find((item) => sameTracks(item, plan.tracks))
  const term = senior?.previewTerm ?? plan.term
  const targetTerm = params.get('term')
  const termQuery = targetTerm && terms.includes(targetTerm) ? '?term=' + targetTerm : ''
  const semester = buildSemesters(plan.selected, plan.tracks, plan.studentTerm)[terms.indexOf(term)]
  const items = senior
    ? placements.filter((row) => row.term === term && row.seniorIds.includes(senior.seniorId))
    : semester.items
  const course = detail && getCourse(detail.courseId)
  const pending = detail && pendingLabel(detail)
  const option =
    senior &&
    detail &&
    importOptions(plan.state, senior.seniorId)
      .find((semester) => semester.term === term)
      ?.items.find((item) => item.id === detail.id)
  const close = () => dialog.current?.close()

  return (
    <>
      {senior ? (
        <>
          <div className="mt-2 flex min-h-12 items-center justify-between">
            <div className="flex items-center">
              <button
                className="-ml-4 grid size-11 place-items-center"
                aria-label="뒤로"
                onClick={() =>
                  state?.from === 'detail'
                    ? navigate(-1)
                    : navigate('/timetable', { replace: true })
                }
              >
                <ChevronLeft size={20} aria-hidden />
              </button>
              <h1 className="-ml-1 text-base font-bold">선배 시간표</h1>
            </div>
            <span className="text-xs text-sub">
              {termLabel(term)} ·{' '}
              <strong className="text-sm text-brand">{credits(items)}학점</strong>
            </span>
          </div>
          <div className="mt-2.5 flex gap-1.5">
            {profiles.map((item) => (
              <button
                className="choice"
                key={item.seniorId}
                aria-pressed={senior.seniorId === item.seniorId}
                onClick={() => {
                  setDetail(undefined)
                  const next = new URLSearchParams(params)
                  next.set('senior', item.seniorId)
                  setParams(next, { replace: true, state })
                }}
              >
                {item.shortName}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <Header title="시간표">
            {suggested && (
              <Link
                to={'/timetable?senior=' + suggested.seniorId}
                className="flex min-h-11 items-center gap-1.5 rounded-[13px] bg-white px-3 text-sm font-medium text-deep"
              >
                <UsersRound size={18} />
                선배 시간표
              </Link>
            )}
          </Header>
          <div className="-mt-3 flex items-center justify-between">
            <button
              className="flex min-h-11 items-center gap-2 text-lg font-bold"
              aria-label="학기 선택"
              aria-haspopup="dialog"
              onClick={() => {
                setDetail(undefined)
                dialog.current?.showModal()
              }}
            >
              {termLabel(term)}
              <ChevronDown size={18} aria-hidden />
            </button>
            <span className="flex flex-col items-end gap-1">
              {semesterLabels(semester).map(({ text, recorded }) => (
                <span
                  key={text}
                  className={
                    'pill px-4 text-sm ' + (recorded ? 'bg-mint text-ocean' : 'bg-pale text-deep')
                  }
                >
                  {text}
                </span>
              ))}
            </span>
          </div>
        </>
      )}
      <Week
        items={items}
        semester={semester}
        onOpen={(item) => {
          setDetail(item)
          dialog.current?.showModal()
        }}
      />
      {senior ? (
        <>
          <div className="my-2 flex flex-wrap items-center justify-between gap-x-2 text-[13px]">
            <p className="flex items-center gap-1.5 text-sub">
              <Info size={16} aria-hidden className="shrink-0" />
              {senior.isFictional && '가상 사례 · '}예시 수업 시간
            </p>
            <Link
              to="/timetable"
              className="flex min-h-11 shrink-0 items-center font-bold text-deep"
            >
              내 시간표 보기
            </Link>
          </div>
          <Link
            to={'/seniors/' + senior.seniorId + '/import' + termQuery}
            state={{ from: 'timetable' }}
            className="primary"
          >
            이 선배의 과목·활동 골라 담기
          </Link>
        </>
      ) : (
        <>
          <p className="my-5 flex items-center justify-center gap-1.5 text-[13px] text-sub">
            <Info size={16} aria-hidden className="shrink-0" />
            수업 시간은 예시예요. 과목을 누르면 상세 정보가 열려요.
          </p>
          <Link to={'/roadmap/semesters?term=' + term} className="primary bg-pale text-deep">
            이 학기 로드맵 보기
          </Link>
        </>
      )}
      <dialog
        ref={dialog}
        className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[95dvh] w-full max-w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-canvas px-5 pt-2.5 pb-[calc(26px+env(safe-area-inset-bottom))] text-ink backdrop:bg-ink/35 min-[540px]:bottom-[max(16px,50dvh-422px)] min-[540px]:w-[390px] min-[540px]:rounded-b-3xl compact:pb-[calc(12px+env(safe-area-inset-bottom))]"
        aria-labelledby="sheet-title"
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          const box = event.currentTarget.getBoundingClientRect()
          if (
            event.clientY < box.top ||
            event.clientY > box.bottom ||
            event.clientX < box.left ||
            event.clientX > box.right
          )
            close()
        }}
      >
        <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-slate-300" />
        <div className="mt-2 flex min-h-11 items-center justify-between">
          {detail ? (
            <span
              className={
                'pill px-6 text-sm ' +
                (detail.slotType === 'record' ? 'bg-mint text-ocean' : 'bg-pale text-deep')
              }
            >
              {termLabel(detail.term)}
              {!senior && (detail.slotType === 'record' ? ' · 이수 완료' : ' · 수강 계획')}
            </span>
          ) : (
            <h2 id="sheet-title" className="text-[21px] font-bold">
              학기 선택
            </h2>
          )}
          <button
            className="-mr-2 grid size-11 place-items-center text-sub"
            aria-label="닫기"
            onClick={close}
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        {detail && course ? (
          <>
            <h2 className="mt-3 min-h-14 text-[21px] font-bold" id="sheet-title">
              {course.name}
            </h2>
            <p className="mt-2 text-sm text-sub">
              {course.track} · {course.category} · {course.credits}학점
            </p>
            <div className="mt-5 mb-4 flex gap-3 rounded-2xl bg-soft p-[18px] text-[15px] font-bold">
              <Clock className="mt-1 shrink-0 text-sub" size={18} aria-hidden />
              <div className="space-y-3">
                {pending ? (
                  <p>{pending}</p>
                ) : (
                  detail.meetings.map(({ isoWeekday, start, end }) => (
                    <p key={isoWeekday + start}>
                      {days[isoWeekday - 1]}요일 <span className="ml-2">{start}</span> – {end}
                    </p>
                  ))
                )}
              </div>
            </div>
            <p className="mb-7 text-xs text-sub">
              {pending
                ? '개설 여부와 수업 시간은 수강편람에서 확인하세요.'
                : '시연용 시간이에요. 실제 분반과 시간은 수강편람에서 확인하세요.'}
            </p>
            {senior && (
              <button
                disabled={option?.status !== 'available'}
                className="primary mb-2"
                onClick={() => {
                  if (option?.status !== 'available') return
                  const receiptId = plan.importItems(senior.seniorId, [detail.id])
                  close()
                  navigate('/imports/' + receiptId)
                }}
              >
                {option?.status === 'available'
                  ? '내 로드맵에 담기'
                  : option?.completed
                    ? '이미 이수한 과목이에요'
                    : option?.existingTerm
                      ? termLabel(option.existingTerm) + '에 담긴 과목이에요'
                      : '참고용 과목이에요'}
              </button>
            )}
            <button className={senior ? 'min-h-11 w-full font-bold' : 'primary'} onClick={close}>
              확인
            </button>
          </>
        ) : (
          <>
            <p className="mt-1 text-[13px] text-sub">
              선택한 학기의 이수 기록과 수강 계획을 구분해 보여줘요.
            </p>
            <div className="my-5 grid grid-cols-2 gap-x-2.5 gap-y-3 compact:gap-y-2">
              {terms.map((value) => (
                <button
                  key={value}
                  aria-pressed={value === term}
                  className="flex min-h-[61px] items-center justify-center gap-1 rounded-[14px] bg-soft text-[15px] font-bold text-sub aria-pressed:bg-pale aria-pressed:text-brand aria-pressed:ring-1 aria-pressed:ring-brand aria-pressed:ring-inset compact:min-h-[52px]"
                  onClick={() => {
                    plan.setTerm(value)
                    close()
                  }}
                >
                  {term === value && <Check size={18} aria-hidden />}
                  {termLabel(value)}
                </button>
              ))}
            </div>
            <button className="min-h-11 w-full text-[15px] font-bold text-sub" onClick={close}>
              취소
            </button>
          </>
        )}
      </dialog>
    </>
  )
}
