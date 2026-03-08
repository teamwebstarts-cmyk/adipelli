import { StyleSheet, Text, View } from 'react-native';

interface Props {
  findSize?: number;
  tagSize?: number;
  showTagline?: boolean;
  taglineColor?: string;
}

export default function FindLogo({
  findSize = 52,
  tagSize = 15,
  showTagline = true,
  taglineColor = 'rgba(255,255,255,0.9)',
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={[styles.find, { fontSize: findSize }]}>Find</Text>
      {showTagline && (
        <Text style={[styles.tagline, { fontSize: tagSize, color: taglineColor }]}>
          Instantly.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  find: {
    fontWeight: '800',
    color: '#4ade80',
    letterSpacing: -1,
  },
  tagline: {
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.5,
  },
});
