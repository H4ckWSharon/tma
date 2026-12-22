import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated as RNAnimated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  FileText,
  HelpCircle,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { LessonStatusBadge, PillBadge } from '@/components/StatusBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { DashboardSkeleton } from '@/components/Shimmer';
import { analyticsApi, videoApi } from '@/services/api';
import { useAuth } from '@/store/AuthContext';
import { LessonStatus, VideoDetailResponse } from '@/types';
import { Colors, Radius } from '@/theme/tokens';
import { formatDuration, formatFileSize } from '@/utils/format';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function LessonPlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const videoViewRef = useRef<VideoView | null>(null);

  const [detail, setDetail] = useState<VideoDetailResponse | null>(null);
  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [streamError, setStreamError] = useState<string | null>(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playerStatus, setPlayerStatus] = useState<string>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPos, setBufferedPos] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(1); // 1x default
  const [controlsVisible, setControlsVisible] = useState(true);
  const [seekBarWidth, setSeekBarWidth] = useState(1);
  const [liveStatus, setLiveStatus] = useState<LessonStatus>('not_started');
  const [resumedNotice, setResumedNotice] = useState<string | null>(null);

  const resumedOnceRef = useRef(false);
  const totalWatchedRef = useRef(0);
  const lastSyncTimeRef = useRef(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watermarkAnim = useRef(new RNAnimated.Value(0)).current;

  const loadLesson = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setStreamError(null);
    resumedOnceRef.current = false;

    try {
      const [meta, stream] = await Promise.all([
        videoApi.detail(id),
        videoApi.streamUrl(id),
      ]);
      setDetail(meta);
      setStreamUrl(stream.videoUrl);

      if (meta.progress) {
        totalWatchedRef.current = meta.progress.watchDuration || 0;
        setLiveStatus(meta.progress.status);
      }
      const knownDur = meta.video.duration || stream.duration || 0;
      if (knownDur > 0) setDuration(knownDur);
    } catch (err: any) {
      setStreamError(err?.message || 'Unable to load signed video stream.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  // Subtle floating watermark animation
  useEffect(() => {
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(watermarkAnim, {
          toValue: 1,
          duration: 12000,
          useNativeDriver: true,
        }),
        RNAnimated.timing(watermarkAnim, {
          toValue: 0,
          duration: 12000,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [watermarkAnim]);

  const player = useVideoPlayer(
    streamUrl
      ? {
          uri: streamUrl,
          metadata: {
            title: detail?.video.title || 'TMA Lesson',
            artist:
              typeof detail?.video.teacherId === 'object'
                ? detail.video.teacherId?.name
                : 'Tech Meridian Academy',
          },
        }
      : null,
    (p) => {
      p.timeUpdateEventInterval = 0.5;
      p.keepScreenOnWhilePlaying = true;
      p.preservesPitch = true;
    }
  );

  const syncProgress = useCallback(
    async (pos: number, dur: number, forceComplete = false) => {
      if (!id) return;
      const effectiveDur = dur > 0 ? dur : duration;
      const pct = forceComplete
        ? 100
        : effectiveDur > 0
        ? Math.min(100, Math.round((pos / effectiveDur) * 100))
        : 0;

      if (pct >= 90) setLiveStatus('completed');
      else if (pct > 0) setLiveStatus('in_progress');

      totalWatchedRef.current = Math.max(totalWatchedRef.current, Math.round(pos));

      try {
        await analyticsApi.updateWatchTime({
          videoId: id,
          watchDuration: totalWatchedRef.current,
          completionPercentage: pct,
          lastPositionSeconds: Math.round(pos),
        });
      } catch {
        // Silent retry on next interval if temporarily offline
      }
    },
    [id, duration]
  );

  useEventListener(player, 'playingChange', ({ isPlaying: playing }) => {
    setIsPlaying(playing);
    if (!playing && player.currentTime > 0) {
      syncProgress(player.currentTime, player.duration);
    }
  });

  useEventListener(player, 'statusChange', ({ status, error }) => {
    setPlayerStatus(status);
    if (status === 'error') {
      setStreamError(error?.message || 'Video playback failed. Tap Retry to refresh stream URL.');
    }
    if (status === 'readyToPlay') {
      const d = player.duration || duration;
      if (d > 0) setDuration(d);
      if (!resumedOnceRef.current) {
        resumedOnceRef.current = true;
        const resumePos = detail?.progress?.lastPositionSeconds || 0;
        if (resumePos > 5 && (!d || resumePos < d - 5)) {
          player.currentTime = resumePos;
          setCurrentTime(resumePos);
          setResumedNotice(`Resumed from ${formatDuration(resumePos)}`);
          setTimeout(() => setResumedNotice(null), 3500);
        }
      }
    }
  });

  useEventListener(player, 'timeUpdate', (payload) => {
    const t = payload.currentTime || 0;
    const d = player.duration || duration;
    setCurrentTime(t);
    setBufferedPos(payload.bufferedPosition || 0);
    if (d > 0 && d !== duration) setDuration(d);

    const now = Date.now();
    if (now - lastSyncTimeRef.current >= 10000) {
      lastSyncTimeRef.current = now;
      syncProgress(t, d);
    }
  });

  useEventListener(player, 'playToEnd', () => {
    const d = player.duration || duration;
    setIsPlaying(false);
    syncProgress(d, d, true);
  });

  // Auto-hide controls while playing
  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (isPlaying) {
      hideTimerRef.current = setTimeout(() => {
        setControlsVisible(false);
      }, 3500);
    }
  }, [isPlaying]);

  useEffect(() => {
    scheduleHideControls();
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [isPlaying, controlsVisible, scheduleHideControls]);

  // Sync on unmount
  useEffect(() => {
    return () => {
      if (player && player.currentTime > 0) {
        syncProgress(player.currentTime, player.duration);
      }
    };
  }, [player, syncProgress]);

  const togglePlay = () => {
    if (!player || !streamUrl) return;
    Haptics.selectionAsync().catch(() => {});
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
    setControlsVisible(true);
  };

  const seekRelative = (delta: number) => {
    if (!player || !streamUrl) return;
    Haptics.selectionAsync().catch(() => {});
    const target = Math.max(0, Math.min(duration || 99999, currentTime + delta));
    player.currentTime = target;
    setCurrentTime(target);
    setControlsVisible(true);
  };

  const cycleSpeed = () => {
    if (!player) return;
    Haptics.selectionAsync().catch(() => {});
    const next = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(next);
    player.playbackRate = SPEEDS[next];
    setControlsVisible(true);
  };

  const toggleMute = () => {
    if (!player) return;
    const next = !muted;
    player.muted = next;
    setMuted(next);
  };

  const handleSeekBarPress = (locationX: number) => {
    if (!player || duration <= 0) return;
    const ratio = Math.max(0, Math.min(1, locationX / Math.max(1, seekBarWidth)));
    const nextSec = ratio * duration;
    player.currentTime = nextSec;
    setCurrentTime(nextSec);
    setControlsVisible(true);
  };

  const progressPct =
    duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;
  const bufferedPct =
    duration > 0 && bufferedPos > 0
      ? Math.min(100, Math.round((bufferedPos / duration) * 100))
      : 0;

  const teacherName =
    detail?.video && typeof detail.video.teacherId === 'object'
      ? detail.video.teacherId?.name
      : 'TMA Instructor';

  const watermarkTranslate = watermarkAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 130],
  });

  return (
    <ScreenWrapper>
      {/* Top Header */}
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.text} />
        </Pressable>
        <Text numberOfLines={1} style={styles.navTitle}>
          {detail?.course?.title || 'Recorded Class'}
        </Text>
        <LessonStatusBadge status={liveStatus} />
      </View>

      {loading ? (
        <View style={{ paddingHorizontal: 18 }}>
          <DashboardSkeleton />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* 16:9 Secure S3 Video Player */}
          <View style={styles.playerWrap}>
            {streamUrl ? (
              <VideoView
                ref={videoViewRef}
                player={player}
                nativeControls={false}
                contentFit="contain"
                allowsPictureInPicture
                fullscreenOptions={{ enable: true, orientation: 'landscape' }}
                style={StyleSheet.absoluteFill}
              />
            ) : null}

            {/* Floating Student Watermark */}
            {user && !streamError && (
              <RNAnimated.View
                pointerEvents="none"
                style={[
                  styles.watermark,
                  { transform: [{ translateX: watermarkTranslate }] },
                ]}
              >
                <Text style={styles.watermarkText}>
                  TMA • {user.name} ({user.tokenCode})
                </Text>
              </RNAnimated.View>
            )}

            {/* Resumed Notice */}
            {resumedNotice && (
              <View pointerEvents="none" style={styles.resumedToast}>
                <Text style={styles.resumedText}>{resumedNotice}</Text>
              </View>
            )}

            {/* Tap target to toggle custom overlay controls */}
            <Pressable
              onPress={() => setControlsVisible((v) => !v)}
              style={StyleSheet.absoluteFill}
            >
              {streamError ? (
                <View style={styles.errorOverlay}>
                  <AlertTriangle size={28} color={Colors.danger} />
                  <Text style={styles.errorOverlayText}>{streamError}</Text>
                  <AnimatedButton
                    title="Retry Stream"
                    size="sm"
                    variant="cyan"
                    onPress={loadLesson}
                  />
                </View>
              ) : playerStatus === 'loading' && !isPlaying ? (
                <View style={styles.loadingOverlay}>
                  <ActivityIndicator size="large" color={Colors.cyan} />
                  <Text style={styles.loadingText}>Buffering secure HD stream...</Text>
                </View>
              ) : null}

              {controlsVisible && !streamError && (
                <View style={styles.controlsOverlay}>
                  {/* Top Bar */}
                  <View style={styles.ctrlTop}>
                    <Pressable onPress={cycleSpeed} style={styles.ctrlChip}>
                      <Text style={styles.ctrlChipText}>{SPEEDS[speedIdx]}x</Text>
                    </Pressable>
                    <View style={styles.ctrlTopRight}>
                      <Pressable onPress={toggleMute} style={styles.ctrlIconBtn}>
                        {muted ? (
                          <VolumeX size={17} color={Colors.text} />
                        ) : (
                          <Volume2 size={17} color={Colors.text} />
                        )}
                      </Pressable>
                      <Pressable
                        onPress={() => videoViewRef.current?.enterFullscreen().catch(() => {})}
                        style={styles.ctrlIconBtn}
                      >
                        <Maximize2 size={17} color={Colors.text} />
                      </Pressable>
                    </View>
                  </View>

                  {/* Center Transport */}
                  <View style={styles.ctrlCenter}>
                    <Pressable onPress={() => seekRelative(-10)} style={styles.seekBtn}>
                      <RotateCcw size={22} color={Colors.text} />
                      <Text style={styles.seekLabel}>10s</Text>
                    </Pressable>

                    <Pressable onPress={togglePlay} style={styles.playPauseBtn}>
                      {isPlaying ? (
                        <Pause size={26} color={Colors.textDark} fill={Colors.textDark} />
                      ) : (
                        <Play size={26} color={Colors.textDark} fill={Colors.textDark} />
                      )}
                    </Pressable>

                    <Pressable onPress={() => seekRelative(10)} style={styles.seekBtn}>
                      <RotateCw size={22} color={Colors.text} />
                      <Text style={styles.seekLabel}>10s</Text>
                    </Pressable>
                  </View>

                  {/* Bottom Interactive Scrubber */}
                  <View style={styles.ctrlBottom}>
                    <Text style={styles.timeText}>{formatDuration(currentTime)}</Text>
                    <Pressable
                      onLayout={(e) => setSeekBarWidth(e.nativeEvent.layout.width)}
                      onPress={(e) => handleSeekBarPress(e.nativeEvent.locationX)}
                      style={styles.scrubberHit}
                    >
                      <View style={styles.scrubberTrack}>
                        <View
                          style={[styles.scrubberBuffered, { width: `${bufferedPct}%` }]}
                        />
                        <View style={[styles.scrubberFill, { width: `${progressPct}%` }]} />
                      </View>
                    </Pressable>
                    <Text style={styles.timeText}>{formatDuration(duration)}</Text>
                  </View>
                </View>
              )}
            </Pressable>
          </View>

          <View style={styles.body}>
            {/* Lesson Metadata */}
            <AnimatedCard style={{ gap: 10 }}>
              <View style={styles.metaTop}>
                <PillBadge label={`${progressPct}% Watched`} color={Colors.cyan} />
                {detail?.video.requireQuizToComplete ? (
                  <PillBadge label="Quiz Required" color={Colors.primaryLight} />
                ) : null}
              </View>
              <Text style={styles.lessonTitle}>
                {detail?.video.title || 'Recorded Class'}
              </Text>
              <View style={styles.teacherRow}>
                <User size={14} color={Colors.cyan} />
                <Text style={styles.teacherText}>{teacherName}</Text>
                {duration > 0 ? (
                  <Text style={styles.teacherText}>• {formatDuration(duration)}</Text>
                ) : null}
              </View>
              {detail?.video.description ? (
                <Text style={styles.lessonDesc}>{detail.video.description}</Text>
              ) : null}
              <ProgressBar
                progress={
                  liveStatus === 'completed'
                    ? 100
                    : Math.max(progressPct, detail?.progress?.completionPercentage || 0)
                }
                height={6}
              />
            </AnimatedCard>

            {/* Post-Lesson Quiz CTA: TEST YOUR KNOWLEDGE */}
            {detail?.quiz ? (
              <AnimatedCard
                delay={60}
                highlight="rgba(124,58,237,0.48)"
                style={styles.quizCard}
              >
                <View style={styles.quizHeader}>
                  <View style={styles.quizIcon}>
                    <HelpCircle size={22} color={Colors.primaryLight} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.quizEyebrow}>TEST YOUR KNOWLEDGE</Text>
                    <Text style={styles.quizTitle}>{detail.quiz.title}</Text>
                    <Text style={styles.quizMeta}>
                      {detail.quiz.questionCount} MCQs • Pass mark {detail.quiz.passPercentage}%
                    </Text>
                  </View>
                </View>
                <AnimatedButton
                  title="Start Lesson Quiz"
                  variant="primary"
                  icon={<CheckCircle2 size={16} color={Colors.text} />}
                  onPress={() => router.push(`/quiz/${detail.quiz!._id}`)}
                />
              </AnimatedCard>
            ) : null}

            {/* Associated Lesson Resources (Notes, PDF, Important Questions, Practical Guide) */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Lesson Resources & Study Guides ({detail?.materials?.length || 0})
              </Text>
              {(detail?.materials?.length ?? 0) === 0 ? (
                <AnimatedCard style={styles.emptyResCard}>
                  <FileText size={18} color={Colors.textMuted} />
                  <Text style={styles.emptyResText}>
                    No PDFs or notes attached directly to this lesson. Check Course Study Materials for general guides.
                  </Text>
                </AnimatedCard>
              ) : (
                detail!.materials.map((mat, idx) => (
                  <AnimatedCard
                    key={mat._id}
                    delay={idx * 45}
                    onPress={() => router.push(`/material/${mat._id}`)}
                    style={styles.resRow}
                  >
                    <View style={styles.resIcon}>
                      <FileText size={19} color={Colors.cyan} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <PillBadge label={mat.type.toUpperCase()} color={Colors.primaryLight} />
                      <Text style={styles.resTitle}>{mat.title}</Text>
                      {mat.sizeBytes ? (
                        <Text style={styles.resMeta}>{formatFileSize(mat.sizeBytes)}</Text>
                      ) : null}
                    </View>
                    <ChevronRight size={18} color={Colors.textMuted} />
                  </AnimatedCard>
                ))
              )}
            </View>
          </View>
        </ScrollView>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    flex: 1,
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  scroll: {
    paddingBottom: 48,
  },
  playerWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    position: 'relative',
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    top: 44,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.32)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  watermarkText: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 10,
    fontWeight: '700',
  },
  resumedToast: {
    position: 'absolute',
    top: 12,
    alignSelf: 'center',
    backgroundColor: 'rgba(8, 189, 189, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  resumedText: {
    color: Colors.textDark,
    fontSize: 11,
    fontWeight: '800',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,7,26,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,7,26,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  errorOverlayText: {
    color: '#FCA5A5',
    fontSize: 12,
    textAlign: 'center',
  },
  controlsOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,7,26,0.45)',
    justifyContent: 'space-between',
    padding: 12,
  },
  ctrlTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctrlChip: {
    backgroundColor: 'rgba(12,15,36,0.8)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  ctrlChipText: {
    color: Colors.cyan,
    fontSize: 12,
    fontWeight: '800',
  },
  ctrlTopRight: {
    flexDirection: 'row',
    gap: 8,
  },
  ctrlIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(12,15,36,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  seekBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  seekLabel: {
    color: Colors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  playPauseBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  timeText: {
    color: Colors.text,
    fontSize: 11,
    fontWeight: '700',
    minWidth: 38,
    textAlign: 'center',
  },
  scrubberHit: {
    flex: 1,
    paddingVertical: 10,
  },
  scrubberTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
    position: 'relative',
  },
  scrubberBuffered: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  scrubberFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: Colors.cyan,
  },
  body: {
    padding: 18,
    gap: 18,
  },
  metaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  lessonTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  teacherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  teacherText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  lessonDesc: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  quizCard: {
    gap: 14,
    backgroundColor: '#131336',
  },
  quizHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quizIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(124,58,237,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizEyebrow: {
    color: Colors.cyan,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  quizTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  quizMeta: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  emptyResCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emptyResText: {
    color: Colors.textMuted,
    fontSize: 12,
    flex: 1,
    lineHeight: 18,
  },
  resRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  resIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(8,189,189,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  resMeta: {
    color: Colors.textMuted,
    fontSize: 11,
  },
});
