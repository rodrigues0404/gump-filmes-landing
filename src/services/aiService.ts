import OpenAI from 'openai';

// Configuração do OpenAI - será usado apenas se a chave estiver configurada
let openai: OpenAI | null = null;

if (import.meta.env.VITE_OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: import.meta.env.VITE_OPENAI_API_KEY,
    dangerouslyAllowBrowser: true // Para usar no frontend
  });
}

export interface DescriptionGenerationOptions {
  originalDescription: string;
  projectTitle: string;
  clientCompany?: string;
  category?: string;
  tags?: string[];
  targetLength?: 'short' | 'medium' | 'long';
}

export interface GeneratedDescription {
  content: string;
  seoScore: number;
  keywords: string[];
  length: number;
  type: 'short' | 'medium' | 'long';
}

export class AIService {
  private static readonly SYSTEM_PROMPT = `
Você é um especialista em SEO e copywriting para empresas de produção audiovisual. 
Sua especialidade é criar descrições otimizadas que:

1. ATRAEM CLIENTES ideais (empresas que precisam de vídeos corporativos, publicitários, institucionais)
2. RANKEIAM BEM no Google para termos como:
   - "produção de vídeo"
   - "vídeo corporativo" 
   - "vídeo publicitário"
   - "produtora audiovisual"
   - "marketing digital"
   - "conteúdo visual"

3. CONVERTEM visitantes em leads

REGRAS OBRIGATÓRIAS:
- Use linguagem persuasiva e profissional
- Inclua palavras-chave relevantes naturalmente
- Foque nos BENEFÍCIOS para o cliente
- Mencione resultados e impacto
- Use verbos de ação
- Crie senso de urgência sutil
- Inclua elementos de prova social quando possível

EVITE:
- Linguagem muito técnica
- Descrições genéricas
- Excesso de adjetivos
- Foco apenas no processo, não nos resultados
`;

  static async generateDescriptions(options: DescriptionGenerationOptions): Promise<GeneratedDescription[]> {
    if (!openai) {
      throw new Error('OpenAI não configurado. Adicione VITE_OPENAI_API_KEY no seu .env.local');
    }

    try {
      const prompt = this.buildPrompt(options);
      
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: this.SYSTEM_PROMPT },
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1500,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) throw new Error('Nenhuma resposta recebida da IA');

      return this.parseResponse(response, options);
    } catch (error) {
      console.error('Erro ao gerar descrições:', error);
      throw new Error('Falha ao gerar descrições. Verifique sua chave da API.');
    }
  }

  private static buildPrompt(options: DescriptionGenerationOptions): string {
    const { originalDescription, projectTitle, clientCompany, category, tags, targetLength } = options;

    const lengthInstructions = {
      short: '50-80 palavras - Descrição concisa e impactante',
      medium: '80-120 palavras - Descrição balanceada com detalhes importantes', 
      long: '120-180 palavras - Descrição completa e persuasiva'
    };

    return `
PROJETO: "${projectTitle}"
${clientCompany ? `CLIENTE: ${clientCompany}` : ''}
${category ? `CATEGORIA: ${category}` : ''}
${tags?.length ? `TAGS: ${tags.join(', ')}` : ''}

DESCRIÇÃO ATUAL:
"${originalDescription}"

TAREFA: Crie 3 versões otimizadas desta descrição:

1. VERSÃO CURTA (${lengthInstructions.short})
2. VERSÃO MÉDIA (${lengthInstructions.medium})  
3. VERSÃO LONGA (${lengthInstructions.long})

Para cada versão, formate assim:
=== VERSÃO [CURTA/MÉDIA/LONGA] ===
[descrição aqui]

KEYWORDS: [3-5 palavras-chave separadas por vírgula]
SEO_SCORE: [pontuação de 1-10 baseada em potencial de SEO]

FOQUE EM:
- Atrair empresas que precisam de produção audiovisual
- Destacar o impacto/resultado do projeto
- Usar palavras-chave de SEO para produção de vídeo
- Converter visitantes em leads interessados
- Mostrar expertise e qualidade da GUMP FILMES
`;
  }

  private static parseResponse(response: string, options: DescriptionGenerationOptions): GeneratedDescription[] {
    const descriptions: GeneratedDescription[] = [];
    
    // Regex para extrair seções
    const sections = response.split(/=== VERSÃO (?:CURTA|MÉDIA|LONGA) ===/);
    
    const types: Array<'short' | 'medium' | 'long'> = ['short', 'medium', 'long'];
    
    for (let i = 1; i < sections.length && i <= 3; i++) {
      const section = sections[i];
      const type = types[i - 1];
      
      // Extrair conteúdo
      const contentMatch = section.match(/^(.*?)(?:KEYWORDS:|$)/s);
      const content = contentMatch?.[1]?.trim().replace(/\n+/g, ' ') || '';
      
      // Extrair keywords
      const keywordsMatch = section.match(/KEYWORDS:\s*([^\n]+)/);
      const keywords = keywordsMatch?.[1]?.split(',').map(k => k.trim()) || [];
      
      // Extrair SEO score
      const seoScoreMatch = section.match(/SEO_SCORE:\s*(\d+)/);
      const seoScore = parseInt(seoScoreMatch?.[1] || '7');
      
      if (content) {
        descriptions.push({
          content,
          keywords,
          seoScore,
          length: content.split(' ').length,
          type
        });
      }
    }
    
    // Fallback se parsing falhar
    if (descriptions.length === 0) {
      const fallbackContent = response.replace(/=== VERSÃO .* ===/g, '').trim();
      descriptions.push({
        content: fallbackContent || options.originalDescription,
        keywords: ['produção audiovisual', 'vídeo corporativo', 'marketing visual'],
        seoScore: 6,
        length: fallbackContent?.split(' ').length || 0,
        type: options.targetLength || 'medium'
      });
    }
    
    return descriptions;
  }

  static async analyzeSEO(description: string): Promise<{
    score: number;
    suggestions: string[];
    keywords: string[];
  }> {
    const audiovisualKeywords = [
      'produção audiovisual', 'vídeo corporativo', 'vídeo publicitário', 
      'produtora', 'marketing visual', 'conteúdo audiovisual',
      'filmagem', 'edição de vídeo', 'motion graphics'
    ];
    
    const foundKeywords = audiovisualKeywords.filter(keyword => 
      description.toLowerCase().includes(keyword.toLowerCase())
    );
    
    let score = Math.min(foundKeywords.length * 2, 10);
    
    const suggestions: string[] = [];
    
    if (foundKeywords.length < 2) {
      suggestions.push('Inclua mais palavras-chave específicas da produção audiovisual');
    }
    
    if (description.length < 100) {
      suggestions.push('Descrição muito curta para SEO otimizado');
      score -= 1;
    }
    
    if (description.length > 300) {
      suggestions.push('Descrição muito longa pode prejudicar a leitura');
      score -= 0.5;
    }
    
    if (!description.includes('resultado') && !description.includes('impacto')) {
      suggestions.push('Mencione resultados ou impacto do projeto');
      score -= 1;
    }
    
    return {
      score: Math.max(1, Math.min(10, score)),
      suggestions,
      keywords: foundKeywords
    };
  }
}

export default AIService;