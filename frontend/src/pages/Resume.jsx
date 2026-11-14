import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, FileText, Loader2, Sparkles, UploadCloud } from 'lucide-react'
import { api } from '../api'
import { Badge, EmptyState, ErrorBox, PageHeader } from '../components/ui'
import { LEVELS, LevelDots } from '../components/skills'

const MAX_MB = 5
const ALLOWED = ['pdf', 'docx', 'txt']

export default function Resume() {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])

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
      loadHistory()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const onDrop = (e) => {
    e.preventDefault(); setDragging(false)
    upload(e.dataTransfer.files?.[0])
  }

  return (
    <div className="fade-up">
      <PageHeader title="Resume Scanner"
        subtitle="Upload your resume and we will detect your skills automatically." />

      {/* drop zone */}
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
            <div className="font-semibold text-white">Reading your resume...</div>
            <div className="text-sm text-muted">Finding skills. This takes a few seconds.</div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="gradient-bg flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg shadow-violet-500/30">
              <UploadCloud className="h-8 w-8 text-white" />
            </div>
            <div className="text-lg font-semibold text-white">Drag your resume here, or click to browse</div>
            <div className="text-sm text-muted">PDF, DOCX or TXT, up to {MAX_MB} MB</div>
          </div>
        )}
      </div>

      <div className="mt-6"><ErrorBox message={error} /></div>

      {/* result */}
      {result && (
        <div className="fade-up mt-6">
          <div className="card p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                <div>
                  <div className="font-semibold text-white">Scan complete</div>
                  <div className="text-xs text-muted">{result.filename}</div>
                </div>
              </div>
              <div className="flex gap-3">
                <Badge tone="violet">{result.skills_found} skills found</Badge>
                <Badge tone="green">{result.new_skills_added} newly added</Badge>
              </div>
            </div>

            {result.extracted.length === 0 ? (
              <EmptyState icon={FileText} title="No known skills found"
                text="We could not match skills in this file. You can add them by hand on your profile page."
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
                        <span className="text-slate-400">Mentioned {s.mentions}x</span>
                        <span className="text-violet-300">{LEVELS[s.estimated_level]}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>These levels are estimates from your resume. Take a skill test to verify them and
                    earn a badge on your Skill Passport.</span>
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

      {/* history */}
      {history.length > 0 && (
        <div className="card mt-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Previous uploads</h2>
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