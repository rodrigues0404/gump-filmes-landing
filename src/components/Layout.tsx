import { Outlet } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { WhatsAppButton } from '@/components/WhatsAppButton'

export default function Layout() {
  return (
    <>
      <main className="bg-background">
        <Outlet />
      </main>
      <WhatsAppButton />
      <Toaster richColors theme="dark" />
    </>
  )
}
