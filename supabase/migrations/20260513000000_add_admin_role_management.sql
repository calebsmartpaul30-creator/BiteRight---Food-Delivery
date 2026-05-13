-- Add missing RLS policies for user_roles table to allow admins to manage roles
CREATE POLICY "Admins manage user roles"
ON public.user_roles FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
