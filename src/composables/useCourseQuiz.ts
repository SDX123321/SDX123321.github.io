import { ref, type Ref } from 'vue'

export interface WrongAnswer {
  page: string
  question: string
  userAnswer: string
  correctAnswer: string
  time: number
}

const INLINE_QUIZ_COURSES = new Set([
  'software-engineering',
  'image',
  'graphics',
  'database',
  'marxism',
])

export function useCourseQuiz(
  courseId: Ref<string | undefined>,
  courseName: Ref<string | undefined>,
) {
  const wrongAnswers = ref<WrongAnswer[]>(loadWrongAnswers())

  function restore(root: HTMLElement | null) {
    if (!root || !courseId.value) return
    try {
      const saved = JSON.parse(
        localStorage.getItem(`quiz_progress_${courseId.value}`) || '{}',
      ) as Record<number, string>
      root.querySelectorAll<HTMLElement>('.quiz-container').forEach((box, index) => {
        const value = saved[index]
        if (value === undefined) return
        const radio = box.querySelector<HTMLInputElement>(`input[value="${CSS.escape(value)}"]`)
        if (radio) radio.checked = true
      })
    } catch {
      /* ignore corrupted storage */
    }
  }

  function saveSelections(root: HTMLElement | null) {
    if (!root || !courseId.value) return
    const answers: Record<number, string> = {}
    root.querySelectorAll<HTMLElement>('.quiz-container').forEach((box, index) => {
      const sel = box.querySelector<HTMLInputElement>('input:checked')
      if (sel) answers[index] = sel.value
    })
    try {
      localStorage.setItem(`quiz_progress_${courseId.value}`, JSON.stringify(answers))
    } catch {
      /* storage quota */
    }
  }

  function checkFill(button: HTMLElement) {
    const container = button.closest<HTMLElement>('.quiz-container')
    const input = container?.querySelector<HTMLInputElement>('.fill-input')
    const result = container?.querySelector<HTMLElement>('.quiz-result')
    const answer = container?.querySelector<HTMLElement>('.fill-answer')
    if (!input || !result || !answer) return
    if (!input.value.trim()) {
      result.textContent = '请先填写答案'
      result.className = 'quiz-result quiz-wrong'
      return
    }
    answer.style.display = 'block'
    result.textContent = '已显示参考答案，请自行对照'
    result.className = 'quiz-result quiz-correct'
  }

  function toggleEssayAnswer(button: HTMLElement) {
    const answer = button
      .closest<HTMLElement>('.quiz-container')
      ?.querySelector<HTMLElement>('.essay-answer')
    if (!answer) return
    const willShow = answer.style.display === 'none' || getComputedStyle(answer).display === 'none'
    answer.style.display = willShow ? 'block' : 'none'
    button.textContent = willShow ? '隐藏参考答案' : '查看参考答案'
  }

  function checkQuiz(button: HTMLElement) {
    const container = button.closest<HTMLElement>('.quiz-container') ?? button.parentElement
    if (!container) return
    const result = container.querySelector<HTMLElement>('.quiz-result')
    const selected = container.querySelector<HTMLInputElement>('input:checked')
    if (!result) return
    if (!selected) {
      result.textContent = '请先选择一个答案'
      result.className = 'quiz-result quiz-wrong'
      result.style.display = 'block'
      return
    }
    const correct = Number(container.dataset.correct)
    const chosen = Number(selected.value)
    const labels = container.querySelectorAll('label')
    const isCorrect = chosen === correct
    const explain = container.dataset.explain?.trim()
    const verdict = isCorrect
      ? '回答正确'
      : `再想一想，正确答案是 ${labels[correct]?.textContent?.trim() ?? ''}`
    result.textContent = explain ? `${verdict}。解析：${explain}` : verdict
    result.className = `quiz-result ${isCorrect ? 'quiz-correct' : 'quiz-wrong'}`
    result.style.display = 'block'
    saveSelections(button.getRootNode() as HTMLElement)

    if (!isCorrect) {
      const question =
        container.querySelector<HTMLElement>('.quiz-q')?.textContent?.trim() ?? '课程自测题'
      wrongAnswers.value = [
        ...wrongAnswers.value,
        {
          page: courseName.value ?? document.title,
          question,
          userAnswer: labels[chosen]?.textContent?.trim() ?? '',
          correctAnswer: labels[correct]?.textContent?.trim() ?? '',
          time: Date.now(),
        },
      ]
      try {
        localStorage.setItem('wrong_answers', JSON.stringify(wrongAnswers.value))
      } catch {
        /* storage quota */
      }
    }
  }

  function handleQuizButton(event: MouseEvent): boolean {
    const button = (event.target as HTMLElement).closest<HTMLElement>('.quiz-btn')
    const container = button?.closest<HTMLElement>('.quiz-container')
    if (!button || !container) return false
    const inline = button.getAttribute('data-action-hint')
    const knownInline = inline && /^(checkQuiz|checkFill|toggleAnswer)$/.test(inline)

    if (INLINE_QUIZ_COURSES.has(courseId.value ?? '') && (!inline || knownInline)) {
      event.preventDefault()
      event.stopPropagation()
    }
    if (inline === 'checkFill' || container.dataset.type === 'fill') checkFill(button)
    else if (inline === 'toggleAnswer' || container.dataset.type === 'essay')
      toggleEssayAnswer(button)
    else if (container.dataset.correct !== undefined) checkQuiz(button)
    else return false
    return true
  }

  function clearWrongAnswers() {
    wrongAnswers.value = []
    try {
      localStorage.setItem('wrong_answers', '[]')
    } catch {
      /* ignore */
    }
  }

  return {
    wrongAnswers,
    restore,
    saveSelections,
    checkFill,
    toggleEssayAnswer,
    checkQuiz,
    handleQuizButton,
    clearWrongAnswers,
  }
}

function loadWrongAnswers(): WrongAnswer[] {
  try {
    const value = JSON.parse(localStorage.getItem('wrong_answers') || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}
