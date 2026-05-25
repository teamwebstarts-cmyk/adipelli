import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { BaseToastProps } from 'react-native-toast-message';
import { FigmaToastContent } from './FigmaToastContent';
import {
  FIGMA_TOAST_REF_W,
  parseFigmaToastCopy,
  type FigmaToastVariant,
  uFigmaToast,
} from '../constants/figmaToastTheme';

function FigmaToastMessage({
  props,
  type,
}: {
  props: BaseToastProps;
  type: FigmaToastVariant;
}) {
  const { width: screenW } = useWindowDimensions();
  const sx = screenW / FIGMA_TOAST_REF_W;
  const toastW = Math.min(uFigmaToast(385, sx), screenW - uFigmaToast(32, sx));
  const text1 = props.text1 ?? '';
  const text2 = props.text2 ?? '';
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
        onDismiss={props.hide}
      />
    </View>
  );
}

/** react-native-toast-message config — matches Figma 730:1234 / 730:2087 */
export const toastConfig = {
  success: (props: BaseToastProps) => (
    <FigmaToastMessage props={props} type="success" />
  ),
  error: (props: BaseToastProps) => (
    <FigmaToastMessage props={props} type="error" />
  ),
  info: (props: BaseToastProps) => (
    <FigmaToastMessage props={props} type="info" />
  ),
  warning: (props: BaseToastProps) => (
    <FigmaToastMessage props={props} type="warning" />
  ),
};
