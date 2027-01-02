import type { StorageStatus } from '../usePlan'

const messages: Record<Exclude<StorageStatus, 'saved'>, string> = {
  blocked: '브라우저가 저장을 막고 있어요. 새로고침하거나 탭을 닫으면 입력한 계획이 사라져요.',
  unreadable: '이전에 저장된 계획을 읽지 못했어요. 지금 계획은 이 탭에서만 유지돼요.',
  failed: '계획을 저장하지 못했어요. 새로고침하거나 탭을 닫으면 최근 변경이 사라질 수 있어요.',
}

type Props = {
  status: Exclude<StorageStatus, 'saved'>
  onReplace: () => void
  onDismiss: () => void
}

export function StorageNotice({ status, onReplace, onDismiss }: Props) {
  return (
    <div
      role="alert"
      className="mx-4 mt-2 shrink-0 rounded-2xl bg-cream px-4 pt-3 pb-1 text-sm/[21px] text-ink"
    >
      <p className="font-medium">{messages[status]}</p>
      <div className="flex flex-wrap justify-end gap-x-1">
        {status === 'unreadable' && (
          <button
            type="button"
            className="min-h-11 min-w-11 px-2 font-bold text-brand"
            onClick={onReplace}
          >
            지금 계획으로 새로 저장
          </button>
        )}
        <button
          type="button"
          className="min-h-11 min-w-11 px-2 font-bold text-sub"
          onClick={onDismiss}
        >
          닫기
        </button>
      </div>
    </div>
  )
}
