import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { AppRole } from '@/hooks/useUserRoles';

export const ADMIN_SECTIONS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'orders', label: 'Orders' },
  { id: 'products', label: 'Products' },
  { id: 'categories', label: 'Categories' },
  { id: 'users', label: 'User Management' },
  { id: 'settings', label: 'Settings' },
  { id: 'activity_logs', label: 'Activity Logs' },
  { id: 'variants', label: 'Variant Types' },
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number]['id'];
export type PermissionAction = 'read' | 'create' | 'edit' | 'delete';

export interface RolePermission {
  id: string;
  role: AppRole;
  section: string;
  can_read: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface SectionPermissions {
  can_read: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export const useRolePermissions = (role?: AppRole) => {
  return useQuery({
    queryKey: ['role-permissions', role],
    queryFn: async () => {
      let query = supabase.from('role_permissions').select('*');
      if (role) query = query.eq('role', role);
      const { data, error } = await query;
      if (error) throw error;
      return data as RolePermission[];
    },
    enabled: role !== undefined ? !!role : true,
  });
};

export const useAllRolePermissions = () => {
  return useQuery({
    queryKey: ['all-role-permissions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('role_permissions')
        .select('*')
        .order('role')
        .order('section');
      if (error) throw error;
      return data as RolePermission[];
    },
  });
};

export const useMyPermissions = () => {
  return useQuery({
    queryKey: ['my-permissions'],
    queryFn: async () => {
      // Get user's roles first
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('is_active', true);

      if (rolesError) throw rolesError;
      if (!userRoles?.length) return [];

      const roles = userRoles.map(r => r.role);
      const { data, error } = await supabase
        .from('role_permissions')
        .select('*')
        .in('role', roles);

      if (error) throw error;
      return data as RolePermission[];
    },
  });
};

// Merge permissions across multiple roles (OR logic - most permissive wins)
export const mergePermissions = (permissions: RolePermission[]): Record<string, SectionPermissions> => {
  const merged: Record<string, SectionPermissions> = {};

  for (const section of ADMIN_SECTIONS) {
    merged[section.id] = { can_read: false, can_create: false, can_edit: false, can_delete: false };
  }

  for (const perm of permissions) {
    if (!merged[perm.section]) {
      merged[perm.section] = { can_read: false, can_create: false, can_edit: false, can_delete: false };
    }
    merged[perm.section].can_read = merged[perm.section].can_read || perm.can_read;
    merged[perm.section].can_create = merged[perm.section].can_create || perm.can_create;
    merged[perm.section].can_edit = merged[perm.section].can_edit || perm.can_edit;
    merged[perm.section].can_delete = merged[perm.section].can_delete || perm.can_delete;
  }

  return merged;
};

export const useUpdateRolePermissions = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      role,
      section,
      permissions,
    }: {
      role: AppRole;
      section: string;
      permissions: Partial<SectionPermissions>;
    }) => {
      const { data: existing } = await supabase
        .from('role_permissions')
        .select('id')
        .eq('role', role)
        .eq('section', section)
        .single();

      if (existing) {
        const { error } = await supabase
          .from('role_permissions')
          .update(permissions)
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('role_permissions')
          .insert({ role, section, ...permissions });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-permissions'] });
      queryClient.invalidateQueries({ queryKey: ['all-role-permissions'] });
      queryClient.invalidateQueries({ queryKey: ['my-permissions'] });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });
};

export const useBulkUpdateRolePermissions = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (updates: { role: AppRole; section: string; can_read: boolean; can_create: boolean; can_edit: boolean; can_delete: boolean }[]) => {
      for (const update of updates) {
        const { role, section, ...perms } = update;
        const { data: existing } = await supabase
          .from('role_permissions')
          .select('id')
          .eq('role', role)
          .eq('section', section)
          .single();

        if (existing) {
          const { error } = await supabase
            .from('role_permissions')
            .update(perms)
            .eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('role_permissions')
            .insert({ role, section, ...perms });
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['role-permissions'] });
      queryClient.invalidateQueries({ queryKey: ['all-role-permissions'] });
      queryClient.invalidateQueries({ queryKey: ['my-permissions'] });
      toast({ title: 'Permissions updated successfully' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });
};
