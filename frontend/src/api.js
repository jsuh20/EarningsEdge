const BASE = import.meta.env.VITE_API_URL || '/api'

async function req(path, options = {}) {
  const res = await fetch(BASE + path, options)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || res.statusText)
  }
  return res.json()
}

export const api = {
  getWatchlist: () => req('/watchlist'),
  addTicker: (ticker, bias) =>
    req('/watchlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticker, bias }),
    }),
  removeTicker: (ticker) => req(`/watchlist/${ticker}`, { method: 'DELETE' }),
  updateTicker: (ticker, data) =>
    req(`/watchlist/${ticker}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),

  getSnapshot: (ticker) => req(`/snapshot/${ticker}`),
  getEarnings: (ticker) => req(`/earnings/${ticker}`),
  getPrice: (ticker) => req(`/price/${ticker}`),
  getNews: (ticker, company = '') =>
    req(`/news/${ticker}?company=${encodeURIComponent(company)}`),
  getEarningsDate: (ticker) => req(`/earnings-date/${ticker}`),
  generatePreview: (ticker) =>
    req(`/preview/${ticker}`, { method: 'POST' }),
}
