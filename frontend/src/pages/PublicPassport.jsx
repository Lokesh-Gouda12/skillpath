import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Lock, Printer } from 'lucide-react'
import { api } from '../api'
import { Logo, Spinner } from '../components/ui'
import PassportCard from '../components/PassportCard'

// Opened by recruiters from a shared link. No login needed.
export default function PublicPassport() {
  const { slug } = useParams()
  const [data, setData] = useState(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    api.get(`/public/passport/${slug}`)
      .then(setData)
      .catch(() => setMissing(true))
  }, [slug])

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />
        <div className="absolute -right-32 top-60 h-96 w-96 rounded-full bg-cyan-500/15 blur-[120px]" />
      </div>

      <header className="no-print mx-auto flex max-w-4xl items-center justify-between px-5 py-5">
        <Link to="/"><Logo showTag /></Link>
        <div className="flex items-center gap-2.5">
          {data && (
            <button onClick={() => window.print()} className="btn-ghost !py-2 text-xs">
              <Printer className="h-3.5 w-3.5" /> Print / PDF
            </button>
          )}
          <Link to="/register" className="btn-primary !py-2 text-xs">Create yours <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 pb-16">
        {missing ? (
          <div className="card mt-10 flex flex-col items-center px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
              <Lock className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-xl font-bold text-white">This passport is private or does not exist</h1>
            <p className="mt-2 max-w-md text-sm text-muted">The owner may have made it private, or the link may be incorrect.</p>
          </div>
        ) : !data ? (
          <Spinner label="Loading verified passport..." />
        ) : (
          <div className="fade-up">
            <PassportCard data={data} />
            <p className="mt-8 text-center text-xs text-muted">
              Skills and scores on this passport were verified by SkillPath assessments.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
