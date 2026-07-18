-- Create profiles table
CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  full_name text,
  avatar_url text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create households table
CREATE TABLE public.households (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  invite_code text UNIQUE,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create household_members table
CREATE TABLE public.household_members (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  household_id uuid REFERENCES public.households(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  role text CHECK (role IN ('owner', 'member')) DEFAULT 'member' NOT NULL,
  joined_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(household_id, user_id)
);

-- Create tasks table
CREATE TABLE public.tasks (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  household_id uuid REFERENCES public.households(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  category text,
  priority text CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
  status text CHECK (status IN ('todo', 'in_progress', 'done')) DEFAULT 'todo',
  due_date timestamp with time zone,
  is_recurring boolean DEFAULT false,
  recurrence_rule text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create task_assignees table
CREATE TABLE public.task_assignees (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  UNIQUE(task_id, user_id)
);

-- Create subtasks table
CREATE TABLE public.subtasks (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  is_done boolean DEFAULT false
);

-- Create comments table
CREATE TABLE public.comments (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create notifications table
CREATE TABLE public.notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE,
  type text CHECK (type IN ('assigned', 'due_soon', 'overdue', 'comment')) NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Setup Row Level Security (RLS)

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles: Users can read and update their own profile. Others can read profiles if they share a household.
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can view profiles of household members" ON public.profiles FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.household_members hm1
    JOIN public.household_members hm2 ON hm1.household_id = hm2.household_id
    WHERE hm1.user_id = auth.uid() AND hm2.user_id = public.profiles.id
  )
);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Households: Users can view households they are members of.
CREATE POLICY "Users can view households they are members of" ON public.households FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.household_members WHERE household_id = public.households.id AND user_id = auth.uid())
);
CREATE POLICY "Users can create households" ON public.households FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update their households" ON public.households FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owners can delete their households" ON public.households FOR DELETE USING (auth.uid() = owner_id);

-- Household Members: Users can view members of their households.
CREATE POLICY "Users can view members of their households" ON public.household_members FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.household_members hm WHERE hm.household_id = public.household_members.household_id AND hm.user_id = auth.uid())
);
CREATE POLICY "Owners can manage members" ON public.household_members FOR ALL USING (
  EXISTS (SELECT 1 FROM public.households h WHERE h.id = public.household_members.household_id AND h.owner_id = auth.uid())
);
CREATE POLICY "Users can insert themselves" ON public.household_members FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can leave household" ON public.household_members FOR DELETE USING (user_id = auth.uid());

-- Tasks: Users can CRUD tasks in their households
CREATE POLICY "Users can view tasks in their households" ON public.tasks FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.household_members WHERE household_id = public.tasks.household_id AND user_id = auth.uid())
);
CREATE POLICY "Users can insert tasks in their households" ON public.tasks FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.household_members WHERE household_id = public.tasks.household_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update tasks in their households" ON public.tasks FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.household_members WHERE household_id = public.tasks.household_id AND user_id = auth.uid())
);
CREATE POLICY "Users can delete tasks in their households" ON public.tasks FOR DELETE USING (
  EXISTS (SELECT 1 FROM public.household_members WHERE household_id = public.tasks.household_id AND user_id = auth.uid())
);

-- Task Assignees
CREATE POLICY "Users can access assignees of tasks in their household" ON public.task_assignees FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    JOIN public.household_members hm ON t.household_id = hm.household_id
    WHERE t.id = public.task_assignees.task_id AND hm.user_id = auth.uid()
  )
);

-- Subtasks
CREATE POLICY "Users can access subtasks of tasks in their household" ON public.subtasks FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    JOIN public.household_members hm ON t.household_id = hm.household_id
    WHERE t.id = public.subtasks.task_id AND hm.user_id = auth.uid()
  )
);

-- Comments
CREATE POLICY "Users can view comments of tasks in their household" ON public.comments FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.tasks t
    JOIN public.household_members hm ON t.household_id = hm.household_id
    WHERE t.id = public.comments.task_id AND hm.user_id = auth.uid()
  )
);
CREATE POLICY "Users can insert comments on tasks in their household" ON public.comments FOR INSERT WITH CHECK (
  auth.uid() = user_id AND
  EXISTS (
    SELECT 1 FROM public.tasks t
    JOIN public.household_members hm ON t.household_id = hm.household_id
    WHERE t.id = public.comments.task_id AND hm.user_id = auth.uid()
  )
);
CREATE POLICY "Users can update own comments" ON public.comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON public.comments FOR DELETE USING (auth.uid() = user_id);

-- Notifications
CREATE POLICY "Users can access own notifications" ON public.notifications FOR ALL USING (auth.uid() = user_id);

-- Triggers for Auth
-- Create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
