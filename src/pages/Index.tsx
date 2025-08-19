import { useState } from 'react'
import { HeroSection } from '@/components/sections/HeroSection'
import { BrandsSection } from '@/components/sections/BrandsSection'
import { PortfolioSection } from '@/components/sections/PortfolioSection'
import { Footer } from '@/components/Footer'
import { OrcamentoModal } from '@/components/modals/OrcamentoModal'
import { ProjectDetailModal } from '@/components/modals/ProjectDetailModal'
import { Project } from '@/types'

const Index = () => {
  const [isOrcamentoModalOpen, setIsOrcamentoModalOpen] = useState(false)
  const [selectedProject, setSelectedProject] = useState<Project | null>(null)

  const handleProjectClick = (project: Project) => {
    setSelectedProject(project)
  }

  const handleCloseProjectModal = () => {
    setSelectedProject(null)
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <HeroSection onOrcamentoClick={() => setIsOrcamentoModalOpen(true)} />
      <BrandsSection />
      <PortfolioSection onProjectClick={handleProjectClick} />
      <Footer />

      <OrcamentoModal
        isOpen={isOrcamentoModalOpen}
        onOpenChange={setIsOrcamentoModalOpen}
      />
      <ProjectDetailModal
        project={selectedProject}
        isOpen={!!selectedProject}
        onOpenChange={handleCloseProjectModal}
      />
    </div>
  )
}

export default Index
