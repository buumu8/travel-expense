import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { initLiff } from './lib/liff'
import './index.css'

async function boot() {
  try {
    await initLiff()
  } catch (e) {
    console.error('LIFF init failed', e)
  }
  // Invite links arrive as ?join=CODE → convert to hash route
  const join = new URLSearchParams(window.location.search).get('join')
  if (join) {
    window.history.replaceState(null, '', `${window.location.pathname}#/join/${encodeURIComponent(join)}`)
  }
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </React.StrictMode>,
  )
}
boot()