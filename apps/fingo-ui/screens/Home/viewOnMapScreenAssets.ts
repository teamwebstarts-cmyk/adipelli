import LocationPinGrayIcon from '../../assets/icons/view on map screen icosn/Layer 2-1.svg';
import StarRatingIcon from '../../assets/icons/view on map screen icosn/Vector-2.svg';
import ClosedDotIcon from '../../assets/icons/view on map screen icosn/Ellipse 2367.svg';
import DotSeparatorIcon from '../../assets/icons/view on map screen icosn/Ellipse 2369.svg';
import DistancePinIcon from '../../assets/icons/view on map screen icosn/Layer 2.svg';
import CoffeeIcon from '../../assets/icons/view on map screen icosn/Vector-3.svg';
import DollarIcon from '../../assets/icons/view on map screen icosn/Vector-1.svg';
import ChevronLinkIcon from '../../assets/icons/view on map screen icosn/Vector.svg';
import MapActionButtonsIcon from '../../assets/icons/view on map screen icosn/Group 1171277431.svg';
import MapCenterGlowIcon from '../../assets/icons/view on map screen icosn/Group 1171278086.svg';
import MapPinsOverlayIcon from '../../assets/icons/view on map screen icosn/Group 1171278124.svg';

export const VIEW_ON_MAP_DEFAULT_ADDRESS = '14 Victoria Rd, Nottingham, UK';

export const VIEW_ON_MAP_ASSETS = {
  mapBackground: require('../../assets/images/view-on-map/map-background.png'),
  searchRadius: require('../../assets/images/view-on-map/search-radius.png'),
  storeTexaco: require('../../assets/images/home screen images/0c1d109d996c46a8082d18f549a2ad7979496702.png'),
} as const;

export const VIEW_ON_MAP_ICONS = {
  locationPin: LocationPinGrayIcon,
  star: StarRatingIcon,
  closedDot: ClosedDotIcon,
  dotSeparator: DotSeparatorIcon,
  distancePin: DistancePinIcon,
  coffee: CoffeeIcon,
  dollar: DollarIcon,
  chevronLink: ChevronLinkIcon,
  actionButtons: MapActionButtonsIcon,
  centerGlow: MapCenterGlowIcon,
  pinsOverlay: MapPinsOverlayIcon,
} as const;

/** Figma 745:1648 — location pill. */
export const VIEW_ON_MAP_LOCATION_PILL = {
  width: 221.933,
  height: 50,
  top: 87.1,
  left: 21.5,
  radius: 100,
  iconColor: '#C7C7C7',
  iconLeft: 18.08,
  iconWidth: 13.33,
  iconHeight: 16.667,
  textLeft: 45.5,
  textSize: 14,
  textColor: '#191818',
  lineHeight: 1.25,
} as const;

/** Figma 747:1763 — map shop card (385×95). Positions relative to card origin. */
export const VIEW_ON_MAP_CARD = {
  width: 385,
  height: 95,
  radius: 15,
  bg: '#fefefe',
  borderColor: '#ffe6d5',
  imageLeft: 10.55,
  imageTop: 12.5,
  imageSize: 70,
  imageRadius: 12,
  imageBorderColor: '#f3f3f3',
  titleLeft: 87.34,
  titleTop: 14.32,
  titleSize: 16,
  titleColor: '#1c1c1c',
  titleMaxWidth: 158.892,
  badgesTop: 37.73,
  closedBadgeWidth: 58,
  promoBadgeWidth: 83,
  badgeHeight: 25,
  badgeRadius: 3,
  badgeGap: 5.17,
  closedBg: 'rgba(255,164,173,0.2)',
  promoBg: '#fef1e7',
  badgeTextSize: 10,
  badgeTextColor: '#333333',
  ratingTop: 72.41,
  ratingStarSize: { width: 8, height: 10 },
  ratingTextSize: 12,
  ratingTextColor: '#999999',
  pricePanelLeft: 251.79,
  pricePanelTop: 7.19,
  pricePanelWidth: 124.888,
  pricePanelHeight: 80.628,
  pricePanelBg: 'rgba(255,246,239,0.8)',
  pricePanelRadius: 9,
  priceLabelTop: 9.13,
  priceLabelLeft: 10.86,
  priceLabelColor: '#63270b',
  priceLabelSize: 10,
  linkTop: 57.54,
  linkSize: 11,
  linkColor: '#fe5200',
} as const;

/** Figma 745:1639 — View on Map frame (428×926). */
export const VIEW_ON_MAP_LAYOUT = {
  frameWidth: 428,
  frameHeight: 926,
  locationPillTop: VIEW_ON_MAP_LOCATION_PILL.top,
  locationPillLeft: VIEW_ON_MAP_LOCATION_PILL.left,
  locationPillWidth: VIEW_ON_MAP_LOCATION_PILL.width,
  locationPillHeight: VIEW_ON_MAP_LOCATION_PILL.height,
  actionButtonsLeft: 301.5,
  actionButtonsWidth: 110,
  actionButtonsHeight: 50,
  radiusCircleLeft: 29.24,
  radiusCircleTop: 281.09,
  radiusCircleSize: 336.886,
  centerGlowSize: 89.149,
  centerGlowTop: 418.42,
  pinsOverlayLeft: 72.29,
  pinsOverlayTop: 350.12,
  pinsOverlayWidth: 229,
  pinsOverlayHeight: 161,
  carouselTop: 706.8,
  carouselHeight: 95,
  cardWidth: VIEW_ON_MAP_CARD.width,
  cardHeight: VIEW_ON_MAP_CARD.height,
  cardGap: 7.12,
  cardPaddingLeft: 21.5,
} as const;

export const VIEW_ON_MAP_STORES = [
  {
    id: 'zenvista-1',
    name: 'Zenvista Store',
    image: require('../../assets/images/home screen images/store-zenvista-new.png'),
    rating: '4.5',
    distance: '58.0 mi',
    status: 'Open',
    promo: 'Free Coffee',
    price: '2.00',
  },
  {
    id: 'texaco-1',
    name: 'Texaco Gas Station',
    image: VIEW_ON_MAP_ASSETS.storeTexaco,
    rating: '4.8',
    distance: '0.3 mi',
    status: 'Closed',
    promo: 'Free Coffee',
    price: '2.00',
  },
  {
    id: 'texaco-2',
    name: 'Texaco Gas Station',
    image: VIEW_ON_MAP_ASSETS.storeTexaco,
    rating: '4.8',
    distance: '0.3 mi',
    status: 'Closed',
    promo: 'Free Coffee',
    price: '2.00',
  },
] as const;
