import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { ToastConfigParams } from 'react-native-toast-message';
import { FigmaToastContent } from './FigmaToastContent';
import {
  FIGMA_TOAST_REF_W,
  parseFigmaToastCopy,
  type FigmaToastVariant,
  uFigmaToast,
} from '../constants/figmaToastTheme';

function FigmaToastMessage({
  params,
  type,
}: {
  params: ToastConfigParams<object>;
  type: FigmaToastVariant;
}) {
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_TOAST_REF_W;
  const toastW = Math.min(uFigmaToast(385, sx), screenW - uFigmaToast(32, sx));
  const text1 = params.text1 ?? '';
  const text2 = params.text2 ?? '';
  const { title, body } = text2
    ? { title: text1, body: text2 }
    : parseFigmaToastCopy(text1);

  return (
    <View style={{ width: toastW, alignSelf: 'center' }}>
      <FigmaToastContent
        title={title}
        body={body}
        type={type}
        scale={sx}
        width={toastW}
        onDismiss={() => params.hide()}
      />
    </View>
  );
}

/** react-native-toast-message config — Figma 730:1495 / 1496 / 1801 / 2076 / 2346 */
export const toastConfig = {
  success: (params: ToastConfigParams<object>) => (
    <FigmaToastMessage params={params} type="success" />
  ),
  error: (params: ToastConfigParams<object>) => (
    <FigmaToastMessage params={params} type="error" />
  ),
  info: (params: ToastConfigParams<object>) => (
    <FigmaToastMessage params={params} type="info" />
  ),
  warning: (params: ToastConfigParams<object>) => (
    <FigmaToastMessage params={params} type="warning" />
  ),
};
