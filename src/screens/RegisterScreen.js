import React, { useState } from 'react';
import { View, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Screen } from '../ui/components/ui/Screen';
import { H1, Body } from '../ui/components/ui/Typography';
import { Input } from '../ui/components/ui/Input';
import { Button } from '../ui/components/ui/Button';
import { colors, spacing, radius } from '../ui/theme';
import { useAuth } from '../contexts/AuthContext';

const RegisterScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    phone: '',
  });
  
  const { register, isLoading, clearError } = useAuth();

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    const { email, password, confirmPassword, full_name } = formData;
    
    if (!email.trim() || !password.trim() || !confirmPassword.trim() || !full_name.trim()) {
      Alert.alert('Error', 'Please fill in all required fields');
      return false;
    }
    
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return false;
    }
    
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return false;
    }
    
    const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return false;
    }
    
    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;
    
    clearError();
    const { confirmPassword, ...registerData } = formData;
    const result = await register({
      ...registerData,
      email: registerData.email.trim(),
      full_name: registerData.full_name.trim(),
    });
    
    if (!result.success) {
      Alert.alert('Registration Failed', result.error);
    }
  };

  const navigateToLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <KeyboardAvoidingView
      style={styles.kb}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Screen scroll contentStyle={styles.screenContent}>
        <View style={styles.card}>
          <H1 style={styles.title}>Create Account</H1>
          <Body style={styles.subtitle}>Join Dermatouch today</Body>

          <Input
            label="Full Name *"
            placeholder="Jane Doe"
            value={formData.full_name}
            onChangeText={(value) => handleInputChange('full_name', value)}
            autoCapitalize="words"
          />

          <Input
            label="Email *"
            placeholder="you@example.com"
            value={formData.email}
            onChangeText={(value) => handleInputChange('email', value)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Input
            label="Phone (Optional)"
            placeholder="(+1) 123-456-7890"
            value={formData.phone}
            onChangeText={(value) => handleInputChange('phone', value)}
            keyboardType="phone-pad"
          />

          <Input
            label="Password *"
            placeholder="Create a password"
            value={formData.password}
            onChangeText={(value) => handleInputChange('password', value)}
            secureTextEntry
            autoCapitalize="none"
          />

          <Input
            label="Confirm Password *"
            placeholder="Re-enter your password"
            value={formData.confirmPassword}
            onChangeText={(value) => handleInputChange('confirmPassword', value)}
            secureTextEntry
            autoCapitalize="none"
          />

          <Button
            title={isLoading ? 'Creating Account...' : 'Create Account'}
            onPress={handleRegister}
            loading={isLoading}
            style={styles.cta}
          />

          <View style={styles.rowCenter}>
            <Body>Already have an account? </Body>
            <Button title="Sign In" onPress={navigateToLogin} variant="ghost" />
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

export default RegisterScreen;