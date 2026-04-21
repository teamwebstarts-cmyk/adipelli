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
  card: {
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
  cardIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  cardTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: isSmallScreen ? 14 : 15,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
    lineHeight: isSmallScreen ? 20 : 22,
  },
  cardBody: {
    fontSize: isSmallScreen ? 13 : 14,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: isSmallScreen ? 20 : 22,
  },
  emailLink: {
    fontSize: isSmallScreen ? 14 : 15,
    fontWeight: '600',
    color: '#166534',
    marginTop: 8,
    textDecorationLine: 'underline',
  },
  bulletList: {
    marginTop: 8,
  },
  bulletItem: {
    fontSize: isSmallScreen ? 13 : 14,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: isSmallScreen ? 22 : 24,
    paddingLeft: 4,
  },
  bulletRow: {
    marginTop: 4,
  },
  bottomSpacer: {
    height: isSmallScreen ? 40 : 48,
  },
});
