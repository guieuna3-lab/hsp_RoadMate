import { CalendarDays, ChartPie, CircleUserRound, Route, UsersRound } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import type { ReactNode } from 'react'

const tabs = [
  { path: '/roadmap', label: '내 로드맵', icon: Route },
  { path: '/seniors', label: '선배 탐색', icon: UsersRound },
  { path: '/timetable', label: '시간표', icon: CalendarDays },
  { path: '/credits', label: '이수 관리', icon: ChartPie },
  { path: '/profile', label: '내 정보', icon: CircleUserRound },
]

export function Layout() {
  return (
    <div className="flex h-full flex-col bg-canvas">
      <main className="flex-1 overflow-auto px-5 pt-4 pb-6 [scrollbar-width:none]">
        <Outlet />
      </main>
      <nav className="grid grid-cols-5 border-t border-line bg-white p-2" aria-label="주요 메뉴">
        {tabs.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className="flex h-15 flex-col items-center justify-center gap-1 rounded-xl text-[11px]/4 font-medium text-muted aria-[current=page]:text-brand"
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
    <header className="mb-3 flex min-h-11 items-center justify-between gap-2">
      <h1 className="page-title">{title}</h1>
      {typeof children === 'string' ? (
        <span className="pill bg-white text-sub">{children}</span>
      ) : (
        children
      )}
    </header>
  )
}
