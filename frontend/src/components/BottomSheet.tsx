import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

type Props = {
  title: string
  children: ReactNode
  onClose: () => void
  footer?: ReactNode
}

export function BottomSheet({ title, children, onClose, footer }: Props) {
  const label = useId()
  const dialog = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    const trigger = document.activeElement
    // 네이티브 모달로 배경을 비활성화하고 키보드 초점은 시트 안에 둔다.
    element.showModal()
    return () => {
      element.close()
      if (trigger instanceof HTMLElement && trigger.isConnected)
        trigger.focus({ preventScroll: true })
    }
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={label}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[min(95dvh,812px)] w-full max-w-full flex-col overflow-hidden overscroll-contain rounded-t-3xl bg-canvas px-5 pt-2.5 pb-[calc(16px+env(safe-area-inset-bottom))] text-ink open:flex backdrop:bg-ink/35 min-[540px]:bottom-[max(16px,50dvh-422px)] min-[540px]:w-[390px] min-[540px]:rounded-b-3xl"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const { top, left, bottom, right } = event.currentTarget.getBoundingClientRect()
        if (
          event.clientY < top ||
          event.clientY > bottom ||
          event.clientX < left ||
          event.clientX > right
        )
          onClose()
      }}
    >
      <div aria-hidden className="mx-auto h-1 w-10 shrink-0 rounded-full bg-slate-300" />
      <header className="my-2 flex min-h-11 shrink-0 items-center justify-between gap-2">
        <h2 id={label} className="text-[21px]/7 font-bold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="닫기"
          className="-mr-2 grid size-11 shrink-0 place-items-center text-sub"
          onClick={onClose}
        >
          <X size={20} aria-hidden />
        </button>
      </header>
      <div className="-mx-5 min-h-0 overflow-y-auto overscroll-contain px-5 py-1 [scrollbar-width:none]">
        {children}
      </div>
      {footer && <footer className="mt-3 shrink-0 border-t border-line pt-3">{footer}</footer>}
    </dialog>
  )
}
