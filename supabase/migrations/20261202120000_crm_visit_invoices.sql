-- Stripe invoices for done visits (owner request 2 Dec 2026). One invoice per visit, staff-sent
-- after a preview, Stripe emails it, due in 7 days. Nothing here charges anyone: a paid invoice
-- reported by Stripe is recorded once as a processor_verified payment on the visit.

create table public.visit_invoices (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  operation_id uuid not null unique,
  payment_operation_id uuid not null unique default gen_random_uuid(),
  status text not null default 'sending'
    check (status in ('sending','open','paid','void','uncollectible','discarded')),
  amount numeric(12,2) not null check (amount > 0 and amount = round(amount,2)),
  email text not null check (btrim(email) <> ''),
  lines jsonb not null check (jsonb_typeof(lines) = 'array'),
  due_on date not null,
  stripe_invoice_id text unique,
  stripe_customer_id text,
  number text,
  hosted_url text,
  payment_id uuid unique references public.job_payments(id),
  paid_off_stripe numeric(12,2),
  sent_at timestamptz,
  paid_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One invoice in flight per visit; paid, void and discarded ones stay as history.
create unique index visit_invoices_one_open_idx on public.visit_invoices(booking_id)
  where status in ('sending','open');
create index visit_invoices_booking_id_idx on public.visit_invoices(booking_id);
create trigger crm_visit_invoices_touch before update on public.visit_invoices
  for each row execute function public.crm_touch_updated_at();
alter table public.visit_invoices enable row level security;
revoke all on public.visit_invoices from public,anon,authenticated;
grant select,insert,update on public.visit_invoices to service_role;

-- Staff clicked Send after the preview. Rechecks the previewed visit version and paid total,
-- then claims the visit's single open invoice slot. Retrying the same operation returns the row.
create function public.crm_invoice_begin(p_booking_id uuid,p_expected_updated_at timestamptz,
  p_expected_paid numeric,p_operation_id uuid,p_amount numeric,p_email text,p_lines jsonb,p_due_on date)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare b public.bookings; v public.visit_invoices; v_paid numeric;
begin
  select * into v from public.visit_invoices where operation_id = p_operation_id;
  if found then
    if v.booking_id <> p_booking_id then
      raise exception 'Invoice operation conflict' using errcode = '23505';
    end if;
    return to_jsonb(v);
  end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Job not found' using errcode = 'P0002'; end if;
  if b.status <> 'completed' then
    raise exception 'Mark the visit done before invoicing it' using errcode = '22023';
  end if;
  if b.updated_at <> p_expected_updated_at then
    raise exception 'Visit changed since the preview. Preview the invoice again.' using errcode = '40001';
  end if;
  select coalesce(sum(amount),0) into v_paid from public.job_payments where booking_id = p_booking_id;
  if v_paid <> p_expected_paid then
    raise exception 'A payment was recorded since the preview. Preview the invoice again.' using errcode = '40001';
  end if;
  if exists(select 1 from public.visit_invoices where booking_id = p_booking_id and status in ('sending','open')) then
    raise exception 'This visit already has an open invoice.' using errcode = '23505';
  end if;
  insert into public.visit_invoices(booking_id,operation_id,amount,email,lines,due_on)
    values(p_booking_id,p_operation_id,p_amount,btrim(p_email),p_lines,p_due_on)
    returning * into v;
  return to_jsonb(v);
end $$;

-- Applies what Stripe reports for an invoice. The only writer of status after 'sending', used by
-- the send flow, the staff refresh button and the signed webhook. A paid invoice records its
-- Stripe-collected amount on the visit exactly once (row lock + payment_operation_id).
create function public.crm_invoice_sync(p_stripe_invoice_id text,p_status text,p_amount_paid numeric,
  p_paid_off_stripe numeric,p_paid_on date,p_number text,p_hosted_url text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v public.visit_invoices; v_verified numeric; v_payment uuid;
begin
  select * into v from public.visit_invoices where stripe_invoice_id = p_stripe_invoice_id for update;
  if not found then return null; end if; -- not a CRM invoice
  v.number := coalesce(p_number,v.number);
  v.hosted_url := coalesce(p_hosted_url,v.hosted_url);
  if p_status = 'paid' and v.status <> 'paid' then
    v_verified := coalesce(p_amount_paid,0) - coalesce(p_paid_off_stripe,0);
    if v_verified > 0 and v.payment_id is null then
      v_payment := public.record_job_payment(v.booking_id,v.payment_operation_id,v_verified,
        coalesce(p_paid_on,(now() at time zone 'America/Chicago')::date),'Stripe invoice','processor_verified');
      v.payment_id := v_payment;
    end if;
    v.paid_off_stripe := nullif(coalesce(p_paid_off_stripe,0),0);
    v.status := 'paid'; v.paid_at := now();
  elsif p_status in ('void','uncollectible') and v.status in ('sending','open') then
    v.status := p_status; v.closed_at := now();
  elsif p_status = 'open' and v.status = 'sending' then
    v.status := 'open'; v.sent_at := coalesce(v.sent_at,now());
  end if;
  update public.visit_invoices set status = v.status, number = v.number, hosted_url = v.hosted_url,
    payment_id = v.payment_id, paid_off_stripe = v.paid_off_stripe, sent_at = v.sent_at,
    paid_at = v.paid_at, closed_at = v.closed_at
    where id = v.id returning * into v;
  return to_jsonb(v);
end $$;

revoke all on function public.crm_invoice_begin(uuid,timestamptz,numeric,uuid,numeric,text,jsonb,date),
  public.crm_invoice_sync(text,text,numeric,numeric,date,text,text) from public,anon,authenticated;
grant execute on function public.crm_invoice_begin(uuid,timestamptz,numeric,uuid,numeric,text,jsonb,date),
  public.crm_invoice_sync(text,text,numeric,numeric,date,text,text) to service_role;
