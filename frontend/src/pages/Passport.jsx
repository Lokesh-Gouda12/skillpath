import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ClipboardCheck, Copy, ExternalLink, Globe, Lock } from 'lucide-react'
import { api } from '../api'
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui'
import PassportCard from '../components/PassportCard'

export default function Passport() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    api.get('/progress/passport').then(setData).catch((e) => setError(e.message))
  }, [])

  const setPublic = async (value) => {
    setBusy(true); setError('')
    try {
      const r = await api.put('/progress/passport/visibility', { public: value })
      setData({ ...data, is_public: r.is_public, public_url_path: r.public_url_path })
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (!data) return error ? <ErrorBox message={error} /> : <Spinner label="Loading your passport..." />

  // backend gives /public/passport/<slug>; the shareable website page is /p/<slug>
  const slug = data.public_url_path.split('/').pop()
  const shareUrl = `${window.location.origin}/p/${slug}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { setError('Could not copy. Select the link and copy it by hand.') }
  }

  return (
    <div className="fade-up">
      <PageHeader title="Skill Passport"
        subtitle="Your verified proof of skills. Share the link with recruiters." />
      <div className="mb-6"><ErrorBox message={error} /></div>

      {/* sharing panel */}
      <div className="card mb-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${data.is_public ? 'gradient-bg' : 'bg-white/10'}`}>
              {data.is_public ? <Globe className="h-5 w-5 text-white" /> : <Lock className="h-5 w-5 text-white" />}
            </div>
            <div>
              <div className="font-semibold text-white">{data.is_public ? 'Public: anyone with the link can view' : 'Private: only you can see this'}</div>
              <div className="text-xs text-muted">Only verified skills are shown. Your email and private details never appear.</div>
            </div>
          </div>
          <button className={data.is_public ? 'btn-ghost' : 'btn-primary'} disabled={busy}
                  onClick={() => setPublic(!data.is_public)}>
            {data.is_public ? 'Make private' : 'Make public and get link'}
          </button>
        </div>

        {data.is_public && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel2 p-3">
            <input readOnly value={shareUrl} onFocus={(e) => e.target.select()}
                   className="input min-w-0 flex-1 !border-0 !bg-transparent !py-1.5 text-sm" />
            <button className="btn-primary !py-2" onClick={copy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy link'}
            </button>
            <a className="btn-ghost !py-2" href={shareUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4" /> Open
            </a>
          </div>
        )}
      </div>

      {data.verified_skills.length === 0 && (
        <div className="mb-6">
          <EmptyState icon={ClipboardCheck} title="Your passport is empty"
            text="Pass a skill test and the skill appears here as verified proof."
            action={<Link to="/assessments" className="btn-primary">Take a skill test</Link>} />
        </div>
      )}

      <PassportCard data={data} />
    </div>
  )
}