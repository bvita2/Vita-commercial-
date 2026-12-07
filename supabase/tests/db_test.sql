-- Database integration tests: RLS, approval gates, state machines, idempotency.
-- Run with scripts/test-db.sh. Any failed assertion aborts with a non-zero exit.
\set ON_ERROR_STOP on
\set QUIET on
\o /dev/null

create or replace function pg_temp.expect_error(stmt text, pattern text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlerrm !~* pattern then
      raise exception 'Expected error matching "%" but got: %', pattern, sqlerrm;
    end if;
    return;
  end;
  raise exception 'Expected error matching "%" but statement succeeded: %', pattern, stmt;
end $$;

create or replace function pg_temp.assert(cond boolean, msg text) returns void language plpgsql as $$
begin if not coalesce(cond,false) then raise exception 'ASSERTION FAILED: %', msg; end if; end $$;

-- ---------- fixtures (as superuser) ----------
insert into organizations(id, name, kind) values
 ('00000000-0000-0000-0000-0000000000a1','Vita Commercial','internal'),
 ('00000000-0000-0000-0000-0000000000a2','Customer Co','customer'),
 ('00000000-0000-0000-0000-0000000000a3','Partner Co','vendor');
insert into auth.users(id,email) values
 ('00000000-0000-0000-0000-000000000001','founder@vita.test'),
 ('00000000-0000-0000-0000-000000000002','staff@vita.test'),
 ('00000000-0000-0000-0000-000000000003','customer@cust.test'),
 ('00000000-0000-0000-0000-000000000004','vendor@partner.test');
insert into profiles(id, organization_id, role) values
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-0000000000a1','founder'),
 ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-0000000000a1','staff'),
 ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-0000000000a2','customer'),
 ('00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-0000000000a3','vendor');
insert into opportunities(id, title, source, source_url, dedupe_key, issuing_organization, submission_deadline)
values ('00000000-0000-0000-0000-00000000b001','Janitorial Services','lake_county','https://example.gov/26-1','sol:lake:261','Lake County BCC', now() + interval '20 days');
insert into proposal_requests(contact_name, company_name, email, property_type, service_area, services, frequency, consent_to_contact)
values ('A','B','a@b.co','office','clermont','{commercial_cleaning}','weekly',true);

\echo '1. Anonymous users cannot read or write business tables'
set role anon;
select pg_temp.expect_error('select * from proposal_requests', 'permission denied');
select pg_temp.expect_error($$insert into opportunities(title,source,source_url,dedupe_key,issuing_organization) values ('x','x','x','x','x')$$, 'permission denied');
reset role;

\echo '2. Customers and vendors cannot see internal opportunities, leads or approvals'
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003"}';
select pg_temp.assert((select count(*) from opportunities) = 0, 'customer sees no opportunities');
select pg_temp.assert((select count(*) from proposal_requests) = 0, 'customer sees no leads');
select pg_temp.assert((select count(*) from organizations) = 1, 'customer sees only own org');
select pg_temp.expect_error($$insert into opportunities(title,source,source_url,dedupe_key,issuing_organization) values ('x','x','x','k2','x')$$, 'row-level security');
update profiles set role = 'founder' where id = auth.uid(); -- RLS filters this to 0 rows (verified below)
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000004"}';
select pg_temp.assert((select count(*) from opportunities) = 0, 'vendor sees no opportunities');
select pg_temp.assert((select count(*) from approvals) = 0, 'vendor sees no approvals');
reset role;
select pg_temp.assert((select role from profiles where id = '00000000-0000-0000-0000-000000000003') = 'customer', 'customer role unchanged');

\echo '3. Opportunity state machine and duplicate prevention'
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
select pg_temp.assert((select count(*) from opportunities) = 1, 'staff sees opportunities');
select pg_temp.expect_error($$insert into opportunities(title,source,source_url,dedupe_key,issuing_organization) values ('dup','demandstar','https://x','sol:lake:261','Lake County BCC')$$, 'duplicate key');
select pg_temp.expect_error($$update opportunities set status='submitted' where id='00000000-0000-0000-0000-00000000b001'$$, 'Invalid opportunity status');
update opportunities set status='under_review' where id='00000000-0000-0000-0000-00000000b001';
update opportunities set status='qualified' where id='00000000-0000-0000-0000-00000000b001';
update opportunities set status='rfq_out' where id='00000000-0000-0000-0000-00000000b001';
update opportunities set status='pricing' where id='00000000-0000-0000-0000-00000000b001';
update opportunities set status='proposal_draft' where id='00000000-0000-0000-0000-00000000b001';
update opportunities set status='awaiting_approval' where id='00000000-0000-0000-0000-00000000b001';

\echo '4. Binding bid requires founder approval (staff cannot approve)'
select pg_temp.expect_error($$update opportunities set status='submitted' where id='00000000-0000-0000-0000-00000000b001'$$, 'requires an approved submit_binding_bid');
insert into approvals(id, action_type, subject_type, subject_id, summary, requested_by)
values ('00000000-0000-0000-0000-00000000c001','submit_binding_bid','opportunity','00000000-0000-0000-0000-00000000b001','Submit bid for janitorial services', auth.uid());
update approvals set status='approved' where id='00000000-0000-0000-0000-00000000c001'; -- staff: RLS filters to 0 rows
select pg_temp.assert((select status from approvals where id='00000000-0000-0000-0000-00000000c001') = 'pending', 'staff could not approve');
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000001"}';
update approvals set status='approved' where id='00000000-0000-0000-0000-00000000c001';
select pg_temp.expect_error($$update approvals set status='rejected' where id='00000000-0000-0000-0000-00000000c001'$$, 'already decided');
-- wrong approval type cannot be reused
insert into approvals(id, action_type, subject_type, subject_id, summary) values ('00000000-0000-0000-0000-00000000c002','commit_funds','opportunity','00000000-0000-0000-0000-00000000b001','Funds');
update approvals set status='approved' where id='00000000-0000-0000-0000-00000000c002';
set vita.approval_id = '00000000-0000-0000-0000-00000000c002';
select pg_temp.expect_error($$update opportunities set status='submitted' where id='00000000-0000-0000-0000-00000000b001'$$, 'requires an approved');
set vita.approval_id = '00000000-0000-0000-0000-00000000c001';
update opportunities set status='submitted' where id='00000000-0000-0000-0000-00000000b001';
reset vita.approval_id;
select pg_temp.assert((select count(*) from opportunity_status_history where opportunity_id='00000000-0000-0000-0000-00000000b001') = 7, 'status history recorded');
select pg_temp.assert((select count(*) from audit_log where entity='opportunities') = 7, 'audit recorded');

\echo '5. Audit log is append-only'
select pg_temp.expect_error($$update audit_log set action='x'$$, 'permission denied|append-only');
reset role;
select pg_temp.expect_error($$delete from audit_log$$, 'append-only');

\echo '6. Vendors cannot be qualified without real verification; expired insurance blocks'
insert into vendors(id, legal_name, status, general_liability_expires_on) values ('00000000-0000-0000-0000-00000000d001','Sparkle LLC','under_review', current_date + 200);
select pg_temp.expect_error($$update vendors set status='qualified' where id='00000000-0000-0000-0000-00000000d001'$$, 'missing passed verifications');
insert into vendor_verifications(vendor_id, kind, result, verified_by, verified_at)
select '00000000-0000-0000-0000-00000000d001', k, 'pass', '00000000-0000-0000-0000-000000000001', now()
from unnest(array['business_registration','insurance','classification_review']::verification_kind[]) k;
select pg_temp.expect_error($$update vendors set status='qualified' where id='00000000-0000-0000-0000-00000000d001'$$, 'references');
insert into vendor_verifications(vendor_id, kind, result) values ('00000000-0000-0000-0000-00000000d001','references','pass'); -- no verifier
select pg_temp.expect_error($$update vendors set status='qualified' where id='00000000-0000-0000-0000-00000000d001'$$, 'references');
update vendor_verifications set verified_by='00000000-0000-0000-0000-000000000001' where kind='references';
update vendors set general_liability_expires_on = current_date - 1 where id='00000000-0000-0000-0000-00000000d001';
select pg_temp.expect_error($$update vendors set status='qualified' where id='00000000-0000-0000-0000-00000000d001'$$, 'general liability expired');
update vendors set general_liability_expires_on = current_date + 200 where id='00000000-0000-0000-0000-00000000d001';
update vendors set status='qualified' where id='00000000-0000-0000-0000-00000000d001';

\echo '7. Outreach cannot be sent without approval or to suppressed recipients'
insert into prospects(id, company_name, segment, source) values ('00000000-0000-0000-0000-00000000e001','Plaza Mgmt','property_manager','manual');
insert into contacts(prospect_id, email) values ('00000000-0000-0000-0000-00000000e001','pm@plaza.test');
select pg_temp.expect_error($$insert into communications(prospect_id, channel, direction, status) values ('00000000-0000-0000-0000-00000000e001','email','outbound','sent')$$, 'requires an approved');
insert into approvals(id, action_type, subject_type, summary, status) values ('00000000-0000-0000-0000-00000000c003','send_initial_outreach','prospect','Intro email','approved');
insert into suppression_list(value, reason) values ('@plaza.test','opted out');
select pg_temp.expect_error($$insert into communications(prospect_id, channel, direction, status, approval_id) values ('00000000-0000-0000-0000-00000000e001','email','outbound','sent','00000000-0000-0000-0000-00000000c003')$$, 'suppression');
delete from suppression_list;
insert into communications(prospect_id, channel, direction, status, approval_id) values ('00000000-0000-0000-0000-00000000e001','email','outbound','sent','00000000-0000-0000-0000-00000000c003');

\echo '8. Money: contracts, payments, duplicate transactions'
select pg_temp.expect_error($$insert into contracts(title, status) values ('X','active')$$, 'sign_agreement');
insert into contracts(id, title, status, monthly_customer_value_cents, monthly_vendor_cost_cents) values ('00000000-0000-0000-0000-00000000f001','Plaza nightly cleaning','draft',500000,350000);
insert into invoices(id, contract_id, invoice_number, amount_cents, issued_on, due_on, status) values ('00000000-0000-0000-0000-00000000f101','00000000-0000-0000-0000-00000000f001','INV-0001',500000,current_date,current_date+30,'sent');
insert into payments_received(invoice_id, amount_cents, received_on, external_ref) values ('00000000-0000-0000-0000-00000000f101',500000,current_date,'ACH-123');
select pg_temp.expect_error($$insert into payments_received(invoice_id, amount_cents, received_on, external_ref) values ('00000000-0000-0000-0000-00000000f101',500000,current_date,'ACH-123')$$, 'duplicate key');
select pg_temp.expect_error($$insert into vendor_payments(contract_id, vendor_id, amount_cents, due_on, status, idempotency_key) values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-00000000d001',350000,current_date,'approved','vp-1')$$, 'initiate_payment');
insert into vendor_payments(contract_id, vendor_id, amount_cents, due_on, idempotency_key) values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-00000000d001',350000,current_date,'vp-1');
select pg_temp.expect_error($$insert into vendor_payments(contract_id, vendor_id, amount_cents, due_on, idempotency_key) values ('00000000-0000-0000-0000-00000000f001','00000000-0000-0000-0000-00000000d001',350000,current_date,'vp-1')$$, 'duplicate key');
select pg_temp.expect_error($$insert into invoices(contract_id, invoice_number, amount_cents, issued_on, due_on) values ('00000000-0000-0000-0000-00000000f001','INV-X',-5,current_date,current_date)$$, 'check constraint');

\echo '9. Expiration detection'
insert into opportunities(id, title, source, source_url, dedupe_key, issuing_organization, submission_deadline)
values ('00000000-0000-0000-0000-00000000b002','Old bid','other','https://x','k-old','City X', now() - interval '1 day');
select pg_temp.assert(expire_overdue_opportunities() = 1, 'one opportunity expired');
select pg_temp.assert((select status from opportunities where id='00000000-0000-0000-0000-00000000b002') = 'expired', 'expired status set');
select pg_temp.assert((select status from opportunities where id='00000000-0000-0000-0000-00000000b001') = 'submitted', 'submitted bids are not expired');

\echo '10. Dashboard counts exclude demo data'
insert into opportunities(title, source, source_url, dedupe_key, issuing_organization, status, is_demo) values ('DEMO','other','https://x','k-demo','Demo Org','qualified', true);
select pg_temp.assert((select qualified_opportunities from v_dashboard_counts) = 0, 'demo excluded from dashboard');
select pg_temp.assert((select collected_cents from v_dashboard_counts) = 500000, 'collected reported separately');
select pg_temp.assert((select invoiced_cents from v_dashboard_counts) = 500000, 'invoiced reported separately');

\echo '11. transition_opportunity() RPC enforces gates and blocks non-staff'
insert into opportunities(id, title, source, source_url, dedupe_key, issuing_organization, status, submission_deadline)
values ('00000000-0000-0000-0000-00000000b003','RPC bid','other','https://x','k-rpc','City Y','awaiting_approval', now() + interval '9 days');
set role authenticated;
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
select pg_temp.expect_error($$select transition_opportunity('00000000-0000-0000-0000-00000000b003','submitted')$$, 'requires an approved');
-- approval for a DIFFERENT opportunity cannot be reused
select pg_temp.expect_error($$select transition_opportunity('00000000-0000-0000-0000-00000000b003','submitted','00000000-0000-0000-0000-00000000c001')$$, 'requires an approved');
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000003"}';
select pg_temp.expect_error($$select transition_opportunity('00000000-0000-0000-0000-00000000b003','no_bid')$$, 'Only staff');
set request.jwt.claims = '{"sub":"00000000-0000-0000-0000-000000000002"}';
select transition_opportunity('00000000-0000-0000-0000-00000000b003','no_bid', null, 'Subcontracting prohibited');
select pg_temp.assert((select note from opportunity_status_history where opportunity_id='00000000-0000-0000-0000-00000000b003' order by id desc limit 1) = 'Subcontracting prohibited', 'note saved');
reset role;

\echo '12. Automation defaults to stopped'
select pg_temp.assert((select kill_switch_engaged from automation_settings) = true, 'kill switch on by default');
select pg_temp.assert((select integrations_mode from automation_settings) = 'read_only', 'read-only integrations by default');

\echo 'ALL DATABASE TESTS PASSED'
