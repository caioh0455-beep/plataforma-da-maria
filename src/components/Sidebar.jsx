import { useState } from 'react'
import { PlusIcon, TrashIcon, PencilIcon, SettingsIcon, BookIcon, CheckIcon, GiftIcon } from './Icons'

export default function Sidebar({ subjects, activeId, stats, onSelect, onNew, onRename, onDelete, onSettings, onCarinhos }) {
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState(null)

  const commitNew = () => {
    if (draft.trim()) onNew(draft)
    setDraft('')
    setCreating(false)
  }

  const commitRename = id => {
    if (draft.trim()) onRename(id, draft)
    setDraft('')
    setEditingId(null)
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark"><BookIcon size={22} /></span>
        <span className="brand-text">
          <strong>Estudos com IA</strong>
          <small>seu cantinho de aprender</small>
        </span>
      </div>

      <div className="sidebar-label">MINHAS PASTAS</div>

      <nav className="subject-list">
        {subjects.map((subject, index) => (
          <div
            key={subject.id}
            className={`subject-item ${subject.id === activeId ? 'active' : ''}`}
            style={{ animationDelay: `${index * 50}ms` }}
            onClick={() => editingId !== subject.id && onSelect(subject.id)}
          >
            <span className="subject-dot" style={{ background: subject.color }} />
            {editingId === subject.id ? (
              <input
                className="inline-input"
                autoFocus
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onBlur={() => commitRename(subject.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                  if (e.key === 'Escape') { setEditingId(null); setDraft('') }
                }}
                onClick={e => e.stopPropagation()}
              />
            ) : (
              <span className="subject-name">{subject.name}</span>
            )}
            <span className="subject-count">{subject.topics.length}</span>
            <span className="subject-actions">
              <button
                className="icon-button tiny"
                title="Renomear pasta"
                onClick={e => {
                  e.stopPropagation()
                  setDraft(subject.name)
                  setEditingId(subject.id)
                }}
              >
                <PencilIcon size={14} />
              </button>
              <button
                className="icon-button tiny danger"
                title="Excluir pasta"
                onClick={e => {
                  e.stopPropagation()
                  if (window.confirm(`Excluir a pasta "${subject.name}" e todos os seus tópicos?`)) onDelete(subject.id)
                }}
              >
                <TrashIcon size={14} />
              </button>
            </span>
          </div>
        ))}

        {creating ? (
          <div className="subject-item creating">
            <PlusIcon size={16} />
            <input
              className="inline-input"
              autoFocus
              placeholder="Nome da pasta"
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onBlur={commitNew}
              onKeyDown={e => {
                if (e.key === 'Enter') e.currentTarget.blur()
                if (e.key === 'Escape') { setCreating(false); setDraft('') }
              }}
            />
            <button className="icon-button tiny" title="Criar pasta" onMouseDown={e => e.preventDefault()} onClick={commitNew}>
              <CheckIcon size={14} />
            </button>
          </div>
        ) : (
          <button className="new-subject" onClick={() => { setDraft(''); setCreating(true) }}>
            <PlusIcon size={16} /> Nova pasta
          </button>
        )}
      </nav>

      <div className="sidebar-progress">
        <div className="sidebar-progress-top">
          <span>{stats.level.emoji} {stats.level.name}</span>
          <small>{stats.total}{stats.nextLevel ? ` / ${stats.nextLevel.min}` : ''}</small>
        </div>
        <div className="sidebar-progress-bar">
          <span style={{ width: `${Math.round(stats.levelProgress * 100)}%` }} />
        </div>
      </div>

      <div className="sidebar-footer">
        <button className="settings-link carinhos-link" onClick={onCarinhos}>
          <GiftIcon size={17} /> Carinhos para receber
        </button>
        <button className="settings-link" onClick={onSettings}>
          <SettingsIcon size={17} /> Configurações
        </button>
      </div>
    </aside>
  )
}
