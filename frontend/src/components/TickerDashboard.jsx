import { useState, useEffect } from 'react'
import { api } from '../api'
import Overview from './Overview'
import Financials from './Financials'
import News from './News'
import AIPreview from './AIPreview'

const TABS = ['Overview', 'Financials', 'News', 'AI Preview']

export default function TickerDashboard({ ticker, item, onRefresh }) {
  const [tab, setTab] = useState(0)
  const [snapshot, setSnapshot] = useState(null)
  const [earningsDate, setEarningsDate] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    setSnapshot(null)
    setEarningsDate(null)
    setTab(0)

    Promise.all([
      api.getSnapshot(ticker),
      api.getEarningsDate(ticker),
    ]).then(([snap, dateRes]) => {
      setSnapshot(snap)
      setEarningsDate(dateRes.date)
    }).catch(console.error)
      .finally(() => setLoading(false))
  }, [ticker])

  return (
    <div className="px-10 py-10 max-w-5xl mx-auto w-full">
      {/* Header */}
      <div className="mb-10">
        <div className="flex items-baseline gap-4 mb-3">
          <h1 className="text-4xl font-bold text-white tracking-tight">{ticker}</h1>
          {snapshot && (
            <span className="text-slate-400 text-lg">{snapshot.name}</span>
          )}
        </div>
        {earningsDate && (
          <div className="inline-flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-sm font-medium px-4 py-2 rounded-full">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Next Earnings: {earningsDate}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 bg-[#111318] p-1.5 rounded-2xl w-fit border border-[#1e2030]">
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setTab(i)}
            className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition ${
              tab === i
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="flex items-center gap-3 text-slate-500 py-24 justify-center">
          <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          Loading data...
        </div>
      ) : (
        <>
          {tab === 0 && <Overview snapshot={snapshot} item={item} ticker={ticker} onRefresh={onRefresh} />}
          {tab === 1 && <Financials ticker={ticker} />}
          {tab === 2 && <News ticker={ticker} companyName={snapshot?.name || ''} />}
          {tab === 3 && <AIPreview ticker={ticker} snapshot={snapshot} />}
        </>
      )}
    </div>
  )
}
