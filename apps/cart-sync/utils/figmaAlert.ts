import { Alert as RNAlert, type AlertButton, type AlertOptions } from 'react-native';

export type FigmaAlertButton = {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'primary' | 'danger';
};

export type FigmaAlertConfig = {
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  buttons?: FigmaAlertButton[];
  /** Called when the sheet is dismissed without a primary action (backdrop / back). */
  onDismiss?: () => void;
};

type ShowFigmaAlertFn = (config: FigmaAlertConfig) => void;

let showFigmaAlert: ShowFigmaAlertFn | null = null;

export function initFigmaAlert(handler: ShowFigmaAlertFn) {
  showFigmaAlert = handler;
}

function inferAlertType(title: string, buttons?: AlertButton[]): FigmaAlertConfig['type'] {
  const t = title.toLowerCase();
  if (t.includes('error') || t.includes('failed') || t.includes('fail') || t.includes('denied')) {
    return 'error';
  }
  if (
    t.includes('success') ||
    t.includes('saved') ||
    t.includes('updated') ||
    t.includes('published') ||
    t.includes('deleted successfully') ||
    t.includes('password updated')
  ) {
    return 'success';
  }
  if (buttons && buttons.length > 1) return 'warning';
  if (t.includes('confirm') || t.includes('warning') || t.includes('delete') || t.includes('?')) {
    return 'warning';
  }
  return 'info';
}

function mapButtons(buttons?: AlertButton[]): FigmaAlertButton[] {
  if (!buttons || buttons.length === 0) {
    return [{ text: 'OK', style: 'primary' }];
  }

  return buttons.map((btn) => ({
    text: btn.text ?? 'OK',
    onPress: btn.onPress ? () => btn.onPress?.() : undefined,
    style:
      btn.style === 'destructive'
        ? 'danger'
        : btn.style === 'cancel'
          ? 'default'
          : 'primary',
  }));
}

function alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions): void {
  const resolvedMessage = typeof message === 'string' ? message : '';
  const config: FigmaAlertConfig = {
    title,
    message: resolvedMessage,
    type: inferAlertType(title, buttons),
    buttons: mapButtons(buttons),
  };

  if (showFigmaAlert) {
    showFigmaAlert({
      ...config,
      onDismiss: options?.onDismiss,
    });
    return;
  }

  RNAlert.alert(title, resolvedMessage, buttons, options);
}

/** Drop-in replacement for `Alert` from react-native (Figma bottom sheet UI). */
const figmaAlert = { alert };

export default figmaAlert;
