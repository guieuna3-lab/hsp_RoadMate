import { Route } from 'lucide-react'
import { Link } from 'react-router'
import blueprint from '../assets/blueprint.svg'
import { termLabel } from '../data/plan'

export function Welcome({ studentTerm }: { studentTerm: string }) {
  return (
    <main className="screen px-5 pt-7 pb-6">
      <div className="flex items-center gap-1.5 text-lg/[26px] font-bold tracking-[-0.03em] text-brand">
        <Route size={24} aria-hidden /> 로드메이트
      </div>
      <h1 className="mt-[clamp(20px,28dvh-140px,64px)] text-[32px]/[43px] font-bold tracking-[-0.03em]">
        선배의 길을 보고,
        <br />
        <span className="text-brand">내 길을 그려요</span>
      </h1>
      <p className="mt-4 font-medium text-sub">
        우리 학교 선배가 들은 수업과 활동을 보고
        <br />
        나만의 학기별 계획을 세워 보세요.
      </p>
      <div className="mb-6 flex flex-1 items-center justify-center py-2">
        <img
          src={blueprint}
          alt=""
          width="264"
          height="198"
          className="h-auto w-[clamp(208px,38dvh,264px)]"
        />
      </div>
      <p className="mb-3.5 text-center text-[13px]/5 font-medium text-muted">
        가입 없이 {termLabel(studentTerm)}부터 체험해 보세요
      </p>
      <Link className="primary" to="/start">
        내 로드맵 만들기
      </Link>
    </main>
  )
}
