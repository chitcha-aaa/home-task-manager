-- 1. Alter tasks table to support evidence images
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS evidence_image_url text;

-- 2. Create task_attachments storage bucket in Supabase if not exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('task_attachments', 'task_attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing storage policies if they exist
DROP POLICY IF EXISTS "Allow public read access to task_attachments" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated upload to task_attachments" ON storage.objects;
DROP POLICY IF EXISTS "Allow users to delete own task_attachments" ON storage.objects;

-- Storage object policies for task_attachments bucket
CREATE POLICY "Allow public read access to task_attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'task_attachments');

CREATE POLICY "Allow authenticated upload to task_attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'task_attachments');

CREATE POLICY "Allow users to delete own task_attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'task_attachments');

-- 3. PostgreSQL trigger on task_assignees to insert notification on task assignment
CREATE OR REPLACE FUNCTION public.handle_task_assigned_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert notification when a user is assigned to a task
  INSERT INTO public.notifications (user_id, task_id, type)
  VALUES (NEW.user_id, NEW.task_id, 'assigned')
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_task_assigned ON public.task_assignees;
CREATE TRIGGER on_task_assigned
  AFTER INSERT ON public.task_assignees
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_task_assigned_notification();

-- 4. PostgreSQL trigger on comments to insert notification on new comment
CREATE OR REPLACE FUNCTION public.handle_comment_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert notifications for all other task assignees (excluding commenter)
  INSERT INTO public.notifications (user_id, task_id, type)
  SELECT ta.user_id, NEW.task_id, 'comment'
  FROM public.task_assignees ta
  WHERE ta.task_id = NEW.task_id AND ta.user_id <> NEW.user_id;

  -- Also insert notification for the task creator if they are not the commenter and not already notified
  INSERT INTO public.notifications (user_id, task_id, type)
  SELECT t.created_by, NEW.task_id, 'comment'
  FROM public.tasks t
  WHERE t.id = NEW.task_id 
    AND t.created_by IS NOT NULL 
    AND t.created_by <> NEW.user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.task_assignees ta WHERE ta.task_id = NEW.task_id AND ta.user_id = t.created_by
    );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_comment_added ON public.comments;
CREATE TRIGGER on_comment_added
  AFTER INSERT ON public.comments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_comment_notification();

-- 5. PostgreSQL function public.check_and_generate_due_notifications to generate due_soon or overdue notifications
CREATE OR REPLACE FUNCTION public.check_and_generate_due_notifications(user_uuid uuid)
RETURNS void AS $$
DECLARE
  r RECORD;
BEGIN
  -- Check tasks assigned to the user that are NOT done
  FOR r IN 
    SELECT t.id, t.due_date 
    FROM public.tasks t
    JOIN public.task_assignees ta ON t.id = ta.task_id
    WHERE ta.user_id = user_uuid AND t.status <> 'done' AND t.due_date IS NOT NULL
  LOOP
    -- 1. Overdue Check: due_date < NOW()
    IF r.due_date < NOW() THEN
      -- Insert overdue notification if it doesn't already exist for this user & task
      IF NOT EXISTS (
        SELECT 1 FROM public.notifications 
        WHERE user_id = user_uuid AND task_id = r.id AND type = 'overdue'
      ) THEN
        INSERT INTO public.notifications (user_id, task_id, type)
        VALUES (user_uuid, r.id, 'overdue');
      END IF;
    
    -- 2. Due Soon Check: due_date is in next 24 hours
    ELSIF r.due_date >= NOW() AND r.due_date <= (NOW() + INTERVAL '24 hours') THEN
      -- Insert due_soon notification if it doesn't already exist for this user & task
      IF NOT EXISTS (
        SELECT 1 FROM public.notifications 
        WHERE user_id = user_uuid AND task_id = r.id AND type = 'due_soon'
      ) THEN
        INSERT INTO public.notifications (user_id, task_id, type)
        VALUES (user_uuid, r.id, 'due_soon');
      END IF;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
