import { useLayoutEffect, useState } from 'react'
import { Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Layout } from './components/Layout'
import { StorageNotice } from './components/StorageNotice'
import { termLabel } from './data/plan'
import { NotFound } from './pages/NotFound'
import { Welcome } from './pages/Welcome'
import { Onboarding } from './pages/Onboarding'
import { Roadmap } from './pages/Roadmap'
import { Seniors } from './pages/Seniors'
import { SeniorDetail } from './pages/SeniorDetail'
import { SeniorImport } from './pages/SeniorImport'
import { Timetable } from './pages/Timetable'
import { Credits, Profile } from './pages/Student'
import { SemesterPlans } from './pages/SemesterPlans'
import { PlanManager, GoalEditor } from './pages/PlanEditor'
import { CreditSearch, CreditRecord, CreditDetails, PdfPreview } from './pages/CreditDetails'
import { ImportResultPage } from './pages/ImportResultPage'
import { CourseTiming } from './pages/CourseTiming'
import { usePlan, type StorageStatus } from './usePlan'
import { CoursePicker } from './pages/CoursePicker'
import { CourseMove } from './pages/CourseMove'
import { ActivityEditor } from './pages/ActivityEditor'
import { readView, saveView, viewKey } from './viewHistory'

export default function App() {
  const plan = usePlan()
  const navigate = useNavigate()
  const location = useLocation()
  const { pathname } = location
  const key = viewKey(location)
  const navigation = useNavigationType()
  // 닫은 안내는 같은 저장 상태가 이어지는 동안 탭 안팎 화면에서 다시 띄우지 않는다.
  const [dismissedStorage, setDismissedStorage] = useState<StorageStatus>()

  useLayoutEffect(() => {
    document.getElementById('root')?.scrollTo(0, 0)
    const main = document.querySelector('main')
    if (!main) return
    // 뒤로 이동하면 탐색 위치를 복원하고 질문은 항상 처음부터 보여준다.
    const preserve = pathname.startsWith('/roadmap') || pathname.endsWith('/import')
    const restored = navigation === 'POP' && pathname !== '/start' ? readView(key)?.top : undefined
    if (!preserve || navigation !== 'REPLACE') {
      main.scrollTop = restored ?? 0
    }
    // 새로고침 뒤 한글 웹폰트가 로드되면 줄바꿈과 스크롤 가능한 높이가 달라진다.
    let restoring = !!restored
    let top = restored ?? main.scrollTop
    function cancelRestore() {
      restoring = false
    }
    if (restored) {
      void main.scrollHeight
      document.fonts.ready.then(() => {
        if (!restoring) return
        main.scrollTop = restored
        top = main.scrollTop
        cancelRestore()
      })
    }
    function remember() {
      if (!restoring) top = main?.scrollTop ?? 0
    }
    function persist() {
      saveView(key, { top })
    }
    main.addEventListener('scroll', remember)
    main.addEventListener('pointerdown', cancelRestore)
    main.addEventListener('wheel', cancelRestore)
    window.addEventListener('pagehide', persist)
    return () => {
      cancelRestore()
      persist()
      main.removeEventListener('scroll', remember)
      main.removeEventListener('pointerdown', cancelRestore)
      main.removeEventListener('wheel', cancelRestore)
      window.removeEventListener('pagehide', persist)
    }
  }, [pathname, key, navigation])

  function finish(tracks: string[]) {
    plan.confirmTracks(tracks)
    navigate('/roadmap', { replace: true })
  }

  const inTabs = [
    '/roadmap',
    '/roadmap/semesters',
    '/timetable',
    '/credits',
    '/seniors',
    '/profile',
  ].includes(pathname)
  const storage = plan.storage
  const storageNotice = storage !== 'saved' && dismissedStorage !== storage && (
    <StorageNotice
      status={storage}
      onReplace={plan.replaceUnreadableStorage}
      onDismiss={() => setDismissedStorage(storage)}
    />
  )
  const toast = plan.notice && (
    <div
      role="status"
      className="mx-4 my-2 flex min-h-12 shrink-0 items-center justify-between gap-2 rounded-2xl bg-ink px-4 py-1 text-sm font-semibold text-white"
    >
      <span>{plan.notice.message}</span>
      {plan.notice.removed && (
        <button
          onClick={plan.undoDelete}
          className="min-h-11 shrink-0 px-1 text-sm font-bold text-sky-200"
        >
          실행 취소
        </button>
      )}
    </div>
  )
  const feedback = (storageNotice || toast) && (
    <>
      {storageNotice}
      {toast}
    </>
  )
  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        <ErrorBoundary resetKey={location.key} persisted={storage === 'saved'}>
          <Routes>
            <Route path="/" element={<Welcome studentTerm={plan.studentTerm} />} />
            <Route
              path="/start"
              element={
                <Onboarding
                  draft={plan.draft}
                  updateDraft={plan.updateDraft}
                  termWarning={(term) => {
                    const count = plan.recordsAfter(term).length
                    return count
                      ? `${termLabel(term)} 이후의 이수 기록 ${count}과목은 트랙을 확정하면 삭제돼요.`
                      : undefined
                  }}
                  onFinish={finish}
                />
              }
            />
            <Route path="/seniors/:seniorId" element={<SeniorDetail />} />
            <Route path="/seniors/:seniorId/import" element={<SeniorImport plan={plan} />} />
            <Route path="/imports/:receiptId" element={<ImportResultPage plan={plan} />} />
            <Route path="/courses/RM011" element={<CourseTiming plan={plan} />} />
            <Route path="/roadmap/courses" element={<CoursePicker plan={plan} />} />
            <Route path="/roadmap/move/:itemId" element={<CourseMove plan={plan} />} />
            <Route path="/roadmap/activity/:itemId?" element={<ActivityEditor plan={plan} />} />
            <Route path="/roadmap/manage" element={<PlanManager plan={plan} />} />
            <Route path="/roadmap/goal" element={<GoalEditor plan={plan} />} />
            <Route path="/credits/search" element={<CreditSearch plan={plan} />} />
            <Route path="/credits/record/:courseId" element={<CreditRecord plan={plan} />} />
            <Route path="/credits/details" element={<CreditDetails plan={plan} />} />
            <Route path="/credits/preview" element={<PdfPreview plan={plan} />} />
            <Route element={<Layout feedback={feedback} />}>
              <Route path="/roadmap/semesters" element={<SemesterPlans plan={plan} />} />
              <Route path="/roadmap" element={<Roadmap plan={plan} />} />
              <Route path="/seniors" element={<Seniors plan={plan} />} />
              <Route path="/timetable" element={<Timetable plan={plan} />} />
              <Route path="/credits" element={<Credits plan={plan} />} />
              <Route path="/profile" element={<Profile plan={plan} />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </div>
      {!inTabs && feedback}
    </div>
  )
}
