import React from 'react';
import { View, ScrollView, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing } from '../../theme';

type Props = {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
};

export const Screen: React.FC<Props> = ({ children, scroll, contentStyle }) => {
  if (scroll) {
    return (
      <ScrollView style={styles.base} contentContainerStyle={[styles.content, contentStyle]}>
        {children}
      </ScrollView>
    );
  }
  return <View style={[styles.base, styles.content, contentStyle]}>{children}</View>;
};

const styles = StyleSheet.create({
  base: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl }
});


