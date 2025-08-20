import { useEffect } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ProjectUpload } from '@/components/admin/ProjectUpload'
import { HeroSettingsManager } from '@/components/admin/HeroSettingsManager'
import { BudgetRequestsManager } from '@/components/admin/BudgetRequestsManager'

const AdminDemo = () => {
  // Apply admin theme to body
  useEffect(() => {
    document.body.classList.add('admin-theme')
    return () => {
      document.body.classList.remove('admin-theme')
    }
  }, [])

  return (
    <div className="min-h-screen bg-gray-50 py-8 admin-theme">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-center mb-8">
          Painel Administrativo - Demo
        </h1>
        
        <Tabs defaultValue="budgets" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="budgets">Orçamentos</TabsTrigger>
            <TabsTrigger value="hero">Configurações da Hero</TabsTrigger>
            <TabsTrigger value="projects">Gerenciar Projetos</TabsTrigger>
          </TabsList>

          <TabsContent value="budgets">
            <BudgetRequestsManager />
          </TabsContent>

          <TabsContent value="hero">
            <HeroSettingsManager />
          </TabsContent>

          <TabsContent value="projects">
            <ProjectUpload />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default AdminDemo