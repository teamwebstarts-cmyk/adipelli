export type SelectLocationRecent = {
  id: string;
  title: string;
  address: string;
};

/** Mock searchable UK locations for Select Location search. */
export const SELECT_LOCATION_SEARCH_PLACES: SelectLocationRecent[] = [
  { id: 'victoria-rd', title: 'Victoria Road', address: '14 Victoria Rd, Nottingham, UK' },
  { id: 'wheeler-st', title: 'Wheeler Street', address: 'Wheeler St, Nottingham NG3 1, UK' },
  { id: 'market-sq', title: 'Market Square', address: 'Market Sq, Nottingham City Centre, UK' },
  { id: 'station-st', title: 'Station Street', address: 'Station St, Nottingham NG2 3, UK' },
  { id: 'mansfield-rd', title: 'Mansfield Road', address: 'Mansfield Rd, Nottingham NG5 2, UK' },
  { id: 'hucknall-rd', title: 'Hucknall Road', address: 'Hucknall Rd, Nottingham NG5 1, UK' },
  { id: 'beeston', title: 'Beeston', address: 'High Rd, Beeston, Nottinghamshire NG9 2, UK' },
  { id: 'west-bridgford', title: 'West Bridgford', address: 'Central Ave, West Bridgford NG2 5, UK' },
  { id: 'arboretum', title: 'Nottingham Arboretum', address: 'Waverley St, Nottingham NG7 4, UK' },
  { id: 'victoria-centre', title: 'Victoria Centre', address: 'Milton St, Nottingham NG1 3, UK' },
  { id: 'rock-city', title: 'Rock City', address: 'Talbot St, Nottingham NG1 5, UK' },
  { id: 'lenton', title: 'Lenton', address: 'Lenton Blvd, Nottingham NG7 2, UK' },
  { id: 'sneinton', title: 'Sneinton', address: 'Sneinton Rd, Nottingham NG2 4, UK' },
  { id: 'mapperley', title: 'Mapperley', address: 'Woodborough Rd, Nottingham NG3 5, UK' },
  { id: 'clifton', title: 'Clifton', address: 'Southchurch Dr, Clifton, Nottingham NG11 8, UK' },
  { id: 'arnold', title: 'Arnold', address: 'Front St, Arnold, Nottingham NG5 7, UK' },
  { id: 'carlton', title: 'Carlton', address: 'Carlton Hill, Nottingham NG4 1, UK' },
  { id: 'bulwell', title: 'Bulwell', address: 'Highbury Rd, Bulwell, Nottingham NG6 8, UK' },
];

export const SELECT_LOCATION_DEFAULT_ADDRESS = '14 Victoria Rd, Nottingham, UK';

/** Mock recent locations shown on Select Location (Figma list). */
export const SELECT_LOCATION_RECENT_LOCATIONS: SelectLocationRecent[] = [
  { id: 'recent-1', title: 'Current Location', address: '14 Victoria Rd, Nottingham, UK' },
  { id: 'recent-2', title: 'Current Location', address: '14 Victoria Rd, Nottingham, UK' },
  { id: 'recent-3', title: 'Victoria Centre', address: 'Milton St, Nottingham NG1 3, UK' },
  { id: 'recent-4', title: 'Rock City', address: 'Talbot St, Nottingham NG1 5, UK' },
];
