import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { withDefaults } from '../entryTypes';
import { StoreProvider } from '../store';
import { C } from '../theme';

export default function Root() {
  return (
    <StoreProvider normalize={withDefaults}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="form" options={{ presentation: 'modal', contentStyle: { backgroundColor: C.bg } }} />
        <Stack.Screen name="entry/[id]" />
        <Stack.Screen name="backup" />
      </Stack>
    </StoreProvider>
  );
}
