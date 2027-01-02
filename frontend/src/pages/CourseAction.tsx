import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { termLabel } from '../data/plan'
import type { Course } from '../data/roadmate'

type Props = {
  term: string
  disabled: boolean
  unconfirmed: Course[]
  label: string
  children?: ReactNode
  submit: (confirmed: boolean) => { ok: boolean; error?: string }
}

// 실제 배치가 없는 경우에만 별도로 확인하고, 확정 시 최신 계획으로 재검증한다.
export function CourseAction({ term, disabled, unconfirmed, label, children, submit }: Props) {
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')

  function save(confirmed: boolean) {
    setConfirming(false)
    if (disabled) return
    const result = submit(confirmed)
    if (result.ok) navigate('/roadmap/semesters?term=' + term, { replace: true })
    else setError(result.error || '저장하지 못했어요. 선택한 과목과 학기를 확인해 주세요.')
  }

  return (
    <>
      {error && (
        <p role="alert" className="mb-2 text-sm text-red">
          {error}
        </p>
      )}
      {children}
      <button
        className="primary"
        disabled={disabled}
        onClick={() => (unconfirmed.length ? setConfirming(true) : save(false))}
      >
        {label}
      </button>
      {confirming && (
        <BottomSheet
          title="개설이 확정되지 않았어요"
          onClose={() => setConfirming(false)}
          footer={
            <div className="flex gap-2">
              <button
                className="min-h-11 rounded-xl bg-soft px-4 font-bold text-sub"
                onClick={() => setConfirming(false)}
              >
                취소
              </button>
              <button className="primary flex-1" onClick={() => save(true)}>
                확인하고 {label}
              </button>
            </div>
          }
        >
          <p className="text-sm text-sub">
            {termLabel(term)}에 아래 과목의 수업 정보가 없어요. 계획 학점에 포함되지만 시간표에는
            시간 미정으로 표시돼요.
          </p>
          <ul className="mt-3 space-y-2">
            {unconfirmed.map((course) => (
              <li key={course.id} className="rounded-xl bg-cream p-3">
                <strong>{course.name}</strong>
                <p className="text-sm text-orange">개설 미확정 · 시간 미정</p>
              </li>
            ))}
          </ul>
        </BottomSheet>
      )}
    </>
  )
}
