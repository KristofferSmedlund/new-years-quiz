# Nyårs-Jeopardy – "Året som gått"

Öppna `index.html` i Chrome (dubbelklicka). Ingen server eller internet behövs.
Tryck **F** för helskärm på TV:n.

## Inför festen
1. Skriv frågorna i `questions.js` (6 kategorier × 5 frågor). Bilder/video läggs i `media/`.
2. Öppna `facit.html` på mobilen: tryck på rutan laget valt så visas frågan och svaret.
   **Klar** gråmarkerar rutan. **Hela listan** visar allt på en sida, och utskrift ger alltid hela listan.
3. Spelet sparas automatiskt i webbläsaren. Om sidan laddas om fortsätter det där ni var.
   **Shift+R två gånger** = börja om från noll.

## Pingis
Kaninen Pingis reagerar på rätt och fel svar (även på streakfrågor) och blir nervös de sista tio sekunderna.
Allt ligger i `pingis.js`. Pratbubblornas texter ändras i `LINES` högst upp.

## Så går en runda
1. Laget som har kontrollen (**"Väljer"**) väljer en ruta – och svarar själva först.
2. Läs upp frågan och tryck **Mellanslag** för att starta timern (45 s).
3. **J** = rätt: laget får poängen och väljer nästa ruta (laget fortsätter sin svit).
   **N** = fel (eller tiden ute): laget är ute ur frågan och förlorar sin svit.
4. Efter fel är det fritt fram: timern startar om (20 s) och lagen ropar sitt lagnamn.
   Tryck lagets siffra (**1–5**), timern pausas, och döm med **J**/**N**.
   Ett lag som ropar och svarar fel får **minus halva frågans värde**.
   Laget som svarar rätt tar över och väljer nästa ruta.
5. Ingen som kan svaret? **Enter** visar svaret, och laget som valt **minst antal frågor** väljer
   (lika → lägst poäng).
6. **Enter** igen visar ställningen (poäng, vad som hände på frågan och vem som väljer nästa).
   **Enter** en gång till går tillbaka till brädet. När alla rutor är spelade kommer vinnarskärmen direkt.

### Streakfråga (stoppar långa sviter)
Ett lag som får **3 rätt i rad** får 🔥🔥🔥 och måste klara en **streakfråga** innan de får välja igen.
Sviten fortsätter efter en klarad streakfråga, så **varje** rätt svar i rad därefter (4, 5, …) ger en ny streakfråga.
Ställningen säger till, och **Enter** öppnar streakfrågan (30 s, bara det laget svarar, inga poäng).
- **J** = klarad: laget behåller kontrollen och sviten fortsätter.
- **N** / tiden ute: sviten bryts och kontrollen går till laget som valt **minst antal frågor**
  (lika → lägst poäng). Så får alla lag välja, utan att ett svagt lag får välja gång på gång.
- **Enter** visar svaret – döm sedan med **J**/**N**.
- **Esc** hoppar över streakfrågan (innan svaret visats). Sviten fortsätter även då.

Streakfrågorna skrivs i `challenges` i `questions.js` och används i tur och ordning.
`challengeAfter` (0 = av) och `challengeSeconds` styr regeln.

## Tangenter
| Var | Tangent | Gör |
|---|---|---|
| Brädet | Pilar + Enter / klick | Välj ruta |
| | Tab / Shift+Tab | Byt lag som väljer (bryter sviten) |
| | S | Visa ställningen (Enter tillbaka) |
| | W | Vinnarskärm (Esc tillbaka) |
| Fråga | Mellanslag | Starta/pausa timern |
| | 1–5 | Efter fel: laget som ropade svarar (annan siffra = byt lag) |
| | Backspace | Ångra vem som svarar |
| | J / N | Rätt / fel |
| | Enter | Visa svar → ställning → brädet |
| | Esc | Avbryt frågan, rutan går att välja igen (bara innan någon svarat – sedan visas svaret) |
| | + | +15 sekunder |
| | ← / → | Bläddra bilder/klipp |
| | V | Spela/pausa video eller låt |
| | L | Hela låtklippet från början (när svaret visas) |
| Alltid | U | Ångra senaste poäng (flera steg) |
| | P | Justera poäng: siffra = lag, ↑/↓ = ±100, Esc = klar |
| | M | Ljud av/på (🔇 syns uppe till höger när ljudet är av) |
| | F | Helskärm |
| | H | Hjälp |

## Frågeformat (`questions.js`)
```js
{ q: "Frågetext", a: "Svar" }
{ read: "Lång text som du läser upp …", q: "Kort text på skärmen", a: "Svar" }
{ q: "...", a: "...", media: { type: "image", src: "media/bild.jpg" } }
{ q: "Äkta eller AI?", a: "Klipp 2", media: [
    { type: "video", src: "media/klipp1.mp4" },
    { type: "video", src: "media/klipp2.mp4" } ] }
{ q: "...", a: "...", answerMedia: { type: "image", src: "media/facit.jpg" } }
```
### Låttexter
`layout: "lyrics"` på en kategori visar frågorna som låttext: varje `\n` blir en rad, och `…` blir en lucka som svaret fyller i.

### Låtklipp
```js
{ q: "...", a: "...", audio: { src: "media/lyrics-100.m4a", stop: 8 } }
```
**V** eller knappen på skärmen spelar från början fram till `stop` (sekunder). När svaret visas fortsätter låten med raden som saknades.
**L** eller **Hela klippet** spelar då hela klippet från början.

Klipp ut biten ur en egen ljudfil (macOS, tider i sekunder: start, där texten saknas, slut):
```sh
swift tools/klipp.swift ~/Music/låt.mp3 lyrics-100 42 50 55
```
Filen hamnar i `media/` och skriptet skriver ut raden till `questions.js`. Lägg bara klippen i repot, inte hela låten.

`read` visas bara i `facit.html` (med skärmtexten under), aldrig på TV:n.

Fel svar efter att ha **ropat** kostar halva frågans värde (−50 till −250). Laget som valde
frågan får aldrig avdrag – de måste ju svara. `shoutPenalty` i `questions.js` ändrar andelen (0 = av).
