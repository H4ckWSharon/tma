import React from 'react';
import { Tabs } from 'expo-router';
import {
  BookOpen,
  ClipboardCheck,
  Compass,
  Home,
  UserCircle2,
} from 'lucide-react-native';
import { AnimatedTabBar, TabBarItem } from '@/components/AnimatedTabBar';
import { useNotifications } from '@/store/NotificationContext';
import { Colors } from '@/theme/tokens';

const STUDENT_TABS: TabBarItem[] = [
  {
    name: 'index',
    label: 'Home',
    icon: (color) => <Home size={19} color={color} />,
  },
  {
    name: 'courses',
    label: 'My Courses',
    icon: (color) => <BookOpen size={19} color={color} />,
  },
  {
    name: 'learning',
    label: 'Learning',
    icon: (color) => <Compass size={19} color={color} />,
  },
  {
    name: 'assessments',
    label: 'Assessments',
    icon: (color) => <ClipboardCheck size={19} color={color} />,
  },
  {
    name: 'profile',
    label: 'Profile',
    icon: (color) => <UserCircle2 size={19} color={color} />,
  },
];

export default function StudentTabsLayout() {
  const { unreadCount } = useNotifications();
  const tabs = STUDENT_TABS.map((t) =>
    t.name === 'index' ? { ...t, showDot: unreadCount > 0 } : t
  );

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <AnimatedTabBar {...props} items={tabs} accentColor={Colors.cyan} />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="courses" />
      <Tabs.Screen name="learning" />
      <Tabs.Screen name="assessments" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
