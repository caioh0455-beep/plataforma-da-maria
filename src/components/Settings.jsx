import { useEffect, useState } from 'react'
import { getStatus, saveSettings } from '../api'
import { CloseIcon, SettingsIcon, CheckIcon, SparklesIcon } from './Icons'

export default function Settings({ onClose, onSaved }) {
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('gpt-4o-mini')
  const [baseUrl, setBaseUrl] = useState('https://api.openai.com/v1')
  const [hasKey, setHasKey] = useState(false)
  const [visible, setVisible] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    getStatus().then(status => {
      if (status.error) return
      setModel(status.model || 'gpt-4o-mini')
      setBaseUrl(status.baseUrl || 'https://api.openai.com/v1')
      setHasKey(Boolean(status.hasKey))
    })
  }, [])

  const save = async () => {
    setSaving(true)
    setError('')
    setMessage('')
    const payload = { model, baseUrl }
    if (apiKey.trim()) payload.apiKey = apiKey
    const result = await saveSettings(payload)
    setSaving(false)
    if (result.error || result.ok === false) {
      setError(result.error || 'Não consegui salvar as configurações.')
      return
    }
    setHasKey(result.hasKey)
    setApiKey('')
    setMessage('Configurações salvas.')
    onSaved(result)
  }

  const removeKey = async () => {
    const result = await saveSettings({ apiKey: '' })
    if (result.error || result.ok === false) {
      setError(result.error || 'Não consegui remover a chave.')
      return
    }
    setHasKey(false)
    setMessage('Chave removida.')
    onSaved(result)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal settings-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} title="Fechar">
          <CloseIcon size={18} />
        </button>
        <div className="settings-heading">
          <span className="settings-icon"><SettingsIcon size={22} /></span>
          <div>
            <h2>Configurações da IA</h2>
            <p className="muted">Sua chave fica salva só neste computador.</p>
          </div>
        </div>

        <div className={`key-status ${hasKey ? 'ok' : 'missing'}`}>
          {hasKey ? <CheckIcon size={17} /> : <SparklesIcon size={17} />}
          {hasKey ? 'Chave da OpenAI configurada' : 'Chave ainda não configurada'}
        </div>

        <label className="field">
          <span>Chave da OpenAI</span>
          <div className="password-field">
            <input
              type={visible ? 'text' : 'password'}
              placeholder={hasKey ? 'Chave salva. Deixe em branco para manter.' : 'sk-...'}
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              autoComplete="off"
            />
            <button type="button" onClick={() => setVisible(value => !value)}>
              {visible ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
          <small>Você encontra sua chave em platform.openai.com/api-keys</small>
        </label>

        <label className="field">
          <span>Modelo</span>
          <input value={model} onChange={e => setModel(e.target.value)} />
          <small>gpt-4o-mini lê imagens e é econômico. Use gpt-4o para mais precisão.</small>
        </label>

        <label className="field">
          <span>Endereço da API</span>
          <input value={baseUrl} onChange={e => setBaseUrl(e.target.value)} />
        </label>

        {error && <p className="error-text">{error}</p>}
        {message && <p className="success-text">{message}</p>}

        <div className="modal-actions">
          {hasKey && <button className="btn ghost danger-text" onClick={removeKey}>Remover chave</button>}
          <button className="btn ghost" onClick={onClose}>Cancelar</button>
          <button className="btn primary" disabled={saving} onClick={save}>
            {saving ? <span className="spinner" /> : <CheckIcon size={18} />}
            Salvar
          </button>
        </div>
      </div>
    </div>
  )
}
