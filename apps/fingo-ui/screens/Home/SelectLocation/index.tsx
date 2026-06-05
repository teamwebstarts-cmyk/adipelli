import React, { useMemo, useState } from 'react';

import {

  KeyboardAvoidingView,

  Platform,

  Pressable,

  ScrollView,

  StatusBar,

  StyleSheet,

  Text,

  View,

} from 'react-native';

import { useNavigation } from '@react-navigation/native';

import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useSafeAreaInsets } from 'react-native-safe-area-context';



import {

  SEARCH_EMPTY_LAYOUT,

} from '@/components/common/emptyStateAssets';

import type { HomeStackParamList } from '@/navigation/types';

import { FIGMA_FONT } from '@/theme/fonts';

import { useFigmaScale } from '@/hooks/useFigmaScale';

import { FyngoSearchBar } from '@/components/search';

import { HOME_CARD_SHADOW } from '../homeFigmaUi';

import { AuthCardBackground } from '../../Auth/authFigmaUi';

import {

  SELECT_LOCATION_DEFAULT_ADDRESS,

  SELECT_LOCATION_RECENT_LOCATIONS,

  SELECT_LOCATION_SEARCH_PLACES,

  type SelectLocationRecent,

} from '../selectLocationScreenAssets';



import BackArrowIcon from '@/assets/icons/auth/sign-in/icon-back-arrow.svg';

import LocationPinOrangeSmall from '@/assets/icons/home scree/location-pin-orange-small.svg';

import MapIconOrange from '@/assets/icons/home scree/map-icon-orange-new.svg';

import ChevronRightBlack from '@/assets/icons/home scree/chevron-right-black.svg';

import TrashIcon from '@/assets/icons/home scree/trash.svg';

import TopToMiddleBg from '@/assets/images/auth/sign-in/background gradients  withi is usie some of the sceene for top to middle.svg';



type NavProp = NativeStackNavigationProp<HomeStackParamList, 'SelectLocation'>;



function filterLocations(

  items: SelectLocationRecent[],

  query: string,

): SelectLocationRecent[] {

  const q = query.trim().toLowerCase();

  if (!q) return items;

  return items.filter(

    (loc) =>

      loc.address.toLowerCase().includes(q) ||

      loc.title.toLowerCase().includes(q),

  );

}



export default function SelectLocationScreen() {

  const navigation = useNavigation<NavProp>();

  const { sx, u, screenWidth } = useFigmaScale();

  const insets = useSafeAreaInsets();



  const [searchQuery, setSearchQuery] = useState('');

  const [recentLocations, setRecentLocations] = useState<SelectLocationRecent[]>(
    SELECT_LOCATION_RECENT_LOCATIONS,
  );



  const handleDelete = (id: string) => {

    setRecentLocations((prev) => prev.filter((item) => item.id !== id));

  };



  const searchResults = useMemo(

    () => filterLocations(SELECT_LOCATION_SEARCH_PLACES, searchQuery),

    [searchQuery],

  );



  const filteredRecent = useMemo(

    () => filterLocations(recentLocations, searchQuery),

    [searchQuery, recentLocations],

  );



  const trimmedQuery = searchQuery.trim();

  const showSearchResults = trimmedQuery.length > 0;

  const showSearchMatches = showSearchResults && searchResults.length > 0;



  const styles = useMemo(() => {

    return StyleSheet.create({

      container: {

        flex: 1,

      },

      content: {

        flex: 1,

      },

      headerContainer: {

        paddingTop: insets.top + u(16),

        paddingBottom: u(12),
        paddingHorizontal: u(21.64),

      },

      backButton: {

        width: u(35),

        height: u(35),

        borderRadius: u(10),

        backgroundColor: '#ffffff',

        alignItems: 'center',

        justifyContent: 'center',

        borderWidth: 1,

        borderColor: '#ffe6d5',

        marginBottom: u(20),

      },

      title: {

        fontFamily: FIGMA_FONT.semibold,

        fontSize: u(28),

        lineHeight: u(35),

        color: '#000000',

        marginBottom: u(20),

      },

      sectionTitle: {

        fontFamily: FIGMA_FONT.regular,

        fontSize: u(20),

        lineHeight: u(35),

        color: '#070606',

        marginTop: u(12),

        marginBottom: u(16),

      },

      sectionTitleBold: {

        fontFamily: FIGMA_FONT.semibold,

      },

      card: {

        flexDirection: 'row',

        alignItems: 'center',

        backgroundColor: '#ffffff',

        borderWidth: 1,

        borderColor: '#ffe6d5',

        borderRadius: u(15),

        padding: u(12),

        marginBottom: u(16),
        width: u(SEARCH_EMPTY_LAYOUT.contentWidth),
        alignSelf: 'center',

        ...HOME_CARD_SHADOW,

      },

      cardContent: {

        flex: 1,

        marginLeft: u(12),

        marginRight: u(8),

      },

      cardTitle: {

        fontFamily: FIGMA_FONT.semibold,

        fontSize: u(16),

        color: '#000000',

        marginBottom: u(4),

      },

      cardAddress: {

        fontFamily: FIGMA_FONT.medium,

        fontSize: u(13),

        color: '#8a8a8a',

      },

      deleteButton: {

        padding: u(8),

      },

      scrollArea: {

        flex: 1,

      },

      scrollContent: {

        paddingHorizontal: u(21.64),
        paddingBottom: u(32),
        // Prevent card shadows being clipped at edges.
        paddingTop: u(2),

      },

      iconContainer: {

        width: u(70),

        height: u(70),

        borderRadius: u(15),

        borderWidth: 1,

        borderColor: '#ffe6d5',

        backgroundColor: '#FFF3EE',

        alignItems: 'center',

        justifyContent: 'center',

      },

    });

  }, [insets.top, u]);



  const renderLocationCard = (

    item: SelectLocationRecent,

    options?: { deletable?: boolean },

  ) => (

    <View key={item.id} style={styles.card}>

      <View style={styles.iconContainer}>

        <LocationPinOrangeSmall width={u(36.19)} height={u(36)} />

      </View>

      <View style={styles.cardContent}>

        <Text style={styles.cardTitle}>{item.title}</Text>

        <Text style={styles.cardAddress}>{item.address}</Text>

      </View>

      {options?.deletable ? (

        <Pressable

          onPress={() => handleDelete(item.id)}

          accessibilityRole="button"

          accessibilityLabel={`Delete ${item.address}`}

          style={styles.deleteButton}

          hitSlop={8}

        >

          <TrashIcon width={u(17)} height={u(18)} />

        </Pressable>

      ) : (

        <ChevronRightBlack width={u(9)} height={u(15)} />

      )}

    </View>

  );



  return (

    <View style={styles.container}>

      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#ffffff' }]}>

        <TopToMiddleBg

          width={screenWidth}

          height={u(SEARCH_EMPTY_LAYOUT.headerGradientHeight)}

          preserveAspectRatio="none"

          style={{ position: 'absolute', top: 0, left: 0 }}

        />

        <AuthCardBackground screenW={screenWidth} sx={sx} />

      </View>

      <KeyboardAvoidingView

        style={{ flex: 1 }}

        behavior={Platform.OS === 'ios' ? 'padding' : undefined}

      >

        <View style={styles.content}>

          <View style={styles.headerContainer}>

            <Pressable

              onPress={() => navigation.goBack()}

              accessibilityRole="button"

              accessibilityLabel="Go back"

              style={[styles.backButton]}

            >

              <BackArrowIcon width={u(8)} height={u(13)} />

            </Pressable>

            <Text style={styles.title}>Select Location</Text>

            <FyngoSearchBar

              u={u}

              value={searchQuery}

              onChangeText={setSearchQuery}

              placeholder="search for area, street name..."

              marginBottom={24}

            />

          </View>



          <ScrollView

            style={styles.scrollArea}

            contentContainerStyle={styles.scrollContent}

            showsVerticalScrollIndicator={false}

            keyboardShouldPersistTaps="handled"

          >

            <Pressable

              onPress={() => navigation.navigate('Home')}

              style={({ pressed }) => [

                styles.card,

                { opacity: pressed ? 0.9 : 1 },

              ]}

            >

              <View style={styles.iconContainer}>

                <LocationPinOrangeSmall width={u(36.19)} height={u(36)} />

              </View>

              <View style={styles.cardContent}>

                <Text style={styles.cardTitle}>Use Current Location</Text>

                <Text style={styles.cardAddress}>{SELECT_LOCATION_DEFAULT_ADDRESS}</Text>

              </View>

              <ChevronRightBlack width={u(9)} height={u(15)} />

            </Pressable>



            <Pressable

              onPress={() => navigation.navigate('SelectOnMap')}

              style={({ pressed }) => [

                styles.card,

                { opacity: pressed ? 0.9 : 1 },

              ]}

            >

              <View style={styles.iconContainer}>

                <MapIconOrange width={u(35.38)} height={u(36)} />

              </View>

              <View style={styles.cardContent}>

                <Text style={styles.cardTitle}>Select On Map</Text>

                <Text style={styles.cardAddress}>Choose Location Manualjy</Text>

              </View>

              <ChevronRightBlack width={u(9)} height={u(15)} />

            </Pressable>



            {showSearchMatches ? (

              <>

                <Text style={styles.sectionTitle}>

                  Search <Text style={styles.sectionTitleBold}>Results</Text>

                </Text>

                {searchResults.map((item) => renderLocationCard(item))}

              </>

            ) : null}



            {filteredRecent.length > 0 ? (

              <>

                <Text style={styles.sectionTitle}>

                  Recent <Text style={styles.sectionTitleBold}>Locations</Text>

                </Text>

                {filteredRecent.map((item) =>

                  renderLocationCard(item, { deletable: true }),

                )}

              </>

            ) : null}

          </ScrollView>

        </View>

      </KeyboardAvoidingView>

    </View>

  );

}

