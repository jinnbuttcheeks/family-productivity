import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';
import { c, t } from '@/lib/theme';

export default function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const valid = /\S+@\S+\.\S+/.test(email) && password.length >= 6 && (mode === 'in' || name.trim().length > 0);

  async function submit() {
    setBusy(true);
    const res =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() } } });
    setBusy(false);
    if (res.error) return Alert.alert('Hmm', res.error.message);
    if (mode === 'up' && !res.data.session) Alert.alert('Check your email', 'Tap the link we sent, then sign in.');
  }

  return (
    <SafeAreaView style={t.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[t.pad, { flexGrow: 1, justifyContent: 'center' }]} keyboardShouldPersistTaps="handled">
          <Text style={{ fontSize: 56 }}>🏡</Text>
          <Text style={t.h1}>Huddle</Text>
          <Text style={[t.sub, { marginBottom: 12 }]}>Your family’s calendar and to-dos, together.</Text>
          {mode === 'up' && (
            <TextInput style={t.input} placeholder="Your name" placeholderTextColor={c.sub} value={name} onChangeText={setName} textContentType="givenName" maxLength={40} />
          )}
          <TextInput style={t.input} placeholder="Email" placeholderTextColor={c.sub} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" autoComplete="email" />
          <TextInput style={t.input} placeholder="Password (6+ characters)" placeholderTextColor={c.sub} value={password} onChangeText={setPassword} secureTextEntry textContentType={mode === 'up' ? 'newPassword' : 'password'} onSubmitEditing={() => valid && submit()} />
          <View style={{ gap: 10, marginTop: 6 }}>
            <Button title={mode === 'in' ? 'Sign in' : 'Create account'} onPress={submit} busy={busy} disabled={!valid} />
            <Button kind="ghost" title={mode === 'in' ? 'New here? Create an account' : 'I already have an account'} onPress={() => setMode(mode === 'in' ? 'up' : 'in')} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
