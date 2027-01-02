import { useState, type ReactNode } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { fiveYearPlanLimit, goalNames, termLabel, type Goal } from '../data/plan'
import type { Plan } from '../usePlan'
import { AddButton, ItemButton } from './ItemSheets'
import { availableItems, roadmapTerms, type RoadmapItem } from './roadmapItems'

function EditorFrame({
  title,
  back,
  children,
  footer,
}: {
  title: string
  back: () => void
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <div className="flex h-full flex-col bg-canvas">
      <header className="flex min-h-[63px] shrink-0 items-center gap-1 border-b border-line pl-2">
        <button aria-label="뒤로" className="grid size-11 place-items-center" onClick={back}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        <strong>{title}</strong>
      </header>
      <main className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 [scrollbar-width:none]">
        {children}
      </main>
      <footer className="shrink-0 border-t border-line px-5 py-[11px]">{footer}</footer>
    </div>
  )
}

function ItemInfo({ item }: { item: RoadmapItem }) {
  return (
    <>
      <strong className="block text-[15px]/[22px] font-bold">{item.name}</strong>
      <span
        className={
          'mt-[3px] block text-xs/[18px] font-bold ' + (item.course ? 'text-sub' : 'text-purple')
        }
      >
        {termLabel(item.term)} ·{' '}
        {item.course
          ? '교과목 · ' + item.course.credits + '학점'
          : '비교과 · ' + (item.status ? item.status + ' · ' : '') + '학점 제외'}
      </span>
    </>
  )
}

export function PlanManager({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [params] = useSearchParams()
  const [notice, setNotice] = useState('담은 항목은 학기별 계획에 표시돼요.')
  const preferred = params.get('term')
  const semesters = roadmapTerms(plan)
    .map((semester) => ({ ...semester, rows: semester.rows.filter((row) => !row.isRecord) }))
    .sort((a, b) => Number(b.term === preferred) - Number(a.term === preferred))
  const { featured, rest } = availableItems(plan)
  const preferredTerm =
    semesters.find((semester) => semester.term === preferred)?.term ??
    semesters.find((semester) => semester.isUpcoming)?.term ??
    plan.studentTerm

  function close() {
    if (state?.from) navigate(-1)
    else navigate('/roadmap', { replace: true })
  }

  function option(item: RoadmapItem) {
    return (
      <div key={item.id}>
        <ItemInfo item={item} />
        <button
          className="mt-[3px] min-h-11 w-full rounded-[10px] bg-white text-sm font-medium text-brand"
          aria-label={item.name + ' ' + termLabel(item.term) + ' 계획에 담기'}
          onClick={() => {
            plan.addItem(item.id)
            setNotice(termLabel(item.term) + ' 계획에 ' + item.name + ' 항목을 담았어요.')
          }}
        >
          ＋ 계획에 담기
        </button>
      </div>
    )
  }

  return (
    <EditorFrame
      title="계획 항목 관리"
      back={close}
      footer={
        <button
          className="primary bg-pale text-brand enabled:hover:text-white active:text-white"
          onClick={close}
        >
          내 로드맵으로
        </button>
      }
    >
      <h1 className="page-title">과목·활동 관리</h1>
      <p className="text-sm/[21px] font-medium text-sub">
        과목과 활동을 추가하고 준비할 순서를 정해 보세요.
      </p>
      <AddButton term={preferredTerm} plan={plan} />
      <section className="space-y-3 rounded-2xl bg-soft px-3 py-4">
        <h2 className="text-lg/[26px] font-bold">추가할 수 있는 항목</h2>
        {featured.map(option)}
        {rest.length > 0 && (
          <details open={Boolean(state?.showOptions)}>
            <summary
              className="flex min-h-11 items-center justify-between text-sm font-bold text-brand"
              onClick={(event) => {
                event.preventDefault()
                navigate(
                  { search: params.toString() },
                  { replace: true, state: { ...state, showOptions: !state?.showOptions } },
                )
              }}
            >
              다른 과목·활동 보기 <ChevronRight size={17} aria-hidden />
            </summary>
            {semesters.map(({ term }) => {
              const options = rest.filter((item) => item.term === term)
              if (!options.length) return null
              return (
                <div key={term} className="space-y-3 border-t border-line py-3">
                  <h3 className="font-bold text-brand">{termLabel(term)}</h3>
                  {options.map(option)}
                </div>
              )
            })}
          </details>
        )}
        {!featured.length && !rest.length && (
          <p className="text-sm text-sub">추가할 수 있는 항목이 없어요.</p>
        )}
      </section>
      <section>
        <h2 className="text-[21px]/[30px] font-bold">내가 담은 항목</h2>
        <p role="status" className="mt-2 text-sm/[21px] font-medium text-brand">
          {notice}
        </p>
        {semesters.every((s) => !s.rows.length) && (
          <p className="mt-4 text-sm text-sub">아직 계획에 담은 항목이 없어요.</p>
        )}
        {semesters.flatMap(({ rows }) =>
          rows.map((item) => {
            const priority = plan.state.priorityIds?.includes(item.id) ?? false
            return (
              <article key={item.id} className="mt-3 rounded-2xl bg-white p-3">
                <ItemButton
                  plan={plan}
                  item={item}
                  className="flex w-full items-center justify-between gap-2"
                >
                  <span className="min-w-0">
                    <ItemInfo item={item} />
                  </span>
                  <ChevronRight size={16} aria-hidden className="shrink-0 text-sub" />
                </ItemButton>
                <p className={'my-2 text-sm font-medium ' + (priority ? 'text-brand' : 'text-sub')}>
                  {priority
                    ? '우선으로 준비할 항목'
                    : item.course
                      ? '개설 일정 확인'
                      : '활동 일정 확인'}
                </p>
                <div className="grid grid-cols-2 gap-2 text-sm font-bold">
                  <button
                    className="min-h-11 rounded-[10px] bg-pale text-brand aria-pressed:bg-brand aria-pressed:text-white"
                    aria-label={item.name + ' 우선순위 변경'}
                    aria-pressed={priority}
                    onClick={() => {
                      plan.togglePriority(item.id)
                      setNotice('준비 우선순위를 수정했어요.')
                    }}
                  >
                    우선순위 변경
                  </button>
                  <button
                    className="min-h-11 rounded-[10px] bg-rose text-red"
                    aria-label={item.name + ' 삭제'}
                    onClick={() => {
                      plan.removeItem(item.id)
                      setNotice('계획에서 ' + item.name + ' 항목을 삭제했어요.')
                    }}
                  >
                    삭제
                  </button>
                </div>
              </article>
            )
          }),
        )}
      </section>
    </EditorFrame>
  )
}

export function GoalEditor({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [name, setName] = useState(plan.state.goal?.name ?? '')
  const [years, setYears] = useState<Goal['years']>(plan.state.goal?.years ?? 1)
  const [note, setNote] = useState(plan.state.fiveYearPlan ?? '')
  // 목표를 고르지 않아도 5년 계획 글만으로 저장할 수 있다.
  const canSave = Boolean(name || note.trim())

  function close() {
    if (state?.from === 'timeline') navigate(-1)
    else navigate('/roadmap?view=timeline', { replace: true })
  }

  function save() {
    if (!canSave) return
    plan.saveGoal(name ? { name, years } : undefined, note)
    close()
  }

  return (
    <EditorFrame
      title="졸업 후 5년 계획"
      back={close}
      footer={
        <button className="primary" onClick={save} disabled={!canSave}>
          목표 저장
        </button>
      }
    >
      <h1 className="page-title">졸업 후 나의 목표</h1>
      <p className="text-sm/[21px] font-medium text-sub">
        목표 하나와 달성하고 싶은 시기를 골라 보세요.
      </p>
      <section className="space-y-1.5 rounded-[14px] bg-pale p-4" aria-live="polite">
        <h2 className="text-xs/5 font-bold text-brand">선택한 목표</h2>
        <strong className="block text-lg/[26px]">{name || '아직 목표를 정하지 않았어요'}</strong>
        <p className="text-sm/[21px] font-medium text-brand">졸업 후 {years}년</p>
      </section>
      <h2 className="text-lg/[26px] font-bold">목표 선택</h2>
      {goalNames.map((label) => (
        <button
          key={label}
          aria-pressed={label === name}
          onClick={() => setName(label)}
          className="flex min-h-11 w-full items-center justify-between rounded-[10px] bg-soft px-3 text-left text-sm font-medium text-brand aria-pressed:bg-pale aria-pressed:ring-1 aria-pressed:ring-brand"
        >
          {label} {label === name && <Check size={17} aria-hidden />}
        </button>
      ))}
      <h2 className="text-lg/[26px] font-bold">언제까지 이루고 싶나요?</h2>
      <div className="flex gap-2">
        {([1, 3, 5] as const).map((year) => (
          <button
            key={year}
            onClick={() => setYears(year)}
            aria-pressed={years === year}
            className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-[10px] bg-soft text-sm font-medium text-brand"
          >
            {year}년 {years === year && <Check size={17} aria-hidden />}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <label htmlFor="five-year-plan" className="block text-lg/[26px] font-bold">
          나의 5년 계획 (선택)
        </label>
        <textarea
          id="five-year-plan"
          value={note}
          maxLength={fiveYearPlanLimit}
          aria-describedby="five-year-plan-count"
          placeholder="자격증, 대학원 진학, 취업 후 이직 준비처럼 졸업 후 5년 안에 이루고 싶은 일을 적어 보세요."
          onChange={(event) => setNote(event.target.value.slice(0, fiveYearPlanLimit))}
          className="block h-30 w-full resize-none rounded-[14px] border border-line bg-white p-3.5 text-base/6 font-medium placeholder:text-[13px]/5 placeholder:text-sub"
        />
        <p id="five-year-plan-count" className="text-right text-xs/[18px] font-bold text-sub">
          {note.length} / {fiveYearPlanLimit}자
        </p>
      </div>
      <p className="text-[13px]/5 font-medium text-sub">
        확정하지 않아도 괜찮아요. 나중에 언제든 바꿀 수 있어요.
      </p>
      <button
        className="flex min-h-11 w-full items-center justify-between text-sm font-medium text-brand"
        onClick={close}
      >
        저장하지 않고 돌아가기 <ChevronRight size={16} aria-hidden />
      </button>
    </EditorFrame>
  )
}
