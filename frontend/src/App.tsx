import { useLayoutEffect, useRef } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { Layout } from './components/Layout'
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
import { usePlan } from './usePlan'

export default function App() {
  const plan = usePlan()
  const navigate = useNavigate()
  const { pathname, key } = useLocation()
  const navigation = useNavigationType()
  const positions = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    document.getElementById('root')?.scrollTo(0, 0)
    const main = document.querySelector('main')
    if (!main) return
    // 뒤로 이동하면 탐색 위치를 복원하고 질문은 항상 처음부터 보여준다.
    const saved = positions.current
    const preserve = pathname.startsWith('/roadmap') || pathname.endsWith('/import')
    if (!preserve || navigation !== 'REPLACE') {
      main.scrollTop = navigation === 'POP' && pathname !== '/start' ? (saved.get(key) ?? 0) : 0
    }
    function remember() {
      if (saved.size >= 32 && !saved.has(key)) saved.delete(saved.keys().next().value ?? '')
      saved.set(key, main?.scrollTop ?? 0)
    }
    remember()
    main.addEventListener('scroll', remember)
    return () => main.removeEventListener('scroll', remember)
  }, [pathname, key, navigation])

  function finish(tracks: string[]) {
    plan.confirmTracks(tracks)
    navigate('/roadmap', { replace: true })
  }

  return (
    <Routes>
      <Route path="/" element={<Welcome studentTerm={plan.studentTerm} />} />
      <Route
        path="/start"
        element={
          <Onboarding
            draft={plan.draft}
            updateDraft={plan.updateDraft}
            studentTerm={plan.studentTerm}
            onFinish={finish}
          />
        }
      />
      <Route path="/seniors/:seniorId" element={<SeniorDetail />} />
      <Route path="/seniors/:seniorId/import" element={<SeniorImport plan={plan} />} />
      <Route path="/imports/:receiptId" element={<ImportResultPage plan={plan} />} />
      <Route path="/courses/RM011" element={<CourseTiming plan={plan} />} />
      <Route path="/roadmap/manage" element={<PlanManager plan={plan} />} />
      <Route path="/roadmap/goal" element={<GoalEditor plan={plan} />} />
      <Route path="/credits/search" element={<CreditSearch plan={plan} />} />
      <Route path="/credits/record/:courseId" element={<CreditRecord plan={plan} />} />
      <Route path="/credits/details" element={<CreditDetails plan={plan} />} />
      <Route path="/credits/preview" element={<PdfPreview plan={plan} />} />
      <Route element={<Layout />}>
        <Route path="/roadmap/semesters" element={<SemesterPlans plan={plan} />} />
        <Route path="/roadmap" element={<Roadmap plan={plan} />} />
        <Route path="/seniors" element={<Seniors plan={plan} />} />
        <Route path="/timetable" element={<Timetable plan={plan} />} />
        <Route path="/credits" element={<Credits plan={plan} />} />
        <Route path="/profile" element={<Profile plan={plan} />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
