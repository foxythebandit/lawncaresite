-- Stripe billing for done visits (owner requests 2-3 Dec 2026).
-- Invoices: one per visit, staff-sent after a preview, Stripe emails it, due in 7 days.
-- Saved cards: the customer saves a card through a link; staff charge it for a done visit only
-- with a one-click "Charge saved card" after a preview. Nothing here charges anyone by itself.
-- Paid invoices and successful card charges record one processor_verified payment on the visit.

-- A save-card link for a customer. The token is the link; service role only.
create table public.card_setup_links (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  token text not null unique check (length(token) >= 32),
  status text not null default 'open' check (status in ('open','saved','revoked')),
  stripe_customer_id text,
  emailed_to text,
  emailed_at timestamptz,
  saved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index card_setup_links_one_open_idx on public.card_setup_links(customer_id) where status = 'open';
create trigger crm_card_setup_links_touch before update on public.card_setup_links
  for each row execute function public.crm_touch_updated_at();

-- The card a customer saved. One active card per customer; a newer save replaces it.
create table public.customer_cards (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  setup_link_id uuid references public.card_setup_links(id),
  stripe_customer_id text not null,
  payment_method_id text not null unique,
  brand text,
  last4 text,
  exp_month integer,
  exp_year integer,
  saved_at timestamptz not null default now(),
  removed_at timestamptz
);
create unique index customer_cards_one_active_idx on public.customer_cards(customer_id) where removed_at is null;
create index customer_cards_setup_link_id_idx on public.customer_cards(setup_link_id);

-- A staff-clicked charge of a saved card for one visit. id is the click's operation id.
create table public.card_charges (
  id uuid primary key,
  booking_id uuid not null references public.bookings(id) on delete restrict,
  card_id uuid not null references public.customer_cards(id),
  amount numeric(12,2) not null check (amount > 0 and amount = round(amount,2)),
  status text not null default 'charging' check (status in ('charging','processing','succeeded','failed')),
  payment_intent_id text unique,
  failure text,
  payment_id uuid unique references public.job_payments(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index card_charges_one_in_flight_idx on public.card_charges(booking_id) where status in ('charging','processing');
create index card_charges_booking_id_idx on public.card_charges(booking_id);
create index card_charges_card_id_idx on public.card_charges(card_id);
create trigger crm_card_charges_touch before update on public.card_charges
  for each row execute function public.crm_touch_updated_at();

alter table public.card_setup_links enable row level security;
alter table public.customer_cards enable row level security;
alter table public.card_charges enable row level security;
revoke all on public.card_setup_links,public.customer_cards,public.card_charges from public,anon,authenticated;
grant select,insert,update on public.card_setup_links,public.customer_cards,public.card_charges to service_role;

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
  if exists(select 1 from public.card_charges where booking_id = p_booking_id and status in ('charging','processing')) then
    raise exception 'A card charge for this visit is in progress.' using errcode = '23505';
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

-- Stripe says the customer saved a card through a link. Idempotent per payment method;
-- replaces the customer's previous active card.
create function public.crm_card_save(p_link_id uuid,p_stripe_customer_id text,p_payment_method_id text,
  p_brand text,p_last4 text,p_exp_month integer,p_exp_year integer)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare l public.card_setup_links; c public.customer_cards;
begin
  select * into l from public.card_setup_links where id = p_link_id for update;
  if not found then raise exception 'Save-card link not found' using errcode = 'P0002'; end if;
  select * into c from public.customer_cards where payment_method_id = p_payment_method_id;
  if found then return to_jsonb(c); end if;
  if l.status = 'revoked' then raise exception 'This save-card link was turned off' using errcode = '22023'; end if;
  update public.customer_cards set removed_at = now() where customer_id = l.customer_id and removed_at is null;
  insert into public.customer_cards(customer_id,setup_link_id,stripe_customer_id,payment_method_id,brand,last4,exp_month,exp_year)
    values(l.customer_id,l.id,p_stripe_customer_id,p_payment_method_id,p_brand,p_last4,p_exp_month,p_exp_year)
    returning * into c;
  update public.card_setup_links set status = 'saved', saved_at = now() where id = l.id;
  return to_jsonb(c);
end $$;

-- Staff clicked "Charge" after the preview. Same rechecks as an invoice, plus the card must be the
-- visit customer's active card and no invoice may be open. Retrying the same operation returns the row.
create function public.crm_card_charge_begin(p_booking_id uuid,p_expected_updated_at timestamptz,
  p_expected_paid numeric,p_operation_id uuid,p_card_id uuid,p_amount numeric)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare b public.bookings; v public.card_charges; v_paid numeric;
begin
  select * into v from public.card_charges where id = p_operation_id;
  if found then
    if v.booking_id <> p_booking_id or v.card_id <> p_card_id or v.amount <> p_amount then
      raise exception 'Charge operation conflict' using errcode = '23505';
    end if;
    return to_jsonb(v);
  end if;
  select * into b from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'Job not found' using errcode = 'P0002'; end if;
  if b.status <> 'completed' then
    raise exception 'Mark the visit done before charging for it' using errcode = '22023';
  end if;
  if b.updated_at <> p_expected_updated_at then
    raise exception 'Visit changed since the preview. Preview the charge again.' using errcode = '40001';
  end if;
  if not exists(select 1 from public.customer_cards where id = p_card_id and customer_id = b.customer_id and removed_at is null) then
    raise exception 'That card is no longer saved for this customer.' using errcode = '22023';
  end if;
  select coalesce(sum(amount),0) into v_paid from public.job_payments where booking_id = p_booking_id;
  if v_paid <> p_expected_paid then
    raise exception 'A payment was recorded since the preview. Preview the charge again.' using errcode = '40001';
  end if;
  if exists(select 1 from public.visit_invoices where booking_id = p_booking_id and status in ('sending','open')) then
    raise exception 'This visit has an open invoice. Void it before charging the card.' using errcode = '23505';
  end if;
  if exists(select 1 from public.card_charges where booking_id = p_booking_id and status in ('charging','processing')) then
    raise exception 'A card charge for this visit is in progress.' using errcode = '23505';
  end if;
  insert into public.card_charges(id,booking_id,card_id,amount) values(p_operation_id,p_booking_id,p_card_id,p_amount)
    returning * into v;
  return to_jsonb(v);
end $$;

-- Applies Stripe's PaymentIntent result. Success records the received amount once.
create function public.crm_card_charge_sync(p_charge_id uuid,p_payment_intent_id text,p_status text,
  p_amount_received numeric,p_paid_on date,p_failure text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v public.card_charges;
begin
  select * into v from public.card_charges
    where id = p_charge_id or (p_charge_id is null and payment_intent_id = p_payment_intent_id) for update;
  if not found then return null; end if;
  v.payment_intent_id := coalesce(v.payment_intent_id,p_payment_intent_id);
  if v.status = 'succeeded' then
    null;
  elsif p_status = 'succeeded' then
    if v.payment_id is null and coalesce(p_amount_received,0) > 0 then
      v.payment_id := public.record_job_payment(v.booking_id,v.id,p_amount_received,
        coalesce(p_paid_on,(now() at time zone 'America/Chicago')::date),'Stripe saved card','processor_verified');
    end if;
    v.status := 'succeeded'; v.failure := null;
  elsif p_status = 'processing' then
    v.status := 'processing';
  elsif p_status = 'failed' then
    v.status := 'failed'; v.failure := left(coalesce(p_failure,'Card declined'),300);
  end if;
  update public.card_charges set payment_intent_id = v.payment_intent_id, status = v.status,
    failure = v.failure, payment_id = v.payment_id where id = v.id returning * into v;
  return to_jsonb(v);
end $$;

revoke all on function public.crm_card_save(uuid,text,text,text,text,integer,integer),
  public.crm_card_charge_begin(uuid,timestamptz,numeric,uuid,uuid,numeric),
  public.crm_card_charge_sync(uuid,text,text,numeric,date,text) from public,anon,authenticated;
grant execute on function public.crm_card_save(uuid,text,text,text,text,integer,integer),
  public.crm_card_charge_begin(uuid,timestamptz,numeric,uuid,uuid,numeric),
  public.crm_card_charge_sync(uuid,text,text,numeric,date,text) to service_role;
