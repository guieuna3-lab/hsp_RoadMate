import { Link, useLocation } from 'react-router'
import { Header } from '../components/Layout'
import { SeniorProfile, TrackBadges } from '../components/SeniorProfile'
import { getCourse } from '../data/roadmate'
import { activities, profiles, sameTracks } from '../data/seniors'
import type { Plan } from '../usePlan'

export function Seniors({ plan }: { plan: Plan }) {
  const { search } = useLocation()
  const matches = profiles.filter((senior) => sameTracks(senior, plan.tracks))
  const allFictional = matches.length > 0 && matches.every((senior) => senior.isFictional)

  return (
    <>
      <Header title="선배 탐색">{allFictional ? '가상 사례' : null}</Header>
      <h2 className="font-bold">내 트랙과 같은 선배 {matches.length}명</h2>
      <TrackBadges tracks={plan.tracks} />
      {!matches.length && (
        <p className="panel mt-3.5 text-sm text-sub">같은 두 트랙의 선배 사례가 아직 없어요.</p>
      )}
      {matches.map((senior) => {
        const activity = activities.find(
          (row) =>
            row.seniorId === senior.seniorId && row.activityId === senior.representativeActivityId,
        )
        const differentOrder = senior.tracks.some((track, index) => track !== plan.tracks[index])
        return (
          <Link
            key={senior.seniorId}
            className="panel mt-3.5 block active:bg-soft"
            to={'/seniors/' + senior.seniorId + search}
            state={{ from: 'seniors' }}
          >
            <div className="mb-2.5 border-b border-line pb-2.5">
              <SeniorProfile senior={senior} preview />
              {differentOrder && <TrackBadges tracks={senior.tracks} />}
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px]/5 font-medium text-sub">
              <dt>대표 과목</dt>
              <dd>{senior.representativeCourseIds.map((id) => getCourse(id).name).join(' · ')}</dd>
              {activity && (
                <>
                  <dt className="text-purple">활동</dt>
                  <dd className="text-purple">{activity.name}</dd>
                </>
              )}
            </dl>
            <p className="mt-2.5 text-[13px]/5 font-medium text-sub">
              {!allFictional && senior.isFictional && '가상 사례 · '}
              {senior.summary}
            </p>
          </Link>
        )
      })}
    </>
  )
}
