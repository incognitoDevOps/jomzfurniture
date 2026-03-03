import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type AppRole = 'admin' | 'customer' | 'sales_manager' | 'sales_person';

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  is_active: boolean;
  suspended_at: string | null;
  suspended_reason: string | null;
  created_at: string;
}

export interface UserWithRoles {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  roles: AppRole[];
  is_active: boolean;
  suspended_at: string | null;
  suspended_reason: string | null;
  created_at: string;
}

// Keep backward compat alias
export type UserWithRole = UserWithRoles;

export const useUsersWithRoles = () => {
  return useQuery({
    queryKey: ['users-with-roles'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, full_name, phone, created_at');

      if (profilesError) throw profilesError;

      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*');

      if (rolesError) throw rolesError;

      const usersWithRoles: UserWithRoles[] = profiles.map((profile) => {
        const userRoles = roles.filter((r) => r.user_id === profile.id);
        const roleList = userRoles.map((r) => r.role as AppRole);
        // Use first role record for status info
        const primaryRole = userRoles[0];
        return {
          id: profile.id,
          email: profile.email,
          full_name: profile.full_name,
          phone: profile.phone,
          roles: roleList.length > 0 ? roleList : ['customer' as AppRole],
          is_active: primaryRole?.is_active ?? true,
          suspended_at: primaryRole?.suspended_at || null,
          suspended_reason: primaryRole?.suspended_reason || null,
          created_at: profile.created_at,
        };
      });

      return usersWithRoles;
    },
  });
};

export const useSyncUserRoles = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      userId,
      roles,
    }: {
      userId: string;
      roles: AppRole[];
    }) => {
      // Get current roles
      const { data: existing, error: fetchError } = await supabase
        .from('user_roles')
        .select('id, role')
        .eq('user_id', userId);

      if (fetchError) throw fetchError;

      const existingRoles = (existing || []).map((r) => r.role as AppRole);

      // Roles to add
      const toAdd = roles.filter((r) => !existingRoles.includes(r));
      // Roles to remove
      const toRemove = existingRoles.filter((r) => !roles.includes(r));

      // Insert new roles
      if (toAdd.length > 0) {
        const { error } = await supabase
          .from('user_roles')
          .insert(toAdd.map((role) => ({ user_id: userId, role })));
        if (error) throw error;
      }

      // Delete removed roles
      if (toRemove.length > 0) {
        const { error } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .in('role', toRemove);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-with-roles'] });
      toast({ title: 'User roles updated successfully' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

// Keep backward compat
export const useUpdateUserRole = () => {
  const syncRoles = useSyncUserRoles();
  return {
    ...syncRoles,
    mutate: ({ userId, role }: { userId: string; role: AppRole }) => {
      syncRoles.mutate({ userId, roles: [role] });
    },
  };
};

export const useToggleUserStatus = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      userId,
      isActive,
      suspendReason,
    }: {
      userId: string;
      isActive: boolean;
      suspendReason?: string;
    }) => {
      const updateData: {
        is_active: boolean;
        suspended_at: string | null;
        suspended_reason: string | null;
      } = {
        is_active: isActive,
        suspended_at: isActive ? null : new Date().toISOString(),
        suspended_reason: isActive ? null : (suspendReason || 'Account suspended by admin'),
      };

      const { error } = await supabase
        .from('user_roles')
        .update(updateData)
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users-with-roles'] });
      toast({
        title: variables.isActive
          ? 'User account activated'
          : 'User account suspended',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useDeleteUserRole = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-with-roles'] });
      toast({ title: 'User role deleted successfully' });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};
