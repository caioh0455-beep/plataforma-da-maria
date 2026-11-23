const STORAGE_KEY = 'estudos-ia-v1'

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { subjects: [], activeId: null }
    const parsed = JSON.parse(raw)
    return {
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
      activeId: parsed.activeId || null
    }
  } catch {
    return { subjects: [], activeId: null }
  }
}

export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    return
  }
}

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
