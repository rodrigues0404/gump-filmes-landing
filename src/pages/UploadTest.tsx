import React from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MultiFileUpload } from '@/components/admin/MultiFileUpload'
import { ValidationOptimizationDemo } from '@/components/admin/ValidationOptimizationDemo'
import { FileDropzone } from '@/components/admin/FileDropzone'
import { UploadDemo } from '@/components/admin/UploadDemo'
import { SimpleUploadTest } from '@/components/admin/SimpleUploadTest'
import { BasicDropzoneTest } from '@/components/admin/BasicDropzoneTest'
import { StorageTest } from '@/components/admin/StorageTest'
import { SimpleStorageTest } from '@/components/admin/SimpleStorageTest'
import { DirectUploadTest } from '@/components/admin/DirectUploadTest'
import { SimpleMultiFileUpload } from '@/components/admin/SimpleMultiFileUpload'
import ErrorBoundary from '@/components/ErrorBoundary'

const UploadTest = () => {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Sistema de Upload - Testes</h1>
        <p className="text-muted-foreground">
          Teste todas as funcionalidades do sistema de upload implementado
        </p>
      </div>

      <Tabs defaultValue="storage" className="space-y-6">
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="storage">Storage Test</TabsTrigger>
          <TabsTrigger value="basic">Básico</TabsTrigger>
          <TabsTrigger value="simple">Teste Simples</TabsTrigger>
          <TabsTrigger value="complete">Upload Completo</TabsTrigger>
          <TabsTrigger value="simple-complete">Simple Complete</TabsTrigger>
          <TabsTrigger value="dropzone">Dropzone</TabsTrigger>
          <TabsTrigger value="validation">Validação</TabsTrigger>
          <TabsTrigger value="demo">Demo</TabsTrigger>
        </TabsList>

        <TabsContent value="storage" className="space-y-6">
          <StorageTest />
          <DirectUploadTest />
          <SimpleStorageTest />
        </TabsContent>

        <TabsContent value="basic" className="space-y-6">
          <BasicDropzoneTest />
        </TabsContent>

        <TabsContent value="simple" className="space-y-6">
          <SimpleUploadTest />
        </TabsContent>

        <TabsContent value="complete" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sistema Completo de Upload (Original)</CardTitle>
              <p className="text-sm text-muted-foreground">
                Teste o sistema completo original com validação, otimização, progresso e retry
              </p>
            </CardHeader>
            <CardContent>
              <ErrorBoundary>
                <MultiFileUpload
                  acceptedTypes="all"
                  maxFiles={10}
                  maxFileSize={100 * 1024 * 1024} // 100MB
                  maxConcurrentUploads={3}
                  onUploadComplete={(files) => {
                    console.log('✅ Upload completo:', files)
                  }}
                  onQueueComplete={() => {
                    console.log('🎉 Todos os uploads completados!')
                  }}
                />
              </ErrorBoundary>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="simple-complete" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sistema Completo de Upload (Simplificado)</CardTitle>
              <p className="text-sm text-muted-foreground">
                Teste o sistema completo simplificado - sem complexidade desnecessária
              </p>
            </CardHeader>
            <CardContent>
              <ErrorBoundary>
                <SimpleMultiFileUpload
                  acceptedTypes="all"
                  maxFiles={10}
                  maxFileSize={100 * 1024 * 1024} // 100MB
                  maxConcurrentUploads={3}
                  onUploadComplete={(files) => {
                    console.log('✅ Upload completo (simple):', files)
                  }}
                  onQueueComplete={() => {
                    console.log('🎉 Todos os uploads completados (simple)!')
                  }}
                />
              </ErrorBoundary>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dropzone" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Dropzone - Todos os Tipos</CardTitle>
              </CardHeader>
              <CardContent>
                <FileDropzone
                  acceptedTypes="all"
                  maxFiles={5}
                  maxFileSize={50 * 1024 * 1024}
                  onUploadComplete={(files) => {
                    console.log('Arquivos aceitos:', files)
                  }}
                  onValidationError={(errors) => {
                    console.log('Erros de validação:', errors)
                  }}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Dropzone - Apenas Vídeos</CardTitle>
              </CardHeader>
              <CardContent>
                <FileDropzone
                  acceptedTypes="video"
                  maxFiles={3}
                  maxFileSize={200 * 1024 * 1024}
                  onUploadComplete={(files) => {
                    console.log('Vídeos aceitos:', files)
                  }}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Dropzone - Apenas Imagens</CardTitle>
              </CardHeader>
              <CardContent>
                <FileDropzone
                  acceptedTypes="image"
                  maxFiles={10}
                  maxFileSize={10 * 1024 * 1024}
                  onUploadComplete={(files) => {
                    console.log('Imagens aceitas:', files)
                  }}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Dropzone - Configuração Restritiva</CardTitle>
              </CardHeader>
              <CardContent>
                <FileDropzone
                  acceptedTypes="image"
                  maxFiles={2}
                  maxFileSize={1 * 1024 * 1024} // 1MB apenas
                  onUploadComplete={(files) => {
                    console.log('Arquivos pequenos aceitos:', files)
                  }}
                  onValidationError={(errors) => {
                    console.log('Arquivos rejeitados:', errors)
                  }}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="validation" className="space-y-6">
          <ValidationOptimizationDemo />
        </TabsContent>

        <TabsContent value="demo" className="space-y-6">
          <UploadDemo />
        </TabsContent>
      </Tabs>

      {/* Instruções de Teste */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Como Testar</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold mb-2">1. Comece pelo Storage Test:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
              <li>Vá para a aba "Storage Test" primeiro</li>
              <li>Clique em "Check Storage Access" para verificar se o Supabase está configurado</li>
              <li>Se necessário, clique em "Create Projects Bucket" para criar o bucket</li>
              <li>Só prossiga para os outros testes se o storage estiver funcionando</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">2. Teste Básico:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
              <li>Vá para a aba "Básico" depois do storage test</li>
              <li>Teste se o dropzone funciona com react-dropzone direto</li>
              <li>Se funcionar, passe para "Teste Simples"</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">2. Teste de Drag & Drop:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
              <li>Arraste arquivos de imagem ou vídeo para as áreas de drop</li>
              <li>Observe o feedback visual durante o drag</li>
              <li>Teste com arquivos válidos e inválidos</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">2. Teste de Validação:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
              <li>Tente fazer upload de arquivos muito grandes</li>
              <li>Tente fazer upload de tipos não suportados (.txt, .pdf, etc.)</li>
              <li>Teste com arquivos corrompidos ou vazios</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">3. Teste de Progresso:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
              <li>Faça upload de múltiplos arquivos simultaneamente</li>
              <li>Observe as barras de progresso individuais</li>
              <li>Teste os botões de retry e remove</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">4. Teste de Otimização:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
              <li>Faça upload de imagens grandes para ver a compressão</li>
              <li>Observe a geração automática de thumbnails</li>
              <li>Para vídeos, veja a extração de poster frames</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-2">5. Console do Navegador:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-muted-foreground">
              <li>Abra o DevTools (F12) para ver logs detalhados</li>
              <li>Monitore os eventos de upload e validação</li>
              <li>Veja informações sobre otimização e compressão</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default UploadTest