import { useEffect, useState } from 'react'
import { api } from '../api'

export default function News({ ticker, companyName }) {
  const [news, setNews] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    setLoading(true)
    api.getNews(ticker, companyName)
      .then(setNews)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [ticker])

  if (loading) return (
    <div className="flex items-center gap-3 text-slate-500 py-16 justify-center">
      <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      Fetching headlines...
    </div>
  )

  if (news.length === 0) return (
    <p className="text-slate-500 text-sm py-8 text-center">No recent news found.</p>
  )

  return (
    <div className="space-y-2">
      {news.map((article, i) => (
        <div
          key={i}
          className="bg-[#111318] border border-[#1e2030] rounded-xl overflow-hidden"
        >
          <button
            onClick={() => setExpanded(expanded === i ? null : i)}
            className="w-full text-left px-5 py-4 flex items-start justify-between gap-4 hover:bg-[#161822] transition"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-medium text-indigo-400 bg-indigo-400/10 px-2 py-0.5 rounded">
                  {article.source || 'Unknown'}
                </span>
                <span className="text-[11px] text-slate-500">{article.date}</span>
              </div>
              <p className="text-sm text-slate-200 font-medium leading-snug line-clamp-2">
                {article.title}
              </p>
            </div>
            <svg
              className={`w-4 h-4 text-slate-500 shrink-0 mt-0.5 transition-transform ${expanded === i ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {expanded === i && (
            <div className="px-5 pb-4 border-t border-[#1e2030]">
              {article.snippet && (
                <p className="text-sm text-slate-400 mt-3 leading-relaxed">{article.snippet}</p>
              )}
              {article.url && (
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 mt-3 transition"
                >
                  Read full article
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
