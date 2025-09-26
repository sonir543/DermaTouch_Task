import React, { useState } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { Screen } from '../ui/components/ui/Screen';
import { H1, Body } from '../ui/components/ui/Typography';
import { Input } from '../ui/components/ui/Input';
import { Button } from '../ui/components/ui/Button';
import { colors, spacing, radius } from '../ui/theme';

const LoginScreen = ({ navigation }: { navigation: any }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading, error, clearError } = useAuth();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    clearError();
    const result = await login(email.trim(), password);
    
    if (!result.success) {
      Alert.alert('Login Failed', result.error);
    }
  };

  const navigateToRegister = () => {
    navigation.navigate('Register');
  };

  // Demo login for testing
  const handleDemoLogin = async () => {
    await login('demo@example.com', 'password123');
  };

  return (
    <KeyboardAvoidingView
      style={styles.kb}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Screen scroll contentStyle={styles.screenContent}>
        <View style={styles.card}>
          <H1 style={styles.title}>Welcome to Dermatouch</H1>
          <Body style={styles.subtitle}>Sign in to continue</Body>

          <Input
            label="Email"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
          />

          <Input
            label="Password"
            placeholder="Your password"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            secureTextEntry
          />

          {/* <Button
            title={isLoading ? 'Signing In...' : 'Sign In'}
            onPress={handleLogin}
            loading={isLoading}
            style={styles.cta}
          /> */}

          <Button
            title="Demo Login"
            onPress={handleDemoLogin}
            variant="secondary"
            disabled={isLoading}
            style={styles.cta}
          />

          <View style={styles.rowCenter}>
            <Body>Don't have an account? </Body>
            <Button title="Sign Up" onPress={navigateToRegister} variant="ghost" />
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  kb: { flex: 1 },
  screenContent: { justifyContent: 'center', minHeight: '100%' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border
  },
  title: {
    textAlign: 'center',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    textAlign: 'center',
    color: colors.textSecondary,
    marginBottom: spacing.xxl,
  },
  cta: { marginTop: spacing.md },
  rowCenter: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.lg }
});

export default LoginScreen;