import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { supabase } from './supabase';

// Backup for people without ntfy: the phone wakes Huddle now and then (Android ≥15 min,
// iOS whenever it decides) and Huddle shows its own notification for lists sent since the last check.
const TASK = 'huddle-check-lists';
const SEEN = 'huddle-lists-seen-at';
export const NTFY_ON = 'huddle-ntfy-on';

// Must run at startup, before React, so the OS can run the task while the app is in the background.
TaskManager.defineTask(TASK, async () => {
  try {
    await notifyNewLists();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

async function notifyNewLists() {
  if ((await AsyncStorage.getItem(NTFY_ON)) === '1') return; // ntfy already alerted them instantly
  const { data: auth } = await supabase.auth.getSession();
  const since = await AsyncStorage.getItem(SEEN);
  if (!auth.session || !since) return;

  const { data, error } = await supabase
    .from('lists')
    .select('id, title, created_at, sender:profiles!lists_created_by_fkey(name)')
    .eq('assigned_to', auth.session.user.id)
    .neq('created_by', auth.session.user.id)
    .gt('created_at', since)
    .order('created_at');
  if (error) throw error;

  for (const l of data) {
    const sender = (l.sender as unknown as { name: string } | null)?.name || 'Someone';
    await Notifications.scheduleNotificationAsync({
      content: { title: `${sender} sent you a to-do list`, body: l.title, data: { listId: l.id } },
      trigger: { channelId: 'default' },
    });
  }
  if (data.length) await AsyncStorage.setItem(SEEN, data[data.length - 1].created_at);
}

/** Called whenever the app is open: everything up to now has been seen in the app itself. */
export const markListsSeen = () => AsyncStorage.setItem(SEEN, new Date().toISOString());

export async function registerBackgroundCheck() {
  if ((await BackgroundTask.getStatusAsync()) !== BackgroundTask.BackgroundTaskStatus.Available) return;
  await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
}
