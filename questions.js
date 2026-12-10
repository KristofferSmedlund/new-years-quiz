// ============================================================
//  NYÅRS-JEOPARDY – det här är den enda filen du behöver ändra.
// ============================================================
//
//  Varje kategori har 5 frågor, i samma ordning som `values`.
//
//  En fråga:
//    { q: "Frågetext", a: "Svar" }
//
//  Med bild eller video (visas under frågan):
//    { q: "...", a: "...", media: { type: "image", src: "media/bild.jpg" } }
//    { q: "...", a: "...", media: { type: "video", src: "media/klipp.mp4" } }
//
//  Flera bilder/klipp i samma fråga (bläddra med ← / →):
//    { q: "...", a: "...", media: [ {type:"video", src:"media/a.mp4"}, {type:"video", src:"media/b.mp4"} ] }
//
//  Bild/video som bara visas tillsammans med svaret:
//    { q: "...", a: "...", answerMedia: { type: "image", src: "media/facit.jpg" } }
//
//  Lägg filerna i mappen media/. Kör facit.html för att få ett fusklapp att skriva ut.

window.GAME = {
  title: "Året som gått – 2026",
  timerSeconds: 45, // tid för laget som valde frågan
  openSeconds: 20,  // tid för övriga lag när laget som valde svarat fel
  values: [100, 200, 300, 400, 500],
  shoutPenalty: 0.5, // fel svar efter att ha ropat kostar så här stor del av frågans värde (0 = inget avdrag)
                     // laget som valde frågan får aldrig avdrag

  // Spärrfråga: efter så här många rätt i rad måste laget klara en svår fråga för att
  // få fortsätta välja. Klarar de den behåller de kontrollen (inga poäng). Svarar de fel går
  // kontrollen till laget som valt minst antal frågor. 0 = av.
  challengeAfter: 3,
  challengeSeconds: 30,

  categories: [
    {
      name: "AI",
      questions: [
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        {
          q: "Äkta eller AI? Vilken av bilderna är AI-genererad?",
          a: "Bild 2 är AI!",
          media: [
            { type: "image", src: "media/exempel-1.svg" },
            { type: "image", src: "media/exempel-2.svg" },
          ],
        },
      ],
    },
    {
      name: "Underhållning",
      questions: [
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
      ],
    },
    {
      name: "Sport",
      questions: [
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
      ],
    },
    {
      name: "Världen",
      questions: [
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
      ],
    },
    {
      name: "Sverige",
      questions: [
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
      ],
    },
    {
      name: "Musik",
      questions: [
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
        { q: "Fråga – skriv här", a: "Svar – skriv här" },
      ],
    },
  ],

  // Svåra frågor, används i tur och ordning. Samma format som vanliga frågor (bild/video går bra).
  // Tar listan slut går kontrollen bara vidare efter en streak.
  challenges: [
    { q: "Spärrfråga 1 – skriv här", a: "Svar – skriv här" },
    { q: "Spärrfråga 2 – skriv här", a: "Svar – skriv här" },
    { q: "Spärrfråga 3 – skriv här", a: "Svar – skriv här" },
    { q: "Spärrfråga 4 – skriv här", a: "Svar – skriv här" },
    { q: "Spärrfråga 5 – skriv här", a: "Svar – skriv här" },
    { q: "Spärrfråga 6 – skriv här", a: "Svar – skriv här" },
  ],
};
