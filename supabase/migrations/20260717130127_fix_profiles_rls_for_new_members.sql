-- Fix profiles RLS policy for newly-joined members
-- Problem: The original policy directly JOINs household_members twice causing RLS recursion
-- when a new member joins — they cannot read profiles of other members, which makes 
-- the dashboard/task data appear empty.
-- Solution: Use SECURITY DEFINER is_member_of() helper for both policies to avoid recursion.

DROP POLICY IF EXISTS "Users can view profiles of household members" ON public.profiles;

-- Use is_member_of (SECURITY DEFINER) to safely check shared household membership
-- without triggering recursive RLS on household_members
CREATE POLICY "Users can view profiles of household members" ON public.profiles
FOR SELECT USING (
  -- User can see profiles of anyone who shares a household with them
  EXISTS (
    SELECT 1 FROM public.household_members hm
    WHERE hm.user_id = public.profiles.id
      AND public.is_member_of(hm.household_id, auth.uid())
  )
);
