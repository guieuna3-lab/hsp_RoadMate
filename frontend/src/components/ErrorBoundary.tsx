import { Component, type ReactNode } from 'react'
import { RefreshCw, RotateCcw, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { BrandBar } from './Layout'

type Props = { resetKey: string; persisted: boolean; children: ReactNode }
// retried: 다시 시도로 현재 화면을 한 번 더 그렸는지. 그 직후 또 실패하면 새로고침을 안내한다.
type State = { error?: unknown; resetKey: string; retried: boolean }

// 한 화면에서 오류가 나도 앱 전체가 비지 않게 한다. 다른 화면으로 이동하면 다시 그린다.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { resetKey: this.props.resetKey, retried: false }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error: error ?? new Error('알 수 없는 오류') }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.resetKey
      ? null
      : { error: undefined, resetKey: props.resetKey, retried: false }
  }

  componentDidUpdate() {
    // 다시 그린 화면이 정상으로 표시되면 이후의 오류는 처음 난 오류로 본다.
    if (this.state.error === undefined && this.state.retried) this.setState({ retried: false })
  }

  // 주소와 저장값은 그대로 두고 현재 화면만 다시 그린다.
  retry = () => this.setState({ error: undefined, retried: true })

  render() {
    if (this.state.error === undefined) return this.props.children
    const { persisted } = this.props
    const failedAgain = this.state.retried
    const secondary =
      'flex min-h-11 w-full items-center justify-center gap-1.5 text-sm font-bold text-brand'
    return (
      <div className="flex h-full flex-col bg-canvas px-5">
        <BrandBar />
        <main
          role="alert"
          className="flex flex-1 flex-col items-center justify-center pb-[calc(24px+env(safe-area-inset-bottom))] text-center"
        >
          <TriangleAlert size={36} strokeWidth={1.7} className="text-orange" aria-hidden />
          <h1 className="page-title mt-4">
            {failedAgain ? '다시 시도해도 표시하지 못했어요' : '화면을 표시하지 못했어요'}
          </h1>
          <p className="mt-2 text-sm/[21px] text-sub">
            {failedAgain
              ? persisted
                ? '저장한 계획은 그대로 있어요. 새로고침해서 앱을 처음부터 다시 불러와 주세요.'
                : '이 탭은 계획이 저장되지 않아 새로고침하면 사라질 수 있어요. 먼저 내 로드맵으로 이동해 보세요.'
              : persisted
                ? '저장한 계획은 그대로 있어요. 다시 시도하거나 내 로드맵으로 이동해 주세요.'
                : '이 탭은 계획이 저장되지 않아 새로고침하면 사라질 수 있어요. 먼저 다시 시도해 보세요.'}
          </p>
          <div className="mt-6 w-full max-w-80 space-y-2">
            {failedAgain ? (
              <button
                type="button"
                className="primary gap-1.5"
                onClick={() => window.location.reload()}
              >
                <RefreshCw size={18} aria-hidden /> 새로고침
              </button>
            ) : (
              <button type="button" className="primary gap-1.5" onClick={this.retry}>
                <RotateCcw size={18} aria-hidden /> 다시 시도
              </button>
            )}
            <Link className={secondary} to="/roadmap" replace>
              내 로드맵으로 이동
            </Link>
          </div>
        </main>
      </div>
    )
  }
}
