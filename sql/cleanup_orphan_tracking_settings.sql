-- ============================================================================
-- Limpeza das linhas órfãs de tracking (bug do prefixo seo_)
-- ----------------------------------------------------------------------------
-- Contexto: antes da correção em src/hooks/useSEOSettings.ts, os IDs de tracking
-- eram gravados com o prefixo seo_ (seo_google_analytics_id, etc.), chave que o
-- site nunca lê. Depois de RE-SALVAR os IDs no painel (que agora grava sem
-- prefixo), estas linhas antigas ficam órfãs e podem ser removidas.
--
-- Ordem recomendada:
--   1) Corrigir o código (feito) + deploy.
--   2) Re-salvar GA / GTM / Pixel no painel (Admin > Config > SEO Pro > Tracking).
--   3) Rodar este script UMA vez no SQL Editor do Supabase.
-- ============================================================================

-- (Opcional) Conferir o que será apagado ANTES de deletar:
SELECT setting_key, setting_value
FROM site_settings
WHERE setting_key IN (
  'seo_google_analytics_id',
  'seo_google_tag_manager_id',
  'seo_facebook_pixel_id'
);

-- Apagar as linhas órfãs:
DELETE FROM site_settings
WHERE setting_key IN (
  'seo_google_analytics_id',
  'seo_google_tag_manager_id',
  'seo_facebook_pixel_id'
);

-- (Opcional) Conferir que as chaves CORRETAS existem e estão preenchidas:
SELECT setting_key, setting_value
FROM site_settings
WHERE setting_key IN (
  'google_analytics_id',
  'google_tag_manager_id',
  'facebook_pixel_id'
);
