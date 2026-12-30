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
//  Låtklipp (V spelar fram till `stop` sekunder, resten spelas när svaret visas):
//    { q: "...", a: "...", audio: { src: "media/lyrics-100.m4a", stop: 8 } }
//    Klipp ut det med tools/klipp.swift, se README.
//
//  Lägg filerna i mappen media/. Kör facit.html för att få ett fusklapp att skriva ut.

window.GAME = {
  title: "Året som gått – 2026",
  timerSeconds: 45, // tid för laget som valde frågan
  openSeconds: 20,  // tid för övriga lag när laget som valde svarat fel
  values: [100, 200, 300, 400, 500],
  shoutPenalty: 0.5, // fel svar efter att ha ropat kostar så här stor del av frågans värde (0 = inget avdrag)
                     // laget som valde frågan får aldrig avdrag

  // Streakfråga: efter så här många rätt i rad måste laget klara en svår fråga för att
  // få fortsätta välja. Klarar de den behåller de kontrollen (inga poäng). Svarar de fel går
  // kontrollen till laget som valt minst antal frågor. Sviten fortsätter efter en klarad
  // streakfråga, så varje rätt svar i rad därefter ger en ny streakfråga. 0 = av.
  challengeAfter: 3,
  challengeSeconds: 30,

  categories: [
    {
      name: "AI",
      questions: [
        {
          read: "ChatGPT fyllde fyra år i november och används av hundratals miljoner varje vecka. Vilket företag ligger bakom?",
          q: "Vilket företag ligger bakom ChatGPT?",
          a: "OpenAI",
        },
        {
          read: "Söta maskotar verkar vara AI-bolagens nya sätt att komma åt våra personuppgifter. Meta lanserade nyligen sin assistent och gör reklam för den utan hämningar. Vad heter Metas nya AI-agent?",
          q: "Vad heter Metas nya AI-agent?",
          a: "Muse",
        },
        {
          read: "Frukter som dejtar på TikTok, katter som dansar och bilder på Jesus gjord av räkor. AI skapar så pass mycket strunt att det genererade materialet fått ett namn. Vad?",
          q: "Vad kallas allt strunt som AI skapar?",
          a: "AI-slop",
        },
        {
          read: "En trend bland AI-bolagen i år har varit börsnoteringar. I november gjorde ett av de största AI-bolagen en rekordstor börsnotering. Vad heter företaget?",
          q: "Vilket AI-bolag gjorde en rekordstor börsnotering i november?",
          a: "Anthropic",
        },
        {
          read: "Trendakronymerna inom AI växlar i hög takt. I år har akronymen RSI dykt upp och använts flitigt av både AI-gurus och domedagsprofeter. Kort och gott handlar det om att AI tränar sig själv utan mänsklig inblandning. Vad står RSI för?",
          q: "AI som tränar sig själv utan mänsklig inblandning – vad står RSI för?",
          a: "Recursive Self-Improvement",
        },
      ],
    },
    {
      name: "Underhållning",
      questions: [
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
          read: "Vinnarlåten i Melodifestivalen 2026 blev också en av årets mest spelade i Sverige. Vad heter låten?",
          q: "Vilken låt vann Melodifestivalen 2026?",
          a: "My System (Felicia)",
        },
        {
          read: "FIFA hade för första gången en halvtidsshow i finalen av fotbolls-VM. Vilken sångerska stod bak i jeepen och sjöng?",
          q: "Vilken sångerska stod bak i jeepen på VM-finalens första halvtidsshow?",
          a: "Madonna",
        },
        {
          read: "Den 19 november 2026 kom äntligen dagen vi väntat på i 13 år: GTA VI släpptes. I spelet tar man rollen som ett brokigt par med tveksam moral men hjärtat på rätt ställe. Vad heter paret?",
          q: "Vad heter det brokiga paret man spelar som i GTA VI?",
          a: "Jason & Lucia",
        },
      ],
    },
    {
      name: "Finish the lyrics",
      layout: "lyrics", // låttext: "…" blir en lucka där svaret dyker upp
      // Hela kategorin: Spotifys mest spelade låtar i Sverige 2026. \n = ny rad på skärmen.
      questions: [
        {
          read: "Spotifys mest spelade i Sverige 2026 – fortsätt texten!",
          q: "Mitt hjärta dunk du dunkar\nDu gör mig galen\nHej hej – …",
          a: "Jag vill ha dig",
          audio: { src: "media/lyrics-100.m4a", stop: 5.48 },
        },
        {
          read: "Spotifys mest spelade i Sverige 2026 – fortsätt texten!",
          q: "Till alla flickor vi har försakat\nTill alla er som trott\nPå allting som vi gjort\n…",
          a: "Vill ni följa med oss västerut?",
          audio: { src: "media/lyrics-200.m4a", stop: 8.78 },
        },
        {
          read: "Spotifys mest spelade i Sverige 2026 – fortsätt texten!",
          q: "I've been touring stateside\nKissing …",
          a: "my Swedish boy over FaceTime",
          audio: { src: "media/lyrics-300.m4a", stop: 2.8 },
        },
        {
          read: "Spotifys mest spelade i Sverige 2026 – fortsätt texten!",
          q: "And when I'm back in Chicago, I feel it\nAnother version of me, I was in it\n…",
          a: "I wave goodbye to the end of beginning",
          audio: { src: "media/lyrics-400.m4a", stop: 12.35 },
        },
        {
          read: "Spotifys mest spelade i Sverige 2026 – fortsätt texten!",
          q: "Oh-oh-oh, I'm done hidin', now I'm shinin' like I'm born to be\nOh, our time, no fears, no lies\n…",
          a: "That's who we're born to be",
          audio: { src: "media/lyrics-500.m4a", stop: 12.26 },
        },
      ],
    },
    {
      name: "På bio",
      questions: [
        {
          read: "Toy Story 5 hade premiär 2026. Den här gången är storyn den något tunna ”vad händer när leksakernas roll utmanas av elektronik”. Vad heter cowboyleksaken i Toy Story?",
          q: "Vad heter cowboyleksaken i Toy Story?",
          a: "Woody",
        },
        {
          read: "En av årets största biofilmer är Christopher Nolans tolkning av en av världens äldsta berättelser. Vad heter den?",
          q: "Vad heter Christopher Nolans storfilm baserad på en av världens äldsta berättelser?",
          a: "The Odyssey",
        },
        {
          read: "Remake- och uppföljartrenden fortsätter. I år kom uppföljaren till kultklassikern Djävulen bär Prada. Vem spelar Andy Sachs, som i den första filmen kämpade för att få Miranda Priestlys godkännande?",
          q: "Vem spelar karaktären Andy Sachs i Djävulen bär Prada?",
          a: "Anne Hathaway",
        },
        {
          read: "Avengers är på tapeten igen, den här gången med en ny superskurk spelad av ingen mindre än Robert Downey Jr., även känd som Iron Man. Vad heter skurken han spelar i Avengers: Doomsday?",
          q: "Vilken skurk spelar Robert Downey Jr. i Avengers: Doomsday?",
          a: "Doctor Doom (Victor von Doom)",
        },
        {
          read: "I Andy Weirs Project Hail Mary blir Ryan Gosling vän med en utomjording när de tvingas samarbeta under extraordinära omständigheter. Vad heter utomjordingen?",
          q: "Vad heter utomjordingen som Ryan Gosling blir vän med i Project Hail Mary?",
          a: "Rocky",
        },
      ],
    },
    {
      name: "Vad googlade svenskarna?",
      questions: [
        {
          read: "På Googles lista över årets ”Varför”-frågor hamnade den här på plats 8: ”Varför har alla … skor i VM?” Vilken färg saknas?",
          q: "”Varför har alla ___ skor i VM?”",
          a: "Rosa",
        },
        {
          read: "En av årets vanligaste frågor på Google var ”Vad betyder delulu?”. Ordet är internetslang och en förkortning av ett engelskt ord. Vilket?",
          q: "Vilket engelskt ord är ”delulu” en förkortning av?",
          a: "Delusional",
        },
        {
          read: "Frankrikes president bar solglasögon inomhus i Davos, och ”Varför har Macron solglasögon?” blev en av årets ”Varför”-frågor. Varför bar han dem?",
          q: "”Varför har Macron solglasögon?”",
          a: "Ett ögonproblem (brustet blodkärl i ögat)",
        },
        {
          read: "I april googlade svenskarna flitigt på NASA:s månresa. Fyra astronauter flög runt månen och hem igen, längre bort från jorden än någon människa tidigare har varit. Vad heter rymdprogrammet?",
          q: "Svenskarna googlade månresan i april – vad heter NASA:s månprogram?",
          a: "Artemis (Artemis 2)",
        },
        {
          read: "En av årets mest oväntade Google-sökningar var ”Vad är klövfru?”. Ordet kommer från en Robinson-deltagare som påstår att hon är Sveriges första och enda klövfru. Vad gör en klövfru?",
          q: "Vad gör en klövfru?",
          a: "Ger grisar manikyr (klövvård på grisar)",
        },
      ],
    },
    {
      name: "Vad heter den jäveln?",
      questions: [
        { read: "Först vann han 10 000 meter på EM, sedan VM i halvmaraton i Köpenhamn. Till sist tog han hem segern i New York Marathon. För detta belönades han med Bragdguldet. Vad heter den jäveln?", q: "", a: "Andreas Almgren", media: { type: "image", src: "media/javeln-100.webp" } },
        { read: "Känd för allt från Kassa komedi till julkalender. Vad heter den jäveln?", q: "", a: "Hampus Nessvold", media: { type: "image", src: "media/javeln-200.webp" } },
        { read: "Känd från GVFÖ. Vad heter den jäveln?", q: "", a: "Urban Nyman", media: { type: "image", src: "media/javeln-300.webp" } },
        { read: "Psykologen från Spelet. Vad heter den jäveln?", q: "", a: "Petri Kajonius", media: { type: "image", src: "media/javeln-400.webp" } },
        { read: "En viral tvättbjörn. Vad heter den jäveln?", q: "", a: "Jimothy", media: { type: "image", src: "media/javeln-500.gif" } },
      ],
    },
  ],

  // Svåra frågor, används i tur och ordning. Samma format som vanliga frågor (bild/video går bra).
  // Tar listan slut går kontrollen bara vidare efter en streak.
  challenges: [
    { q: "Vad heter TV4:s dramaserie om Trustorhärvan?", a: "Golden Boys" },
    { q: "Vem utsåg tidningen Time till Person of the Year 2026?", a: "Dario Amodei" },
    { q: "Vem blev utrikesminister i den nya regeringen i december?", a: "Ebba Busch" },
    { q: "Vem tog Sveriges första guld i vinter-OS i Milano Cortina?", a: "Frida Karlsson (skiathlon)" },
    { q: "Årets rymduppdrag slog avståndsrekordet för människor i rymden. Vilket uppdrag hade haft rekordet sedan 1970?", a: "Apollo 13" },
    { q: "Vilket datum var den partiella solförmörkelsen i augusti?", a: "12 augusti" },
    { q: "Vilket land bytte till euro vid årsskiftet 2025/2026?", a: "Bulgarien" },
    { q: "Vilket parti ingår i den nya regeringen men satt inte i den förra?", a: "Centerpartiet" },
    { q: "Påskstormen som gav västkusten de hårdaste vindarna sedan 1981 fick sitt namn efter en man som snarkar extremt högt. Vad hette stormen?", a: "Dave" },
    { q: "Vilket land slog Lag Hasselborg i curlingfinalen i vinter-OS?", a: "Schweiz (6–5)" },
    { q: "”Matbrus” är ett av årets nyord. Vad betyder det?", a: "Ständiga tankar på mat (engelskans ”food noise”)" },
    { q: "Hur många medaljer tog Sverige totalt i vinter-OS? (±2)", a: "18 (godkänn 16–20)" },
    { q: "Vilket land lämnade oljekartellen Opec i maj?", a: "Förenade Arabemiraten" },
  ],
};
