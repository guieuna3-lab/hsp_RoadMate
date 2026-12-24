import { useRef, useState } from 'react'
import { ChevronLeft, Info, UsersRound } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Header } from '../components/Layout'
import { credits, termLabel } from '../data/plan'
import { getCourse, placements, seniors, terms } from '../data/roadmate'
import type { Placement } from '../data/roadmate'
import type { Plan } from '../usePlan'

const days = ['월', '화', '수', '목', '금']
const colors = [
  'bg-pale text-deep',
  'bg-mint text-ocean',
  'bg-lavender text-purple',
  'bg-cream text-orange',
  'bg-rose text-red',
]
const names = ['공공기관', '도서관 개발', '데이터 분석']

function minutesFromNine(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return (hour - 9) * 60 + minute
}

function Week({ items, onOpen }: { items: Placement[]; onOpen: (item: Placement) => void }) {
  return (
    <section
      aria-label="주간 시간표"
      className="-mx-1 mt-3.5 rounded-[19px] bg-white pt-2.5 pr-2.5 pb-4.5 pl-[38px]"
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
            className="absolute w-full border-t border-line"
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
            className="absolute inset-y-0 border-l border-line"
            style={{ left: i * 20 + '%' }}
          />
        ))}
        {items.flatMap((item) =>
          item.meetings.map(({ isoWeekday, start, end }) => (
            <button
              key={item.id + isoWeekday + start}
              className={
                'z-1 m-px flex flex-col items-center justify-evenly rounded-lg text-[clamp(10px,3vw,11px)]/3.5 ' +
                colors[item.colorIndex]
              }
              style={{
                gridColumn: isoWeekday,
                gridRow: `${minutesFromNine(start) + 1} / ${minutesFromNine(end) + 1}`,
              }}
              aria-label={`${getCourse(item.courseId).name} ${days[isoWeekday - 1]}요일 ${start}–${end}`}
              onClick={() => onOpen(item)}
            >
              <strong className="break-all whitespace-pre-line">{item.gridLabel}</strong>
              <span>{start}</span>
            </button>
          )),
        )}
        {!items.length && (
          <div className="absolute inset-x-1 top-1/2 -translate-y-1/2 rounded-2xl border border-line bg-white p-5 text-center shadow-md">
            <p className="font-bold">이 학기에 등록한 수업이 없어요</p>
            <p className="mt-1 text-[13px] text-muted">다른 학기를 선택해 보세요.</p>
          </div>
        )}
      </div>
    </section>
  )
}

export function Timetable({ plan }: { plan: Plan }) {
  const [params, setParams] = useSearchParams()
  const senior = seniors.find((item) => item.id === params.get('senior'))
  const term = senior?.previewTerm ?? plan.term
  const items = senior
    ? placements.filter((row) => row.term === term && row.seniorIds.includes(senior.id))
    : plan.selected.filter((row) => row.term === term)
  const [detail, setDetail] = useState<Placement>()
  const dialog = useRef<HTMLDialogElement>(null)
  const course = detail && getCourse(detail.courseId)
  const added = plan.selected.some((item) => item.courseId === detail?.courseId)

  return (
    <>
      {senior ? (
        <>
          <div className="flex min-h-11 items-center justify-between">
            <Link
              className="-ml-3 flex min-h-11 items-center text-[21px] font-bold"
              to="/timetable"
            >
              <ChevronLeft className="mx-2" size={20} />
              선배 시간표
            </Link>
            <span className="text-xs text-sub">
              {termLabel(term)} ·{' '}
              <strong className="text-sm text-brand">{credits(items)}학점</strong>
            </span>
          </div>
          <div className="mt-2.5 flex gap-1.5">
            {seniors.map((item, i) => (
              <button
                className="choice"
                key={item.id}
                aria-pressed={senior.id === item.id}
                onClick={() => {
                  setDetail(undefined)
                  setParams({ senior: item.id }, { replace: true })
                }}
              >
                {names[i]}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <Header title="시간표">
            <Link
              to="/timetable?senior=S01"
              className="flex min-h-11 items-center gap-1.5 rounded-[13px] bg-white px-3 text-sm font-medium text-deep"
            >
              <UsersRound size={18} />
              선배 시간표
            </Link>
          </Header>
          <div className="flex items-center justify-between">
            <select
              className="min-h-11 text-lg font-bold"
              aria-label="학기 선택"
              value={term}
              onChange={(event) => plan.setTerm(event.target.value)}
            >
              {terms.map((value) => (
                <option key={value} value={value}>
                  {termLabel(value)}
                </option>
              ))}
            </select>
            <span className="pill bg-pale px-4 text-sm text-deep">
              {term.startsWith('1-') ? '이수' : '계획'} {credits(items)}학점
            </span>
          </div>
        </>
      )}
      <Week
        items={items}
        onOpen={(item) => {
          setDetail(item)
          dialog.current?.showModal()
        }}
      />
      <p className="my-5 flex items-center justify-center gap-1.5 text-[13px] text-sub">
        <Info size={16} className="shrink-0" />
        {senior
          ? '가상 선배 사례예요. 요일과 시간은 예시입니다.'
          : '수업 시간은 예시예요. 과목을 누르면 상세 정보가 열려요.'}
      </p>
      {senior ? (
        <Link to="/timetable" className="primary">
          내 시간표 보기
        </Link>
      ) : (
        <Link to="/roadmap" className="primary bg-pale text-deep active:text-white">
          내 로드맵에서 보기
        </Link>
      )}
      <dialog
        ref={dialog}
        className="m-auto w-[min(350px,92vw)] rounded-3xl p-5 text-ink backdrop:bg-ink/35"
        aria-labelledby="course"
      >
        {detail && course && (
          <>
            <span className="pill bg-pale text-deep">{termLabel(detail.term)}</span>
            <h2 className="mt-5 text-xl font-bold" id="course">
              {course.name}
            </h2>
            <p className="mt-2 text-sm text-sub">
              {course.track} · {course.category} · {course.credits}학점
            </p>
            <div className="my-5 space-y-2 rounded-xl bg-soft p-4 text-sm font-bold">
              {detail.meetings.map(({ isoWeekday, start, end }) => (
                <p key={isoWeekday + start}>
                  {days[isoWeekday - 1]}요일 <span className="ml-3">{start}</span> – {end}
                </p>
              ))}
            </div>
            <p className="mb-4 text-[13px] text-sub">
              시연용 시간이에요. 실제 시간은 수강편람에서 확인하세요.
            </p>
            {senior && (
              <button
                disabled={added}
                className="primary mb-2"
                onClick={() => plan.assign(course.id, detail)}
              >
                {added ? '내 로드맵에 담긴 과목이에요' : '내 로드맵에 담기'}
              </button>
            )}
            <button
              className={senior ? 'min-h-11 w-full font-bold' : 'primary'}
              onClick={() => dialog.current?.close()}
            >
              확인
            </button>
          </>
        )}
      </dialog>
    </>
  )
}
