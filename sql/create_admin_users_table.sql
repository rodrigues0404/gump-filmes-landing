-- Criar tabela para gerenciar usuários administrativos
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'user')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  last_sign_in_at TIMESTAMP WITH TIME ZONE,
  email_confirmed_at TIMESTAMP WITH TIME ZONE
);

-- Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
CREATE INDEX IF NOT EXISTS idx_admin_users_active ON admin_users(is_active);

-- Habilitar RLS (Row Level Security)
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Política para permitir que usuários admin vejam todos os usuários
CREATE POLICY "Admin users can view all users" ON admin_users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.id = auth.uid() 
      AND au.role = 'admin' 
      AND au.is_active = true
    )
  );

-- Política para permitir que usuários admin insiram novos usuários
CREATE POLICY "Admin users can insert users" ON admin_users
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.id = auth.uid() 
      AND au.role = 'admin' 
      AND au.is_active = true
    )
  );

-- Política para permitir que usuários admin atualizem usuários
CREATE POLICY "Admin users can update users" ON admin_users
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM admin_users au 
      WHERE au.id = auth.uid() 
      AND au.role = 'admin' 
      AND au.is_active = true
    )
  );

-- Função para atualizar o campo updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para atualizar updated_at automaticamente
CREATE TRIGGER update_admin_users_updated_at
    BEFORE UPDATE ON admin_users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Inserir usuários administrativos padrão (se não existirem)
INSERT INTO admin_users (id, email, full_name, role, email_confirmed_at)
SELECT 
  gen_random_uuid(),
  'admin@gumpfilmes.com.br',
  'Administrador Principal',
  'admin',
  timezone('utc'::text, now())
WHERE NOT EXISTS (
  SELECT 1 FROM admin_users WHERE email = 'admin@gumpfilmes.com.br'
);

INSERT INTO admin_users (id, email, full_name, role, email_confirmed_at)
SELECT 
  gen_random_uuid(),
  'luiz@gumpfilmes.com.br',
  'Luiz Fabiano',
  'admin',
  timezone('utc'::text, now())
WHERE NOT EXISTS (
  SELECT 1 FROM admin_users WHERE email = 'luiz@gumpfilmes.com.br'
);

-- Comentários para documentação
COMMENT ON TABLE admin_users IS 'Tabela para gerenciar usuários administrativos do sistema';
COMMENT ON COLUMN admin_users.id IS 'UUID que referencia auth.users(id)';
COMMENT ON COLUMN admin_users.role IS 'Papel do usuário: admin ou user';
COMMENT ON COLUMN admin_users.is_active IS 'Indica se o usuário está ativo no sistema';