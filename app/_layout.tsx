import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GlassThemeProvider, useGlassTheme } from '../theme';
import { MoneyTrapProvider } from '../db/MoneyTrapContext';
import { AddPersonModal } from '../components/AddPersonModal';
import { BackupReminderModal } from '../components/BackupReminderModal';
import { SyncLinkModal } from '../components/SyncLinkModal';

function RootNavigator() {
  const { isDark } = useGlassTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="person/[id]" />
        <Stack.Screen name="sync" />
      </Stack>
      <AddPersonModal />
      <BackupReminderModal />
      <SyncLinkModal />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GlassThemeProvider initialMode="dark">
        <MoneyTrapProvider>
          <RootNavigator />
        </MoneyTrapProvider>
      </GlassThemeProvider>
    </SafeAreaProvider>
  );
}
