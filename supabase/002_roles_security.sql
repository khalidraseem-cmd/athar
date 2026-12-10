-- أثر: تشديد الصلاحيات على مستوى قاعدة البيانات (2026-12-10).
-- 1) لا تعديل مباشر على جدول workspaces: الحفظ عبر save_workspace فقط.
-- 2) مهندس الموقع لا يقرأ العقود والمستخلصات وبيانات الفوترة: يقرأ عبر staff_view.
-- 3) الحفظ يحمي ما لا يحق للدور تغييره، ويمنع تعديل أو حذف مستخلص صدرت له فاتورة.
-- 4) إشعار التحديث اللحظي عبر جدول صغير workspace_pings بدل قراءة البيانات كاملة.

-- (1) و (2): القراءة المباشرة لمدير الشركة ومدير المشروع فقط، ولا تعديل مباشر لأحد
drop policy if exists ws_select on public.workspaces;
create policy ws_select on public.workspaces for select
  using (coalesce(public.member_role(id) in ('مدير الشركة','مدير المشروع'), false));
drop policy if exists ws_update on public.workspaces;
revoke update on public.workspaces from authenticated;

create or replace function public.staff_view(ws uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r text; d jsonb; v bigint;
begin
  r := public.member_role(ws);
  if r is null or r = 'المالك' then raise exception 'forbidden'; end if;
  select data, version into d, v from public.workspaces where id = ws;
  if r = 'مهندس الموقع' then
    d := d - 'contracts' - 'claims' || jsonb_build_object('contracts','[]'::jsonb,'claims','[]'::jsonb,
         'company', (d->'company') - 'tax');
  end if;
  return jsonb_build_object('data', d, 'version', v);
end $$;
grant execute on function public.staff_view(uuid) to authenticated;
revoke execute on function public.staff_view(uuid) from anon;

-- (3) الحفظ حسب الدور
create or replace function public.save_workspace(ws uuid, ws_data jsonb, expected_version bigint)
returns bigint language plpgsql security definer set search_path = public as $$
declare new_version bigint; r text; old jsonb; seq jsonb;
begin
  r := public.member_role(ws);
  if r is null or r = 'المالك' then raise exception 'forbidden'; end if;
  select data into old from public.workspaces where id = ws and version = expected_version for update;
  if old is null then raise exception 'version_conflict'; end if;

  if r = 'مهندس الموقع' then
    ws_data := ws_data || jsonb_build_object('contracts', coalesce(old->'contracts','[]'), 'claims', coalesce(old->'claims','[]'),
                                             'company', old->'company', 'team', coalesce(old->'team','[]'));
  elsif r = 'مدير المشروع' then
    seq := ws_data #> '{company,tax,seq}';
    ws_data := ws_data || jsonb_build_object('company',
                 case when seq is not null and old->'company' ? 'tax' then jsonb_set(old->'company', '{tax,seq}', seq) else old->'company' end,
               'team', coalesce(old->'team','[]'));
  end if;

  -- مستخلص صدرت له فاتورة: يبقى موجودًا بنفس القيمة ونفس الفاتورة
  if exists (
    select 1 from jsonb_array_elements(coalesce(old->'claims','[]')) oc
     where oc ? 'invoice' and not exists (
       select 1 from jsonb_array_elements(coalesce(ws_data->'claims','[]')) nc
        where nc->>'id' = oc->>'id' and nc->'invoice' = oc->'invoice' and nc->'amount' = oc->'amount')
  ) then raise exception 'invoice_locked'; end if;
  -- رقم الفاتورة التسلسلي لا يرجع للخلف
  if coalesce((ws_data #>> '{company,tax,seq}')::bigint, 0) < coalesce((old #>> '{company,tax,seq}')::bigint, 0)
    then raise exception 'invoice_locked'; end if;

  update public.workspaces
     set data = ws_data, version = version + 1, updated_at = now(), updated_by = auth.uid(),
         name = coalesce(ws_data->'company'->>'name', name)
   where id = ws and version = expected_version
   returning version into new_version;
  if new_version is null then raise exception 'version_conflict'; end if;
  return new_version;
end $$;

-- (4) إشعار التحديث اللحظي
create table if not exists public.workspace_pings (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  version bigint not null,
  updated_by uuid,
  updated_at timestamptz not null default now()
);
alter table public.workspace_pings enable row level security;
drop policy if exists ping_select on public.workspace_pings;
create policy ping_select on public.workspace_pings for select using (public.is_staff(workspace_id));
grant select on public.workspace_pings to authenticated;

create or replace function public.ping_workspace() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.workspace_pings(workspace_id, version, updated_by, updated_at)
    values (new.id, new.version, new.updated_by, now())
  on conflict (workspace_id) do update set version = excluded.version, updated_by = excluded.updated_by, updated_at = now();
  return new;
end $$;
drop trigger if exists workspaces_ping on public.workspaces;
create trigger workspaces_ping after insert or update on public.workspaces
  for each row execute function public.ping_workspace();
insert into public.workspace_pings(workspace_id, version, updated_by)
  select id, version, updated_by from public.workspaces
on conflict (workspace_id) do update set version = excluded.version;

do $$ begin
  alter publication supabase_realtime add table public.workspace_pings;
exception when duplicate_object then null; end $$;
