import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type ActivityType = 
  | 'user_login'
  | 'user_logout'
  | 'order_created'
  | 'order_updated'
  | 'order_confirmed'
  | 'order_status_changed'
  | 'payment_status_changed'
  | 'stock_added'
  | 'stock_updated'
  | 'product_created'
  | 'product_updated'
  | 'product_deleted';

export interface ActivityLog {
  id: string;
  user_id: string | null;
  activity_type: ActivityType;
  entity_type: string;
  entity_id: string | null;
  description: string;
  metadata: Record<string, any>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  profiles?: {
    full_name: string | null;
    email: string;
  } | null;
}

export const useActivityLogs = (filters?: {
  activityType?: ActivityType;
  entityType?: string;
  userId?: string;
  limit?: number;
}) => {
  return useQuery({
    queryKey: ['activity-logs', filters],
    queryFn: async () => {
      let query = supabase
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(filters?.limit || 100);

      if (filters?.activityType) {
        query = query.eq('activity_type', filters.activityType);
      }
      if (filters?.entityType) {
        query = query.eq('entity_type', filters.entityType);
      }
      if (filters?.userId) {
        query = query.eq('user_id', filters.userId);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Fetch user profiles separately for logs that have user_id
      const userIds = [...new Set(data?.filter(log => log.user_id).map(log => log.user_id))];
      let profilesMap: Record<string, { full_name: string | null; email: string }> = {};
      
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);
        
        if (profiles) {
          profilesMap = profiles.reduce((acc, p) => {
            acc[p.id] = { full_name: p.full_name, email: p.email };
            return acc;
          }, {} as Record<string, { full_name: string | null; email: string }>);
        }
      }

      return (data || []).map(log => ({
        ...log,
        profiles: log.user_id ? profilesMap[log.user_id] || null : null,
      })) as ActivityLog[];
    },
  });
};

export const useLogActivity = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      activityType,
      entityType,
      entityId,
      description,
      metadata = {},
    }: {
      activityType: ActivityType;
      entityType: string;
      entityId?: string;
      description: string;
      metadata?: Record<string, any>;
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('activity_logs')
        .insert({
          user_id: user?.id,
          activity_type: activityType,
          entity_type: entityType,
          entity_id: entityId,
          description,
          metadata,
          user_agent: navigator.userAgent,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
    },
  });
};

// Helper to log auth events
export const logAuthEvent = async (type: 'user_login' | 'user_logout', userId: string, email: string) => {
  try {
    await supabase
      .from('activity_logs')
      .insert({
        user_id: userId,
        activity_type: type,
        entity_type: 'auth',
        entity_id: userId,
        description: type === 'user_login' ? `User ${email} logged in` : `User ${email} logged out`,
        metadata: { email },
        user_agent: navigator.userAgent,
      });
  } catch (error) {
    console.error('Failed to log auth event:', error);
  }
};
