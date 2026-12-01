import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, CheckCircle2, ClipboardPaste, FileText, Loader2, Sparkles, UploadCloud, Wand2,
} from 'lucide-react'
import { api } from '../api'
import { useToast } from '../components/Toast'
import { Badge, EmptyState, ErrorBox, PageHeader } from '../components/ui'
import { LEVELS, LevelDots } from '../components/skills'

const MAX_MB = 5
const ALLOWED = ['pdf', 'docx', 'txt']

const SAMPLE_RESUME = `AARAV SHARMA — B.Tech Computer Science
EXPERIENCE & PROJECTS
- Built REST APIs and backend microservices using Python, FastAPI/Django, PostgreSQL, and Docker.
- Analyzed 200k+ customer records using SQL, Pandas, NumPy, and Python to build interactive Power BI dashboards.
- Collaborated via Git and GitHub Actions CI/CD pipelines on Ubuntu Linux servers; deployed workloads on AWS EC2 and S3.
- Applied Statistics and Scikit-learn Machine Learning models to predict user churn with strong communication skills.`

export default function Resume() {
  const toast = useToast()
  const inputRef = useRef(null)
  const [mode, setMode] = useState('file') // file | paste
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [rawText, setRawText] = useState('')

  const loadHistory = () => api.get('/resume').then(setHistory).catch(() => {})
  useEffect(() => { loadHistory() }, [])

  const upload = async (file) => {
    if (!file) return
    setError(''); setResult(null)
    const ext = file.name.split('.').pop().toLowerCase()
    if (!ALLOWED.includes(ext)) return setError('Please upload a PDF, DOCX or TXT file.')
    if (file.size > MAX_MB * 1024 * 1024) return setError(`File is too large. Maximum size is ${MAX_MB} MB.`)
    setBusy(true)
    try {
      const data = await api.upload('/resume/upload?apply=true', file)
      setResult({ ...data, filename: file.name })
      toast?.success(`Detected ${data.skills_found} skills (${data.new_skills_added} added to profile)`)
      loadHistory()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const scanText = async (e) => {
    e.preventDefault()
    if (rawText.trim().length < 30) {
      return setError('Please paste at least 30 characters of resume or profile text.')
    }
    setError(''); setResult(null); setBusy(true)
    try {
      const data = await api.post('/resume/scan-text', {
        text: rawText.trim(),
        title: 'Pasted Resume Text',
        apply: true,
      })
      setResult({ ...data, filename: 'Pasted Resume Text' })
      toast?.success(`Detected ${data.skills_found} skills (${data.new_skills_added} added to profile)`)
      loadHistory()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const onDrop = (e) => {
    e.preventDefault(); setDragging(false)
    upload(e.dataTransfer.files?.[0])
  }

  return (
    <div className="fade-up">
      <PageHeader
        title="Resume Intelligence"
        subtitle="Upload a PDF, DOCX, TXT file—or paste your resume/LinkedIn summary—to detect industry skills automatically."
      />

      {/* mode switcher */}
      <div className="mb-5 inline-flex rounded-xl border border-line bg-panel p-1">
        <button
          onClick={() => { setMode('file'); setError('') }}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === 'file' ? 'gradient-bg text-white' : 'text-muted hover:text-white'
          }`}
        >
          <UploadCloud className="h-4 w-4" /> Upload File
        </button>
        <button
          onClick={() => { setMode('paste'); setError('') }}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
            mode === 'paste' ? 'gradient-bg text-white' : 'text-muted hover:text-white'
          }`}
        >
          <ClipboardPaste className="h-4 w-4" /> Paste Text
        </button>
      </div>

      {mode === 'file' ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => !busy && inputRef.current?.click()}
          className={`card cursor-pointer border-2 border-dashed p-10 text-center transition ${
            dragging ? 'border-violet-400 bg-violet-500/10' : 'border-line hover:border-violet-500/60'}`}
        >
          <input ref={inputRef} type="file" accept=".pdf,.docx,.txt" className="hidden"
                 onChange={(e) => upload(e.target.files?.[0])} />
          {busy ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <Loader2 className="h-10 w-10 animate-spin text-violet-400" />
              <div className="font-semibold text-white">Extracting skills from your resume...</div>
              <div className="text-sm text-muted">Matching taxonomy &amp; aliases.</div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 py-4">
              <div className="gradient-bg flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg shadow-violet-500/30">
                <UploadCloud className="h-8 w-8 text-white" />
              </div>
              <div className="text-lg font-bold text-white">Drag your resume here, or click to browse</div>
              <div className="text-sm text-muted">Supports PDF, DOCX, or TXT up to {MAX_MB} MB</div>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={scanText} className="card p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold text-white">Paste resume, CV, or LinkedIn About text</label>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_RESUME)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20"
            >
              <Wand2 className="h-3.5 w-3.5" /> Load sample resume
            </button>
          </div>
          <textarea
            className="input min-h-44 font-mono text-xs leading-relaxed"
            placeholder="Paste your skills, project descriptions, or experience bullets here..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-muted">{rawText.trim().length} characters</span>
            <button className="btn-primary" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              Scan &amp; add skills
            </button>
          </div>
        </form>
      )}

      <div className="mt-6"><ErrorBox message={error} /></div>

      {result && (
        <div className="fade-up mt-6">
          <div className="card p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                <div>
                  <div className="font-bold text-white">Extraction complete</div>
                  <div className="text-xs text-muted">{result.filename}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <Badge tone="violet">{result.skills_found} skills found</Badge>
                <Badge tone="green">{result.new_skills_added} newly added</Badge>
              </div>
            </div>

            {result.extracted.length === 0 ? (
              <EmptyState icon={FileText} title="No matching catalog skills found"
                text="Try adding more technical keywords or add your skills directly on your profile."
                action={<Link to="/profile" className="btn-primary">Add skills manually</Link>} />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {result.extracted.map((s) => (
                    <div key={s.skill_id} className="rounded-xl border border-line bg-panel2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-white">{s.skill}</div>
                        <LevelDots level={s.estimated_level} />
                      </div>
                      <div className="mt-1 text-xs text-muted">{s.category}</div>
                      <div className="mt-3 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Mentioned {s.mentions}×</span>
                        <span className="font-medium text-violet-300">{LEVELS[s.estimated_level]}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Resume detections are marked unverified until you prove them in a Skill Test—verified skills boost recruiter trust on your Skill Passport.
                  </span>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to="/assessments" className="btn-primary">Verify with a test <ArrowRight className="h-4 w-4" /></Link>
                  <Link to="/careers" className="btn-ghost">See matching careers</Link>
                  <Link to="/profile" className="btn-ghost">Edit my skills</Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="card mt-6 p-6">
          <h2 className="mb-4 text-lg font-bold text-white">Scan history</h2>
          <div className="divide-y divide-line">
            {history.map((h) => (
              <div key={h.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-violet-400" />
                  <div>
                    <div className="text-sm font-medium text-white">{h.filename}</div>
                    <div className="text-xs text-muted">{new Date(h.uploaded_at).toLocaleString()}</div>
                  </div>
                </div>
                <Badge tone="gray">{h.skills_found} skills</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
