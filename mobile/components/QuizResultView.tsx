import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { CheckCircle2, Trophy, XCircle } from 'lucide-react-native';
import { AnimatedCard } from './AnimatedCard';
import { ProgressRing } from './ProgressRing';
import { PillBadge } from './StatusBadge';
import { QuizSubmitResult } from '@/types';
import { Colors, Radius } from '@/theme/tokens';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Shared, server-graded result breakdown for lesson quizzes and module assessments.
 */
export function QuizResultView({ result, title }: { result: QuizSubmitResult; title: string }) {
  const reduced = useReducedMotion();
  const passColor = result.passed ? Colors.completed : Colors.danger;

  return (
    <View style={{ gap: 16 }}>
      <AnimatedCard style={styles.scoreCard} highlight={`${passColor}66`}>
        <Animated.View entering={reduced ? undefined : ZoomIn.springify().damping(14)}>
          <View style={[styles.trophy, { backgroundColor: `${passColor}22` }]}>
            {result.passed ? (
              <Trophy size={30} color={Colors.gold} />
            ) : (
              <XCircle size={30} color={Colors.danger} />
            )}
          </View>
        </Animated.View>
        <Text style={styles.resultHeadline}>
          {result.passed ? 'Excellent work — Passed!' : 'Keep going — Not passed yet'}
        </Text>
        <Text style={styles.resultSub}>{title}</Text>
        {result.autoSubmitted ? (
          <PillBadge label="Auto-submitted when time expired" color={Colors.inProgress} />
        ) : null}

        <ProgressRing
          progress={result.percentage}
          size={120}
          strokeWidth={11}
          label="Score"
          colorStart={result.passed ? Colors.completed : Colors.inProgress}
          colorEnd={result.passed ? Colors.cyan : Colors.danger}
        />

        <View style={styles.statRow}>
          <Stat label="Total Score" value={`${result.score}/${result.totalQuestions}`} color={Colors.text} />
          <Stat label="Correct" value={String(result.score)} color={Colors.completed} />
          <Stat label="Wrong" value={String(result.wrongCount)} color={Colors.danger} />
          <Stat label="Pass Mark" value={`${result.passPercentage}%`} color={Colors.cyan} />
        </View>
      </AnimatedCard>

      <Text style={styles.sectionTitle}>Answer Review & Explanations</Text>
      {result.breakdown.map((b, idx) => (
        <Animated.View
          key={b.questionIndex}
          entering={reduced ? undefined : FadeInDown.delay(Math.min(idx, 10) * 50).duration(320)}
          style={[
            styles.reviewCard,
            { borderColor: b.isCorrect ? 'rgba(34,197,94,0.35)' : 'rgba(239,68,68,0.35)' },
          ]}
        >
          <View style={styles.reviewHead}>
            {b.isCorrect ? (
              <CheckCircle2 size={18} color={Colors.completed} />
            ) : (
              <XCircle size={18} color={Colors.danger} />
            )}
            <Text style={styles.reviewQ}>
              Q{b.questionIndex + 1}. {b.prompt}
            </Text>
          </View>
          {b.options.map((opt, oIdx) => {
            const isCorrect = oIdx === b.correctIndex;
            const isSelected = oIdx === b.selectedIndex;
            const bg = isCorrect
              ? Colors.completedBg
              : isSelected
              ? Colors.dangerBg
              : 'transparent';
            const color = isCorrect ? Colors.completed : isSelected ? Colors.danger : Colors.textSecondary;
            return (
              <View key={oIdx} style={[styles.reviewOpt, { backgroundColor: bg }]}>
                <Text style={[styles.reviewLetter, { color }]}>{LETTERS[oIdx]}.</Text>
                <Text style={[styles.reviewOptText, { color }]}>{opt}</Text>
                {isSelected ? <Text style={[styles.yourAnswer, { color }]}>Your answer</Text> : null}
              </View>
            );
          })}
          {b.selectedIndex < 0 ? <Text style={styles.unanswered}>Not answered</Text> : null}
          {b.explanation ? (
            <View style={styles.explBox}>
              <Text style={styles.explLabel}>EXPLANATION</Text>
              <Text style={styles.explText}>{b.explanation}</Text>
            </View>
          ) : null}
        </Animated.View>
      ))}
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scoreCard: { alignItems: 'center', gap: 12, paddingVertical: 22 },
  trophy: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  resultHeadline: { color: Colors.text, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  resultSub: { color: Colors.textMuted, fontSize: 13, textAlign: 'center' },
  statRow: { flexDirection: 'row', width: '100%', marginTop: 6 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 17, fontWeight: '800' },
  statLabel: { color: Colors.textMuted, fontSize: 10, fontWeight: '600', textAlign: 'center' },
  sectionTitle: { color: Colors.text, fontSize: 16, fontWeight: '800' },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  reviewHead: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  reviewQ: { color: Colors.text, fontSize: 14, fontWeight: '700', flex: 1, lineHeight: 20 },
  reviewOpt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.sm,
  },
  reviewLetter: { fontSize: 13, fontWeight: '800', width: 18 },
  reviewOptText: { fontSize: 13, flex: 1 },
  yourAnswer: { fontSize: 10, fontWeight: '700' },
  unanswered: { color: Colors.inProgress, fontSize: 11, fontWeight: '700' },
  explBox: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.sm,
    padding: 10,
    gap: 4,
    borderLeftWidth: 3,
    borderLeftColor: Colors.cyan,
  },
  explLabel: { color: Colors.cyan, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  explText: { color: Colors.textSecondary, fontSize: 12, lineHeight: 18 },
});
