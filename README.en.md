[Türkçe](README.md) · **English**

# One of Us Is Faking

![One of Us Is Faking](assets/img/cover.webp)

A drawing and bluffing game. Everyone draws the same word, except one player who never got it. Look at the drawings and work out who that is.

## How a round goes

1. Everyone looks at their card. The fake only gets the topic.
2. You draw. You may peek at someone else's paper three times, but they will be told.
3. The drawings are shown one by one and you can stamp them.
4. You talk, pin your face on the paper you suspect, then vote.
5. A caught fake who picks the right word out of eight saves part of the points.

## What is in it

- **Three modes:** Own paper, One picture, and Near miss, where the fake does not know they are the fake.
- **172 words, 96 look-alike pairs**, eight topics, two languages.
- **Bots** that draw, talk, get suspicious and sometimes draw badly enough to be blamed.
- **A surprise number of fakes:** two if you like, or none at all in some rounds.
- **All the drawings:** every sheet of every round together at the end.

## Who with

- Alone with bots.
- Up to 8 players in online rooms. Late arrivals join in the next round.
- 3-10 players passing a single phone around.

## Keys

Draw with a mouse, a pen or your finger. On a keyboard: 1-8 colours, Q and W pen size, E eraser, Z undo, X clear, R peek, Enter confirm. Everything except the colours can be changed in Settings.

## For developers

Static files, no build step. On game.cayadev.com the SDK comes from the site itself.

To run it locally, open the folder with a local server: `npx serve .` Several tabs in one browser meet in the same room through Play online.

Tests (Node 20+): `npm test`. If the `GAMECAYADEV_PATH` environment variable points to the site repository, `cayagame.json` is also checked by the site's validator.

| File | Job |
|---|---|
| `js/words.js` | Words, look-alike pairs, the drawings bots know |
| `js/ink.js` | Pen, paper and stroke compression |
| `js/bots.js` | How bots draw and get suspicious |
| `js/round.js` | Roles, timing, votes and scoring. Runs only on the host |
| `js/ekran.js` | Game screens |
| `js/elden.js` | Pass the phone |
| `js/duvar.js` | The wall behind the menu that draws itself |
| `js/app.js` | Menu, room, settings, achievements |
| `js/kit/` | Shared helpers and sound |
| `tools/` | Scripts that measure bot balance and make the paper texture |

The word and the identity of the fake are never written to the room state. Each role is sent only to its owner.

[Tizemi](https://github.com/CaYatur/Tizemi) and [Kovaru](https://github.com/CaYatur/Kovaru) are playable. Graphics and sounds are made in code. Typeface: [Geist](https://vercel.com/font) (SIL OFL 1.1).

## License

Code is MIT, see `LICENSE`. The characters Tizemi and Kovaru © Çağan Turgut, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
