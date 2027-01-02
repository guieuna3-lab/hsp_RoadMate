import { CalendarDays, ChartPie, CircleUserRound, Route, UsersRound } from 'lucide-react'
import logo from '../assets/roadmate.png'
import { termLabel } from '../data/plan'
import { NavLink, Outlet } from 'react-router'
import type { ReactNode } from 'react'

const tabs = [
  { path: '/roadmap', label: '내 로드맵', icon: Route },
  { path: '/seniors', label: '선배 탐색', icon: UsersRound },
  { path: '/timetable', label: '시간표', icon: CalendarDays },
  { path: '/credits', label: '이수 관리', icon: ChartPie },
  { path: '/profile', label: '내 정보', icon: CircleUserRound },
]

export function Layout({ feedback }: { feedback?: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-canvas">
      <main className="flex-1 overflow-auto px-5 pb-6 [scrollbar-width:none]">
        <Outlet />
      </main>
      {feedback}
      <nav
        className="grid grid-cols-5 border-t border-line bg-canvas px-2 pt-[3px] pb-3"
        aria-label="주요 메뉴"
      >
        {tabs.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className="flex h-15 flex-col items-center justify-center gap-1 border-t-2 border-transparent aria-[current=page]:border-brand text-[11px]/4 font-medium text-muted aria-[current=page]:text-brand"
          >
            <Icon size={22} strokeWidth={1.9} aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function Header({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mt-[5px] mb-3 flex min-h-[62px] items-center justify-between gap-2">
      <h1 className="page-title">{title}</h1>
      {typeof children === 'string' ? (
        <span className="pill bg-soft text-sub">{children}</span>
      ) : (
        children
      )}
    </header>
  )
}

export function BrandHeader({ term }: { term: string }) {
  return (
    <header className="flex h-[62px] items-center justify-between gap-2 text-brand">
      <h1 className="flex items-center gap-[7px]">
        <Route aria-hidden size={22} />
        <img
          src={logo}
          alt="Roadmate"
          width="113"
          height="17"
          className="h-auto max-w-[28vw] sm:max-w-none"
        />
      </h1>
      <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-navy">
        <i aria-hidden className="size-[7px] rounded-full bg-current-term" />
        현재 {termLabel(term)}
      </span>
    </header>
  )
}
