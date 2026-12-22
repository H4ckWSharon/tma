import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  GraduationCap,
  Hash,
  Lock,
  LogIn,
  User,
  Users,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { FormField } from '@/components/FormField';
import { AnimatedButton } from '@/components/AnimatedButton';
import { SelfieCaptureModal } from '@/components/SelfieCaptureModal';
import { useAuth } from '@/store/AuthContext';
import { BRANCHES, Colors, Radius } from '@/theme/tokens';

export default function RegisterScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const { session, signInWithGoogle, registerPortalAccount, authError, clearAuthError } = useAuth();

  const initialRole = params.role === 'Teacher' ? 'Teacher' : 'Student';
  const [role, setRole] = useState<'Student' | 'Teacher'>(initialRole);
  const [name, setName] = useState(session?.user?.user_metadata?.full_name || '');
  const [tokenCode, setTokenCode] = useState('');
  const [branch, setBranch] = useState<string>(BRANCHES[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selfieUri, setSelfieUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayError = error || authError;

  const handleGoogleFirst = async () => {
    setError(null);
    clearAuthError();
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setError(err?.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError(null);
    clearAuthError();
    if (!session) {
      setError('Please sign in with Google first.');
      return;
    }
    if (!name.trim() || !tokenCode.trim() || !password) {
      setError('Please fill in your full name, academy token ID, and password.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await registerPortalAccount({
        name: name.trim(),
        tokenCode: tokenCode.trim(),
        password,
        branch,
        hasFaceCaptured: role === 'Student' && Boolean(selfieUri),
      });
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Verify your academy token ID.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.backBtn}>
            <ArrowLeft size={18} color={Colors.textSecondary} />
            <Text style={styles.backText}>Back to Sign In</Text>
          </Pressable>

          <Animated.View entering={FadeInDown.duration(360)} style={{ gap: 4 }}>
            <Text style={styles.heading}>Activate Portal Account</Text>
            <Text style={styles.sub}>
              One-time setup using your academy-issued {role === 'Student' ? 'TMAS-' : 'TMA-'}{' '}
              token.
            </Text>
          </Animated.View>

          {!session ? (
            <View style={styles.card}>
              <Text style={styles.cardSub}>
                Step 1: Authenticate with your Google account before activating your token.
              </Text>
              {displayError ? (
                <View style={styles.errorBox}>
                  <AlertCircle size={16} color={Colors.danger} />
                  <Text style={styles.errorText}>{displayError}</Text>
                </View>
              ) : null}
              <AnimatedButton
                title="Continue with Google"
                onPress={handleGoogleFirst}
                loading={loading}
                icon={<LogIn size={18} color={Colors.text} />}
              />
            </View>
          ) : (
            <>
              {/* One-time Role Selection (Student / Teacher only) */}
              <View style={styles.roleRow}>
                {(['Student', 'Teacher'] as const).map((r) => {
                  const active = role === r;
                  const IconComp = r === 'Student' ? GraduationCap : Users;
                  return (
                    <Pressable
                      key={r}
                      onPress={() => {
                        setRole(r);
                        setError(null);
                      }}
                      style={[
                        styles.roleChip,
                        active && {
                          borderColor: Colors.cyan,
                          backgroundColor: 'rgba(6, 182, 212, 0.14)',
                        },
                      ]}
                    >
                      <IconComp size={17} color={active ? Colors.cyan : Colors.textMuted} />
                      <Text style={[styles.roleText, active && { color: Colors.text }]}>{r}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {displayError ? (
                <View style={styles.errorBox}>
                  <AlertCircle size={16} color={Colors.danger} />
                  <Text style={styles.errorText}>{displayError}</Text>
                </View>
              ) : null}

              <View style={styles.card}>
                <FormField
                  label="Full Name"
                  placeholder="Enter your full name"
                  value={name}
                  onChangeText={setName}
                  icon={<User size={16} color={Colors.textMuted} />}
                />
                <FormField
                  label="Academy Token ID"
                  placeholder={role === 'Student' ? 'e.g. TMAS-1234ABCD' : 'e.g. TMA-1234ABCD'}
                  value={tokenCode}
                  onChangeText={setTokenCode}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  icon={<Hash size={16} color={Colors.textMuted} />}
                />

                <View style={{ gap: 8 }}>
                  <Text style={styles.label}>Program Branch</Text>
                  <View style={styles.branchWrap}>
                    {BRANCHES.map((b) => {
                      const active = branch === b;
                      return (
                        <Pressable
                          key={b}
                          onPress={() => setBranch(b)}
                          style={[
                            styles.branchChip,
                            active && {
                              borderColor: Colors.cyan,
                              backgroundColor: 'rgba(6, 182, 212, 0.14)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.branchText,
                              active && { color: Colors.cyan, fontWeight: '700' },
                            ]}
                          >
                            {b}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <FormField
                  label="Portal Password"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  icon={<Lock size={16} color={Colors.textMuted} />}
                />
                <FormField
                  label="Confirm Password"
                  placeholder="Re-enter portal password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  icon={<Lock size={16} color={Colors.textMuted} />}
                />

                {role === 'Student' ? (
                  <Pressable onPress={() => setShowCamera(true)} style={styles.selfieRow}>
                    {selfieUri ? (
                      <CheckCircle2 size={18} color={Colors.completed} />
                    ) : (
                      <Camera size={18} color={Colors.cyan} />
                    )}
                    <Text style={styles.selfieText}>
                      {selfieUri ? 'Verification selfie captured' : 'Optional: Capture student selfie'}
                    </Text>
                  </Pressable>
                ) : null}

                <AnimatedButton
                  title="Activate & Enter Portal"
                  onPress={handleRegister}
                  loading={loading}
                />
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <SelfieCaptureModal
        visible={showCamera}
        onClose={() => setShowCamera(false)}
        onCaptured={(uri: string) => {
          setSelfieUri(uri);
          setShowCamera(false);
        }}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 40,
    gap: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  backText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  heading: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.text,
  },
  sub: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  roleText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: Colors.danger,
  },
  card: {
    padding: 18,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
  },
  cardSub: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  branchWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  branchChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bg,
  },
  branchText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  selfieRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bg,
  },
  selfieText: {
    fontSize: 13,
    color: Colors.text,
    fontWeight: '600',
  },
});
