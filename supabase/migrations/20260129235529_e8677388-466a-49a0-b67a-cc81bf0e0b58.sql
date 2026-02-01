-- Allow super admin to view all payment receipts
CREATE POLICY "Super admin can view all payment receipts"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'payment-receipts' 
  AND public.is_super_admin(auth.uid())
);

-- Also keep the existing policy for users to view their own receipts
CREATE POLICY "Users can view their own payment receipts"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'payment-receipts' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);