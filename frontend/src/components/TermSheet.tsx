import { useState } from 'react'
import { Check } from 'lucide-react'
import { BottomSheet } from './BottomSheet'
import { termLabel } from '../data/plan'
import { terms } from '../data/roadmate'

type Props = {
  value: string
  onClose: () => void
  onConfirm: (term: string) => void
  // 고른 학기로 바꿀 때 사라지는 항목이 있으면 안내 문구를 돌려준다.
  warning?: (term: string) => string | undefined
}

// 현재 학년·학기를 고르는 시트. 온보딩과 내 정보에서 같은 기준으로 쓴다.
export function TermSheet({ value, onClose, onConfirm, warning }: Props) {
  const [selected, setSelected] = useState(value)
  const message = selected === value ? undefined : warning?.(selected)
  return (
    <BottomSheet
      title="현재 학기 선택"
      onClose={onClose}
      footer={
        <button
          type="button"
          className="primary"
          disabled={selected === value}
          onClick={() => onConfirm(selected)}
        >
          {selected === value ? '현재 학기예요' : termLabel(selected) + '로 변경'}
        </button>
      }
    >
      <p className="text-sm/[21px] text-sub">
        지난 학기와 이번 학기는 이수 기록을, 다음 학기부터는 수강 계획을 보여 줘요.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {terms.map((term) => (
          <button
            key={term}
            type="button"
            aria-pressed={term === selected}
            onClick={() => setSelected(term)}
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-soft text-[15px] font-medium text-sub ring-brand aria-pressed:bg-pale aria-pressed:font-bold aria-pressed:text-brand aria-pressed:ring-1"
          >
            {term === selected && <Check size={16} aria-hidden />}
            {termLabel(term)}
          </button>
        ))}
      </div>
      {message && (
        <p role="alert" className="mt-4 rounded-xl bg-cream p-3 text-sm/[21px] text-orange">
          {message}
        </p>
      )}
    </BottomSheet>
  )
}
