import React, { useState, useEffect } from 'react'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Search,
  Filter,
  MoreHorizontal,
  Calendar,
  User,
  Tag,
  Image,
  Video,
  FileImage,
  Settings,
  Grid3X3,
  List
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ProjectService } from '@/services/projectService'
import { useCategories } from '@/hooks/useProjects'
import { getAssetUrl } from '@/lib/supabase'
import { ProjectFormModal } from './ProjectFormModal'
import { ProjectDeleteModal } from './ProjectDeleteModal'
import { ProjectAssetManager } from './ProjectAssetManager'
import { CategoryManager } from './CategoryManager'
import { DraggableProjectList } from './DraggableProjectList'
import { useDebounce } from '@/hooks/useDebounce'
import type { Project } from '@/types/database'
import { cn } from '@/lib/utils'

interface ProjectManagerProps {
  className?: string
}

export const ProjectManager: React.FC<ProjectManagerProps> = ({ className }) => {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  
  // Debounce search term to avoid too many API calls
  const debouncedSearchTerm = useDebounce(searchTerm, 300)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [deletingProject, setDeletingProject] = useState<Project | null>(null)
  const [managingAssets, setManagingAssets] = useState<Project | null>(null)
  const [showCategoryManager, setShowCategoryManager] = useState(false)

  const { categories } = useCategories()

  const loadProjects = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const result = await ProjectService.getProjects({
        page: currentPage,
        limit: 12,
        category: selectedCategory === 'all' ? undefined : selectedCategory || undefined,
        status: selectedStatus === 'all' ? undefined : selectedStatus || undefined,
        search: debouncedSearchTerm || undefined
      })

      setProjects(result.projects)
      setTotalPages(result.totalPages)
      setTotal(result.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar projetos')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProjects()
  }, [currentPage, selectedCategory, selectedStatus, debouncedSearchTerm])

  const handleCreateProject = async (projectData: any) => {
    try {
      await ProjectService.createProject(projectData)
      setShowCreateModal(false)
      loadProjects()
    } catch (err) {
      console.error('Erro ao criar projeto:', err)
    }
  }

  const handleUpdateProject = async (projectData: any) => {
    if (!editingProject) return
    
    try {
      await ProjectService.updateProject(editingProject.id, projectData)
      setEditingProject(null)
      loadProjects()
    } catch (err) {
      console.error('Erro ao atualizar projeto:', err)
    }
  }

  const handleDeleteProject = async () => {
    if (!deletingProject) return
    
    try {
      await ProjectService.deleteProject(deletingProject.id)
      setDeletingProject(null)
      loadProjects()
    } catch (err) {
      console.error('Erro ao deletar projeto:', err)
    }
  }

  const handleReorderProjects = async (projectIds: string[]) => {
    try {
      await ProjectService.reorderProjects(projectIds)
      loadProjects()
    } catch (err) {
      console.error('Erro ao reordenar projetos:', err)
      throw err
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      draft: 'secondary',
      published: 'default',
      archived: 'outline'
    } as const

    const labels = {
      draft: 'Rascunho',
      published: 'Publicado',
      archived: 'Arquivado'
    }

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>
        {labels[status as keyof typeof labels] || status}
      </Badge>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  const getProjectThumbnail = (project: Project) => {
    // Buscar thumbnail nos assets do projeto
    const thumbnailAsset = project.project_assets?.find(
      (asset: any) => asset.type === 'thumbnail'
    )
    
    if (thumbnailAsset) {
      return getAssetUrl(thumbnailAsset.file_path)
    }
    
    // Fallback: buscar primeiro frame
    const frameAsset = project.project_assets?.find(
      (asset: any) => asset.type === 'frame'
    )
    
    if (frameAsset) {
      return getAssetUrl(frameAsset.file_path)
    }
    
    return null
  }

  if (loading && projects.length === 0) {
    return (
      <div className={cn("space-y-6", className)}>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Projetos</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-32 bg-gray-200 rounded mb-4"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Projetos</h2>
          <p className="text-gray-600">
            {total} projeto{total !== 1 ? 's' : ''} encontrado{total !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={() => setShowCategoryManager(true)}
          >
            <Settings className="h-4 w-4 mr-2" />
            Categorias
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Novo Projeto
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar projetos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.slug}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="draft">Rascunho</SelectItem>
                <SelectItem value="published">Publicado</SelectItem>
                <SelectItem value="archived">Arquivado</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex border rounded-lg">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="rounded-r-none"
              >
                <Grid3X3 className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="rounded-l-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-600">{error}</p>
            <Button 
              variant="outline" 
              onClick={loadProjects}
              className="mt-2"
            >
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Projects Display */}
      {projects.length === 0 && !loading ? (
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <div className="text-gray-400 mb-4">
              <Video className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum projeto encontrado
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || selectedCategory || selectedStatus
                ? 'Tente ajustar os filtros ou criar um novo projeto.'
                : 'Comece criando seu primeiro projeto.'}
            </p>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Projeto
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === 'list' ? (
        <DraggableProjectList
          projects={projects}
          categories={categories}
          onReorder={handleReorderProjects}
          onEdit={setEditingProject}
          onDelete={setDeletingProject}
          onViewAssets={setManagingAssets}
          loading={loading}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Card key={project.id} className="group hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate">
                      {project.title}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      {getStatusBadge(project.status)}
                      {project.featured && (
                        <Badge variant="outline" className="text-xs">
                          Destaque
                        </Badge>
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setManagingAssets(project)}>
                        <Eye className="h-4 w-4 mr-2" />
                        Ver Assets
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setEditingProject(project)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => setDeletingProject(project)}
                        className="text-red-600"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Deletar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent>
                {/* Project Thumbnail */}
                <div className="aspect-video bg-gray-100 rounded-lg mb-4 flex items-center justify-center overflow-hidden">
                  {(() => {
                    const thumbnailUrl = getProjectThumbnail(project)
                    return thumbnailUrl ? (
                      <img 
                        src={thumbnailUrl} 
                        alt={project.title}
                        className="w-full h-full object-cover rounded-lg transition-transform group-hover:scale-105"
                        onError={(e) => {
                          // Fallback se a imagem não carregar
                          e.currentTarget.style.display = 'none'
                          e.currentTarget.nextElementSibling?.classList.remove('hidden')
                        }}
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-gray-400">
                        <Video className="h-8 w-8 mb-2" />
                        <span className="text-xs">Sem thumbnail</span>
                      </div>
                    )
                  })()}
                </div>

                {/* Project info */}
                <div className="space-y-2">
                  {project.description && (
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {project.description}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    {project.client && (
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {project.client}
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(project.created_at)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <Tag className="h-3 w-3 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      {categories.find(c => c.slug === project.category)?.name || project.category}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            variant="outline"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(currentPage - 1)}
          >
            Anterior
          </Button>
          <span className="flex items-center px-4 text-sm text-gray-600">
            Página {currentPage} de {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(currentPage + 1)}
          >
            Próxima
          </Button>
        </div>
      )}

      {/* Modals */}
      <ProjectFormModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateProject}
        categories={categories}
      />

      <ProjectFormModal
        open={!!editingProject}
        onClose={() => setEditingProject(null)}
        onSubmit={handleUpdateProject}
        project={editingProject}
        categories={categories}
      />

      <ProjectDeleteModal
        open={!!deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleDeleteProject}
        project={deletingProject}
      />

      <ProjectAssetManager
        open={!!managingAssets}
        onClose={() => setManagingAssets(null)}
        project={managingAssets}
      />

      <CategoryManager
        open={showCategoryManager}
        onClose={() => setShowCategoryManager(false)}
        onCategoryChange={() => {
          // Reload categories in the useCategories hook
          window.location.reload() // Simple reload for now
        }}
      />
    </div>
  )
}