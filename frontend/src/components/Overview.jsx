import { useState } from 'react'
import { api } from '../api'

function MetricCard({ label, value }) {
  return (
    <div className="bg-[#111318] border border-[#1e2030] rounded-2xl px-6 py-7">
      <p className="text-xs text-slate-500 mb-3 uppercase tracking-wider">{label}</p>
      <p className="text-2xl font-semibold text-white">{value ?? 'N/A'}</p>
    </div>
  )
}

function fmtLarge(val) {
  if (val == null) return 'N/A'
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`
  return `$${val.toLocaleString()}`
}

function fmtPct(val) {
  return val != null ? `${(val * 100).toFixed(1)}%` : 'N/A'
}

function fmtVal(val, prefix = '', suffix = '') {
  return val != null ? `${prefix}${val.toFixed(2)}${suffix}` : 'N/A'
}

const BIAS_STYLES = {
  long: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30',
  short: 'text-red-400 bg-red-400/10 border-red-400/30',
  neutral: 'text-slate-400 bg-slate-400/10 border-slate-400/20',
}

export default function Overview({ snapshot, item, ticker, onRefresh }) {
  const [bias, setBias] = useState(item?.bias || 'neutral')
  const [notes, setNotes] = useState(item?.notes || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [removing, setRemoving] = useState(false)

  if (!snapshot) return null

  const metrics = [
    { label: 'Price', value: fmtVal(snapshot.price, '$') },
    { label: 'Market Cap', value: fmtLarge(snapshot.market_cap) },
    { label: 'P/E (Trailing)', value: fmtVal(snapshot.pe_ratio, '', 'x') },
    { label: 'P/E (Forward)', value: fmtVal(snapshot.forward_pe, '', 'x') },
    { label: 'EPS (TTM)', value: fmtVal(snapshot.eps_trailing, '$') },
    { label: 'EPS (Fwd)', value: fmtVal(snapshot.eps_forward, '$') },
    { label: 'Gross Margin', value: fmtPct(snapshot.gross_margin) },
    { label: 'Revenue Growth', value: fmtPct(snapshot.revenue_growth) },
    { label: '52W High', value: fmtVal(snapshot['52w_high'], '$') },
    { label: '52W Low', value: fmtVal(snapshot['52w_low'], '$') },
    { label: 'Analyst Target', value: fmtVal(snapshot.analyst_target, '$') },
    { label: 'Revenue', value: fmtLarge(snapshot.revenue) },
  ]

  const handleSave = async () => {
    setSaving(true)
    try {
      await api.updateTicker(ticker, { bias, notes })
      setSaved(true)
      await onRefresh()
      setTimeout(() => setSaved(false), 2000)
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async () => {
    if (!confirm(`Remove ${ticker} from watchlist?`)) return
    setRemoving(true)
    await api.removeTicker(ticker)
    await onRefresh()
  }

  return (
    <div className="space-y-8">
      {/* Metadata */}
      <div className="flex items-center gap-4 text-sm text-slate-500 pt-2">
        <span className="bg-[#111318] border border-[#1e2030] px-4 py-2 rounded-xl">{snapshot.sector || 'N/A'}</span>
        <span className={`px-4 py-2 rounded-xl border capitalize font-medium ${BIAS_STYLES[item?.bias] || BIAS_STYLES.neutral}`}>
          {item?.bias || 'neutral'}
        </span>
        <span className="text-slate-600">Recommendation: <span className="text-slate-400 uppercase">{snapshot.recommendation || 'N/A'}</span></span>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-4 gap-4">
        {metrics.map(m => <MetricCard key={m.label} {...m} />)}
      </div>

      {/* Notes */}
      <div className="bg-[#111318] border border-[#1e2030] rounded-2xl p-7">
        <h3 className="text-base font-semibold text-slate-200 mb-6">My Notes</h3>

        <div className="space-y-1.5 mb-5">
          <label className="text-xs text-slate-500">Bias</label>
          <div className="flex gap-3">
            {['neutral', 'long', 'short'].map(b => (
              <button
                key={b}
                onClick={() => setBias(b)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border capitalize transition ${
                  bias === b ? BIAS_STYLES[b] : 'text-slate-500 border-[#2a2d3e] hover:border-slate-500 hover:text-slate-300'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 mb-6">
          <label className="text-xs text-slate-500">Notes</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Add your research notes here..."
            rows={5}
            className="w-full bg-[#0a0b0f] border border-[#2a2d3e] rounded-xl px-4 py-3.5 text-sm text-slate-300 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition resize-none leading-relaxed"
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-6 py-3 rounded-xl transition"
          >
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Notes'}
          </button>
          <button
            onClick={handleRemove}
            disabled={removing}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-sm font-semibold px-6 py-3 rounded-xl transition"
          >
            {removing ? 'Removing...' : 'Remove from Watchlist'}
          </button>
        </div>
      </div>
    </div>
  )
}
