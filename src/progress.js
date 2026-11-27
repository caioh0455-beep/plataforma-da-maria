const STORAGE_KEY = 'estudos-ia-progresso-v1'

const LEVELS = [
  { min: 0, name: 'Primeiros passos', emoji: '🌱' },
  { min: 3, name: 'Aprendiz curiosa', emoji: '📚' },
  { min: 8, name: 'Focada e forte', emoji: '💪' },
  { min: 15, name: 'Estrela brilhante', emoji: '⭐' },
  { min: 25, name: 'Campeã dos estudos', emoji: '🏆' }
]

const REWARDS = [
  {
    id: 'beijos',
    emoji: '💋',
    title: 'Beijos',
    group: 'Carinhos',
    goal: 'Estude 1 tópico',
    metric: 'total',
    target: 1,
    message: 'O primeiro passo já valeu um beijo. Você começou — e isso é tudo.'
  },
  {
    id: 'abracos',
    emoji: '🤍',
    title: 'Abraços',
    group: 'Carinhos',
    goal: 'Estude 3 tópicos',
    metric: 'total',
    target: 3,
    message: 'Três passos firmes. Um abraço apertado, bem quieto, só pra você.'
  },
  {
    id: 'conchinha',
    emoji: '🌙',
    title: 'Conchinha',
    group: 'Carinhos',
    goal: 'Estude 6 tópicos',
    metric: 'total',
    target: 6,
    message: 'Seis tópicos e muita dedicação. Vem a conchinha, sem pressa.'
  },
  {
    id: 'chocolate',
    emoji: '🍫',
    title: 'Chocolate quente',
    group: 'Mimos',
    goal: 'Estude 10 tópicos',
    metric: 'total',
    target: 10,
    message: 'Dez tópicos! Um chocolate quente caprichado é seu.'
  },
  {
    id: 'desenho',
    emoji: '🎨',
    title: 'Desenho junto',
    group: 'Mimos',
    goal: 'Estude 15 tópicos',
    metric: 'total',
    target: 15,
    message: 'Quinze tópicos merecem uma tarde de desenho com a tutora.'
  },
  {
    id: 'playlist',
    emoji: '🎵',
    title: 'Playlist especial',
    group: 'Mimos',
    goal: 'Estude 20 tópicos',
    metric: 'total',
    target: 20,
    message: 'Vinte tópicos! A playlist favorita toma conta da tarde.'
  },
  {
    id: 'sequencia3',
    emoji: '🔥',
    title: 'Sequência de 3 dias',
    group: 'Constância',
    goal: 'Estude 3 dias seguidos',
    metric: 'streak',
    target: 3,
    message: 'Três dias seguidos! Você está criando um hábito lindo.'
  },
  {
    id: 'sequencia7',
    emoji: '🌈',
    title: 'Sequência de 7 dias',
    group: 'Constância',
    goal: 'Estude 7 dias seguidos',
    metric: 'streak',
    target: 7,
    message: 'Uma semana inteira! Olha que costume poderoso você construiu.'
  },
  {
    id: 'materia',
    emoji: '📗',
    title: 'Matéria completa',
    group: 'Conquistas',
    goal: 'Termine uma matéria inteira',
    metric: 'complete',
    target: 1,
    message: 'Você cuidou de uma matéria do começo ao fim. Isso é dedicação de verdade.'
  },
  {
    id: 'campea',
    emoji: '👑',
    title: 'Campeã dos estudos',
    group: 'Conquistas',
    goal: 'Estude 30 tópicos',
    metric: 'total',
    target: 30,
    message: 'Trinta tópicos! A coroa é sua, campeã.'
  }
]

const dateKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const empty = () => ({ studied: [], history: [] })

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return empty()
    const parsed = JSON.parse(raw)
    return {
      studied: Array.isArray(parsed.studied) ? parsed.studied : [],
      history: Array.isArray(parsed.history) ? parsed.history : []
    }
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

export function markProgress(progress, topicId) {
  const day = dateKey(new Date())
  const studied = topicId && !progress.studied.includes(topicId)
    ? [...progress.studied, topicId]
    : progress.studied
  const history = progress.history.includes(day) ? progress.history : [...progress.history, day].slice(-120)
  return { studied, history }
}

function streakFor(history) {
  if (!history.length) return 0
  const days = [...new Set(history)].sort()
  const last = days[days.length - 1]
  const now = new Date()
  const today = dateKey(now)
  const yesterday = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  if (last !== today && last !== yesterday) return 0

  const cursor = new Date(`${last}T12:00:00`)
  let streak = 0
  while (days.includes(dateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function progressStats(subjects, progress) {
  const studied = Array.isArray(progress.studied) ? progress.studied : []
  const history = Array.isArray(progress.history) ? progress.history : []
  const total = studied.length
  const totalTopics = subjects.reduce((sum, subject) => sum + subject.topics.length, 0)
  const complete = subjects.filter(subject =>
    subject.topics.length > 0 && subject.topics.every(topic => studied.includes(topic.id))
  ).length
  const levelIndex = LEVELS.reduce((index, level, i) => (total >= level.min ? i : index), 0)
  const level = LEVELS[levelIndex]
  const nextLevel = LEVELS[levelIndex + 1] || null

  return {
    total,
    totalTopics,
    complete,
    streak: streakFor(history),
    days: history.length,
    percent: totalTopics ? Math.round((Math.min(total, totalTopics) / totalTopics) * 100) : 0,
    level,
    nextLevel,
    levelProgress: nextLevel ? Math.min(1, (total - level.min) / (nextLevel.min - level.min)) : 1
  }
}

export function rewardsFor(subjects, progress) {
  const stats = progressStats(subjects, progress)
  const metrics = { total: stats.total, streak: stats.streak, complete: stats.complete }
  return REWARDS.map(reward => {
    const value = Math.min(metrics[reward.metric], reward.target)
    return {
      ...reward,
      progress: value,
      unlocked: metrics[reward.metric] >= reward.target
    }
  })
}
