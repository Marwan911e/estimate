// Demo build only (`npm run build:demo`): answers the /api calls in the browser, so the app runs on a
// static host with no backend. Questions are scripted and grading is a simple rule, NOT the AI model.
// State lives in localStorage; the normal build never imports this file.
import { LEVELS } from '../constants/levels.js'
import { QUESTIONS, fallbackQuestions } from './questions.js'
import { TOPICS } from './topics.js'

const KEY = 'estimate-demo:v1'
const ROLES = ['Frontend', 'Backend', 'DevOps', 'Product']
const GRADING_MS = 2500
const REPO_URL = 'https://github.com/Marwan911e/estimate'

const uid = () => crypto.randomUUID()
const ago = (days) => new Date(Date.now() - days * 864e5).toISOString()
const now = () => new Date().toISOString()
const rank = (level) => LEVELS.indexOf(level)
const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1)

// A visitor starts signed in with some history, so every screen has something to show.
function seed() {
  const past = (technology, level, days) => {
    const id = uid()
    const questions = questionsFor(technology)
    const answers = questions.map((q, i) =>
      i === questions.length - 1 ? { passed: true, content: '' } : { content: q.options?.[q.correct] ?? q.sample },
    )
    const session = { id, technology, questions, answers, status: 'CLOSED', goalRole: 'Backend', goalLevel: 'Mid-level', startedAt: ago(days) }
    session.result = { ...grade(session), level }
    return session
  }
  return {
    account: { id: uid(), username: 'guest', github: null, goal: { role: 'Backend', level: 'Mid-level' } },
    sessions: [past('Java', 'Mid-level+', 6), past('SQL', 'Junior+', 4), past('Git', 'Mid-level', 3), past('Docker', 'Junior', 2)],
    queue: [],
    reports: [],
    share: null,
  }
}

let state
function load() {
  try {
    state = JSON.parse(localStorage.getItem(KEY))
  } catch {
    state = null
  }
  state ??= seed()
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // storage blocked: the demo lasts until the page reloads
  }
}

function questionsFor(technology) {
  return QUESTIONS[technology] ?? fallbackQuestions(technology)
}

// ---------- Drills ----------

function view(s) {
  const messages = []
  s.questions.forEach((q, i) => {
    if (i > s.answers.length) return
    const n = i + 1
    const a = s.answers[i]
    messages.push({
      role: 'assistant', questionNumber: n, content: q.text, depth: q.options ? null : '2 to 4 sentences',
      difficulty: q.difficulty, counted: true, passed: false, options: q.options ?? null, note: null, forced: false,
    })
    if (a) {
      messages.push({ role: 'user', questionNumber: n, content: a.content, counted: true, passed: !!a.passed, options: null, note: null, forced: false })
    }
  })
  return {
    id: s.id, technology: s.technology, goalRole: s.goalRole, goalLevel: s.goalLevel, questionCount: s.questions.length,
    status: s.status, questionNumber: s.answers.length + 1, answered: s.answers.length, messages, draft: s.draft ?? '', startedAt: s.startedAt,
  }
}

// The newest Drill, unless the user ended it or it is only seeded history.
const current = () => {
  const s = state.sessions.at(-1)
  return s && s.status !== 'CLOSED' ? s : null
}

function startDrill({ technology, queue }) {
  state.sessions.forEach((s) => (s.status = 'CLOSED'))
  // Unfinished Drills that are replaced are dropped.
  state.sessions = state.sessions.filter((s) => s.result)
  const session = {
    id: uid(), technology, questions: questionsFor(technology), answers: [], status: 'ACTIVE',
    goalRole: state.account.goal?.role ?? 'Backend', goalLevel: state.account.goal?.level ?? 'Mid-level', startedAt: now(),
  }
  state.sessions.push(session)
  if (queue) state.queue = queue
  return view(session)
}

function turn(s, { answer, pass }) {
  s.answers.push(pass ? { passed: true, content: '' } : { content: answer })
  s.draft = ''
  if (s.answers.length >= s.questions.length) {
    s.status = 'FINISHED'
    s.finishedAt = Date.now()
    s.result = grade(s)
  }
  return view(s)
}

// Demo rule: a correct choice earns 1 point; a written answer earns more the more of the expected ideas it names.
function score(q, a) {
  if (!a || a.passed) return 0
  if (q.options) return a.content === q.options[q.correct] ? 1 : 0
  const text = a.content.toLowerCase()
  const hits = q.keywords.filter((k) => text.includes(k)).length
  return Math.min(1, hits / 2 + (text.length > 80 ? 0.25 : 0))
}

function grade(s) {
  const scores = s.questions.map((q, i) => score(q, s.answers[i]))
  const share = scores.reduce((a, b) => a + b, 0) / s.questions.length
  const level = LEVELS[Math.min(LEVELS.length - 1, Math.round(share * (LEVELS.length - 1)))]
  const strong = []
  const weak = []
  s.questions.forEach((q, i) => (scores[i] >= 0.75 ? strong : weak).push({ q, n: i + 1, passed: s.answers[i]?.passed }))
  const learn = [...weak, ...strong].slice(0, 2)
  return {
    technology: s.technology,
    level,
    goalLevel: s.goalLevel,
    confidence: s.answers.filter((a) => a.passed).length > 1 ? 'low' : 'medium',
    strengths: strong.map(({ q, n }) => ({ text: `Solid on ${q.topic}.`, question: n })),
    gaps: weak.map(({ q, n }) => ({ text: `${cap(q.topic)} needs more depth.`, question: n })),
    learnNext: learn.map(({ q, n, passed }) => ({ text: q.learn, question: n, source: passed ? 'pass' : 'answer' })),
    summary: 'Demo grading: a simple keyword rule scored these answers. In the real app a second AI agent grades the full transcript against a hidden rubric.',
    sampleAnswers: s.questions.map((q, i) => ({ question: i + 1, text: q.sample })),
  }
}

function evaluation(s) {
  if (!s.result) return [404, { error: 'This Drill is not finished yet.' }]
  const pending = s.finishedAt && Date.now() - s.finishedAt < GRADING_MS
  return [200, pending ? { status: 'PENDING', result: null, error: null } : { status: 'DONE', result: s.result, error: null }]
}

// ---------- Skill Card ----------

function drillResults() {
  const byTech = new Map()
  for (const s of [...state.sessions].reverse()) {
    if (!s.result) continue
    if (!byTech.has(s.technology)) byTech.set(s.technology, [])
    byTech.get(s.technology).push(s)
  }
  return byTech
}

function skill(technology, inGoalRole, goalLevel, sessions, claim) {
  const base = { technology, inGoalRole, goalLevel, level: null, confidence: null, drills: 0, lastDrill: null, lastSessionId: null, status: 'NOT_ASSESSED', source: 'NONE' }
  const latest = sessions?.[0]
  if (!latest && !claim) return base
  const level = latest ? latest.result.level : claim.level
  return {
    ...base,
    level,
    confidence: latest ? latest.result.confidence : 'low',
    drills: sessions?.length ?? 0,
    lastDrill: latest ? latest.startedAt : claim.when,
    lastSessionId: latest?.id ?? null,
    status: rank(level) >= rank(goalLevel) ? 'AT_GOAL' : 'BELOW_GOAL',
    source: latest ? 'DRILL' : 'RESUME',
  }
}

function skillCard() {
  const goal = state.account.goal
  if (!goal) return { goal: null, skills: [], suggestion: null, roles: [], profile: null }
  const drills = drillResults()
  const claims = new Map()
  for (const r of state.reports) {
    for (const c of r.claims) {
      if (c.verdict === 'HOLDS_UP' && c.technology) claims.set(c.technology, { level: c.assessedLevel, when: r.createdAt })
    }
  }
  const make = (t, role) => skill(t, role === goal.role, goal.level, drills.get(t), claims.get(t))
  const assessed = (t) => drills.has(t) || claims.has(t)

  const roles = [...ROLES, 'AI'].map((role) => ({
    role,
    skills: (TOPICS.find((a) => a.area === role)?.topics ?? []).filter((t) => t.featured || assessed(t.name)).map((t) => make(t.name, role)),
  }))
  const own = (TOPICS.find((a) => a.area === goal.role)?.topics ?? []).filter((t) => t.featured).map((t) => t.name)
  const others = [...new Set([...drills.keys(), ...claims.keys()])].filter((t) => !own.includes(t))
  const skills = [...own.map((t) => make(t, goal.role)), ...others.map((t) => skill(t, false, goal.level, drills.get(t), claims.get(t)))]

  const suggestion =
    skills.find((s) => s.inGoalRole && s.status === 'NOT_ASSESSED')?.technology ??
    skills.filter((s) => s.inGoalRole && s.status === 'BELOW_GOAL').sort((a, b) => rank(a.level) - rank(b.level))[0]?.technology ??
    null
  return { goal, skills, suggestion, roles, profile: profile(roles) }
}

function profile(roles) {
  const all = new Map()
  roles.forEach((r) => r.skills.filter((s) => s.level).forEach((s) => all.set(s.technology, s)))
  if (all.size < 2) {
    return { role: null, archetype: 'Not enough data yet', strongest: [], canHelpWith: [], summary: 'Not enough data yet. Take Drills in at least two technologies to see a profile.' }
  }
  const best = [...all.values()].sort((a, b) => rank(b.level) - rank(a.level))
  const average = (r) => {
    const l = r.skills.filter((s) => s.level)
    return l.length ? l.reduce((n, s) => n + rank(s.level), 0) / l.length : -1
  }
  const top = roles.filter((r) => ROLES.includes(r.role)).sort((a, b) => average(b) - average(a))[0]
  const names = { Frontend: 'Frontend developer', Backend: 'Backend developer', DevOps: 'DevOps engineer', Product: 'Product manager' }
  return {
    role: top.role,
    archetype: names[top.role],
    strongest: best.slice(0, 3).map((s) => s.technology),
    canHelpWith: best.filter((s) => rank(s.level) >= rank('Mid-level')).map((s) => s.technology),
    summary: `Strongest in ${top.role === 'DevOps' ? 'DevOps' : top.role.toLowerCase()} work (${best.slice(0, 2).map((s) => `${s.technology} at ${s.level}`).join(', ')}).`,
  }
}

function sharedCard() {
  const card = skillCard()
  return {
    name: state.account?.username ?? 'guest',
    generatedAt: now(),
    profile: card.profile,
    roles: card.roles
      .filter((r) => r.skills.some((s) => s.level))
      .map((r) => ({
        role: r.role,
        skills: r.skills.filter((s) => s.level).map((s) => ({
          technology: s.technology, level: s.level, confidence: s.confidence, drills: s.drills, lastAssessed: s.lastDrill, source: s.source, strength: null, gap: null,
        })),
        chart: r.skills.map((s) => ({ technology: s.technology, level: s.level })),
      })),
  }
}

// ---------- Resume Report ----------

const SAMPLE_CV = `Alex Example - Software Developer

Experience
- Built REST APIs with Java and Spring Boot for an order management system.
- Designed PostgreSQL schemas and tuned slow SQL queries.
- Containerised services with Docker and set up CI/CD pipelines.

Skills: Java (advanced), SQL (intermediate), Docker (basic), React (basic)`

function createReport({ text }) {
  const lower = text.toLowerCase()
  const found = ['Java', 'SQL', 'Docker', 'React', 'Spring Boot', 'Python', 'TypeScript', 'Git']
    .filter((t) => new RegExp(`\\b${t.toLowerCase()}\\b`).test(lower))
    .slice(0, 3)
  if (!found.length) return [400, { error: 'No technical claims found. The demo looks for Java, SQL, Docker, React, Spring Boot, Python, TypeScript or Git.' }]
  let n = 0
  const report = {
    id: uid(), status: 'AWAITING_ANSWERS', error: null, createdAt: now(),
    claims: found.map((technology, i) => ({
      id: uid(), number: i + 1, technology, label: `Experience with ${technology}`, claimedLevel: 'Mid-level',
      questions: questionsFor(technology)
        .filter((q) => !q.options)
        .slice(0, 2)
        .map((q) => ({ id: uid(), number: ++n, text: q.text, answer: null, keywords: q.keywords })),
      verdict: null, assessedLevel: null, feedback: null, cited: [],
    })),
  }
  state.reports.unshift(report)
  return [201, report]
}

function answerReport(report, { answers }) {
  const given = new Map(answers.map((a) => [a.questionId, a.answer]))
  report.claims.forEach((c) => {
    c.questions.forEach((q) => (q.answer = given.get(q.id) || null))
    const holds = c.questions.some((q) => q.answer && score(q, { content: q.answer }) >= 0.5)
    c.verdict = holds ? 'HOLDS_UP' : 'NOT_SHOWN'
    c.assessedLevel = holds ? 'Mid-level' : 'Junior'
    c.feedback = holds
      ? 'Your answers show the claimed experience. (Demo rule: keyword match, not the AI evaluator.)'
      : 'The answers do not show this claim yet. (Demo rule: keyword match, not the AI evaluator.)'
  })
  report.status = 'DONE'
  return report
}

const summaries = () =>
  state.reports.map((r) => ({
    id: r.id, status: r.status, createdAt: r.createdAt, claims: r.claims.length, holdsUp: r.claims.filter((c) => c.verdict === 'HOLDS_UP').length,
  }))

// ---------- Router ----------

const ok = (body) => [200, body]
const none = () => [204, null]
const missing = [404, { error: 'Not found.' }]

function route(method, path, body) {
  if (path === '/api/auth/csrf') return none()
  if (path === '/api/auth/register' || path === '/api/auth/login') {
    state = { ...seed(), sessions: path.endsWith('register') ? [] : seed().sessions }
    state.account = { id: uid(), username: body.username, github: null, goal: path.endsWith('register') ? null : state.account.goal }
    return ok(state.account)
  }
  if (path.startsWith('/api/shared/skill-card/')) return ok(sharedCard())
  if (!state.account) return [401, { error: 'Please log in.' }]

  if (path === '/api/auth/me') return ok(state.account)
  if (path === '/api/auth/logout') {
    state.account = null
    return none()
  }
  if (path === '/api/account/delete') {
    state = { ...seed(), account: null }
    return none()
  }
  if (path === '/api/account/goal') {
    state.account.goal = body
    return ok(state.account)
  }
  if (path === '/api/topics') return ok(TOPICS)
  if (path === '/api/topics/check') return ok({ valid: false, suggestion: null })

  if (path === '/api/sessions' && method === 'POST') return [201, startDrill(body)]
  if (path === '/api/sessions/current') return current() ? ok(view(current())) : none()
  if (path === '/api/sessions/queue') return ok(state.queue)
  const drill = path.match(/^\/api\/sessions\/([^/]+)(\/.*)?$/)
  if (drill) {
    const s = state.sessions.find((x) => x.id === drill[1])
    if (!s) return missing
    const action = drill[2]
    if (!action) return ok(view(s))
    if (action === '/turn') return ok(turn(s, body))
    if (action === '/back') {
      s.draft = s.answers.pop()?.content ?? ''
      return ok(view(s))
    }
    if (action === '/close') {
      s.status = 'CLOSED'
      return none()
    }
    if (action.startsWith('/evaluation')) return evaluation(s)
  }

  if (path === '/api/skill-card') return ok(skillCard())
  if (path === '/api/skill-card/share') {
    if (method === 'POST') state.share ??= uid().replaceAll('-', '')
    if (method === 'DELETE') state.share = null
    return method === 'DELETE' ? none() : ok({ token: state.share })
  }

  if (path === '/api/resume/extract') return ok({ text: SAMPLE_CV, pages: 1 })
  if (path === '/api/resume/reports') return method === 'POST' ? createReport(body) : ok(summaries())
  const report = path.match(/^\/api\/resume\/reports\/([^/]+)(\/.*)?$/)
  if (report) {
    const r = state.reports.find((x) => x.id === report[1])
    if (!r) return missing
    if (method === 'DELETE') {
      state.reports = state.reports.filter((x) => x !== r)
      return none()
    }
    return ok(report[2] === '/answers' ? answerReport(r, body) : r)
  }
  return missing
}

function banner() {
  const bar = document.createElement('div')
  bar.className = 'no-print'
  bar.setAttribute('role', 'note')
  bar.style.cssText =
    'position:fixed;right:12px;bottom:12px;z-index:1000;display:flex;gap:10px;align-items:center;padding:6px 12px;border-radius:999px;background:#111827;color:#fff;font:500 12px/1.4 Inter,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)'
  bar.innerHTML = `<span>Demo · scripted AI</span><a href="${REPO_URL}" style="color:#93c5fd">Source</a><button type="button" aria-label="Hide demo notice" style="background:none;border:0;color:#9ca3af;cursor:pointer;font-size:14px;padding:0">×</button>`
  bar.querySelector('button').onclick = () => bar.remove()
  // On phones the tab bar sits at the bottom, so the notice moves up.
  if (window.matchMedia('(max-width: 719px)').matches) bar.style.bottom = '84px'
  document.body.append(bar)
}

export function installDemo() {
  const realFetch = window.fetch.bind(window)
  load()
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url
    // Everything else (the GitHub analysis calls api.github.com) goes to the network.
    if (!url.startsWith('/api/')) return realFetch(input, init)
    const path = url.split('?')[0]
    const method = init.method ?? 'GET'
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined
    await new Promise((r) => setTimeout(r, method === 'GET' ? 60 : 500)) // so loading states are visible
    const [status, data] = route(method, path, body)
    save()
    return new Response(status === 204 ? null : JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
  }
  banner()
}
