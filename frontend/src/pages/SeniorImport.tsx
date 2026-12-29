import { useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { MissingSenior, SeniorFrame, TrackNotice } from '../components/SeniorFrame'
import { importOptions, type ImportOption } from '../data/importPlan'
import { termLabel } from '../data/plan'
import { terms } from '../data/roadmate'
import { getSenior, type SeniorProfile } from '../data/seniors'
import type { Plan } from '../usePlan'

function ImportRow({
  item,
  checked,
  toggle,
}: {
  item: ImportOption
  checked: boolean
  toggle: () => void
}) {
  const disabled = item.status !== 'available'
  const added = item.status === 'added'
  const warning = item.status === 'unavailable'
  const activity = item.kind === 'activity'
  const badge = added ? '이미 담김' : item.status === 'past' ? '참고' : item.category

  return (
    <label
      className={`flex min-h-14 items-center gap-x-2 py-1 ${disabled ? 'text-muted' : 'cursor-pointer'}`}
    >
      <span className="relative grid size-11 shrink-0 place-items-center">
        <input
          className="peer absolute inset-0 size-11 cursor-pointer appearance-none rounded-xl disabled:cursor-default"
          type="checkbox"
          aria-label={item.name}
          aria-describedby={'status-' + item.id}
          checked={added || checked}
          disabled={disabled}
          onChange={toggle}
        />
        <span className="pointer-events-none grid size-6 place-items-center rounded-full border-[1.5px] border-slate-300 bg-white text-white peer-checked:border-brand peer-checked:bg-brand peer-disabled:border-line peer-disabled:bg-soft peer-disabled:text-muted">
          {(checked || added) && <Check size={15} strokeWidth={2.5} aria-hidden />}
        </span>
      </span>
      <strong className={`flex-1 text-[15px]/[22px] ${activity && !disabled ? 'text-purple' : ''}`}>
        {item.name}
      </strong>
      <span
        id={'status-' + item.id}
        className={`pill max-w-[36%] text-center ${warning ? 'bg-cream text-orange' : activity && !disabled ? 'bg-lavender text-purple' : 'bg-soft text-sub'}`}
      >
        {badge}
      </span>
    </label>
  )
}

export function SeniorImport({ plan }: { plan: Plan }) {
  const { seniorId } = useParams()
  const senior = getSenior(seniorId)
  if (!senior) return <MissingSenior />
  return <ImportList key={senior.seniorId} senior={senior} plan={plan} />
}

function ImportList({ senior, plan }: { senior: SeniorProfile; plan: Plan }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  const [params] = useSearchParams()
  const [selection, setSelection] = useState<string[]>([])
  const submitted = useRef(false)
  const semesters = importOptions(plan.state, senior.seniorId)
  const current = terms.indexOf(plan.studentTerm)
  const preferred = semesters.find(
    (s) => s.term === params.get('term') && terms.indexOf(s.term) > current,
  )?.term
  const ordered = [
    ...semesters.filter((s) => s.term === preferred),
    ...semesters.slice(current + 1).filter((s) => s.term !== preferred),
    ...semesters.slice(0, current + 1),
  ]
  const items = semesters.flatMap((s) => s.items)
  const unavailable = items.filter((item) => item.kind === 'unavailable')
  const selected = items.filter(
    (item) => item.status === 'available' && selection.includes(item.id),
  )
  const credits = selected.reduce((sum, item) => sum + item.credits, 0)

  function confirm() {
    if (submitted.current || !selected.length) return
    submitted.current = true
    plan.importItems(
      senior.seniorId,
      selected.map((item) => item.id),
      key,
    )
    navigate('/roadmap', { replace: true, state: { importKey: key, preferred } })
  }

  return (
    <SeniorFrame
      title="내 로드맵으로 가져오기"
      cancel
      footer={
        <>
          <div
            aria-live="polite"
            className="mb-2 flex justify-between gap-2 text-sm font-medium text-sub"
          >
            <span>계획 {credits}학점 추가</span>
            <strong className="text-deep">{selected.length}개 선택</strong>
          </div>
          <button className="primary" disabled={!selected.length} onClick={confirm}>
            선택 항목 가져오기
          </button>
        </>
      }
    >
      <h1 className="page-title compact:text-2xl">내 계획에 무엇을 더할까요?</h1>
      <h2 className="mt-1 text-[15px] font-bold text-deep">{senior.name}</h2>
      <p className="mt-1 text-[13px]/5 text-sub">
        다음 학기부터 담을 수 있어요. 이미 담은 항목은 제외돼요. 활동과 자격증은 학점에 포함되지
        않아요.
      </p>
      <div className="my-3.5 space-y-2">
        {unavailable.map((item) => (
          <p
            key={item.id}
            className="rounded-2xl bg-cream px-3.5 py-3 text-[13px]/5 font-medium text-orange"
          >
            {item.name}은 {item.category} 과목이에요.
          </p>
        ))}
        <TrackNotice />
      </div>
      <div className="space-y-3">
        {ordered.map(({ term, items }) => {
          const past = terms.indexOf(term) <= current
          const tag = past
            ? '참고'
            : term === terms[current + 1]
              ? '다음 학기'
              : term === preferred
                ? '선택한 학기'
                : ''
          return (
            <section key={term} className="rounded-2xl bg-canvas p-3.5">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-lg/[26px] font-bold">{termLabel(term)}</h2>
                {tag && (
                  <span className={`pill ${past ? 'bg-white text-muted' : 'bg-pale text-deep'}`}>
                    {tag}
                  </span>
                )}
              </div>
              {!items.length && <p className="py-2 text-sm text-muted">제공된 자료가 없어요.</p>}
              {items.map((item) => (
                <ImportRow
                  key={item.id}
                  item={item}
                  checked={selection.includes(item.id)}
                  toggle={() =>
                    setSelection((prev) =>
                      prev.includes(item.id)
                        ? prev.filter((id) => id !== item.id)
                        : [...prev, item.id],
                    )
                  }
                />
              ))}
            </section>
          )
        })}
      </div>
    </SeniorFrame>
  )
}
