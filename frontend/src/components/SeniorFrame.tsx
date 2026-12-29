import type { ReactNode } from 'react'
import { ChevronLeft, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { demoTrackNote } from '../data/onboarding'
import { getCourse } from '../data/roadmate'

export function MissingSenior() {
  return (
    <main className="screen justify-center gap-5 px-5 text-center">
      <h1 className="page-title">선배 정보를 찾을 수 없어요</h1>
      <Link className="primary" to="/seniors" replace>
        선배 탐색으로 돌아가기
      </Link>
    </main>
  )
}

export function TrackNotice() {
  const { track, courseId, minimumGrade } = demoTrackNote
  return (
    <aside className="rounded-[14px] bg-cream px-3 py-3">
      <h3 className="text-sm font-bold text-orange">{track}트랙 선택 안내</h3>
      <p className="mt-1 text-[13px]/5 text-ink">
        {getCourse(courseId).name} {minimumGrade} 이상이 필요해요. 성적과 관계없이 계획에는 담을 수
        있어요.
      </p>
    </aside>
  )
}

type Props = {
  title: string
  badge?: string
  cancel?: boolean
  onBack?: () => void
  close?: boolean
  children: ReactNode
  footer: ReactNode
}

export function SeniorFrame({ title, badge, cancel, onBack, close, children, footer }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  function back() {
    if (onBack) return onBack()
    if (location.state?.from) navigate(-1)
    else navigate('/seniors' + location.search, { replace: true })
  }

  return (
    <div className={'flex h-full flex-col bg-canvas'}>
      <header className="border-b border-line font-noto flex min-h-[62px] shrink-0 items-center gap-0.5 pr-5 pl-2 compact:min-h-[52px]">
        <button
          aria-label={close ? '닫기' : '뒤로'}
          onClick={back}
          className="grid size-11 place-items-center"
        >
          {close ? <X size={22} aria-hidden /> : <ChevronLeft size={22} aria-hidden />}
        </button>
        {cancel ? (
          <strong className="flex-1">{title}</strong>
        ) : (
          <h1 className="flex-1 font-bold">{title}</h1>
        )}
        {badge && <span className="text-sm font-medium text-sub">{badge}</span>}
        {cancel && (
          <button
            className="min-h-11 min-w-11 text-right text-sm font-medium text-brand"
            onClick={back}
          >
            취소
          </button>
        )}
      </header>
      <main
        className={`min-h-0 flex-1 overflow-y-auto px-5 pb-5 [scrollbar-width:none] ${cancel ? 'pt-5 compact:pt-3' : 'pt-4'}`}
      >
        {children}
      </main>
      <footer className="question-actions">{footer}</footer>
    </div>
  )
}
