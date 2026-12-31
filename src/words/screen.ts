// The words on buttons and headings that stand in more than one place, or that a test or a script looks for. Change one here
// and the page, the tests and the browser scripts follow. No imports, so that plain node can read this file too.
// Which other texts live where is told in handbook/words.md.
export const SAY = {
  title: 'Elsewhen',

  // The ways to play.
  pantheon: 'Pantheon',
  sandbox: 'Sandbox',
  oracle: 'Oracle',
  afterTheEnd: 'After the end',

  // The bar below the map.
  play: 'Play',
  pause: 'Pause',
  fast: 'Fast',
  sound: 'Sound',
  settings: 'Settings',
  allSettings: 'All settings',
  wholeHistory: 'Whole history',

  // What opens a page.
  powers: 'Powers',
  chronicle: 'Chronicle',
  bookOfAges: 'Book of ages',
  encyclopedia: 'Encyclopedia',
  lives: 'Lives',
  favourites: 'Favourites',
  worldEvents: 'World events',
  openEvent: 'Open this event',
  newWorld: 'New world',
  menu: 'Menu',

  // What a page can do.
  wholePlace: 'Everything about this place',
  close: 'Close',
  hide: 'Hide',
  gotIt: 'Got it',
  loading: 'Loading',
  follow: 'Follow',
  following: 'Following',
  stopFollowing: 'Stop following',

  // The icons on the map.
  icons: 'Icons',
  showIcons: 'Show icons on this map',

  // Settings.
  onTheMap: 'On the map',
  holdStill: 'Hold still',
  large: 'Large',
  putBack: 'Put everything back',

  // Starting a world.
  seed: 'Seed',
  shape: 'Shape',
  asUsual: 'As usual',
} as const;
