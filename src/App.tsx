/* Main App Component - Handles routing (using react-router-dom), query client and other providers - use this file to add all routes */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SEOHead } from '@/components/SEOHead'
import Index from './pages/Index'
import NotFound from './pages/NotFound'
import Layout from './components/Layout'
import AdminLayout from './components/admin/AdminLayout'
import ProtectedAdminRoute from './components/admin/ProtectedAdminRoute'
import AdminLogin from './pages/AdminLogin'
import AdminUnauthorized from './pages/AdminUnauthorized'
import AdminDashboard from './pages/AdminDashboard'
import AdminProjects from './pages/AdminProjects'
import AdminBudgets from './pages/AdminBudgets'
import AdminBrands from './pages/AdminBrands'
import AdminSettings from './pages/AdminSettings'
import AdminUsers from './pages/AdminUsers'
import AdminUserRegister from './pages/AdminUserRegister'
import AdminPasswordReset from './pages/AdminPasswordReset'
import { AuthRecovery } from './pages/AuthRecovery'
import UploadTest from './pages/UploadTest'
import VideoUploadTest from './pages/VideoUploadTest'
import ImageUploadTest from './pages/ImageUploadTest'
import LayoutDebugPage from './pages/LayoutDebugPage'


// ONLY IMPORT AND RENDER WORKING PAGES, NEVER ADD PLACEHOLDER COMPONENTS OR PAGES IN THIS FILE
// AVOID REMOVING ANY CONTEXT PROVIDERS FROM THIS FILE (e.g. TooltipProvider, Toaster, Sonner)

const App = () => (
  <BrowserRouter
    future={{ v7_startTransition: false, v7_relativeSplatPath: false }}
  >
    <TooltipProvider>
      <SEOHead />
      <Toaster />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Index />} />
          {/* ADD ALL CUSTOM ROUTES MUST BE ADDED HERE */}
        </Route>
        
        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/unauthorized" element={<AdminUnauthorized />} />
        <Route path="/admin/reset-password" element={<AdminPasswordReset />} />
        <Route path="/admin/auth-recovery" element={<AuthRecovery />} />
        
        {/* User Registration - Outside protected routes so it can handle its own auth */}
        <Route path="/admin/users/register" element={<AdminUserRegister />} />
        
        <Route path="/admin" element={
          <ProtectedAdminRoute>
            <AdminLayout />
          </ProtectedAdminRoute>
        }>
          <Route index element={<AdminDashboard />} />
          <Route path="projects" element={<AdminProjects />} />
          <Route path="budgets" element={<AdminBudgets />} />
          <Route path="brands" element={<AdminBrands />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="upload-test" element={<UploadTest />} />
          <Route path="video-upload-test" element={<VideoUploadTest />} />
          <Route path="image-upload-test" element={<ImageUploadTest />} />
          <Route path="layout-debug" element={<LayoutDebugPage />} />

          {/* Additional admin routes will be added here in future tasks */}
        </Route>
        
        <Route path="*" element={<NotFound />} />
      </Routes>
    </TooltipProvider>
  </BrowserRouter>
)

export default App
