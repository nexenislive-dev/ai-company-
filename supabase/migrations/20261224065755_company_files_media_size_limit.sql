-- Match the private artifact bucket to Supabase Free's 50 MB global upload ceiling.
-- The global project limit still governs; this per-bucket setting must not claim to exceed it.
update storage.buckets
set file_size_limit = 52428800
where id = 'company-files';
