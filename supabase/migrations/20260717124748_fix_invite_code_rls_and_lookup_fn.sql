-- Step 1: Revert the overly permissive RLS policy that exposed all households to all users
DROP POLICY IF EXISTS "Users can view households they are members of" ON public.households;

CREATE POLICY "Users can view households they are members of" ON public.households
FOR SELECT USING (
  owner_id = auth.uid() 
  OR public.is_member_of(id, auth.uid())
);

-- Step 2: Create a SECURITY DEFINER function to safely look up a household by invite code
-- This bypasses RLS only for this specific lookup, without exposing any sensitive data
CREATE OR REPLACE FUNCTION public.get_household_by_invite_code(p_invite_code text)
RETURNS TABLE(id uuid, name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
    SELECT h.id, h.name
    FROM households h
    WHERE h.invite_code = upper(trim(p_invite_code))
    LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_household_by_invite_code(text) TO authenticated;
