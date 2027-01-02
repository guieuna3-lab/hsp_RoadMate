import {
  BriefcaseBusiness,
  ChartColumn,
  ChevronRight,
  LibraryBig,
  type LucideIcon,
} from 'lucide-react'
import type { SeniorProfile as Profile } from '../data/seniors'

const careerIcons: Record<string, { Icon: LucideIcon; color: string }> = {
  S01: { Icon: BriefcaseBusiness, color: 'bg-brand text-white' },
  S02: { Icon: LibraryBig, color: 'bg-ocean text-white' },
  S03: { Icon: ChartColumn, color: 'bg-purple text-white' },
}

// 선배별 진로 아이콘. 맞춤 선배 카드처럼 다른 색으로 그릴 때 쓴다.
export function SeniorIcon({ seniorId, className }: { seniorId: string; className: string }) {
  const Icon = careerIcons[seniorId]?.Icon ?? BriefcaseBusiness
  return <Icon className={className} strokeWidth={1.8} aria-hidden />
}

export function SeniorProfile({ senior, preview = false }: { senior: Profile; preview?: boolean }) {
  const { Icon, color } = careerIcons[senior.seniorId] ?? {
    Icon: BriefcaseBusiness,
    color: 'bg-soft text-sub',
  }
  return (
    <div className="flex items-center gap-3">
      <span className={'grid size-10 shrink-0 place-items-center rounded-[14px] ' + color}>
        <Icon size={22} strokeWidth={1.8} aria-hidden />
      </span>
      <div className="min-w-0">
        <h2 className={preview ? 'text-[17px]/6 font-bold' : 'text-[20px]/[28px] font-bold'}>
          {senior.name}
        </h2>
        <p className="mt-0.5 text-sm/5 font-medium text-muted">{senior.keywords.join('  ·  ')}</p>
      </div>
      {preview && <ChevronRight className="ml-auto shrink-0 text-muted" size={18} aria-hidden />}
    </div>
  )
}

export function TrackBadges({ tracks, cohort }: { tracks: string[]; cohort?: string }) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {tracks.map((track, index) => (
        <span
          key={track}
          className={
            cohort
              ? index === 0
                ? 'pill bg-white text-brand'
                : 'pill bg-white text-ocean'
              : index === 0
                ? 'pill bg-pale text-deep'
                : 'pill bg-mint text-ocean'
          }
        >
          {index + 1}트랙 {track}
        </span>
      ))}
      {cohort && <span className="pill bg-white text-sub">{cohort}</span>}
    </div>
  )
}
const themes: Record<string, { card: string; accent: string }> = {
  S01: { card: 'bg-pale', accent: 'text-brand' },
  S02: { card: 'bg-mint', accent: 'text-ocean' },
  S03: { card: 'bg-lavender', accent: 'text-purple' },
}
export function SeniorCard({
  senior,
  preview = false,
  children,
}: {
  senior: Profile
  preview?: boolean
  children: React.ReactNode
}) {
  const theme = themes[senior.seniorId] ?? themes.S01
  return (
    <div className={'relative overflow-hidden rounded-[14px] p-[18px] ' + theme.card}>
      <SeniorProfile senior={senior} preview={preview} />
      <div
        aria-hidden
        className={
          'absolute inset-x-0 flex justify-between ' +
          (preview ? 'top-[66px]' : 'top-1/2 -translate-y-1/2')
        }
      >
        <i className="size-3.5 -translate-x-1/2 rounded-full bg-canvas" />
        <i className="size-3.5 translate-x-1/2 rounded-full bg-canvas" />
      </div>
      <div className={theme.accent}>{children}</div>
    </div>
  )
}
