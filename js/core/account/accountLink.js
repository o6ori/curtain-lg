/** Which account this TV belongs to, and what the account has not heard of yet. */
import { LocalStore } from "../storage/localStore.js";

export const ACCOUNT_LINK_KEY = "curtainAccount";
const EMPTY = { owner: null, joined: null, profilesChanged: false, removedProfiles: [] };

const read = () => ({ ...EMPTY, ...(LocalStore.get(ACCOUNT_LINK_KEY, null) || {}) });
const change = (parts) => LocalStore.set(ACCOUNT_LINK_KEY, { ...read(), ...parts });

export const AccountLink = {
  /** Whoever what is on this TV belongs to, also after signing out. */
  belongsToAnother: (account) => Boolean(account && read().owner && read().owner !== account),
  own: (account) => account && read().owner !== account && change({ owner: account }),

  /** Joined: this TV's profiles and the account's are one list from here on. */
  hasJoined: (account) => read().joined === account,
  join: (account) => change({ joined: account }),
  /** Changes from now on belong to no account; the next sign-in adds them instead of dropping them. */
  leave: () => read().joined && change({ joined: null, profilesChanged: false, removedProfiles: [] }),

  profilesChanged: () => read().profilesChanged,
  noteProfilesChanged: (changed) => read().profilesChanged !== changed && change({ profilesChanged: changed }),
  removedProfiles: () => read().removedProfiles,
  noteRemoved: (id) => change({ removedProfiles: [...new Set([...read().removedProfiles, String(id)])] }),
  forgetRemoved: (id) => change({ removedProfiles: read().removedProfiles.filter((one) => one !== String(id)) })
};
