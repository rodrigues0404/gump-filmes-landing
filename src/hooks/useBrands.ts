import { useState, useEffect } from 'react'
import { BrandService } from '@/services/brandService'
import type { Brand } from '@/types/database'

// Hook para buscar marcas visíveis (para exibição pública)
export const useBrands = () => {
  const [brands, setBrands] = useState<Array<{
    id: string
    name: string
    logo_url: string
    website_url?: string
    description?: string
  }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const visibleBrands = await BrandService.getVisibleBrands()
        const displayBrands = BrandService.convertMultipleToDisplayFormat(visibleBrands)
        
        setBrands(displayBrands)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar marcas')
      } finally {
        setLoading(false)
      }
    }

    fetchBrands()
  }, [])

  const refetch = () => {
    setLoading(true)
    // Re-trigger useEffect
    setTimeout(() => setLoading(true), 0)
  }

  return { brands, loading, error, refetch }
}

// Hook para gerenciar marcas (para admin)
export const useBrandsAdmin = (options?: {
  page?: number
  limit?: number
  search?: string
  visible?: boolean
}) => {
  const [brands, setBrands] = useState<Brand[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const result = await BrandService.getBrandsWithPagination(options)
        
        setBrands(result.brands)
        setTotal(result.total)
        setTotalPages(result.totalPages)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar marcas')
      } finally {
        setLoading(false)
      }
    }

    fetchBrands()
  }, [options?.page, options?.limit, options?.search, options?.visible])

  const refetch = () => {
    setLoading(true)
    // Re-trigger useEffect
    setTimeout(() => setLoading(true), 0)
  }

  return { 
    brands, 
    loading, 
    error, 
    total, 
    totalPages,
    refetch 
  }
}

// Hook para uma marca específica
export const useBrand = (id: string | null) => {
  const [brand, setBrand] = useState<Brand | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setBrand(null)
      return
    }

    const fetchBrand = async () => {
      try {
        setLoading(true)
        setError(null)
        
        const brandData = await BrandService.getBrandById(id)
        setBrand(brandData)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar marca')
      } finally {
        setLoading(false)
      }
    }

    fetchBrand()
  }, [id])

  const refetch = () => {
    if (id) {
      setLoading(true)
      // Re-trigger useEffect
      setTimeout(() => setLoading(true), 0)
    }
  }

  return { brand, loading, error, refetch }
}