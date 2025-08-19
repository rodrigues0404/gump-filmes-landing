import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Sparkles, Copy, Check, TrendingUp, Eye, Target } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import AIService, { type GeneratedDescription, type DescriptionGenerationOptions } from '@/services/aiService';

interface DescriptionGeneratorProps {
  currentDescription: string;
  projectTitle: string;
  clientCompany?: string;
  category?: string;
  tags?: string[];
  onDescriptionSelect: (description: string) => void;
}

export const DescriptionGenerator: React.FC<DescriptionGeneratorProps> = ({
  currentDescription,
  projectTitle,
  clientCompany,
  category,
  tags,
  onDescriptionSelect
}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDescriptions, setGeneratedDescriptions] = useState<GeneratedDescription[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!currentDescription.trim()) {
      toast({
        title: 'Erro',
        description: 'Digite uma descrição base para gerar as versões otimizadas',
        variant: 'destructive'
      });
      return;
    }

    setIsGenerating(true);
    
    try {
      const options: DescriptionGenerationOptions = {
        originalDescription: currentDescription,
        projectTitle,
        clientCompany,
        category,
        tags
      };

      const descriptions = await AIService.generateDescriptions(options);
      setGeneratedDescriptions(descriptions);
      
      toast({
        title: 'Sucesso!',
        description: 'Descrições geradas com sucesso!'
      });
    } catch (error) {
      console.error('Erro ao gerar descrições:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro ao gerar descrições. Verifique sua configuração da API.';
      toast({
        title: 'Erro',
        description: errorMessage,
        variant: 'destructive'
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      toast({
        title: 'Sucesso!',
        description: 'Descrição copiada!'
      });
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch (error) {
      toast({
        title: 'Erro',
        description: 'Erro ao copiar descrição',
        variant: 'destructive'
      });
    }
  };

  const getTypeLabel = (type: string) => {
    const labels = {
      short: 'Curta',
      medium: 'Média', 
      long: 'Longa'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getTypeColor = (type: string) => {
    const colors = {
      short: 'bg-blue-100 text-blue-800',
      medium: 'bg-amber-100 text-amber-800',
      long: 'bg-green-100 text-green-800'
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getSEOScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-600';
    if (score >= 6) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-l-4 border-l-[#FF8000]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#FF8000]">
            <Sparkles className="h-5 w-5" />
            Gerador de Descrição SEO
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Gere descrições otimizadas para SEO focadas em atrair clientes de produção audiovisual
          </p>
        </CardHeader>
      </Card>

      {/* Geração */}
      <Card>
        <CardHeader>
          <Label className="text-sm font-medium">Descrição Atual</Label>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={currentDescription}
            readOnly
            className="min-h-[100px] bg-muted"
            placeholder="A descrição atual do projeto aparecerá aqui..."
          />
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>📁 Projeto: {projectTitle}</span>
            {clientCompany && <span>🏢 Cliente: {clientCompany}</span>}
            {category && <span>📂 Categoria: {category}</span>}
          </div>

          <Button 
            onClick={handleGenerate}
            disabled={isGenerating || !currentDescription.trim()}
            className="w-full bg-[#FF8000] hover:bg-[#e6730a] text-white"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Gerando descrições otimizadas...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Gerar Versões SEO
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Resultados */}
      {generatedDescriptions.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Target className="h-5 w-5 text-[#FF8000]" />
            Descrições Geradas
          </h3>

          {generatedDescriptions.map((desc, index) => (
            <Card key={index} className="relative">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge className={getTypeColor(desc.type)}>
                      {getTypeLabel(desc.type)}
                    </Badge>
                    <Badge variant="outline">
                      {desc.length} palavras
                    </Badge>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="h-3 w-3" />
                      <span className={`text-sm font-medium ${getSEOScoreColor(desc.seoScore)}`}>
                        SEO: {desc.seoScore}/10
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(desc.content, index)}
                    >
                      {copiedIndex === index ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                    
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => onDescriptionSelect(desc.content)}
                      className="bg-[#FF8000] hover:bg-[#e6730a]"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      Usar Esta
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm leading-relaxed">{desc.content}</p>
                </div>
                
                {desc.keywords.length > 0 && (
                  <div>
                    <Label className="text-xs text-muted-foreground mb-2 block">
                      Palavras-chave SEO:
                    </Label>
                    <div className="flex flex-wrap gap-1">
                      {desc.keywords.map((keyword, keyIndex) => (
                        <Badge 
                          key={keyIndex} 
                          variant="secondary" 
                          className="text-xs"
                        >
                          {keyword}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Dicas SEO */}
      <Card className="bg-gradient-to-r from-[#FF8000]/5 to-orange-50">
        <CardHeader>
          <CardTitle className="text-sm text-[#FF8000]">💡 Dicas para SEO</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• Use palavras-chave como "produção audiovisual", "vídeo corporativo"</li>
            <li>• Foque nos resultados e impacto do projeto</li>
            <li>• Mencione benefícios para atrair clientes ideais</li>
            <li>• Mantenha entre 80-150 palavras para melhor performance</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default DescriptionGenerator;