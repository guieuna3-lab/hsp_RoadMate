import { useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Info,
  Layers,
  Plus,
  Route,
  Search,
  Sparkles,
} from 'lucide-react'
import {
  collegeFilters,
  demoTrackNote,
  keywords as keywordOptions,
  recommendCombos,
  toggleChoice,
  tracks,
  type ComboScore,
  type Draft,
} from '../data/onboarding'
import { TermSheet } from '../components/TermSheet'
import { demoTracks, termLabel } from '../data/plan'
import { getCourse } from '../data/roadmate'

type OnboardingProps = {
  draft: Draft
  updateDraft: (changes: Partial<Draft>) => void
  onFinish: (tracks: string[]) => void
  // 이미 만든 계획이 있을 때 학기를 바꾸면 사라지는 이수 기록을 안내한다.
  termWarning: (term: string) => string | undefined
}

export function Onboarding({ draft, updateDraft, onFinish, termWarning }: OnboardingProps) {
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
      className={`onboarding flex flex-col bg-canvas ${step === 'start' ? '' : 'font-noto'}`}
    >
      <header className="flex min-h-[62px] shrink-0 items-center gap-1 border-b border-line pr-5 pl-2 font-noto compact:min-h-[52px]">
        <button className="grid size-11 place-items-center" aria-label="뒤로" onClick={back}>
          <ChevronLeft size={22} aria-hidden />
        </button>
        {step === 'tracks' && <strong>희망 트랙</strong>}
        {step === 'result' ? (
          <strong>트랙 추천</strong>
        ) : (
          <span className="ml-auto text-sm font-medium text-brand">
            {step === 'start' ? 1 : 2} / 2
          </span>
        )}
      </header>
      {step === 'start' && (
        <div className="question-body pt-2.5 pb-6">
          <StepChoice
            studentTerm={draft.studentTerm}
            onTermChange={(studentTerm) => updateDraft({ studentTerm })}
            termWarning={termWarning}
            pick={go}
          />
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
  onTermChange,
  termWarning,
  pick,
}: {
  studentTerm: string
  onTermChange: (term: string) => void
  termWarning: (term: string) => string | undefined
  pick: (choice: 'tracks' | 'interests') => void
}) {
  const [choosing, setChoosing] = useState(false)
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
      <p className="mt-2 text-[15px]/[23px] tracking-[-0.5px] text-muted max-[350px]:text-sm">
        지금 학기를 기준으로 다음 학기부터 계획을 세워요.
      </p>
      <section className="relative my-7 flex flex-col gap-2 rounded-[13px] bg-brand p-5 text-sm/[21px] font-medium text-pale before:absolute before:top-2/3 before:left-0 before:size-3.5 before:-translate-x-1/2 before:-translate-y-1/2 before:rounded-full before:bg-canvas after:absolute after:top-2/3 after:right-0 after:size-3.5 after:translate-x-1/2 after:-translate-y-1/2 after:rounded-full after:bg-canvas compact:my-4">
        <h2 className="font-semibold">현재 학기</h2>
        <p className="font-display text-[27px]/[39px] font-extrabold tracking-[-0.9px] text-white">
          {termLabel(studentTerm)}
        </p>
        <button
          type="button"
          aria-haspopup="dialog"
          className="-my-1 flex min-h-11 w-fit items-center gap-1 rounded-xl bg-white/15 px-3 text-sm font-semibold text-white"
          onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            setChoosing(true)
          }}
        >
          학기 변경 <ChevronDown size={16} aria-hidden />
        </button>
        <p>이수한 과목은 로드맵을 만든 뒤에 등록할 수 있어요.</p>
        <span className="absolute top-4 right-0 grid h-[68px] w-[33%] place-items-center border-l border-dashed border-white/40">
          <Route size={35} aria-hidden />
        </span>
      </section>
      <h2 className="text-[19px]/[26px] font-bold tracking-tight">희망 트랙을 정했나요?</h2>
      {options.map(({ key, title, detail, icon: Icon }) => (
        <button
          key={key}
          onClick={() => pick(key)}
          className={`mt-3 flex items-center gap-3.5 rounded-[13px] px-4 py-[18px] text-left compact:py-3 ${key === 'tracks' ? 'bg-pale text-brand' : 'bg-lavender text-purple'}`}
        >
          <Icon
            className={`size-10 shrink-0 rounded-full p-[9px] text-white ${key === 'tracks' ? 'bg-brand' : 'bg-purple'}`}
          />
          <span className="min-w-0 flex-1">
            <strong className="text-[17px]/6 tracking-tight text-ink">{title}</strong>
            <span className="mt-1 block text-sm/5 font-medium text-sub max-[350px]:text-[13px]">
              {detail}
            </span>
          </span>
          <ChevronRight size={18} className="shrink-0" aria-hidden />
        </button>
      ))}
      {choosing && (
        <TermSheet
          value={studentTerm}
          warning={termWarning}
          onClose={() => setChoosing(false)}
          onConfirm={(term) => {
            onTermChange(term)
            setChoosing(false)
          }}
        />
      )}
    </>
  )
}

const collegeColors = {
  인문예술: { accent: 'bg-brand', card: 'bg-pale ring-brand' },
  IT공과: { accent: 'bg-ocean', card: 'bg-mint ring-ocean' },
  창의융합: { accent: 'bg-purple', card: 'bg-lavender ring-purple' },
}

function TrackPicker({ draft, updateDraft, onFinish }: Omit<OnboardingProps, 'termWarning'>) {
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
            const active = label === '전체' ? 'bg-brand' : collegeColors[label].accent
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
                className={`flex min-h-20 items-center justify-between gap-2 rounded-[18px] px-4 py-3 text-left ring-inset disabled:opacity-60 compact:min-h-16 compact:py-2 ${order ? color.card + ' ring-[1.5px]' : 'bg-white ring ring-line'}`}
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
        <aside className="mt-4 flex items-center gap-2.5 rounded-xl bg-cream p-3.5 text-sm/[21px] font-medium text-orange">
          <Info size={18} className="shrink-0" aria-hidden />
          <p>
            {demoTrackNote.track}트랙은 {getCourse(demoTrackNote.courseId).name}을<br />
            {demoTrackNote.minimumGrade} 이상으로 이수해야 해요.
          </p>
        </aside>
      </div>
      <footer className="question-actions border-0 pb-6 compact:pb-3">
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
                <span>1트랙 · {selected[0]}</span>
                <span>2트랙 · {selected[1] ?? '선택 전'}</span>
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
          {keywordOptions.map((keyword) => {
            const active = keywords.includes(keyword)
            return (
              <button
                key={keyword}
                aria-pressed={active}
                disabled={!active && full}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-soft px-0.5 text-sm font-medium text-sub disabled:text-muted aria-pressed:bg-pale aria-pressed:text-brand"
                onClick={() => onChange(toggleChoice(keywords, keyword, 3))}
              >
                {active && <Check size={16} aria-hidden />}
                {keyword}
              </button>
            )
          })}
        </div>
        <aside className="mt-[30px] rounded-[14px] bg-lavender px-[18px] py-5 compact:mt-4 compact:py-3">
          <h2 className="flex items-center gap-2.5 font-bold">
            <Sparkles className="size-10 rounded-full bg-purple p-[9px] text-white" aria-hidden />
            이렇게 추천해요
          </h2>
          <p className="mt-2 text-[15px]/[23px] text-sub">
            {full
              ? '3개를 모두 골랐어요. 다른 키워드를 고르려면 선택한 키워드를 다시 눌러 해제해 주세요.'
              : '고른 키워드가 가장 많이 이어지는 두 트랙 조합을 찾아 드려요. 최대 3개까지 고를 수 있어요.'}
          </p>
        </aside>
      </div>
      <footer className="question-actions border-0 pb-6 compact:pb-3">
        <button className="primary" disabled={!keywords.length} onClick={next}>
          내게 맞는 트랙 보기
        </button>
      </footer>
    </>
  )
}

function comboName(combo: ComboScore) {
  return combo.tracks.join(' + ')
}

// 조합의 두 트랙에 실제로 연결된 키워드만 보여 주고, 연결이 없는 트랙은 없다고 적는다.
function ComboMatches({ combo }: { combo: ComboScore }) {
  return (
    <dl className="space-y-2">
      {combo.byTrack.map(({ track, matches }) => (
        <div key={track}>
          <dt className="flex justify-between gap-2 text-sm/[21px] font-bold">
            {track + ' '}
            <span className={matches.length ? 'text-brand' : 'text-muted'}>
              {matches.length}개 연결
            </span>
          </dt>
          {matches.length ? (
            matches.map(({ keyword, reason }) => (
              <dd key={keyword} className="text-sm/[21px] font-medium text-sub">
                {keyword} → {reason}
              </dd>
            ))
          ) : (
            <dd className="text-sm/[21px] font-medium text-muted">
              고른 키워드와 연결된 분야가 없어요
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}

function ComboHeading({ combo, note }: { combo: ComboScore; note: string }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-line pb-2.5">
      <Layers className="size-10 shrink-0 rounded-xl bg-pale p-[9px] text-brand" aria-hidden />
      <div>
        <h2 className="text-lg/[26px] font-bold">{comboName(combo)}</h2>
        <p className="mt-1 text-[13px]/5 font-medium text-brand">
          {note} · 연결 점수 {combo.score}점
        </p>
      </div>
    </div>
  )
}

function PlayableCombo({
  combo,
  label,
  note = label,
}: {
  combo: ComboScore
  label: string
  note?: string
}) {
  return (
    <section
      aria-label={label}
      className="space-y-2.5 rounded-[22px] border-[1.5px] border-brand bg-white px-[18px] py-5"
    >
      <ComboHeading combo={combo} note={note} />
      <ComboMatches combo={combo} />
    </section>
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
  const { best, playable, others } = recommendCombos(keywords)
  // 두 트랙 모두 고른 키워드와 이어질 때만 다른 조합으로 권한다.
  const suggestions = others.filter((combo) => combo.byTrack.every((row) => row.matches.length))
  return (
    <>
      <div className="question-body gap-3.5 pt-2 pb-5">
        <h1 className="page-title">
          고른 키워드와의 연관성을
          <br />
          확인해 보세요
        </h1>
        {best.available ? (
          <PlayableCombo combo={best} label="가장 잘 맞는 조합" />
        ) : (
          <>
            {/* 문학문화콘텐츠는 과목 데이터가 없어 고를 수 없다. 버튼 없이 흐린 안내로만 보여 준다. */}
            <section
              aria-label="가장 잘 맞지만 시연 준비 중"
              className="space-y-2.5 rounded-[22px] border-[1.5px] border-dashed border-line px-[18px] py-5"
            >
              <p className="pill w-fit bg-soft text-sub">가장 잘 맞지만 시연 준비 중</p>
              <div className="space-y-2.5 opacity-60">
                <ComboHeading combo={best} note="가장 잘 맞는 조합" />
                <ComboMatches combo={best} />
              </div>
              <p className="text-[13px]/5 font-medium text-sub">
                문학문화콘텐츠 과목 자료가 준비되면 고를 수 있어요.
              </p>
            </section>
            <h2 className="mt-2 text-lg/[26px] font-bold">지금 체험할 수 있는 조합</h2>
            <PlayableCombo
              combo={playable}
              label="지금 체험할 수 있는 조합"
              note="이 조합으로 만들어요"
            />
          </>
        )}
        {suggestions.length > 0 && (
          <>
            <h2 className="text-lg/[26px] font-bold">이런 조합은 어때요?</h2>
            {/* 문학문화콘텐츠 과목 데이터가 없어 고를 수 없다. 카드·버튼처럼 보이지 않게 흐린 목록으로 둔다. */}
            <ul
              aria-label="시연 준비 중인 조합"
              className="divide-y divide-line border-y border-line"
            >
              {suggestions.map((combo) => (
                <li key={comboName(combo)} className="py-2.5 opacity-60">
                  <strong>{comboName(combo)}</strong>
                  <p className="mt-0.5 text-[13px]/5 font-medium text-sub">
                    {combo.score}점 ·{' '}
                    {combo.byTrack
                      .map(
                        ({ track, matches }) =>
                          track + '(' + matches.map((row) => row.keyword).join('·') + ')',
                      )
                      .join(' + ')}{' '}
                    · 시연 준비 중
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <footer className="question-actions border-0 pb-6 compact:pb-3">
        <button className="mb-2 min-h-11 w-full text-[15px] font-bold text-sub" onClick={direct}>
          트랙 직접 고르기
        </button>
        <button className="primary" onClick={() => onFinish(demoTracks)}>
          임시 로드맵 만들기
        </button>
      </footer>
    </>
  )
}
