-- 1. Add points column to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS points integer DEFAULT 0;

-- 2. Create trigger function to add/subtract points on task completion status transition
CREATE OR REPLACE FUNCTION public.handle_task_points()
RETURNS TRIGGER AS $$
DECLARE
  pts INTEGER;
  assignee RECORD;
BEGIN
  -- Determine points based on task priority
  IF NEW.priority = 'high' THEN
    pts := 50;
  ELSIF NEW.priority = 'medium' THEN
    pts := 20;
  ELSE
    pts := 10;
  END IF;

  -- Case A: Transition to DONE (Add points)
  IF NEW.status = 'done' AND OLD.status <> 'done' THEN
    FOR assignee IN SELECT user_id FROM public.task_assignees WHERE task_id = NEW.id LOOP
      UPDATE public.profiles
      SET points = COALESCE(points, 0) + pts
      WHERE id = assignee.user_id;
    END LOOP;

  -- Case B: Transition FROM DONE to something else (Deduct points)
  ELSIF NEW.status <> 'done' AND OLD.status = 'done' THEN
    FOR assignee IN SELECT user_id FROM public.task_assignees WHERE task_id = NEW.id LOOP
      UPDATE public.profiles
      SET points = GREATEST(0, COALESCE(points, 0) - pts)
      WHERE id = assignee.user_id;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Drop trigger if exists and create it
DROP TRIGGER IF EXISTS on_task_completed_points ON public.tasks;
CREATE TRIGGER on_task_completed_points
  AFTER UPDATE OF status ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_task_points();
