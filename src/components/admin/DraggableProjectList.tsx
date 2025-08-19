import React, { useState } from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { 
  GripVertical, 
  Edit, 
  Trash2, 
  Eye,
  MoreHorizontal,
  Calendar,
  User,
  Tag,
  Video
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { ProjectService } from '@/services/projectService'
import { getAssetUrl } from '@/lib/supabase'
import type { Project, Category } from '@/types/database'
import { cn } from '@/lib/utils'

interface SortableProjectItemProps {
  project: Project
  categories: Category[]
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
  onViewAssets: (project: Project) => void
}

const SortableProjectItem: React.FC<SortableProjectItemProps> = ({
  project,
  categories,
  onEdit,
  onDelete,
  onViewAssets
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: project.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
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

  return (
    <Card 
      ref={setNodeRef} 
      style={style} 
      className={cn(
        "group hover:shadow-md transition-shadow",
        isDragging && "opacity-50 shadow-lg"
      )}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-100 rounded"
          >
            <GripVertical className="h-4 w-4 text-gray-400" />
          </div>

          {/* Thumbnail */}
          <div className="w-16 h-12 bg-gray-100 rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
            {(() => {
              const thumbnailUrl = getProjectThumbnail(project)
              return thumbnailUrl ? (
                <img 
                  src={thumbnailUrl} 
                  alt={project.title}
                  className="w-full h-full object-cover rounded"
                />
              ) : (
                <Video className="h-6 w-6 text-gray-400" />
              )
            })()}
          </div>

          {/* Project Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-medium truncate">{project.title}</h3>
                <div className="flex items-center gap-2 mt-1">
                  {getStatusBadge(project.status)}
                  {project.featured && (
                    <Badge variant="outline" className="text-xs">
                      Destaque
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {project.description && (
              <p className="text-sm text-gray-600 line-clamp-1 mt-1">
                {project.description}
              </p>
            )}
            
            <div className="flex items-center gap-4 text-xs text-gray-500 mt-2">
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
              <div className="flex items-center gap-1">
                <Tag className="h-3 w-3" />
                {categories.find(c => c.slug === project.category)?.name || project.category}
              </div>
            </div>
          </div>

          {/* Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onViewAssets(project)}>
                <Eye className="h-4 w-4 mr-2" />
                Ver Assets
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(project)}>
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => onDelete(project)}
                className="text-red-600"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Deletar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  )
}

interface DraggableProjectListProps {
  projects: Project[]
  categories: Category[]
  onReorder: (projectIds: string[]) => Promise<void>
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
  onViewAssets: (project: Project) => void
  loading?: boolean
}

export const DraggableProjectList: React.FC<DraggableProjectListProps> = ({
  projects,
  categories,
  onReorder,
  onEdit,
  onDelete,
  onViewAssets,
  loading = false
}) => {
  const [items, setItems] = useState(projects)
  const [isReordering, setIsReordering] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Update items when projects prop changes
  React.useEffect(() => {
    setItems(projects)
  }, [projects])

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (active.id !== over?.id) {
      const oldIndex = items.findIndex((item) => item.id === active.id)
      const newIndex = items.findIndex((item) => item.id === over?.id)

      const newItems = arrayMove(items, oldIndex, newIndex)
      setItems(newItems)

      // Update order in backend
      try {
        setIsReordering(true)
        const projectIds = newItems.map(item => item.id)
        await onReorder(projectIds)
      } catch (error) {
        console.error('Erro ao reordenar projetos:', error)
        // Revert on error
        setItems(projects)
      } finally {
        setIsReordering(false)
      }
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 bg-gray-200 rounded"></div>
                <div className="w-16 h-12 bg-gray-200 rounded"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center py-12">
          <div className="text-gray-400 mb-4">
            <Video className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Nenhum projeto encontrado
          </h3>
          <p className="text-gray-600">
            Os projetos aparecerão aqui quando criados.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {isReordering && (
        <div className="text-sm text-blue-600 mb-2">
          Salvando nova ordem...
        </div>
      )}
      
      <DndContext 
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          {items.map((project) => (
            <SortableProjectItem
              key={project.id}
              project={project}
              categories={categories}
              onEdit={onEdit}
              onDelete={onDelete}
              onViewAssets={onViewAssets}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  )
}