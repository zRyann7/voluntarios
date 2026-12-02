CREATE TABLE public.coordinator_notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, enrollment_id uuid NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE, title text NOT NULL, message text NOT NULL, read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, UPDATE ON public.coordinator_notifications TO authenticated; GRANT ALL ON public.coordinator_notifications TO service_role;
ALTER TABLE public.coordinator_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notifications_read ON public.coordinator_notifications FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE POLICY notifications_mark ON public.coordinator_notifications FOR UPDATE TO authenticated USING(user_id=(select auth.uid())) WITH CHECK(user_id=(select auth.uid()));
CREATE INDEX notifications_owner_date ON public.coordinator_notifications(user_id,created_at DESC); CREATE INDEX notifications_enrollment ON public.coordinator_notifications(enrollment_id);
CREATE OR REPLACE FUNCTION public.record_enrollment_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_name text; a_name text;
BEGIN
 SELECT name INTO v_name FROM public.volunteers WHERE id=NEW.volunteer_id;
 SELECT name INTO a_name FROM public.activities WHERE id=NEW.activity_id;
 INSERT INTO public.integration_events(user_id,enrollment_id,payload) VALUES(NEW.user_id,NEW.id,jsonb_build_object('event','enrollment.created','enrollment_id',NEW.id,'volunteer_id',NEW.volunteer_id,'volunteer_name',v_name,'activity_id',NEW.activity_id,'activity_name',a_name,'status',NEW.status,'created_at',NEW.created_at));
 INSERT INTO public.coordinator_notifications(user_id,enrollment_id,title,message) VALUES(NEW.user_id,NEW.id,'Nova inscrição',coalesce(v_name,'Voluntário')||' se inscreveu em '||coalesce(a_name,'atividade')||' · '||NEW.status);
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.record_enrollment_event() FROM PUBLIC,anon,authenticated;