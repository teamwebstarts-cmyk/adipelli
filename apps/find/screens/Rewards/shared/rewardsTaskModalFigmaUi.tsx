import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, LinearGradient as SvgLinearGradient, Stop, Defs } from 'react-native-svg';

import { FIGMA_FONT } from '@/theme/fonts';

import {
  REWARDS_ICONS,
  REWARDS_SHARED_LAYOUT,
} from './rewardsSharedAssets';

type ScaleProps = { u: (n: number) => number };

export type RewardsTaskModalData = {
  heading: string;
  subHeading?: string;
  expiresDate: string;
  progressText: string;
  progressPercent: number;
  done: boolean;
  /** True when the task's expiresAt is in the past. */
  expired?: boolean;
};

export function RewardsTaskModalContent({
  u,
  task,
  onScanPress,
}: ScaleProps & {
  task: RewardsTaskModalData;
  onScanPress?: () => void;
}) {
  const CalendarIcon = REWARDS_ICONS.calendar;
  const L = REWARDS_SHARED_LAYOUT;
  const progressWidth = `${Math.min(100, Math.max(0, task.progressPercent))}%` as `${number}%`;

  return (
    <View style={styles.root}>
      <View style={[styles.handleWrap, { paddingTop: u(12) }]}>
        <View
          style={[
            styles.handle,
            { width: u(60), height: u(5), borderRadius: u(100) },
          ]}
        />
      </View>

      <View style={[styles.headerRow, { paddingHorizontal: u(22), paddingTop: u(8) }]}>
        {/* New task badge icon from Figma */}
        <Svg width={u(36)} height={u(36)} viewBox="0 0 31 31" fill="none">
          <Defs>
            <SvgLinearGradient id="tg0" x1="0.917" y1="0.808" x2="23.517" y2="26.652" gradientUnits="userSpaceOnUse">
              <Stop stopColor="white" stopOpacity={0.4} />
              <Stop offset={1} stopColor="white" stopOpacity={0} />
            </SvgLinearGradient>
            <SvgLinearGradient id="tg1" x1="19.325" y1="12.024" x2="8.468" y2="12.378" gradientUnits="userSpaceOnUse">
              <Stop stopColor="white" />
              <Stop offset={1} stopColor="white" stopOpacity={0.2} />
            </SvgLinearGradient>
          </Defs>
          {/* Orange badge shape */}
          <Path
            d="M28.036 12.1221L27.0175 11.104C26.6214 10.708 26.3951 10.1707 26.3951 9.60649V8.1486C26.3951 5.80126 24.4854 3.8937 22.1372 3.8937H20.6802C20.1144 3.8937 19.5769 3.66603 19.1808 3.2701L18.1482 2.23925C16.479 0.584802 13.7771 0.584802 12.1221 2.25198L11.1036 3.2701C10.7075 3.66603 10.17 3.8937 9.60415 3.8937H8.14714C5.79895 3.8937 3.88928 5.80126 3.88928 8.1486V9.59094C3.88928 10.1707 3.66295 10.708 3.26687 11.104L2.23424 12.1377C0.579188 13.8048 0.593334 16.5071 2.24838 18.1601L3.26687 19.1641C3.66295 19.5742 3.88928 20.1115 3.88928 20.6786V22.1336C3.88928 24.481 5.79895 26.3914 8.14714 26.3914H9.60415C10.17 26.3914 10.7075 26.6162 11.1036 27.0121L12.1362 28.0458C12.9708 28.866 14.06 29.2746 15.1493 29.2746C16.2385 29.2746 17.3277 28.866 18.1623 28.0303L19.1808 27.0121C19.5769 26.6162 20.1144 26.3914 20.6802 26.3914H22.1372C24.4854 26.3914 26.3951 24.481 26.3951 22.1336V20.6786C26.3951 20.1115 26.6214 19.5742 27.0175 19.1782L28.0219 18.1743C28.8565 17.3272 29.295 16.2512 29.2808 15.1199C29.2808 13.9887 28.8423 12.914 28.036 12.1221Z"
            fill="#FE5200"
          />
          {/* White gradient shimmer overlay */}
          <Path
            d="M28.036 12.1221L27.0175 11.104C26.6214 10.708 26.3951 10.1707 26.3951 9.60649V8.1486C26.3951 5.80126 24.4854 3.8937 22.1372 3.8937H20.6802C20.1144 3.8937 19.5769 3.66603 19.1808 3.2701L18.1482 2.23925C16.479 0.584802 13.7771 0.584802 12.1221 2.25198L11.1036 3.2701C10.7075 3.66603 10.17 3.8937 9.60415 3.8937H8.14714C5.79895 3.8937 3.88928 5.80126 3.88928 8.1486V9.59094C3.88928 10.1707 3.66295 10.708 3.26687 11.104L2.23424 12.1377C0.579188 13.8048 0.593334 16.5071 2.24838 18.1601L3.26687 19.1641C3.66295 19.5742 3.88928 20.1115 3.88928 20.6786V22.1336C3.88928 24.481 5.79895 26.3914 8.14714 26.3914H9.60415C10.17 26.3914 10.7075 26.6162 11.1036 27.0121L12.1362 28.0458C12.9708 28.866 14.06 29.2746 15.1493 29.2746C16.2385 29.2746 17.3277 28.866 18.1623 28.0303L19.1808 27.0121C19.5769 26.6162 20.1144 26.3914 20.6802 26.3914H22.1372C24.4854 26.3914 26.3951 24.481 26.3951 22.1336V20.6786C26.3951 20.1115 26.6214 19.5742 27.0175 19.1782L28.0219 18.1743C28.8565 17.3272 29.295 16.2512 29.2808 15.1199C29.2808 13.9887 28.8423 12.914 28.036 12.1221Z"
            fill="url(#tg0)"
          />
          {/* % symbol paths */}
          <Path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12.3773 19.6446C12.1509 19.885 11.8397 20.0123 11.5002 20.0123C11.1749 20.0123 10.8637 19.885 10.6373 19.6446C10.1564 19.1639 10.1564 18.372 10.6373 17.8912L17.9082 10.623C18.3892 10.1436 19.1672 10.1436 19.6482 10.623C20.1291 11.1037 20.1291 11.897 19.6482 12.3778L12.3773 19.6446ZM18.7851 20.0122C18.0919 20.0122 17.5402 19.4607 17.5402 18.7678C17.5402 18.0905 18.0919 17.5376 18.7851 17.5376C19.4641 17.5376 20.0157 18.0905 20.0157 18.7678C20.0157 19.4607 19.4641 20.0122 18.7851 20.0122ZM12.745 11.4997C12.745 10.821 12.1933 10.2695 11.5144 10.2695C10.8354 10.2695 10.2695 10.821 10.2695 11.4997C10.2695 12.194 10.8354 12.7441 11.5144 12.7441C12.1933 12.7441 12.745 12.194 12.745 11.4997Z"
            fill="url(#tg1)"
          />
        </Svg>
        <Text style={[styles.taskTitle, { fontSize: u(24), lineHeight: u(35), marginLeft: u(12) }]}>
          Task
        </Text>
      </View>

      <LinearGradient
        colors={['#ffffff', '#fff7f2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.infoCard,
          {
            marginHorizontal: u(22),
            marginTop: u(16),
            borderRadius: u(15),
            paddingHorizontal: u(18),
            paddingVertical: u(16),
          },
        ]}
      >
        <Text style={[styles.infoTitle, { fontSize: u(16), lineHeight: u(22) }]}>{task.heading}</Text>
        {task.subHeading ? (
          <Text style={[styles.infoBody, { fontSize: u(14), lineHeight: u(20), marginTop: u(6) }]}>
            {task.subHeading}
          </Text>
        ) : (
          <Text style={[styles.infoBody, { fontSize: u(14), lineHeight: u(20), marginTop: u(6) }]}>
            Scan receipts from eligible stores. Reach the task goal to get the reward. We add the reward when you finish.
          </Text>
        )}
      </LinearGradient>

      <LinearGradient
        colors={['#ffffff', '#fff7f2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[
          styles.expiresCard,
          {
            marginHorizontal: u(22),
            marginTop: u(12),
            borderRadius: u(15),
            paddingHorizontal: u(14),
            paddingVertical: u(14),
          },
        ]}
      >
        <View
          style={[
            styles.iconTile,
            { width: u(45), height: u(45), borderRadius: u(10) },
          ]}
        >
          <CalendarIcon width={u(20)} height={u(22)} />
        </View>
        <View style={{ marginLeft: u(10) }}>
          <Text
            style={[
              styles.expiresLabel,
              { fontSize: u(14), letterSpacing: u(0.7) },
            ]}
          >
            Expires
          </Text>
          <Text style={[styles.expiresDate, { fontSize: u(16), lineHeight: u(20), marginTop: u(4) }]}>
            {task.expiresDate}
          </Text>
        </View>
      </LinearGradient>

      <View
        style={[
          styles.progressCard,
          {
            marginHorizontal: u(22),
            marginTop: u(12),
            borderRadius: u(15),
            paddingHorizontal: u(20),
            paddingVertical: u(18),
          },
        ]}
      >
        <View style={styles.progressHeader}>
          <Text style={[styles.progressTitle, { fontSize: u(16), lineHeight: u(22) }]}>
            Progress
          </Text>
          <Text style={[styles.progressValue, { fontSize: u(14), lineHeight: u(20) }]}>{task.progressText}</Text>
        </View>
        <View
          style={[
            styles.progressTrack,
            {
              marginTop: u(14),
              height: u(L.progressBarHeight),
              borderRadius: u(100),
            },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: progressWidth,
                height: u(L.progressBarHeight),
                borderRadius: u(100),
              },
            ]}
          />
        </View>
      </View>

      {task.expired ? (
        <Text style={[styles.expiredBanner, { fontSize: u(14), marginHorizontal: u(22), marginVertical: u(20) }]}>
          This offer has expired and is no longer claimable.
        </Text>
      ) : !task.done && onScanPress ? (
        <Pressable
          onPress={onScanPress}
          accessibilityRole="button"
          accessibilityLabel="Scan receipt"
          style={[
            styles.scanBtn,
            {
              marginHorizontal: u(22),
              marginTop: u(16),
              marginBottom: u(24),
              height: u(52),
              borderRadius: u(12),
            },
          ]}
        >
          <Text style={[styles.scanBtnText, { fontSize: u(16) }]}>Scan receipt</Text>
        </Pressable>
      ) : task.done ? (
        <Text style={[styles.doneBanner, { fontSize: u(14), marginHorizontal: u(22), marginVertical: u(20) }]}>
          Offer finished — reward applied.
        </Text>
      ) : null}
    </View>
  );
}

export function RewardsTaskDetailSheet({
  u,
  visible,
  bottomInset,
  task,
  onClose,
  onScanPress,
}: ScaleProps & {
  visible: boolean;
  bottomInset: number;
  task: RewardsTaskModalData | null;
  onClose: () => void;
  onScanPress?: () => void;
}) {
  if (!task) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={sheetStyles.root}>
        <Pressable style={sheetStyles.backdrop} onPress={onClose} accessibilityLabel="Close task details" />
        <View style={[sheetStyles.host, { paddingBottom: Math.max(bottomInset, 12) }]}>
          <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
            <RewardsTaskModalContent u={u} task={task} onScanPress={onScanPress} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const sheetStyles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  host: {
    width: '100%',
  },
});

const styles = StyleSheet.create({
  root: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
  },
  handle: {
    backgroundColor: '#d9d9d9',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  taskTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#101010',
    textTransform: 'capitalize',
  },
  infoCard: {
    borderWidth: 1,
    borderColor: '#ffe4ce',
  },
  infoTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  infoBody: {
    fontFamily: FIGMA_FONT.regular,
    color: '#3f3f3f',
  },
  expiresCard: {
    borderWidth: 1,
    borderColor: '#ffe4ce',
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconTile: {
    backgroundColor: '#fff5ee',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiresLabel: {
    fontFamily: FIGMA_FONT.medium,
    color: '#63270b',
    textTransform: 'uppercase',
  },
  expiresDate: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#0f0f0f',
  },
  progressCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,206,183,0.6)',
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTitle: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000000',
    textTransform: 'capitalize',
  },
  progressValue: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#000d11',
    textTransform: 'capitalize',
  },
  progressTrack: {
    backgroundColor: '#ffecdf',
    overflow: 'hidden',
  },
  progressFill: {
    backgroundColor: '#fe5200',
  },
  scanBtn: {
    backgroundColor: '#fe5200',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBtnText: {
    fontFamily: FIGMA_FONT.semibold,
    color: '#ffffff',
    textTransform: 'capitalize',
  },
  doneBanner: {
    fontFamily: FIGMA_FONT.medium,
    color: '#15803d',
    textAlign: 'center',
  },
  expiredBanner: {
    fontFamily: FIGMA_FONT.medium,
    color: '#64748B',
    textAlign: 'center',
  },
});
