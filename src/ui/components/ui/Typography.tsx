import React from 'react';
import { Text, TextProps, StyleSheet } from 'react-native';
import { colors, typography } from '../../theme';

export const H1: React.FC<TextProps> = ({ style, children, ...props }) => (
  <Text style={[styles.h1, style]} {...props}>{children}</Text>
);

export const H2: React.FC<TextProps> = ({ style, children, ...props }) => (
  <Text style={[styles.h2, style]} {...props}>{children}</Text>
);

export const Body: React.FC<TextProps> = ({ style, children, ...props }) => (
  <Text style={[styles.body, style]} {...props}>{children}</Text>
);

const styles = StyleSheet.create({
  h1: { ...typography.h1, color: colors.textPrimary },
  h2: { ...typography.h2, color: colors.textPrimary },
  body: { ...typography.body, color: colors.textSecondary }
});


