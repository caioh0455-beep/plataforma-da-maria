import { useEffect, useRef, useState } from 'react'
import Sidebar from './components/Sidebar'
import SubjectView from './components/SubjectView'
import StudySession from './components/StudySession'
import Settings from './components/Settings'
import Carinhos from './components/Carinhos'
import { PlusIcon, SparklesIcon, SettingsIcon, BookIcon } from './components/Icons'
import { loadData, saveData, uid } from './storage'
import { loadProgress, saveProgress, markProgress, rewardsFor, progressStats } from './progress'
import { getStatus } from './api'

const COLORS = ['#D9C9F0', '#C6B0E8', '#B49BD6', '#E3D6F5', '#A98BC7', '#D2BBEA']

export default function App() {
  const [data, setData] = useState(loadData)
  const [status, setStatus] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [carinhosOpen, setCarinhosOpen] = useState(false)
  const [session, setSession] = useState(null)
  const [welcomeName, setWelcomeName] = useState('')
  const [progress, setProgress] = useState(loadProgress)
  const [toast, setToast] = useState(null)
  const [newRewardId, setNewRewardId] = useState(null)
  const previousUnlocked = useRef(null)

  useEffect(() => saveData(data), [data])
  useEffect(() => saveProgress(progress), [progress])

  useEffect(() => {
    getStatus().then(result => setStatus(result.hasKey !== undefined ? result : { hasKey: false }))
  }, [])

  const active = data.subjects.find(subject => subject.id === data.activeId) || null
  const studySubject = session ? data.subjects.find(subject => subject.id === session.subjectId) : null
  const studyTopic = studySubject?.topics.find(topic => topic.id === session.topicId) || null
  const stats = progressStats(data.subjects, progress)
  const rewards = rewardsFor(data.subjects, progress)
  const unlockKey = rewards.map(reward => (reward.unlocked ? '1' : '0')).join('')

  useEffect(() => {
    const unlocked = rewards.filter(reward => reward.unlocked)
    if (previousUnlocked.current === null) {
      previousUnlocked.current = unlocked.map(reward => reward.id)
      return
    }
    const fresh = unlocked.find(reward => !previousUnlocked.current.includes(reward.id))
    previousUnlocked.current = unlocked.map(reward => reward.id)
    if (!fresh) return
    setToast(fresh)
    setNewRewardId(fresh.id)
    const timer = setTimeout(() => setToast(null), 6000)
    return () => clearTimeout(timer)
  }, [unlockKey])

  const markStudied = id => {
    setProgress(current => markProgress(current, id))
  }

  const openCarinhos = () => {
    setNewRewardId(null)
    setCarinhosOpen(true)
  }

  const createSubject = name => {
    const clean = String(name || '').trim()
    if (!clean) return
    const subject = {
      id: uid(),
      name: clean,
      color: COLORS[data.subjects.length % COLORS.length],
      topics: [],
      createdAt: Date.now()
    }
    setData(current => ({ ...current, subjects: [...current.subjects, subject], activeId: subject.id }))
    setWelcomeName('')
  }

  const renameSubject = (id, name) => {
    const clean = String(name || '').trim()
    if (!clean) return
    setData(current => ({
      ...current,
      subjects: current.subjects.map(subject => subject.id === id ? { ...subject, name: clean } : subject)
    }))
  }

  const deleteSubject = id => {
    setData(current => {
      const subjects = current.subjects.filter(subject => subject.id !== id)
      return {
        subjects,
        activeId: current.activeId === id ? (subjects[0]?.id || null) : current.activeId
      }
    })
  }

  const addTopics = topics => {
    if (!active) return
    setData(current => ({
      ...current,
      subjects: current.subjects.map(subject => subject.id === active.id
        ? { ...subject, topics: [...subject.topics, ...topics] }
        : subject)
    }))
  }

  const clearSubject = () => {
    if (!active) return
    const removedIds = active.topics.map(topic => topic.id)
    setData(current => ({
      ...current,
      subjects: current.subjects.map(subject => subject.id === active.id
        ? { ...subject, topics: [] }
        : subject)
    }))
    setProgress(current => ({
      studied: current.studied.filter(id => !removedIds.includes(id))
    }))
    setSession(null)
  }

  return (
    <div className="app-shell">
      <Sidebar
        subjects={data.subjects}
        activeId={data.activeId}
        onSelect={id => setData(current => ({ ...current, activeId: id }))}
        onNew={createSubject}
        onRename={renameSubject}
        onDelete={deleteSubject}
        onSettings={() => setSettingsOpen(true)}
        onCarinhos={openCarinhos}
        stats={stats}
      />

      <main className="main">
        {active ? (
          <SubjectView
            key={active.id}
            subject={active}
            onAddTopics={addTopics}
            onStudyTopic={topicId => setSession({ subjectId: active.id, topicId })}
            onClear={clearSubject}
          />
        ) : (
          <div className="welcome">
            <div className="welcome-art">
              <span className="art-book"><BookIcon size={44} /></span>
              <span className="art-spark"><SparklesIcon size={24} /></span>
            </div>
            <h1>{data.subjects.length ? 'Escolha uma pasta para começar' : 'Vamos criar sua primeira pasta?'}</h1>
            <p className="muted">
              Organize cada matéria em uma pasta, tire fotos da apostila e deixe a IA explicar e revisar junto.
            </p>
            {data.subjects.length === 0 && (
              <form className="welcome-form" onSubmit={e => { e.preventDefault(); createSubject(welcomeName) }}>
                <input
                  placeholder="Ex.: Matemática"
                  value={welcomeName}
                  onChange={e => setWelcomeName(e.target.value)}
                />
                <button className="btn primary" type="submit">
                  <PlusIcon size={18} /> Criar pasta
                </button>
              </form>
            )}
          </div>
        )}
      </main>

      {status && !status.hasKey && (
        <button className="key-banner" onClick={() => setSettingsOpen(true)}>
          <SettingsIcon size={17} />
          Configure sua chave de IA para começar
        </button>
      )}

      {settingsOpen && (
        <Settings
          onClose={() => setSettingsOpen(false)}
          onSaved={result => setStatus(result)}
        />
      )}

      {carinhosOpen && (
        <Carinhos rewards={rewards} stats={stats} newRewardId={newRewardId} onClose={() => setCarinhosOpen(false)} />
      )}

      {toast && (
        <div className="reward-toast" onClick={() => { setToast(null); openCarinhos() }}>
          <span className="toast-confetti" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
          <span className="toast-emoji">{toast.emoji}</span>
          <div>
            <strong>{toast.title} desbloqueado</strong>
            <p>{toast.message}</p>
          </div>
        </div>
      )}

      {studyTopic && (
        <StudySession
          subject={studySubject}
          topic={studyTopic}
          onClose={() => setSession(null)}
          onStudied={() => markStudied(studyTopic.id)}
        />
      )}
    </div>
  )
}
