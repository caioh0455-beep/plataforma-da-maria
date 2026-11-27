import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const CONFIG_FILE = path.join(ROOT, 'config.local.json')
const IS_PROD = process.argv.includes('--prod')
const PORT = process.env.PORT ? Number(process.env.PORT) : 5174

const DEFAULT_CONFIG = {
  apiKey: '',
  model: 'qwen/qwen3.8-27b',
  baseUrl: 'https://api.groq.com/openai/v1'
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json'
}

function loadEnvFile() {
  try {
    const contents = fs.readFileSync(path.join(ROOT, '.env'), 'utf8')
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i)
      if (!match) continue
      const key = match[1]
      if (key in process.env) continue
      process.env[key] = match[2].replace(/^["']|["']$/g, '')
    }
  } catch {}
}

loadEnvFile()

function loadConfig() {
  let fileConfig = {}
  try {
    fileConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'))
  } catch {}

  return {
    ...DEFAULT_CONFIG,
    ...fileConfig,
    apiKey: process.env.AI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || fileConfig.apiKey || '',
    model: process.env.AI_MODEL || fileConfig.model || DEFAULT_CONFIG.model,
    baseUrl: process.env.AI_BASE_URL || fileConfig.baseUrl || DEFAULT_CONFIG.baseUrl
  }
}

let config = loadConfig()

const isGroq = () => /groq/i.test(String(config.baseUrl || ''))

function saveConfig() {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2))
  } catch {
    throw new Error('Não consegui salvar config.local.json')
  }
}

const sendJson = (res, status, obj) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  res.end(JSON.stringify(obj))
}

const readBody = (req, limit = 30 * 1024 * 1024) => new Promise((resolve, reject) => {
  const chunks = []
  let size = 0
  req.on('data', chunk => {
    size += chunk.length
    if (size > limit) {
      reject(new Error('As imagens são grandes demais (limite de 30 MB)'))
      req.destroy()
      return
    }
    chunks.push(chunk)
  })
  req.on('end', () => {
    try {
      const text = Buffer.concat(chunks).toString('utf8')
      resolve(text ? JSON.parse(text) : {})
    } catch {
      reject(new Error('Requisição inválida'))
    }
  })
  req.on('error', reject)
})

async function callOpenAI(payload, retries = 3) {
  const key = String(config.apiKey || '').trim()
  if (!key) throw new Error('Chave de IA não configurada. Clique em Configurações.')

  const baseUrl = String(config.baseUrl || DEFAULT_CONFIG.baseUrl).replace(/\/$/, '')
  const model = String(config.model || DEFAULT_CONFIG.model).trim()

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`
    },
    body: JSON.stringify({ model, ...payload })
  })

  const text = await response.text()
  let data = {}
  try {
    data = JSON.parse(text)
  } catch {
    if (response.status !== 429) {
      throw new Error(`A IA respondeu algo inesperado (${response.status}): ${text.slice(0, 160)}`)
    }
  }

  if (!response.ok) {
    if (response.status === 429 && retries > 0) {
      const message = String(data?.error?.message || text)
      const found = message.match(/(?:try again in|retry after)\s*([\d.,]+)\s*s/i)
      const seconds = Number((found?.[1] || '2').replace(',', '.'))
      const wait = Math.min(30, Math.max(1, Math.ceil(seconds + 1)))
      await new Promise(resolve => setTimeout(resolve, wait * 1000))
      return callOpenAI(payload, retries - 1)
    }
    if (response.status === 400 && payload.response_format) {
      const retry = { ...payload }
      delete retry.response_format
      return callOpenAI(retry, retries)
    }
    if (response.status === 429) {
      throw new Error('A IA está ocupada agora. Espere alguns segundos e tente novamente.')
    }
    const message = data?.error?.message || text.slice(0, 160)
    throw new Error(`API ${response.status}: ${message}`)
  }

  return data?.choices?.[0]?.message?.content || ''
}

function parseJson(text) {
  if (!text) throw new Error('A IA não retornou conteúdo')
  const clean = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const start = clean.indexOf('{')
  const end = clean.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('A IA não retornou um JSON válido')
  try {
    return JSON.parse(clean.slice(start, end + 1))
  } catch {
    throw new Error('A IA não retornou um JSON válido')
  }
}

function normalizeTopics(raw) {
  const list = Array.isArray(raw) ? raw : (raw?.topics || raw?.items || [])
  if (!Array.isArray(list)) throw new Error('Formato de tópicos inesperado')

  return list.slice(0, 12).map((item, index) => {
    const title = String(item?.title || item?.topic || item?.name || `Tópico ${index + 1}`).trim()
    const summary = String(item?.summary || item?.resumo || '').trim()
    const explanation = String(item?.explanation || item?.explicacao || item?.content || item?.description || '').trim()
    const rawPoints = item?.keyPoints || item?.pontos || item?.pontosChave || []
    const keyPoints = Array.isArray(rawPoints)
      ? rawPoints
          .map(p => String(typeof p === 'object' ? (p?.text || p?.point || '') : p).trim())
          .filter(Boolean)
          .slice(0, 10)
      : []

    return {
      id: `${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      summary,
      explanation: explanation || summary,
      keyPoints,
      createdAt: Date.now()
    }
  }).filter(topic => topic.title || topic.explanation)
}

function extractScore(text) {
  const pattern = /NOTA\s*:?\s*(\d{1,2}(?:[.,]\d)?)(?:\s*\/\s*10)?/i
  const match = text.match(pattern)
  const clean = text
    .replace(pattern, '')
    .replace(/NOTA\s*:?\s*[-–—]\s*/i, '')
    .trim()
  if (!match) return { clean, score: null }
  const value = Math.min(10, Math.max(0, Number(match[1].replace(',', '.'))))
  return { clean, score: Math.round(value * 10) / 10 }
}

function analyzeSystem(compact, fromText, fromTitle) {
  return [
    'Você é uma tutora paciente e organizada que prepara material de estudo para uma estudante brasileira.',
    fromTitle
      ? 'Sua tarefa: a partir do título de um assunto, identificar seus tipos principais e explicar cada um.'
      : fromText
        ? 'Sua tarefa: ler o texto de uma página de apostila e transformar o conteúdo em tópicos bem explicados.'
        : 'Sua tarefa: ler as fotos de uma apostila e transformar o conteúdo em tópicos bem explicados.',
    'Regras:',
    '- Escreva sempre em português do Brasil, com linguagem simples e acolhedora.',
    fromTitle
      ? '- Você recebeu apenas o título. Use seu conhecimento didático para levantar os tipos/subtipos mais importantes e explicar cada um com exemplos simples.'
      : fromText
        ? '- Use apenas o conteúdo do texto enviado. Não invente informações.'
        : '- Use apenas o conteúdo que aparece nas imagens. Não invente informações.',
    fromTitle
      ? '- Faça um tópico para o conceito geral e um tópico separado para cada tipo, com o nome do tipo no título.'
      : '- Quando o conteúdo apresentar classificações ou tipos, faça um tópico separado para cada tipo, com o nome do tipo no título.',
    fromTitle
      ? '- Explique cada tipo com uma definição clara e um exemplo prático.'
      : fromText
        ? '- Reproduza termos, números, fórmulas e unidades exatamente como aparecem no texto.'
        : '- Reproduza termos, números, fórmulas e unidades exatamente como aparecem na foto.',
    fromTitle
      ? '- Mantenha os exemplos curtos e em português do Brasil.'
      : fromText
        ? '- Se algum trecho estiver incompleto, escreva "incompleto" em vez de supor o conteúdo.'
        : '- Se algum trecho estiver ilegível, escreva "ilegível" em vez de supor o conteúdo.',
    compact
      ? '- Separe em até 5 tópicos, do mais básico ao mais avançado.'
      : '- Separe em até 8 tópicos, do mais básico ao mais avançado.',
    compact
      ? '- Para cada tópico, escreva um resumo de uma frase, uma explicação de no máximo 5 frases e até 3 pontos-chave.'
      : '- Para cada tópico, escreva um resumo de uma ou duas frases, uma explicação didática com dois a quatro parágrafos curtos e até 5 pontos-chave.',
    '- Se houver fórmulas, escreva em texto simples, por exemplo: v = d / t.',
    '- Responda somente com um objeto JSON válido, sem texto antes ou depois e sem markdown.',
    'Formato obrigatório:',
    '{"topics":[{"title":"Título curto","summary":"Resumo curto","explanation":"Explicação didática","keyPoints":["ponto 1","ponto 2"]}]}'
  ].join('\n')
}

function studySystem(topic, subject) {
  const points = (topic.keyPoints || []).map(p => `- ${p}`).join('\n')
  return [
    'Você é uma tutora gentil, paciente e incentivadora. Está ajudando uma estudante brasileira a fixar um conteúdo.',
    `Disciplina: ${subject || 'Estudos'}.`,
    `Tópico em estudo: ${topic.title || 'Conteúdo'}.`,
    `Resumo: ${topic.summary || ''}`,
    `Explicação de referência: ${topic.explanation || ''}`,
    'Pontos-chave:',
    points || '- não informados',
    '',
    'Conduza uma sessão de ensino em português do Brasil:',
    'Responda somente com um objeto JSON válido, sem markdown, no formato: {"reply":"sua resposta em texto simples","score":8}.',
    'No campo score, use um número de 0 a 10 quando a aluna já tiver respondido. Na primeira mensagem, antes de qualquer resposta dela, use null.',
    '1. Se a aluna ainda não respondeu nada, comece explicando o tópico com calma, usando o resumo, a explicação de referência e os pontos-chave. Se ajudar, crie uma analogia simples, sem inventar conteúdo fora da referência.',
    '2. Depois da explicação, faça uma única pergunta aberta para verificar se ela entendeu.',
    '3. Quando ela responder, elogue o que acertou, corrija com carinho o que estiver errado usando a explicação de referência e faça uma pergunta seguinte mais específica.',
    '4. Se ela acertar tudo, elogue e encerre com um resumo curto.',
    '5. Não invente conteúdo fora da explicação de referência.',
    '6. Escreva no máximo 220 palavras, em texto simples, sem markdown e sem listas longas.',
    '7. Não escreva a palavra NOTA dentro de reply; a nota vai apenas no campo score do JSON.'
  ].join('\n')
}

async function handleApi(req, res) {
  const url = new URL(req.url, 'http://localhost')

  if (url.pathname === '/api/status' && req.method === 'GET') {
    return sendJson(res, 200, {
      hasKey: Boolean(String(config.apiKey || '').trim()),
      model: config.model,
      baseUrl: config.baseUrl
    })
  }

  if (url.pathname === '/api/config' && req.method === 'POST') {
    const body = await readBody(req)
    if (typeof body.apiKey === 'string') config.apiKey = body.apiKey.trim()
    if (typeof body.model === 'string' && body.model.trim()) config.model = body.model.trim()
    if (typeof body.baseUrl === 'string' && body.baseUrl.trim()) config.baseUrl = body.baseUrl.trim()
    try {
      saveConfig()
    } catch (e) {
      const onVercel = Boolean(process.env.VERCEL || process.env.VERCEL_ENV)
      return sendJson(res, 200, {
        ok: false,
        error: onVercel
          ? 'No Vercel, configure GROQ_API_KEY nas variáveis de ambiente do projeto.'
          : e.message
      })
    }
    return sendJson(res, 200, {
      ok: true,
      hasKey: Boolean(config.apiKey),
      model: config.model,
      baseUrl: config.baseUrl
    })
  }

  if (url.pathname === '/api/analyze' && req.method === 'POST') {
    const body = await readBody(req)
    const images = Array.isArray(body.images)
      ? body.images.filter(u => typeof u === 'string' && /^(data:image\/|https?:\/\/)/.test(u)).slice(0, 10)
      : []

    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 12000) : ''
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : ''
    if (!images.length && !text && !title) {
      return sendJson(res, 400, { topics: [], error: 'Envie uma foto, cole o texto ou digite o título do assunto.' })
    }

    const fromTitle = !images.length && !text && title.length >= 3
    if (!images.length && !text && !fromTitle) {
      return sendJson(res, 400, { topics: [], error: 'Digite um título com pelo menos 3 caracteres.' })
    }
    const fromText = !fromTitle && images.length === 0
    const discipline = String(body.subject || 'Estudos').slice(0, 80)
    const userContent = fromTitle
      ? `Disciplina: ${discipline}. A partir do título "${title}", identifique os tipos principais desse assunto e explique cada um no JSON pedido.`
      : fromText
        ? `Disciplina: ${discipline}. Analise o texto abaixo e devolva os tópicos no JSON pedido.\n\n${text}`
        : [
            {
              type: 'text',
              text: `Disciplina: ${discipline}. Analise estas ${images.length} foto(s) e devolva os tópicos no JSON pedido.`
            },
            ...images.map(image => ({ type: 'image_url', image_url: { url: image } }))
          ]

    try {
      const content = await callOpenAI({
        temperature: 0.15,
        max_tokens: isGroq() ? (fromTitle ? 1100 : 900) : 1600,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: analyzeSystem(isGroq(), fromText, fromTitle) },
          { role: 'user', content: userContent }
        ]
      })

      const topics = normalizeTopics(parseJson(content))
      if (!topics.length) {
        throw new Error(fromTitle
          ? 'Não consegui identificar tipos para esse título. Tente um assunto mais específico.'
          : fromText
            ? 'Não encontrei tópicos no texto enviado.'
            : 'Não encontrei tópicos nas fotos. Tente uma imagem mais nítida.')
      }
      return sendJson(res, 200, { topics })
    } catch (e) {
      return sendJson(res, 200, { topics: [], error: String(e.message || e) })
    }
  }

  if (url.pathname === '/api/study' && req.method === 'POST') {
    const body = await readBody(req)
    const topic = body.topic && typeof body.topic === 'object' ? body.topic : {}
    if (!topic.title && !topic.explanation) {
      return sendJson(res, 400, { error: 'Escolha um tópico para estudar.' })
    }

    const history = Array.isArray(body.messages)
      ? body.messages
          .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string')
          .slice(-16)
          .map(m => ({ role: m.role, content: m.text.slice(0, 4000) }))
      : []

    const conversation = history.length
      ? history
      : [{ role: 'user', content: 'Vamos começar. Faça a primeira pergunta para a aluna.' }]

    try {
      const content = await callOpenAI({
        temperature: 0.7,
        max_tokens: isGroq() ? 620 : 800,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: studySystem(topic, body.subject) },
          ...conversation
        ]
      })

      let reply = content
      let score = null
      try {
        const parsed = JSON.parse(content)
        if (typeof parsed?.reply === 'string') {
          reply = parsed.reply
          const raw = parsed.score
          if (raw !== null && raw !== undefined && raw !== '') {
            const value = Number(raw)
            if (Number.isFinite(value) && value >= 0 && value <= 10) score = Math.round(value * 10) / 10
          }
        } else {
          const extracted = extractScore(content)
          reply = extracted.clean
          score = extracted.score
        }
      } catch {
        const extracted = extractScore(content)
        reply = extracted.clean
        score = extracted.score
      }
      return sendJson(res, 200, { reply, score })
    } catch (e) {
      return sendJson(res, 200, { reply: null, score: null, error: String(e.message || e) })
    }
  }

  return sendJson(res, 404, { error: 'Rota não encontrada' })
}

function serveStatic(req, res) {
  let urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  if (urlPath === '/') urlPath = '/index.html'
  const filePath = path.join(DIST, urlPath)
  const relative = path.relative(DIST, filePath)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    res.writeHead(403)
    return res.end('forbidden')
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      return fs.readFile(path.join(DIST, 'index.html'), (e2, html) => {
        if (e2) {
          res.writeHead(404)
          return res.end('not found')
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(html)
      })
    }
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
    res.end(data)
  })
}

async function main() {
  let vite = null
  if (!IS_PROD) {
    const { createServer } = await import('vite')
    vite = await createServer({
      root: ROOT,
      server: { middlewareMode: true },
      appType: 'spa'
    })
  }

  const server = http.createServer(async (req, res) => {
    try {
      if (req.url.startsWith('/api/')) return await handleApi(req, res)
      if (IS_PROD) return serveStatic(req, res)
      return vite.middlewares(req, res)
    } catch (e) {
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('Erro interno: ' + String(e.message || e))
    }
  })

  server.listen(PORT, () => {
    console.log(`\n  App de Estudos rodando em http://localhost:${PORT}`)
    console.log(`  Modelo: ${config.model}`)
    console.log(`  ${config.apiKey ? 'Chave de IA configurada' : 'Sem chave: clique em Configurações para adicionar a sua chave'}\n`)
  })
}

export async function handler(req, res) {
  if (req.url.startsWith('/api/')) return await handleApi(req, res)
  return serveStatic(req, res)
}

if (!process.env.VERCEL && !process.env.VERCEL_ENV) main()
