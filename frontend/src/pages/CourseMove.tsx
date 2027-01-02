import { Check } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { SeniorFrame } from '../components/SeniorFrame'
import { courseEligibility } from '../data/personalization'
import { buildSemesters, termLabel } from '../data/plan'
import { candidateConflicts, overlapReason } from '../data/schedule'
import { getCourse } from '../data/roadmate'
import type { Plan } from '../usePlan'
import { CourseAction } from './CourseAction'

export function CourseMove({ plan }: { plan: Plan }) {
  const { itemId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const back = () =>
    location.state?.from ? navigate(-1) : navigate('/roadmap/semesters', { replace: true })
  const [term, setTerm] = useState('')
  const item = plan.selected.find((row) => row.id === itemId)
  const semesters = buildSemesters(plan.selected, plan.tracks, plan.studentTerm)
  const source = semesters.find((row) => row.term === item?.term)

  if (!item || !source || item.slotType !== 'plan') {
    return (
      <SeniorFrame
        title="학기 변경"
        cancel
        onBack={back}
        footer={
          <button className="primary" onClick={back}>
            돌아가기
          </button>
        }
      >
        <h1 className="page-title">이동할 수 없는 과목이에요</h1>
        <p className="mt-3 text-sm text-sub">
          {item?.slotType === 'record'
            ? '이수 기록은 이수 관리에서만 수정할 수 있어요.'
            : '수강 계획에서 해당 과목을 찾을 수 없어요.'}
        </p>
      </SeniorFrame>
    )
  }

  const course = getCourse(item.courseId)
  const options = semesters
    .filter((row) => row.isUpcoming && row.term !== source.term)
    .map((row) => {
      const check = courseEligibility(plan.state, item.courseId, row.term, item.id)
      // 옮길 학기의 기존 수업과 시간이 겹치면 안내한다. 이동은 막지 않는다.
      const overlap =
        check.allowed && check.placement
          ? overlapReason(
              candidateConflicts(plan.selected, {
                id: item.id,
                courseId: item.courseId,
                term: row.term,
                meetings: check.placement.meetings,
              }),
              item.courseId,
            )
          : ''
      return { ...row, ...check, overlap }
    })
  const target = options.find((row) => row.term === term && row.allowed)

  return (
    <SeniorFrame
      title="학기 변경"
      cancel
      onBack={back}
      footer={
        <CourseAction
          key={term}
          term={term}
          label="학기 변경하기"
          disabled={!target}
          unconfirmed={target?.needsConfirmation ? [course] : []}
          submit={(confirmed) => plan.moveCourse(item.id, term, confirmed)}
        >
          {target && (
            <div role="status" className="mb-2 space-y-1 text-sm text-sub">
              <p className="flex justify-between gap-2">
                <span>출발 · {termLabel(source.term)}</span>
                <strong>
                  {source.planned}학점 → {source.planned - course.credits}학점
                </strong>
              </p>
              <p className="flex justify-between gap-2 text-brand">
                <span>도착 · {termLabel(target.term)}</span>
                <strong>
                  {target.planned}학점 → {target.planned + course.credits}학점
                </strong>
              </p>
            </div>
          )}
        </CourseAction>
      }
    >
      <h1 className="page-title">어느 학기로 옮길까요?</h1>
      <section className="mt-4 rounded-[14px] bg-pale p-4">
        <p className="text-sm font-bold text-brand">{termLabel(source.term)} 계획</p>
        <h2 className="mt-1 text-lg font-bold">{course.name}</h2>
        <p className="mt-1 text-[13px]/5 text-sub">
          {course.track} · {course.category} · {course.credits}학점
          <br />
          {course.courseCode} · {course.offered} 개설
        </p>
      </section>
      <h2 className="mt-5 text-lg font-bold">변경할 학기</h2>
      <p className="mt-1 text-sm text-sub">
        {options.some((row) => row.allowed)
          ? '현재 학기 이후에 담을 수 있어요. 변경하면 시간표도 함께 바뀌어요.'
          : '현재 학기 이후에 옮길 수 있는 학기가 없어요.'}
      </p>
      <div className="mt-3 space-y-2">
        {options.map((row) => {
          const active = row.term === term
          return (
            <button
              key={row.term}
              disabled={!row.allowed}
              aria-pressed={active}
              onClick={() => setTerm(row.term)}
              className="flex min-h-11 w-full items-center gap-2 rounded-[14px] border border-line bg-white p-3 text-left aria-pressed:border-brand aria-pressed:bg-pale disabled:bg-soft disabled:text-muted"
            >
              <span className="min-w-0 flex-1">
                <strong>{termLabel(row.term)}</strong>
                {row.reason && (
                  <span
                    className={
                      'mt-1 block text-[13px] ' +
                      (row.needsConfirmation ? 'text-orange' : 'text-sub')
                    }
                  >
                    {row.reason}
                  </span>
                )}
                {row.overlap && (
                  <span className="mt-1 block text-[13px] font-semibold text-red">
                    {row.overlap}
                  </span>
                )}
              </span>
              {row.allowed && (
                <>
                  <span className="text-sm font-semibold text-brand">계획 {row.planned}학점</span>
                  <span
                    className={
                      'grid size-5 place-items-center rounded-full border ' +
                      (active ? 'border-brand bg-brand text-white' : 'border-muted')
                    }
                  >
                    {active && <Check size={14} aria-hidden />}
                  </span>
                </>
              )}
            </button>
          )
        })}
      </div>
    </SeniorFrame>
  )
}
