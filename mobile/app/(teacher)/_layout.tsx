import React from 'react';
import { Tabs } from 'expo-router';
import {
  BookOpen,
  LayoutDashboard,
  UploadCloud,
  UserCircle2,
  Users,
} from 'lucide-react-native';
import { AnimatedTabBar, TabBarItem } from '@/components/AnimatedTabBar';
import { Colors } from '@/theme/tokens';

const TEACHER_TABS: TabBarItem[] = [
  {
    name: 'index',
    label: 'Dashboard',
    icon: (color) => <LayoutDashboard size={19} color={color} />,
  },
  {
    name: 'courses',
    label: 'Courses',
    icon: (color) => <BookOpen size={19} color={color} />,
  },
  {
    name: 'uploads',
    label: 'Uploads',
    icon: (color) => <UploadCloud size={19} color={color} />,
  },
  {
    name: 'students',
    label: 'Students',
    icon: (color) => <Users size={19} color={color} />,
  },
  {
    name: 'profile',
    label: 'Profile',
    icon: (color) => <UserCircle2 size={19} color={color} />,
  },
];

export default function TeacherTabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <AnimatedTabBar {...props} items={TEACHER_TABS} accentColor={Colors.teal} />
      )}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="courses" />
      <Tabs.Screen name="uploads" />
      <Tabs.Screen name="students" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
