import { CalendarDays } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { MissingSenior, SeniorFrame, TrackNotice } from '../components/SeniorFrame'
import { SeniorProfile, TrackBadges } from '../components/SeniorProfile'
import { termLabel } from '../data/plan'
import { getCourse } from '../data/roadmate'
import { getSenior, getSeniorTerms } from '../data/seniors'

export function SeniorDetail() {
  const { seniorId } = useParams()
  const { search } = useLocation()
  const senior = getSenior(seniorId)
  if (!senior) return <MissingSenior />

  const semesters = getSeniorTerms(senior.seniorId)
  const timetable = new URLSearchParams(search)
  timetable.set('senior', senior.seniorId)
  return (
    <SeniorFrame
      title="선배 로드맵"
      badge={senior.isFictional ? '가상 사례' : undefined}
      footer={
        <Link
          className="primary"
          to={'/seniors/' + senior.seniorId + '/import' + search}
          state={{ from: 'detail' }}
        >
          과목·활동 가져오기
        </Link>
      }
    >
      <section className="panel">
        <SeniorProfile senior={senior} />
        <TrackBadges tracks={senior.tracks} cohort={senior.cohort} />
        <div className="mt-3.5 rounded-2xl bg-pale px-3.5 py-3">
          <h3 className="text-xs/4.5 font-bold text-deep">선배의 한마디</h3>
          <blockquote className="mt-1 text-sm/[21px] font-medium">“{senior.advice}”</blockquote>
        </div>
      </section>

      <div className="my-3.5">
        <TrackNotice />
      </div>

      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-2">
          <h2 className="text-lg/[26px] font-bold">학기별 과목과 활동</h2>
          <Link
            className="-my-2 flex min-h-11 items-center gap-1 text-[13px] font-bold text-deep"
            to={'/timetable?' + timetable.toString()}
            state={{ from: 'detail' }}
          >
            <CalendarDays aria-hidden size={16} />
            선배 시간표 보기
          </Link>
        </div>
        <p className="mt-3 mb-3.5 text-[13px]/5 font-medium text-sub">
          활동과 자격증은 학점에 포함되지 않아요. 미개설 과목은 참고만 할 수 있어요.
        </p>
        {semesters.map(({ term, courses, activities, unavailable }) => {
          const classes = courses.map((row) => getCourse(row.courseId))
          return (
            <div
              key={term}
              className="space-y-1 border-t border-line py-3.5 text-sm/[21px] font-medium text-sub last:pb-0"
            >
              <h3 className="text-[15px]/[22px] font-bold text-ink">{termLabel(term)}</h3>
              {!classes.length && !activities.length && !unavailable.length && (
                <p className="text-muted">이 학기에 제공된 자료가 없어요.</p>
              )}
              {senior.tracks.map((track) => {
                const names = classes
                  .filter((course) => course.track === track + '트랙')
                  .map((course) => course.name)
                return names.length > 0 && <p key={track}>{names.join(' · ')}</p>
              })}
              {activities.map((activity) => (
                <p className="text-purple" key={activity.id}>
                  {activity.name}
                </p>
              ))}
              {unavailable.map((row) => (
                <p key={row.id} className="flex flex-wrap items-center gap-1.5 text-muted">
                  {row.name}
                  <span className="pill bg-cream text-orange">{row.status}</span>
                </p>
              ))}
            </div>
          )
        })}
      </section>
    </SeniorFrame>
  )
}
