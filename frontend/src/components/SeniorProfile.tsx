import {
  BriefcaseBusiness,
  ChartColumn,
  ChevronRight,
  LibraryBig,
  type LucideIcon,
} from 'lucide-react'
import type { SeniorProfile as Profile } from '../data/seniors'

const careerIcons: Record<string, { Icon: LucideIcon; color: string }> = {
  S01: { Icon: BriefcaseBusiness, color: 'bg-pale text-brand' },
  S02: { Icon: LibraryBig, color: 'bg-mint text-ocean' },
  S03: { Icon: ChartColumn, color: 'bg-lavender text-purple' },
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
        <h2 className={preview ? 'text-base/6 font-bold' : 'text-lg/[26px] font-bold'}>
          {senior.name}
        </h2>
        <p className="mt-0.5 text-[13px]/5 font-medium text-muted">
          {senior.keywords.join('  ·  ')}
        </p>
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
          className={index === 0 ? 'pill bg-pale text-deep' : 'pill bg-mint text-ocean'}
        >
          {index + 1}트랙 {track}
        </span>
      ))}
      {cohort && <span className="pill bg-soft text-sub">{cohort}</span>}
    </div>
  )
}
