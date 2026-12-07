-- Vita Commercial — initial schema (Phase 1 + opportunity foundation)
-- Target: Supabase Postgres 15+. Money is always integer cents (bigint).
-- Security model: RLS on every table. The public website writes through
-- server-side code using the service role after validation; anon has no table access.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type app_role as enum ('founder', 'admin', 'staff', 'customer', 'vendor');
create type org_kind as enum ('internal', 'customer', 'vendor');
create type opportunity_status as enum (
  'new','under_review','qualified','rfq_out','pricing','proposal_draft','awaiting_approval',
  'submitted','awarded','contracted','lost','no_bid','expired','cancelled','withdrawn');
create type vendor_status as enum (
  'prospect','contacted','application_received','under_review','documents_required',
  'qualified','active','suspended','rejected');
create type subcontracting_policy as enum ('permitted','permitted_with_approval','limited','prohibited','unknown');
create type tri_state as enum ('yes','no','unknown');
create type approval_status as enum ('pending','approved','rejected','cancelled');
create type approval_action as enum (
  'submit_binding_bid','sign_agreement','accept_contract_award','hire_employee','engage_subcontractor',
  'commit_funds','initiate_payment','change_banking_info','publish_marketing_campaign',
  'send_initial_outreach','material_pricing_change','terminate_agreement','withdraw_bid');
create type prospect_status as enum (
  'new','researching','ready_for_outreach','contacted','responded','qualified','unqualified','do_not_contact');
create type comm_status as enum ('draft','pending_approval','approved','sent','received','failed','cancelled');
create type verification_kind as enum ('business_registration','insurance','workers_comp','license','classification_review','references','w9');
create type verification_result as enum ('pass','fail','pending');

-- ---------------------------------------------------------------------------
-- Organizations & profiles
-- ---------------------------------------------------------------------------
create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  kind org_kind not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references organizations(id),
  full_name text,
  role app_role not null,
  created_at timestamptz not null default now()
);
create index on profiles(organization_id);

-- Role helpers (security definer so policies can read profiles without recursion)
create or replace function public.my_role() returns app_role
language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

create or replace function public.my_org() returns uuid
language sql stable security definer set search_path = public as
$$ select organization_id from profiles where id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(my_role() in ('founder','admin','staff'), false) $$;

create or replace function public.is_founder_or_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(my_role() in ('founder','admin'), false) $$;

-- Profiles: users can never change their own role/org.
create or replace function public.protect_profile() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and (new.role <> old.role or new.organization_id <> old.organization_id)
     and not public.is_founder_or_admin() and current_user not in ('postgres','service_role') then
    raise exception 'Only founders/admins can change roles or organizations';
  end if;
  return new;
end $$;
create trigger profiles_protect before update on profiles for each row execute function protect_profile();

-- ---------------------------------------------------------------------------
-- Audit log (append-only)
-- ---------------------------------------------------------------------------
create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_label text, -- e.g. 'system', 'agent:contract_analyst', 'public_form'
  action text not null,
  entity text not null,
  entity_id text,
  detail jsonb not null default '{}'::jsonb
);
create index on audit_log(entity, entity_id);
create index on audit_log(at desc);

create or replace function public.block_audit_mutation() returns trigger language plpgsql as $$
begin raise exception 'audit_log is append-only'; end $$;
create trigger audit_no_update before update or delete on audit_log for each row execute function block_audit_mutation();

create or replace function public.write_audit(p_action text, p_entity text, p_entity_id text, p_detail jsonb, p_label text default null)
returns void language sql security definer set search_path = public as
$$ insert into audit_log(actor_id, actor_label, action, entity, entity_id, detail)
   values (auth.uid(), coalesce(p_label, case when auth.uid() is null then 'system' else 'user' end), p_action, p_entity, p_entity_id, coalesce(p_detail,'{}'::jsonb)) $$;

-- ---------------------------------------------------------------------------
-- Automation control (singleton): emergency stop + spending limits
-- ---------------------------------------------------------------------------
create table automation_settings (
  id smallint primary key default 1 check (id = 1),
  kill_switch_engaged boolean not null default true, -- safe default: automation OFF
  global_daily_cost_limit_cents bigint not null default 500 check (global_daily_cost_limit_cents >= 0),
  outreach_daily_limit int not null default 0 check (outreach_daily_limit >= 0),
  available_working_capital_cents bigint not null default 0,
  integrations_mode text not null default 'read_only' check (integrations_mode in ('read_only','draft_only')),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into automation_settings(id) values (1);

-- ---------------------------------------------------------------------------
-- Approvals inbox
-- ---------------------------------------------------------------------------
create table approvals (
  id uuid primary key default gen_random_uuid(),
  action_type approval_action not null,
  subject_type text not null,
  subject_id uuid,
  summary text not null check (length(summary) between 3 and 500),
  details jsonb not null default '{}'::jsonb,
  amount_cents bigint,
  priority smallint not null default 2 check (priority between 1 and 3), -- 1 = urgent
  due_at timestamptz,
  status approval_status not null default 'pending',
  requested_by uuid,
  requested_by_label text not null default 'user',
  decided_by uuid,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now()
);
create index on approvals(status, priority, due_at);
create index on approvals(subject_type, subject_id);

create or replace function public.guard_approval_decision() returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if old.status <> 'pending' then raise exception 'Approval already decided'; end if;
    if new.status in ('approved','rejected') then
      if current_user not in ('postgres') and coalesce(public.my_role() = 'founder', false) = false then
        raise exception 'Only the founder can approve or reject';
      end if;
      new.decided_by := auth.uid();
      new.decided_at := now();
    end if;
    perform write_audit('approval_' || new.status::text, 'approvals', new.id::text,
      jsonb_build_object('action_type', new.action_type, 'subject_type', new.subject_type, 'subject_id', new.subject_id));
  end if;
  return new;
end $$;
create trigger approvals_guard before update on approvals for each row execute function guard_approval_decision();

-- ---------------------------------------------------------------------------
-- Public intake: proposal requests & service partner applications
-- ---------------------------------------------------------------------------
create table proposal_requests (
  id uuid primary key default gen_random_uuid(),
  contact_name text not null,
  company_name text not null,
  email text not null,
  phone text,
  role text,
  property_type text not null,
  service_area text not null,
  property_address text,
  approx_square_feet int,
  services text[] not null,
  frequency text not null,
  desired_start text,
  details text,
  consent_to_contact boolean not null check (consent_to_contact),
  status text not null default 'new' check (status in ('new','contacted','qualified','proposal_in_progress','declined','spam')),
  prospect_id uuid,
  submitter_ip_hash text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on proposal_requests(created_at desc);

create table vendor_applications (
  id uuid primary key default gen_random_uuid(),
  legal_business_name text not null,
  dba text,
  contact_name text not null,
  email text not null,
  phone text not null,
  website_url text,
  service_categories text[] not null,
  coverage_areas text[] not null,
  years_in_business int not null,
  commercial_experience text not null,
  employee_count int not null,
  capacity_description text,
  availability text,
  equipment text,
  has_general_liability boolean not null,
  workers_comp text not null check (workers_comp in ('yes','no','exempt')),
  insurance_carrier text,
  licenses text,
  references_text text,
  preferred_contract_size text,
  payment_terms_preference text,
  owns_equipment_sets_methods boolean not null,
  serves_other_clients boolean not null,
  vendor_id uuid,
  submitter_ip_hash text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index on vendor_applications(created_at desc);

-- ---------------------------------------------------------------------------
-- Service partners (vendors)
-- ---------------------------------------------------------------------------
create table vendors (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id),
  legal_name text not null,
  dba text,
  status vendor_status not null default 'prospect',
  email text,
  phone text,
  website_url text,
  service_categories text[] not null default '{}',
  coverage_areas text[] not null default '{}',
  years_in_business int,
  employee_count int,
  general_liability_expires_on date,
  workers_comp_expires_on date,
  notes text,
  source text, -- application, directory, referral...
  source_url text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on vendors(status);

create table vendor_verifications (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references vendors(id) on delete cascade,
  kind verification_kind not null,
  result verification_result not null default 'pending',
  evidence_storage_path text,
  expires_on date,
  verified_by uuid,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);
create index on vendor_verifications(vendor_id, kind);

-- A vendor cannot be 'qualified' or 'active' without real verifications.
create or replace function public.guard_vendor_status() returns trigger language plpgsql as $$
declare missing text[];
begin
  if new.status is distinct from old.status and new.status in ('qualified','active') then
    select array_agg(k) into missing from unnest(array['business_registration','insurance','classification_review','references']::verification_kind[]) k
    where not exists (
      select 1 from vendor_verifications v
      where v.vendor_id = new.id and v.kind = k and v.result = 'pass' and v.verified_by is not null
        and (v.expires_on is null or v.expires_on >= current_date));
    if missing is not null then
      raise exception 'Vendor cannot be %: missing passed verifications: %', new.status, missing;
    end if;
    if new.general_liability_expires_on is null or new.general_liability_expires_on < current_date then
      raise exception 'Vendor cannot be %: general liability expired or missing', new.status;
    end if;
  end if;
  if new.status is distinct from old.status then
    perform write_audit('vendor_status_change', 'vendors', new.id::text, jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger vendors_guard before update on vendors for each row execute function guard_vendor_status();

-- ---------------------------------------------------------------------------
-- CRM: prospects, contacts, communications, suppression
-- ---------------------------------------------------------------------------
create table prospects (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  segment text not null check (segment in ('property_manager','office','retail_center','hoa','apartment','hotel','warehouse','industrial','local_business','government','other')),
  website_url text,
  address text,
  city text,
  county text,
  status prospect_status not null default 'new',
  source text not null, -- where we found them (must be a permitted source)
  source_url text,
  notes text,
  next_follow_up_on date,
  owner_id uuid,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on prospects(status);

create table contacts (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid references prospects(id) on delete cascade,
  vendor_id uuid references vendors(id) on delete cascade,
  full_name text,
  title text,
  email text,
  phone text,
  source_url text, -- where this publicly listed business contact was found
  created_at timestamptz not null default now(),
  check (prospect_id is not null or vendor_id is not null)
);

create table suppression_list (
  value text primary key check (value = lower(value)), -- email or '@domain'
  reason text not null,
  added_at timestamptz not null default now()
);

create table communications (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid references prospects(id) on delete set null,
  vendor_id uuid references vendors(id) on delete set null,
  proposal_request_id uuid references proposal_requests(id) on delete set null,
  channel text not null check (channel in ('email','phone','in_person','portal','letter','sms')),
  direction text not null check (direction in ('outbound','inbound')),
  subject text,
  body text,
  ai_drafted boolean not null default false,
  status comm_status not null default 'draft',
  approval_id uuid references approvals(id),
  occurred_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index on communications(prospect_id);

-- Outbound messages cannot be marked sent without an approval (first contact) and never to suppressed recipients.
create or replace function public.guard_communication() returns trigger language plpgsql as $$
declare recipient text;
begin
  if new.direction = 'outbound' and new.status = 'sent' and (tg_op = 'INSERT' or old.status <> 'sent') then
    if new.approval_id is null or not exists (select 1 from approvals a where a.id = new.approval_id and a.status = 'approved') then
      raise exception 'Outbound communication requires an approved founder approval before sending';
    end if;
    select lower(c.email) into recipient from contacts c where c.prospect_id = new.prospect_id and c.email is not null limit 1;
    if recipient is not null and exists (select 1 from suppression_list s where s.value = recipient or s.value = '@' || split_part(recipient,'@',2)) then
      raise exception 'Recipient is on the suppression list';
    end if;
  end if;
  return new;
end $$;
create trigger communications_guard before insert or update on communications for each row execute function guard_communication();

-- ---------------------------------------------------------------------------
-- Opportunities
-- ---------------------------------------------------------------------------
create table opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source text not null,
  source_url text not null,
  solicitation_number text,
  dedupe_key text not null,
  issuing_organization text not null,
  city text,
  county text,
  state text not null default 'FL',
  service_category text,
  scope_summary text,
  -- Values: disclosed (from the solicitation) and estimated (ours) are kept SEPARATE.
  disclosed_value_cents bigint check (disclosed_value_cents >= 0),
  estimated_value_cents bigint check (estimated_value_cents >= 0),
  estimate_basis text,
  submission_deadline timestamptz,
  contract_duration_months int,
  required_experience_years int,
  insurance_requirements text,
  licensing_requirements text,
  bonding_required tri_state not null default 'unknown',
  mandatory_site_visit tri_state not null default 'unknown',
  site_visit_at text,
  subcontracting subcontracting_policy not null default 'unknown',
  subcontracting_limit_pct numeric(5,2) check (subcontracting_limit_pct between 0 and 100),
  assignment_restricted tri_state not null default 'unknown',
  payment_terms_days int,
  required_documents text,
  procurement_contact text,
  status opportunity_status not null default 'new',
  discovered_at timestamptz not null default now(),
  last_verified_at timestamptz,
  created_by uuid,
  created_by_label text not null default 'user',
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (dedupe_key)
);
create index on opportunities(status);
create index on opportunities(submission_deadline);

create table opportunity_documents (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  sha256 text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 52428800),
  source_url text,
  uploaded_by uuid,
  created_at timestamptz not null default now(),
  unique (opportunity_id, sha256)
);

create table opportunity_requirements (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  field text not null,
  value text not null,
  document_id uuid references opportunity_documents(id) on delete set null,
  page int,
  section text,
  quote text,
  verification text not null default 'missing_citation' check (verification in ('verified','unverified_quote','missing_citation','human_confirmed')),
  needs_human_review boolean not null default true,
  extracted_by text not null default 'human',
  reviewed_by uuid,
  created_at timestamptz not null default now()
);
create index on opportunity_requirements(opportunity_id);

create table opportunity_scores (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  score int not null check (score between 0 and 100),
  band text not null,
  recommendation text not null,
  factors jsonb not null,
  disqualifiers jsonb not null,
  config_version text not null,
  computed_at timestamptz not null default now()
);
create index on opportunity_scores(opportunity_id, computed_at desc);

create table opportunity_status_history (
  id bigint generated always as identity primary key,
  opportunity_id uuid not null references opportunities(id) on delete cascade,
  from_status opportunity_status,
  to_status opportunity_status not null,
  approval_id uuid references approvals(id),
  changed_by uuid,
  changed_at timestamptz not null default now(),
  note text
);

-- Mirror of src/lib/domain/status.ts. Gated transitions require an approved approval row.
create or replace function public.guard_opportunity_status() returns trigger language plpgsql security definer set search_path = public as $$
declare
  allowed jsonb := '{
    "new":["under_review","no_bid","expired","cancelled"],
    "under_review":["qualified","no_bid","expired","cancelled"],
    "qualified":["rfq_out","no_bid","expired","cancelled"],
    "rfq_out":["pricing","no_bid","expired","cancelled"],
    "pricing":["proposal_draft","rfq_out","no_bid","expired","cancelled"],
    "proposal_draft":["awaiting_approval","pricing","no_bid","expired","cancelled"],
    "awaiting_approval":["submitted","proposal_draft","no_bid","expired","cancelled"],
    "submitted":["awarded","lost","withdrawn","cancelled"],
    "awarded":["contracted","withdrawn","cancelled"],
    "contracted":[],"lost":[],"no_bid":[],"expired":[],"cancelled":[],"withdrawn":[]}'::jsonb;
  gate approval_action;
  approval uuid := nullif(current_setting('vita.approval_id', true), '')::uuid;
begin
  new.updated_at := now();
  if new.status is not distinct from old.status then return new; end if;
  if not (allowed -> old.status::text) ? new.status::text then
    raise exception 'Invalid opportunity status change: % -> %', old.status, new.status;
  end if;
  gate := case new.status when 'submitted' then 'submit_binding_bid'::approval_action
                          when 'contracted' then 'accept_contract_award'::approval_action
                          when 'withdrawn' then 'withdraw_bid'::approval_action end;
  if gate is not null and not exists (
      select 1 from approvals a where a.id = approval and a.status = 'approved'
        and a.action_type = gate and a.subject_type = 'opportunity' and a.subject_id = new.id) then
    raise exception 'Status % requires an approved % founder approval for this opportunity', new.status, gate;
  end if;
  insert into opportunity_status_history(opportunity_id, from_status, to_status, approval_id, changed_by, note)
  values (new.id, old.status, new.status, approval, auth.uid(), nullif(current_setting('vita.status_note', true), ''));
  perform write_audit('opportunity_status_change', 'opportunities', new.id::text,
    jsonb_build_object('from', old.status, 'to', new.status, 'approval_id', approval));
  return new;
end $$;
create trigger opportunities_guard before update on opportunities for each row execute function guard_opportunity_status();

-- Expiration detection: call from a scheduled job (pg_cron / Supabase cron).
create or replace function public.expire_overdue_opportunities() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update opportunities set status = 'expired', last_verified_at = now()
  where submission_deadline is not null and submission_deadline <= now()
    and status in ('new','under_review','qualified','rfq_out','pricing','proposal_draft','awaiting_approval');
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------------------------------------------------------------------------
-- Contracts, invoices, vendor payments (minimal now; expanded in Phase 4/5)
-- ---------------------------------------------------------------------------
create table contracts (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references opportunities(id),
  customer_org_id uuid references organizations(id),
  vendor_id uuid references vendors(id),
  title text not null,
  status text not null default 'draft' check (status in ('draft','pending_signature','active','suspended','ended','terminated')),
  monthly_customer_value_cents bigint not null default 0 check (monthly_customer_value_cents >= 0),
  monthly_vendor_cost_cents bigint not null default 0 check (monthly_vendor_cost_cents >= 0),
  starts_on date,
  ends_on date,
  renewal_notice_days int,
  signed_approval_id uuid references approvals(id),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.guard_contract_activation() returns trigger language plpgsql as $$
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status <> 'active') then
    if new.signed_approval_id is null or not exists (
      select 1 from approvals a where a.id = new.signed_approval_id and a.status = 'approved' and a.action_type = 'sign_agreement') then
      raise exception 'Contract cannot become active without an approved sign_agreement approval';
    end if;
  end if;
  return new;
end $$;
create trigger contracts_guard before insert or update on contracts for each row execute function guard_contract_activation();

create table invoices (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references contracts(id),
  invoice_number text not null unique,
  amount_cents bigint not null check (amount_cents > 0),
  issued_on date not null,
  due_on date not null,
  status text not null default 'draft' check (status in ('draft','sent','partially_paid','paid','void','overdue')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table payments_received (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id),
  amount_cents bigint not null check (amount_cents > 0),
  received_on date not null,
  external_ref text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (invoice_id, external_ref) -- prevents duplicate recording of one payment
);

create table vendor_payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references contracts(id),
  vendor_id uuid not null references vendors(id),
  amount_cents bigint not null check (amount_cents > 0),
  due_on date not null,
  status text not null default 'scheduled' check (status in ('scheduled','approved','paid','cancelled')),
  approval_id uuid references approvals(id),
  idempotency_key text not null unique,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.guard_vendor_payment() returns trigger language plpgsql as $$
begin
  if new.status in ('approved','paid') and (tg_op = 'INSERT' or old.status not in ('approved','paid')) then
    if new.approval_id is null or not exists (
      select 1 from approvals a where a.id = new.approval_id and a.status = 'approved' and a.action_type = 'initiate_payment') then
      raise exception 'Vendor payment requires an approved initiate_payment approval';
    end if;
  end if;
  return new;
end $$;
create trigger vendor_payments_guard before insert or update on vendor_payments for each row execute function guard_vendor_payment();

-- ---------------------------------------------------------------------------
-- AI workforce activity
-- ---------------------------------------------------------------------------
create table agent_runs (
  id uuid primary key default gen_random_uuid(),
  agent text not null,
  action text not null,
  status text not null check (status in ('queued','running','succeeded','failed','blocked','escalated')),
  attempt int not null default 1,
  cost_cents int not null default 0 check (cost_cents >= 0),
  subject_type text,
  subject_id uuid,
  blocked_reason text,
  error text,
  injection_flags text[] not null default '{}',
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index on agent_runs(started_at desc);

-- ---------------------------------------------------------------------------
-- Production views (demo data excluded)
-- ---------------------------------------------------------------------------
create view v_dashboard_counts with (security_invoker = true) as
select
  (select count(*) from opportunities where not is_demo and discovered_at > now() - interval '7 days') as new_opportunities_7d,
  (select count(*) from opportunities where not is_demo and status = 'qualified') as qualified_opportunities,
  (select count(*) from opportunities where not is_demo and status in ('new','under_review')) as opportunities_needing_review,
  (select count(*) from opportunities where not is_demo and status = 'submitted') as proposals_submitted,
  (select count(*) from opportunities where not is_demo and status in ('awarded','contracted')) as contracts_awarded,
  (select coalesce(sum(monthly_customer_value_cents),0) from contracts where not is_demo and status = 'active') as active_monthly_contract_revenue_cents,
  (select coalesce(sum(monthly_customer_value_cents - monthly_vendor_cost_cents),0) from contracts where not is_demo and status = 'active') as active_monthly_gross_profit_cents,
  (select coalesce(sum(i.amount_cents),0) from invoices i where not i.is_demo and i.status not in ('draft','void')) as invoiced_cents,
  (select coalesce(sum(p.amount_cents),0) from payments_received p where not p.is_demo) as collected_cents,
  (select coalesce(sum(amount_cents),0) from vendor_payments where not is_demo and status in ('scheduled','approved') and due_on <= current_date + 14) as vendor_payments_due_14d_cents,
  (select count(*) from contracts where not is_demo and status = 'active' and ends_on is not null and ends_on <= current_date + 60) as contracts_near_renewal,
  (select count(*) from vendors where not is_demo and status = 'active' and (general_liability_expires_on is null or general_liability_expires_on <= current_date + 30)) as vendor_compliance_issues,
  (select count(*) from approvals where status = 'pending') as pending_approvals,
  (select count(*) from proposal_requests where not is_demo and status = 'new') as new_proposal_requests,
  (select count(*) from vendor_applications where not is_demo and vendor_id is null) as unreviewed_partner_applications;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table organizations enable row level security;
alter table profiles enable row level security;
alter table audit_log enable row level security;
alter table automation_settings enable row level security;
alter table approvals enable row level security;
alter table proposal_requests enable row level security;
alter table vendor_applications enable row level security;
alter table vendors enable row level security;
alter table vendor_verifications enable row level security;
alter table prospects enable row level security;
alter table contacts enable row level security;
alter table suppression_list enable row level security;
alter table communications enable row level security;
alter table opportunities enable row level security;
alter table opportunity_documents enable row level security;
alter table opportunity_requirements enable row level security;
alter table opportunity_scores enable row level security;
alter table opportunity_status_history enable row level security;
alter table contracts enable row level security;
alter table invoices enable row level security;
alter table payments_received enable row level security;
alter table vendor_payments enable row level security;
alter table agent_runs enable row level security;

-- Internal staff: full CRUD on internal operating tables.
do $$
declare t text;
begin
  foreach t in array array['organizations','proposal_requests','vendor_applications','vendors','vendor_verifications',
    'prospects','contacts','suppression_list','communications','opportunities','opportunity_documents',
    'opportunity_requirements','opportunity_scores','contracts','invoices','payments_received','vendor_payments','agent_runs']
  loop
    execute format('create policy staff_all on %I for all to authenticated using (public.is_staff()) with check (public.is_staff())', t);
  end loop;
end $$;

create policy staff_read_history on opportunity_status_history for select to authenticated using (public.is_staff());

-- Profiles: read own; founders/admins manage all.
create policy own_profile on profiles for select to authenticated using (id = auth.uid() or public.is_staff());
create policy admin_manage_profiles on profiles for all to authenticated using (public.is_founder_or_admin()) with check (public.is_founder_or_admin());

-- Customers/vendors may read their own organization record.
create policy own_org on organizations for select to authenticated using (id = public.my_org());

-- Vendors see only their own vendor record (portal, Phase 5).
create policy vendor_self on vendors for select to authenticated using (organization_id = public.my_org() and public.my_role() = 'vendor');

-- Customers see only contracts for their organization.
create policy customer_contracts on contracts for select to authenticated using (customer_org_id = public.my_org() and public.my_role() = 'customer');

-- Approvals: staff can read/create; only founder decides (trigger enforces).
create policy approvals_read on approvals for select to authenticated using (public.is_staff());
create policy approvals_create on approvals for insert to authenticated with check (public.is_staff() and status = 'pending');
create policy approvals_decide on approvals for update to authenticated using (public.is_founder_or_admin()) with check (public.is_founder_or_admin());

-- Automation settings: staff read, founder/admin update.
create policy automation_read on automation_settings for select to authenticated using (public.is_staff());
create policy automation_update on automation_settings for update to authenticated using (public.is_founder_or_admin()) with check (public.is_founder_or_admin());

-- Audit: founder/admin read; inserts only via write_audit() (security definer).
create policy audit_read on audit_log for select to authenticated using (public.is_founder_or_admin());

revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke insert, update, delete on audit_log from authenticated;
grant select on v_dashboard_counts to authenticated;
revoke execute on function public.expire_overdue_opportunities() from public, anon, authenticated;

-- App entry point for status changes: passes the approval id to the guard trigger (transaction-local).
create or replace function public.transition_opportunity(p_id uuid, p_to opportunity_status, p_approval_id uuid default null, p_note text default null)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Only staff can change opportunity status'; end if;
  perform set_config('vita.approval_id', coalesce(p_approval_id::text, ''), true);
  perform set_config('vita.status_note', coalesce(left(p_note, 1000), ''), true);
  update opportunities set status = p_to where id = p_id;
  if not found then raise exception 'Opportunity not found'; end if;
  perform set_config('vita.approval_id', '', true);
  perform set_config('vita.status_note', '', true);
end $$;
revoke execute on function public.transition_opportunity(uuid, opportunity_status, uuid, text) from anon;
