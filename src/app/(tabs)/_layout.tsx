import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { markListsSeen, registerBackgroundCheck } from '@/lib/background';
import { useFamily } from '@/lib/family';
import { registerPush } from '@/lib/push';
import { c } from '@/lib/theme';

export default function Tabs() {
  const { me } = useFamily();
  const meId = me?.id;

  useEffect(() => {
    if (!meId) return;
    registerPush(meId).catch((e) => console.warn('Push registration failed', e));
    registerBackgroundCheck().catch((e) => console.warn('Background check failed', e));
    markListsSeen();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && markListsSeen());
    return () => sub.remove();
  }, [meId]);

  // Tapping a "new list" notification (even from a cold start) opens that list.
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const id = last?.notification.request.content.data?.listId;
    if (typeof id === 'string') router.push(`/list/${id}`);
  }, [last]);

  return (
    <NativeTabs tintColor={c.accent}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>To-dos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'checklist', selected: 'checklist.checked' }} md="checklist" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="calendar">
        <NativeTabs.Trigger.Label>Calendar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'calendar', selected: 'calendar' }} md="calendar_month" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="family">
        <NativeTabs.Trigger.Label>Family</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: 'person.3', selected: 'person.3.fill' }} md="group" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
