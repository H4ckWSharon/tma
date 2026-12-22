import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  Timer,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { PillBadge } from '@/components/StatusBadge';
import { EmptyState } from '@/components/EmptyState';
import { DashboardSkeleton } from '@/components/Shimmer';
import { assessmentApi, quizApi } from '@/services/api';
import { AssessmentSummary, QuizSummary } from '@/types';
import { Colors, Radius } from '@/theme/tokens';

export default function StudentAssessmentsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<'exams' | 'quizzes'>('exams');
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [assm, qz] = await Promise.all([
        assessmentApi.list(),
        quizApi.list(),
      ]);
      setAssessments(assm);
      setQuizzes(qz);
    } catch {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <Text style={styles.title}>Assessments</Text>
        <Text style={styles.sub}>
          Timed module examinations & post-lesson knowledge checks
        </Text>

        <View style={styles.tabs}>
          <Pressable
            onPress={() => setTab('exams')}
            style={[styles.tabBtn, tab === 'exams' && styles.tabActive]}
          >
            <Timer size={14} color={tab === 'exams' ? Colors.textDark : Colors.textSecondary} />
            <Text style={[styles.tabText, tab === 'exams' && { color: Colors.textDark }]}>
              Module Tests ({assessments.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('quizzes')}
            style={[styles.tabBtn, tab === 'quizzes' && styles.tabActive]}
          >
            <HelpCircle size={14} color={tab === 'quizzes' ? Colors.textDark : Colors.textSecondary} />
            <Text style={[styles.tabText, tab === 'quizzes' && { color: Colors.textDark }]}>
              Class Quizzes ({quizzes.length})
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            tintColor={Colors.cyan}
          />
        }
      >
        {loading ? (
          <DashboardSkeleton />
        ) : tab === 'exams' ? (
          assessments.length === 0 ? (
            <EmptyState
              icon={<Award size={28} color={Colors.primaryLight} />}
              title="No Module Tests Available"
              subtitle="Your instructor will publish timed module assessments as you progress through the curriculum."
            />
          ) : (
            assessments.map((exam, idx) => {
              const courseTitle =
                typeof exam.courseId === 'object' ? exam.courseId?.title : 'Course Exam';
              const moduleTitle =
                exam.moduleId && typeof exam.moduleId === 'object'
                  ? exam.moduleId.title
                  : null;

              return (
                <AnimatedCard
                  key={exam._id}
                  delay={idx * 50}
                  onPress={() => router.push(`/module-test/${exam._id}`)}
                  style={styles.card}
                >
                  <View style={styles.topRow}>
                    <PillBadge label={courseTitle} color={Colors.primaryLight} />
                    {exam.stats ? (
                      <PillBadge
                        label={
                          exam.stats.passed
                            ? `Passed • ${exam.stats.bestPercentage}%`
                            : `Best • ${exam.stats.bestPercentage}%`
                        }
                        color={exam.stats.passed ? Colors.completed : Colors.inProgress}
                      />
                    ) : (
                      <PillBadge label="New" color={Colors.cyan} />
                    )}
                  </View>

                  <Text style={styles.cardTitle}>{exam.title}</Text>
                  {moduleTitle ? (
                    <Text style={styles.moduleTag}>{moduleTitle}</Text>
                  ) : null}
                  {exam.description ? (
                    <Text numberOfLines={2} style={styles.desc}>
                      {exam.description}
                    </Text>
                  ) : null}

                  <View style={styles.metaStrip}>
                    <View style={styles.metaItem}>
                      <HelpCircle size={13} color={Colors.cyan} />
                      <Text style={styles.metaLabel}>{exam.questionCount} MCQs</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Clock size={13} color={Colors.inProgress} />
                      <Text style={styles.metaLabel}>{exam.durationMinutes} min timer</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <CheckCircle2 size={13} color={Colors.completed} />
                      <Text style={styles.metaLabel}>Pass {exam.passPercentage}%</Text>
                    </View>
                  </View>
                </AnimatedCard>
              );
            })
          )
        ) : quizzes.length === 0 ? (
          <EmptyState
            icon={<HelpCircle size={28} color={Colors.cyan} />}
            title="No Lesson Quizzes Yet"
            subtitle="Lesson quizzes appear here and directly below each recorded class."
          />
        ) : (
          quizzes.map((qz, idx) => {
            const lessonTitle =
              typeof qz.videoId === 'object' ? qz.videoId?.title : 'Recorded Lesson';
            return (
              <AnimatedCard
                key={qz._id}
                delay={idx * 45}
                onPress={() => router.push(`/quiz/${qz._id}`)}
                style={styles.quizRow}
              >
                <View style={styles.quizIcon}>
                  <Play size={17} color={Colors.cyan} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.cardTitle}>{qz.title}</Text>
                  <Text numberOfLines={1} style={styles.desc}>
                    Lesson: {lessonTitle} • {qz.questionCount} Questions
                  </Text>
                </View>
                <PillBadge
                  label={
                    qz.bestAttempt
                      ? `${qz.bestAttempt.percentage}%`
                      : 'Take Quiz'
                  }
                  color={
                    qz.bestAttempt?.passed
                      ? Colors.completed
                      : qz.bestAttempt
                      ? Colors.inProgress
                      : Colors.cyan
                  }
                />
              </AnimatedCard>
            );
          })
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 4,
  },
  title: {
    color: Colors.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  sub: {
    color: Colors.textMuted,
    fontSize: 13,
    marginBottom: 10,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabActive: {
    backgroundColor: Colors.cyan,
    borderColor: Colors.cyan,
  },
  tabText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  scroll: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 112,
    gap: 14,
  },
  card: {
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  moduleTag: {
    color: Colors.cyan,
    fontSize: 12,
    fontWeight: '600',
  },
  desc: {
    color: Colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  quizRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quizIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(8,189,189,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
