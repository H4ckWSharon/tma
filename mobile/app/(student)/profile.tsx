import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as DocumentPicker from 'expo-document-picker';
import {
  Award,
  Camera,
  Edit3,
  Fingerprint,
  Flame,
  Hash,
  LogOut,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { FormField } from '@/components/FormField';
import { PillBadge } from '@/components/StatusBadge';
import { SelfieCaptureModal } from '@/components/SelfieCaptureModal';
import { analyticsApi, authApi } from '@/services/api';
import { useAuth } from '@/store/AuthContext';
import { MyProgressResponse } from '@/types';
import { Colors, Radius } from '@/theme/tokens';
import { getInitials } from '@/utils/format';

export default function StudentProfileScreen() {
  const {
    user,
    signOut,
    updateUserLocal,
    biometricAvailable,
    biometricEnabled,
    setBiometricPreference,
  } = useAuth();

  const [progress, setProgress] = useState<MyProgressResponse | null>(null);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  const handleUploadAvatarUri = async (uri: string, mime?: string) => {
    setUploadingAvatar(true);
    try {
      const updated = await authApi.uploadAvatar(uri, mime || 'image/jpeg');
      await updateUserLocal(updated);
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Could not upload profile photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePickPhoto = () => {
    Alert.alert('Profile Photo', 'Choose how you want to upload your picture:', [
      {
        text: 'Choose from Files',
        onPress: async () => {
          const res = await DocumentPicker.getDocumentAsync({
            type: 'image/*',
            copyToCacheDirectory: true,
          });
          if (!res.canceled && res.assets?.[0]) {
            await handleUploadAvatarUri(res.assets[0].uri, res.assets[0].mimeType);
          }
        },
      },
      { text: 'Take Selfie', onPress: () => setShowCamera(true) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setBio(user?.bio || '');
  }, [user]);

  useEffect(() => {
    analyticsApi.myProgress().then(setProgress).catch(() => {});
  }, []);

  const handleSaveProfile = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const updated = await authApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
      });
      await updateUserLocal(updated);
      setEditing(false);
    } catch (err: any) {
      Alert.alert('Profile Update', err?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Tech Meridian?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const completedCount = progress?.completedClasses ?? 0;
  const streak = progress?.streakDays || user?.streakDays || 0;

  const badges = [
    {
      id: 'first',
      title: 'First Class',
      desc: 'Completed 1st lesson',
      unlocked: completedCount >= 1,
      color: Colors.cyan,
    },
    {
      id: 'streak',
      title: '3-Day Streak',
      desc: 'Consistent scholar',
      unlocked: streak >= 3,
      color: Colors.gold,
    },
    {
      id: 'scholar',
      title: 'Dedicated Pro',
      desc: '10+ classes finished',
      unlocked: completedCount >= 10,
      color: Colors.primaryLight,
    },
  ];

  return (
    <ScreenWrapper>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile Hero */}
        <AnimatedCard style={styles.profileCard}>
          <Pressable onPress={handlePickPhoto} disabled={uploadingAvatar} style={styles.avatarLarge}>
            {user?.avatarUrl ? (
              <Image
                source={{ uri: user.avatarUrl }}
                style={{ width: 82, height: 82, borderRadius: 41 }}
                contentFit="cover"
              />
            ) : (
              <Text style={styles.avatarText}>{getInitials(user?.name)}</Text>
            )}
            <View
              style={{
                position: 'absolute',
                bottom: -2,
                right: -2,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: Colors.cyan,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: Colors.surface,
              }}
            >
              <Camera size={14} color={Colors.textDark} />
            </View>
          </Pressable>
          <Text style={styles.name}>{user?.name}</Text>
          <PillBadge label={`${user?.branch} • ${user?.role}`} color={Colors.cyan} />

          <View style={styles.tokenChip}>
            <Hash size={13} color={Colors.primaryLight} />
            <Text style={styles.tokenText}>Token ID: {user?.tokenCode}</Text>
          </View>

          {user?.bio ? <Text style={styles.bioText}>{user.bio}</Text> : null}

          <Pressable
            onPress={() => setEditing((e) => !e)}
            style={styles.editBtn}
          >
            <Edit3 size={14} color={Colors.cyan} />
            <Text style={styles.editBtnText}>{editing ? 'Cancel Editing' : 'Edit Profile'}</Text>
          </Pressable>
        </AnimatedCard>

        {/* Inline Edit Form */}
        {editing && (
          <AnimatedCard style={{ gap: 12 }}>
            <FormField
              label="Full Name"
              value={name}
              onChangeText={setName}
              icon={<User size={16} color={Colors.cyan} />}
            />
            <FormField
              label="Phone Number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="+91 ..."
              icon={<Phone size={16} color={Colors.cyan} />}
            />
            <FormField
              label="Short Bio / Career Goal"
              value={bio}
              onChangeText={setBio}
              placeholder="Aspiring SOC Analyst / Healthcare Specialist..."
              icon={<Sparkles size={16} color={Colors.cyan} />}
            />
            <AnimatedButton
              title={saving ? 'Saving...' : 'Save Changes'}
              variant="cyan"
              loading={saving}
              onPress={handleSaveProfile}
            />
          </AnimatedCard>
        )}

        {/* Achievement Badges */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Achievement Badges</Text>
          <View style={styles.badgeRow}>
            {badges.map((b) => (
              <AnimatedCard
                key={b.id}
                style={[
                  styles.badgeCard,
                  !b.unlocked && { opacity: 0.45 },
                  b.unlocked && { borderColor: `${b.color}66` },
                ]}
              >
                {b.id === 'streak' ? (
                  <Flame size={22} color={b.unlocked ? b.color : Colors.textMuted} />
                ) : (
                  <Award size={22} color={b.unlocked ? b.color : Colors.textMuted} />
                )}
                <Text style={styles.badgeTitle}>{b.title}</Text>
                <Text style={styles.badgeDesc}>{b.desc}</Text>
              </AnimatedCard>
            ))}
          </View>
        </View>

        {/* Security & Device Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security & Preferences</Text>
          <AnimatedCard style={{ gap: 14 }}>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Fingerprint size={18} color={Colors.cyan} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingTitle}>Android Biometric App Lock</Text>
                <Text style={styles.settingSub}>
                  {biometricAvailable
                    ? 'Require fingerprint or face unlock on app launch'
                    : 'Enroll fingerprint/face in Android Settings to enable'}
                </Text>
              </View>
              <Switch
                value={biometricEnabled}
                disabled={!biometricAvailable}
                onValueChange={(val) => {
                  void setBiometricPreference(val);
                }}
                trackColor={{ false: '#1E2448', true: Colors.teal }}
                thumbColor={Colors.text}
              />
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <ShieldCheck size={18} color={Colors.completed} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingTitle}>Encrypted Session Storage</Text>
                <Text style={styles.settingSub}>
                  Protected via Android Keystore (Expo SecureStore)
                </Text>
              </View>
            </View>
          </AnimatedCard>
        </View>

        <AnimatedButton
          title="Sign Out of Tech Meridian"
          variant="danger"
          icon={<LogOut size={16} color={Colors.text} />}
          onPress={confirmLogout}
        />

        <Text style={styles.versionText}>
          Tech Meridian v1.0.0 • Tech Meridian Academy • ShellCat
        </Text>
      </ScrollView>

      <SelfieCaptureModal
        visible={showCamera}
        onClose={() => setShowCamera(false)}
        onCaptured={(uri: string) => {
          setShowCamera(false);
          handleUploadAvatarUri(uri, 'image/jpeg');
        }}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 116,
    gap: 18,
  },
  profileCard: {
    alignItems: 'center',
    paddingVertical: 22,
    gap: 10,
  },
  avatarLarge: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: '800',
  },
  name: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  tokenChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tokenText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  bioText: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(8,189,189,0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  editBtnText: {
    color: Colors.cyan,
    fontSize: 12,
    fontWeight: '700',
  },
  section: { gap: 10 },
  sectionTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  badgeCard: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    gap: 5,
  },
  badgeTitle: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  badgeDesc: {
    color: Colors.textMuted,
    fontSize: 10,
    textAlign: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: Colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  settingSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  versionText: {
    color: Colors.textSubtle,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
});
