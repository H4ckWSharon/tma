import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import {
  AlertCircle,
  GraduationCap,
  Hash,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { FormField } from '@/components/FormField';
import { AnimatedButton } from '@/components/AnimatedButton';
import { useAuth } from '@/store/AuthContext';
import { BrandAssets, Colors, COURSE_COVERS, Radius } from '@/theme/tokens';

type PortalRole = 'Student' | 'Teacher';

const ROLES: { id: PortalRole; label: string; hint: string; icon: any; accent: string }[] = [
  { id: 'Student', label: 'Student', hint: 'TMAS- Token', icon: GraduationCap, accent: Colors.cyan },
  { id: 'Teacher', label: 'Teacher', hint: 'TMA- Token', icon: Users, accent: Colors.primaryLight },
];

function GoogleGIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </Svg>
  );
}

export default function LoginScreen() {
  const router = useRouter();
  const {
    session,
    needsPortalVerification,
    authError,
    clearAuthError,
    signInWithGoogle,
    verifyPortalCredentials,
    signOut,
  } = useAuth();

  const [selectedRole, setSelectedRole] = useState<PortalRole>('Student');
  const [tokenCode, setTokenCode] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const activeRoleMeta = ROLES.find((r) => r.id === selectedRole) || ROLES[0];
  const displayError = localError || authError;

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    clearAuthError();
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setLocalError(err?.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyExisting = async () => {
    setLocalError(null);
    clearAuthError();
    if (!tokenCode.trim() || !password) {
      setLocalError('Please enter both your Token ID and password.');
      return;
    }

    setLoading(true);
    try {
      await verifyPortalCredentials(tokenCode.trim(), password);
    } catch (err: any) {
      setLocalError(err?.message || 'Verification failed. Check your Token ID and password.');
    } finally {
      setLoading(false);
    }
  };

  // Pinterest-style Collage Hero + Bottom-Anchored Google Pill CTA
  if (!session || !needsPortalVerification) {
    return (
      <ScreenWrapper edges={['top', 'bottom']}>
        <View style={styles.pinterestRoot}>
          {/* Top Brand Bar */}
          <Animated.View entering={FadeInDown.duration(360)} style={styles.topRow}>
            <Pressable onPress={() => router.replace('/(auth)/welcome')}>
              <Image source={BrandAssets.logoWhite} style={styles.logo} contentFit="contain" />
            </Pressable>
            <View style={styles.securePill}>
              <ShieldCheck size={13} color={Colors.cyan} />
              <Text style={styles.securePillText}>Verified LMS</Text>
            </View>
          </Animated.View>

          {/* Staggered Masonry Collage */}
          <Animated.View entering={FadeInDown.delay(90).duration(480)} style={styles.collageWrap}>
            <View style={styles.collageCol}>
              <View style={[styles.pinCard, { height: 148 }]}>
                <Image
                  source={COURSE_COVERS['Ethical Hacking']}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={['transparent', 'rgba(7,7,26,0.92)']}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.pinTag}>Ethical Hacking</Text>
              </View>
              <View style={[styles.pinCard, { height: 118 }]}>
                <Image
                  source={COURSE_COVERS['Hospital Administration']}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={['transparent', 'rgba(7,7,26,0.92)']}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.pinTag}>Hospital Admin</Text>
              </View>
            </View>

            <View style={[styles.collageCol, { marginTop: 22 }]}>
              <View style={[styles.pinCard, { height: 120 }]}>
                <Image
                  source={COURSE_COVERS['HSE Engineering']}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={['transparent', 'rgba(7,7,26,0.92)']}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.pinTag}>HSE Engineering</Text>
              </View>
              <View style={[styles.pinCard, { height: 148 }]}>
                <Image
                  source={COURSE_COVERS['SOC Analyst']}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                />
                <LinearGradient
                  colors={['transparent', 'rgba(7,7,26,0.92)']}
                  style={StyleSheet.absoluteFill}
                />
                <Text style={styles.pinTag}>SOC Analyst</Text>
              </View>
            </View>
          </Animated.View>

          {/* Bottom Thumb-Zone CTA */}
          <Animated.View entering={FadeInUp.delay(140).duration(460)} style={styles.bottomDock}>
            <View style={styles.badgeRow}>
              <Sparkles size={13} color={Colors.cyan} />
              <Text style={styles.badgeText}>TECH MERIDIAN ACADEMY</Text>
            </View>
            <Text style={styles.pHeading}>Welcome to Tech Meridian</Text>
            <Text style={styles.pSub}>
              Stream HD classes, download study notes, and track your career mastery in one place.
            </Text>

            {displayError ? (
              <View style={styles.errorBox}>
                <AlertCircle size={16} color={Colors.danger} />
                <Text style={styles.errorText}>{displayError}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleGoogleSignIn}
              disabled={loading}
              style={({ pressed }) => [
                styles.googlePillBtn,
                pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] },
                loading && { opacity: 0.7 },
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#111827" />
              ) : (
                <>
                  <GoogleGIcon />
                  <Text style={styles.googlePillText}>Continue with Google</Text>
                </>
              )}
            </Pressable>
          </Animated.View>
        </View>
      </ScreenWrapper>
    );
  }

  // Step 2: One-time Student / Teacher Token Verification
  return (
    <ScreenWrapper edges={['top', 'bottom']} accentOrb={activeRoleMeta.accent}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <Image source={BrandAssets.logoWhite} style={styles.logo} contentFit="contain" />
            <View style={styles.securePill}>
              <ShieldCheck size={13} color={Colors.cyan} />
              <Text style={styles.securePillText}>Portal Setup</Text>
            </View>
          </View>

          <Animated.View entering={FadeInDown.duration(380)} style={styles.heroText}>
            <Text style={styles.heading}>Verify Portal Access</Text>
            <Text style={styles.sub}>
              Signed in as {session.user.email || 'Google User'}. Select your role and verify your
              academy credentials.
            </Text>
          </Animated.View>

          <View style={styles.roleTabs}>
            {ROLES.map((r) => {
              const IconComp = r.icon;
              const active = selectedRole === r.id;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    setSelectedRole(r.id);
                    setLocalError(null);
                  }}
                  style={[
                    styles.roleTab,
                    active && {
                      borderColor: r.accent,
                      backgroundColor: `${r.accent}18`,
                    },
                  ]}
                >
                  <IconComp size={18} color={active ? r.accent : Colors.textMuted} />
                  <Text style={[styles.roleLabel, active && { color: Colors.text }]}>{r.label}</Text>
                  <Text style={styles.roleHint}>{r.hint}</Text>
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
            <Text style={styles.sectionTitle}>Existing {activeRoleMeta.label}</Text>
            <FormField
              label="Academy Token ID"
              placeholder={selectedRole === 'Student' ? 'e.g. TMAS-1234ABCD' : 'e.g. TMA-1234ABCD'}
              value={tokenCode}
              onChangeText={setTokenCode}
              autoCapitalize="characters"
              autoCorrect={false}
              icon={<Hash size={16} color={Colors.textMuted} />}
            />
            <FormField
              label="Portal Password"
              placeholder="Enter your portal password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              icon={<Lock size={16} color={Colors.textMuted} />}
            />

            <AnimatedButton
              title="Verify & Enter Portal"
              onPress={handleVerifyExisting}
              loading={loading}
            />

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>New {activeRoleMeta.label}?</Text>
              <View style={styles.dividerLine} />
            </View>

            <AnimatedButton
              title={`Register New ${activeRoleMeta.label} Account`}
              variant="outline"
              icon={<UserPlus size={16} color={Colors.text} />}
              onPress={() =>
                router.push({
                  pathname: '/(auth)/register',
                  params: { role: selectedRole },
                })
              }
            />

            <Pressable onPress={signOut} style={styles.switchAccountBtn}>
              <LogOut size={14} color={Colors.textMuted} />
              <Text style={styles.switchAccountText}>Use a different Google account</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  pinterestRoot: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 18,
    justifyContent: 'space-between',
  },
  collageWrap: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  collageCol: {
    flex: 1,
    gap: 12,
  },
  pinCard: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    justifyContent: 'flex-end',
    padding: 12,
  },
  pinTag: {
    color: Colors.text,
    fontSize: 12.5,
    fontWeight: '700',
  },
  bottomDock: {
    gap: 10,
    paddingTop: 12,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  badgeText: {
    color: Colors.cyan,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  pHeading: {
    fontSize: 27,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  pSub: {
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 8,
    marginBottom: 4,
  },
  googlePillBtn: {
    height: 54,
    borderRadius: Radius.pill,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  googlePillText: {
    color: '#111827',
    fontSize: 15.5,
    fontWeight: '700',
  },
  footerMicro: {
    fontSize: 11.5,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 2,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 40,
    gap: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    width: 140,
    height: 38,
  },
  securePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  securePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.cyan,
  },
  heroText: {
    gap: 6,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
  },
  sub: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  roleTabs: {
    flexDirection: 'row',
    gap: 10,
  },
  roleTab: {
    flex: 1,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    gap: 4,
  },
  roleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  roleHint: {
    fontSize: 11,
    color: Colors.textMuted,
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
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  switchAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  switchAccountText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
});
