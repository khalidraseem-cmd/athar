-- أثر: قاعدة البيانات (Supabase). شغّل هذا الملف مرة واحدة من SQL Editor.
-- بعد هذا الملف شغّل supabase/002_roles_security.sql (تشديد الصلاحيات، مطبّق على الخادم 2026-12-10).
-- كل شركة = مساحة عمل واحدة (workspace) تحفظ بياناتها في عمود data (JSON).
-- الأمان: لا يرى ولا يعدّل مساحة العمل إلا أعضاؤها، والمالك (العميل) لا يصل للبيانات الخام.

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'شركتي',
  data jsonb not null,
  version bigint not null default 1,
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('مدير الشركة','مدير المشروع','مهندس الموقع','المالك')),
  project_id text,
  display_name text,
  email text,
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null check (role in ('مدير الشركة','مدير المشروع','مهندس الموقع','المالك')),
  project_id text,
  display_name text,
  invited_by uuid default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  unique (workspace_id, email)
);

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;

-- دوال مساعدة (security definer لتجنب تكرار سياسات RLS على نفسها)
create or replace function public.member_role(ws uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.workspace_members where workspace_id = ws and user_id = auth.uid()
$$;

create or replace function public.is_staff(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.member_role(ws) in ('مدير الشركة','مدير المشروع','مهندس الموقع'), false)
$$;

create or replace function public.is_admin(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.member_role(ws) = 'مدير الشركة', false)
$$;

-- workspaces: الفريق يقرأ ويعدّل، مدير الشركة فقط يحذف
drop policy if exists ws_select on public.workspaces;
create policy ws_select on public.workspaces for select using (public.is_staff(id));
drop policy if exists ws_update on public.workspaces;
create policy ws_update on public.workspaces for update using (public.is_staff(id)) with check (public.is_staff(id));
drop policy if exists ws_delete on public.workspaces;
create policy ws_delete on public.workspaces for delete using (public.is_admin(id));
-- الإنشاء يتم عبر الدالة create_workspace فقط

-- members: كل عضو يرى أعضاء شركته، ومدير الشركة يدير الأعضاء
drop policy if exists m_select on public.workspace_members;
create policy m_select on public.workspace_members for select using (public.member_role(workspace_id) is not null);
drop policy if exists m_admin on public.workspace_members;
create policy m_admin on public.workspace_members for all using (public.is_admin(workspace_id)) with check (public.is_admin(workspace_id));

-- invites: مدير الشركة فقط
drop policy if exists i_admin on public.workspace_invites;
create policy i_admin on public.workspace_invites for all using (public.is_admin(workspace_id)) with check (public.is_admin(workspace_id));

-- إنشاء مساحة عمل جديدة وجعل منشئها مدير الشركة
create or replace function public.create_workspace(ws_name text, ws_data jsonb, owner_name text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.workspaces(name, data, created_by, updated_by) values (ws_name, ws_data, auth.uid(), auth.uid()) returning id into new_id;
  insert into public.workspace_members(workspace_id, user_id, role, display_name, email)
    values (new_id, auth.uid(), 'مدير الشركة', owner_name, auth.email());
  return new_id;
end $$;

-- حفظ مع منع الكتابة فوق تعديلات شخص آخر (optimistic locking)
create or replace function public.save_workspace(ws uuid, ws_data jsonb, expected_version bigint)
returns bigint language plpgsql security definer set search_path = public as $$
declare new_version bigint;
begin
  if not public.is_staff(ws) then raise exception 'forbidden'; end if;
  update public.workspaces
     set data = ws_data, version = version + 1, updated_at = now(), updated_by = auth.uid(), name = coalesce(ws_data->'company'->>'name', name)
   where id = ws and version = expected_version
   returning version into new_version;
  if new_version is null then raise exception 'version_conflict'; end if;
  return new_version;
end $$;

-- عند الدخول: تحويل الدعوات المرسلة لبريد المستخدم إلى عضوية
create or replace function public.claim_invites()
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return 0; end if;
  insert into public.workspace_members(workspace_id, user_id, role, project_id, display_name, email)
    select workspace_id, auth.uid(), role, project_id, display_name, lower(email)
      from public.workspace_invites where lower(email) = lower(auth.email())
  on conflict (workspace_id, user_id) do nothing;
  get diagnostics n = row_count;
  delete from public.workspace_invites where lower(email) = lower(auth.email());
  return n;
end $$;

-- مساحات المستخدم مع دوره
create or replace function public.my_workspaces()
returns table(id uuid, name text, role text, project_id text)
language sql stable security definer set search_path = public as $$
  select w.id, w.name, m.role, m.project_id from public.workspaces w
    join public.workspace_members m on m.workspace_id = w.id and m.user_id = auth.uid()
  order by w.created_at
$$;

-- عرض المالك (العميل): مشروعه فقط مع الاعتمادات، بدون عقود المقاولين أو أرقام الشركة الداخلية
create or replace function public.owner_view(ws uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare pid text; d jsonb;
begin
  select project_id into pid from public.workspace_members where workspace_id = ws and user_id = auth.uid() and role = 'المالك';
  if pid is null then raise exception 'forbidden'; end if;
  select data into d from public.workspaces where id = ws;
  return jsonb_build_object(
    'version', d->'version',
    'company', jsonb_build_object('name', d->'company'->>'name', 'currency', d->'company'->>'currency'),
    'projects', coalesce((select jsonb_agg(p) from jsonb_array_elements(d->'projects') p where p->>'id' = pid), '[]'::jsonb),
    'designs', coalesce((select jsonb_agg(x) from jsonb_array_elements(d->'designs') x where x->>'projectId' = pid), '[]'::jsonb),
    'claims', coalesce((select jsonb_agg(x) from jsonb_array_elements(d->'claims') x where x->>'projectId' = pid), '[]'::jsonb),
    'contracts', '[]'::jsonb, 'team', '[]'::jsonb, 'audit', '[]'::jsonb
  );
end $$;

-- صلاحيات الجداول للمستخدمين المسجلين (السياسات أعلاه تحدد الصفوف المسموحة)
grant usage on schema public to authenticated;
grant select, update, delete on public.workspaces to authenticated;
grant select, insert, update, delete on public.workspace_members to authenticated;
grant select, insert, update, delete on public.workspace_invites to authenticated;

grant execute on function public.create_workspace(text, jsonb, text) to authenticated;
grant execute on function public.save_workspace(uuid, jsonb, bigint) to authenticated;
grant execute on function public.claim_invites() to authenticated;
grant execute on function public.my_workspaces() to authenticated;
grant execute on function public.owner_view(uuid) to authenticated;
revoke execute on function public.create_workspace(text, jsonb, text) from anon;
revoke execute on function public.save_workspace(uuid, jsonb, bigint) from anon;

-- التحديث اللحظي: إشعار باقي الأجهزة عند تغيّر البيانات
do $$ begin
  alter publication supabase_realtime add table public.workspaces;
exception when duplicate_object then null; end $$;

-- ===== تخزين الملفات: صور الموقع والمخططات =====
-- كل ملف مساره يبدأ بمعرّف مساحة العمل: {workspace_id}/photos/... أو {workspace_id}/drawings/...
insert into storage.buckets (id, name, public, file_size_limit)
values ('athar-files', 'athar-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

create or replace function public.path_workspace(path text) returns uuid
language sql immutable as $$
  select case when split_part(path, '/', 1) ~ '^[0-9a-f-]{36}$' then split_part(path, '/', 1)::uuid end
$$;

drop policy if exists athar_files_read on storage.objects;
create policy athar_files_read on storage.objects for select to authenticated
  using (bucket_id = 'athar-files' and public.member_role(public.path_workspace(name)) is not null);
drop policy if exists athar_files_insert on storage.objects;
create policy athar_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'athar-files' and public.is_staff(public.path_workspace(name)));
drop policy if exists athar_files_update on storage.objects;
create policy athar_files_update on storage.objects for update to authenticated
  using (bucket_id = 'athar-files' and public.is_staff(public.path_workspace(name)));
drop policy if exists athar_files_delete on storage.objects;
create policy athar_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'athar-files' and public.is_staff(public.path_workspace(name)));
