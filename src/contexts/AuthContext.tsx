import { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { logAuthEvent } from '@/hooks/useActivityLogs';
import { type SectionPermissions, mergePermissions, ADMIN_SECTIONS, type RolePermission } from '@/hooks/useRolePermissions';

export type AppRole = 'admin' | 'customer' | 'sales_manager' | 'sales_person';

export type DynamicPermissions = Record<string, SectionPermissions>;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAdmin: boolean;
  isSalesManager: boolean;
  isSalesPerson: boolean;
  isStaff: boolean;
  userRole: AppRole | null;
  /** Dynamic section-level permissions from role_permissions table */
  sectionPermissions: DynamicPermissions;
  /** Check if user can perform action on section */
  can: (section: string, action: 'read' | 'create' | 'edit' | 'delete') => boolean;
  signUp: (email: string, password: string, fullName: string, phone: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const defaultSectionPermissions: DynamicPermissions = {};

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<AppRole | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [sectionPermissions, setSectionPermissions] = useState<DynamicPermissions>(defaultSectionPermissions);
  const previousUserId = useRef<string | null>(null);

  const isAdmin = userRole === 'admin' && isActive;
  const isSalesManager = userRole === 'sales_manager' && isActive;
  const isSalesPerson = userRole === 'sales_person' && isActive;
  const isStaff = (userRole === 'admin' || userRole === 'sales_manager' || userRole === 'sales_person') && isActive;

  const can = (section: string, action: 'read' | 'create' | 'edit' | 'delete'): boolean => {
    const perms = sectionPermissions[section];
    if (!perms) return false;
    switch (action) {
      case 'read': return perms.can_read;
      case 'create': return perms.can_create;
      case 'edit': return perms.can_edit;
      case 'delete': return perms.can_delete;
      default: return false;
    }
  };

  const loadPermissions = async (userId: string) => {
    // Get user's active roles
    const { data: userRoles, error: rolesError } = await supabase
      .from('user_roles')
      .select('role, is_active')
      .eq('user_id', userId);

    if (rolesError || !userRoles?.length) {
      setUserRole('customer');
      setIsActive(true);
      setSectionPermissions(defaultSectionPermissions);
      return;
    }

    // Use first role as primary display role, check active status
    const primaryRole = userRoles[0];
    setUserRole(primaryRole.role as AppRole);
    setIsActive(primaryRole.is_active ?? true);

    const activeRoles = userRoles.filter(r => r.is_active).map(r => r.role);
    if (activeRoles.length === 0) {
      setSectionPermissions(defaultSectionPermissions);
      return;
    }

    // Load permissions for all active roles
    const { data: perms, error: permsError } = await supabase
      .from('role_permissions')
      .select('*')
      .in('role', activeRoles);

    if (permsError || !perms) {
      setSectionPermissions(defaultSectionPermissions);
      return;
    }

    setSectionPermissions(mergePermissions(perms as RolePermission[]));
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setIsLoading(false);

        if (event === 'SIGNED_IN' && session?.user && previousUserId.current !== session.user.id) {
          previousUserId.current = session.user.id;
          setTimeout(() => {
            logAuthEvent('user_login', session.user.id, session.user.email || '');
          }, 100);
        } else if (event === 'SIGNED_OUT' && previousUserId.current) {
          previousUserId.current = null;
        }

        if (session?.user) {
          setTimeout(() => loadPermissions(session.user.id), 0);
        } else {
          setUserRole(null);
          setIsActive(true);
          setSectionPermissions(defaultSectionPermissions);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
      if (session?.user) {
        loadPermissions(session.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName: string, phone: string) => {
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { full_name: fullName, phone },
      },
    });
    return { error: error as Error | null };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` },
    });
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    if (user) {
      await logAuthEvent('user_logout', user.id, user.email || '');
    }
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setUserRole(null);
    setIsActive(true);
    setSectionPermissions(defaultSectionPermissions);
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      isLoading,
      isAdmin,
      isSalesManager,
      isSalesPerson,
      isStaff,
      userRole,
      sectionPermissions,
      can,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
