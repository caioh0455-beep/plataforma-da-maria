const request = async (url, options = {}) => {
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    })
    const text = await response.text()
    let data
    try {
      data = JSON.parse(text)
    } catch {
      throw new Error(`resposta inválida (${response.status})`)
    }
    if (!response.ok) return { error: data?.error || `erro ${response.status} no servidor` }
    return data
  } catch (e) {
    return { error: `Não consegui falar com o servidor: ${e.message || e}` }
  }
}

export const getStatus = () => request('/api/status')

export const saveSettings = settings => request('/api/config', {
  method: 'POST',
  body: JSON.stringify(settings)
})

export const analyzeContent = ({ subject, images = [], text = '', title = '' }) => request('/api/analyze', {
  method: 'POST',
  body: JSON.stringify({ subject, images, text, title })
})

export const askTutor = ({ subject, topic, messages }) => request('/api/study', {
  method: 'POST',
  body: JSON.stringify({ subject, topic, messages })
})
