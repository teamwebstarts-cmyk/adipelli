import { StyleSheet } from 'react-native';
import { isSmallScreen } from '../../utils/responsive';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  section: {
    marginTop: isSmallScreen ? 16 : 20,
    paddingHorizontal: isSmallScreen ? 16 : 18,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: isSmallScreen ? 8 : 10,
    marginLeft: 2,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: isSmallScreen ? 14 : 16,
    marginBottom: isSmallScreen ? 10 : 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  faqQuestion: {
    fontSize: isSmallScreen ? 14 : 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
    letterSpacing: -0.2,
    lineHeight: isSmallScreen ? 20 : 22,
  },
  faqAnswer: {
    fontSize: isSmallScreen ? 13 : 14,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: isSmallScreen ? 20 : 22,
  },
  faqBullet: {
    marginLeft: 4,
    marginTop: 4,
  },
  bottomSpacer: {
    height: isSmallScreen ? 40 : 48,
  },
});
