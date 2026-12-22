import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import {
  Bell,
  ClipboardCheck,
  FileText,
  FileUp,
  HelpCircle,
  Upload,
  Video,
  X,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedCard } from '@/components/AnimatedCard';
import { AnimatedButton } from '@/components/AnimatedButton';
import { FormField } from '@/components/FormField';
import { ProgressBar } from '@/components/ProgressBar';
import { EmptyState } from '@/components/EmptyState';
import { createEmptyQuestion, McqQuestionBuilder } from '@/components/McqQuestionBuilder';
import {
  announcementApi,
  assessmentApi,
  courseApi,
  materialApi,
  quizApi,
  videoApi,
} from '@/services/api';
import { UploadHandle, uploadToPresignedUrl } from '@/services/mediaTransfer';
import { useAuth } from '@/store/AuthContext';
import {
  Course,
  CourseModule,
  MaterialType,
  QuizQuestionInput,
  VideoLesson,
} from '@/types';
import { Colors, Radius } from '@/theme/tokens';
import { formatFileSize } from '@/utils/format';

type StudioTab = 'video' | 'material' | 'quiz' | 'exam' | 'notice';

const TABS: { key: StudioTab; label: string; icon: any }[] = [
  { key: 'video', label: 'Video', icon: Video },
  { key: 'material', label: 'Material', icon: FileText },
  { key: 'quiz', label: 'Quiz', icon: HelpCircle },
  { key: 'exam', label: 'Exam', icon: ClipboardCheck },
  { key: 'notice', label: 'Notice', icon: Bell },
];

const MATERIAL_TYPES: { key: MaterialType; label: string }[] = [
  { key: 'pdf', label: 'PDF' },
  { key: 'notes', label: 'Notes' },
  { key: 'questions', label: 'Questions' },
  { key: 'guide', label: 'Guide' },
];

export default function TeacherUploadsScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ courseId?: string }>();
  const [tab, setTab] = useState<StudioTab>('video');
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [videos, setVideos] = useState<VideoLesson[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState<string>('');
  const [selectedVideoId, setSelectedVideoId] = useState<string>('');

  // Shared upload / submit state
  const [submitting, setSubmitting] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const uploadHandleRef = useRef<UploadHandle | null>(null);

  // Video state
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDesc, setVideoDesc] = useState('');
  const [durationMins, setDurationMins] = useState('15');
  const [requireQuiz, setRequireQuiz] = useState(false);
  const [pickedVideo, setPickedVideo] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  // Material state
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState<MaterialType>('pdf');
  const [matDesc, setMatDesc] = useState('');
  const [matText, setMatText] = useState('');
  const [pickedFile, setPickedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);

  // Quiz & Exam state
  const [quizTitle, setQuizTitle] = useState('');
  const [passPct, setPassPct] = useState('60');
  const [examMinutes, setExamMinutes] = useState('20');
  const [questions, setQuestions] = useState<QuizQuestionInput[]>([createEmptyQuestion()]);

  // Announcement state
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [priority, setPriority] = useState<'normal' | 'important' | 'urgent'>('normal');

  const loadCourses = useCallback(async () => {
    try {
      const list = await courseApi.list();
      setCourses(list);
      if (params.courseId && list.some((c) => c._id === params.courseId)) {
        setSelectedCourseId(params.courseId);
      } else if (list.length > 0 && !selectedCourseId) {
        setSelectedCourseId(list[0]._id);
      }
    } catch {}
  }, [params.courseId, selectedCourseId]);

  useFocusEffect(
    useCallback(() => {
      loadCourses();
    }, [loadCourses])
  );

  useEffect(() => {
    if (!selectedCourseId) return;
    courseApi
      .detail(selectedCourseId)
      .then((d) => {
        setModules(d.modules || []);
        setVideos(d.videos || []);
        setSelectedModuleId('');
        setSelectedVideoId(d.videos?.[0]?._id || '');
      })
      .catch(() => {});
  }, [selectedCourseId]);

  const pickMedia = async (mime: string, forVideo: boolean) => {
    const res = await DocumentPicker.getDocumentAsync({
      type: mime,
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets?.[0]) {
      const asset = res.assets[0];
      if (forVideo) {
        setPickedVideo(asset);
        if (!videoTitle) setVideoTitle(asset.name.replace(/\.[^.]+$/, ''));
      } else {
        setPickedFile(asset);
        if (!matTitle) setMatTitle(asset.name.replace(/\.[^.]+$/, ''));
      }
    }
  };

  const cancelActiveUpload = async () => {
    await uploadHandleRef.current?.cancel();
    uploadHandleRef.current = null;
    setSubmitting(false);
    setUploadPct(0);
  };

  const handleVideoUpload = async () => {
    if (!selectedCourseId || !videoTitle.trim() || !pickedVideo) {
      Alert.alert('Missing Fields', 'Select a course, enter a lesson title, and pick a video file.');
      return;
    }
    setSubmitting(true);
    setUploadPct(1);
    try {
      const contentType = pickedVideo.mimeType || 'video/mp4';
      const { uploadUrl, key } = await videoApi.getUploadUrl(pickedVideo.name, contentType);
      const handle = uploadToPresignedUrl(uploadUrl, pickedVideo.uri, contentType, setUploadPct);
      uploadHandleRef.current = handle;
      await handle.promise;
      uploadHandleRef.current = null;

      await videoApi.createRecord({
        title: videoTitle.trim(),
        description: videoDesc.trim(),
        courseId: selectedCourseId,
        moduleId: selectedModuleId || null,
        duration: Math.max(60, (parseInt(durationMins, 10) || 15) * 60),
        s3Key: key,
        requireQuizToComplete: requireQuiz,
      });

      setVideoTitle('');
      setVideoDesc('');
      setPickedVideo(null);
      setUploadPct(0);
      Alert.alert('Uploaded', 'Recorded class published to Supabase Storage and linked to course.');
      const detail = await courseApi.detail(selectedCourseId);
      setVideos(detail.videos || []);
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Could not upload video.');
    } finally {
      uploadHandleRef.current = null;
      setSubmitting(false);
    }
  };

  const handleMaterialUpload = async () => {
    if (!selectedCourseId || !matTitle.trim()) {
      Alert.alert('Missing Fields', 'Select a course and enter a material title.');
      return;
    }
    if (matType === 'pdf' && !pickedFile) {
      Alert.alert('PDF Required', 'Please pick a PDF file to upload.');
      return;
    }
    if (matType !== 'pdf' && !pickedFile && !matText.trim()) {
      Alert.alert('Content Required', 'Attach a file or enter study note text.');
      return;
    }

    setSubmitting(true);
    setUploadPct(pickedFile ? 1 : 0);
    try {
      let s3Key: string | undefined;
      if (pickedFile) {
        const mime = pickedFile.mimeType || 'application/pdf';
        const presigned = await materialApi.getUploadUrl(pickedFile.name, mime);
        const handle = uploadToPresignedUrl(presigned.uploadUrl, pickedFile.uri, mime, setUploadPct);
        uploadHandleRef.current = handle;
        await handle.promise;
        uploadHandleRef.current = null;
        s3Key = presigned.key;
      }

      await materialApi.create({
        courseId: selectedCourseId,
        moduleId: selectedModuleId || null,
        videoId: selectedVideoId || null,
        title: matTitle.trim(),
        type: matType,
        description: matDesc.trim(),
        s3Key,
        mimeType: pickedFile?.mimeType,
        sizeBytes: pickedFile?.size,
        contentText: matText.trim() || undefined,
      });

      setMatTitle('');
      setMatDesc('');
      setMatText('');
      setPickedFile(null);
      setUploadPct(0);
      Alert.alert('Published', 'Study material added to course resources.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not save study material.');
    } finally {
      uploadHandleRef.current = null;
      setSubmitting(false);
    }
  };

  const validateQuestions = (): QuizQuestionInput[] | null => {
    const cleaned = questions
      .map((q) => ({
        prompt: q.prompt.trim(),
        options: q.options.map((o) => o.trim()),
        correctIndex: q.correctIndex,
        explanation: q.explanation?.trim() || '',
      }))
      .filter((q) => q.prompt.length > 0);
    if (cleaned.length === 0) {
      Alert.alert('Questions Required', 'Add at least one complete MCQ question.');
      return null;
    }
    for (let i = 0; i < cleaned.length; i++) {
      if (cleaned[i].options.some((o) => !o)) {
        Alert.alert('Incomplete Options', `Fill all 4 options for Question ${i + 1}.`);
        return null;
      }
    }
    return cleaned;
  };

  const handlePublishQuizOrExam = async () => {
    if (!selectedCourseId || !quizTitle.trim()) {
      Alert.alert('Missing Fields', 'Select a course and enter a title.');
      return;
    }
    if (tab === 'quiz' && !selectedVideoId) {
      Alert.alert('Lesson Required', 'Select a recorded class to attach this quiz.');
      return;
    }
    const validQs = validateQuestions();
    if (!validQs) return;

    setSubmitting(true);
    try {
      const pass = Math.min(100, Math.max(10, parseInt(passPct, 10) || 60));
      if (tab === 'quiz') {
        await quizApi.create({
          title: quizTitle.trim(),
          courseId: selectedCourseId,
          videoId: selectedVideoId,
          moduleId: selectedModuleId || null,
          passPercentage: pass,
          questions: validQs,
        });
      } else {
        await assessmentApi.create({
          title: quizTitle.trim(),
          courseId: selectedCourseId,
          moduleId: selectedModuleId || null,
          durationMinutes: Math.max(5, parseInt(examMinutes, 10) || 20),
          passPercentage: pass,
          questions: validQs,
        });
      }
      setQuizTitle('');
      setQuestions([createEmptyQuestion()]);
      Alert.alert(
        'Published',
        tab === 'quiz' ? 'Lesson quiz is live for students.' : 'Timed module exam published.'
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not publish assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishNotice = async () => {
    if (!noticeTitle.trim() || !noticeBody.trim()) {
      Alert.alert('Missing Fields', 'Enter an announcement headline and message.');
      return;
    }
    setSubmitting(true);
    try {
      await announcementApi.create({
        title: noticeTitle.trim(),
        body: noticeBody.trim(),
        branch: user?.branch || 'All',
        courseId: selectedCourseId || null,
        priority,
      });
      setNoticeTitle('');
      setNoticeBody('');
      Alert.alert('Broadcast Sent', 'Students in your branch can now see this announcement.');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to publish announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View>
            <Text style={styles.heading}>Content Studio</Text>
            <Text style={styles.sub}>Upload videos, PDFs, quizzes, exams & notices</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => !submitting && setTab(t.key)}
                  style={[styles.modeChip, active && styles.modeChipActive]}
                >
                  <Icon size={14} color={active ? Colors.cyan : Colors.textMuted} />
                  <Text style={[styles.modeText, active && styles.modeTextActive]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {courses.length === 0 && tab !== 'notice' ? (
            <EmptyState
              icon={<Upload size={26} color={Colors.cyan} />}
              title="Create a Course First"
              subtitle="Head to the Courses tab to create a course before uploading classes or quizzes."
            />
          ) : (
            <AnimatedCard style={{ gap: 14 }}>
              {/* Course Selector */}
              {courses.length > 0 && (
                <View style={{ gap: 6 }}>
                  <Text style={styles.label}>Target Course</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {courses.map((c) => (
                      <Pressable
                        key={c._id}
                        onPress={() => setSelectedCourseId(c._id)}
                        style={[styles.pickChip, selectedCourseId === c._id && styles.pickChipActive]}
                      >
                        <Text
                          numberOfLines={1}
                          style={[styles.pickText, selectedCourseId === c._id && styles.pickTextActive]}
                        >
                          {c.title}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Optional Module Selector */}
              {modules.length > 0 && tab !== 'notice' && (
                <View style={{ gap: 6 }}>
                  <Text style={styles.label}>Module (Optional)</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    <Pressable
                      onPress={() => setSelectedModuleId('')}
                      style={[styles.pickChip, !selectedModuleId && styles.pickChipActive]}
                    >
                      <Text style={[styles.pickText, !selectedModuleId && styles.pickTextActive]}>General</Text>
                    </Pressable>
                    {modules.map((m) => (
                      <Pressable
                        key={m._id}
                        onPress={() => setSelectedModuleId(m._id)}
                        style={[styles.pickChip, selectedModuleId === m._id && styles.pickChipActive]}
                      >
                        <Text style={[styles.pickText, selectedModuleId === m._id && styles.pickTextActive]}>
                          {m.title}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Optional / Required Lesson Selector for Material & Quiz */}
              {(tab === 'material' || tab === 'quiz') && videos.length > 0 && (
                <View style={{ gap: 6 }}>
                  <Text style={styles.label}>
                    {tab === 'quiz' ? 'Attach to Recorded Class' : 'Attach to Class (Optional)'}
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {tab === 'material' && (
                      <Pressable
                        onPress={() => setSelectedVideoId('')}
                        style={[styles.pickChip, !selectedVideoId && styles.pickChipActive]}
                      >
                        <Text style={[styles.pickText, !selectedVideoId && styles.pickTextActive]}>Course-wide</Text>
                      </Pressable>
                    )}
                    {videos.map((v) => (
                      <Pressable
                        key={v._id}
                        onPress={() => setSelectedVideoId(v._id)}
                        style={[styles.pickChip, selectedVideoId === v._id && styles.pickChipActive]}
                      >
                        <Text style={[styles.pickText, selectedVideoId === v._id && styles.pickTextActive]}>
                          {v.title}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* VIDEO MODE */}
              {tab === 'video' && (
                <>
                  <Pressable onPress={() => pickMedia('video/*', true)} style={styles.dropzone}>
                    <FileUp size={24} color={Colors.cyan} />
                    <Text style={styles.dropTitle}>
                      {pickedVideo ? pickedVideo.name : 'Select Recorded Class Video (MP4/MOV)'}
                    </Text>
                    <Text style={styles.dropSub}>
                      {pickedVideo ? formatFileSize(pickedVideo.size) : 'Uploads directly to encrypted AWS S3 bucket'}
                    </Text>
                  </Pressable>
                  <FormField label="Lesson Title" value={videoTitle} onChangeText={setVideoTitle} placeholder="e.g. Blood Pressure Measurement" />
                  <FormField label="Description" value={videoDesc} onChangeText={setVideoDesc} placeholder="Key clinical / technical takeaways" multiline />
                  <FormField label="Estimated Duration (Minutes)" value={durationMins} onChangeText={setDurationMins} keyboardType="number-pad" />
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.switchTitle}>Require Quiz for Completion</Text>
                      <Text style={styles.switchSub}>Students must pass the attached quiz to finish</Text>
                    </View>
                    <Switch value={requireQuiz} onValueChange={setRequireQuiz} trackColor={{ false: '#1E2448', true: Colors.teal }} thumbColor={Colors.text} />
                  </View>
                  {submitting && uploadPct > 0 && (
                    <View style={{ gap: 8 }}>
                      <View style={styles.progRow}>
                        <Text style={styles.progText}>Uploading to S3... {uploadPct}%</Text>
                        <Pressable onPress={cancelActiveUpload} style={styles.cancelChip}>
                          <X size={13} color={Colors.danger} />
                          <Text style={{ color: Colors.danger, fontSize: 11, fontWeight: '700' }}>Cancel</Text>
                        </Pressable>
                      </View>
                      <ProgressBar progress={uploadPct} color={Colors.cyan} height={8} />
                    </View>
                  )}
                  <AnimatedButton title={submitting ? `Uploading (${uploadPct}%)...` : 'Upload & Publish Class'} variant="cyan" loading={submitting} onPress={handleVideoUpload} />
                </>
              )}

              {/* MATERIAL MODE */}
              {tab === 'material' && (
                <>
                  <View style={styles.chipRow}>
                    {MATERIAL_TYPES.map((mt) => (
                      <Pressable
                        key={mt.key}
                        onPress={() => setMatType(mt.key)}
                        style={[styles.pickChip, matType === mt.key && styles.pickChipActive]}
                      >
                        <Text style={[styles.pickText, matType === mt.key && styles.pickTextActive]}>{mt.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <FormField label="Resource Title" value={matTitle} onChangeText={setMatTitle} placeholder="e.g. Clinical Practical Guide PDF" />
                  <Pressable onPress={() => pickMedia('application/pdf', false)} style={styles.dropzone}>
                    <FileUp size={22} color={Colors.primaryLight} />
                    <Text style={styles.dropTitle}>
                      {pickedFile ? pickedFile.name : 'Attach PDF File (Optional for text notes)'}
                    </Text>
                    <Text style={styles.dropSub}>{pickedFile ? formatFileSize(pickedFile.size) : 'Tap to browse device files'}</Text>
                  </Pressable>
                  <FormField label="Short Summary" value={matDesc} onChangeText={setMatDesc} placeholder="Brief overview" />
                  {matType !== 'pdf' && (
                    <FormField
                      label="Study Notes / Important Questions Text"
                      value={matText}
                      onChangeText={setMatText}
                      placeholder="Write structured study notes or key exam questions..."
                      multiline
                      style={{ minHeight: 90, textAlignVertical: 'top' }}
                    />
                  )}
                  {submitting && uploadPct > 0 && <ProgressBar progress={uploadPct} color={Colors.primaryLight} height={8} />}
                  <AnimatedButton title={submitting ? 'Publishing...' : 'Publish Study Material'} variant="primary" loading={submitting} onPress={handleMaterialUpload} />
                </>
              )}

              {/* QUIZ & EXAM MODES */}
              {(tab === 'quiz' || tab === 'exam') && (
                <>
                  <FormField
                    label={tab === 'quiz' ? 'Lesson Quiz Title' : 'Module Assessment Title'}
                    value={quizTitle}
                    onChangeText={setQuizTitle}
                    placeholder={tab === 'quiz' ? 'Test Your Knowledge: Vital Signs' : 'Module 01 Assessment'}
                  />
                  <View style={styles.twoCol}>
                    <View style={{ flex: 1 }}>
                      <FormField label="Pass Score (%)" value={passPct} onChangeText={setPassPct} keyboardType="number-pad" />
                    </View>
                    {tab === 'exam' && (
                      <View style={{ flex: 1 }}>
                        <FormField label="Timer (Mins)" value={examMinutes} onChangeText={setExamMinutes} keyboardType="number-pad" />
                      </View>
                    )}
                  </View>
                  <McqQuestionBuilder questions={questions} onChange={setQuestions} />
                  <AnimatedButton
                    title={submitting ? 'Publishing...' : tab === 'quiz' ? 'Publish Lesson Quiz' : 'Publish Timed Exam'}
                    variant="cyan"
                    loading={submitting}
                    onPress={handlePublishQuizOrExam}
                  />
                </>
              )}

              {/* NOTICE MODE */}
              {tab === 'notice' && (
                <>
                  <FormField label="Announcement Title" value={noticeTitle} onChangeText={setNoticeTitle} placeholder="e.g. Lab Assessment Schedule Updated" />
                  <FormField
                    label="Message Body"
                    value={noticeBody}
                    onChangeText={setNoticeBody}
                    placeholder="Details for your students..."
                    multiline
                    style={{ minHeight: 90, textAlignVertical: 'top' }}
                  />
                  <View style={styles.chipRow}>
                    {(['normal', 'important', 'urgent'] as const).map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => setPriority(p)}
                        style={[styles.pickChip, priority === p && styles.pickChipActive]}
                      >
                        <Text style={[styles.pickText, priority === p && styles.pickTextActive]}>
                          {p.toUpperCase()}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <AnimatedButton title={submitting ? 'Sending...' : 'Publish Announcement'} variant="cyan" loading={submitting} onPress={handlePublishNotice} />
                </>
              )}
            </AnimatedCard>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 120, gap: 14 },
  heading: { color: Colors.text, fontSize: 22, fontWeight: '800' },
  sub: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'nowrap' },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeChipActive: {
    backgroundColor: 'rgba(8,189,189,0.16)',
    borderColor: Colors.cyan,
  },
  modeText: { color: Colors.textMuted, fontSize: 12, fontWeight: '700' },
  modeTextActive: { color: Colors.cyan },
  label: { color: Colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  pickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    maxWidth: 210,
  },
  pickChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primaryLight },
  pickText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  pickTextActive: { color: Colors.text, fontWeight: '700' },
  dropzone: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 18,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.borderAccent,
    backgroundColor: 'rgba(8,189,189,0.06)',
  },
  dropTitle: { color: Colors.text, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  dropSub: { color: Colors.textMuted, fontSize: 11, textAlign: 'center' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchTitle: { color: Colors.text, fontSize: 13, fontWeight: '700' },
  switchSub: { color: Colors.textMuted, fontSize: 11 },
  progRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progText: { color: Colors.cyan, fontSize: 12, fontWeight: '700' },
  cancelChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  twoCol: { flexDirection: 'row', gap: 10 },
});
