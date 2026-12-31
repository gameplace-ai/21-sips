# 21 Sips

A drinking card game based on 21, for 2 to 6 players. Runs in any phone browser.

- **One phone:** pass it around the table. Works without internet once it has been opened.
- **Real cards:** play with your own deck. The phone deals the special cards and works out who drinks.
- **Multi phone:** one person starts a game and shares the code. Everyone sees only their own cards. Needs internet.

**House rule (off by default):** 5 cards without busting saves you from every punishment that round. Jokers and healers don't count as cards.

18+ or 21+ only

## How it is put together

Plain HTML, CSS and JavaScript with no build step. GitHub Pages serves the files as they are.

- `rules.js`: dealing, special cards, jokers, healers, who drinks and how the game ends
- `ui.js`, `style.css`: screens and animations
- `sprites.js`: the pixel art, drawn as text
- `logo.js`: the logo
- `net.js`: multi phone
- `sw.js`: gets the newest version whenever there is internet, and keeps a copy for when there isn't
- `peerjs.min.js`: [PeerJS](https://peerjs.com) (MIT licence), which connects the phones to each other
- `fonts/`: Londrina Solid and Barlow Semi Condensed (SIL Open Font License)
