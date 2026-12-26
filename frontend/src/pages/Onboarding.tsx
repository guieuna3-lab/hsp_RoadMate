import { useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Info,
  Layers,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react'
import {
  collegeFilters,
  demoTrackNote,
  interests,
  toggleChoice,
  tracks,
  type Draft,
} from '../data/onboarding'
import { demoTracks, termLabel } from '../data/plan'
import { getCourse } from '../data/roadmate'

type OnboardingProps = {
  studentTerm: string
  draft: Draft
  updateDraft: (changes: Partial<Draft>) => void
  onFinish: (tracks: string[]) => void
}

export function Onboarding({ studentTerm, draft, updateDraft, onFinish }: OnboardingProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const requested = params.get('step')
  const step =
    requested === 'tracks' ||
    requested === 'interests' ||
    (requested === 'result' && draft.keywords.length > 0)
      ? requested
      : 'start'

  function go(next: 'tracks' | 'interests' | 'result') {
    setParams({ step: next })
  }

  function back() {
    if (location.key !== 'default') navigate(-1)
    else navigate(step === 'start' ? '/' : '/start')
  }

  return (
    <main
      key={step}
      className={`onboarding flex flex-col ${step === 'result' ? 'bg-canvas' : 'bg-white'}`}
    >
      <header className="flex min-h-[62px] shrink-0 items-center gap-0.5 pr-5 pl-2 compact:min-h-[52px]">
        <button className="grid size-11 place-items-center" aria-label="뒤로" onClick={back}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        {step === 'tracks' && <strong>희망 트랙</strong>}
        {step === 'result' ? (
          <strong>트랙 추천</strong>
        ) : (
          <span className="ml-auto text-sm font-medium text-muted">
            {step === 'start' ? 1 : 2} / 2
          </span>
        )}
      </header>
      {step === 'start' && (
        <div className="question-body pt-2.5 pb-6">
          <StepChoice studentTerm={studentTerm} pick={go} />
        </div>
      )}
      {step === 'tracks' && (
        <TrackPicker draft={draft} updateDraft={updateDraft} onFinish={onFinish} />
      )}
      {step === 'interests' && (
        <Interests
          keywords={draft.keywords}
          onChange={(keywords) => updateDraft({ keywords })}
          next={() => go('result')}
        />
      )}
      {step === 'result' && (
        <Recommendation keywords={draft.keywords} direct={() => go('tracks')} onFinish={onFinish} />
      )}
    </main>
  )
}

function StepChoice({
  studentTerm,
  pick,
}: {
  studentTerm: string
  pick: (choice: 'tracks' | 'interests') => void
}) {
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
      <section className="my-7 space-y-2.5 rounded-[18px] bg-pale p-[18px] font-medium compact:my-4">
        <h2 className="text-[13px]/5 text-brand">시연용 학생 정보</h2>
        <p className="text-[21px]/[30px] font-bold tracking-tight">{termLabel(studentTerm)}</p>
        <p className="text-sm/[21px] text-sub">
          이수한 과목은 로드맵을 만든 뒤에 등록할 수 있어요.
        </p>
      </section>
      <h2 className="text-lg/[26px] font-bold tracking-tight">희망 트랙을 정했나요?</h2>
      {options.map(({ key, title, detail, icon: Icon }) => (
        <button
          key={key}
          onClick={() => pick(key)}
          className={`mt-3 flex items-center gap-3.5 rounded-[20px] px-4 py-[18px] text-left compact:py-3 ${key === 'tracks' ? 'bg-pale' : 'bg-soft'}`}
        >
          <Icon
            className={`size-10 shrink-0 rounded-xl p-[9px] ${key === 'tracks' ? 'bg-brand/10 text-brand' : 'bg-lavender text-purple'}`}
          />
          <span className="min-w-0 flex-1">
            <strong>{title}</strong>
            <span className="mt-1 block text-[13px]/5 font-medium text-muted">{detail}</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-muted" />
        </button>
      ))}
    </>
  )
}

const collegeColors = {
  인문예술: { accent: 'bg-brand', card: 'bg-pale ring-brand' },
  IT공과: { accent: 'bg-ocean', card: 'bg-mint ring-ocean' },
  창의융합: { accent: 'bg-purple', card: 'bg-lavender ring-purple' },
}

function TrackPicker({ draft, updateDraft, onFinish }: Omit<OnboardingProps, 'studentTerm'>) {
  const { tracks: selected, filter, query } = draft
  const search = query.trim().toLowerCase()
  const matches = tracks.filter(
    (track) =>
      (filter === '전체' || track.filter === filter) &&
      (track.name + '트랙' + track.college).toLowerCase().includes(search),
  )
  const complete = selected.length === 2
  return (
    <>
      <div className="question-body pt-2 pb-1 compact:pt-1">
        <h1 className="page-title">트랙 2개를 골라 주세요</h1>
        <label className="my-4 flex min-h-[50px] items-center gap-2.5 rounded-2xl bg-soft px-3.5 text-muted focus-within:ring-2 focus-within:ring-brand compact:my-2 compact:min-h-11">
          <Search size={20} aria-hidden />
          <input
            className="min-h-11 min-w-0 flex-1 text-ink placeholder:text-muted focus-visible:outline-none"
            type="search"
            aria-label="트랙명으로 찾기"
            value={query}
            onChange={(event) => updateDraft({ query: event.target.value })}
            placeholder="트랙명으로 찾기"
          />
        </label>
        <div
          className="mb-3 grid grid-cols-[60fr_92fr_84fr_96fr] gap-1.5 text-sm font-medium compact:mb-2"
          role="group"
          aria-label="단과대 필터"
        >
          {collegeFilters.map((label) => {
            const active = label === '전체' ? 'bg-ink' : collegeColors[label].accent
            return (
              <button
                key={label}
                onClick={() => updateDraft({ filter: label })}
                aria-pressed={label === filter}
                className={`min-h-11 rounded-[14px] ${label === filter ? active + ' text-white' : 'bg-soft text-sub'}`}
              >
                {label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-col gap-2.5 compact:gap-2">
          {!matches.length && (
            <p role="status" className="py-6 text-center text-muted">
              검색 결과가 없어요.
            </p>
          )}
          {matches.map(({ name, college, filter: group }) => {
            const order = selected.indexOf(name) + 1
            const available = demoTracks.includes(name)
            const color = collegeColors[group]
            return (
              <button
                key={name}
                disabled={!available || (!order && complete)}
                aria-pressed={!!order}
                onClick={() => updateDraft({ tracks: toggleChoice(selected, name, 2) })}
                className={`flex min-h-20 items-center justify-between gap-2 rounded-[18px] px-4 py-3 text-left ring-inset disabled:opacity-60 compact:min-h-16 compact:py-2 ${order ? color.card + ' ring-2' : 'ring ring-line'}`}
              >
                <span>
                  <strong>
                    {name}
                    {available && '트랙'}
                  </strong>
                  <span className="mt-0.5 block text-[13px]/5 font-medium text-muted">
                    {college}
                    {!available && ' · 시연 준비 중'}
                  </span>
                </span>
                {available &&
                  (order ? (
                    <strong className={`pill shrink-0 text-white ${color.accent}`}>
                      {order}트랙
                    </strong>
                  ) : (
                    <Plus size={20} className="text-muted" aria-hidden />
                  ))}
              </button>
            )
          })}
        </div>
        {selected.includes(demoTrackNote.track) && (
          <aside className="mt-4 flex items-center gap-2.5 rounded-2xl bg-cream p-3.5 text-sm/[21px] font-medium text-orange">
            <Info size={18} className="shrink-0" aria-hidden />
            <p>
              시연 기준으로 {demoTrackNote.track}트랙은 {getCourse(demoTrackNote.courseId).name}을{' '}
              {demoTrackNote.minimumGrade} 이상으로 이수해야 해요.
            </p>
          </aside>
        )}
      </div>
      <footer className="question-actions">
        <div className="mb-3 rounded-2xl bg-soft px-4 py-3 compact:mb-2 compact:py-1.5">
          <div className="flex items-center justify-between gap-1">
            <strong aria-live="polite" className="text-[15px]/[22px]">
              선택한 트랙 <span className="ml-1">{selected.length}</span> / 2
            </strong>
            {complete && (
              <button
                className="flex min-h-11 items-center gap-1 text-sm font-medium text-brand"
                onClick={() => updateDraft({ tracks: [...selected].reverse() })}
              >
                <ArrowUpDown size={16} aria-hidden /> 순서 바꾸기
              </button>
            )}
          </div>
          <div
            className="mt-1 flex flex-wrap gap-x-4 text-sm/[21px] font-medium text-sub compact:mt-0"
            aria-live="polite"
          >
            {selected.length ? (
              <>
                <span>1트랙 {selected[0]}</span>
                <span>2트랙 {selected[1] ?? '선택 전'}</span>
              </>
            ) : (
              <p className="text-[13px]/5 text-muted">먼저 선택한 트랙이 1트랙이 돼요.</p>
            )}
          </div>
        </div>
        <button className="primary" disabled={!complete} onClick={() => onFinish(selected)}>
          {complete ? '이 조합으로 내 로드맵 만들기' : 2 - selected.length + '개 더 선택해 주세요'}
        </button>
      </footer>
    </>
  )
}

function Interests({
  keywords,
  onChange,
  next,
}: {
  keywords: string[]
  onChange: (keywords: string[]) => void
  next: () => void
}) {
  const full = keywords.length === 3
  return (
    <>
      <div className="question-body pt-3 pb-5 compact:py-1">
        <h1 className="page-title">어떤 분야에 관심 있나요?</h1>
        <p className="mt-2 text-[15px]/[23px] text-muted">
          관심 있는 키워드를 3개까지 골라 주세요.
        </p>
        <div className="mt-[30px] mb-4 flex items-center justify-between compact:mt-4 compact:mb-2">
          <h2 className="font-bold">관심 분야</h2>
          <span aria-live="polite" className="text-sm font-medium text-brand">
            {keywords.length} / 3
          </span>
        </div>
        <div className="grid grid-cols-3 gap-x-[7px] gap-y-2.5">
          {Object.keys(interests).map((keyword) => {
            const active = keywords.includes(keyword)
            return (
              <button
                key={keyword}
                aria-pressed={active}
                disabled={!active && full}
                className="flex min-h-11 items-center justify-center gap-1 rounded-[14px] bg-soft text-sm font-medium text-sub disabled:text-muted aria-pressed:bg-pale aria-pressed:text-brand"
                onClick={() => onChange(toggleChoice(keywords, keyword, 3))}
              >
                {active && <Check size={16} aria-hidden />}
                {keyword}
              </button>
            )
          })}
        </div>
        <aside className="mt-[30px] rounded-[22px] bg-pale px-[18px] py-5 compact:mt-4 compact:py-3">
          <h2 className="flex items-center gap-2.5 font-bold text-deep">
            <Sparkles className="size-10 rounded-xl bg-lavender p-[9px] text-purple" aria-hidden />
            이렇게 추천해요
          </h2>
          <p className="mt-2 text-[15px]/[23px] text-sub">
            {full
              ? '3개를 모두 골랐어요. 다른 키워드를 고르려면 선택한 키워드를 다시 눌러 해제해 주세요.'
              : '선택한 관심 분야가 두 트랙과 어떻게 이어지는지 보여드려요. 최대 3개까지 고를 수 있어요.'}
          </p>
        </aside>
      </div>
      <footer className="question-actions">
        <button className="primary" disabled={!keywords.length} onClick={next}>
          내게 맞는 트랙 보기
        </button>
      </footer>
    </>
  )
}

function Recommendation({
  keywords,
  direct,
  onFinish,
}: {
  keywords: string[]
  direct: () => void
  onFinish: OnboardingProps['onFinish']
}) {
  return (
    <>
      <div className="question-body gap-3.5 pt-2 pb-5">
        <h1 className="page-title text-balance">고른 키워드와의 연관성을 확인해 보세요</h1>
        <section className="space-y-2.5 rounded-[22px] bg-white px-[18px] py-5 ring-2 ring-brand ring-inset">
          <div className="flex items-center gap-2.5 border-b border-line pb-2.5">
            <Layers
              className="size-10 shrink-0 rounded-xl bg-pale p-[9px] text-brand"
              aria-hidden
            />
            <div>
              <h2 className="text-lg/[26px] font-bold">{demoTracks.join(' + ')}</h2>
              <p className="mt-1 text-[13px]/5 font-medium text-brand">
                선택 키워드 {keywords.length}개
              </p>
            </div>
          </div>
          {keywords.map((word) => (
            <p key={word} className="text-sm/[21px] font-medium text-sub">
              {word} → {interests[word]}
            </p>
          ))}
        </section>
        <section className="panel space-y-2 text-[15px]/[22px]">
          <h2 className="font-bold">참고할 만한 다른 조합</h2>
          <div className="border-t border-line pt-2">
            <strong>지식정보문화 + 문학문화콘텐츠</strong>
            <p className="mt-1 text-[13px]/5 font-medium text-muted">
              도서관의 문화 프로그램을 기획하고 싶다면
            </p>
          </div>
          <div className="border-t border-line pt-2">
            <strong>빅데이터 + 문학문화콘텐츠</strong>
            <p className="mt-1 text-[13px]/5 font-medium text-muted">
              콘텐츠 이용 데이터를 분석하고 싶다면
            </p>
          </div>
        </section>
      </div>
      <footer className="question-actions">
        <button className="mb-2 min-h-11 w-full text-[15px] font-bold text-sub" onClick={direct}>
          트랙 직접 고르기
        </button>
        <button className="primary" onClick={() => onFinish(demoTracks)}>
          이 조합으로 내 로드맵 만들기
        </button>
      </footer>
    </>
  )
}
