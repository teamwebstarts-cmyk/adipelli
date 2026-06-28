import React, { useCallback, useEffect, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardEvent,
} from 'react-native';

import { AuthCardBackground } from '@/screens/Auth/authFigmaUi';
import { FIGMA_COLORS, FIGMA_SHADOWS } from '@/theme/figmaTheme';
import { FIGMA_FONT } from '@/theme/fonts';

import {
  WRITE_REVIEW_MODAL_COPY,
  WRITE_REVIEW_MODAL_ICONS,
  WRITE_REVIEW_MODAL_LAYOUT,
} from './writeReviewModalAssets';

type ScaleProps = { u: (n: number) => number; sx: number };

type WriteReviewModalProps = ScaleProps & {
  visible: boolean;
  screenWidth: number;
  bottomInset: number;
  onClose: () => void;
  onSubmit?: (payload: { rating: number; review: string }) => void;
  submitting?: boolean;
  initialRating?: number;
  initialReview?: string;
};

function ModalStarPicker({
  u,
  rating,
  onChange,
}: ScaleProps & {
  rating: number;
  onChange: (value: number) => void;
}) {
  const L = WRITE_REVIEW_MODAL_LAYOUT;
  const Filled = WRITE_REVIEW_MODAL_ICONS.starFilled;
  const Empty = WRITE_REVIEW_MODAL_ICONS.starEmpty;

  const starW = u(L.modalStarWidth);
  const starH = u(L.modalStarHeight);

  return (
    <View
      style={[
        styles.starRow,
        {
          width: '100%',
          height: u(L.modalStarsRowHeight),
          gap: u(L.modalStarGap),
          marginTop: u(L.starsMarginTop),
        },
      ]}
    >
      {Array.from({ length: 5 }, (_, index) => {
        const value = index + 1;
        const StarIcon = rating >= value ? Filled : Empty;
        return (
          <Pressable
            key={value}
            onPress={() => onChange(value)}
            accessibilityRole="button"
            accessibilityLabel={`Rate ${value} stars`}
            hitSlop={8}
            style={styles.starHit}
          >
            <StarIcon width={starW} height={starH} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function WriteReviewModal({
  u,
  sx,
  screenWidth,
  bottomInset,
  visible,
  onClose,
  onSubmit,
  submitting = false,
  initialRating = 0,
  initialReview = '',
}: WriteReviewModalProps) {
  const L = WRITE_REVIEW_MODAL_LAYOUT;
  const copy = WRITE_REVIEW_MODAL_COPY;
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = (event: KeyboardEvent) => {
      setKeyboardHeight(event.endCoordinates.height);
    };
    const onHide = () => setKeyboardHeight(0);
    const showSub = Keyboard.addListener(showEvent, onShow);
    const hideSub = Keyboard.addListener(hideEvent, onHide);
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    setRating(initialRating > 0 ? initialRating : 0);
    setReviewText(initialReview);
  }, [visible, initialRating, initialReview]);

  const handleClose = useCallback(() => {
    setReviewText('');
    setRating(0);
    onClose();
  }, [onClose]);

  const handleSubmit = useCallback(() => {
    if (submitting) return;
    if (!rating) {
      return;
    }
    if (!reviewText.trim()) {
      return;
    }
    onSubmit?.({ rating, review: reviewText.trim() });
  }, [onSubmit, rating, reviewText, submitting]);

  const sheetWidth = u(L.sheetWidth);
  const sheetBottom = keyboardHeight > 0 ? keyboardHeight : bottomInset > 0 ? bottomInset : 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFillObject}
          onPress={handleClose}
          accessibilityLabel="Close write review"
        />
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.sheetHost, { marginBottom: sheetBottom }]}
        >
          <View
            style={[
              styles.sheet,
              {
                width: sheetWidth,
                alignSelf: 'center',
                borderTopLeftRadius: u(L.sheetRadius),
                borderTopRightRadius: u(L.sheetRadius),
                paddingBottom: u(12),
              },
            ]}
          >
            <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
              <AuthCardBackground screenW={sheetWidth} sx={sx} />
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
              contentContainerStyle={{ paddingBottom: u(4) }}
            >
                  <View
                    style={{
                      alignSelf: 'center',
                      width: u(L.handleWidth),
                      height: u(L.handleHeight),
                      borderRadius: u(100),
                      backgroundColor: L.handleColor,
                      marginTop: u(L.handleMarginTop),
                    }}
                  />

                  <Text
                    style={{
                      marginTop: u(L.titleMarginTop),
                      fontFamily: FIGMA_FONT.semibold,
                      fontSize: u(L.titleSize),
                      lineHeight: u(L.titleLineHeight),
                      color: L.titleColor,
                      textAlign: 'center',
                      textTransform: 'capitalize',
                    }}
                  >
                    {copy.title}
                  </Text>

                  <Text
                    style={{
                      marginTop: u(L.subtitleMarginTop),
                      alignSelf: 'center',
                      maxWidth: u(L.subtitleMaxWidth),
                      fontFamily: FIGMA_FONT.regular,
                      fontSize: u(L.subtitleSize),
                      lineHeight: u(L.subtitleLineHeight),
                      color: L.subtitleColor,
                      textAlign: 'center',
                    }}
                  >
                    {copy.subtitle}
                  </Text>

                  <Text
                    style={{
                      marginTop: u(L.ratingPromptMarginTop),
                      fontFamily: FIGMA_FONT.regular,
                      fontSize: u(L.ratingPromptSize),
                      lineHeight: u(L.subtitleLineHeight),
                      color: L.subtitleColor,
                      textAlign: 'center',
                    }}
                  >
                    {copy.ratingPrompt}
                  </Text>

                  <ModalStarPicker u={u} sx={sx} rating={rating} onChange={setRating} />

                  <View style={{ width: u(L.contentWidth), alignSelf: 'center' }}>
                    <Text
                      style={{
                        marginTop: u(L.inputLabelMarginTop),
                        fontFamily: FIGMA_FONT.regular,
                        fontSize: u(L.inputLabelSize),
                        color: L.inputLabelColor,
                        letterSpacing: u(0.16),
                      }}
                    >
                      {copy.inputLabel}
                    </Text>

                    <TextInput
                      value={reviewText}
                      onChangeText={setReviewText}
                      placeholder={copy.inputPlaceholder}
                      placeholderTextColor={FIGMA_COLORS.placeholder}
                      multiline
                      textAlignVertical="top"
                      style={[
                        styles.input,
                        FIGMA_SHADOWS.field,
                        {
                          height: u(L.inputHeight),
                          borderRadius: u(L.inputRadius),
                          borderColor: L.inputBorderColor,
                          marginTop: u(L.inputMarginTop),
                          padding: u(L.inputPad),
                          fontSize: u(L.inputTextSize),
                          color: L.inputTextColor,
                          width: '100%',
                        },
                      ]}
                    />
                  </View>

                  <View style={{ alignSelf: 'center', marginTop: u(L.buttonMarginTop) }}>
                    <Pressable
                      onPress={handleSubmit}
                      disabled={submitting || !rating || !reviewText.trim()}
                      accessibilityRole="button"
                      accessibilityLabel={copy.submitLabel}
                      accessibilityState={{
                        disabled: submitting || !rating || !reviewText.trim(),
                      }}
                      style={({ pressed }) => [
                        styles.submitButton,
                        {
                          width: u(L.buttonWidth),
                          height: u(L.buttonHeight),
                          borderRadius: u(L.buttonRadius),
                          opacity:
                            submitting || !rating || !reviewText.trim()
                              ? 0.5
                              : pressed
                                ? 0.92
                                : 1,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontFamily: FIGMA_FONT.semibold,
                          fontSize: u(L.buttonTextSize),
                          lineHeight: u(23),
                          color: '#ffffff',
                          letterSpacing: u(L.buttonLetterSpacing),
                          textTransform: 'uppercase',
                        }}
                      >
                        {submitting ? 'Submitting...' : copy.submitLabel}
                      </Text>
                    </Pressable>
                  </View>
            </ScrollView>
          </View>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheetHost: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  starHit: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
  },
  submitButton: {
    backgroundColor: '#fe5200',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
