import { Route } from 'lucide-react'
import { Link } from 'react-router'
import campus from '../assets/campus.jpg'
import { termLabel } from '../data/plan'

export function Welcome({ studentTerm }: { studentTerm: string }) {
  return (
    <main className="flex h-full min-h-[500px] flex-col bg-paper">
      <div className="font-display flex h-[74px] shrink-0 items-center gap-[7px] px-6 text-[23px]/[34px] font-extrabold tracking-[-0.85px] text-brand compact:h-[54px]">
        <Route size={24} aria-hidden /> 청사진
      </div>
      <h1 className="font-display mt-9 px-6 text-[36px]/[51px] font-extrabold tracking-[-1.75px] compact:mt-3 compact:text-[30px]/[42px]">
        선배의 길을 보고,
        <span className="block text-[39px]/[55px] text-brand compact:text-[33px]/[46px]">
          내 길을 그려요
        </span>
      </h1>
      <p className="mt-4 px-[25px] text-base/[25px] font-medium tracking-[-0.45px] text-navy compact:mt-2 compact:text-sm/[21px]">
        로드메이트에서 선배의 수업과 활동을 살펴보고
        <br />
        나만의 학기별 계획을 세워 보세요.
      </p>
      <div className="relative flex-1 overflow-hidden [container-type:inline-size]">
        <img
          src={campus}
          alt=""
          width="640"
          height="312"
          className="absolute right-0 bottom-0 h-[min(100%,91.28cqw)] w-auto max-w-none"
        />
      </div>
      <footer className="shrink-0 bg-canvas px-5 py-6 compact:py-3">
        <p className="mb-3.5 text-center text-sm/5 font-medium text-sub compact:mb-2">
          가입 없이 {termLabel(studentTerm)}부터 체험해 보세요
        </p>
        <Link className="primary" to="/start">
          내 로드맵 만들기
        </Link>
      </footer>
    </main>
  )
}
