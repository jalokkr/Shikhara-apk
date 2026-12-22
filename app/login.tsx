import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DEV_OTP_HINT } from '@/core/config';
import { useAuthStore } from '@/features/auth/authStore';

export default function LoginScreen() {
  const [phone, setPhone] = useState('+91');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loading = useAuthStore((s) => s.loading);
  const requestOtp = useAuthStore((s) => s.requestOtp);
  const verifyOtp = useAuthStore((s) => s.verifyOtp);

  const handleRequestOtp = async () => {
    setError(null);
    if (phone.trim().length < 6) {
      setError('Enter a valid phone number.');
      return;
    }
    try {
      await requestOtp(phone);
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request OTP');
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    try {
      await verifyOtp(phone, otp);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.brand}>Shikhara</Text>
        <Text style={styles.subtitle}>Offline-first trekking safety</Text>

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+91 9876543210"
          autoCapitalize="none"
          editable={!otpSent && !loading}
        />

        {otpSent && (
          <>
            <Text style={styles.label}>One-Time Passcode (Dev: {DEV_OTP_HINT})</Text>
            <TextInput
              style={styles.input}
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              placeholder={DEV_OTP_HINT}
              maxLength={8}
              editable={!loading}
            />
          </>
        )}

        {error && <Text style={styles.error}>{error}</Text>}

        {!otpSent ? (
          <Pressable style={styles.button} onPress={handleRequestOtp} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Send OTP</Text>
            )}
          </Pressable>
        ) : (
          <View style={styles.actions}>
            <Pressable style={styles.button} onPress={handleVerifyOtp} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Verify & Sign In</Text>
              )}
            </Pressable>
            <Pressable
              style={styles.linkBtn}
              onPress={() => {
                setOtpSent(false);
                setOtp('');
                setError(null);
              }}
            >
              <Text style={styles.linkText}>Change phone number</Text>
            </Pressable>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    gap: 10,
  },
  brand: {
    fontSize: 30,
    fontWeight: '800',
    color: '#0f766e',
  },
  subtitle: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#0f172a',
  },
  error: {
    color: '#b91c1c',
    fontSize: 13,
  },
  actions: {
    gap: 8,
  },
  button: {
    backgroundColor: '#0f766e',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  linkBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  linkText: {
    color: '#0f766e',
    fontWeight: '600',
  },
});
