alter table public.profiles add column application_status text not null default 'pending' check(application_status in ('pending','approved','rejected','inactive')), add column application_reviewed_at timestamptz;
update public.profiles set application_status=case when active then 'approved' when approval_pending then 'pending' else 'inactive' end;
create or replace function service_team_private.enforce_member_approval() returns trigger language plpgsql set search_path='' as $$
begin
if TG_OP='INSERT' then new.active:=false;new.approval_pending:=true;new.application_status:='pending';new.application_reviewed_at:=null;
else
if (new.active is distinct from old.active or new.approval_pending is distinct from old.approval_pending or new.application_status is distinct from old.application_status or new.application_reviewed_at is distinct from old.application_reviewed_at) and not public.is_team_admin() then raise exception 'Administrator approval required';end if;
if new.active and (not old.active or old.approval_pending) then new.approval_pending:=false;new.application_status:='approved';new.application_reviewed_at:=now();
elsif old.approval_pending and not new.approval_pending and not new.active then new.application_status:='rejected';new.application_reviewed_at:=now();
elsif old.active and not new.active then new.application_status:='inactive';new.application_reviewed_at:=now();
end if;
end if;return new;end $$;
