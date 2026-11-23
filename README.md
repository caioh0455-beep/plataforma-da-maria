# Estudos com IA

Aplicativo de estudos com uma tutora IA. Organize matérias em pastas, transforme fotos da apostila, texto colado ou apenas o título do assunto em tópicos explicados, e estude com perguntas, correções e notas.

## Recursos

- Pastas por matéria, com criar, renomear, excluir e limpar conteúdo.
- Três formas de entrar com o conteúdo:
  - **Foto da página** da apostila (1 página por vez).
  - **Escrever texto** colado da apostila.
  - **Só o título**, em que a IA levanta os tipos principais e explica cada um.
- Tópicos com resumo, explicação e pontos-chave.
- Tutor conversacional: explica primeiro, pergunta depois, corrige com carinho e dá nota de 0 a 10.
- Botões rápidos: "Não entendi", "Explique novamente", "Dê um exemplo", "Aprofundar", "Fazer uma pergunta", "Continuar aula" e "Resumir essa parte".
- Recompensas afetuosas ao estudar tópicos.
- Tela de configurações da IA sem painel administrativo separado.

## Requisitos

- Node.js 18 ou superior.
- Uma chave de API da Groq (recomendada, gratuita) ou da OpenAI.

## Instalação

```bash
npm install
```

## Configuração

Escolha **uma** das duas opções abaixo.

### Opção 1: variáveis de ambiente (recomendado no GitHub)

Copie o arquivo de exemplo:

```bash
copy .env.example .env
```

Edite `.env` e coloque sua chave:

```env
GROQ_API_KEY=sua_chave_aqui
AI_MODEL=qwen/qwen3.8-27b
AI_BASE_URL=https://api.groq.com/openai/v1
```

Também funcionam as variáveis `AI_API_KEY`, `OPENAI_API_KEY`, `AI_MODEL` e `AI_BASE_URL`. O servidor carrega `.env` automaticamente na inicialização.

### Opção 2: arquivo local

Copie `config.example.json` para `config.local.json` e preencha:

```json
{
  "apiKey": "sua_chave_aqui",
  "model": "qwen/qwen3.8-27b",
  "baseUrl": "https://api.groq.com/openai/v1"
}
```

Para usar OpenAI, troque para:

```json
{
  "apiKey": "sua_chave_openai",
  "model": "gpt-4o-mini",
  "baseUrl": "https://api.openai.com/v1"
}
```

Os arquivos `config.local.json` e `.env` estão no `.gitignore` e nunca devem ser enviados ao GitHub.

## Executar

Modo desenvolvimento, com recarga automática:

```bash
npm run dev
```

Abra `http://localhost:5174`.

Modo produção:

```bash
npm run build
npm start
```

O servidor também aceita a variável `PORT` para trocar a porta.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Sobe o servidor com Vite em modo middleware. |
| `npm run build` | Gera o build de produção em `dist/`. |
| `npm start` | Serve o build de produção. |
| `npm run preview` | Prévia estática do Vite. |

## Estrutura

```text
estudos/
├── server/
│   └── index.js        API, integração com a IA e servidor estático
├── src/
│   ├── components/     Sidebar, SubjectView, StudySession, Carinhos, Settings, Icons
│   ├── api.js          chamadas para o backend
│   ├── storage.js      pastas e tópicos no localStorage
│   ├── progress.js     progresso e recompensas
│   ├── styles.css      identidade visual
│   └── App.jsx         estado geral do app
├── config.example.json
├── .env.example
└── package.json
```

## Observações

- A conta gratuita da Groq tem limite de tokens por minuto. O servidor espera e tenta novamente quando recebe erro 429.
- Pastas, tópicos e progresso ficam no `localStorage` do navegador; não há banco de dados.
- A chave de API fica apenas no servidor. Nunca coloque a chave em arquivos versionados.

## Publicar no GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin SEU_REPOSITORIO_AQUI
git push -u origin main
```

Antes do `git add`, confirme que `config.local.json` e `.env` não estão sendo incluídos:

```bash
git status
```
