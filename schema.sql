-- Tabla para los elementos multimedia del Digital Signage
CREATE TABLE media_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  duration INTEGER DEFAULT 10,
  order_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true
);

-- Habilitar Row Level Security (RLS)
ALTER TABLE media_items ENABLE ROW LEVEL SECURITY;

-- Políticas temporales para desarrollo (¡Importante: En producción deberías restringir el acceso!)
CREATE POLICY "Permitir lectura a todos" ON media_items FOR SELECT USING (true);
CREATE POLICY "Permitir inserción a todos" ON media_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Permitir actualización a todos" ON media_items FOR UPDATE USING (true);
CREATE POLICY "Permitir eliminación a todos" ON media_items FOR DELETE USING (true);

-- Habilitar Realtime para esta tabla
alter publication supabase_realtime add table media_items;

-- Configuración del Storage
insert into storage.buckets (id, name, public) values ('signage-images', 'signage-images', true);

-- Políticas para el Bucket Storage
create policy "Imágenes públicas" on storage.objects for select using ( bucket_id = 'signage-images' );
create policy "Subida de imágenes libre" on storage.objects for insert with check ( bucket_id = 'signage-images' );
create policy "Eliminación de imágenes libre" on storage.objects for delete using ( bucket_id = 'signage-images' );
