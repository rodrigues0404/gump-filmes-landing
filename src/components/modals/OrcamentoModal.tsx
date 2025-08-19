import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar } from '@/components/ui/calendar'
import { toast } from 'sonner'
import { useState, useRef, useEffect } from 'react'
import { Loader2, CheckCircle, AlertCircle, Mail, Clock, CalendarIcon } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { gsap } from 'gsap'
import { useSubmitBudgetRequest } from '@/hooks/useBudgetRequests'
import { BudgetService } from '@/services/budgetService'
import { useFacebookPixel } from '@/hooks/useFacebookPixel'

const formSchema = z.object({
  name: z
    .string()
    .min(2, { message: 'Nome deve ter pelo menos 2 caracteres.' }),
  email: z.string().email({ message: 'Por favor, insira um email válido.' }),
  phone: z.string().optional(),
  company: z.string().optional(),
  project_type: z
    .string()
    .min(1, { message: 'Selecione o tipo de projeto.' }),
  project_description: z
    .string()
    .min(10, { message: 'Descrição deve ter pelo menos 10 caracteres.' }),
  budget_range: z.string().optional(),
  deadline: z.date().optional(),
  preferred_contact: z.enum(['email', 'phone', 'whatsapp']).default('email'),
  additional_info: z.string().optional(),
})

type OrcamentoFormValues = z.infer<typeof formSchema>

interface OrcamentoModalProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}

export const OrcamentoModal = ({
  isOpen,
  onOpenChange,
}: OrcamentoModalProps) => {
  const { submitRequest, submitting, error, success, reset } = useSubmitBudgetRequest()
  const { trackBudgetRequest, trackLead } = useFacebookPixel()
  const [showSuccess, setShowSuccess] = useState(false)
  const successRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const form = useForm<OrcamentoFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      project_type: '',
      project_description: '',
      budget_range: '',
      deadline: undefined,
      preferred_contact: 'email',
      additional_info: '',
    },
  })

  // Detectar quando success muda para true
  useEffect(() => {
    if (success) {
      setShowSuccess(true)
      
      // Aguardar React renderizar antes de animar
      setTimeout(() => {
        if (successRef.current) {
          gsap.timeline()
            .set(successRef.current, { display: 'block' })
            .fromTo(successRef.current, 
              { opacity: 0, scale: 0.8, y: 20 },
              { 
                opacity: 1, 
                scale: 1, 
                y: 0,
                duration: 0.6, 
                ease: "back.out(1.7)"
              }
            )
            .fromTo(successRef.current.querySelectorAll('.animate-element'),
              { opacity: 0, y: 20 },
              { 
                opacity: 1, 
                y: 0, 
                duration: 0.4, 
                stagger: 0.15, 
                ease: "power2.out"
              },
              "-=0.3"
            )
        }
      }, 0)
    }
  }, [success])

  const onSubmit = async (data: OrcamentoFormValues) => {
    // Validar telefone se fornecido
    if (data.phone && !BudgetService.validatePhone(data.phone)) {
      form.setError('phone', { message: 'Formato de telefone inválido' })
      return
    }

    // Formatar telefone e data
    const formattedData = {
      ...data,
      phone: data.phone ? BudgetService.formatPhone(data.phone) : undefined,
      deadline: data.deadline ? data.deadline.toISOString().split('T')[0] : undefined,
    }

    try {
      await submitRequest(formattedData)
      
      // Se chegou aqui, o formulário foi enviado com sucesso
      // Fazer tracking do Facebook Pixel
      const budgetValue = getBudgetRangeValue(data.budget_range)
      
      trackBudgetRequest({
        service_type: data.project_type,
        estimated_budget: budgetValue,
        project_timeline: data.deadline ? format(data.deadline, 'yyyy-MM-dd') : undefined,
        client_type: data.company ? 'business' : 'individual',
        contact_method: data.preferred_contact,
        content_name: `Budget Request - ${data.project_type}`,
        value: budgetValue,
        currency: 'BRL'
      })

      // Também fazer tracking genérico de Lead
      trackLead({
        content_name: 'Budget Request Form',
        content_category: 'Lead Generation',
        value: budgetValue,
        currency: 'BRL'
      })
      
    } catch (error) {
      // Erro já é tratado pelo hook useSubmitBudgetRequest
      console.error('Erro no envio do formulário:', error)
    }
  }

  // Função auxiliar para converter faixa de orçamento em valor numérico
  const getBudgetRangeValue = (range?: string): number => {
    const budgetValues: Record<string, number> = {
      'ate_5k': 2500,
      '5k_15k': 10000,
      '15k_30k': 22500,
      '30k_50k': 40000,
      'acima_50k': 75000,
      'a_definir': 0
    }
    return range ? budgetValues[range] || 0 : 0
  }

  // Função para fechar e resetar modal
  const handleClose = () => {
    setShowSuccess(false)
    form.reset({
      name: '',
      email: '',
      phone: '',
      company: '',
      project_type: '',
      project_description: '',
      budget_range: '',
      deadline: undefined,
      preferred_contact: 'email',
      additional_info: '',
    })
    reset()
    onOpenChange(false)
  }

  // Mostrar erro se houver
  if (error) {
    toast.error(error, {
      icon: <AlertCircle className="h-4 w-4" />,
    })
    reset()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] lg:max-w-[700px] max-h-[90vh] bg-background/95 backdrop-blur-sm border-primary/50 overflow-y-auto">
        {!showSuccess ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-2xl">Solicite um Orçamento</DialogTitle>
              <DialogDescription>
                Preencha o formulário abaixo e vamos transformar sua ideia em
                realidade.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form ref={formRef} onSubmit={form.handleSubmit(onSubmit)} className="space-y-3 px-2 py-1">
            {/* Informações Pessoais */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome *</FormLabel>
                    <FormControl>
                      <Input placeholder="Seu nome completo" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="seu@email.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telefone</FormLabel>
                    <FormControl>
                      <Input placeholder="(11) 99999-9999" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Empresa</FormLabel>
                    <FormControl>
                      <Input placeholder="Nome da empresa" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Detalhes do Projeto */}
            <FormField
              control={form.control}
              name="project_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Projeto *</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o tipo de projeto" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="comercial">Comercial/Publicitário</SelectItem>
                      <SelectItem value="institucional">Institucional/Corporativo</SelectItem>
                      <SelectItem value="evento">Cobertura de Evento</SelectItem>
                      <SelectItem value="documentario">Documentário</SelectItem>
                      <SelectItem value="musical">Videoclipe/Musical</SelectItem>
                      <SelectItem value="animacao">Motion Graphics/Animação</SelectItem>
                      <SelectItem value="social_media">Conteúdo para Redes Sociais</SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="project_description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição do Projeto *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Conte-nos sobre seu projeto, objetivos, público-alvo, estilo desejado..."
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="budget_range"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Faixa de Orçamento</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a faixa" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="ate_5k">Até R$ 5.000</SelectItem>
                        <SelectItem value="5k_15k">R$ 5.000 - R$ 15.000</SelectItem>
                        <SelectItem value="15k_30k">R$ 15.000 - R$ 30.000</SelectItem>
                        <SelectItem value="30k_50k">R$ 30.000 - R$ 50.000</SelectItem>
                        <SelectItem value="acima_50k">Acima de R$ 50.000</SelectItem>
                        <SelectItem value="a_definir">A definir</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="deadline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prazo Desejado</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant="outline"
                            className={`w-full justify-start text-left font-normal ${!field.value && "text-muted-foreground"}`}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4 flex-shrink-0" />
                            {field.value ? (
                              format(field.value, "dd 'de' MMMM 'de' yyyy", { locale: ptBR })
                            ) : (
                              "Selecione uma data"
                            )}
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-4" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) =>
                            date < new Date() || date < new Date("1900-01-01")
                          }
                          locale={ptBR}
                          formatters={{
                            formatMonthDropdown: (date) => {
                              const month = date.toLocaleString('pt-BR', { month: 'long' })
                              return month.charAt(0).toUpperCase() + month.slice(1)
                            },
                            formatYearDropdown: (date) =>
                              date.getFullYear().toString(),
                            formatWeekdayName: (date) =>
                              date.toLocaleDateString('pt-BR', { weekday: 'short' })
                          }}
                          className="rounded-md [--cell-size:2.5rem]"
                          classNames={{
                            month_caption: "flex h-[--cell-size] w-full items-center justify-center px-[--cell-size] text-lg font-semibold",
                            caption_label: "text-lg font-semibold select-none"
                          }}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="preferred_contact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Forma Preferida de Contato</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="phone">Telefone</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="additional_info"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Informações Adicionais</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Referências, inspirações, detalhes técnicos específicos..."
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full btn-gradient"
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                'Enviar Solicitação'
              )}
            </Button>
              </form>
            </Form>
          </>
        ) : (
          <div ref={successRef} className="text-center py-8 px-6" style={{ display: 'none' }}>
            <div className="animate-element">
              <div className="mx-auto w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mb-6">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
            </div>
            
            <div className="animate-element">
              <h3 className="text-2xl font-bold text-foreground mb-4">
                Solicitação Enviada com Sucesso!
              </h3>
            </div>
            
            <div className="animate-element">
              <p className="text-muted-foreground mb-6 text-lg">
                Recebemos sua solicitação de orçamento e nossa equipe está analisando todos os detalhes.
              </p>
            </div>
            
            <div className="animate-element flex items-center justify-center gap-2 text-primary mb-6">
              <Mail className="w-5 h-5" />
              <span className="font-medium">Responderemos em até 24 horas</span>
            </div>
            
            <div className="animate-element flex items-center justify-center gap-2 text-muted-foreground mb-8">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Solicitação enviada em {new Date().toLocaleString('pt-BR')}</span>
            </div>
            
            <div className="animate-element">
              <Button 
                onClick={handleClose}
                className="btn-gradient px-8"
              >
                Fechar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
