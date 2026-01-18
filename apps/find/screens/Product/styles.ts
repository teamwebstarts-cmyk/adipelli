import { StyleSheet, Dimensions, Platform } from "react-native";
const { width, height } = Dimensions.get('window');

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC', // Slate 50
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },

  // --- HEADER GRADIENT (Purple Top) ---
  headerGradient: {
    width: '100%',
    paddingTop: Platform.OS === 'ios' ? 60 : 50,
    paddingBottom: 40,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    zIndex: 0,
  },

  // --- NAV BAR (Inside Gradient) ---
  navBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)', // Glass effect
    alignItems: 'center',
    justifyContent: 'center',
  },

  // --- MAIN CONTENT CARD (Matches Station Profile) ---
  headerContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginHorizontal: 20,
    marginTop: -30, // Overlap effect
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 24,
  },

  // Product Image inside the card
  prodImageContainer: {
    width: '100%',
    height: 180, // Reduced from 250
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  prodImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },

  // --- MAIN CONTENT START ---
  // --- MAIN CONTENT START ---
  mainContent: {
    flex: 1,
    // marginTop removed as we use headerContainer
    backgroundColor: 'transparent',
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  // --- HEAD (Title/Price) ---
  headerSection: {
    marginBottom: 24,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  categoryTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryTagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },

  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    lineHeight: 32,
    marginBottom: 12,
  },

  stockRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  stockTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7', // Green 100
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
    alignSelf: 'flex-start', // Ensure it doesn't stretch
  },
  stockTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#166534',
  },
  stockTagOut: {
    backgroundColor: '#FEE2E2',
  },
  stockTagOutText: {
    color: '#991B1B',
  },

  // --- STORE CARD (Redesigned) ---
  storeCard: {
    flexDirection: 'row',
    alignItems: 'center', // Can align-items: 'flex-start' if needed for very tall content, but center usually looks balanced with icon
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    marginBottom: 24,
    // Add Shadow/Elevation
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(124, 58, 237, 0.1)', // Subtle purple border
    minHeight: 90, // Increased height as requested
  },
  storeIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#F5F3FF', // Light purple bg
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#EDE9FE',
  },
  storeInfoColumn: {
    flex: 1,
    marginRight: 8,
  },
  storeNameLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  storeNameValue: {
    fontSize: 18, // Increased font size
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 8,
    lineHeight: 24, // Better line height for wrapping
  },
  storeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap', // Allow wrapping if tags get too long
    gap: 12,
  },
  storeMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  storeMetaText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },

  // --- SECTIONS ---
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 24,
    color: '#475569',
  },

  // --- SPECS SCROLL ---
  specsScroll: {
    gap: 12,
    paddingRight: 20,
  },
  specItem: {
    width: 100,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
  },
  specIcon: {
    marginBottom: 8,
  },
  specLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 2,
    textAlign: 'center',
  },
  specValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },

  // --- FEATURES LIST ---
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start', // Top align for multiline
    marginBottom: 10,
  },
  featureBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#7C3AED',
    marginTop: 7,
    marginRight: 10,
  },
  featureText: {
    fontSize: 14,
    color: '#475569',
    flex: 1,
    lineHeight: 20,
  },


});