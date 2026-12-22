import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react-native';
import { AnimatedCard } from '@/components/AnimatedCard';
import { QuizQuestionInput } from '@/types';
import { Colors, Radius } from '@/theme/tokens';

const LETTERS = ['A', 'B', 'C', 'D'];

export const createEmptyQuestion = (): QuizQuestionInput => ({
  prompt: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
});

interface Props {
  questions: QuizQuestionInput[];
  onChange: (next: QuizQuestionInput[]) => void;
}

export function McqQuestionBuilder({ questions, onChange }: Props) {
  const updateQuestion = (idx: number, patch: Partial<QuizQuestionInput>) => {
    const copy = questions.map((q, i) => (i === idx ? { ...q, ...patch } : q));
    onChange(copy);
  };

  const updateOption = (qIdx: number, optIdx: number, val: string) => {
    const copy = questions.map((q, i) => {
      if (i !== qIdx) return q;
      const nextOpts = [...q.options];
      nextOpts[optIdx] = val;
      return { ...q, options: nextOpts };
    });
    onChange(copy);
  };

  const addQuestion = () => onChange([...questions, createEmptyQuestion()]);

  const removeQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    onChange(questions.filter((_, i) => i !== idx));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.title}>Questions ({questions.length})</Text>
        <Pressable onPress={addQuestion} style={styles.addBtn}>
          <Plus size={14} color={Colors.cyan} />
          <Text style={styles.addText}>Add MCQ</Text>
        </Pressable>
      </View>

      {questions.map((q, qIdx) => (
        <AnimatedCard key={qIdx} style={styles.qCard}>
          <View style={styles.qHead}>
            <Text style={styles.qNum}>Question {qIdx + 1}</Text>
            {questions.length > 1 && (
              <Pressable onPress={() => removeQuestion(qIdx)} hitSlop={8}>
                <Trash2 size={15} color={Colors.danger} />
              </Pressable>
            )}
          </View>

          <TextInput
            value={q.prompt}
            onChangeText={(t) => updateQuestion(qIdx, { prompt: t })}
            placeholder="Enter question prompt..."
            placeholderTextColor={Colors.textSubtle}
            multiline
            style={styles.promptInput}
          />

          <Text style={styles.hint}>Tap a letter badge to mark the correct answer:</Text>

          {q.options.map((opt, optIdx) => {
            const isCorrect = q.correctIndex === optIdx;
            return (
              <View key={optIdx} style={styles.optRow}>
                <Pressable
                  onPress={() => updateQuestion(qIdx, { correctIndex: optIdx })}
                  style={[styles.letterBadge, isCorrect && styles.letterBadgeCorrect]}
                >
                  {isCorrect ? (
                    <CheckCircle2 size={14} color={Colors.bg} />
                  ) : (
                    <Text style={styles.letterText}>{LETTERS[optIdx]}</Text>
                  )}
                </Pressable>
                <TextInput
                  value={opt}
                  onChangeText={(t) => updateOption(qIdx, optIdx, t)}
                  placeholder={`Option ${LETTERS[optIdx]}`}
                  placeholderTextColor={Colors.textSubtle}
                  style={styles.optInput}
                />
              </View>
            );
          })}

          <TextInput
            value={q.explanation || ''}
            onChangeText={(t) => updateQuestion(qIdx, { explanation: t })}
            placeholder="Explanation shown after submission (optional)"
            placeholderTextColor={Colors.textSubtle}
            style={styles.expInput}
          />
        </AnimatedCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { color: Colors.text, fontSize: 14, fontWeight: '800' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(8,189,189,0.14)',
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  addText: { color: Colors.cyan, fontSize: 12, fontWeight: '700' },
  qCard: { gap: 9, padding: 14 },
  qHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qNum: { color: Colors.primaryLight, fontSize: 12, fontWeight: '800' },
  promptInput: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.text,
    fontSize: 13,
    padding: 10,
    minHeight: 54,
    textAlignVertical: 'top',
  },
  hint: { color: Colors.textMuted, fontSize: 11 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  letterBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeCorrect: {
    backgroundColor: Colors.completed,
    borderColor: Colors.completed,
  },
  letterText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '800' },
  optInput: {
    flex: 1,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.text,
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  expInput: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    color: Colors.textSecondary,
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
