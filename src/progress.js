const STORAGE_KEY = 'estudos-ia-progresso-v1'

const empty = () => ({ studied: [] })

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty()
    const parsed = JSON.parse(raw)
    return { studied: Array.isArray(parsed.studied) ? parsed.studied : [] }
  } catch {
    return empty()
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    return
  }
}

export function rewardsFor(subjects, studied) {
  const total = studied.length
  const materiaCompleta = subjects.some(subject =>
    subject.topics.length > 0 && subject.topics.every(topic => studied.includes(topic.id))
  )

  return [
    {
      id: 'beijos',
      emoji: '💋',
      title: 'Beijos',
      goal: 'Estude 1 tópico',
      progress: Math.min(total, 1),
      target: 1,
      unlocked: total >= 1,
      message: 'O primeiro passo já valeu um beijo. Você começou — e isso é tudo.'
    },
    {
      id: 'abraços',
      emoji: '🤍',
      title: 'Abraços',
      goal: 'Estude 3 tópicos',
      progress: Math.min(total, 3),
      target: 3,
      unlocked: total >= 3,
      message: 'Três passos firmes. Um abraço apertado, bem quieto, só pra você.'
    },
    {
      id: 'conchinha',
      emoji: '🌙',
      title: 'Conchinha',
      goal: 'Conclua uma matéria inteira',
      progress: materiaCompleta ? 1 : Math.min(total, 6),
      target: materiaCompleta ? 1 : 6,
      unlocked: materiaCompleta || total >= 6,
      message: 'Você cuidou de uma matéria do começo ao fim. Vem a conchinha, sem pressa.'
    }
  ]
}
