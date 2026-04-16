import { useState } from 'react'
import Markdown from 'react-markdown'
import { api } from '../api'

export default function AIPreview({ ticker, snapshot }) {
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const generate = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await api.generatePreview(ticker)
      setPreview(res.preview)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const download = () => {
    const blob = new Blob([preview], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${ticker}_earnings_preview.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      {/* Header card */}
      <div className="bg-[#111318] border border-[#1e2030] rounded-xl p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-200 mb-1">AI Earnings Preview</h3>
            <p className="text-xs text-slate-500">
              Powered by Claude — analyzes live financial data and recent news to generate a structured earnings preview.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            {preview && (
              <button
                onClick={download}
                className="flex items-center gap-1.5 bg-[#1a1c26] hover:bg-[#22253a] border border-[#2a2d3e] text-slate-300 text-xs font-medium px-3 py-2 rounded-lg transition"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Export MD
              </button>
            )}
            <button
              onClick={generate}
              disabled={loading}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-900 disabled:text-indigo-600 text-white text-xs font-medium px-4 py-2 rounded-lg transition"
            >
              {loading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  {preview ? 'Regenerate' : 'Generate Preview'}
                </>
              )}
            </button>
          </div>
        </div>
        {error && <p className="text-red-400 text-xs mt-3">{error}</p>}
      </div>

      {/* Preview output */}
      {preview && (
        <div className="bg-[#111318] border border-[#1e2030] rounded-xl p-6">
          <div className="prose prose-sm prose-invert max-w-none
            prose-headings:text-slate-200 prose-headings:font-semibold
            prose-h2:text-base prose-h2:border-b prose-h2:border-[#1e2030] prose-h2:pb-2 prose-h2:mb-3
            prose-p:text-slate-400 prose-p:leading-relaxed
            prose-li:text-slate-400 prose-li:leading-relaxed
            prose-strong:text-slate-300
            prose-a:text-indigo-400">
            <Markdown>{preview}</Markdown>
          </div>
        </div>
      )}

      {!preview && !loading && (
        <div className="flex flex-col items-center justify-center py-16 text-slate-600">
          <svg className="w-12 h-12 mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <p className="text-sm">Click "Generate Preview" to get an AI-powered earnings analysis</p>
        </div>
      )}
    </div>
  )
}
