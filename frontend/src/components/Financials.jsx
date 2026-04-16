import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, Area, AreaChart,
} from 'recharts'
import { api } from '../api'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#1a1c26] border border-[#2a2d3e] rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ color: p.color }}>
          {p.name}: <span className="font-semibold">${Number(p.value).toFixed(2)}</span>
        </p>
      ))}
    </div>
  )
}

const PriceTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#1a1c26] border border-[#2a2d3e] rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      <p className="text-indigo-400 font-semibold">${Number(payload[0].value).toFixed(2)}</p>
    </div>
  )
}

export default function Financials({ ticker }) {
  const [earnings, setEarnings] = useState([])
  const [price, setPrice] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([api.getEarnings(ticker), api.getPrice(ticker)])
      .then(([e, p]) => {
        setEarnings(e.slice(0, 4).reverse())
        setPrice(p)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [ticker])

  if (loading) return (
    <div className="flex items-center gap-3 text-slate-500 py-16 justify-center">
      <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      Loading charts...
    </div>
  )

  return (
    <div className="space-y-6">
      {/* EPS Chart */}
      <div className="bg-[#111318] border border-[#1e2030] rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-5">EPS — Actual vs Estimate</h3>
        {earnings.length === 0 ? (
          <p className="text-slate-500 text-sm">No EPS data available.</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={earnings} barCategoryGap="30%">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2030" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
              <Bar dataKey="estimate" name="Estimate" fill="#475569" radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" name="Actual" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Price Chart */}
      <div className="bg-[#111318] border border-[#1e2030] rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-5">90-Day Price Performance</h3>
        {price.length === 0 ? (
          <p className="text-slate-500 text-sm">No price data available.</p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={price}>
              <defs>
                <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2030" />
              <XAxis
                dataKey="date"
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={Math.floor(price.length / 6)}
              />
              <YAxis
                tick={{ fill: '#64748b', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip content={<PriceTooltip />} />
              <Area
                type="monotone"
                dataKey="close"
                stroke="#6366f1"
                strokeWidth={2}
                fill="url(#priceGrad)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
