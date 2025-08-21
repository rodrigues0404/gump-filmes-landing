/* Main entry point for the application - renders the root React component */
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { AuthProvider } from './contexts/AuthContext'
import './main.css'

// Configuração de logs seguros - SEMPRE bloquear logs sensíveis
const blockedTerms = [
  'access_token',
  'refresh_token', 
  'GoTrueClient',
  '#getSession()',
  'session from storage',
  '#_saveSession()',
  '#_autoRefreshTokenTick()',
  '#_acquireLock',
  '#_useSession',
  '#__loadSession()',
  'eyJ', // Bloquear qualquer JWT
  'Bearer ',
  'authorization:',
  'supabase_auth_token'
]

const filterLogs = (originalMethod: any) => (...args: any[]) => {
  const message = args.join(' ')
  if (blockedTerms.some(term => message.includes(term))) {
    return // Bloquear logs que contenham tokens sensíveis
  }
  originalMethod.apply(console, args)
}

console.log = filterLogs(console.log)
console.debug = filterLogs(console.debug)
console.info = filterLogs(console.info)

createRoot(document.getElementById('root')!).render(
  <AuthProvider>
    <App />
  </AuthProvider>
)
