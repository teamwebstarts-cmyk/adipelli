import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

export function FigmaFontGate({
  fontsReady,
  children,
}: {
  fontsReady: boolean;
  children: ReactNode;
}) {
  if (!fontsReady) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#fe5200" />
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
});
