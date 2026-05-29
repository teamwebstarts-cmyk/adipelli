import { StyleSheet, Text, View } from 'react-native';

import { useFigmaScale } from '../../hooks/useFigmaScale';

type Props = {
  title: string;
  subtitle?: string;
};

/** Shown until a real Figma screen is implemented via MCP. */
export default function PlaceholderScreen({ title, subtitle }: Props) {
  const { u, sx } = useFigmaScale();

  return (
    <View style={styles.root}>
      <Text style={[styles.title, { fontSize: u(22), marginBottom: u(12) }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { fontSize: u(15), lineHeight: u(22) }]}>{subtitle}</Text>
      ) : null}
      <Text style={[styles.meta, { fontSize: u(13), marginTop: u(24) }]}>
        Scale factor: {sx.toFixed(3)} (frame 428pt)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontWeight: '600',
    color: '#111111',
    textAlign: 'center',
  },
  subtitle: {
    color: '#666666',
    textAlign: 'center',
  },
  meta: {
    color: '#999999',
    textAlign: 'center',
  },
});
