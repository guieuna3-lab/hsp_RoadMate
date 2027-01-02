import { TriangleAlert } from 'lucide-react'
import { conflictDay, describeConflict, type Conflict } from '../data/schedule'
import { getCourse } from '../data/roadmate'

type Props = {
  conflicts: Conflict[]
  // 시간표에서 블록이 포개져 가려져도 각 과목 상세를 열 수 있게 한다.
  onOpen?: (id: string) => void
}

// 같은 학기에서 겹치는 수업을 알린다. 계획은 막지 않고 조정할 수 있게 안내만 한다.
export function ConflictNotice({ conflicts, onOpen }: Props) {
  if (!conflicts.length) return null
  return (
    <div role="status" className="mt-3 flex gap-2 rounded-xl bg-rose px-3 py-2.5 text-red">
      <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 text-[13px]/5">
        <strong className="block text-sm">수업 시간이 겹쳐요</strong>
        <ul>
          {conflicts.map((conflict) => (
            <li key={conflict.ids.join() + conflict.isoWeekday + conflict.start} className="mt-1">
              {onOpen ? (
                <>
                  <span className="block font-semibold">{conflictDay(conflict)}</span>
                  <span className="-ml-1 flex flex-wrap gap-x-1">
                    {conflict.ids.map((id, index) => (
                      <button
                        key={id}
                        type="button"
                        className="min-h-11 px-1 underline underline-offset-2"
                        onClick={() => onOpen(id)}
                      >
                        {getCourse(conflict.courseIds[index]).name}
                      </button>
                    ))}
                  </span>
                </>
              ) : (
                describeConflict(conflict)
              )}
            </li>
          ))}
        </ul>
        <p className="mt-1 text-sub">학기를 옮기거나 한 과목을 빼서 조정해 보세요.</p>
      </div>
    </div>
  )
}
