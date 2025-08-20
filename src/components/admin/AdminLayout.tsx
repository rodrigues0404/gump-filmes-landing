import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { 
  LayoutDashboard, 
  Upload, 
  Settings, 
  FileText, 
  Menu, 
  X,
  LogOut,
  User,
  Building2,
  Users
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { useAdminAuth } from '@/hooks/useAdminAuth'

interface AdminLayoutProps {
  children?: React.ReactNode
  currentSection?: 'dashboard' | 'projects' | 'uploads' | 'settings' | 'budget'
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ currentSection }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { signOut, user } = useAdminAuth()

  const navigationItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      path: '/admin',
      description: 'Visão geral e estatísticas'
    },
    {
      id: 'projects',
      label: 'Projetos',
      icon: Upload,
      path: '/admin/projects',
      description: 'Gerenciar projetos e assets'
    },
    {
      id: 'budgets',
      label: 'Orçamentos',
      icon: FileText,
      path: '/admin/budgets',
      description: 'Solicitações de orçamento'
    },
    {
      id: 'brands',
      label: 'Marcas',
      icon: Building2,
      path: '/admin/brands',
      description: 'Gerenciar logos das empresas'
    },
    {
      id: 'users',
      label: 'Usuários',
      icon: Users,
      path: '/admin/users',
      description: 'Gerenciar usuários administradores'
    },
    {
      id: 'settings',
      label: 'Configurações',
      icon: Settings,
      path: '/admin/settings',
      description: 'Configurações do site'
    }
  ]

  const isActive = (path: string) => {
    if (path === '/admin') {
      return location.pathname === '/admin'
    }
    return location.pathname.startsWith(path)
  }

  const handleNavigation = (path: string) => {
    navigate(path)
    setSidebarOpen(false)
  }

  const handleLogout = async () => {
    await signOut()
  }

  // Apply admin theme to body
  useEffect(() => {
    document.body.classList.add('admin-theme')
    return () => {
      document.body.classList.remove('admin-theme')
    }
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 admin-theme">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">G</span>
              </div>
              <span className="font-semibold text-gray-900">Admin Panel</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item.path)
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigation(item.path)}
                  className={cn(
                    "w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors",
                    active 
                      ? "bg-orange-50 text-orange-700 border border-orange-200" 
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  <Icon className={cn(
                    "h-5 w-5",
                    active ? "text-orange-600" : "text-gray-400"
                  )} />
                  <div className="flex-1">
                    <div className="font-medium">{item.label}</div>
                    <div className="text-xs text-gray-500">{item.description}</div>
                  </div>
                </button>
              )
            })}
          </nav>

          <Separator />

          {/* User section */}
          <div className="p-4 space-y-2">
            <div className="flex items-center space-x-3 px-3 py-2">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                <User className="h-4 w-4 text-gray-600" />
              </div>
              <div className="flex-1">
                <div className="font-medium text-sm">Administrador</div>
                <div className="text-xs text-gray-500">{user?.email || 'admin@gumpfilmes.com'}</div>
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-gray-600 hover:text-red-600"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="bg-white shadow-sm border-b sticky top-0 z-10">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              
              <div>
                <h1 className="text-xl font-semibold text-gray-900">
                  {navigationItems.find(item => isActive(item.path))?.label || 'Admin'}
                </h1>
                <p className="text-sm text-gray-500">
                  {navigationItems.find(item => isActive(item.path))?.description || 'Painel administrativo'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/')}
              >
                Ver Site
              </Button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout