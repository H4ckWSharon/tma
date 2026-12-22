import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, {
  FadeInRight,
  FadeOutLeft,
  useReducedMotion,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid,
  History,
  Play,
  Send,
  X,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { OptionButton } from '@/components/OptionButton';
import { QuizResultView } from '@/components/QuizResultView';
import { ProgressBar } from '@/components/ProgressBar';
import { PillBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { DashboardSkeleton } from '@/components/Shimmer';
import { assessmentApi } from '@/services/api';
import { AssessmentSession, AssessmentSummary, QuizSubmitResult } from '@/types';
import { Colors, Radius } from '@/theme/tokens';
import { formatDuration, formatRelativeDate } from '@/utils/format';

export default function ModuleAssessmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const reduced = useReducedMotion();

  const [meta, setMeta] = useState<AssessmentSummary | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [starting, setStarting] = useState(false);
  const [session, setSession] = useState<AssessmentSession | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [remainingSec, setRemainingSec] = useState<number>(0);

  const [showSummary, setShowSummary] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  const autoSubmittedRef = useRef(false);
  const answersRef = useRef<Record<number, number>>({});
  answersRef.current = answers;

  const loadMeta = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [all, hist] = await Promise.all([
        assessmentApi.list(),
        assessmentApi.history(id),
      ]);
      const found = all.find((a) => a._id === id) || null;
      setMeta(found);
      setHistory(hist);
    } catch (err: any) {
      setError(err?.message || 'Unable to load module assessment.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const submitSession = useCallback(
    async (autoSubmitted = false) => {
      if (!session || !id || submitting) return;
      setSubmitting(true);
      setShowSummary(false);
      try {
        const ordered = session.questions.map((_, idx) =>
          answersRef.current[idx] !== undefined ? answersRef.current[idx] : -1
        );
        const res = await assessmentApi.submit(id, {
          attemptId: session.attemptId,
          answers: ordered,
          autoSubmitted,
        });
        Haptics.notificationAsync(
          res.passed
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        ).catch(() => {});
        setResult(res);
        setSession(null);
        assessmentApi.history(id).then(setHistory).catch(() => {});
      } catch (err: any) {
        Alert.alert('Submission Failed', err?.message || 'Could not submit assessment.');
      } finally {
        setSubmitting(false);
      }
    },
    [session, id, submitting]
  );

  // Server-anchored countdown timer using expiresAt
  useEffect(() => {
    if (!session || result) return;
    const expiryMs = new Date(session.expiresAt).getTime();

    const tick = () => {
      const left = Math.max(0, Math.floor((expiryMs - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        submitSession(true);
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [session, result, submitSession]);

  const handleStart = async () => {
    if (!id) return;
    setStarting(true);
    autoSubmittedRef.current = false;
    try {
      const s = await assessmentApi.start(id);
      setAnswers({});
      setFlagged({});
      setCurrentIdx(0);
      setResult(null);
      setSession(s);
    } catch (err: any) {
      Alert.alert('Cannot Start Exam', err?.message || 'Unable to start assessment session.');
    } finally {
      setStarting(false);
    }
  };

  const toggleFlag = (idx: number) => {
    Haptics.selectionAsync().catch(() => {});
    setFlagged((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const total = session?.questions?.length || 0;
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;
  const currentQ = session?.questions?.[currentIdx];
  const lowTime = remainingSec > 0 && remainingSec <= 120;

  return (
    <ScreenWrapper accentOrb={Colors.primary}>
      {/* Top Bar */}
      <View style={styles.navBar}>
        <Pressable
          onPress={() => {
            if (session && !result) {
              Alert.alert(
                'Exam In Progress',
                'Your server timer keeps running if you leave. Submit now or stay?',
                [
                  { text: 'Stay', style: 'cancel' },
                  { text: 'Exit', style: 'destructive', onPress: () => router.back() },
                ]
              );
            } else {
              router.back();
            }
          }}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={Colors.text} />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.navEyebrow}>
            {session ? session.moduleTitle || 'MODULE ASSESSMENT' : 'TIMED EXAMINATION'}
          </Text>
          <Text numberOfLines={1} style={styles.navTitle}>
            {session?.title || meta?.title || 'Module Assessment'}
          </Text>
        </View>

        {session ? (
          <View
            style={[
              styles.timerBadge,
              lowTime && { borderColor: Colors.danger, backgroundColor: Colors.dangerBg },
            ]}
          >
            <Clock size={13} color={lowTime ? Colors.danger : Colors.cyan} />
            <Text style={[styles.timerText, lowTime && { color: Colors.danger }]}>
              {formatDuration(remainingSec)}
            </Text>
          </View>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <EmptyState
            icon={<AlertTriangle size={28} color={Colors.danger} />}
            title="Could Not Load Assessment"
            subtitle={error}
            actionLabel="Retry"
            onAction={loadMeta}
          />
        ) : result ? (
          <View style={{ gap: 16 }}>
            <QuizResultView result={result} title={meta?.title || 'Module Assessment'} />
            <View style={styles.rowGap}>
              <AnimatedButton
                title="View History"
                variant="outline"
                onPress={() => setResult(null)}
                style={{ flex: 1 }}
              />
              <AnimatedButton
                title="Done"
                variant="cyan"
                onPress={() => router.back()}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : !session ? (
          /* Pre-start Instructions & Attempt History */
          <View style={{ gap: 16 }}>
            <AnimatedCard style={styles.introCard}>
              <View style={styles.awardCircle}>
                <Award size={30} color={Colors.primaryLight} />
              </View>
              <Text style={styles.introTitle}>
                {meta?.title || 'Module Assessment'}
              </Text>
              {meta?.description ? (
                <Text style={styles.introDesc}>{meta.description}</Text>
              ) : null}

              <View style={styles.specGrid}>
                <View style={styles.specBox}>
                  <Text style={styles.specVal}>{meta?.questionCount ?? '—'}</Text>
                  <Text style={styles.specLbl}>Questions</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specVal}>{meta?.durationMinutes ?? 20} min</Text>
                  <Text style={styles.specLbl}>Timer</Text>
                </View>
                <View style={styles.specBox}>
                  <Text style={styles.specVal}>{meta?.passPercentage ?? 60}%</Text>
                  <Text style={styles.specLbl}>Pass Mark</Text>
                </View>
              </View>

              <View style={styles.rulesBox}>
                <Text style={styles.rulesTitle}>Examination Rules</Text>
                <Text style={styles.ruleItem}>
                  • The timer is enforced by the server and begins immediately on Start.
                </Text>
                <Text style={styles.ruleItem}>
                  • Answers auto-submit automatically when time expires.
                </Text>
                <Text style={styles.ruleItem}>
                  • Use Mark for Review to flag questions before final submission.
                </Text>
                <Text style={styles.ruleItem}>
                  • Answer keys and explanations are revealed only after grading.
                </Text>
              </View>

              <AnimatedButton
                title={starting ? 'Starting Session...' : 'Start Assessment'}
                variant="primary"
                size="lg"
                loading={starting}
                icon={<Play size={16} color={Colors.text} fill={Colors.text} />}
                onPress={handleStart}
              />
            </AnimatedCard>

            <AnimatedCard style={{ gap: 10 }}>
              <View style={styles.rowStart}>
                <History size={16} color={Colors.cyan} />
                <Text style={styles.historyTitle}>Attempt History ({history.length})</Text>
              </View>
              {history.length === 0 ? (
                <Text style={styles.noHistory}>
                  No previous attempts recorded for this assessment.
                </Text>
              ) : (
                history.map((att) => (
                  <View key={att._id} style={styles.historyRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyScore}>
                        {att.score} / {att.totalQuestions} correct
                        {att.autoSubmitted ? ' (Auto)' : ''}
                      </Text>
                      <Text style={styles.historyDate}>
                        {formatRelativeDate(att.submittedAt || att.createdAt)}
                      </Text>
                    </View>
                    <PillBadge
                      label={`${att.percentage}% ${att.passed ? 'Passed' : 'Failed'}`}
                      color={att.passed ? Colors.completed : Colors.danger}
                    />
                  </View>
                ))
              )}
            </AnimatedCard>
          </View>
        ) : (
          /* Active Timed Exam Session */
          <View style={{ gap: 16 }}>
            <AnimatedCard style={{ gap: 10 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.qCounter}>
                  Question {currentIdx + 1} of {total}
                </Text>
                <Pressable onPress={() => setShowSummary(true)} style={styles.gridBtn}>
                  <Grid size={14} color={Colors.cyan} />
                  <Text style={styles.gridBtnText}>Navigator</Text>
                </Pressable>
              </View>
              <ProgressBar
                progress={total > 0 ? Math.round((answeredCount / total) * 100) : 0}
                height={6}
              />
              <View style={styles.legendRow}>
                <Text style={styles.legendItem}>
                  <Text style={{ color: Colors.completed }}>● </Text>
                  {answeredCount} Answered
                </Text>
                <Text style={styles.legendItem}>
                  <Text style={{ color: Colors.inProgress }}>● </Text>
                  {flaggedCount} Review
                </Text>
                <Text style={styles.legendItem}>
                  <Text style={{ color: Colors.notStarted }}>● </Text>
                  {total - answeredCount} Unanswered
                </Text>
              </View>
            </AnimatedCard>

            {currentQ && (
              <Animated.View
                key={`mq-${currentIdx}`}
                entering={reduced ? undefined : FadeInRight.duration(200)}
                exiting={reduced ? undefined : FadeOutLeft.duration(140)}
                style={{ gap: 12 }}
              >
                <AnimatedCard style={styles.questionCard}>
                  <View style={styles.rowBetween}>
                    <PillBadge label={`Q${currentIdx + 1}`} color={Colors.primaryLight} />
                    <Pressable
                      onPress={() => toggleFlag(currentIdx)}
                      style={[
                        styles.flagBtn,
                        flagged[currentIdx] && styles.flagBtnActive,
                      ]}
                    >
                      <Flag
                        size={13}
                        color={flagged[currentIdx] ? Colors.textDark : Colors.inProgress}
                      />
                      <Text
                        style={[
                          styles.flagText,
                          flagged[currentIdx] && { color: Colors.textDark },
                        ]}
                      >
                        {flagged[currentIdx] ? 'Marked' : 'Mark for Review'}
                      </Text>
                    </Pressable>
                  </View>
                  <Text style={styles.questionText}>{currentQ.prompt}</Text>
                </AnimatedCard>

                <View style={{ gap: 10 }}>
                  {currentQ.options.map((opt, oIdx) => (
                    <OptionButton
                      key={oIdx}
                      index={oIdx}
                      label={opt}
                      selected={answers[currentIdx] === oIdx}
                      onPress={() =>
                        setAnswers((prev) => ({ ...prev, [currentIdx]: oIdx }))
                      }
                    />
                  ))}
                </View>
              </Animated.View>
            )}

            <View style={styles.rowGap}>
              <AnimatedButton
                title="Prev"
                variant="outline"
                disabled={currentIdx === 0}
                icon={<ChevronLeft size={16} color={Colors.text} />}
                onPress={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                style={{ flex: 1 }}
              />
              {currentIdx < total - 1 ? (
                <AnimatedButton
                  title="Next"
                  variant="cyan"
                  icon={<ChevronRight size={16} color={Colors.textDark} />}
                  onPress={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
                  style={{ flex: 1 }}
                />
              ) : (
                <AnimatedButton
                  title="Review & Submit"
                  variant="primary"
                  icon={<Send size={15} color={Colors.text} />}
                  onPress={() => setShowSummary(true)}
                  style={{ flex: 1.2 }}
                />
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Question Navigator & Submit Summary Modal */}
      <Modal
        visible={showSummary}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSummary(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Question Navigator</Text>
              <Pressable onPress={() => setShowSummary(false)} hitSlop={10}>
                <X size={20} color={Colors.textMuted} />
              </Pressable>
            </View>

            <Text style={styles.modalSub}>
              {answeredCount} answered • {total - answeredCount} remaining • {flaggedCount} marked
              for review
            </Text>

            <ScrollView style={{ maxHeight: 280 }}>
              <View style={styles.navGrid}>
                {session?.questions.map((_, idx) => {
                  const isAns = answers[idx] !== undefined;
                  const isFlag = Boolean(flagged[idx]);
                  const isCurr = idx === currentIdx;
                  return (
                    <Pressable
                      key={idx}
                      onPress={() => {
                        setCurrentIdx(idx);
                        setShowSummary(false);
                      }}
                      style={[
                        styles.gridCell,
                        isAns && styles.gridAnswered,
                        isFlag && styles.gridFlagged,
                        isCurr && styles.gridCurrent,
                      ]}
                    >
                      <Text
                        style={[
                          styles.gridCellText,
                          isCurr && { color: Colors.textDark },
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.rowGap}>
              <AnimatedButton
                title="Keep Working"
                variant="outline"
                onPress={() => setShowSummary(false)}
                style={{ flex: 1 }}
              />
              <AnimatedButton
                title={submitting ? 'Submitting...' : 'Submit Assessment'}
                variant="primary"
                loading={submitting}
                onPress={() => submitSession(false)}
                style={{ flex: 1.3 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  navEyebrow: {
    color: Colors.primaryLight,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  navTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  timerText: {
    color: Colors.cyan,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 48,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', gap: 12 },
  introCard: { gap: 14, padding: 20, alignItems: 'stretch' },
  awardCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(124,58,237,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(124,58,237,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  introTitle: { color: Colors.text, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  introDesc: { color: Colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  specGrid: { flexDirection: 'row', gap: 10 },
  specBox: {
    flex: 1,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 2,
  },
  specVal: { color: Colors.cyan, fontSize: 18, fontWeight: '800' },
  specLbl: { color: Colors.textMuted, fontSize: 11, fontWeight: '600' },
  rulesBox: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.md,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  rulesTitle: { color: Colors.text, fontSize: 13, fontWeight: '800', marginBottom: 2 },
  ruleItem: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18 },
  historyTitle: { color: Colors.text, fontSize: 14, fontWeight: '800' },
  noHistory: { color: Colors.textMuted, fontSize: 12 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  historyScore: { color: Colors.text, fontSize: 13, fontWeight: '700' },
  historyDate: { color: Colors.textMuted, fontSize: 11, marginTop: 2 },
  qCounter: { color: Colors.text, fontSize: 13, fontWeight: '800' },
  gridBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  gridBtnText: { color: Colors.cyan, fontSize: 11, fontWeight: '700' },
  legendRow: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  legendItem: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600' },
  questionCard: { gap: 12, padding: 18, backgroundColor: '#131633' },
  flagBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
    backgroundColor: Colors.inProgressBg,
  },
  flagBtnActive: { backgroundColor: Colors.inProgress, borderColor: Colors.inProgress },
  flagText: { color: Colors.inProgress, fontSize: 11, fontWeight: '700' },
  questionText: { color: Colors.text, fontSize: 17, fontWeight: '700', lineHeight: 25 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4,6,18,0.8)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: 20,
    gap: 14,
  },
  modalTitle: { color: Colors.text, fontSize: 18, fontWeight: '800' },
  modalSub: { color: Colors.textMuted, fontSize: 12 },
  navGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingVertical: 4,
  },
  gridCell: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridAnswered: {
    backgroundColor: 'rgba(34,197,94,0.2)',
    borderColor: Colors.completed,
  },
  gridFlagged: {
    backgroundColor: 'rgba(245,158,11,0.28)',
    borderColor: Colors.inProgress,
  },
  gridCurrent: {
    backgroundColor: Colors.cyan,
    borderColor: Colors.cyan,
  },
  gridCellText: { color: Colors.text, fontSize: 14, fontWeight: '800' },
});
