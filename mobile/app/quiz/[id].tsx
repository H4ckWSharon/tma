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
import Animated, {
  FadeInRight,
  FadeOutLeft,
  useReducedMotion,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  History,
  RotateCcw,
  Send,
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
import { quizApi } from '@/services/api';
import { QuizDetail, QuizSubmitResult } from '@/types';
import { Colors, Radius } from '@/theme/tokens';
import { formatRelativeDate } from '@/utils/format';

export default function LessonQuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const reduced = useReducedMotion();

  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmitResult | null>(null);

  const loadQuiz = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await quizApi.detail(id);
      setQuiz(data);
      setAnswers({});
      setCurrentIdx(0);
      setResult(null);
    } catch (err: any) {
      setError(err?.message || 'Unable to load lesson quiz.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const selectOption = (qIdx: number, optIdx: number) => {
    setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const handleSubmit = async () => {
    if (!quiz || !id) return;
    const total = quiz.questions.length;
    const answeredCount = Object.keys(answers).length;

    const doSubmit = async () => {
      setSubmitting(true);
      try {
        const orderedAnswers = quiz.questions.map((_, idx) =>
          answers[idx] !== undefined ? answers[idx] : -1
        );
        const res = await quizApi.submit(id, orderedAnswers);
        Haptics.notificationAsync(
          res.passed
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Warning
        ).catch(() => {});
        setResult(res);
      } catch (err: any) {
        Alert.alert('Submission Failed', err?.message || 'Could not submit your quiz.');
      } finally {
        setSubmitting(false);
      }
    };

    if (answeredCount < total) {
      Alert.alert(
        'Unanswered Questions',
        `You answered ${answeredCount} of ${total} questions. Submit anyway?`,
        [
          { text: 'Review', style: 'cancel' },
          { text: 'Submit Now', onPress: doSubmit },
        ]
      );
    } else {
      await doSubmit();
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setCurrentIdx(0);
    setResult(null);
    loadQuiz();
  };

  const total = quiz?.questions?.length || 0;
  const currentQ = quiz?.questions?.[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const progressPct = total > 0 ? Math.round(((currentIdx + 1) / total) * 100) : 0;

  return (
    <ScreenWrapper>
      {/* Top Bar */}
      <View style={styles.navBar}>
        <Pressable
          onPress={() => {
            if (!result && answeredCount > 0) {
              Alert.alert('Leave Quiz?', 'Your current answers will be discarded.', [
                { text: 'Stay', style: 'cancel' },
                { text: 'Leave', style: 'destructive', onPress: () => router.back() },
              ]);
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
            TEST YOUR KNOWLEDGE
          </Text>
          <Text numberOfLines={1} style={styles.navTitle}>
            {quiz?.title || 'Lesson Quiz'}
          </Text>
        </View>
        {quiz && !result ? (
          <PillBadge label={`${answeredCount}/${total}`} color={Colors.cyan} />
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {loading ? (
          <DashboardSkeleton />
        ) : error || !quiz || total === 0 ? (
          <EmptyState
            icon={<HelpCircle size={28} color={Colors.danger} />}
            title="Quiz Unavailable"
            subtitle={error || 'This quiz does not have any published questions yet.'}
            actionLabel="Retry"
            onAction={loadQuiz}
          />
        ) : result ? (
          <View style={{ gap: 16 }}>
            <QuizResultView result={result} title={quiz.title} />
            <View style={styles.resultActions}>
              <AnimatedButton
                title="Retry Quiz"
                variant="outline"
                icon={<RotateCcw size={16} color={Colors.text} />}
                onPress={handleRetry}
                style={{ flex: 1 }}
              />
              <AnimatedButton
                title="Back to Lesson"
                variant="cyan"
                onPress={() => router.back()}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            {/* Progress Header */}
            <AnimatedCard style={{ gap: 10 }}>
              <View style={styles.rowBetween}>
                <Text style={styles.qCounter}>
                  Question {currentIdx + 1} of {total}
                </Text>
                <Text style={styles.passMark}>Pass mark: {quiz.passPercentage}%</Text>
              </View>
              <ProgressBar progress={progressPct} height={7} />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.dotStrip}
              >
                {quiz.questions.map((q, idx) => {
                  const isCurrent = idx === currentIdx;
                  const isAnswered = answers[idx] !== undefined;
                  return (
                    <Pressable
                      key={q.index ?? idx}
                      onPress={() => setCurrentIdx(idx)}
                      style={[
                        styles.qDot,
                        isAnswered && styles.qDotAnswered,
                        isCurrent && styles.qDotCurrent,
                      ]}
                    >
                      <Text
                        style={[
                          styles.qDotText,
                          isCurrent && { color: Colors.textDark },
                        ]}
                      >
                        {idx + 1}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </AnimatedCard>

            {/* Animated Question Body */}
            {currentQ && (
              <Animated.View
                key={`q-${currentIdx}`}
                entering={reduced ? undefined : FadeInRight.duration(220)}
                exiting={reduced ? undefined : FadeOutLeft.duration(160)}
                style={{ gap: 12 }}
              >
                <AnimatedCard style={styles.questionCard}>
                  <Text style={styles.questionText}>{currentQ.prompt}</Text>
                </AnimatedCard>

                <View style={{ gap: 10 }}>
                  {currentQ.options.map((opt, oIdx) => (
                    <OptionButton
                      key={oIdx}
                      index={oIdx}
                      label={opt}
                      selected={answers[currentIdx] === oIdx}
                      onPress={() => selectOption(currentIdx, oIdx)}
                    />
                  ))}
                </View>
              </Animated.View>
            )}

            {/* Navigation Footer */}
            <View style={styles.footerRow}>
              <AnimatedButton
                title="Previous"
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
                  title={submitting ? 'Grading...' : 'Submit Quiz'}
                  variant="primary"
                  loading={submitting}
                  icon={<Send size={15} color={Colors.text} />}
                  onPress={handleSubmit}
                  style={{ flex: 1 }}
                />
              )}
            </View>

            {/* Past Attempts Summary */}
            {quiz.attempts?.length > 0 && (
              <AnimatedCard style={{ gap: 8, marginTop: 6 }}>
                <View style={styles.rowStart}>
                  <History size={15} color={Colors.cyan} />
                  <Text style={styles.historyTitle}>Previous Attempts</Text>
                </View>
                {quiz.attempts.slice(0, 4).map((att) => (
                  <View key={att._id} style={styles.historyRow}>
                    <Text style={styles.historyDate}>{formatRelativeDate(att.createdAt)}</Text>
                    <Text style={styles.historyScore}>
                      {att.score}/{att.totalQuestions}
                    </Text>
                    <PillBadge
                      label={`${att.percentage}% ${att.passed ? 'Passed' : 'Retry'}`}
                      color={att.passed ? Colors.completed : Colors.danger}
                    />
                  </View>
                ))}
              </AnimatedCard>
            )}
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    color: Colors.cyan,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  navTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingBottom: 48,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowStart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qCounter: { color: Colors.text, fontSize: 13, fontWeight: '800' },
  passMark: { color: Colors.textMuted, fontSize: 12, fontWeight: '600' },
  dotStrip: { gap: 8, paddingTop: 4 },
  qDot: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qDotAnswered: {
    backgroundColor: 'rgba(34,197,94,0.2)',
    borderColor: Colors.completed,
  },
  qDotCurrent: {
    backgroundColor: Colors.cyan,
    borderColor: Colors.cyan,
  },
  qDotText: { color: Colors.text, fontSize: 12, fontWeight: '800' },
  questionCard: {
    padding: 18,
    backgroundColor: '#131633',
    borderColor: Colors.borderStrong,
  },
  questionText: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 25,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  resultActions: {
    flexDirection: 'row',
    gap: 12,
  },
  historyTitle: { color: Colors.text, fontSize: 14, fontWeight: '800' },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  historyDate: { color: Colors.textMuted, fontSize: 12, flex: 1 },
  historyScore: { color: Colors.text, fontSize: 13, fontWeight: '700', marginRight: 10 },
});
