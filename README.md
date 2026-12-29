# The Dark

A two-person flirting room: slambook, card games and disappearing chat. Plain HTML, CSS and JavaScript with no build step.

- **Quick rooms use no database.** The two browsers connect directly (WebRTC). The public PeerJS broker only introduces them. If a direct path is not possible, encrypted traffic passes through a PeerJS relay.
- **Both people need the page open.** Messages sent while the other is away wait in the sender's tab. Closing the tab ends that side of the chat.
- **Two seats per room**, protected by a PIN.
- **Studio:** add `#studio` to the address. It holds saved rooms, custom questions and cards, and a prefilled slambook page, encrypted on that device only. It does not contain chats.
- **Home screen:** `manifest.webmanifest` lets phones install it as "The Dark". Holding the big picture on the home page also opens the studio.
- **Pictures** in `img/` were rendered for this project, so there is no third-party artwork.
- **GIFs** picked from the phone are sent unchanged; photos are shrunk and lose hidden data such as location.
- **Secret match** (`js/psi.js`) compares ticks without sending them in readable form. It assumes both people use this page unmodified.
- **Friends** (`js/friends.js`): both people can save the room, names and PIN in their own browser, unencrypted, until site data is cleared. Messages are not saved.
- **Notifications** (`js/notify.js`, `sw.js`) only say "You have a new message", without names or text. Each phone or computer turns them on for itself.
- **iPhone:** installed from Safari with Share, Add to Home Screen. Notifications need iOS 16.4 and only work from the installed app.
- Truth, dare and flirt cards, Never have I ever and Fill in the blank are in `js/cards.js`; other words are in `js/decks.js`. `{n}` becomes the other person's name. The slambook's chapters and questions are in `js/book.js`.
- **Slambook** (`js/slam.js`): an index of pages, one question each. A page opens as soon as both people have answered it.

Known limits: a direct connection can reveal each person's IP address to the other, and nothing can prevent screenshots.

Run locally with `python3 -m http.server` and open `http://localhost:8000`.

## Accounts and storage

Sign-in is a username and password, with no email or phone. `database/thedark.sql` creates everything it needs in a Supabase project, and only under names starting with `thedark_`. The project address and public key are in `js/cloud.js`.

- The phones encrypt messages, files, slambook pages, game answers and labels before saving them (`js/cloud.js`). Each pair of friends shares a key that only their two accounts can work out. Usernames, names, bios, friend lists and times are readable in the database.
- The password never leaves the phone. It also locks the account's private key, so a forgotten password cannot be reset.
- Tables cannot be reached with the public key. Everything goes through functions that check a sign-in token or the chat's secret.
- `js/sync.js` polls for changes. While both people have the chat open, `js/wire.js` keeps a live line through Supabase Realtime for typing and live games. It is encrypted and not stored.
- The numbers behind the profile picture are counted on each phone and saved encrypted (`t:h` and `t:g` rows).
- `supabase/functions/thedark-push` rings a phone when the app is closed. The push is empty. Deploy it with JWT verification off.
- Make someone admin in the SQL Editor: `select public.thedark_make_admin('username');`. Admins see accounts and reports, not chats.

Rooms opened at `#quick` still work without an account and are never saved.
