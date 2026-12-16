-- Spec 001, T12 (R7): imagen de perfil. Bucket privado; cada usuario guarda una sola imagen en su carpeta
-- (avatares/<id de usuario>/avatar). La leen su dueño, los usuarios activos de su academia y el Rector.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Academia de cualquier usuario (solo para las políticas; no devuelve más datos).
create function public.academia_de_usuario(p_usuario uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select academia_id from public.perfiles where id = p_usuario;
$$;
revoke all on function public.academia_de_usuario(uuid) from public, anon;
grant execute on function public.academia_de_usuario(uuid) to authenticated;

-- Carpeta = id del usuario; texto no uuid no coincide con nadie.
create function public.es_carpeta_de_usuario(p_carpeta text)
returns uuid
language plpgsql
immutable
as $$
begin
  return p_carpeta::uuid;
exception when others then
  return null;
end;
$$;
grant execute on function public.es_carpeta_de_usuario(text) to authenticated;

create policy avatares_lectura on storage.objects
  for select to authenticated
  using (
    bucket_id = 'avatares'
    and public.rol_actual() is not null
    and (
      public.es_carpeta_de_usuario((storage.foldername(name))[1]) = (select auth.uid())
      or public.rol_actual() = 'rector'
      or public.academia_de_usuario(public.es_carpeta_de_usuario((storage.foldername(name))[1])) is null
      or public.academia_de_usuario(public.es_carpeta_de_usuario((storage.foldername(name))[1])) = public.academia_actual()
    )
  );

create policy avatares_alta on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatares'
    and public.rol_actual() is not null
    and public.es_carpeta_de_usuario((storage.foldername(name))[1]) = (select auth.uid())
  );

create policy avatares_cambio on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatares'
    and public.es_carpeta_de_usuario((storage.foldername(name))[1]) = (select auth.uid())
  )
  with check (
    bucket_id = 'avatares'
    and public.es_carpeta_de_usuario((storage.foldername(name))[1]) = (select auth.uid())
  );

create policy avatares_baja on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatares'
    and public.es_carpeta_de_usuario((storage.foldername(name))[1]) = (select auth.uid())
  );
