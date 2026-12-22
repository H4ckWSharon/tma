import React, { useState } from 'react';
import {
  Dimensions,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import {
  ArrowRight,
  Award,
  MessageCircle,
  PlayCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { ScreenWrapper } from '@/components/ScreenWrapper';
import { AnimatedButton } from '@/components/AnimatedButton';
import { prefsStorage } from '@/services/storage';
import {
  BrandAssets,
  Colors,
  COURSE_COVERS,
  Radius,
} from '@/theme/tokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SLIDE_WIDTH = SCREEN_WIDTH - 40;

const SLIDES = [
  {
    id: '1',
    tag: "Kerala's #1 Job-Focused Academy",
    title: 'Industry-Aligned Career Programs',
    subtitle:
      'Master HSE Engineering, General Duty Assistant (NCVET), Hospital Administration, Ethical Hacking & SOC Operations.',
    accent: Colors.cyan,
    cover: COURSE_COVERS['Ethical Hacking'],
    icon: Sparkles,
  },
  {
    id: '2',
    tag: '24/7 Secure Cloud Learning',
    title: 'HD Recorded Classes & Study Notes',
    subtitle:
      'Stream AWS S3 secured masterclasses with resume playback, downloadable PDF notes, and instant watch sync.',
    accent: Colors.primaryLight,
    cover: COURSE_COVERS['HSE Engineering'],
    icon: PlayCircle,
  },
  {
    id: '3',
    tag: 'Verified Mastery',
    title: 'Interactive Quizzes & Module Exams',
    subtitle:
      'Test your knowledge after every class, take timed module assessments, and track completion in real time.',
    accent: Colors.gold,
    cover: COURSE_COVERS['SOC Analyst'],
    icon: Award,
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);

  const goTo = async (route: '/(auth)/login' | '/(auth)/register') => {
    await prefsStorage.setOnboarded();
    router.replace(route);
  };

  const openWhatsApp = () => {
    const phone = process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP || '916282730508';
    const text = encodeURIComponent(
      'Hello Tech Meridian Academy, I would like a free course consultation via Tech Meridian.'
    );
    Linking.openURL(`https://wa.me/${phone}?text=${text}`).catch(() => {});
  };

  return (
    <ScreenWrapper edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Brand Bar */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.topRow}>
          <Image
            source={BrandAssets.logoWhite}
            style={styles.logo}
            contentFit="contain"
          />
          <View style={styles.secureBadge}>
            <ShieldCheck size={13} color={Colors.cyan} />
            <Text style={styles.secureText}>LMS Portal</Text>
          </View>
        </Animated.View>

        {/* Swipeable Hero Slides */}
        <View style={styles.carouselWrap}>
          <FlatList
            data={SLIDES}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            snapToInterval={SLIDE_WIDTH + 12}
            decelerationRate="fast"
            contentContainerStyle={{ gap: 12 }}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(
                e.nativeEvent.contentOffset.x / (SLIDE_WIDTH + 12)
              );
              setActiveIndex(Math.max(0, Math.min(SLIDES.length - 1, idx)));
            }}
            renderItem={({ item }) => {
              const IconComp = item.icon;
              return (
                <View style={[styles.slideCard, { width: SLIDE_WIDTH }]}>
                  <View style={styles.coverBox}>
                    <Image
                      source={item.cover}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                    <LinearGradient
                      colors={['rgba(7,7,26,0.15)', 'rgba(7,7,26,0.94)']}
                      style={StyleSheet.absoluteFill}
                    />
                    <View
                      style={[
                        styles.tagPill,
                        { backgroundColor: `${item.accent}24`, borderColor: `${item.accent}55` },
                      ]}
                    >
                      <IconComp size={12} color={item.accent} />
                      <Text style={[styles.tagText, { color: item.accent }]}>{item.tag}</Text>
                    </View>
                  </View>

                  <View style={styles.slideBody}>
                    <Text style={styles.slideTitle}>{item.title}</Text>
                    <Text style={styles.slideSub}>{item.subtitle}</Text>
                  </View>
                </View>
              );
            }}
          />

          {/* Dots */}
          <View style={styles.dotsRow}>
            {SLIDES.map((s, i) => (
              <View
                key={s.id}
                style={[
                  styles.dot,
                  i === activeIndex
                    ? { width: 28, backgroundColor: Colors.cyan }
                    : { width: 8, backgroundColor: 'rgba(255,255,255,0.22)' },
                ]}
              />
            ))}
          </View>
        </View>

        {/* Stats Strip */}
        <Animated.View entering={FadeInUp.delay(150).duration(420)} style={styles.statsRow}>
          {[
            { val: '5000+', lbl: 'Graduates' },
            { val: '6+', lbl: 'Programs' },
            { val: '100%', lbl: 'Placement Focus' },
          ].map((st) => (
            <View key={st.lbl} style={styles.statItem}>
              <Text style={styles.statVal}>{st.val}</Text>
              <Text style={styles.statLbl}>{st.lbl}</Text>
            </View>
          ))}
        </Animated.View>

        {/* CTAs */}
        <Animated.View entering={FadeInUp.delay(240).duration(420)} style={styles.ctaGroup}>
          <AnimatedButton
            title="Sign In to Portal"
            variant="cyan"
            size="lg"
            icon={<ArrowRight size={18} color={Colors.textDark} />}
            onPress={() => goTo('/(auth)/login')}
          />
          <AnimatedButton
            title="Register with Admin Token"
            variant="outline"
            size="lg"
            onPress={() => goTo('/(auth)/register')}
          />

          <Pressable onPress={openWhatsApp} style={styles.whatsappBtn}>
            <MessageCircle size={15} color={Colors.completed} />
            <Text style={styles.whatsappText}>Need guidance? Request a Free WhatsApp Consultation</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 20,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    width: 168,
    height: 44,
  },
  secureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderAccent,
  },
  secureText: {
    color: Colors.cyan,
    fontSize: 11,
    fontWeight: '700',
  },
  carouselWrap: {
    gap: 14,
  },
  slideCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
  },
  coverBox: {
    height: 196,
    justifyContent: 'flex-start',
    padding: 14,
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  slideBody: {
    padding: 18,
    paddingTop: 12,
    gap: 8,
  },
  slideTitle: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  slideSub: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 14,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statVal: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  statLbl: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  ctaGroup: {
    gap: 12,
  },
  whatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
  },
  whatsappText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
});
