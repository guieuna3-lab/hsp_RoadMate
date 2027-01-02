import { useState, type ReactNode } from 'react'
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock3,
  GraduationCap,
  Star,
  UsersRound,
} from 'lucide-react'
import { Link } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { termLabel } from '../data/plan'
import { isUpcoming } from '../data/personalization'
import { terms } from '../data/roadmate'
import { getSenior } from '../data/seniors'
import type { Plan } from '../usePlan'
import { meetingLabels, type RoadmapItem } from './roadmapItems'

const fromRoadmap = { from: 'roadmap' }

export function AddButton({ plan, term }: { plan: Plan; term: string }) {
  const [selected, setSelected] = useState<string>()
  const upcoming = selected && isUpcoming(plan.state, selected)
  return (
    <>
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-center rounded-xl bg-pale px-2 text-sm font-bold text-brand"
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          setSelected(term)
        }}
      >
        + 과목·활동 추가
      </button>
      {selected && (
        <BottomSheet title="과목·활동 추가" onClose={() => setSelected(undefined)}>
          <label className="block text-sm font-bold">
            대상 학기
            <span className="relative mt-2 block">
              <select
                className="min-h-12 w-full appearance-none rounded-xl bg-soft pr-11 pl-3 text-base font-medium text-ink"
                value={selected}
                onChange={(event) => setSelected(event.target.value)}
              >
                {terms.map((id) => (
                  <option key={id} value={id}>
                    {termLabel(id)}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={18}
                className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
                aria-hidden
              />
            </span>
          </label>
          {!upcoming && (
            <p role="status" className="mt-2 rounded-xl bg-cream p-3 text-sm text-ink">
              이번 학기까지는 비교과 활동만 직접 등록할 수 있어요. 과목 추가와 선배 로드맵
              가져오기는 다음 학기부터 가능해요.
            </p>
          )}
          <div className="mt-3 divide-y divide-line">
            {[
              {
                name: '교과목 직접 추가',
                icon: BookOpen,
                path: '/roadmap/courses',
                enabled: upcoming,
              },
              {
                name: '비교과 활동 등록',
                icon: GraduationCap,
                path: '/roadmap/activity',
                enabled: true,
              },
              {
                name: '선배 로드맵에서 가져오기',
                icon: UsersRound,
                path: '/seniors',
                enabled: upcoming,
              },
            ].map(({ name, icon: Icon, path, enabled }) => {
              const contents = (
                <>
                  <Icon size={20} className={enabled ? 'text-brand' : 'text-muted'} aria-hidden />
                  <span className="flex-1">{name}</span>
                  {enabled && <ChevronRight size={16} className="text-sub" aria-hidden />}
                </>
              )
              return enabled ? (
                <Link
                  key={path}
                  className="flex min-h-[58px] items-center gap-3 text-[15px] font-bold"
                  state={fromRoadmap}
                  to={path + '?term=' + selected}
                >
                  {contents}
                </Link>
              ) : (
                <button
                  key={path}
                  type="button"
                  disabled
                  className="flex min-h-[58px] w-full items-center gap-3 text-left text-[15px] text-muted"
                >
                  {contents}
                </button>
              )
            })}
          </div>
        </BottomSheet>
      )}
    </>
  )
}

type ItemProps = { plan: Plan; item: RoadmapItem }

export function ItemButton({
  item,
  plan,
  children,
  className,
}: ItemProps & { children: ReactNode; className: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={className + ' min-h-11 min-w-0 text-left'}
        aria-label={item.name + ' 상세 보기'}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true })
          setOpen(true)
        }}
      >
        {children}
      </button>
      {open && <ItemSheet item={item} plan={plan} close={() => setOpen(false)} />}
    </>
  )
}

function ItemSheet({ plan, item, close }: ItemProps & { close: () => void }) {
  const { id, course, name, category, term, isRecord } = item
  const placement = plan.selected.find((row) => row.id === id)
  const activity = plan.activities.find((row) => row.id === id)
  const entry = placement ?? activity
  if (!entry) return null

  const senior = getSenior(entry.seniorId)
  const source = {
    initial: '초기 계획',
    direct: course ? '직접 추가' : '직접 등록',
    senior: '선배 로드맵' + (senior ? ' · ' + senior.name : ''),
    record: '이수 관리',
    legacy: '이전 계획 · 출처 미확인',
  }[entry.source]
  const priority = plan.state.priorityIds?.includes(id) ?? false
  return (
    <BottomSheet
      title={course ? '과목 상세' : '비교과 활동 상세'}
      onClose={close}
      footer={
        isRecord && course ? (
          <Link className="primary" to={'/credits/record/' + course.id} state={fromRoadmap}>
            이수 관리에서 수정
          </Link>
        ) : (
          <div className="flex gap-2">
            <button
              type="button"
              className="min-h-11 rounded-xl bg-rose px-6 font-bold text-red"
              onClick={() => {
                close()
                plan.removeItem(id)
              }}
            >
              삭제
            </button>
            <Link
              className="primary flex-1"
              state={fromRoadmap}
              to={(course ? '/roadmap/move/' : '/roadmap/activity/') + encodeURIComponent(id)}
            >
              {course ? '학기 변경' : '활동 수정'}
            </Link>
          </div>
        )
      }
    >
      <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
        <span
          className={
            'pill ' +
            (isRecord
              ? 'bg-mint text-ocean'
              : course
                ? 'bg-pale text-brand'
                : 'bg-lavender text-purple')
          }
        >
          {isRecord ? '이수 완료' : (activity?.status ?? '수강 계획')}
        </span>
        {termLabel(term)}
      </div>
      <h3 className="mt-3 text-xl/7 font-bold">{name}</h3>
      <p className="mt-1 text-sm text-sub">
        {course
          ? course.track + ' · ' + category + ' · ' + course.credits + '학점'
          : category + ' · 학점 및 시간표 제외'}
      </p>
      <p className="mt-2 text-sm text-sub">출처 · {source}</p>
      {placement && (
        <div className="mt-4 rounded-2xl bg-soft p-4 text-sm">
          <h4 className="flex items-center gap-1.5 font-bold">
            <Clock3 size={16} aria-hidden /> 해당 학기 수업 시간
          </h4>
          {meetingLabels(placement).map((label) => (
            <p key={label} className="mt-1">
              {label}
            </p>
          ))}
          {placement.meetings.length > 0 && (
            <p className="mt-2 text-xs text-sub">시연용 예시 시간이에요.</p>
          )}
        </div>
      )}
      {activity?.memo && (
        <div className="mt-4 rounded-xl bg-lavender p-4 text-sm">
          <h4 className="font-bold text-purple">메모</h4>
          <p className="mt-1 whitespace-pre-wrap">{activity.memo}</p>
        </div>
      )}
      {course?.id === 'RM011' && (
        <Link
          to="/courses/RM011"
          state={fromRoadmap}
          className="mt-1 flex min-h-11 items-center justify-between text-sm font-bold text-brand"
        >
          선배별 수강 시점 비교 <ChevronRight size={16} aria-hidden />
        </Link>
      )}
      {isRecord ? (
        <p className="mt-4 text-sm text-sub">
          이수 기록을 수정하거나 삭제하려면 이수 관리로 이동하세요.
        </p>
      ) : (
        <button
          type="button"
          className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line text-sm font-bold text-sub aria-pressed:border-brand aria-pressed:bg-pale aria-pressed:text-brand"
          aria-pressed={priority}
          onClick={() => plan.togglePriority(id)}
        >
          <Star size={17} className={priority ? 'fill-current' : ''} aria-hidden />
          {priority ? '우선순위 해제' : '우선순위 높이기'}
        </button>
      )}
    </BottomSheet>
  )
}
