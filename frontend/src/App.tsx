import { useLayoutEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { Layout } from './components/Layout'
import { Welcome } from './pages/Welcome'
import { Onboarding } from './pages/Onboarding'
import { Roadmap } from './pages/Roadmap'
import { Seniors } from './pages/Seniors'
import { Timetable } from './pages/Timetable'
import { Credits, Profile } from './pages/Student'
import { usePlan } from './usePlan'

export default function App() {
  const plan = usePlan()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const question = pathname === '/start' ? search : ''

  useLayoutEffect(() => {
    document.getElementById('root')?.scrollTo(0, 0)
    document.querySelector('main')?.scrollTo(0, 0)
  }, [pathname, question])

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
      <Route element={<Layout />}>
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
