import { Compass } from 'lucide-react'
import { Link } from 'react-router'
import { BrandBar } from '../components/Layout'

export function NotFound() {
  return (
    <div className="flex h-full flex-col bg-canvas px-5">
      <BrandBar>
        <span className="pill bg-soft text-sub">404</span>
      </BrandBar>
      <main className="flex flex-1 flex-col items-center justify-center text-center">
        <Compass size={40} strokeWidth={1.6} className="text-brand" aria-hidden />
        <h1 className="page-title mt-4">페이지를 찾을 수 없어요</h1>
        <p className="mt-2 text-sm/[21px] text-sub">
          주소가 잘못됐거나 시연에서 제공하지 않는 화면이에요.
        </p>
      </main>
      <footer className="space-y-2 pb-[calc(24px+env(safe-area-inset-bottom))]">
        <Link className="primary" to="/roadmap" replace>
          내 로드맵으로 이동
        </Link>
        <Link
          className="flex min-h-11 items-center justify-center text-sm font-bold text-brand"
          to="/"
          replace
        >
          처음 화면으로
        </Link>
      </footer>
    </div>
  )
}
