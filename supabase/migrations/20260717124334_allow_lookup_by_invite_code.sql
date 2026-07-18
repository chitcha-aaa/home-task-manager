DROP POLICY IF EXISTS "Users can view households they are members of" ON public.households;

CREATE POLICY "Users can view households they are members of" ON public.households
FOR SELECT USING (
  owner_id = auth.uid() 
  OR public.is_member_of(id, auth.uid())
  OR (invite_code IS NOT NULL)
);
