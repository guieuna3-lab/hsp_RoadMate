import { earnedCredits, trackSummary } from './credits'
import type { PlannedActivity, PlannedCourse } from './personalization'
import { buildSemesters, termLabel, type PlanState } from './plan'
import { getCourse } from './roadmate'

// 대표 로드맵 문서(미리보기·PDF 저장)의 내용. 화면과 인쇄가 같은 값을 쓴다.
export function roadmapDocument(
  plan: PlanState,
  selected: PlannedCourse[],
  activities: PlannedActivity[],
) {
  const semesters = buildSemesters(selected, plan.tracks, plan.studentTerm)
    .map((row) => ({
      term: row.term,
      upcoming: row.isUpcoming,
      planned: row.planned,
      // 이수 기록은 아래 '실제 이수 학점'에만 반영하고 수강 계획 목록에는 넣지 않는다.
      courses: row.items
        .filter((item) => item.slotType === 'plan')
        .map((item) => getCourse(item.courseId).name),
      activities: activities.filter((item) => item.term === row.term).map((item) => item.name),
    }))
    .filter((row) => row.upcoming || row.planned > 0 || row.activities.length > 0)
  return {
    // 브라우저가 PDF 파일 이름으로 문서 제목을 쓴다. 예: 청사진_대표로드맵_1학년2학기
    fileName: '청사진_대표로드맵_' + termLabel(plan.studentTerm).replace(/\s/g, ''),
    basis: termLabel(plan.studentTerm),
    tracks: trackSummary(plan.tracks, selected).map(({ track, earned, planned, target }) => ({
      track,
      earned,
      planned,
      target,
    })),
    semesters,
    earned: earnedCredits(selected),
    goal: plan.goal,
    fiveYearPlan: plan.fiveYearPlan ?? '',
  }
}
