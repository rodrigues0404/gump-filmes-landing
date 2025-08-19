import { Outlet } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'

export default function Layout() {
  return (
    <>
      <main className="bg-background">
        <Outlet />
      </main>
      <Toaster richColors theme="dark" />
    </>
  )
}
