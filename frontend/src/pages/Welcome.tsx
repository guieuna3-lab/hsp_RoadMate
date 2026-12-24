import { Route } from 'lucide-react'
import { Link } from 'react-router'
import blueprint from '../assets/blueprint.svg'

export function Welcome() {
  return (
    <main className="screen px-5 pt-7 pb-6">
      <div className="flex items-center gap-1.5 text-lg/[26px] font-bold tracking-tight text-brand">
        <Route size={24} aria-hidden /> 로드메이트
      </div>
      <h1 className="mt-16 text-[32px]/[43px] font-bold">
        선배의 길을 보고,
        <br />
        <span className="text-brand">내 길을 그려요</span>
      </h1>
      <p className="mt-4 font-medium text-sub">
        우리 학교 선배가 들은 수업과 활동을 보고
        <br />
        나만의 학기별 계획을 세워 보세요.
      </p>
      <div className="mb-6 flex flex-1 items-center justify-center py-5">
        <img src={blueprint} alt="" width="264" height="198" />
      </div>
      <p className="mb-3.5 text-center text-[13px]/5 font-medium text-muted">
        가입 없이 1학년 2학기부터 체험해 보세요
      </p>
      <Link className="primary" to="/start">
        내 로드맵 만들기
      </Link>
    </main>
  )
}
