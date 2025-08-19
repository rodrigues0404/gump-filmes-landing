import React, { useState, useEffect } from 'react'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Eye,
  EyeOff,
  Search,
  Upload,
  Globe,
  RefreshCw,
  MoreHorizontal,
  GripVertical,
  Building2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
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
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { BrandService } from '@/services/brandService'
import { useBrandsAdmin } from '@/hooks/useBrands'
import { useDebounce } from '@/hooks/useDebounce'
import type { Brand } from '@/types/database'
import { cn } from '@/lib/utils'

interface BrandManagerProps {
  className?: string
}

interface BrandFormData {
  name: string
  website_url: string
  description: string
  visible: boolean
}

// Componente para item arrastável
const SortableBrandItem: React.FC<{
  brand: Brand
  onEdit: (brand: Brand) => void
  onDelete: (brand: Brand) => void
  onToggleVisibility: (brand: Brand) => void
}> = ({ brand, onEdit, onDelete, onToggleVisibility }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: brand.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const logoUrl = BrandService.convertToDisplayFormat(brand).logo_url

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

          {/* Logo */}
          <div className="w-32 h-24 bg-gray-100 rounded flex items-center justify-center flex-shrink-0 overflow-hidden p-2">
            <img 
              src={logoUrl} 
              alt={brand.name}
              className="max-w-full max-h-full object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
                e.currentTarget.nextElementSibling?.classList.remove('hidden')
              }}
            />
            <Building2 className="h-6 w-6 text-gray-400 hidden" />
          </div>

          {/* Brand Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-medium truncate">{brand.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={brand.visible ? 'default' : 'secondary'}>
                    {brand.visible ? 'Visível' : 'Oculta'}
                  </Badge>
                  {brand.website_url && (
                    <Badge variant="outline" className="text-xs">
                      <Globe className="h-3 w-3 mr-1" />
                      Website
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {brand.description && (
              <p className="text-sm text-gray-600 line-clamp-1 mt-1">
                {brand.description}
              </p>
            )}
          </div>

          {/* Actions */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onToggleVisibility(brand)}>
                {brand.visible ? (
                  <>
                    <EyeOff className="h-4 w-4 mr-2" />
                    Ocultar
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 mr-2" />
                    Mostrar
                  </>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(brand)}>
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => onDelete(brand)}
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

export const BrandManager: React.FC<BrandManagerProps> = ({ className }) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedVisibility, setSelectedVisibility] = useState<boolean | undefined>(undefined)
  const debouncedSearchTerm = useDebounce(searchTerm, 300)
  
  const { brands, loading, error, refetch } = useBrandsAdmin({
    search: debouncedSearchTerm || undefined,
    visible: selectedVisibility
  })

  // Estados para modais
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null)
  const [deletingBrand, setDeletingBrand] = useState<Brand | null>(null)

  // Estados para formulário
  const [formData, setFormData] = useState<BrandFormData>({
    name: '',
    website_url: '',
    description: '',
    visible: true
  })
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  // Estado para drag and drop
  const [items, setItems] = useState(brands)
  const [isReordering, setIsReordering] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Atualizar items quando brands mudam
  useEffect(() => {
    setItems(brands)
  }, [brands])

  // Limpar formulário
  const clearForm = () => {
    setFormData({
      name: '',
      website_url: '',
      description: '',
      visible: true
    })
    setLogoFile(null)
  }

  // Preencher formulário para edição
  const fillFormForEdit = (brand: Brand) => {
    setFormData({
      name: brand.name,
      website_url: brand.website_url || '',
      description: brand.description || '',
      visible: brand.visible
    })
    setEditingBrand(brand)
  }

  // Criar marca
  const handleCreate = async () => {
    if (!logoFile || !formData.name.trim()) return

    try {
      setUploading(true)
      
      await BrandService.createBrandWithLogo({
        name: formData.name.trim(),
        website_url: formData.website_url.trim() || null,
        description: formData.description.trim() || null,
        visible: formData.visible
      }, logoFile)
      
      setShowCreateModal(false)
      clearForm()
      refetch()
    } catch (err) {
      console.error('Erro ao criar marca:', err)
    } finally {
      setUploading(false)
    }
  }

  // Atualizar marca
  const handleUpdate = async () => {
    if (!editingBrand || !formData.name.trim()) return

    try {
      setUploading(true)
      
      // Atualizar dados da marca
      await BrandService.updateBrand(editingBrand.id, {
        name: formData.name.trim(),
        website_url: formData.website_url.trim() || null,
        description: formData.description.trim() || null,
        visible: formData.visible
      })
      
      // Atualizar logo se fornecido
      if (logoFile) {
        await BrandService.updateBrandLogo(editingBrand.id, logoFile)
      }
      
      setEditingBrand(null)
      clearForm()
      refetch()
    } catch (err) {
      console.error('Erro ao atualizar marca:', err)
    } finally {
      setUploading(false)
    }
  }

  // Deletar marca
  const handleDelete = async () => {
    if (!deletingBrand) return

    try {
      await BrandService.deleteBrand(deletingBrand.id)
      setDeletingBrand(null)
      refetch()
    } catch (err) {
      console.error('Erro ao deletar marca:', err)
    }
  }

  // Alternar visibilidade
  const handleToggleVisibility = async (brand: Brand) => {
    try {
      await BrandService.toggleVisibility(brand.id)
      refetch()
    } catch (err) {
      console.error('Erro ao alternar visibilidade:', err)
    }
  }

  // Reordenar marcas
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (active.id !== over?.id) {
      const oldIndex = items.findIndex((item) => item.id === active.id)
      const newIndex = items.findIndex((item) => item.id === over?.id)

      const newItems = arrayMove(items, oldIndex, newIndex)
      setItems(newItems)

      // Atualizar ordem no backend
      try {
        setIsReordering(true)
        const brandIds = newItems.map(item => item.id)
        await BrandService.reorderBrands(brandIds)
      } catch (error) {
        console.error('Erro ao reordenar marcas:', error)
        // Reverter em caso de erro
        setItems(brands)
      } finally {
        setIsReordering(false)
      }
    }
  }

  const handleInputChange = (field: keyof BrandFormData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  if (loading && brands.length === 0) {
    return (
      <div className={cn("space-y-6", className)}>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Gerenciar Marcas</h2>
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 bg-gray-200 rounded"></div>
                  <div className="w-32 h-24 bg-gray-200 rounded"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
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
          <h2 className="text-2xl font-bold">Gerenciar Marcas</h2>
          <p className="text-gray-600">
            {brands.length} marca{brands.length !== 1 ? 's' : ''} cadastrada{brands.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={refetch} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Marca
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar marcas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={selectedVisibility === undefined ? 'default' : 'outline'}
                onClick={() => setSelectedVisibility(undefined)}
                size="sm"
              >
                Todas
              </Button>
              <Button
                variant={selectedVisibility === true ? 'default' : 'outline'}
                onClick={() => setSelectedVisibility(true)}
                size="sm"
              >
                Visíveis
              </Button>
              <Button
                variant={selectedVisibility === false ? 'default' : 'outline'}
                onClick={() => setSelectedVisibility(false)}
                size="sm"
              >
                Ocultas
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
              onClick={refetch}
              className="mt-2"
            >
              Tentar novamente
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Lista de Marcas */}
      {isReordering && (
        <div className="text-sm text-blue-600 mb-2">
          Salvando nova ordem...
        </div>
      )}

      {brands.length === 0 && !loading ? (
        <Card>
          <CardContent className="pt-6 text-center py-12">
            <Building2 className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhuma marca encontrada
            </h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || selectedVisibility !== undefined
                ? 'Tente ajustar os filtros ou criar uma nova marca.'
                : 'Comece adicionando sua primeira marca parceira.'}
            </p>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Criar Marca
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <DndContext 
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={items} strategy={verticalListSortingStrategy}>
              {items.map((brand) => (
                <SortableBrandItem
                  key={brand.id}
                  brand={brand}
                  onEdit={fillFormForEdit}
                  onDelete={setDeletingBrand}
                  onToggleVisibility={handleToggleVisibility}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}

      {/* Modal de Criação/Edição */}
      <Dialog open={showCreateModal || !!editingBrand} onOpenChange={(open) => {
        if (!open) {
          setShowCreateModal(false)
          setEditingBrand(null)
          clearForm()
        }
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingBrand ? 'Editar Marca' : 'Nova Marca'}
            </DialogTitle>
            <DialogDescription>
              {editingBrand 
                ? 'Edite as informações da marca e faça upload de um novo logo se necessário.'
                : 'Adicione uma nova marca parceira com logo e informações.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Logo Upload */}
            <div className="space-y-2">
              <Label htmlFor="logo-upload">
                Logo {editingBrand ? '(opcional - deixe vazio para manter atual)' : '*'}
              </Label>
              <Input
                id="logo-upload"
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                required={!editingBrand}
              />
              {logoFile && (
                <p className="text-sm text-green-600">
                  ✓ {logoFile.name} ({(logoFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            {/* Nome */}
            <div className="space-y-2">
              <Label htmlFor="brand-name">Nome da Marca *</Label>
              <Input
                id="brand-name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Ex: Google, Nike, Netflix..."
                required
              />
            </div>

            {/* Website */}
            <div className="space-y-2">
              <Label htmlFor="brand-website">Website (opcional)</Label>
              <Input
                id="brand-website"
                type="url"
                value={formData.website_url}
                onChange={(e) => handleInputChange('website_url', e.target.value)}
                placeholder="https://exemplo.com"
              />
            </div>

            {/* Descrição */}
            <div className="space-y-2">
              <Label htmlFor="brand-description">Descrição (opcional)</Label>
              <Textarea
                id="brand-description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Breve descrição da parceria..."
                rows={3}
              />
            </div>

            {/* Visibilidade */}
            <div className="flex items-center space-x-2">
              <Switch
                id="brand-visible"
                checked={formData.visible}
                onCheckedChange={(checked) => handleInputChange('visible', checked)}
              />
              <Label htmlFor="brand-visible">Marca visível no site</Label>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowCreateModal(false)
                  setEditingBrand(null)
                  clearForm()
                }}
                disabled={uploading}
              >
                Cancelar
              </Button>
              <Button
                onClick={editingBrand ? handleUpdate : handleCreate}
                disabled={!formData.name.trim() || (!logoFile && !editingBrand) || uploading}
              >
                {uploading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    {editingBrand ? 'Atualizando...' : 'Criando...'}
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    {editingBrand ? 'Atualizar Marca' : 'Criar Marca'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={!!deletingBrand} onOpenChange={(open) => {
        if (!open) setDeletingBrand(null)
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir a marca "{deletingBrand?.name}"? 
              Esta ação não pode ser desfeita e o logo será removido permanentemente.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDeletingBrand(null)}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir Marca
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}