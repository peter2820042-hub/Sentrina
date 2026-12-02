import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './mobile.css'
import './fetchInterceptor.js'
import App from './App.jsx'

const configuredBasePath = import.meta.env.BASE_URL.replace(/\/$/, '')
const routerBasename =
  configuredBasePath &&
  (window.location.pathname === configuredBasePath ||
    window.location.pathname.startsWith(`${configuredBasePath}/`))
    ? configuredBasePath
    : '/'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter
      basename={routerBasename}
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}
    >
      <App />
    </BrowserRouter>
  </StrictMode>,
)
