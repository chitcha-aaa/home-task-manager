-- Create trigger function to clone and reschedule recurring tasks when marked done
CREATE OR REPLACE FUNCTION public.handle_recurring_task()
RETURNS TRIGGER AS $$
DECLARE
  next_due_date DATE;
BEGIN
  -- Check if status is transitioning to 'done' and task is recurring
  IF NEW.status = 'done' AND OLD.status <> 'done' AND NEW.is_recurring = TRUE AND NEW.recurrence_rule IS NOT NULL THEN
    
    -- Calculate next due date
    IF NEW.recurrence_rule = 'daily' THEN
      next_due_date := (COALESCE(NEW.due_date, CURRENT_DATE) + INTERVAL '1 day')::DATE;
    ELSIF NEW.recurrence_rule = 'weekly' THEN
      next_due_date := (COALESCE(NEW.due_date, CURRENT_DATE) + INTERVAL '1 week')::DATE;
    ELSIF NEW.recurrence_rule = 'monthly' THEN
      next_due_date := (COALESCE(NEW.due_date, CURRENT_DATE) + INTERVAL '1 month')::DATE;
    ELSE
      next_due_date := (COALESCE(NEW.due_date, CURRENT_DATE) + INTERVAL '1 day')::DATE; -- fallback
    END IF;

    -- Insert new task as todo
    INSERT INTO public.tasks (
      household_id,
      title,
      description,
      category,
      priority,
      status,
      due_date,
      is_recurring,
      recurrence_rule,
      created_by
    ) VALUES (
      NEW.household_id,
      NEW.title,
      NEW.description,
      NEW.category,
      NEW.priority,
      'todo',
      next_due_date,
      TRUE,
      NEW.recurrence_rule,
      NEW.created_by
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS on_task_completed_recurring ON public.tasks;

-- Create trigger
CREATE TRIGGER on_task_completed_recurring
  AFTER UPDATE OF status ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_recurring_task();
