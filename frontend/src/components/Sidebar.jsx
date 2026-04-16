import { useState } from 'react'
import { api } from '../api'

const BIAS_COLORS = {
  long: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
  short: 'text-red-400 bg-red-400/10 border-red-400/30',
  neutral: 'text-slate-400 bg-slate-400/10 border-slate-400/30',
}

export default function Sidebar({ watchlist, selected, onSelect, onRefresh }) {
  const [ticker, setTicker] = useState('')
  const [bias, setBias] = useState('neutral')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!ticker.trim()) return
    setLoading(true)
    setError('')
    try {
      await api.addTicker(ticker.trim().toUpperCase(), bias)
      setTicker('')
      setBias('neutral')
      await onRefresh()
      onSelect(ticker.trim().toUpperCase())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <aside className="w-80 flex flex-col bg-[#0e0f15] border-r border-[#1e2030] shrink-0">
      {/* Header */}
      <div className="px-7 py-8 border-b border-[#1e2030]">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-900/40">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
          </div>
          <span className="font-bold text-white text-lg tracking-tight">EarningsEdge</span>
        </div>
        <p className="text-xs text-slate-500 ml-13 pl-0.5">AI-Powered Earnings Research</p>
      </div>

      {/* Add Ticker */}
      <div className="px-7 py-8 border-b border-[#1e2030]">
        <p className="text-sm font-semibold text-slate-300 mb-6">Add Ticker</p>
        <form onSubmit={handleAdd} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-sm text-slate-400 font-medium">Symbol</label>
            <input
              value={ticker}
              onChange={e => setTicker(e.target.value.toUpperCase())}
              placeholder="e.g. NVDA"
              className="w-full bg-[#161822] border border-[#2a2d3e] rounded-xl px-4 py-4 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm text-slate-400 font-medium">Bias</label>
            <select
              value={bias}
              onChange={e => setBias(e.target.value)}
              className="w-full bg-[#161822] border border-[#2a2d3e] rounded-xl px-4 py-4 text-sm text-slate-300 focus:outline-none focus:border-indigo-500 transition"
            >
              <option value="neutral">Neutral</option>
              <option value="long">Long</option>
              <option value="short">Short</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading || !ticker.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:text-indigo-600 text-white text-sm font-semibold rounded-xl py-4 transition"
          >
            {loading ? 'Adding...' : 'Add to Watchlist'}
          </button>
          {error && <p className="text-red-400 text-xs">{error}</p>}
        </form>
      </div>

      {/* Watchlist */}
      <div className="flex-1 overflow-y-auto px-5 py-6">
        <p className="text-sm font-semibold text-slate-300 mb-4 px-2">Watchlist</p>
        {watchlist.length === 0 ? (
          <p className="text-xs text-slate-600 px-2 mt-1">No tickers yet.</p>
        ) : (
          <div className="space-y-2">
            {watchlist.map(item => (
              <button
                key={item.ticker}
                onClick={() => onSelect(item.ticker)}
                className={`w-full flex items-center justify-between px-4 py-4 rounded-xl text-left transition ${
                  selected === item.ticker
                    ? 'bg-indigo-600/20 border border-indigo-500/40 text-white'
                    : 'hover:bg-[#161822] text-slate-300 border border-transparent'
                }`}
              >
                <span className="font-bold text-base tracking-wide">{item.ticker}</span>
                <span className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border capitalize ${BIAS_COLORS[item.bias] || BIAS_COLORS.neutral}`}>
                  {item.bias}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
