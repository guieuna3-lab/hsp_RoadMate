import { useState } from 'react'
import { Link } from 'react-router'
import {
  Check,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Layers,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react'

const tracks = [
  { name: '지식정보문화', college: '크리에이티브인문예술대학', filter: '인문예술' },
  { name: '빅데이터', college: 'IT공과대학', filter: 'IT공과' },
  { name: '문학문화콘텐츠학과', college: '창의융합대학', filter: '창의융합', upcoming: true },
]

const interests: Record<string, string> = {
  데이터: '빅데이터 · 데이터 해석',
  공공기관: '지식정보문화 · 공공 정보 정리',
  개발: '빅데이터 · 프로그래밍',
  도서관: '지식정보문화 · 자료 분류·찾기',
  콘텐츠: '지식정보문화 · 디지털 자료 관리',
  기획: '지식정보문화 · 정보 서비스 기획',
  인공지능: '빅데이터 · 데이터 학습',
  연구: '빅데이터 · 통계 분석',
  교육: '지식정보문화 · 정보 활용 교육',
}

type Step = 'start' | 'tracks' | 'interests' | 'result'
type Finish = { onFinish: (tracks: string[]) => void }

function toggle(items: string[], item: string) {
  return items.includes(item) ? items.filter((value) => value !== item) : [...items, item]
}

export function Onboarding({ onFinish }: Finish) {
  const [step, setStep] = useState<Step>('start')
  const [keywords, setKeywords] = useState<string[]>([])
  const back =
    step === 'result' ? 'interests' : step === 'tracks' && keywords.length ? 'result' : 'start'
  const backButton = 'grid size-11 place-items-center'
  return (
    <main className="screen px-5 pb-6">
      <header className="-ml-3 mb-2.5 flex min-h-[62px] items-center gap-0.5">
        {step === 'start' ? (
          <Link className={backButton} aria-label="뒤로" to="/">
            <ChevronLeft size={22} />
          </Link>
        ) : (
          <button className={backButton} aria-label="뒤로" onClick={() => setStep(back)}>
            <ChevronLeft size={22} />
          </button>
        )}
        <strong>{step === 'tracks' ? '희망 트랙' : step === 'result' ? '트랙 추천' : ''}</strong>
        {step !== 'result' && (
          <span className="ml-auto text-sm text-muted">{step === 'start' ? 1 : 2} / 2</span>
        )}
      </header>
      {step === 'start' && (
        <StepChoice
          pick={(choice) => {
            setKeywords([])
            setStep(choice)
          }}
        />
      )}
      {step === 'tracks' && <TrackPicker onFinish={onFinish} />}
      {step === 'interests' && (
        <>
          <h1 className="page-title">어떤 분야에 관심 있나요?</h1>
          <p className="mt-2 text-[15px] text-muted">관심 있는 키워드를 3개까지 골라 주세요.</p>
          <div className="mt-7 mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">관심 분야</h2>
            <span aria-live="polite" className="text-sm text-brand">
              {keywords.length} / 3
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {Object.keys(interests).map((keyword) => {
              const active = keywords.includes(keyword)
              return (
                <button
                  key={keyword}
                  aria-pressed={active}
                  disabled={!active && keywords.length === 3}
                  className="flex min-h-11 items-center justify-center gap-1 rounded-2xl bg-soft text-sm font-medium text-sub aria-pressed:bg-pale aria-pressed:text-brand"
                  onClick={() => setKeywords(toggle(keywords, keyword))}
                >
                  {active && <Check size={16} />}
                  {keyword}
                </button>
              )
            })}
          </div>
          <aside className="my-7 rounded-[20px] bg-pale p-5">
            <h2 className="flex items-center gap-2 font-bold text-deep">
              <Sparkles className="text-purple" size={22} />
              이렇게 추천해요
            </h2>
            <p className="mt-2 text-[15px] text-sub">
              {keywords.length === 3
                ? '3개를 모두 골랐어요. 다른 키워드를 고르려면 선택한 키워드를 다시 눌러 해제해 주세요.'
                : '선택한 관심 분야가 두 트랙과 어떻게 이어지는지 보여드려요. 최대 3개까지 고를 수 있어요.'}
            </p>
          </aside>
          <button
            className="primary mt-auto"
            disabled={!keywords.length}
            onClick={() => setStep('result')}
          >
            내게 맞는 트랙 보기
          </button>
        </>
      )}
      {step === 'result' && (
        <>
          <h1 className="page-title">이 조합은 어때요?</h1>
          <p className="mt-2 mb-4 text-[15px] text-muted">
            고른 키워드와 두 트랙의 연결을 살펴보세요.
          </p>
          <section className="space-y-2.5 rounded-[22px] border-2 border-brand p-[18px]">
            <div className="flex items-center gap-3 border-b border-line pb-3">
              <Layers className="size-10 shrink-0 rounded-xl bg-pale p-2 text-brand" />
              <div>
                <h2 className="text-lg font-bold">지식정보문화 + 빅데이터</h2>
                <p className="text-[13px] text-brand">선택 키워드 {keywords.length}개</p>
              </div>
            </div>
            {keywords.map((word) => (
              <p key={word} className="text-sm text-sub">
                {word} → {interests[word]}
              </p>
            ))}
          </section>
          <section className="my-4 space-y-2 rounded-[22px] bg-canvas p-[18px] text-[15px]">
            <h2 className="font-bold">참고할 만한 다른 조합</h2>
            <p className="border-t border-line pt-2">
              <strong>지식정보문화 + 문학문화콘텐츠</strong>
            </p>
            <p className="text-[13px] text-muted">도서관의 문화 프로그램을 기획하고 싶다면</p>
            <p className="border-t border-line pt-2">
              <strong>빅데이터 + 문학문화콘텐츠</strong>
            </p>
            <p className="text-[13px] text-muted">콘텐츠 이용 데이터를 분석하고 싶다면</p>
          </section>
          <button
            className="mt-auto mb-2 min-h-11 font-bold text-sub"
            onClick={() => setStep('tracks')}
          >
            트랙 직접 고르기
          </button>
          <button className="primary" onClick={() => onFinish(['지식정보문화', '빅데이터'])}>
            이 조합으로 내 로드맵 만들기
          </button>
        </>
      )}
    </main>
  )
}

function StepChoice({ pick }: { pick: (choice: 'tracks' | 'interests') => void }) {
  const options = [
    {
      key: 'tracks',
      title: '정해 둔 트랙이 있어요',
      detail: '단과대나 트랙명으로 찾을게요',
      icon: GraduationCap,
    },
    {
      key: 'interests',
      title: '아직 고민 중이에요',
      detail: '관심 분야로 추천받을게요',
      icon: Sparkles,
    },
  ] as const
  return (
    <>
      <h1 className="page-title">어디서 시작할까요?</h1>
      <p className="mt-2 text-[15px]/[23px] text-muted">
        현재 학기를 기준으로 다음 학기부터 계획을 세워요.
      </p>
      <section className="my-7 space-y-2.5 rounded-[18px] bg-pale p-[18px] font-medium">
        <h2 className="text-[13px]/5 text-brand">시연용 학생 정보</h2>
        <p className="text-[21px]/[30px] font-bold tracking-tight">1학년 2학기</p>
        <p className="text-sm/[21px] text-sub">
          이수한 과목은 로드맵을 만든 뒤에 등록할 수 있어요.
        </p>
      </section>
      <h2 className="text-lg/[26px] font-bold tracking-tight">희망 트랙을 정했나요?</h2>
      {options.map(({ key, title, detail, icon: Icon }) => (
        <button
          key={key}
          onClick={() => pick(key)}
          className={`mt-3 flex items-center gap-3.5 rounded-[20px] px-4 py-[18px] text-left ${key === 'tracks' ? 'bg-pale' : 'bg-soft'}`}
        >
          <Icon
            className={`size-10 shrink-0 rounded-xl p-[9px] ${key === 'tracks' ? 'bg-brand/10 text-brand' : 'bg-lavender text-purple'}`}
          />
          <span className="flex-1">
            <strong>{title}</strong>
            <span className="mt-1 block text-[13px]/5 font-medium text-muted">{detail}</span>
          </span>
          <ChevronRight size={18} className="text-muted" />
        </button>
      ))}
    </>
  )
}

function TrackPicker({ onFinish }: Finish) {
  const [selected, setSelected] = useState<string[]>([])
  const [filter, setFilter] = useState('전체')
  const [query, setQuery] = useState('')
  const matches = tracks.filter(
    (track) =>
      (filter === '전체' || track.filter === filter) &&
      (track.name + '트랙' + track.college).toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <>
      <h1 className="page-title">트랙 2개를 골라 주세요</h1>
      <label className="my-4 flex min-h-[50px] items-center gap-2.5 rounded-2xl bg-soft px-3.5 text-muted">
        <Search size={20} />
        <input
          className="min-w-0 flex-1 text-ink placeholder:text-muted"
          type="search"
          aria-label="트랙명으로 찾기"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="트랙명으로 찾기"
        />
      </label>
      <div className="mb-3 flex gap-1.5 text-sm font-medium">
        {['전체', '인문예술', 'IT공과', '창의융합'].map((label) => (
          <button
            key={label}
            onClick={() => setFilter(label)}
            aria-pressed={label === filter}
            className="min-h-11 grow rounded-[14px] bg-soft px-1 text-sub aria-pressed:bg-ink aria-pressed:text-white"
          >
            {label}
          </button>
        ))}
      </div>
      {!matches.length && <p className="py-6 text-center text-muted">검색 결과가 없어요.</p>}
      {matches.map(({ name, college, upcoming }) => {
        const order = selected.indexOf(name) + 1
        return (
          <button
            key={name}
            disabled={upcoming}
            aria-pressed={!!order}
            onClick={() => setSelected(toggle(selected, name))}
            className="mb-2.5 flex min-h-20 items-center justify-between rounded-[18px] border border-line p-4 text-left disabled:opacity-60 aria-pressed:border-brand aria-pressed:bg-pale"
          >
            <span>
              <strong>
                {name}
                {!upcoming && '트랙'}
              </strong>
              <span className="mt-1 block text-[13px] text-muted">
                {college}
                {upcoming && ' · 시연 준비 중'}
              </span>
            </span>
            {!upcoming &&
              (order ? (
                <strong className="text-sm text-brand">{order}트랙</strong>
              ) : (
                <Plus size={20} className="text-muted" />
              ))}
          </button>
        )
      })}
      <div className="mt-auto mb-3 flex items-center justify-between rounded-2xl bg-soft px-4 py-3">
        <div aria-live="polite">
          <strong className="text-[15px]">선택한 트랙 {selected.length} / 2</strong>
          <p className="mt-1 text-[13px] text-muted">
            {selected.join(' → ') || '먼저 선택한 트랙이 1트랙이 돼요.'}
          </p>
        </div>
        {selected.length === 2 && (
          <button
            className="min-h-11 text-[13px] font-bold text-brand"
            onClick={() => setSelected([...selected].reverse())}
          >
            순서 바꾸기
          </button>
        )}
      </div>
      <button
        className="primary"
        disabled={selected.length !== 2}
        onClick={() => onFinish(selected)}
      >
        {selected.length === 2
          ? '이 조합으로 시작하기'
          : 2 - selected.length + '개 더 선택해 주세요'}
      </button>
    </>
  )
}
