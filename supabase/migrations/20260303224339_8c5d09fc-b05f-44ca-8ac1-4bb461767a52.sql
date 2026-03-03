
-- Create role_permissions table for granular CRUD permissions per role per section
CREATE TABLE public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.app_role NOT NULL,
  section text NOT NULL,
  can_read boolean NOT NULL DEFAULT false,
  can_create boolean NOT NULL DEFAULT false,
  can_edit boolean NOT NULL DEFAULT false,
  can_delete boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(role, section)
);

-- Enable RLS
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

-- RLS policies: admins manage, staff can read
CREATE POLICY "Admin can manage role_permissions"
  ON public.role_permissions FOR ALL
  USING (is_admin(auth.uid()))
  WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Staff can view role_permissions"
  ON public.role_permissions FOR SELECT
  USING (is_staff(auth.uid()));

CREATE POLICY "Users can view their own role permissions"
  ON public.role_permissions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = role_permissions.role AND is_active = true
    )
  );

-- Trigger for updated_at
CREATE TRIGGER update_role_permissions_updated_at
  BEFORE UPDATE ON public.role_permissions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Security definer function to check permissions
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _section text, _action text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.role_permissions rp ON ur.role = rp.role
    WHERE ur.user_id = _user_id
      AND ur.is_active = true
      AND rp.section = _section
      AND CASE _action
        WHEN 'read' THEN rp.can_read
        WHEN 'create' THEN rp.can_create
        WHEN 'edit' THEN rp.can_edit
        WHEN 'delete' THEN rp.can_delete
        ELSE false
      END
  )
$$;

-- Insert default permissions for admin (full access to everything)
INSERT INTO public.role_permissions (role, section, can_read, can_create, can_edit, can_delete) VALUES
  ('admin', 'dashboard', true, true, true, true),
  ('admin', 'orders', true, true, true, true),
  ('admin', 'products', true, true, true, true),
  ('admin', 'categories', true, true, true, true),
  ('admin', 'users', true, true, true, true),
  ('admin', 'settings', true, true, true, true),
  ('admin', 'activity_logs', true, true, true, true);

-- Default permissions for sales_manager
INSERT INTO public.role_permissions (role, section, can_read, can_create, can_edit, can_delete) VALUES
  ('sales_manager', 'dashboard', true, false, false, false),
  ('sales_manager', 'orders', true, true, false, false),
  ('sales_manager', 'products', true, true, true, false),
  ('sales_manager', 'categories', true, false, false, false),
  ('sales_manager', 'users', false, false, false, false),
  ('sales_manager', 'settings', false, false, false, false),
  ('sales_manager', 'activity_logs', true, false, false, false);

-- Default permissions for sales_person
INSERT INTO public.role_permissions (role, section, can_read, can_create, can_edit, can_delete) VALUES
  ('sales_person', 'dashboard', true, false, false, false),
  ('sales_person', 'orders', true, true, false, false),
  ('sales_person', 'products', true, false, false, false),
  ('sales_person', 'categories', true, false, false, false),
  ('sales_person', 'users', false, false, false, false),
  ('sales_person', 'settings', false, false, false, false),
  ('sales_person', 'activity_logs', true, false, false, false);

-- Default permissions for customer (no admin access)
INSERT INTO public.role_permissions (role, section, can_read, can_create, can_edit, can_delete) VALUES
  ('customer', 'dashboard', false, false, false, false),
  ('customer', 'orders', false, false, false, false),
  ('customer', 'products', false, false, false, false),
  ('customer', 'categories', false, false, false, false),
  ('customer', 'users', false, false, false, false),
  ('customer', 'settings', false, false, false, false),
  ('customer', 'activity_logs', false, false, false, false);
