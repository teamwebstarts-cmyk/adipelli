import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { useFigmaScale } from '@/hooks/useFigmaScale';

/** Figma deals empty — reuses shared mascot via FyngoEmptyState. */
export default function DealsEmptyScreen() {
  const { u } = useFigmaScale();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { paddingTop: insets.top + u(24), paddingBottom: insets.bottom + u(24) }]}>
      <FyngoEmptyState
        u={u}
        title="No Deals Yet"
        description="Check back soon for new offers near you."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
});
