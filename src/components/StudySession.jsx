import { useEffect, useRef, useState } from 'react'
import { askTutor } from '../api'
import { ArrowLeftIcon, SendIcon, SparklesIcon, CloseIcon } from './Icons'

const QUICK_ACTIONS = [
  { label: 'Não entendi', text: 'Não entendi. Pode explicar de novo com outras palavras?' },
  { label: 'Explique novamente', text: 'Explique novamente, por favor.' },
  { label: 'Dê um exemplo', text: 'Dê um exemplo prático para eu entender melhor.' },
  { label: 'Aprofundar', text: 'Pode aprofundar esse ponto?' },
  { label: 'Fazer uma pergunta', ask: true },
  { label: 'Continuar aula', text: 'Continuar aula. Pode seguir para o próximo ponto.' },
  { label: 'Resumir essa parte', text: 'Resuma essa parte em poucas frases.' }
]

export default function StudySession({ subject, topic, onClose, onStudied }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [score, setScore] = useState(null)
  const [error, setError] = useState('')
  const started = useRef(false)
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const start = async () => {
      const result = await askTutor({ subject: subject.name, topic, messages: [] })
      setLoading(false)
      if (result.error) {
        setError(result.error)
        return
      }
      setMessages([{ role: 'assistant', text: result.reply }])
    }
    start()
  }, [subject.name, topic])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const clearChat = async () => {
    if (loading) return
    setMessages([])
    setScore(null)
    setError('')
    setLoading(true)
    const result = await askTutor({ subject: subject.name, topic, messages: [] })
    setLoading(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setMessages([{ role: 'assistant', text: result.reply }])
  }

  const send = async (override) => {
    const text = (typeof override === 'string' ? override : input).trim()
    if (!text || loading) return

    const next = [...messages, { role: 'user', text }]
    setMessages(next)
    setInput('')
    setLoading(true)
    setError('')
    onStudied?.()

    const result = await askTutor({ subject: subject.name, topic, messages: next })
    setLoading(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setMessages([...next, { role: 'assistant', text: result.reply }])
    if (result.score != null) setScore(result.score)
  }

  const quickAction = action => {
    if (loading) return
    if (action.ask) {
      setInput('Minha pergunta: ')
      inputRef.current?.focus()
      return
    }
    send(action.text)
  }

  return (
    <div className="study-overlay">
      <div className="study-shell">
        <header className="study-header">
          <button className="icon-button" onClick={onClose} title="Sair do estudo">
            <ArrowLeftIcon size={20} />
          </button>
          <div className="study-title">
            <span className="eyebrow">{subject.name}</span>
            <h2>{topic.title}</h2>
          </div>
          <button className="btn ghost clear-chat" onClick={clearChat} disabled={loading}>
            Limpar chat
          </button>
          {score != null && (
            <span className="score-badge" title="Nota da última resposta">{score}/10</span>
          )}
          <button className="icon-button" onClick={onClose} title="Fechar">
            <CloseIcon size={20} />
          </button>
        </header>

        <div className="study-tip">
          <SparklesIcon size={16} />
          Explique o conteúdo com as suas palavras. A tutora corrige com carinho.
        </div>

        <div className="chat">
          {messages.map((message, index) => (
            <div className={`bubble ${message.role}`} key={index}>
              <span className="bubble-label">{message.role === 'user' ? 'Você' : 'Tutora'}</span>
              <p>{message.text}</p>
            </div>
          ))}
          {loading && (
            <div className="bubble assistant">
              <span className="bubble-label">Tutora</span>
              <p className="thinking"><span /><span /><span /></p>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && <p className="error-text study-error">{error}</p>}

        <div className="quick-actions">
          {QUICK_ACTIONS.map(action => (
            <button
              className="quick-chip"
              key={action.label}
              disabled={loading}
              onClick={() => quickAction(action)}
            >
              {action.label}
            </button>
          ))}
        </div>

        <div className="composer">
          <textarea
            ref={inputRef}
            rows={2}
            placeholder="Escreva sua explicação aqui..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send()
              }
            }}
          />
          <button className="btn primary send" disabled={loading || !input.trim()} onClick={() => send()} title="Enviar">
            <SendIcon size={19} />
          </button>
        </div>
        <p className="composer-hint">Enter para enviar · Shift + Enter para quebrar linha</p>
      </div>
    </div>
  )
}
