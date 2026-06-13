import React, { useCallback, useMemo } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';
import { FyngoScreenHeader } from '@/components/common/FyngoScreenHeader';
import { FIGMA_COLORS } from '@/theme/figmaTheme';
import { useFigmaScale } from '@/hooks/useFigmaScale';
import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';

import { ScanOrangeButton } from '../scanFigmaUi';
import { SCAN_COPY } from '../scanScreenAssets';
import type { ScanErrorReason } from '../useScanUpcLookup';

type ErrorRouteParams = {
  upc?: string;
  reason?: ScanErrorReason;
};

function resolveErrorCopy(reason: ScanErrorReason | undefined, upc: string) {
  if (reason === 'network') {
    return {
      title: SCAN_COPY.errorNetworkTitle,
      description: SCAN_COPY.errorNetworkDescription,
      primaryLabel: SCAN_COPY.tryAgain,
      showManualEntry: true,
    };
  }
  // Default + 'not_found' + 'invalid' all share the not-found flow.
  return {
    title: SCAN_COPY.errorNotFoundTitle,
    description: SCAN_COPY.errorNotFoundDescription(upc),
    primaryLabel: SCAN_COPY.tryAgain,
    showManualEntry: true,
  };
}

export default function ScanErrorScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { u, screenWidth } = useFigmaScale();
  const insets = useSafeAreaInsets();
  const params = (route.params || {}) as ErrorRouteParams;
  const upc = params.upc ?? '';
  const reason = params.reason;
  const copy = resolveErrorCopy(reason, upc);

  const handleRetry = useCallback(() => {
    // Pop back to the live scanner. `replace` would unmount ScanMain and
    // reset the camera permission state; we want the viewfinder + permission
    // to stay warm so the next scan is instant. The same target also
    // re-opens the manual-entry sheet in scanning state, so the user can
    // pivot from a failed scan straight to typing a UPC.
    navigation.navigate('upc-scanner');
  }, [navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: {
          flex: 1,
          backgroundColor: FIGMA_COLORS.screenBg,
        },
        bg: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: screenWidth,
          height: u(470),
        },
        content: {
          flex: 1,
          paddingHorizontal: u(24),
          paddingTop: insets.top + u(16),
        },
        actions: {
          alignItems: 'center',
          gap: u(12),
        },
      }),
    [insets.top, screenWidth, u],
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <TopToMiddleBg
        width={screenWidth}
        height={u(470)}
        style={styles.bg}
        preserveAspectRatio="none"
      />
      <View style={styles.content}>
        <FyngoScreenHeader
          u={u}
          title="Scan Result"
          onBack={handleRetry}
          titleMarginBottom={16}
        />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: u(60) }}>
          <FyngoEmptyState u={u} title={copy.title} description={copy.description} />
          <View style={[styles.actions, { marginTop: u(24) }]}>
            <ScanOrangeButton u={u} label={copy.primaryLabel} onPress={handleRetry} />
            {copy.showManualEntry ? (
              <ScanOrangeButton
                u={u}
                label={SCAN_COPY.enterUpcInstead}
                onPress={handleRetry}
              />
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}
