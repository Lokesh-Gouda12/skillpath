import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, BadgeCheck, CheckCircle2, ClipboardCheck, Clock, Flag,
  Loader2, RotateCcw, Search, Send, Sparkles, XCircle,
} from 'lucide-react'
import { api } from '../api'
import { useToast } from '../components/Toast'
import { Badge, EmptyState, ErrorBox, Modal, PageHeader, ProgressBar, ProgressRing, Spinner } from '../components/ui'

const DIFFICULTY = { 1: ['Easy', 'green'], 2: ['Medium', 'amber'], 3: ['Hard', 'red'] }

const formatTimer = (sec) => {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function FlagButton({ questionId }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')

  const send = async () => {
    setErr('')
    try {
      await api.post('/flags', { content_type: 'question', content_id: questionId, reason: reason.trim() })
      setSent(true)
      toast?.success('Question flagged for admin review')
    } catch (e) { setErr(e.message) }
  }

  if (sent) return <span className="text-xs text-emerald-300">Thanks, an admin will review this question.</span>
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-xs text-muted transition hover:text-amber-300">
        <Flag className="h-3.5 w-3.5" /> Report an issue
      </button>
    )
  }
  return (
    <div className="mt-2 space-y-2">
      <input className="input !py-2 text-sm" placeholder="What is wrong with this question? (min 5 characters)"
             value={reason} onChange={(e) => setReason(e.target.value)} />
      {err && <div className="text-xs text-red-300">{err}</div>}
      <div className="flex gap-2">
        <button onClick={send} disabled={reason.trim().length < 5} className="btn-primary !px-3 !py-1.5 text-xs">Send report</button>
        <button onClick={() => setOpen(false)} className="btn-ghost !px-3 !py-1.5 text-xs">Cancel</button>
      </div>
    </div>
  )
}

function QuizRunner({ quiz, onSubmit, onCancel, submitting }) {
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [elapsed, setElapsed] = useState(0)
  const [confirmExit, setConfirmExit] = useState(false)

  const q = quiz.questions[idx]
  const total = quiz.questions.length
  const answered = Object.keys(answers).length
  const [dLabel, dTone] = DIFFICULTY[q.difficulty] || DIFFICULTY[1]

  useEffect(() => {
    const t = setInterval(() => setElapsed((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [])

  // Keyboard shortcuts: 1-4 or A-D to select, arrows to move
  useEffect(() => {
    const onKey = (e) => {
      if (confirmExit) return
      const key = e.key.toUpperCase()
      const idxMap = { '1': 0, '2': 1, '3': 2, '4': 3, A: 0, B: 1, C: 2, D: 3 }
      if (key in idxMap && idxMap[key] < q.options.length) {
        setAnswers((prev) => ({ ...prev, [q.id]: idxMap[key] }))
      } else if (e.key === 'ArrowRight' && idx < total - 1) {
        setIdx((i) => i + 1)
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        setIdx((i) => i - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [q, idx, total, confirmExit])

  return (
    <div className="fade-up mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <button onClick={() => setConfirmExit(true)} className="flex items-center gap-1.5 text-sm text-muted hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Exit test
        </button>
        <div className="flex items-center gap-3">
          <span className="font-semibold text-white">{quiz.skill}</span>
          <Badge tone="cyan" className="font-mono"><Clock className="mr-1 h-3 w-3" /> {formatTimer(elapsed)}</Badge>
        </div>
      </div>

      <div className="mb-2 flex justify-between text-xs font-medium">
        <span className="text-slate-300">Question {idx + 1} of {total}</span>
        <span className="text-muted">{answered}/{total} answered · Shortcut: A–D or ←/→</span>
      </div>
      <ProgressBar value={(answered / total) * 100} className="mb-6" />

      <div className="card p-6 sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <Badge tone={dTone}>{dLabel}</Badge>
          <span className="text-xs text-muted">Weight: {q.difficulty}×</span>
        </div>
        <h2 className="mb-6 text-xl font-bold leading-snug text-white">{q.text}</h2>
        <div className="space-y-3">
          {q.options.map((opt, i) => {
            const picked = answers[q.id] === i
            return (
              <button
                key={i}
                onClick={() => setAnswers({ ...answers, [q.id]: i })}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition ${
                  picked
                    ? 'border-violet-500 bg-violet-500/15 text-white'
                    : 'border-line bg-panel2 text-slate-300 hover:border-violet-500/50'
                }`}
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                  picked ? 'gradient-bg border-transparent text-white' : 'border-line text-muted'
                }`}>
                  {String.fromCharCode(65 + i)}
                </span>
                {opt}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {quiz.questions.map((qq, i) => (
          <button
            key={qq.id}
            onClick={() => setIdx(i)}
            aria-label={`Go to question ${i + 1}`}
            className={`h-8 w-8 rounded-lg font-mono text-xs font-semibold transition ${
              i === idx
                ? 'gradient-bg text-white'
                : answers[qq.id] !== undefined
                  ? 'bg-violet-500/25 text-violet-200'
                  : 'bg-white/5 text-muted hover:bg-white/10'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <button className="btn-ghost" onClick={() => setIdx(idx - 1)} disabled={idx === 0}>
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
        {idx < total - 1 ? (
          <button className="btn-primary" onClick={() => setIdx(idx + 1)}>
            Next <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button className="btn-primary" disabled={answered < total || submitting} onClick={() => onSubmit(answers)}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {answered < total ? `Answer all (${total - answered} left)` : 'Submit test'}
          </button>
        )}
      </div>

      <Modal open={confirmExit} onClose={() => setConfirmExit(false)} title="Leave assessment?" maxWidth="max-w-md">
        <p className="text-sm text-slate-300">Your current answers will not be saved if you exit now.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-ghost" onClick={() => setConfirmExit(false)}>Keep going</button>
          <button className="btn-primary !bg-red-600" onClick={onCancel}>Exit test</button>
        </div>
      </Modal>
    </div>
  )
}

function ResultView({ result, onRetake, onBack }) {
  const passed = result.verified
  return (
    <div className="fade-up mx-auto max-w-3xl">
      <div className="card mb-6 flex flex-col items-center p-8 text-center">
        <ProgressRing value={result.score_percent} size={160} label="weighted score" />
        <h2 className="mt-5 text-2xl font-extrabold text-white">{result.skill}</h2>
        {passed ? (
          <>
            <div className="mt-2"><Badge tone="green"><BadgeCheck className="mr-1 h-3.5 w-3.5" /> Verified: {result.level_label}</Badge></div>
            <p className="mt-3 max-w-md text-sm text-slate-300">
              Credential earned! This skill is now verified on your Skill Passport and synced with your career roadmap.
            </p>
          </>
        ) : (
          <>
            <div className="mt-2"><Badge tone="red">Not verified yet</Badge></div>
            <p className="mt-3 max-w-md text-sm text-slate-300">
              Score 40%+ to verify Beginner, 65%+ for Intermediate, or 85%+ (with Hard questions solved) for Advanced.
            </p>
          </>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn-primary" onClick={onRetake}><RotateCcw className="h-4 w-4" /> Retake test</button>
          <button className="btn-ghost" onClick={onBack}>All tests</button>
          <Link to="/passport" className="btn-ghost">View Skill Passport</Link>
        </div>
      </div>

      <h3 className="mb-4 text-lg font-bold text-white">Detailed answer review</h3>
      <div className="space-y-4">
        {result.review.map((r, n) => (
          <div key={r.question_id} className="card p-5">
            <div className="mb-3 flex items-start gap-3">
              {r.is_correct
                ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />}
              <div className="font-semibold text-white">{n + 1}. {r.text}</div>
            </div>
            <div className="space-y-2">
              {r.options.map((opt, i) => {
                const isCorrect = i === r.correct_index
                const isYours = i === r.your_answer
                return (
                  <div key={i} className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                    isCorrect ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : isYours ? 'border-red-500/40 bg-red-500/10 text-red-200'
                    : 'border-line text-slate-400'}`}>
                    <span>{opt}</span>
                    <span className="ml-3 shrink-0 text-xs font-medium">
                      {isCorrect ? 'Correct answer' : isYours ? 'Your answer' : ''}
                    </span>
                  </div>
                )
              })}
            </div>
            {r.explanation && (
              <p className="mt-3 rounded-lg bg-white/5 p-3 text-sm text-slate-300">
                <span className="font-semibold text-violet-300">Explanation: </span>{r.explanation}
              </p>
            )}
            <div className="mt-3"><FlagButton questionId={r.question_id} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Assessments() {
  const toast = useToast()
  const [stage, setStage] = useState('list')
  const [quizzes, setQuizzes] = useState(null)
  const [history, setHistory] = useState([])
  const [quiz, setQuiz] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [startingId, setStartingId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('All')

  const load = () =>
    Promise.all([api.get('/assessments/skills'), api.get('/assessments/history')])
      .then(([q, h]) => { setQuizzes(q); setHistory(h) })
      .catch((e) => setError(e.message))

  useEffect(() => { load() }, [])

  const start = async (skillId) => {
    setError(''); setStartingId(skillId)
    try {
      const data = await api.post(`/assessments/${skillId}/start`)
      setQuiz({ ...data, skillId })
      setResult(null)
      setStage('quiz')
    } catch (e) { setError(e.message) } finally { setStartingId(null) }
  }

  const submit = async (answers) => {
    setError(''); setSubmitting(true)
    try {
      const body = { answers: Object.fromEntries(Object.entries(answers).map(([k, v]) => [String(k), v])) }
      const res = await api.post(`/assessments/attempts/${quiz.attempt_id}/submit`, body)
      setResult({ ...res, skillId: quiz.skillId })
      setStage('result')
      if (res.verified) toast?.success(`Verified ${res.skill} (${res.level_label})!`)
      else toast?.info('Review your answers and retry anytime.')
    } catch (e) { setError(e.message) } finally { setSubmitting(false) }
  }

  const backToList = () => { setStage('list'); setQuiz(null); setResult(null); load() }

  const categories = useMemo(() => {
    const set = new Set((quizzes || []).map((q) => q.category))
    return ['All', ...Array.from(set)]
  }, [quizzes])

  const grouped = useMemo(() => {
    const list = (quizzes || []).filter((q) =>
      (catFilter === 'All' || q.category === catFilter) &&
      q.skill.toLowerCase().includes(search.toLowerCase())
    )
    return list.reduce((acc, q) => { (acc[q.category] ||= []).push(q); return acc }, {})
  }, [quizzes, search, catFilter])

  if (stage === 'quiz' && quiz) {
    return (
      <>
        <div className="mb-4"><ErrorBox message={error} /></div>
        <QuizRunner quiz={quiz} onSubmit={submit} onCancel={backToList} submitting={submitting} />
      </>
    )
  }
  if (stage === 'result' && result) {
    return <ResultView result={result} onBack={backToList} onRetake={() => start(result.skillId)} />
  }

  if (!quizzes) return error ? <ErrorBox message={error} /> : <Spinner label="Loading skill tests..." />

  return (
    <div className="fade-up">
      <PageHeader
        title="Verified Skill Tests"
        subtitle="Difficulty-weighted quizzes prove your real level and unlock badges on your Skill Passport."
        badge={<Badge tone="violet"><Sparkles className="mr-1 h-3 w-3" /> {quizzes.length} Skills Ready to Verify</Badge>}
      />
      <div className="mb-6"><ErrorBox message={error} /></div>

      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="relative min-w-64 flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !pl-10" placeholder="Search skill tests..." value={search}
                 onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                catFilter === c ? 'gradient-bg text-white' : 'border border-line bg-panel text-muted hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {Object.keys(grouped).length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No matching tests"
          text="Try clearing your search or category filter." />
      ) : (
        Object.entries(grouped).map(([cat, list]) => (
          <div key={cat} className="mb-8">
            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">{cat}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((q) => (
                <div key={q.skill_id} className="card-interactive flex flex-col p-5">
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold text-white">{q.skill}</h3>
                    {q.best_score !== null && q.best_score !== undefined && (
                      <Badge tone={q.best_score >= 40 ? 'green' : 'red'}>Best {q.best_score}%</Badge>
                    )}
                  </div>
                  <p className="mb-5 text-xs text-muted">{Math.min(q.question_count, 10)} weighted questions</p>
                  <button
                    className="btn-primary mt-auto w-full"
                    disabled={startingId === q.skill_id}
                    onClick={() => start(q.skill_id)}
                  >
                    {startingId === q.skill_id && <Loader2 className="h-4 w-4 animate-spin" />}
                    {q.best_score !== null && q.best_score !== undefined ? 'Retake test' : 'Start test'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {history.length > 0 && (
        <div className="card mt-10 p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Assessment history</h2>
          <div className="divide-y divide-line">
            {history.map((h) => (
              <div key={h.attempt_id} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-semibold text-white">{h.skill}</div>
                  <div className="text-xs text-muted">{new Date(h.submitted_at).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={h.level_label === 'None' ? 'red' : 'green'}>
                    {h.level_label === 'None' ? 'Not verified' : h.level_label}
                  </Badge>
                  <span className="w-14 text-right font-mono text-sm font-bold text-white">{h.score_percent}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
