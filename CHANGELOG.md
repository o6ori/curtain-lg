# Changes

What was new in NuvioWeb up to 1.8.2, which this app is built on, is in [its own list](https://github.com/NuvioMedia/NuvioWeb/blob/main/CHANGELOG.md).

## 0.6.1

- The loading circle in the player turns as one clean ring. It was drawn in torn pieces that jumped about.
- The animation at the start is drawn by the TV's graphics chip and looks the same. Before, TVs from 2020 drew it so slowly that it held the app up as well.
- Nothing is prepared in the background while that animation runs, and its first light comes sooner.

## 0.6.0

- A spotlight at the top of Home, Shows and Movies: one title in a large box, with its picture or trailer, Play and More Info. Each page has its own, and every start of the app brings another.
- My List has a page of its own in the top bar, next to Movies: what you added, the newest first, with films and shows apart if you like. "Library" is called My List wherever you add or remove a title.
- The settings under Poster Card work on Home, Shows, Movies and the services' pages: width, corners, landscape posters, logos on them and the bookmark on titles of your list.
- Skipping while the film is still loading waits for your last press, so it loads once and not for each press.
- The animation at the start no longer jumps or loses its beginning when the TV is busy, and never leaves a black screen behind.
- Row titles have a capital on every main word.
- Sports: a link with many games no longer stops the page. Its lists show up one by one as they arrive, and games with an old or empty date are shown too. The page also says which links have not answered yet, and which list games but none for now or the coming week.

## 0.5.0

- Pages open at once: Movies, Shows, Search, Settings, For you and the page of the title you rest on are built before you press OK.
- Picking your profile shows Home without a wait. Its Home is built, and its settings are fetched, while the profiles are on the screen.
- Continue Watching looks for sources while you rest on a card, so playing goes on sooner. "Search sources before Play" in Settings, Playback switches that off too.
- Skipping: several presses of Left or Right in a row are one jump, made once you stop pressing. Before, the film loaded anew for each press.
- The keys in Search are laid out as on a keyboard (QWERTY), with the numbers above them.
- What the catalogue said about a title is kept for half an hour, so coming back to it doesn't ask again.
- The animation at the start plays again: on newer TVs the screen stayed dark instead.
- Nothing looks different apart from those keys.

## 0.4.0

What the Fire TV app could do and this one could not:

- For you has mixes (your shows played in turn), a page with your taste, one suggestion at a time, filters, a page for a country and a choice of who is watching.
- Ask for something to watch in your own words, with a key of your own for Claude, ChatGPT, Gemini or another service. A daily limit keeps the cost in hand.
- Content warnings from viewers on a title's page, with a free key from DoesTheDogDie.
- A watch party has friends: invite them from the TV, and an invite appears on theirs.
- Your phone as a remote, with its keyboard for searching (Settings, Integrations).
- A sleep timer in the player.
- Deepbrid and LinkSnappy besides the other debrid services.

## 0.3.5

- Curtain opens with an animation: two spotlights find its name, then the light widens onto the profiles or Home. It has a quiet sound.
- Every start opens on the profiles, also when there is only one. "Remember last profile" in Settings, Advanced goes straight to Home instead; it starts switched off, also where it was on.
- Any button skips the animation. Settings, Advanced has a switch for the animation and one for its sound.

## 0.3.4

- Home is there at once: the app starts with Home as it was last time, and what is pressed before it is ready is not lost.
- The first start shows its posters in less than half the time.
- Curtain's shared code runs on a thread of its own, so it no longer holds up the picture.
- Moving through the rows, opening a title, Settings, Search and starting to play answer sooner. Pages are read ahead while Home stands still.
- Nothing looks or works differently.

## 0.3.3

- Play starts sooner. The app already looks for sources while the page of a title is open. You can turn that off in Settings, Playback ("Search sources before Play").
- Play no longer waits for slow add-ons once it has a source as good as your quality choice asks for. That also goes for the next episode.

## 0.3.2

- In the profile editor, the keyboard for the name opens only when you press OK, so Up and Down always work.

## 0.3.0

- A profile can have your own picture. Choose a photo on your phone, move it in the circle and send it to the TV. It stays on that TV.
- Search has letters at the left and posters at the right, and fills up while you type. Before you type it shows titles to explore. You can also type on your phone or with the TV's own keyboard.
- A streaming service opens as rows of posters like Home, with what is popular, new and well rated there.
- The web address under every code for the phone is short enough to type.
- The choice of an app icon is gone from Appearance, because an LG TV always shows the same one.

## 0.2.5

- Back goes to Home from every page, every time, and closes an open list such as "Sort this list" first.
- Back from a phone page lands on the row that opened it.
- The web address under a code is large enough to read from the sofa.
- In the settings search, OK goes on to the results.
- Without a TMDB key, nothing is asked of TMDB any more.

## 0.2.4

- Looks like the Fire TV app: the same sizes, colours and rose highlight on Home, titles, sources, search, profiles, settings, pop-ups and in the player.
- The sources page puts the best matches first and says why, and its list can be sorted. A title has a Sources button to open it.
- Settings has a search.
- Back goes to Home first, before it closes the app.

## 0.2.3

- Connecting Trakt or Simkl for the first time opens your phone for the id they ask for, then goes on to the sign-in code by itself.

## 0.2.2

- The add-ons page is the Fire TV app's: type an address, see what is installed, switch it off, move it or remove it. Managing from your phone opens Curtain's own page.
- Settings has More, as on Fire TV: For you, Tracking, Advanced, Backup and restore, Report a problem and About.
- Backup and restore: copies on the TV, or a file on your phone.

## 0.2.1

- Setting up from your phone works on the TV again: 0.2.0 was packed without the helper that shows the code.

## 0.2.0

- Curtain's own pages: Home, Shows, Movies, For you and Sports, with the menu at the top.
- Setting up from your phone, a first start, AllDebrid, and the Fire TV app's rules for which source plays.
- A Curtain account, the same as on Fire TV.
- Profiles with PINs and limits for kids, private viewing, Trakt, SIMKL and AniList.
- Watch parties, also with Fire TVs, and a second game a press away.
