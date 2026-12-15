-- Allow text-only community posts without an image
ALTER TABLE public.community_posts
  ALTER COLUMN image_url DROP NOT NULL;

-- Storage bucket for community post images (fallback when Cloudinary is not configured)
INSERT INTO storage.buckets (id, name, public)
VALUES ('community-posts', 'community-posts', true)
ON CONFLICT (id) DO NOTHING;

DO $$ BEGIN
  CREATE POLICY "Public Access Community Posts Storage"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'community-posts');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Authenticated Insert Community Posts Storage"
    ON storage.objects FOR INSERT
    WITH CHECK (
      bucket_id = 'community-posts'
      AND (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE POLICY "Authenticated Delete Community Posts Storage"
    ON storage.objects FOR DELETE
    USING (
      bucket_id = 'community-posts'
      AND (storage.foldername(name))[1] = (auth.jwt() ->> 'sub')
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
