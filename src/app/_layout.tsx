import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button } from '@/components/Button';
import { UpdateBanner } from '@/components/UpdateBanner';
import { FamilyProvider, useFamily } from '@/lib/family';
import { c, t } from '@/lib/theme';

export default function Root() {
  return (
    <FamilyProvider>
      <StatusBar style="dark" />
      <Gate />
      <UpdateBanner />
    </FamilyProvider>
  );
}

function Gate() {
  const { session, me, loading, error, reload } = useFamily();

  if (loading)
    return (
      <View style={[t.screen, { justifyContent: 'center' }]}>
        <ActivityIndicator color={c.accent} />
      </View>
    );
  if (error && !me)
    return (
      <View style={[t.screen, { justifyContent: 'center', padding: 24, gap: 16 }]}>
        <Text style={t.h1}>Can’t reach Huddle</Text>
        <Text style={t.sub}>{error}</Text>
        <Button title="Try again" onPress={reload} />
      </View>
    );

  const inFamily = !!me?.family_id;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !inFamily}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && inFamily}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="list/[id]"
          options={{ headerShown: true, title: '', headerShadowVisible: false, headerStyle: { backgroundColor: c.bg }, headerTintColor: c.accent }}
        />
        <Stack.Screen name="new-list" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit-list/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-event" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
