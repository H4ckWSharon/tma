import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Clipboard from 'expo-clipboard';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { PillBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { DashboardSkeleton } from '@/components/Shimmer';
import { materialApi } from '@/services/api';
import { downloadAndShareMaterial } from '@/services/mediaTransfer';
import { Colors, Radius } from '@/theme/tokens';

export default function MaterialViewerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resource, setResource] = useState<{
    url: string | null;
    contentText?: string;
    title: string;
    mimeType?: string;
    type: string;
  } | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadPct, setDownloadPct] = useState(0);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await materialApi.getDownloadUrl(id);
      setResource(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to load study material.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleOpenExternal = async () => {
    if (!resource?.url) return;
    try {
      await WebBrowser.openBrowserAsync(resource.url, {
        toolbarColor: Colors.bg,
        controlsColor: Colors.cyan,
      });
    } catch (err: any) {
      Alert.alert('PDF Viewer', err?.message || 'Could not open document viewer.');
    }
  };

  const handleDownload = async () => {
    if (!resource?.url) return;
    setDownloading(true);
    setDownloadPct(5);
    try {
      const ext =
        resource.mimeType?.includes('pdf') || resource.type === 'pdf'
          ? 'pdf'
          : resource.mimeType?.includes('png')
          ? 'png'
          : 'pdf';
      await downloadAndShareMaterial(
        resource.url,
        `${resource.title}.${ext}`,
        (pct) => setDownloadPct(pct)
      );
    } catch (err: any) {
      Alert.alert('Download Failed', err?.message || 'Could not download file.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyText = async () => {
    if (!resource?.contentText) return;
    await Clipboard.setStringAsync(resource.contentText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ScreenWrapper>
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.text} />
        </Pressable>
        <Text numberOfLines={1} style={styles.navTitle}>
          Study Material
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {loading ? (
          <DashboardSkeleton />
        ) : error || !resource ? (
          <EmptyState
            icon={<FileText size={28} color={Colors.danger} />}
            title="Unable to Load Material"
            subtitle={error || 'The requested document could not be fetched.'}
            actionLabel="Retry"
            onAction={load}
          />
        ) : (
          <>
            <AnimatedCard style={styles.headerCard}>
              <View style={styles.iconBox}>
                <FileText size={26} color={Colors.cyan} />
              </View>
              <PillBadge label={resource.type.toUpperCase()} color={Colors.primaryLight} />
              <Text style={styles.title}>{resource.title}</Text>
              <Text style={styles.subtitle}>
                {resource.url
                  ? 'Signed cloud document ready for viewing or offline download.'
                  : 'Instructor class notes & study reference.'}
              </Text>

              {resource.url ? (
                <View style={styles.btnStack}>
                  <AnimatedButton
                    title="Open Document / PDF Viewer"
                    variant="cyan"
                    icon={<ExternalLink size={16} color={Colors.textDark} />}
                    onPress={handleOpenExternal}
                  />
                  <AnimatedButton
                    title={downloading ? `Downloading ${downloadPct}%...` : 'Download & Save / Share'}
                    variant="outline"
                    loading={downloading}
                    icon={<Download size={16} color={Colors.text} />}
                    onPress={handleDownload}
                  />
                  {downloading && (
                    <View style={{ marginTop: 4 }}>
                      <ProgressBar progress={downloadPct} height={7} />
                    </View>
                  )}
                </View>
              ) : null}
            </AnimatedCard>

            {resource.contentText ? (
              <AnimatedCard delay={70} style={styles.notesCard}>
                <View style={styles.notesHeader}>
                  <Text style={styles.notesTitle}>Study Notes & Reference</Text>
                  <Pressable onPress={handleCopyText} style={styles.copyBtn}>
                    {copied ? (
                      <Check size={14} color={Colors.completed} />
                    ) : (
                      <Copy size={14} color={Colors.cyan} />
                    )}
                    <Text
                      style={[
                        styles.copyText,
                        copied && { color: Colors.completed },
                      ]}
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </Text>
                  </Pressable>
                </View>
                <Text selectable style={styles.notesBody}>
                  {resource.contentText}
                </Text>
              </AnimatedCard>
            ) : null}
          </>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 48,
    gap: 16,
  },
  headerCard: {
    alignItems: 'center',
    gap: 10,
    padding: 20,
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: 'rgba(8,189,189,0.14)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  btnStack: {
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  notesCard: {
    gap: 12,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  notesTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  copyText: {
    color: Colors.cyan,
    fontSize: 11,
    fontWeight: '700',
  },
  notesBody: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
});
