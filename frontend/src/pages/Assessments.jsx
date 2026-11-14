import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, ArrowRight, BadgeCheck, CheckCircle2, ClipboardCheck, Flag, Loader2,
  RotateCcw, Search, Send, XCircle,
} from 'lucide-react'
import { api } from '../api'
import { Badge, EmptyState, ErrorBox, PageHeader, ProgressBar, ProgressRing, Spinner } from '../components/ui'

const DIFFICULTY = { 1: ['Easy', 'green'], 2: ['Medium', 'amber'], 3: ['Hard', 'red'] }

/* ---------------- report a wrong question ---------------- */
function FlagButton({ questionId }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')

  const send = async () => {
    setErr('')
    try {
      await api.post('/flags', { content_type: 'question', content_id: questionId, reason: reason.trim() })
      setSent(true)
    } catch (e) { setErr(e.message) }
  }

  if (sent) return <span className="text-xs text-emerald-300">Thanks, an admin will review this question.</span>
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-xs text-muted transition hover:text-amber-300">
        <Flag className="h-3.5 w-3.5" /> Report this question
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

/* ---------------- taking the quiz ---------------- */
function QuizRunner({ quiz, onSubmit, onCancel, submitting }) {
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const q = quiz.questions[idx]
  const total = quiz.questions.length
  const answered = Object.keys(answers).length
  const [dLabel, dTone] = DIFFICULTY[q.difficulty] || DIFFICULTY[1]

  const leave = () => {
    if (window.confirm('Leave this test? Your answers will be lost.')) onCancel()
  }

  return (
    <div className="fade-up mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <button onClick={leave} className="flex items-center gap-1.5 text-sm text-muted hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Exit test
        </button>
        <div className="text-sm text-muted">{quiz.skill} test</div>
      </div>

      <div className="mb-2 flex justify-between text-sm">
        <span className="text-slate-300">Question {idx + 1} of {total}</span>
        <span className="text-muted">{answered}/{total} answered</span>
      </div>
      <ProgressBar value={(answered / total) * 100} className="mb-6" />

      <div className="card p-6 sm:p-8">
        <div className="mb-4"><Badge tone={dTone}>{dLabel}</Badge></div>
        <h2 className="mb-6 text-xl font-semibold leading-snug text-white">{q.text}</h2>
        <div className="space-y-3">
          {q.options.map((opt, i) => {
            const picked = answers[q.id] === i
            return (
              <button key={i} onClick={() => setAnswers({ ...answers, [q.id]: i })}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition ${
                  picked ? 'border-violet-500 bg-violet-500/15 text-white' : 'border-line bg-panel2 text-slate-300 hover:border-violet-500/50'}`}>
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                  picked ? 'gradient-bg border-transparent text-white' : 'border-line text-muted'}`}>
                  {String.fromCharCode(65 + i)}
                </span>
                {opt}
              </button>
            )
          })}
        </div>
      </div>

      {/* question dots */}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {quiz.questions.map((qq, i) => (
          <button key={qq.id} onClick={() => setIdx(i)} aria-label={`Go to question ${i + 1}`}
            className={`h-8 w-8 rounded-lg text-xs font-semibold transition ${
              i === idx ? 'gradient-bg text-white'
              : answers[qq.id] !== undefined ? 'bg-violet-500/25 text-violet-200' : 'bg-white/5 text-muted hover:bg-white/10'}`}>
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
    </div>
  )
}

/* ---------------- results ---------------- */
function ResultView({ result, onRetake, onBack }) {
  const passed = result.verified
  return (
    <div className="fade-up mx-auto max-w-3xl">
      <div className="card mb-6 flex flex-col items-center p-8 text-center">
        <ProgressRing value={result.score_percent} size={160} label="score" />
        <h2 className="mt-5 text-2xl font-bold text-white">{result.skill}</h2>
        {passed ? (
          <>
            <div className="mt-2"><Badge tone="green"><BadgeCheck className="mr-1 h-3.5 w-3.5" /> Verified: {result.level_label}</Badge></div>
            <p className="mt-3 max-w-md text-sm text-slate-300">
              Skill verified! It now shows on your Skill Passport and counts toward your career match.
            </p>
          </>
        ) : (
          <>
            <div className="mt-2"><Badge tone="red">Not verified yet</Badge></div>
            <p className="mt-3 max-w-md text-sm text-slate-300">
              You need at least 40% to verify a skill. Review the answers below and try again.
            </p>
          </>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn-primary" onClick={onRetake}><RotateCcw className="h-4 w-4" /> Retake test</button>
          <button className="btn-ghost" onClick={onBack}>All tests</button>
          <Link to="/careers" className="btn-ghost">See career match</Link>
        </div>
      </div>

      <h3 className="mb-4 text-lg font-semibold text-white">Review your answers</h3>
      <div className="space-y-4">
        {result.review.map((r, n) => (
          <div key={r.question_id} className="card p-5">
            <div className="mb-3 flex items-start gap-3">
              {r.is_correct
                ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />}
              <div className="font-medium text-white">{n + 1}. {r.text}</div>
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
                    <span className="ml-3 shrink-0 text-xs">
                      {isCorrect ? 'Correct answer' : isYours ? 'Your answer' : ''}
                    </span>
                  </div>
                )
              })}
              {r.your_answer === undefined || r.your_answer === null ? (
                <div className="text-xs text-amber-300">You did not answer this question.</div>
              ) : null}
            </div>
            {r.explanation && (
              <p className="mt-3 rounded-lg bg-white/5 p-3 text-sm text-slate-300">
                <span className="font-semibold text-violet-300">Why: </span>{r.explanation}
              </p>
            )}
            <div className="mt-3"><FlagButton questionId={r.question_id} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- page ---------------- */
export default function Assessments() {
  const [stage, setStage] = useState('list') // list | quiz | result
  const [quizzes, setQuizzes] = useState(null)
  const [history, setHistory] = useState([])
  const [quiz, setQuiz] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [startingId, setStartingId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [search, setSearch] = useState('')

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
      setResult({ ...(await api.post(`/assessments/attempts/${quiz.attempt_id}/submit`, body)), skillId: quiz.skillId })
      setStage('result')
    } catch (e) { setError(e.message) } finally { setSubmitting(false) }
  }

  const backToList = () => { setStage('list'); setQuiz(null); setResult(null); load() }

  const grouped = useMemo(() => {
    const list = (quizzes || []).filter((q) => q.skill.toLowerCase().includes(search.toLowerCase()))
    return list.reduce((acc, q) => { (acc[q.category] ||= []).push(q); return acc }, {})
  }, [quizzes, search])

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
      <PageHeader title="Skill Tests"
        subtitle="Pass a test to verify a skill. Verified skills are trusted by recruiters and boost your career match." />
      <div className="mb-6"><ErrorBox message={error} /></div>

      <div className="relative mb-8 max-w-md">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input className="input !pl-10" placeholder="Search skills..." value={search}
               onChange={(e) => setSearch(e.target.value)} />
      </div>

      {Object.keys(grouped).length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No tests found"
          text={search ? 'Try a different search.' : 'No tests are available yet. Check back soon.'} />
      ) : (
        Object.entries(grouped).map(([cat, list]) => (
          <div key={cat} className="mb-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">{cat}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((q) => (
                <div key={q.skill_id} className="card flex flex-col p-5 transition hover:border-violet-500/50">
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold text-white">{q.skill}</h3>
                    {q.best_score !== null && q.best_score !== undefined && (
                      <Badge tone={q.best_score >= 40 ? 'green' : 'red'}>Best {q.best_score}%</Badge>
                    )}
                  </div>
                  <p className="mb-5 text-sm text-muted">{Math.min(q.question_count, 10)} questions in this test</p>
                  <button className="btn-primary mt-auto w-full" disabled={startingId === q.skill_id}
                          onClick={() => start(q.skill_id)}>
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
          <h2 className="mb-4 text-lg font-semibold text-white">Your test history</h2>
          <div className="divide-y divide-line">
            {history.map((h) => (
              <div key={h.attempt_id} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-medium text-white">{h.skill}</div>
                  <div className="text-xs text-muted">{new Date(h.submitted_at).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={h.level_label === 'None' ? 'red' : 'green'}>{h.level_label === 'None' ? 'Not verified' : h.level_label}</Badge>
                  <span className="w-14 text-right font-semibold text-white">{h.score_percent}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}