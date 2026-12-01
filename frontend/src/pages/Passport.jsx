import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ClipboardCheck, Copy, ExternalLink, Globe, Lock, Printer } from 'lucide-react'
import { api } from '../api'
import { useToast } from '../components/Toast'
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui'
import PassportCard from '../components/PassportCard'

export default function Passport() {
  const toast = useToast()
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
      toast?.success(value ? 'Passport is now public & shareable!' : 'Passport set to private')
    } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (!data) return error ? <ErrorBox message={error} /> : <Spinner label="Loading your passport..." />

  const slug = data.public_url_path.split('/').pop()
  const shareUrl = `${window.location.origin}/p/${slug}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      toast?.success('Public passport link copied!')
      setTimeout(() => setCopied(false), 2000)
    } catch { setError('Could not copy. Select the link and copy it manually.') }
  }

  return (
    <div className="fade-up">
      <PageHeader
        title="Skill Passport"
        subtitle="Your verified proof of competency. Share the public link or export a clean PDF for recruiters."
        action={
          <button onClick={() => window.print()} className="no-print btn-ghost">
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        }
      />
      <div className="no-print mb-6"><ErrorBox message={error} /></div>

      {/* sharing panel */}
      <div className="no-print card mb-6 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${data.is_public ? 'gradient-bg' : 'bg-white/10'}`}>
              {data.is_public ? <Globe className="h-5 w-5 text-white" /> : <Lock className="h-5 w-5 text-white" />}
            </div>
            <div>
              <div className="font-bold text-white">
                {data.is_public ? 'Public: anyone with the link can verify your skills' : 'Private: visible only to you'}
              </div>
              <div className="text-xs text-muted">Only assessment-verified skills appear. Private details like email never show.</div>
            </div>
          </div>
          <button
            className={data.is_public ? 'btn-ghost' : 'btn-primary'}
            disabled={busy}
            onClick={() => setPublic(!data.is_public)}
          >
            {data.is_public ? 'Make private' : 'Make public & get link'}
          </button>
        </div>

        {data.is_public && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-panel2 p-3">
            <input
              readOnly
              value={shareUrl}
              onFocus={(e) => e.target.select()}
              className="input min-w-0 flex-1 !border-0 !bg-transparent !py-1.5 font-mono text-xs"
            />
            <button className="btn-primary !py-2 text-xs" onClick={copy}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy link'}
            </button>
            <a className="btn-ghost !py-2 text-xs" href={shareUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="h-3.5 w-3.5" /> Open
            </a>
          </div>
        )}
      </div>

      {data.verified_skills.length === 0 && (
        <div className="no-print mb-6">
          <EmptyState
            icon={ClipboardCheck}
            title="Your passport has no verified skills yet"
            text="Pass a Skill Test to earn verifiable proof on your Skill Passport."
            action={<Link to="/assessments" className="btn-primary">Take a skill test</Link>}
          />
        </div>
      )}

      <PassportCard data={data} />
    </div>
  )
}
