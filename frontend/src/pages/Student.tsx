import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { BottomSheet } from '../components/BottomSheet'
import { Header } from '../components/Layout'
import { TrackNotice } from '../components/SeniorFrame'
import { TermSheet } from '../components/TermSheet'
import { earnedCredits, requiredCourses, trackSummary } from '../data/credits'
import { termLabel } from '../data/plan'
import type { Plan } from '../usePlan'

type Props = { plan: Plan }

export function CreditBar({
  earned,
  planned = 0,
  target,
}: {
  earned: number
  planned?: number
  target: number
}) {
  return (
    <div aria-hidden className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-soft">
      <span className="shrink-0 bg-ocean" style={{ width: (100 * earned) / target + '%' }} />
      <span className="shrink-0 bg-brand" style={{ width: (100 * planned) / target + '%' }} />
    </div>
  )
}

export function Progress({ plan }: Props) {
  return (
    <section className="panel">
      <div className="flex items-center justify-between gap-1">
        <h2 className="text-[21px]/[30px] font-bold">트랙별 이수 현황</h2>
        <Link
          className="flex min-h-11 shrink-0 items-center text-sm font-medium text-deep"
          to="/credits/details"
        >
          상세 보기 <ChevronRight size={14} aria-hidden />
        </Link>
      </div>
      <p className="mt-2 flex justify-between text-sm text-sub">
        지금까지 이수
        <strong className="text-ocean">등록한 교과목 {earnedCredits(plan.selected)}학점</strong>
      </p>
      {trackSummary(plan.tracks, plan.selected).map(
        ({ track, earned, appliedEarned, target }, i) => (
          <div key={track} className="mt-3 text-sm">
            <p className="flex justify-between">
              <span>
                {i + 1}트랙 · {track}
              </span>
              <span className="text-ocean">
                {earned} / {target}학점
              </span>
            </p>
            <CreditBar target={target} earned={appliedEarned} />
          </div>
        ),
      )}
    </section>
  )
}

function TrackTable({
  summary,
  index,
  required,
}: {
  summary: ReturnType<typeof trackSummary>[number]
  index: number
  required: ReturnType<typeof requiredCourses>
}) {
  const { track, earned, target, planned, remaining, rows } = summary
  const title = index + 1 + '트랙 · ' + track
  return (
    <section className="border-b border-line py-3">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-lg font-bold">{title}</h2>
        <span className="text-sm font-medium text-ocean">
          {earned} / {target}학점
        </span>
      </div>
      <CreditBar earned={summary.appliedEarned} planned={summary.appliedPlanned} target={target} />
      <p className="mt-2 mb-2 flex flex-wrap justify-between gap-1 text-xs/4.5 font-medium text-sub">
        <strong className="text-brand">수강 계획 {planned}학점</strong>
        <span>계획 반영 후 {remaining}학점 남음</span>
      </p>
      <table aria-label={title + ' 학점'} className="w-full table-fixed text-center text-sm">
        <thead className="h-[30px] bg-soft text-xs text-sub">
          <tr>
            <th scope="col" className="pl-2 text-left text-ink">
              구분
            </th>
            <th scope="col" className="w-11">
              기준
            </th>
            <th scope="col" className="w-11 text-ocean">
              이수
            </th>
            <th scope="col" className="w-11 text-brand">
              계획
            </th>
            <th scope="col" className="w-13">
              남음¹
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line text-sub">
          {rows.map((row) => (
            <tr key={row.category} className="h-[35px]">
              <th scope="row" className="pl-2 text-left font-medium text-ink">
                {row.category}
              </th>
              <td>{row.target}</td>
              <td className="text-ocean">{row.earned}</td>
              <td className="text-brand">{row.planned}</td>
              <td>{row.remaining}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {required.courses.length > 0 && (
        <Link
          to="/credits/details"
          aria-label={`${track} 남은 필수과목 ${required.remaining}개`}
          className="mt-3 flex min-h-11 items-center justify-between rounded-xl bg-soft px-3 text-[15px] font-bold text-deep"
        >
          남은 필수과목 {required.remaining}개 <ChevronRight size={14} aria-hidden />
        </Link>
      )}
    </section>
  )
}

export function Credits({ plan }: Props) {
  return (
    <>
      <Header title="이수 관리">
        <span className="text-xs font-bold text-sub">{termLabel(plan.studentTerm)}</span>
      </Header>
      <Link
        to="/credits/details"
        className="relative mb-4 block rounded-[14px] bg-navy p-4 text-white"
      >
        <span className="absolute top-1/2 left-0 h-3.5 w-[7px] -translate-y-1/2 rounded-r-full bg-canvas" />
        <span className="absolute top-1/2 right-0 h-3.5 w-[7px] -translate-y-1/2 rounded-l-full bg-canvas" />
        <p className="text-xs/5 font-bold text-pale">학점 요약 · 시연 기준</p>
        <h2 className="mt-1 flex items-center justify-between text-[21px]/[30px] font-bold">
          트랙별 이수 현황 <ChevronRight aria-hidden size={18} />
        </h2>
        <p className="my-1 text-sm font-medium">등록한 교과목 {earnedCredits(plan.selected)}학점</p>
        <p className="text-[13px]/5 text-pale">
          청록색은 실제 이수, 파란색은 수강 계획을 나타내요.
        </p>
      </Link>
      <Link
        to="/credits/search"
        className="flex min-h-11 items-center justify-between rounded-xl bg-pale px-3 text-[15px] font-bold text-deep"
      >
        이수 과목 추가·수정 <ChevronRight size={14} aria-hidden />
      </Link>
      <Link
        to="/credits/preview"
        className="mt-1 mb-1 flex min-h-11 items-center justify-between rounded-xl bg-soft px-3 text-[15px] font-bold text-deep"
      >
        대표 로드맵 PDF 미리보기 <ChevronRight size={14} aria-hidden />
      </Link>
      {trackSummary(plan.tracks, plan.selected).map((summary, index) => (
        <TrackTable
          key={summary.track}
          summary={summary}
          index={index}
          required={requiredCourses(summary.track, plan.selected)}
        />
      ))}
      <p className="my-3 text-[13px]/5 text-sub">
        ¹ 남음은 수강 계획대로 모두 이수했을 때 구분별로 더 필요한 학점이에요. 진행 막대는 구분별
        기준까지만 채워져요. 같은 과목은 한 번만 계산해요.
      </p>
      <TrackNotice />
      <p className="mt-3 text-[13px]/5 text-sub">
        분류 미확인 과목·비교과·미개설 과목은 트랙별 계획과 이수 학점에 포함되지 않아요.
      </p>
    </>
  )
}

export function Profile({ plan }: Props) {
  const [choosing, setChoosing] = useState(false)
  const [resetting, setResetting] = useState(false)
  const navigate = useNavigate()
  function restart() {
    plan.resetDemo()
    navigate('/', { replace: true })
  }
  return (
    <>
      <Header title="내 정보">한성대학교</Header>
      <section className="panel mb-3">
        <h2 className="text-[21px]/[30px] font-bold">학적 정보</h2>
        <div className="mt-2 flex items-center justify-between gap-2 text-sm text-sub">
          현재 학년과 학기
          <span className="flex items-center gap-1">
            <strong className="text-ink">{termLabel(plan.studentTerm)}</strong>
            <button
              type="button"
              aria-haspopup="dialog"
              className="-mr-2 min-h-11 min-w-11 px-2 font-bold text-brand"
              onClick={(event) => {
                event.currentTarget.focus({ preventScroll: true })
                setChoosing(true)
              }}
            >
              변경
            </button>
          </span>
        </div>
        <p className="text-[13px]/5 text-sub">
          학기를 바꿔도 세운 계획은 이수로 바뀌지 않아요. 이수 기록은 이수 관리에서 등록해요.
        </p>
      </section>
      {choosing && (
        <TermSheet
          value={plan.studentTerm}
          warning={(term) => {
            const count = plan.recordsAfter(term).length
            return count
              ? `${termLabel(term)} 이후의 이수 기록 ${count}과목이 삭제돼요.`
              : undefined
          }}
          onClose={() => setChoosing(false)}
          onConfirm={(term) => {
            plan.setStudentTerm(term)
            setChoosing(false)
          }}
        />
      )}
      <Progress plan={plan} />
      <Link
        to="/credits"
        className="-mt-2 flex min-h-12 items-center justify-between rounded-b-[20px] bg-white px-4 text-sm font-bold text-brand"
      >
        이수 관리로 이동
        <ChevronRight size={14} aria-hidden />
      </Link>
      <section className="mt-3 rounded-[22px] bg-pale p-4">
        <h2 className="text-lg font-bold text-deep">로그인 없이 체험 중이에요</h2>
        <p className="mt-2 text-[13px]/5 text-sub">
          선배 로드맵은 가상 사례예요. 이 시연에서 만든 계획과 이수 기록은 다른 기기로 이어지지
          않아요.
        </p>
      </section>
      <Link to="/start" className="mt-3 block min-h-11 p-3 text-center text-sm font-bold text-deep">
        트랙 다시 선택하기
      </Link>
      <button
        type="button"
        aria-haspopup="dialog"
        className="min-h-11 w-full text-sm font-medium text-red"
        onClick={() => setResetting(true)}
      >
        처음부터 다시 시작
      </button>
      {resetting && (
        <BottomSheet
          title="처음부터 다시 시작할까요?"
          onClose={() => setResetting(false)}
          footer={
            <>
              <button className="primary bg-red" onClick={restart}>
                모두 지우고 다시 시작
              </button>
              <button
                className="mt-1 min-h-11 w-full text-sm font-bold text-sub"
                onClick={() => setResetting(false)}
              >
                취소
              </button>
            </>
          }
        >
          <p className="text-[15px] text-sub">
            이 브라우저에 저장한 계획, 이수 기록, 졸업 후 목표와 선택한 트랙을 모두 지우고 첫
            화면으로 돌아가요. 지운 내용은 되돌릴 수 없어요.
          </p>
        </BottomSheet>
      )}
    </>
  )
}
