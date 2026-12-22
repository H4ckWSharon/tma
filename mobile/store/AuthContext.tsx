import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { Session } from '@supabase/supabase-js';
import { supabase, signInWithGoogleOAuth } from '@/services/supabase';
import { prefsStorage, secureStorage } from '@/services/storage';
import { registerForPushNotificationsAsync } from '@/services/notifications';
import { UserProfile } from '@/types';

interface RegisterPortalInput {
  tokenCode: string;
  password: string;
  name: string;
  branch?: string;
  phone?: string;
  hasFaceCaptured?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  isLocked: boolean;
  needsPortalVerification: boolean;
  authError: string | null;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  verifyPortalCredentials: (tokenCode: string, password: string) => Promise<void>;
  registerPortalAccount: (input: RegisterPortalInput) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateUserLocal: (user: UserProfile) => Promise<void>;
  unlockWithBiometrics: () => Promise<boolean>;
  setBiometricPreference: (enabled: boolean) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapProfileRow(row: any): UserProfile {
  return {
    _id: row.id,
    name: row.name,
    role: row.role,
    branch: row.branch,
    tokenCode: row.token_code,
    hasFaceCaptured: Boolean(row.has_face_captured),
    isActive: row.is_active !== false,
    phone: row.phone || '',
    bio: row.bio || '',
    avatarUrl: row.avatar_url || '',
    streakDays: row.streak_days ?? 0,
    createdAt: row.created_at,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [needsPortalVerification, setNeedsPortalVerification] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut().catch(() => {});
    await secureStorage.clearSession();
    setSession(null);
    setUser(null);
    setNeedsPortalVerification(false);
    setIsLocked(false);
  }, []);

  const syncProfileForSession = useCallback(
    async (activeSession: Session | null, applyBiometricLock = false) => {
      if (!activeSession) {
        setSession(null);
        setUser(null);
        setNeedsPortalVerification(false);
        setIsLocked(false);
        return;
      }

      setSession(activeSession);

      const { data: row, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', activeSession.user.id)
        .maybeSingle();

      if (error) {
        // Offline fallback: use cached profile if available
        const cached = await secureStorage.getUser();
        if (cached && cached._id === activeSession.user.id && cached.role !== 'Admin') {
          setUser(cached);
          setNeedsPortalVerification(false);
          return;
        }
        setUser(null);
        setNeedsPortalVerification(true);
        return;
      }

      if (!row) {
        setUser(null);
        setNeedsPortalVerification(true);
        return;
      }

      if (row.role === 'Admin') {
        setAuthError(
          'Admin accounts are not supported in the mobile app. Please use the separate Admin Web Panel.'
        );
        await supabase.auth.signOut().catch(() => {});
        await secureStorage.clearSession();
        setSession(null);
        setUser(null);
        setNeedsPortalVerification(false);
        setIsLocked(false);
        return;
      }

      if (row.is_active === false) {
        setAuthError('Your account has been deactivated. Contact your academy administrator.');
        await supabase.auth.signOut().catch(() => {});
        await secureStorage.clearSession();
        setSession(null);
        setUser(null);
        setNeedsPortalVerification(false);
        setIsLocked(false);
        return;
      }

      const mapped = mapProfileRow(row);
      await secureStorage.saveSession(activeSession.access_token, mapped);

      if (!row.portal_verified) {
        setUser(null);
        setNeedsPortalVerification(true);
        return;
      }

      setUser(mapped);
      setNeedsPortalVerification(false);
      if (applyBiometricLock) {
        setIsLocked(true);
      }
      registerForPushNotificationsAsync().catch(() => {});
    },
    []
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [{ data }, hasHw, enrolled, bioPref] = await Promise.all([
          supabase.auth.getSession(),
          LocalAuthentication.hasHardwareAsync().catch(() => false),
          LocalAuthentication.isEnrolledAsync().catch(() => false),
          prefsStorage.isBiometricEnabled(),
        ]);

        if (!active) return;
        const bioReady = Boolean(hasHw && enrolled);
        setBiometricAvailable(bioReady);
        setBiometricEnabled(bioPref);

        await syncProfileForSession(data.session, Boolean(bioPref && bioReady && data.session));
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      syncProfileForSession(nextSession, false).catch(() => {});
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [syncProfileForSession]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const nextSession = await signInWithGoogleOAuth();
    await syncProfileForSession(nextSession, false);
  }, [syncProfileForSession]);

  const verifyPortalCredentials = useCallback(
    async (tokenCode: string, password: string) => {
      setAuthError(null);
      const { error } = await supabase.rpc('verify_portal_credentials', {
        p_token_code: tokenCode.trim(),
        p_password: password,
      });
      if (error) throw new Error(error.message);
      const { data } = await supabase.auth.getSession();
      await syncProfileForSession(data.session, false);
    },
    [syncProfileForSession]
  );

  const registerPortalAccount = useCallback(
    async (input: RegisterPortalInput) => {
      setAuthError(null);
      const { error } = await supabase.rpc('register_portal_account', {
        p_token_code: input.tokenCode.trim(),
        p_password: input.password,
        p_name: input.name.trim(),
        p_branch: input.branch || null,
        p_phone: input.phone || '',
      });
      if (error) throw new Error(error.message);

      if (input.hasFaceCaptured) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session?.user?.id) {
          await supabase
            .from('profiles')
            .update({ has_face_captured: true, face_encoding_id: 'mobile_verified_selfie' })
            .eq('id', sessionData.session.user.id);
        }
      }

      const { data } = await supabase.auth.getSession();
      await syncProfileForSession(data.session, false);
    },
    [syncProfileForSession]
  );

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await syncProfileForSession(data.session, false);
  }, [syncProfileForSession]);

  const updateUserLocal = useCallback(async (next: UserProfile) => {
    setUser(next);
    await secureStorage.saveUser(next);
  }, []);

  const unlockWithBiometrics = useCallback(async (): Promise<boolean> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Tech Meridian',
        fallbackLabel: 'Use Password',
        cancelLabel: 'Cancel',
      });
      if (result.success) {
        setIsLocked(false);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const setBiometricPreference = useCallback(async (enabled: boolean): Promise<boolean> => {
    if (enabled) {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Enable Biometric App Lock',
        cancelLabel: 'Cancel',
      });
      if (!res.success) return false;
    }
    await prefsStorage.setBiometricEnabled(enabled);
    setBiometricEnabled(enabled);
    return true;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        token: session?.access_token ?? null,
        isLoading,
        isLocked,
        needsPortalVerification,
        authError,
        biometricAvailable,
        biometricEnabled,
        clearAuthError,
        signInWithGoogle,
        verifyPortalCredentials,
        registerPortalAccount,
        signOut,
        refreshProfile,
        updateUserLocal,
        unlockWithBiometrics,
        setBiometricPreference,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
