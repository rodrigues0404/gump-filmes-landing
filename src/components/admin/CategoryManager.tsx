import React, { useState, useEffect } from 'react'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Tag,
  MoreHorizontal,
  GripVertical,
  Palette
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CategoryService } from '@/services/categoryService'
import { CategoryFormModal } from './CategoryFormModal'
import { CategoryDeleteModal } from './CategoryDeleteModal'
import type { Category } from '@/types/database'
import { cn } from '@/lib/utils'

interface CategoryWithCount extends Category {
  project_count: number
}

interface CategoryManagerProps {
  open: boolean
  onClose: () => void
  onCategoryChange?: () => void
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({
  open,
  onClose,
  onCategoryChange
}) => {
  const [categories, setCategories] = useState<CategoryWithCount[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null)

  const loadCategories = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await CategoryService.getCategoriesWithProjectCount()
      setCategories(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar categorias')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      loadCategories()
    }
  }, [open])

  const handleCreateCategory = async (categoryData: any) => {
    try {
      await CategoryService.createCategory(categoryData)
      setShowCreateModal(false)
      loadCategories()
      onCategoryChange?.()
    } catch (err) {
      console.error('Erro ao criar categoria:', err)
    }
  }

  const handleUpdateCategory = async (categoryData: any) => {
    if (!editingCategory) return
    
    try {
      await CategoryService.updateCategory(editingCategory.id, categoryData)
      setEditingCategory(null)
      loadCategories()
      onCategoryChange?.()
    } catch (err) {
      console.error('Erro ao atualizar categoria:', err)
    }
  }

  const handleDeleteCategory = async () => {
    if (!deletingCategory) return
    
    try {
      await CategoryService.deleteCategory(deletingCategory.id)
      setDeletingCategory(null)
      loadCategories()
      onCategoryChange?.()
    } catch (err) {
      console.error('Erro ao deletar categoria:', err)
    }
  }

  const getColorPreview = (color: string | null) => {
    if (!color) return null
    
    return (
      <div 
        className="w-4 h-4 rounded-full border border-gray-300"
        style={{ backgroundColor: color }}
      />
    )
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Gerenciar Categorias
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-hidden">
            {/* Header Actions */}
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-gray-600">
                  {categories.length} categoria{categories.length !== 1 ? 's' : ''} cadastrada{categories.length !== 1 ? 's' : ''}
                </p>
              </div>
              <Button onClick={() => setShowCreateModal(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Nova Categoria
              </Button>
            </div>

            {/* Categories List */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-4 h-4 bg-gray-200 rounded-full"></div>
                            <div className="h-4 bg-gray-200 rounded w-32"></div>
                          </div>
                          <div className="h-6 bg-gray-200 rounded w-16"></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : error ? (
                <Card className="border-red-200 bg-red-50">
                  <CardContent className="pt-6 text-center">
                    <p className="text-red-600 mb-4">{error}</p>
                    <Button onClick={loadCategories} variant="outline">
                      Tentar novamente
                    </Button>
                  </CardContent>
                </Card>
              ) : categories.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center py-12">
                    <div className="text-gray-400 mb-4">
                      <Tag className="h-12 w-12 mx-auto" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Nenhuma categoria encontrada
                    </h3>
                    <p className="text-gray-600 mb-4">
                      Crie sua primeira categoria para organizar os projetos.
                    </p>
                    <Button onClick={() => setShowCreateModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Categoria
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {categories.map((category) => (
                    <Card key={category.id} className="group hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                              <GripVertical className="h-4 w-4 text-gray-400 cursor-move" />
                              {getColorPreview(category.color)}
                            </div>
                            
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium">{category.name}</h3>
                                <Badge variant="outline" className="text-xs">
                                  {category.project_count} projeto{category.project_count !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                              {category.description && (
                                <p className="text-sm text-gray-600 mt-1">
                                  {category.description}
                                </p>
                              )}
                              <p className="text-xs text-gray-500 mt-1">
                                Slug: {category.slug}
                              </p>
                            </div>
                          </div>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditingCategory(category)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Editar
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => setDeletingCategory(category)}
                                className="text-red-600"
                                disabled={category.project_count > 0}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Deletar
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <Button onClick={onClose}>
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modals */}
      <CategoryFormModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateCategory}
      />

      <CategoryFormModal
        open={!!editingCategory}
        onClose={() => setEditingCategory(null)}
        onSubmit={handleUpdateCategory}
        category={editingCategory}
      />

      <CategoryDeleteModal
        open={!!deletingCategory}
        onClose={() => setDeletingCategory(null)}
        onConfirm={handleDeleteCategory}
        category={deletingCategory}
      />
    </>
  )
}