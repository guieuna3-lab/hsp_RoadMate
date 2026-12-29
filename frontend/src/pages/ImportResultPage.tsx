import { Undo2, ChevronRight, Plus } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import blueprint from '../assets/blueprint.svg'
import { SeniorFrame } from '../components/SeniorFrame'
import { credits, termLabel } from '../data/plan'
import { getCourse, placements, terms } from '../data/roadmate'
import { resolveActivities } from '../data/seniors'
import type { Plan } from '../usePlan'

export function ImportResultPage({ plan }: { plan: Plan }) {
  const { receiptId } = useParams()
  const navigate = useNavigate()
  const { state } = useLocation()
  const receipt = plan.state.receipts?.find((r) => r.key === receiptId)
  const ids = receipt?.added ?? []
  const courses = placements.filter((row) => ids.includes(row.id))
  const activities = resolveActivities(ids)
  const rows = [
    ...courses.map((row) => ({
      id: row.id,
      term: row.term,
      activity: false,
      name: getCourse(row.courseId).name,
      info: getCourse(row.courseId).credits + '학점',
    })),
    ...activities.map((row) => ({
      id: row.id,
      term: row.term,
      activity: true,
      name: row.name,
      info: '비교과 · 학점 제외',
    })),
  ].sort((a, b) => terms.indexOf(a.term) - terms.indexOf(b.term))
  const first = rows[0]?.term
  const next = terms[terms.indexOf(plan.studentTerm) + 1]
  const focus = courses[0]?.term ?? next
  const total = credits(
    plan.selected.filter((row) => row.term === focus && row.slotType === 'plan'),
  )
  const overview = '/roadmap/semesters?term=' + (state?.preferred ?? first)
  const undo = receipt && !receipt.undone && receipt.active.length > 0
  return (
    <SeniorFrame
      close
      title="가져오기 결과"
      badge="가상 사례"
      onBack={() => navigate('/roadmap', { replace: true })}
      footer={
        <div className="space-y-2">
          <Link to="/roadmap" className="primary" state={{ term: first }}>
            내 로드맵으로 이동
          </Link>
          <div className="flex gap-2 text-sm font-semibold text-brand">
            <Link
              to="/timetable"
              className="grid min-h-11 flex-1 place-items-center rounded-xl bg-pale"
            >
              시간표 확인
            </Link>
            {undo && (
              <button
                className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-soft"
                onClick={() => plan.undoImport(receipt.key)}
              >
                <Undo2 size={16} />
                실행 취소
              </button>
            )}
          </div>
        </div>
      }
    >
      <img src={blueprint} alt="" className="mt-1 w-24" />
      <div role="status" className="mb-6">
        <p className="mt-3 text-xs font-bold text-brand">청사진 / 업데이트</p>
        <h1 className="page-title mt-3">
          {!receipt
            ? '가져오기 결과가 없어요'
            : receipt.undone
              ? '가져오기를 취소했어요'
              : '계획에 담았어요'}
        </h1>
        <p className="mt-2 text-sub">
          {!receipt
            ? '선배와 내 계획을 비교하고 필요한 항목을 골라 보세요.'
            : receipt.undone
              ? '이번에 추가한 항목만 뺐어요. 기존 계획과 이후 변경은 그대로예요.'
              : '교과목 ' + courses.length + '개 · 비교과 ' + activities.length + '개 추가'}
        </p>
      </div>
      {receipt && (
        <>
          {focus && (
            <section className="flex items-center justify-between gap-1 rounded-xl bg-pale p-4 font-bold text-brand">
              <h2>{termLabel(focus)} 계획 학점</h2>
              <strong className="text-xl">{total}학점</strong>
            </section>
          )}
          <p className="mt-2 text-[13px] text-sub">
            비교과는 시간표와 이수 학점에 포함되지 않아요.
          </p>
          {!receipt.undone && (
            <section className="mt-6">
              <h2 className="text-lg font-bold">방금 추가한 항목</h2>
              {rows.map((row) => (
                <div
                  key={row.id}
                  className={
                    'flex items-center gap-3 border-b border-line py-3 ' +
                    (row.activity ? 'text-purple' : 'text-brand')
                  }
                >
                  <Plus size={18} aria-hidden />
                  <div>
                    <strong>{row.name}</strong>
                    <p className="text-[13px]">
                      {termLabel(row.term)} · {row.info}
                      {!receipt.active.includes(row.id) && ' · 계획에서 제거됨'}
                    </p>
                  </div>
                </div>
              ))}
            </section>
          )}
          <Link
            to={overview}
            className="mt-3 flex min-h-11 items-center justify-between font-semibold text-brand"
          >
            학기별 계획 확인
            <ChevronRight size={18} />
          </Link>
        </>
      )}
    </SeniorFrame>
  )
}
