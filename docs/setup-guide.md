# Curtain for LG TVs: how to install and set it up

Curtain is a player for your own sources. It comes with no films, series, channels or links. You add your own accounts and links, and you are responsible for having the right to use them.

**This version has not been tried on a real LG TV yet**, only in the same web engines LG TVs use. If something looks wrong or doesn't play, please [tell us](https://github.com/o6ori/curtain-lg/issues) which TV you have. Leave out keys and links, because anyone can read issues.

## Will it run on my TV?

It is made for LG TVs from 2020 on, with webOS 5 or newer. The version is under Settings, General, on the page about the TV. You also need a computer (Windows, Mac or Linux) on the same network for the first installation.

LG has no store page for Curtain, so it is installed with LG's own Developer Mode. Three things to know first:

- Developer Mode lasts 1000 hours. When it runs out, the TV removes the apps installed this way. Curtain renews it by itself while the TV is online. You can also extend it by hand in the Developer Mode app.
- One LG developer account works for one TV at a time.
- Developer Mode also ends after ten restarts of the TV without internet.

## 1. Turn on Developer Mode

1. Make a free account at [webostv.developer.lge.com](https://webostv.developer.lge.com).
2. On the TV, open LG's app store, search for **Developer Mode** and install it.
3. Open it, sign in with that account and turn on **Dev Mode Status**. The TV restarts.
4. Open the Developer Mode app again and turn on **Key Server**. Note the TV's IP address and the passphrase of six characters. Capitals matter. Key Server has to be turned on again after each restart, but only when you connect a computer.

## 2. Install Curtain from a computer

1. Install the free program [webOS Dev Manager](https://github.com/webosbrew/dev-manager-desktop/releases) on the computer.
2. Choose to add a device, pick Developer Mode, and type the TV's IP address and the passphrase.
3. Download Curtain from the [releases page](https://github.com/o6ori/curtain-lg/releases):
   - **Curtain-webOS-….ipk** for 4K and 8K TVs.
   - **Curtain-webOS-FullHD-….ipk** for HD and Full HD TVs.
4. In webOS Dev Manager, open Apps, choose Install and pick that file.
5. Curtain now stands between the other apps on the TV.

## 3. Sign in

Curtain first asks you to sign in. Scan the code on the TV with your phone's camera, make an account with your email address and a password, and press Connect for your TV. An account from Curtain on a Fire TV works here too.

The account keeps your profiles, your list and where you stopped the same on every TV you sign in on. Settings are shared between LG TVs. Your keys, links and profile PINs stay on each TV.

Curtain sends no emails, so a forgotten password can't be reset. Keep it somewhere safe. [What the account holds](https://o6ori.github.io/tv-streaming-app/privacy.html).

## 4. First start

1. **Set up from your phone.** Scan the code on the TV. The phone has to be on the same network as the TV. On the phone page you can add your debrid key, your addon's address and the other keys in one go.
2. **Add an addon.** The app lists titles by itself, but it can't play anything until you add the address of an addon that has streams.
3. **Play something.** Choose a title on Home.

Also add a free key from themoviedb.org on the phone page. It gives more rows, pictures and descriptions. Optional, on the same page: Trakt, SIMKL or AniList to keep track of what you watched, and a free key from highlightly.net for games and scores.

## Good to know

- Add-ons are under Settings, Content & discovery. Backups, tracking and app updates are under Settings, More.
- Hold OK on a card for more choices.
- **Watch party** is in Settings and among the player's buttons. LG TVs and Fire TVs can be in the same party, each with their own source.
- **Two games:** hold OK on a game to pick a second one. LG lets an app play one video at a time, so one game plays and OK switches to the other.
- Curtain looks for new versions itself and asks before it installs one. Don't uninstall first, because that deletes your settings.
- On https://o6ori.github.io/tv-streaming-app/ you can disconnect a TV, download your data or delete your account.

## License

Curtain is free software under the GNU GPL v3, based on NuvioWeb. It is not connected to Nuvio or to LG. The source code is at https://github.com/o6ori/curtain-lg.
