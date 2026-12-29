import { ArrowLeftRight, BriefcaseBusiness, ChartColumn } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { SeniorFrame } from '../components/SeniorFrame'
import { termLabel } from '../data/plan'
import { isUpcoming } from '../data/planEdits'
import { timingOptions } from '../data/importPlan'
import { getCourse, type Placement } from '../data/roadmate'
import { getSenior } from '../data/seniors'
import type { Plan } from '../usePlan'
import { readView, saveView } from '../viewHistory'

export function CourseTiming({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const location = useLocation()
  const course = getCourse('RM011')
  const rows = timingOptions
  const comparison: string | undefined = location.state?.comparison
  const [choice, setChoice] = useState<string | null>(() => {
    if (!comparison) return null
    const timing = readView(comparison)?.timing
    return timing === undefined ? location.state?.choice : timing
  })
  const existing = plan.selected.find((row) => row.courseId === course.id)
  const pending = comparison && !existing ? rows.find((row) => row.id === choice) : undefined
  const selected = existing ?? pending
  function choose(row: Placement | null) {
    if (comparison) {
      const timing = row?.id ?? null
      saveView(comparison, { timing })
      setChoice(timing)
    } else if (row) plan.addItem(row.id)
    else if (existing) plan.removeItem(existing.id)
  }
  const back = () => (location.state?.from ? navigate(-1) : navigate('/roadmap', { replace: true }))
  return (
    <SeniorFrame
      title="과목 상세"
      badge="가상 사례"
      onBack={back}
      footer={
        <button className="primary bg-pale text-brand" onClick={back}>
          이전 화면으로 돌아가기
        </button>
      }
    >
      <p className="mt-1 text-[13px] font-semibold text-brand">
        {course.track} · {course.category} · {course.credits}학점
      </p>
      <h1 className="page-title mt-3">{course.name}</h1>
      <p className="mt-2.5 text-sm text-sub">두 선배가 이 과목을 들은 학기를 비교해 보세요.</p>
      <section className="mt-3 rounded-2xl bg-pale p-4">
        <h2 className="text-lg font-bold">선배들은 언제 들었을까요?</h2>
        {rows.flatMap((row) =>
          row.seniorIds.map((id) => {
            const senior = getSenior(id)
            const Icon = id === 'S03' ? ChartColumn : BriefcaseBusiness
            return (
              senior && (
                <div
                  key={row.id + id}
                  className="mt-3 flex items-center gap-3 rounded-xl bg-white px-3 py-2"
                >
                  <Icon
                    className={
                      'size-6 shrink-0 rounded-lg p-1 ' +
                      (id === 'S03' ? 'bg-lavender text-purple' : 'bg-pale text-brand')
                    }
                  />
                  <div>
                    <strong>{senior.name}</strong>
                    <p className="mt-0.5 text-sm font-semibold text-brand">{termLabel(row.term)}</p>
                  </div>
                </div>
              )
            )
          }),
        )}
        <p className="mt-3 text-[13px] text-sub">
          가상 사례예요. 실제 개설 학기는 학교에서 확인하세요.
        </p>
      </section>
      <h2 className="mt-3 text-lg font-bold">내 수강 계획</h2>
      <p className="mt-1 text-sm text-sub">
        {comparison
          ? existing
            ? '기존 계획은 내 로드맵의 추가·편집에서 변경할 수 있어요.'
            : '한 학기만 선택해 주세요. 비교 화면에서 최종 반영하기 전까지는 계획이 바뀌지 않아요.'
          : '한 학기에만 담을 수 있어요. 계획에 ' + course.credits + '학점이 반영돼요.'}
      </p>
      {selected ? (
        <div
          role="status"
          className="my-3 flex items-center gap-3 rounded-xl bg-pale p-3 text-sm text-brand"
        >
          <ArrowLeftRight size={18} />
          <span className="flex-1">
            {termLabel(selected.term)}
            {pending
              ? ' 선택 중'
              : selected.slotType === 'record'
                ? '에 이수했어요.'
                : '에 담았어요.'}
          </span>
          {selected.slotType === 'plan' && (!comparison || pending) && (
            <button className="min-h-11 min-w-11 font-bold" onClick={() => choose(null)}>
              {pending ? '선택 해제' : '빼기'}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {rows.map((row) => (
            <button
              key={row.id}
              disabled={!isUpcoming(plan.state, row.term)}
              onClick={() => choose(row)}
              className="min-h-12 rounded-xl bg-pale px-2 font-bold text-brand disabled:text-muted"
            >
              {termLabel(row.term)} {comparison ? '선택' : '담기'}
            </button>
          ))}
        </div>
      )}
    </SeniorFrame>
  )
}
