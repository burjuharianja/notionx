import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Workspace } from '../types';

export interface AuthProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  whatsapp_number: string | null;
  created_at: string;
}

interface AuthContextValue {
  isConfigured: boolean;
  session: Session | null;
  user: User | null;
  profile: AuthProfile | null;
  workspace: Workspace | null;
  partnerProfile: AuthProfile | null;
  memberCount: number;
  loading: boolean;
  workspaceLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
  createWorkspace: (
    name: string
  ) => Promise<{ workspace: Workspace | null; error: string | null }>;
  joinWorkspace: (
    inviteCode: string
  ) => Promise<{ workspace: Workspace | null; error: string | null }>;
  updateProfileName: (displayName: string) => Promise<{ error: string | null }>;
  updateProfile: (input: {
    displayName: string;
    whatsappNumber: string | null;
  }) => Promise<{ error: string | null }>;
  updateWorkspaceMilestones: (input: {
    anniversary_date: string | null;
    special_event_title: string | null;
    special_event_date: string | null;
  }) => Promise<{ error: string | null }>;
  updateLoveNote: (content: string) => Promise<{ error: string | null }>;
  applyWorkspaceUpdate: (updated: Workspace) => void;
  removePartner: () => Promise<{ error: string | null }>;
  regenerateInviteCode: () => Promise<{
    inviteCode: string | null;
    error: string | null;
  }>;
  leaveWorkspace: () => Promise<{ error: string | null }>;
  refreshWorkspace: () => Promise<void>;
}

function generateClientInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LS-${suffix}`;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<AuthProfile | null>(null);
  const [memberCount, setMemberCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(false);

  const loadUserWorkspaceData = useCallback(async (user: User) => {
    if (!supabase) return;
    setWorkspaceLoading(true);

    try {
      // 1. Load or bootstrap profile
      const { data: existingProfile, error: profileErr } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url, whatsapp_number, created_at')
        .eq('id', user.id)
        .maybeSingle();

      if (profileErr && import.meta.env.DEV) {
        console.error('Failed to load profile:', profileErr.message);
      }

      if (existingProfile) {
        setProfile(existingProfile);
      } else {
        const fallbackName =
          (typeof user.user_metadata?.display_name === 'string' &&
            user.user_metadata.display_name.trim()) ||
          user.email?.split('@')[0] ||
          'Partner';

        const { data: createdProfile } = await supabase
          .from('profiles')
          .upsert({ id: user.id, display_name: fallbackName })
          .select('id, display_name, avatar_url, whatsapp_number, created_at')
          .single();

        if (createdProfile) {
          setProfile(createdProfile);
        }
      }

      // 2. Check workspace membership
      const { data: membership, error: memberErr } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (memberErr && import.meta.env.DEV) {
        console.error('Failed to load workspace membership:', memberErr.message);
      }

      if (!membership?.workspace_id) {
        setWorkspace(null);
        setPartnerProfile(null);
        setMemberCount(0);
        return;
      }

      // 3. Load workspace details
      const { data: wsData, error: wsErr } = await supabase
        .from('workspaces')
        .select('*')
        .eq('id', membership.workspace_id)
        .maybeSingle();

      if (wsErr && import.meta.env.DEV) {
        console.error('Failed to load workspace:', wsErr.message);
      }

      setWorkspace((wsData as Workspace | null) ?? null);

      // 4. Load workspace members & partner profile
      const { data: membersData } = await supabase
        .from('workspace_members')
        .select('user_id')
        .eq('workspace_id', membership.workspace_id);

      const memberIds = (membersData ?? []).map((m) => m.user_id);
      setMemberCount(memberIds.length);

      const partnerId = memberIds.find((id) => id !== user.id);
      if (partnerId) {
        const { data: partnerData } = await supabase
          .from('profiles')
          .select('id, display_name, avatar_url, whatsapp_number, created_at')
          .eq('id', partnerId)
          .maybeSingle();

        setPartnerProfile(partnerData ?? null);
      } else {
        setPartnerProfile(null);
      }
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const init = async () => {
      const { data } = await client.auth.getSession();
      if (!isMounted) return;
      const currentSession = data.session ?? null;
      setSession(currentSession);
      if (currentSession?.user) {
        await loadUserWorkspaceData(currentSession.user);
      }
      if (isMounted) setLoading(false);
    };

    init();

    const { data: listener } = client.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        if (nextSession?.user) {
          void loadUserWorkspaceData(nextSession.user);
        } else {
          setProfile(null);
          setWorkspace(null);
          setPartnerProfile(null);
          setMemberCount(0);
        }
      }
    );

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserWorkspaceData]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return {
        error:
          'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    return { error: error ? error.message : null };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      if (!supabase) {
        return {
          error:
            'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
          needsEmailConfirmation: false,
        };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
          },
        },
      });

      if (error) {
        return { error: error.message, needsEmailConfirmation: false };
      }

      const needsEmailConfirmation = Boolean(data.user && !data.session);
      return { error: null, needsEmailConfirmation };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setWorkspace(null);
    setPartnerProfile(null);
    setMemberCount(0);
  }, []);

  const createWorkspace = useCallback(
    async (name: string) => {
      if (!supabase || !session?.user) {
        return { workspace: null, error: 'You must be signed in first.' };
      }

      const { data, error } = await supabase.rpc('create_workspace', {
        p_name: name.trim(),
      });

      if (error) {
        const msg = error.message || '';
        if (msg.toLowerCase().includes('maximum of 2 members')) {
          return {
            workspace: null,
            error:
              'This workspace is already full (maximum 2 members per couple workspace).',
          };
        }
        if (msg.toLowerCase().includes('invite code not found')) {
          return {
            workspace: null,
            error:
              'Invite code not found. Please double-check the code with your partner.',
          };
        }
        if (msg.toLowerCase().includes('already belong')) {
          return {
            workspace: null,
            error: 'Your account already belongs to a workspace.',
          };
        }
        return { workspace: null, error: msg };
      }

      const created = data as Workspace;
      setWorkspace(created);
      setMemberCount(1);
      setPartnerProfile(null);
      return { workspace: created, error: null };
    },
    [session?.user]
  );

  const joinWorkspace = useCallback(
    async (inviteCode: string) => {
      if (!supabase || !session?.user) {
        return { workspace: null, error: 'You must be signed in first.' };
      }

      const { data, error } = await supabase.rpc(
        'join_workspace_by_invite_code',
        {
          p_invite_code: inviteCode.trim(),
        }
      );

      if (error) {
        const msg = error.message || '';
        if (msg.toLowerCase().includes('maximum of 2 members')) {
          return {
            workspace: null,
            error:
              'This workspace is already full (maximum 2 members per couple workspace).',
          };
        }
        if (msg.toLowerCase().includes('invite code not found')) {
          return {
            workspace: null,
            error:
              'Invite code not found. Please double-check the code with your partner.',
          };
        }
        if (msg.toLowerCase().includes('already belong')) {
          return {
            workspace: null,
            error: 'Your account already belongs to a workspace.',
          };
        }
        return { workspace: null, error: msg };
      }

      const joined = data as Workspace;
      await loadUserWorkspaceData(session.user);
      return { workspace: joined, error: null };
    },
    [session?.user, loadUserWorkspaceData]
  );

  const updateProfile = useCallback(
    async ({
      displayName,
      whatsappNumber,
    }: {
      displayName: string;
      whatsappNumber: string | null;
    }) => {
      if (!supabase || !session?.user) {
        return { error: 'You must be signed in.' };
      }
      const trimmedName = displayName.trim();
      if (!trimmedName) {
        return { error: 'Display name cannot be empty.' };
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({
          display_name: trimmedName,
          whatsapp_number: whatsappNumber,
        })
        .eq('id', session.user.id)
        .select('id, display_name, avatar_url, whatsapp_number, created_at')
        .single();

      if (error) {
        return { error: error.message };
      }

      if (data) {
        setProfile(data);
      }
      return { error: null };
    },
    [session?.user]
  );

  const updateProfileName = useCallback(
    async (displayName: string) => {
      return updateProfile({
        displayName,
        whatsappNumber: profile?.whatsapp_number ?? null,
      });
    },
    [updateProfile, profile?.whatsapp_number]
  );

  const refreshWorkspace = useCallback(async () => {
    if (session?.user) {
      await loadUserWorkspaceData(session.user);
    }
  }, [session?.user, loadUserWorkspaceData]);

  const applyWorkspaceUpdate = useCallback((updated: Workspace) => {
    setWorkspace((prev) => (prev ? { ...prev, ...updated } : updated));
  }, []);

  const updateWorkspaceMilestones = useCallback(
    async ({
      anniversary_date,
      special_event_title,
      special_event_date,
    }: {
      anniversary_date: string | null;
      special_event_title: string | null;
      special_event_date: string | null;
    }) => {
      if (!supabase || !workspace?.id) {
        return { error: 'No active workspace found.' };
      }

      const { data, error } = await supabase
        .from('workspaces')
        .update({
          anniversary_date: anniversary_date || null,
          special_event_title: special_event_title?.trim() || null,
          special_event_date: special_event_date || null,
        })
        .eq('id', workspace.id)
        .select('*')
        .single();

      if (error || !data) {
        return { error: error?.message ?? 'Failed to save milestones.' };
      }

      setWorkspace(data as Workspace);
      return { error: null };
    },
    [workspace?.id]
  );

  const updateLoveNote = useCallback(
    async (content: string) => {
      if (!supabase || !workspace?.id || !session?.user) {
        return { error: 'You must be signed in.' };
      }

      const trimmed = content.trim();
      const { data, error } = await supabase
        .from('workspaces')
        .update({
          love_note_content: trimmed || null,
          love_note_updated_by: session.user.id,
          love_note_updated_at: new Date().toISOString(),
        })
        .eq('id', workspace.id)
        .select('*')
        .single();

      if (error || !data) {
        return { error: error?.message ?? 'Failed to save love note.' };
      }

      setWorkspace(data as Workspace);
      return { error: null };
    },
    [workspace?.id, session?.user]
  );

  const removePartner = useCallback(async () => {
    if (!supabase || !workspace?.id || !partnerProfile?.id) {
      return { error: 'No connected partner to remove.' };
    }

    const { error } = await supabase
      .from('workspace_members')
      .delete()
      .eq('workspace_id', workspace.id)
      .eq('user_id', partnerProfile.id);

    if (error) {
      return { error: error.message };
    }

    setPartnerProfile(null);
    setMemberCount(1);
    return { error: null };
  }, [workspace?.id, partnerProfile?.id]);

  const regenerateInviteCode = useCallback(async () => {
    if (!supabase || !workspace?.id) {
      return { inviteCode: null, error: 'No active workspace found.' };
    }

    // Retry up to 3 times in the rare event of an invite_code collision
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const nextCode = generateClientInviteCode();
      const { data, error } = await supabase
        .from('workspaces')
        .update({ invite_code: nextCode })
        .eq('id', workspace.id)
        .select('*')
        .single();

      if (!error && data) {
        setWorkspace(data as Workspace);
        return { inviteCode: (data as Workspace).invite_code, error: null };
      }

      if (error?.code !== '23505') {
        return {
          inviteCode: null,
          error: error?.message ?? 'Failed to regenerate invite code.',
        };
      }
    }

    return {
      inviteCode: null,
      error: 'Could not generate a unique invite code. Please try again.',
    };
  }, [workspace?.id]);

  const leaveWorkspace = useCallback(async () => {
    if (!supabase || !workspace?.id || !session?.user) {
      return { error: 'No active workspace to leave.' };
    }

    const { error } = await supabase
      .from('workspace_members')
      .delete()
      .eq('workspace_id', workspace.id)
      .eq('user_id', session.user.id);

    if (error) {
      return { error: error.message };
    }

    setWorkspace(null);
    setPartnerProfile(null);
    setMemberCount(0);
    return { error: null };
  }, [workspace?.id, session?.user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      session,
      user: session?.user ?? null,
      profile,
      workspace,
      partnerProfile,
      memberCount,
      loading,
      workspaceLoading,
      signIn,
      signUp,
      signOut,
      createWorkspace,
      joinWorkspace,
      updateProfileName,
      updateProfile,
      updateWorkspaceMilestones,
      updateLoveNote,
      applyWorkspaceUpdate,
      removePartner,
      regenerateInviteCode,
      leaveWorkspace,
      refreshWorkspace,
    }),
    [
      session,
      profile,
      workspace,
      partnerProfile,
      memberCount,
      loading,
      workspaceLoading,
      signIn,
      signUp,
      signOut,
      createWorkspace,
      joinWorkspace,
      updateProfileName,
      updateProfile,
      updateWorkspaceMilestones,
      updateLoveNote,
      applyWorkspaceUpdate,
      removePartner,
      regenerateInviteCode,
      leaveWorkspace,
      refreshWorkspace,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
