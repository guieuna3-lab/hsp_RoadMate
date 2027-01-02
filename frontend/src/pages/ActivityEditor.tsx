import { useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { SeniorFrame } from '../components/SeniorFrame'
import { activityCategories, activityStatuses, type ActivityInput } from '../data/personalization'
import { termLabel } from '../data/plan'
import { terms } from '../data/roadmate'
import { getSenior } from '../data/seniors'
import type { Plan } from '../usePlan'

const field =
  'min-h-12 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base font-medium'

function ActivityOptions<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: {
  title: string
  options: readonly T[]
  selected: T
  onSelect: (value: T) => void
}) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="mt-2 flex gap-2">
        {options.map((value) => (
          <button
            key={value}
            type="button"
            className="choice"
            aria-pressed={selected === value}
            onClick={() => onSelect(value)}
          >
            {value}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function ActivityEditor({ plan }: { plan: Plan }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const { itemId } = useParams()
  const [params] = useSearchParams()
  const activity = plan.activities.find((row) => row.id === itemId)
  const senior = activity?.source !== 'direct' && getSenior(activity?.seniorId)
  const initialTerm =
    activity?.term ??
    terms.find((value) => value === params.get('term')) ??
    terms[terms.indexOf(plan.studentTerm) + 1] ??
    plan.studentTerm
  const [draft, setDraft] = useState<ActivityInput>({
    name: activity?.name ?? '',
    term: initialTerm,
    category: activity?.category ?? activityCategories[0],
    status: activity?.status ?? activityStatuses[0],
    memo: activity?.memo ?? '',
  })
  const [error, setError] = useState<string>()
  const [duplicate, setDuplicate] = useState(false)
  const blank = !draft.name.trim()
  const unchanged =
    activity &&
    activity.name === draft.name.trim() &&
    activity.category === draft.category &&
    activity.term === draft.term &&
    activity.status === draft.status &&
    activity.memo === draft.memo.trim()

  function returnToPlan(term: string) {
    navigate('/roadmap/semesters?term=' + term, { replace: true })
  }
  function cancel() {
    if (state?.from) navigate(-1)
    else returnToPlan(initialTerm)
  }

  if (itemId && !activity)
    return (
      <SeniorFrame
        title="비교과 활동"
        onBack={cancel}
        footer={
          <button className="primary" onClick={cancel}>
            돌아가기
          </button>
        }
      >
        <p role="alert">내 로드맵에서 이 활동을 찾을 수 없어요.</p>
      </SeniorFrame>
    )

  function update(patch: Partial<ActivityInput>) {
    setDraft({ ...draft, ...patch })
    setError(undefined)
  }
  function save(confirmed = false) {
    if (blank || unchanged) return
    const result = plan.saveActivity(draft, itemId, confirmed)
    if (result.ok) return returnToPlan(draft.term)
    setDuplicate(Boolean(result.duplicate))
    setError(result.duplicate ? undefined : result.error)
  }

  return (
    <SeniorFrame
      title={activity ? '비교과 활동 수정' : '비교과 활동 등록'}
      cancel
      onBack={cancel}
      footer={
        <>
          {error && (
            <p className="mb-2 text-sm text-red" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            form="activity-form"
            className="primary"
            disabled={blank || unchanged}
          >
            {activity ? '변경 사항 저장' : '활동 등록'}
          </button>
        </>
      }
    >
      <h1 className="page-title">
        {activity ? '활동 내용을 수정해요' : '어떤 활동을 계획하나요?'}
      </h1>
      <p className="mt-2 text-sm text-sub">비교과 활동은 학점과 시간표에 반영되지 않아요.</p>
      {senior && (
        <p className="mt-3 rounded-xl bg-lavender px-3 py-2 text-sm text-purple">
          {senior.shortName} 선배에게서 가져온 활동이에요. 수정한 내용은 내 로드맵에만 반영돼요.
        </p>
      )}
      <form
        id="activity-form"
        className="mt-6 space-y-5 font-bold compact:mt-4 compact:space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
      >
        <div>
          <label htmlFor="activity-name">활동명</label>
          <input
            id="activity-name"
            className={field + ' mt-2'}
            required
            placeholder="활동명을 입력하세요"
            value={draft.name}
            onChange={(event) => update({ name: event.target.value })}
            aria-invalid={!!draft.name && blank}
            aria-describedby="name-error"
          />
          <p id="name-error" className="text-sm font-medium text-red" aria-live="polite">
            {draft.name && blank && '공백을 제외한 활동명을 입력하세요.'}
          </p>
        </div>
        <ActivityOptions
          title="활동 유형"
          options={activityCategories}
          selected={draft.category}
          onSelect={(category) => update({ category })}
        />
        <div>
          <label htmlFor="activity-term">진행 학기</label>
          <div className="relative mt-2">
            <select
              id="activity-term"
              className={field + ' appearance-none pr-10'}
              value={draft.term}
              onChange={(event) => update({ term: event.target.value })}
            >
              {terms.map((term) => (
                <option key={term} value={term}>
                  {termLabel(term)}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sub"
              size={20}
              aria-hidden
            />
          </div>
        </div>
        <ActivityOptions
          title="활동 상태"
          options={activityStatuses}
          selected={draft.status}
          onSelect={(status) => update({ status })}
        />
        <label className="block">
          메모 <span className="text-sm font-medium text-sub">(선택)</span>
          <textarea
            className={field + ' mt-2 block resize-y'}
            rows={3}
            value={draft.memo}
            placeholder="활동에 관한 메모를 남겨 보세요"
            onChange={(event) => update({ memo: event.target.value })}
          />
        </label>
        {activity && (
          <button
            type="button"
            className="mx-auto flex min-h-11 items-center justify-center gap-2 text-sm text-red"
            onClick={() => {
              plan.removeItem(activity.id)
              cancel()
            }}
          >
            <Trash2 size={17} aria-hidden /> 활동 삭제
          </button>
        )}
      </form>
      {duplicate && (
        <BottomSheet
          title="같은 이름의 활동이 있어요"
          onClose={() => setDuplicate(false)}
          footer={
            <>
              <button className="primary" onClick={() => save(true)}>
                별도 활동으로 저장
              </button>
              <button
                className="mt-1 min-h-11 w-full text-sm font-bold text-sub"
                onClick={() => setDuplicate(false)}
              >
                다시 확인
              </button>
            </>
          }
        >
          <p className="text-[15px] text-sub">
            내 로드맵에 같은 이름의 활동이 있어요. 서로 다른 활동이라면 따로 저장할 수 있어요.
          </p>
        </BottomSheet>
      )}
    </SeniorFrame>
  )
}
