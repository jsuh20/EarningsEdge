import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import TickerDashboard from './components/TickerDashboard'
import { api } from './api'

export default function App() {
  const [watchlist, setWatchlist] = useState([])
  const [selected, setSelected] = useState(null)

  const loadWatchlist = async () => {
    try {
      const data = await api.getWatchlist()
      setWatchlist(data)
      if (data.length > 0 && !selected) {
        setSelected(data[0].ticker)
      }
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => { loadWatchlist() }, [])

  const selectedItem = watchlist.find(w => w.ticker === selected) || {}

  return (
    <div className="flex h-screen bg-[#0a0b0f] text-slate-200 overflow-hidden">
      <Sidebar
        watchlist={watchlist}
        selected={selected}
        onSelect={setSelected}
        onRefresh={loadWatchlist}
      />
      <main className="flex-1 overflow-y-auto">
        {selected ? (
          <TickerDashboard
            ticker={selected}
            item={selectedItem}
            onRefresh={loadWatchlist}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <svg className="w-16 h-16 mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
            </svg>
            <p className="text-lg font-medium">Add a ticker to get started</p>
            <p className="text-sm mt-1">Use the sidebar to add stocks to your watchlist</p>
          </div>
        )}
      </main>
    </div>
  )
}
