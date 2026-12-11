import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FIGMA_FONT } from '@/theme/fonts';
import BackArrowIcon from '@/assets/icons/auth/sign_in/icon_back_arrow.svg';

export type FyngoScreenHeaderProps = {
  u: (n: number) => number;
  title: string;
  onBack: () => void;
  titleMarginBottom?: number;
};

export function FyngoScreenHeader({
  u,
  title,
  onBack,
  titleMarginBottom = 32,
}: FyngoScreenHeaderProps) {
  return (
    <View>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={[
          styles.backButton,
          {
            width: u(35),
            height: u(35),
            borderRadius: u(10),
            marginBottom: u(20),
          },
        ]}
      >
        <BackArrowIcon width={u(8)} height={u(13)} />
      </Pressable>
      <Text
        style={{
          fontFamily: FIGMA_FONT.semibold,
          fontSize: u(24),
          lineHeight: u(35),
          color: '#101010',
          textTransform: 'capitalize',
          marginBottom: u(titleMarginBottom),
        }}
      >
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backButton: {
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffe6d5',
  },
});
