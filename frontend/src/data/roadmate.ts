import demo from './timetable.demo.json'

// 시연 전용 데이터다. 선배는 가상 인물이며 수업 요일과 시간은 예시다.
export const { studentTerm, initialCalendarTerm, terms, courses, seniors, placements } = demo

export type Course = (typeof courses)[number]
export type Senior = (typeof seniors)[number]
export type Placement = (typeof placements)[number]
export type Meeting = Placement['meetings'][number]

// 학수번호가 같은 과목이 있어 조회에는 별도의 과목 ID를 사용한다.
const coursesById = new Map(courses.map((course) => [course.id, course]))

export function getCourse(courseId: string): Course {
  const course = coursesById.get(courseId)
  if (!course) throw new Error(`등록되지 않은 과목 ID입니다. ${courseId}`)
  return course
}

// 같은 과목도 학기에 따라 다른 배치 ID를 가진다.
export const initialPlacements = placements.filter(
  (item) => item.initiallySelected && item.slotType === 'plan',
)
export const initialIds = initialPlacements.map((item) => item.id)
