// ============================================================
//  NYÅRS-JEOPARDY – det här är den enda filen du behöver ändra.
// ============================================================
//
//  Varje kategori har 5 frågor, i samma ordning som `values`.
//
//  En fråga:
//    { q: "Frågetext", a: "Svar" }
//
//  Bara bild (ingen text på skärmen): sätt q till ""
//    { q: "", a: "Svar", media: { type: "image", src: "media/bild.webp" } }
//
//  Lång text att läsa upp, kort text på skärmen (`read` syns bara i facit.html):
//    { read: "Hela frågan som du läser upp …", q: "Kort version på skärmen", a: "Svar" }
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
        {
          read: "Vem vann Melodifestivalen 2026?",
          q: "Vem vann Melodifestivalen 2026?",
          a: "Felicia",
        },
        {
          read: "En viral trend 2026 är koreografin till en Zara Larsson-låt. Under konserterna bjuds personer upp på scen och gör den ikoniska dansen tillsammans med Zara. Till vilken låt dansar de?",
          q: "Vilken Zara Larsson-låt har den virala dansen som publiken gör med henne på scen?",
          a: "Lush Life",
        },
        {
          read: "Flera kändisbröllop har ägt rum under 2026, vissa med en intim ceremoni och vissa med vigseln på en stor arena. Gemensamt för de flesta är en viss mängd hemlighetsmakeri. Vem sa, angående en viss hemlighet kring bröllopet: ”I've never heard anyone angrily demand of Travis, 'Show us your tux from the wedding!'”",
          q: "Vem sa om sitt bröllop: ”I've never heard anyone angrily demand of Travis, 'Show us your tux from the wedding!'”",
          a: "Taylor Swift",
        },
        {
          read: "FIFA hade för första gången en halvtidsshow i finalen av fotbolls-VM. Vilken sångerska stod bak i jeepen och sjöng?",
          q: "Vilken sångerska stod bak i jeepen på VM-finalens första halvtidsshow?",
          a: "Shakira",
        },
        {
          read: "Den 19 november 2026 kom äntligen dagen vi väntat på i 13 år: GTA VI släpptes. I spelet tar man rollen som ett brokigt par med tveksam moral men hjärtat på rätt ställe. Vad heter paret?",
          q: "Vad heter det brokiga paret man spelar som i GTA VI?",
          a: "Jason & Lucia",
        },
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
      name: "Vad heter den jäveln?",
      questions: [
        { read: "Vad heter den jäveln?", q: "", a: "Andreas Almgren", media: { type: "image", src: "media/javeln-100.webp" } },
        { read: "Vad heter den jäveln?", q: "", a: "Hampus Nessvold", media: { type: "image", src: "media/javeln-200.webp" } },
        { read: "Vad heter den jäveln?", q: "", a: "Urban Nyman", media: { type: "image", src: "media/javeln-300.webp" } },
        { read: "Vad heter den jäveln?", q: "", a: "Petri Kajonius", media: { type: "image", src: "media/javeln-400.webp" } },
        { read: "Vad heter den jäveln?", q: "", a: "Ida Gabrielsson", media: { type: "image", src: "media/javeln-500.webp" } },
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
