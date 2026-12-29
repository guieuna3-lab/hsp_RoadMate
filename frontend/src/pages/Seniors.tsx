import { Link, useLocation } from 'react-router'
import { Header } from '../components/Layout'
import { SeniorCard, TrackBadges } from '../components/SeniorProfile'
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
      <h2 className="font-bold">내가 고른 두 트랙을 공부한 선배 {matches.length}명</h2>
      <TrackBadges tracks={plan.tracks} />
      {!matches.length && (
        <p className="panel mt-3.5 text-sm text-sub">같은 두 트랙의 선배 사례가 아직 없어요.</p>
      )}
      {matches.map((senior) => {
        const activity = activities.find(
          (row) =>
            row.seniorId === senior.seniorId && row.activityId === senior.representativeActivityId,
        )

        return (
          <Link
            key={senior.seniorId}
            className="mt-3.5 block active:opacity-80"
            to={'/seniors/' + senior.seniorId + search}
            state={{ from: 'seniors' }}
          >
            <SeniorCard senior={senior} preview>
              <dl className="mt-2.5 grid grid-cols-[auto_1fr] gap-x-2 gap-y-1 border-t border-current/25 pt-2.5 text-sm/5 font-semibold">
                <dt className="text-ink">2학년 대표 과목</dt>
                <dd className="text-ink">
                  {senior.representativeCourseIds.map((id) => getCourse(id).name).join(' · ')}
                </dd>
                {activity && (
                  <>
                    <dt className="text-purple">활동</dt>
                    <dd className="text-purple">{activity.name}</dd>
                  </>
                )}
              </dl>
              <p className="mt-2.5 text-[13px]/5 font-semibold">
                {!allFictional && senior.isFictional && '가상 사례 · '}
                {senior.tracks.map((track, i) => i + 1 + '트랙 ' + track).join('　·　')}
              </p>
            </SeniorCard>
          </Link>
        )
      })}
    </>
  )
}
