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
  Camera,
  Edit3,
  Fingerprint,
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
import { authApi } from '@/services/api';
import { useAuth } from '@/store/AuthContext';
import { Colors, Radius } from '@/theme/tokens';
import { getInitials } from '@/utils/format';

export default function TeacherProfileScreen() {
  const {
    user,
    signOut,
    updateUserLocal,
    biometricAvailable,
    biometricEnabled,
    setBiometricPreference,
  } = useAuth();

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

  const handleSave = async () => {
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
      Alert.alert('Profile Update', err?.message || 'Could not update faculty profile.');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Sign out of your Tech Meridian Academy faculty account?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  return (
    <ScreenWrapper>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <AnimatedCard style={styles.heroCard}>
          <Pressable onPress={handlePickPhoto} disabled={uploadingAvatar} style={styles.avatar}>
            {user?.avatarUrl ? (
              <Image
                source={{ uri: user.avatarUrl }}
                style={{ width: 76, height: 76, borderRadius: 38 }}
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
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: Colors.cyan,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 2,
                borderColor: Colors.surface,
              }}
            >
              <Camera size={13} color={Colors.textDark} />
            </View>
          </Pressable>
          <Text style={styles.name}>{user?.name}</Text>
          <PillBadge label={`${user?.branch} • Faculty`} color={Colors.primaryLight} />

          <View style={styles.tokenChip}>
            <Hash size={13} color={Colors.cyan} />
            <Text style={styles.tokenText}>Faculty ID: {user?.tokenCode}</Text>
          </View>

          {user?.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

          <Pressable onPress={() => setEditing((v) => !v)} style={styles.editBtn}>
            <Edit3 size={14} color={Colors.cyan} />
            <Text style={styles.editText}>{editing ? 'Cancel Editing' : 'Edit Faculty Profile'}</Text>
          </Pressable>
        </AnimatedCard>

        {editing && (
          <AnimatedCard style={{ gap: 12 }}>
            <FormField label="Full Name" value={name} onChangeText={setName} icon={<User size={16} color={Colors.cyan} />} />
            <FormField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 ..." icon={<Phone size={16} color={Colors.cyan} />} />
            <FormField label="Faculty Bio / Specialization" value={bio} onChangeText={setBio} placeholder="Senior Cybersecurity / Clinical Instructor" icon={<Sparkles size={16} color={Colors.cyan} />} />
            <AnimatedButton title={saving ? 'Saving...' : 'Save Changes'} variant="cyan" loading={saving} onPress={handleSave} />
          </AnimatedCard>
        )}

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
                  : 'Enroll biometrics in Android Settings to enable'}
              </Text>
            </View>
            <Switch
              value={biometricEnabled}
              disabled={!biometricAvailable}
              onValueChange={(v) => {
                void setBiometricPreference(v);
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
              <Text style={styles.settingSub}>JWT secured with Android Keystore</Text>
            </View>
          </View>
        </AnimatedCard>

        <AnimatedButton
          title="Sign Out"
          variant="danger"
          icon={<LogOut size={16} color={Colors.text} />}
          onPress={confirmLogout}
        />

        <Text style={styles.version}>Tech Meridian v1.0.0 • Faculty Portal • ShellCat</Text>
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
  scroll: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 118, gap: 16 },
  heroCard: { alignItems: 'center', paddingVertical: 22, gap: 10 },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.text, fontSize: 24, fontWeight: '800' },
  name: { color: Colors.text, fontSize: 21, fontWeight: '800' },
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
  tokenText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700' },
  bio: { color: Colors.textSecondary, fontSize: 13, textAlign: 'center', paddingHorizontal: 12 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(8,189,189,0.12)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  editText: { color: Colors.cyan, fontSize: 12, fontWeight: '700' },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: Colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { color: Colors.text, fontSize: 14, fontWeight: '700' },
  settingSub: { color: Colors.textMuted, fontSize: 11, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.border },
  version: { color: Colors.textSubtle, fontSize: 11, textAlign: 'center' },
});
