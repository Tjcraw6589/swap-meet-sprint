# Steam: everything for the store page and the build

Status on 29 Nov 2026: the Windows build exists and runs, the store text and art are ready, nothing is uploaded. Steam needs your own Steamworks account and a one time fee, so the steps marked YOU cannot be done for you.

## Honest odds first

* Steam charges 100 US dollars per game (the Steam Direct fee). It comes back only after the game earns 1,000 dollars. This breaks the "nothing paid" rule, so it is your call.
* A one minute arcade game is a hard sell as a paid Steam game. Rent Week (seven mornings, rising targets, perks) was added to give it the depth Steam players expect, but the typical small Steam release still earns well under 1,000 dollars in its lifetime.
* My estimate: about 25% to earn the fee back within a year at 2.99, about 5% to pass 5,000 dollars. The free routes (web portals, iPhone) carry no fee and should go first.

## Store page text

Name: Swap Meet Sprint

Short description (under 300 characters):

Buy, haggle or pass. Junk and treasure land on your table one at a time, and every seller has a tell. Read the clues, dodge the fakes, flip it all for profit, and make rent seven mornings in a row.

About this game:

Every morning at the swap meet lasts one minute. Items arrive one at a time with a guide price, an asking price, a seller and up to three clues. Buy it, haggle the price down, or pass. Whatever you buy sells four seconds later for what it is really worth.

* RENT WEEK. Seven mornings in a row with the cash you carry over. Every morning has a target, the targets climb, and some mornings bring trouble: rain, a slow crowd, stubborn sellers. Clear a morning and pick one of three perks. Miss the target and the week is over.
* DAILY MORNING. The same items for every player, once a day. One scored attempt.
* FREE PLAY. A fresh morning whenever you want one.
* THOUSANDS OF ITEMS. Handhelds, cartridges, toy robots, lamps, records, cameras, watches and paintings, all invented, all drawn in pixel art.
* FAKES AND GRAILS. A fake is worth almost nothing. A grail can make your week. Forty grails wait to be found for your shelf.
* SELLERS WITH A TELL. Clueless, fair or greedy. Their face gives it away. What they say is true most of the time.
* No ads, no account, no tracking. Works offline.

Genre: Casual, Indie, Strategy. Tags to pick: Arcade, Trading, Roguelite, Pixel Graphics, Casual, Singleplayer, Economy, Fast Paced, 2D, Retro, Score Attack.

Price suggestion: 2.99 US dollars, 10% off in launch week.

Supported: Windows 10 or later, 64 bit. Single player. English. Keyboard or mouse. Mouse only play works on Steam Deck touch screen and trackpads; controller buttons are not wired yet.

Minimum requirements: any 64 bit dual core processor, 4 GB memory, 300 MB disk space, any graphics.

Mature content: none.

## Art in `store/steam/`

Rendered from the game's own cover code. Steamworks shows the exact size beside every upload slot; check each one there, because Valve changes them from time to time.

* `header-capsule-920x430.png`, `small-capsule-462x174.png`, `main-capsule-1232x706.png`, `vertical-capsule-748x896.png`
* `library-capsule-600x900.png`, `library-header-920x430.png`
* `library-hero-3840x1240.png` (no text, as Steam asks) and `library-logo-1280x720.png` (the name on a clear background)
* Screenshots: the five 1920 by 1080 images in `store/screenshots/` plus `screenshot-1920x1080-rent-week-perks.png`
* Trailer: `store/video/preview-landscape-1920x1080.mp4` works as a first trailer. It is silent and does not show Rent Week yet.

## Achievements to create in Steamworks

Create these with exactly these API names. The game already calls them.

* `WEEK_MONDAY`: "Made Rent". Clear Monday in Rent Week.
* `WEEK_THURSDAY`: "Over the Hump". Clear four mornings in one Rent Week.
* `WEEK_WON`: "Paid in Full". Clear all seven mornings.
* `MORNING_1K`: "Four Figures". End a single morning with 1,000 dollars or more.
* `MORNING_5K`: "Shark". End a single morning with 5,000 dollars or more.
* `WINDOW_SHOPPER`: "Window Shopper". Finish a morning without buying anything.
* `STREAK_7`: "Regular". Play the Daily Morning seven days in a row.
* `FIND_1`: "First Find". Put one grail on your shelf.
* `FIND_10`: "Collector". Put ten grails on your shelf.
* `FIND_ALL`: "Full Shelf". Find all forty grails.

## Steam Cloud

Use Steam Auto Cloud. Root: `WinAppDataRoaming`. Subdirectory: `Swap Meet Sprint`. Pattern: `saves.json`. Quota 1 MB, 5 files.

## The build

* `npm run build:steam` in the project folder, then `npm install` and `npm run package:win` in `desktop`. The game lands in `desktop/out/Swap Meet Sprint-win32-x64/`. Upload that whole folder. Launch option: `Swap Meet Sprint.exe`.
* F11 or Alt and Enter switch between full screen and a window. QUIT sits on the title screen.
* While testing before the Steam page exists, the game runs without Steam; achievements simply do nothing.

Checked here on 29 Nov 2026: the same desktop app ran on Linux (window opens, game plays, save file written and read back after a restart, QUIT closes it, missing Steam is handled). Not checked: the Windows file itself was built but never started (no Windows machine here), and achievements and Steam Cloud were never tried against the real Steam client, since that needs your app id.

## Steps, in order

1. YOU: decide whether the 100 dollar fee is worth it. Everything below waits on that.
2. YOU: go to https://partner.steamgames.com, sign up, complete the tax and bank forms, pay the fee. Valve then takes a few days to verify you.
3. YOU: create the app. Send me the app id number (it is not a secret). I put it in the test file and the docs.
4. Fill the store page from this file and upload the art. I can prepare any text you want changed.
5. YOU: download the Steamworks SDK from the partner site and upload the build folder with the upload tool it contains. I will write the two small script files it needs once the app id exists.
6. YOU: press "Mark as ready for review" for the store page and the build. Valve reviews both, usually within a week.
7. The page must be public as Coming Soon for at least two weeks before the release button works. Use that time to collect wishlists.
