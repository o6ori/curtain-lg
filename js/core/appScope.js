/**
 * What Curtain does without, the same list as the Fire TV app's AppScope.kt. The app this one was built from can do
 * all of it; it stays switched off here, and every entry point asks this object.
 */
export const AppScope = Object.freeze({
  /** Plex, Jellyfin and Emby servers. Everything plays from a debrid service or a link. */
  MEDIA_SERVERS: false,
  /** The built-in Usenet engine. */
  USENET: false,
  /** Torrenting on the TV itself. A torrent result plays only through a debrid service. */
  P2P: false,
  /** Downloaded code that finds streams. */
  PLUGINS: false,
  /** A Curtain account: profiles, the list, watch history and settings on every TV of the person. */
  CLOUD_ACCOUNT: true,
  /** Keys and source links with the account. They stay on each TV. */
  ACCOUNT_KEYS: false,
  /** Pictures, backgrounds and memberships from the account server of the app this one was built from. */
  ACCOUNT_EXTRAS: false,
  /** Watching together, also with the Fire TV app: through public relays that can't read along, without an account. */
  WATCH_PARTY: true,
  /** The Calendar page. */
  CALENDAR: false,
  /** The Library page. */
  LIBRARY: false,
  /** Memberships and donations to the project this app was built from. */
  SUPPORTERS: false
});

/** Where releases are looked for, as owner/name. Blank means the app never looks for updates. */
export const UPDATE_REPO = "o6ori/curtain-lg";
