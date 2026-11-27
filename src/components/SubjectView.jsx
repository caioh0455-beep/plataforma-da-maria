import { useRef, useState } from 'react'
import { analyzeContent } from '../api'
import { compressImage } from '../images'
import { CameraIcon, UploadIcon, SparklesIcon, CloseIcon, ChevronIcon, TrashIcon, PencilIcon, BookIcon } from './Icons'

export default function SubjectView({ subject, onAddTopics, onStudyTopic, onClear }) {
  const [images, setImages] = useState([])
  const [mode, setMode] = useState('image')
  const [text, setText] = useState('')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const inputRef = useRef(null)

  const selected = subject.topics.find(topic => topic.id === selectedId) || null

  const clear = () => {
    if (!subject.topics.length) return
    if (!window.confirm(`Limpar todos os tópicos de "${subject.name}"? A pasta continua, mas o conteúdo será apagado.`)) return
    setSelectedId(null)
    setImages([])
    setText('')
    setTitle('')
    setError('')
    onClear()
  }

  const addFiles = async files => {
    setError('')
    const picked = Array.from(files || []).filter(file => file.type.startsWith('image/')).slice(0, 1)
    if (!picked.length) {
      setError('Escolha arquivos de imagem (jpg, png ou webp).')
      return
    }

    const results = []
    for (const file of picked) {
      try {
        results.push({ id: `${file.name}-${file.lastModified}-${results.length}`, name: file.name, data: await compressImage(file) })
      } catch {
        setError('Não consegui abrir uma das imagens.')
      }
    }
    setImages(current => [...current, ...results].slice(0, 1))
  }

  const canAnalyze = mode === 'text'
    ? text.trim().length >= 20
    : mode === 'title'
      ? title.trim().length >= 3
      : images.length > 0

  const analyze = async () => {
    if (!canAnalyze || busy) return
    setBusy(true)
    setError('')
    const fromText = mode === 'text'
    const fromTitle = mode === 'title'
    const result = await analyzeContent({
      subject: subject.name,
      images: fromText || fromTitle ? [] : images.map(image => image.data),
      text: fromText ? text.trim() : '',
      title: fromTitle ? title.trim() : ''
    })
    setBusy(false)
    if (result.error || !result.topics?.length) {
      setError(result.error || 'Não consegui extrair os tópicos desta vez.')
      return
    }
    onAddTopics(result.topics)
    setImages([])
    setText('')
    setTitle('')
    setSelectedId(result.topics[0].id)
  }

  return (
    <div className="subject-view">
      <header className="subject-header">
        <div>
          <span className="eyebrow">PASTA DE ESTUDO</span>
          <h1>{subject.name}</h1>
          <p className="muted">
            {subject.topics.length
              ? `${subject.topics.length} ${subject.topics.length === 1 ? 'tópico pronto' : 'tópicos prontos'} para revisar`
              : 'Adicione uma foto, cole o texto ou digite o título do assunto'}
          </p>
        </div>
        <div className="subject-header-actions">
          <button
            className="btn ghost danger-text"
            onClick={clear}
            disabled={!subject.topics.length}
            title="Apagar os tópicos desta pasta"
          >
            <TrashIcon size={17} /> Limpar pasta
          </button>
          <button className="btn primary" onClick={() => { setMode('image'); inputRef.current?.click() }}>
            <CameraIcon size={18} /> Adicionar fotos
          </button>
        </div>
      </header>

      <section className="upload-card">
        <div className="source-tabs">
          <button
            className={`source-tab ${mode === 'image' ? 'active' : ''}`}
            onClick={() => setMode('image')}
          >
            <CameraIcon size={16} /> Foto da página
          </button>
          <button
            className={`source-tab ${mode === 'text' ? 'active' : ''}`}
            onClick={() => setMode('text')}
          >
            <PencilIcon size={16} /> Escrever texto
          </button>
          <button
            className={`source-tab ${mode === 'title' ? 'active' : ''}`}
            onClick={() => setMode('title')}
          >
            <BookIcon size={16} /> Só o título
          </button>
        </div>

        {mode === 'image' && (
          <div
            className={`dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => {
              e.preventDefault()
              setDragging(false)
              addFiles(e.dataTransfer.files)
            }}
            onClick={() => inputRef.current?.click()}
          >
            <span className="drop-icon"><UploadIcon size={26} /></span>
            <div>
              <strong>Arraste uma página da apostila aqui</strong>
              <span className="muted">ou clique para escolher a imagem</span>
            </div>
            <span className="drop-hint">1 página por vez</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={e => {
            addFiles(e.target.files)
            e.target.value = ''
          }}
        />

        {mode === 'text' && (
          <div className="text-source">
            <textarea
              rows={9}
              placeholder="Cole aqui o conteúdo da página da apostila..."
              value={text}
              onChange={e => setText(e.target.value)}
            />
            <span className="muted text-count">{text.trim().length} caracteres · mínimo 20</span>
          </div>
        )}

        {mode === 'title' && (
          <div className="title-source">
            <label htmlFor="topic-title">Que assunto você quer estudar?</label>
            <input
              id="topic-title"
              type="text"
              placeholder="Ex.: Transitividade verbal, Funções do Navier..."
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
            <span className="muted">A IA levanta os tipos principais e explica cada um deles.</span>
          </div>
        )}

        <div className="upload-bottom">
          {mode === 'image' && images.length > 0 && (
            <div className="thumbs">
              {images.map(image => (
                <div className="thumb" key={image.id}>
                  <img src={image.data} alt={image.name} />
                  <button
                    className="thumb-remove"
                    title="Remover imagem"
                    onClick={() => setImages(current => current.filter(item => item.id !== image.id))}
                  >
                    <CloseIcon size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {mode === 'text' && <span className="text-ready">Texto pronto para analisar</span>}
          {mode === 'title' && <span className="text-ready">Título pronto para desdobrar</span>}
          <button className="btn primary" disabled={busy || !canAnalyze} onClick={analyze}>
            {busy ? <span className="spinner" /> : <SparklesIcon size={18} />}
            {busy ? 'Explicando...' : 'Explicar com IA'}
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}
      </section>

      {subject.topics.length > 0 && (
        <section className="topics-section">
          <div className="section-heading">
            <h2>Tópicos deste caderno</h2>
            <span className="muted">Clique em um tópico para ver a explicação</span>
          </div>
          <div className="topics-grid">
            {subject.topics.map((topic, index) => (
              <button
                className="topic-card"
                key={topic.id}
                style={{ animationDelay: `${Math.min(index, 12) * 45}ms` }}
                onClick={() => setSelectedId(topic.id)}
              >
                <span className="topic-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="topic-body">
                  <strong>{topic.title}</strong>
                  <span className="topic-summary">{topic.summary}</span>
                  <span className="topic-meta">{topic.keyPoints.length} pontos-chave</span>
                </span>
                <ChevronIcon size={18} />
              </button>
            ))}
          </div>
        </section>
      )}

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelectedId(null)}>
          <div className="modal topic-detail" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedId(null)} title="Fechar">
              <CloseIcon size={18} />
            </button>
            <span className="eyebrow">TÓPICO</span>
            <h2>{selected.title}</h2>
            {selected.summary && <p className="topic-lead">{selected.summary}</p>}
            <div className="explanation">
              {selected.explanation.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            {selected.keyPoints.length > 0 && (
              <div className="key-points">
                <h3>Pontos para lembrar</h3>
                <ul>
                  {selected.keyPoints.map((point, index) => <li key={index}>{point}</li>)}
                </ul>
              </div>
            )}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => setSelectedId(null)}>Voltar</button>
              <button className="btn primary" onClick={() => { setSelectedId(null); onStudyTopic(selected.id) }}>
                <SparklesIcon size={18} /> Estudar este tópico
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
