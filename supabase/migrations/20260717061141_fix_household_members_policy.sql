-- Create helper function to check membership without triggering RLS recursion
CREATE OR REPLACE FUNCTION public.is_member_of(h_id uuid, u_id uuid)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.household_members
    WHERE household_id = h_id AND user_id = u_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop old recursive policies on household_members
DROP POLICY IF EXISTS "Users can view members of their households" ON public.household_members;

-- Create new non-recursive SELECT policy for household_members
CREATE POLICY "Users can view members of their households" ON public.household_members
FOR SELECT USING (
  user_id = auth.uid() OR public.is_member_of(household_id, auth.uid())
);

-- Update household policy to use the helper to prevent any other recursive chains
DROP POLICY IF EXISTS "Users can view households they are members of" ON public.households;
CREATE POLICY "Users can view households they are members of" ON public.households
FOR SELECT USING (
  owner_id = auth.uid() OR public.is_member_of(id, auth.uid())
);

-- Also update tasks policies for consistency and safety
DROP POLICY IF EXISTS "Users can view tasks in their households" ON public.tasks;
DROP POLICY IF EXISTS "Users can insert tasks in their households" ON public.tasks;
DROP POLICY IF EXISTS "Users can update tasks in their households" ON public.tasks;
DROP POLICY IF EXISTS "Users can delete tasks in their households" ON public.tasks;

CREATE POLICY "Users can view tasks in their households" ON public.tasks FOR SELECT USING (public.is_member_of(household_id, auth.uid()));
CREATE POLICY "Users can insert tasks in their households" ON public.tasks FOR INSERT WITH CHECK (public.is_member_of(household_id, auth.uid()));
CREATE POLICY "Users can update tasks in their households" ON public.tasks FOR UPDATE USING (public.is_member_of(household_id, auth.uid()));
CREATE POLICY "Users can delete tasks in their households" ON public.tasks FOR DELETE USING (public.is_member_of(household_id, auth.uid()));
