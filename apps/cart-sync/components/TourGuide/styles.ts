import { StyleSheet, Dimensions, Platform } from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(31, 41, 55, 0.35)',
  },
  highlightContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  highlightTop: {
    backgroundColor: 'rgba(31, 41, 55, 0.35)',
  },
  highlightBottom: {
    backgroundColor: 'rgba(31, 41, 55, 0.35)',
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  highlightLeft: {
    backgroundColor: 'rgba(31, 41, 55, 0.35)',
  },
  highlightRight: {
    backgroundColor: 'rgba(31, 41, 55, 0.35)',
  },
  highlightCutout: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ffc508',
    borderStyle: 'dashed',
    borderRadius: 8,
  },
  tooltip: {
    position: 'absolute',
    width: SCREEN_WIDTH - 40,
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  tooltipContent: {
    width: '100%',
  },
  tooltipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepIndicator: {
    justifyContent: 'center',
  },
  stepIndicatorText: {
    fontFamily: 'Parkinsans_500Medium',
    fontSize: 16,
    color: '#083b30',
    letterSpacing: 0.8,
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  tooltipTitle: {
    fontFamily: 'Parkinsans_600SemiBold',
    fontSize: 20,
    color: '#070606',
    marginBottom: 8,
    textTransform: 'capitalize',
  },
  tooltipDescription: {
    fontFamily: 'Parkinsans_400Regular',
    fontSize: 14,
    lineHeight: 23,
    color: '#515151',
    marginBottom: 24,
  },
  tooltipFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navButton: {
    width: 146,
    height: 45,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#dbdbdb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navButtonText: {
    fontFamily: 'Parkinsans_500Medium',
    fontSize: 16,
    color: '#070606',
    textTransform: 'uppercase',
  },
  footerSpacer: {
    flex: 1,
  },
  nextButton: {
    width: 120,
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextButtonText: {
    fontFamily: 'Parkinsans_500Medium',
    fontSize: 16,
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
});
