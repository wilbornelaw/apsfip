-- Fix delete-request constraint to allow FK nulling after approval.
-- When approved delete requests remove the referenced work row, FK ON DELETE SET NULL
-- clears work_id. That should be valid for non-pending requests.

alter table public.work_change_requests
  drop constraint if exists work_change_requests_delete_requires_work_id;

alter table public.work_change_requests
  add constraint work_change_requests_delete_requires_work_id
  check (request_type <> 'delete' or status <> 'pending' or work_id is not null);

