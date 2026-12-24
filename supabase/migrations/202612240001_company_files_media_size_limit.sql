-- Permit real generated MP4 and installable APK artifacts in the private company-files bucket.
-- Supabase's default per-object limit is too small for many native APK and video outputs.
update storage.buckets
set file_size_limit = 314572800
where id = 'company-files';
