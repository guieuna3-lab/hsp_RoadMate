import { Link } from 'react-router'
import { Header } from '../components/Layout'
import { credits, termLabel } from '../data/plan'
import { getCourse, placements } from '../data/roadmate'
import type { Plan } from '../usePlan'

const records = placements.filter((row) => row.slotType === 'record')

export function Progress({ plan, details = false }: { plan: Plan; details?: boolean }) {
  const earned = plan.selected.filter((row) => row.slotType === 'record')
  return (
    <section className="panel">
      <div className="flex items-center justify-between">
        <h2 className="text-[21px]/[30px] font-bold">트랙별 이수 현황</h2>
        {!details && (
          <Link className="flex min-h-11 items-center text-sm font-medium text-deep" to="/credits">
            상세 보기 ›
          </Link>
        )}
      </div>
      {plan.tracks.map((track, i) => {
        const total = credits(
          earned.filter((row) => getCourse(row.courseId).track === track + '트랙'),
        )
        return (
          <div key={track} className="mt-2.5 text-sm text-sub">
            <p className="flex justify-between">
              <span>
                {i + 1}트랙 · {track}
              </span>
              <span>{total} / 39학점</span>
            </p>
            <div className="mt-1 h-1.5 rounded-full bg-soft">
              <div
                style={{ width: `${(total / 39) * 100}%` }}
                className="h-full rounded-full bg-brand"
              />
            </div>
            {details && (
              <p className="mt-1 text-xs text-muted">기초 {total}/3 · 필수 0/15 · 선택 0/21학점</p>
            )}
          </div>
        )
      })}
    </section>
  )
}

export function Credits({ plan }: { plan: Plan }) {
  const ids = [...new Set(records.map((item) => item.courseId))]
  return (
    <>
      <Header title="이수 관리">현재 1학년 2학기</Header>
      <Progress plan={plan} details />
      <section className="panel mt-3">
        <h2 className="text-lg font-bold">이수 과목 관리</h2>
        <p className="mt-2 text-sm text-sub">이미 들은 과목의 학기를 선택해 주세요.</p>
        {ids.map((id) => {
          const selected = plan.selected.find((item) => item.courseId === id)
          return (
            <label key={id} className="mt-4 block text-sm font-bold">
              {getCourse(id).name}
              <select
                className="mt-2 min-h-11 w-full rounded-xl bg-soft px-3 font-medium"
                value={selected?.id ?? ''}
                onChange={(e) =>
                  plan.assign(
                    id,
                    records.find((item) => item.id === e.target.value),
                  )
                }
              >
                <option value="">미등록</option>
                {records
                  .filter((row) => row.courseId === id)
                  .map((row) => (
                    <option key={row.id} value={row.id}>
                      {termLabel(row.term)}
                    </option>
                  ))}
              </select>
            </label>
          )
        })}
      </section>
      <p className="mt-4 text-center text-[13px] text-sub">
        수강 계획에 담은 과목은 이수 학점에 포함되지 않아요.
      </p>
    </>
  )
}

export function Profile({ plan }: { plan: Plan }) {
  return (
    <>
      <Header title="내 정보">한성대학교</Header>
      <section className="panel">
        <h2 className="text-lg font-bold">학적 정보</h2>
        <p className="mt-3 flex justify-between text-sm">
          현재 학년과 학기 <strong>1학년 2학기</strong>
        </p>
      </section>
      <section className="panel my-3">
        <h2 className="text-lg font-bold">선택한 트랙</h2>
        {plan.tracks.map((name, i) => (
          <p className="mt-2 text-sm" key={name}>
            {i + 1}트랙 · {name}
          </p>
        ))}
      </section>
      <section className="panel bg-pale">
        <h2 className="font-bold text-deep">로그인 없이 체험 중이에요</h2>
        <p className="mt-2 text-sm/6 text-sub">
          선배 사례와 수업 시간은 시연용이에요. 계획과 이수 기록은 이 브라우저 탭에서만 유지돼요.
        </p>
      </section>
      <Link to="/start" className="mt-3 block p-3 text-center text-sm font-bold text-deep">
        트랙 다시 선택하기
      </Link>
    </>
  )
}
