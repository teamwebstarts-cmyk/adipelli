import React, { useCallback, useMemo, useState } from 'react';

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

import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';

import type { RouteProp } from '@react-navigation/native';

import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useSafeAreaInsets } from 'react-native-safe-area-context';



import {
  SEARCH_EMPTY_LAYOUT,
} from '@/components/common/emptyStateAssets';
import { FyngoEmptyState } from '@/components/common/FyngoEmptyState';

import type { HomeStackParamList } from '@/navigation/types';

import { FIGMA_FONT } from '@/theme/fonts';

import { useFigmaScale } from '@/hooks/useFigmaScale';

import { FyngoSearchBar } from '@/components/search';

import { SEARCH_BAR_SHADOW } from '@/components/search/searchBarAssets';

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

type RouteProps = RouteProp<HomeStackParamList, 'SelectLocation'>;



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

function LocationCard({
  u,
  styles,
  onPress,
  icon,
  title,
  address,
  rightElement,
}: {
  u: (n: number) => number;
  styles: any;
  onPress?: () => void;
  icon: React.ReactNode;
  title: string;
  address: string;
  rightElement?: React.ReactNode;
}) {
  const cardContent = (
    <>
      <View style={styles.iconContainer}>
        {icon}
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardAddress}>{address}</Text>
      </View>
      {rightElement}
    </>
  );

  const shadowLayer = (
    <View
      style={[
        styles.shadowLayer,
        SEARCH_BAR_SHADOW,
        {
          borderRadius: u(15),
          top: u(10),
          left: u(10),
          right: u(10),
          bottom: u(10),
        },
      ]}
    />
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.cardContainer,
          { opacity: pressed ? 0.9 : 1 },
        ]}
      >
        {shadowLayer}
        <View style={styles.cardBody}>
          {cardContent}
        </View>
      </Pressable>
    );
  }

  return (
    <View style={styles.cardContainer}>
      {shadowLayer}
      <View style={styles.cardBody}>
        {cardContent}
      </View>
    </View>
  );
}

export default function SelectLocationScreen() {

  const navigation = useNavigation<NavProp>();
  const route = useRoute<RouteProps>();

  const { sx, u, screenWidth } = useFigmaScale();

  const insets = useSafeAreaInsets();



  const [searchQuery, setSearchQuery] = useState('');

  const [recentLocations, setRecentLocations] = useState<SelectLocationRecent[]>(
    SELECT_LOCATION_RECENT_LOCATIONS,
  );

  useFocusEffect(
    useCallback(() => {
      if (route.params?.address) {
        const newAddress = route.params.address;
        setRecentLocations((prev) => {
          if (prev.some((item) => item.address === newAddress)) {
            return prev;
          }
          return [
            {
              id: String(Date.now()),
              title: 'Selected Location',
              address: newAddress,
            },
            ...prev,
          ];
        });
        navigation.setParams({ address: undefined } as any);
      }
    }, [route.params?.address, navigation])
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

        paddingBottom: 0,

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

      cardContainer: {
        position: 'relative',
        width: u(SEARCH_EMPTY_LAYOUT.contentWidth),
        alignSelf: 'center',
        marginBottom: u(16),
        overflow: 'visible',
      },
      cardBody: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#ffe6d5',
        borderRadius: u(15),
        padding: u(12),
        width: '100%',
        zIndex: 1,
      },
      shadowLayer: {
        position: 'absolute',
        backgroundColor: '#ffffff',
        zIndex: 0,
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
        paddingTop: u(16),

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

  ) => {
    const rightElement = options?.deletable ? (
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
    );

    return (
      <LocationCard
        key={item.id}
        u={u}
        styles={styles}
        icon={<LocationPinOrangeSmall width={u(36.19)} height={u(36)} />}
        title={item.title}
        address={item.address}
        rightElement={rightElement}
      />
    );
  };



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

              marginBottom={0}

            />

          </View>



          <ScrollView

            style={styles.scrollArea}

            contentContainerStyle={styles.scrollContent}

            showsVerticalScrollIndicator={false}

            keyboardShouldPersistTaps="handled"

          >

            <LocationCard
              u={u}
              styles={styles}
              onPress={() => navigation.navigate('Home')}
              icon={<LocationPinOrangeSmall width={u(36.19)} height={u(36)} />}
              title="Use Current Location"
              address={SELECT_LOCATION_DEFAULT_ADDRESS}
              rightElement={<ChevronRightBlack width={u(9)} height={u(15)} />}
            />

            <LocationCard
              u={u}
              styles={styles}
              onPress={() => navigation.navigate('SelectOnMap')}
              icon={<MapIconOrange width={u(35.38)} height={u(36)} />}
              title="Select On Map"
              address="Choose Location Manualjy"
              rightElement={<ChevronRightBlack width={u(9)} height={u(15)} />}
            />



            {showSearchMatches ? (

              <>

                <Text style={styles.sectionTitle}>

                  Search <Text style={styles.sectionTitleBold}>Results</Text>

                </Text>

                {searchResults.map((item) => renderLocationCard(item))}

              </>

            ) : trimmedQuery.length > 0 && searchResults.length === 0 ? (
              <View style={{ justifyContent: 'center', alignItems: 'center', paddingTop: u(32), paddingBottom: u(32) }}>
                <FyngoEmptyState
                  u={u}
                  query={searchQuery}
                  title="No Locations Found"
                  description={`No locations matching "${searchQuery}"`}
                />
              </View>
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

