const request = async (url, options = {}) => {
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    })
    return await response.json()
  } catch {
    return { error: 'Não consegui falar com o servidor.' }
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
