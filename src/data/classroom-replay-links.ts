export const reviewCourseIds = {
  graphics: 'graphics',
  database: 'database',
  software: 'software-engineering',
  image: 'image',
  'machine-learning': 'machine-learning',
}

export function replayLessonId(lesson: { date: string; start: string }) {
  return `replay-${lesson.date}-${lesson.start.replace(':', '')}`
}
