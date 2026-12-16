create or replace function public.enforce_report_moderation() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_setting('beshtail.confirmation_sync', true) = 'on' and (to_jsonb(new) - 'confirmations_count') = (to_jsonb(old) - 'confirmations_count') then return new; end if;
  if new.moderation_status is distinct from old.moderation_status and not public.has_role(auth.uid(), 'admin') then raise exception 'Only administrators can moderate reports'; end if;
  if new.reporter_id is distinct from old.reporter_id then raise exception 'Ownership cannot be changed'; end if;
  if not public.has_role(auth.uid(), 'admin') and (to_jsonb(new) - 'status') <> (to_jsonb(old) - 'status') then raise exception 'Only report status can be changed'; end if;
  return new;
end;
$$;
create or replace function public.sync_report_confirmations() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('beshtail.confirmation_sync', 'on', true);
  if tg_op = 'INSERT' then update public.reports set confirmations_count = confirmations_count + 1 where id = new.report_id; return new;
  else update public.reports set confirmations_count = greatest(0, confirmations_count - 1) where id = old.report_id; return old; end if;
end;
$$;
