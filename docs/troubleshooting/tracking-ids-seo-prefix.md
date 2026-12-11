# Troubleshooting: IDs de tracking (GA4/GTM/Pixel) não carregavam no site

## Sintoma
- Os IDs salvos em **Admin > Configurações > SEO Pro > Tracking** não apareciam no site público.
- Nenhum script de GA4, GTM ou Meta Pixel era injetado na página.
- Console exibia: `Facebook Pixel não configurado`.
- Ao recarregar o painel, os três campos (GA, GTM, Pixel) voltavam vazios.

## Causa raiz
Em `src/hooks/useSEOSettings.ts`, a função `updateSEOSetting` adicionava o prefixo
`seo_` a **toda** chave salva:

```ts
const settingKey = key.startsWith('seo_') ? key : `seo_${key}`
```

Com isso, os IDs eram gravados na tabela `site_settings` como:
- `seo_google_analytics_id`
- `seo_google_tag_manager_id`
- `seo_facebook_pixel_id`

Porém a **leitura** (no mesmo hook, via `SettingsService.getSettings`) e o
`combinedSettings` buscavam as chaves **sem** prefixo (`google_analytics_id`,
`google_tag_manager_id`, `facebook_pixel_id`). Os valores nunca eram encontrados,
e `src/components/SEOHead.tsx` (que já tem o código de injeção de `#ga-script`,
`#gtm-script` e `#fb-pixel-script`) não injetava nada.

O mesmo prefixo errado também afetava a atualização otimista do estado local
(`setDynamicSettings`), que gravava em `seo_google_analytics_id` — chave que o
`combinedSettings` nunca lê.

## Correção
Apenas os campos de SEO textual usam o prefixo `seo_`. Os IDs de tracking são
lidos e gravados sem prefixo:

```ts
const seoFields = ['title', 'description', 'keywords', 'og_image']
const settingKey = seoFields.includes(key) ? `seo_${key}` : key
```

Os únicos chamadores de `updateSEOSetting` são `src/components/admin/SEOManager.tsx`
(linhas 57 e 73), que passam: `title`, `description`, `keywords`, `og_image`,
`google_analytics_id`, `google_tag_manager_id`, `facebook_pixel_id`.

## Passos pós-correção (ambiente de produção)
1. Build + deploy do site.
2. No painel, **salvar novamente** os três IDs (os valores antigos ficaram na
   chave errada):
   - Google Analytics: `G-XTXVJN7XKC`
   - Google Tag Manager: `GTM-NCWPRJ2H`
   - Meta Pixel: `1670966671151048`
3. (Opcional) Apagar da tabela `site_settings` as linhas órfãs:
   `seo_google_analytics_id`, `seo_google_tag_manager_id`, `seo_facebook_pixel_id`.
4. Validar na home: devem existir `#ga-script`, `#gtm-script` e `#fb-pixel-script`,
   com `window.fbq` definido e `window.dataLayer` preenchido.

## Ponto de atenção: contagem dupla
`SEOHead.tsx` injeta GA4, GTM e Pixel diretamente. Se as tags de GA4 e Pixel
**também** forem criadas dentro do contêiner do GTM, cada evento será contado
duas vezes. Escolher um caminho único:
- **Opção A:** o site injeta os três (GA4 + GTM + Pixel) e o GTM **não** contém
  tags de GA4/Pixel; ou
- **Opção B:** o site carrega **apenas** o GTM, e GA4 + Pixel ficam dentro do
  contêiner do GTM (deixar os campos GA e Pixel vazios no painel).
