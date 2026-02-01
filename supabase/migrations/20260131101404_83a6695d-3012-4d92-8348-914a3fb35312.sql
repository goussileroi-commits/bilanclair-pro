-- Drop existing insecure policies on product-images bucket
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update their product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view product images" ON storage.objects;

-- Create secure organization-scoped policies

-- SELECT: Public bucket, anyone can view product images
CREATE POLICY "Anyone can view product images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- INSERT: Users can only upload to their organization's folder
CREATE POLICY "Users can upload to their organization folder"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'product-images' 
  AND auth.role() = 'authenticated'
  AND (
    -- User is admin of the organization in the folder path
    (storage.foldername(name))[1]::uuid IN (
      SELECT o.id FROM public.organizations o WHERE o.admin_user_id = auth.uid()
    )
    OR
    -- User is a member of the organization in the folder path
    (storage.foldername(name))[1]::uuid IN (
      SELECT ur.organization_id FROM public.user_roles ur WHERE ur.user_id = auth.uid()
    )
  )
);

-- UPDATE: Users can only update images in their organization's folder
CREATE POLICY "Users can update their organization images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'product-images'
  AND (
    (storage.foldername(name))[1]::uuid IN (
      SELECT o.id FROM public.organizations o WHERE o.admin_user_id = auth.uid()
    )
    OR
    (storage.foldername(name))[1]::uuid IN (
      SELECT ur.organization_id FROM public.user_roles ur WHERE ur.user_id = auth.uid()
    )
  )
);

-- DELETE: Users can only delete images in their organization's folder
CREATE POLICY "Users can delete their organization images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'product-images'
  AND (
    (storage.foldername(name))[1]::uuid IN (
      SELECT o.id FROM public.organizations o WHERE o.admin_user_id = auth.uid()
    )
    OR
    (storage.foldername(name))[1]::uuid IN (
      SELECT ur.organization_id FROM public.user_roles ur WHERE ur.user_id = auth.uid()
    )
  )
);