(() => {
  "use strict";

  // ---------- Config ----------
  const G = window.GAME;
  const VALUES = G.values;
  const COLS = G.categories.length;
  const ROWS = VALUES.length;
  const TIMER_SECONDS = G.timerSeconds || 45;
  // Wrong answer after shouting costs this share of the question's value (the picking team never pays)
  const SHOUT_PENALTY = G.shoutPenalty ?? 0.5;
  const shoutPenalty = (r) => Math.round(VALUES[r] * SHOUT_PENALTY);
  const OPEN_SECONDS = G.openSeconds || 20; // time for the other teams after the picking team misses
  const CHALLENGES = G.challenges || [];
  const CHALLENGE_AFTER = G.challengeAfter ?? 3; // correct answers in a row before a streakfråga (0 = off)
  const CHALLENGE_SECONDS = G.challengeSeconds || 30;
  const ADJUST_STEP = VALUES[0];
  const MAX_TEAMS = 5;
  const STORE_KEY = "nyars-jeopardy:" + G.title;

  const $ = (id) => document.getElementById(id);
  const asList = (m) => (!m ? [] : Array.isArray(m) ? m : [m]);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const key = (c, r) => c + "-" + r;

  // ---------- State ----------
  // phase: setup | board | question | standings | winner
  // q (while a question is open): { c, r, picker, open, out: [teamIdx], answering, revealed, result, mediaIndex, challenge }
  //   picker: the team that chose the square; it answers first.
  //   open: false while the picker answers; true after it misses (other teams may shout).
  //   result: index of the team that answered correctly, or null
  //   challenge: index into G.challenges when this is a streakfråga (c/r unused), else undefined
  // streak: { team, count } – correct answers in a row by the team in control
  // picks: how many board questions each team has chosen (used to pass control fairly)
  const fresh = () => ({
    phase: "setup", teams: [], used: {}, control: 0, cursor: { c: 0, r: 0 }, q: null,
    picks: [], streak: null, challengeIdx: 0, pendingChallenge: false,
  });

  let state = fresh();
  let history = []; // JSON snapshots for undo
  const ui = { help: false, adjust: false, adjustTeam: 0, muted: false, resetArmedUntil: 0 };
  const timer = { remaining: TIMER_SECONDS, running: false, lastTick: 0, lastWhole: TIMER_SECONDS };

  function save() {
    const s = { ...state, q: state.q && { ...state.q, remaining: timer.remaining } };
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ state: s, history, muted: ui.muted }));
    } catch (e) { /* storage full or blocked – keep playing */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      state = { ...fresh(), ...d.state };
      history = d.history || [];
      ui.muted = !!d.muted;
      timer.remaining = state.q?.remaining ?? TIMER_SECONDS;
      timer.lastWhole = Math.ceil(timer.remaining);
    } catch (e) { state = fresh(); }
  }

  function snapshot() {
    const s = { ...state, q: state.q && { ...state.q, remaining: timer.remaining } };
    history.push(JSON.stringify(s));
    if (history.length > 200) history.shift();
  }

  function undo() {
    if (!history.length) return toast("Inget att ångra");
    const s = JSON.parse(history.pop());
    stopTimer();
    if (state.phase === "winner" && s.phase !== "winner") stopFireworks();
    state = s;
    if (state.phase !== "question") clearMedia(); // stop a video that would keep playing hidden
    timer.remaining = state.q?.remaining ?? TIMER_SECONDS;
    timer.lastWhole = Math.ceil(timer.remaining);
    toast("Ångrat");
    Pingis.clear();
    render();
  }

  // ---------- Sound (Web Audio, no files) ----------
  let actx = null;
  function audio() {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  function tone(freq, dur, type = "sine", vol = 0.2, when = 0, slideTo = null) {
    if (ui.muted) return;
    const a = audio();
    const o = a.createOscillator();
    const g = a.createGain();
    const t = a.currentTime + when;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  const sfx = {
    tick: () => tone(1200, 0.07, "square", 0.07),
    buzzer: () => { tone(140, 1.0, "sawtooth", 0.22); tone(148, 1.0, "sawtooth", 0.18); },
    buzzIn: () => tone(660, 0.15, "triangle", 0.25),
    correct: () => { tone(880, 0.25, "sine", 0.25); tone(1318.5, 0.6, "sine", 0.25, 0.15); },
    wrong: () => tone(320, 0.5, "square", 0.12, 0, 140),
    win: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, 0.5, "triangle", 0.2, i * 0.15)),
  };

  // ---------- Timer ----------
  function startTimer() {
    if (timer.remaining <= 0) return;
    timer.running = true;
    timer.lastTick = performance.now();
    renderTimer();
  }
  function stopTimer() {
    timer.running = false;
    renderTimer();
  }
  setInterval(() => {
    if (!timer.running) return;
    const now = performance.now();
    timer.remaining = Math.max(0, timer.remaining - (now - timer.lastTick) / 1000);
    timer.lastTick = now;
    const whole = Math.ceil(timer.remaining);
    if (whole !== timer.lastWhole) {
      timer.lastWhole = whole;
      if (whole > 0 && whole <= 5) sfx.tick();
      save();
    }
    if (timer.remaining <= 0) {
      timer.running = false;
      sfx.buzzer();
      renderQuestion();
    }
    renderTimer();
  }, 100);

  // ---------- Game actions ----------
  const currentValue = () => VALUES[state.q.r];
  const teamName = (i) => state.teams[i]?.name ?? "";

  // Handing control to another team by hand ends the current streak, so a team can't reach
  // a streakfråga with picks it didn't make in a row.
  function setControl(i) {
    state.control = i;
    if (state.streak && state.streak.team !== i) state.streak = null;
  }
  const cycleControl = (back) => {
    const n = state.teams.length;
    setControl((state.control + (back ? n - 1 : 1)) % n);
  };

  function startGame() {
    if (state.teams.length < 2) return toast("Minst 2 lag behövs");
    state.phase = "board";
    state.control = 0;
    state.picks = state.teams.map(() => 0);
    render();
  }

  // The team that has chosen the fewest questions gets control; ties go to the lower score,
  // then to the next team in order. Keeps every team picking without rewarding a weak team twice.
  function fairNext(exclude) {
    const n = state.teams.length;
    const order = [];
    for (let k = 1; k <= n; k++) order.push((exclude + k) % n);
    const cands = order.filter((i) => i !== exclude);
    return cands.reduce((best, i) => {
      const pb = state.picks[best] || 0, pi = state.picks[i] || 0;
      if (pi !== pb) return pi < pb ? i : best;
      const sb = state.teams[best].score, si = state.teams[i].score;
      return si < sb ? i : best;
    });
  }

  const challengeReady = () => CHALLENGE_AFTER > 0 && state.challengeIdx < CHALLENGES.length;

  function openQuestion(c, r) {
    if (state.used[key(c, r)]) return;
    state.cursor = { c, r };
    const picker = state.control;
    state.picks[picker] = (state.picks[picker] || 0) + 1;
    state.q = { c, r, picker, open: false, out: [], answering: picker, revealed: false, result: null, mediaIndex: 0 };
    timer.remaining = TIMER_SECONDS;
    timer.lastWhole = TIMER_SECONDS;
    timer.running = false;
    state.phase = "question";
    render();
  }

  function closeQuestion() {
    const q = state.q;
    // A scored question already has a snapshot from J. Without one, undo would jump
    // back past this question and mark it unplayed even though its answer was shown.
    if (q.result === null) {
      snapshot();
      // Nobody got it right: nobody earned control, so it goes to the team that has picked least
      state.control = fairNext(q.picker ?? state.control);
    }
    stopTimer();
    state.used[key(q.c, q.r)] = true;
    state.q = null;
    clearMedia();
    // Points won/lost on this question, shown on the standings screen
    state.lastDelta = state.teams.map((_, i) => (i === q.result ? VALUES[q.r] : 0) - (q.out.includes(i) && i !== q.picker ? shoutPenalty(q.r) : 0));
    if (q.result === null) state.streak = null;
    const allUsed = Object.keys(state.used).length >= COLS * ROWS;
    if (!allUsed && state.streak && CHALLENGE_AFTER > 0 && state.streak.count >= CHALLENGE_AFTER) {
      if (challengeReady()) state.pendingChallenge = true;
      else {
        // No streakfrågor left: the streak simply ends and control passes on
        const { team: t, count } = state.streak;
        state.control = fairNext(t);
        state.streak = null;
        toast(`🔥 ${teamName(t)} har ${count} rätt i rad – ${teamName(state.control)} väljer nästa`);
      }
    }
    state.phase = allUsed ? "winner" : "standings";
    render();
  }

  function startChallenge() {
    const team = state.streak.team;
    state.pendingChallenge = false;
    state.control = team;
    state.q = { challenge: state.challengeIdx, picker: team, open: false, out: [], answering: team, revealed: false, result: null, mediaIndex: 0 };
    timer.remaining = CHALLENGE_SECONDS;
    timer.lastWhole = CHALLENGE_SECONDS;
    timer.running = false;
    state.phase = "question";
    render();
  }

  function closeChallenge() {
    const q = state.q;
    if (q.result === null) snapshot();
    stopTimer();
    state.challengeIdx = q.challenge + 1;
    state.q = null;
    clearMedia();
    if (q.result !== null) {
      // The streak lives on: every further correct answer in a row brings a new streakfråga
      state.control = q.picker;
      toast(`🔥 Streaken lever – ${teamName(q.picker)} väljer nästa`);
    } else {
      state.streak = null;
      state.control = fairNext(q.picker);
      toast(`Streaken bruten! ${teamName(state.control)} väljer nästa`);
    }
    state.phase = "board";
    render();
  }

  // Esc on an unanswered streakfråga: skip it (the question stays unused) and let the team keep control.
  // The streak is kept, so the team's next correct answer brings a new streakfråga.
  function skipChallenge() {
    snapshot();
    stopTimer();
    state.q = null;
    clearMedia();
    state.phase = "board";
    toast("Streakfrågan hoppades över");
    render();
  }

  const isChallenge = (q) => q && q.challenge !== undefined;
  // A streakfråga whose answer was shown (Enter, or time ran out) but that nobody has judged yet
  const challengeUnjudged = (q) => isChallenge(q) && q.result === null && !q.out.length;
  // Once anyone has been judged, points and streaks have changed: the square can't be put back
  const anyJudged = (q) => q.out.length > 0 || q.result !== null;
  const qItem = (q) =>
    isChallenge(q) ? CHALLENGES[q.challenge] || { q: "(streakfråga saknas)", a: "" } : G.categories[q.c].questions[q.r] || { q: "(fråga saknas)", a: "" };
  const qKey = (q) => (isChallenge(q) ? "ch" + q.challenge : key(q.c, q.r));

  // Show the answer without judging. A streakfråga keeps its team so it can still be judged.
  function reveal() {
    const q = state.q;
    q.revealed = true;
    if (!isChallenge(q)) q.answering = null;
    stopTimer();
    render();
  }

  function abortQuestion() {
    stopTimer();
    state.picks[state.q.picker] = Math.max(0, (state.picks[state.q.picker] || 1) - 1); // the square is saved for later

    state.q = null;
    clearMedia();
    state.phase = "board";
    render();
  }

  function teamAnswers(i) {
    const q = state.q;
    if (q.revealed || q.result !== null || i >= state.teams.length) return;
    if (isChallenge(q)) return toast("Streakfrågan är bara för " + teamName(q.picker));
    if (!q.open) return toast(teamName(q.picker) + " svarar först – N om fel, sedan fritt fram");
    if (q.out.includes(i)) return toast(teamName(i) + " har redan svarat fel");
    if (q.answering === i) return;
    q.answering = i; // a different digit switches team if the host picked the wrong one
    stopTimer();
    song?.el.pause();
    sfx.buzzIn();
    render();
  }

  function judge(correct) {
    const q = state.q;
    if (q.answering === null) return toast("Välj först vilket lag som svarar (1–" + state.teams.length + ")");
    snapshot();
    const i = q.answering;
    q.answering = null;
    if (isChallenge(q)) {
      // Streakfråga: no points, no open window – pass or fail decides control
      q.revealed = true;
      stopTimer();
      if (correct) { q.result = i; sfx.correct(); flashTeam(i, "good"); }
      else { q.out.push(i); sfx.wrong(); flashTeam(i, "bad"); }
      render();
      return correct ? Pingis.correct(0, true) : Pingis.wrong(true);
    }
    if (correct) {
      state.teams[i].score += currentValue();
      state.streak = { team: i, count: state.streak?.team === i ? state.streak.count + 1 : 1 };
      q.result = i;
      q.revealed = true;
      state.control = i;
      stopTimer();
      sfx.correct();
      flashTeam(i, "good");
    } else {
      if (q.open) {
        // Only teams that shouted pay – the picking team had to answer
        const pen = shoutPenalty(q.r);
        if (pen) { state.teams[i].score -= pen; toast(`${teamName(i)} −${pen}`); }
      }
      q.out.push(i);
      if (state.streak?.team === i) state.streak = null;
      sfx.wrong();
      flashTeam(i, "bad");
      if (!q.open) {
        // The picking team missed: the question opens up with fresh time for the others
        q.open = true;
        timer.remaining = OPEN_SECONDS;
        timer.lastWhole = OPEN_SECONDS;
      }
      if (q.out.length >= state.teams.length) {
        q.revealed = true;
        stopTimer();
      } else if (timer.remaining > 0) {
        startTimer();
      }
    }
    render();
    if (correct) Pingis.correct(currentValue());
    else Pingis.wrong();
  }

  function adjustScore(delta) {
    snapshot();
    state.teams[ui.adjustTeam].score += delta;
    render();
  }

  // ---------- Rendering ----------
  function render() {
    for (const s of ["setup", "board", "question", "standings", "winner"]) $(s).classList.toggle("active", state.phase === s);
    $("scorebar").classList.toggle("off", state.phase === "setup" || state.phase === "standings");
    $("help").classList.toggle("hidden", !ui.help);
    $("adjust").classList.toggle("hidden", !ui.adjust);
    $("mute-icon").classList.toggle("hidden", !ui.muted);
    if (state.phase !== "question") Pingis.clear();

    if (state.phase === "setup") renderSetup();
    if (state.phase === "board") renderBoard();
    if (state.phase === "question") renderQuestion();
    if (state.phase === "standings") renderStandings();
    if (state.phase === "winner") renderWinner();
    else stopFireworks();
    renderScores();
    save();
  }

  function renderSetup() {
    document.querySelector(".game-title").textContent = G.title;
    $("team-list").innerHTML = state.teams
      .map((t, i) => `<li>${esc(t.name)} <span class="x" data-i="${i}" title="Ta bort">✕</span></li>`)
      .join("");
    $("start").disabled = state.teams.length < 2;
    // The input stays enabled even when full, so Enter in it can still start the game
    const input = $("team-input");
    const full = state.teams.length >= MAX_TEAMS;
    input.placeholder = full ? "Max " + MAX_TEAMS + " lag – Enter startar" : "Lagnamn";
    if (!ui.help) input.focus();
  }

  function renderBoard() {
    const grid = $("grid");
    grid.style.setProperty("--cols", COLS);
    grid.style.setProperty("--rows", ROWS);
    let html = G.categories.map((c) => `<div class="cat">${esc(c.name)}</div>`).join("");
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const used = state.used[key(c, r)];
        const cur = state.cursor.c === c && state.cursor.r === r;
        html += `<div class="tile${used ? " used" : ""}${cur ? " cursor" : ""}" data-c="${c}" data-r="${r}">${VALUES[r]}</div>`;
      }
    }
    grid.innerHTML = html;
  }

  function mediaEl(m) {
    if (m.type === "video") {
      const v = document.createElement("video");
      v.src = m.src;
      v.preload = "auto";
      v.playsInline = true;
      v.muted = ui.muted;
      return v;
    }
    const img = document.createElement("img");
    img.src = m.src;
    img.alt = "";
    return img;
  }

  // ---------- Song clip (item.audio = { src, stop }) ----------
  // One file per question: 0 → stop is the cue, stop → the end is the missing line.
  let song = null; // { el, key, from, to, delay }

  function clearSong() {
    if (!song) return;
    clearTimeout(song.delay);
    song.el.pause();
    song = null;
    renderSongButton();
  }

  function renderSongButton() {
    const b = $("song-btn");
    b.classList.toggle("hidden", !song);
    $("whole-btn").classList.toggle("hidden", !song || song.to !== Infinity); // only with the answer
    if (!song) return;
    const { el, from, to } = song;
    const atStart = !el.currentTime || el.currentTime === from;
    b.textContent = !el.paused ? "⏸ Pausa (V)" : el.ended || el.currentTime >= to ? "↻ Spela igen (V)" : atStart ? "▶ Spela låten (V)" : "▶ Fortsätt (V)";
  }

  function syncSong(q, item) {
    const key = item.audio ? qKey(q) + (q.revealed ? "-a" : "") : "";
    if ((song?.key ?? "") === key) return;
    clearSong();
    if (!key) return;
    const el = new Audio(item.audio.src);
    el.preload = "auto";
    el.muted = ui.muted;
    const { stop } = item.audio;
    const s = (song = { el, key, from: q.revealed ? stop : 0, to: q.revealed ? Infinity : stop, delay: 0 });
    el.addEventListener("error", () => { if (song === s) toast("Hittar inte ljudfilen " + item.audio.src); });
    for (const type of ["play", "pause", "ended", "seeked"]) el.addEventListener(type, () => { if (song === s) renderSongButton(); });
    renderSongButton();
    // Let the right/wrong sound finish before the song continues
    if (q.revealed) s.delay = setTimeout(playSong, 800);
  }

  function playSong() {
    const s = song;
    if (!s) return;
    const { el } = s;
    if (el.ended || !el.currentTime || el.currentTime >= s.to) el.currentTime = s.from;
    el.play().catch(() => {});
    // Checked every frame: "timeupdate" is too coarse and would give away the first word
    const watch = () => {
      if (song !== s || el.paused) return;
      if (el.currentTime >= s.to) { el.pause(); el.currentTime = s.to; }
      else requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  }

  // With the answer shown: the whole clip from the start, cue and answer together
  function playWholeClip() {
    if (!song || song.to !== Infinity) return;
    clearTimeout(song.delay);
    song.el.currentTime = 0;
    song.el.play().catch(() => {});
  }

  function toggleSong() {
    clearTimeout(song.delay);
    if (song.el.paused) playSong(); else song.el.pause();
  }

  function clearMedia() {
    clearSong();
    $("q-text").dataset.key = ""; // lyrics animate in again next time
    for (const id of ["q-media", "q-answer"]) {
      $(id).innerHTML = "";
      $(id).dataset.key = "";
    }
  }

  // Lyrics: one row per line, "…" is a gap that the answer fills in.
  // Only rebuilt when something changes, so the animations don't restart on every render.
  function renderLyrics(q, item) {
    const box = $("q-text");
    const k = qKey(q);
    if (box.dataset.key !== k && box.dataset.key !== k + "-a") {
      const lines = item.q.split("\n");
      box.innerHTML = lines
        .map((l, i) => `<div class="line" style="--i:${i};--dim:${[1, 0.62, 0.4, 0.25][Math.min(3, lines.length - 1 - i)]}">` +
          esc(l).replace("…", '<span class="gap"></span>') + "</div>")
        .join("");
    }
    const gap = box.querySelector(".gap");
    gap.classList.toggle("filled", q.revealed);
    gap.textContent = q.revealed ? item.a : "";
    box.dataset.key = k + (q.revealed ? "-a" : "");
  }

  function renderQuestion() {
    const q = state.q;
    if (!q) return;
    const ch = isChallenge(q);
    const item = qItem(q);
    $("question").classList.toggle("challenge", ch);
    $("q-category").textContent = ch ? "Streakfråga" : G.categories[q.c].name;
    $("q-value").textContent = ch ? "🔥".repeat(CHALLENGE_AFTER) + " " + teamName(q.picker) : VALUES[q.r];
    const lyrics = !ch && G.categories[q.c].layout === "lyrics" && item.q.includes("…");
    $("question").classList.toggle("lyrics", lyrics);
    if (lyrics) renderLyrics(q, item);
    else { $("q-text").textContent = item.q; $("q-text").dataset.key = ""; }

    // Media: only rebuilt when it changes, so a playing video is not restarted
    const media = asList(item.media);
    $("question").classList.toggle("has-media", media.length > 0);
    const mBox = $("q-media");
    const mKey = media.length ? qKey(q) + "-" + q.mediaIndex : "";
    if (mBox.dataset.key !== mKey) {
      mBox.innerHTML = "";
      if (media.length) mBox.appendChild(mediaEl(media[q.mediaIndex]));
      mBox.dataset.key = mKey;
    }
    syncSong(q, item);
    const current = media[q.mediaIndex];
    $("q-media-nav").textContent =
      media.length > 1
        ? `${q.mediaIndex + 1} / ${media.length}   ← →` + (current?.type === "video" ? "   ·   V = spela" : "")
        : current?.type === "video" ? "V = spela / pausa" : "";

    // Status line
    let status = "";
    if (ch && q.result !== null) status = `<span class="correct">🔥 Streaken lever – ${esc(teamName(q.result))} väljer nästa</span>`;
    else if (ch && q.out.length) status = `<span class="wrong">Streaken bruten! ${esc(teamName(fairNext(q.picker)))} väljer nästa</span>`;
    else if (ch && q.revealed) status = `<span class="answering">Klarade ${esc(teamName(q.picker))} streakfrågan? J = ja · N = nej</span>`;
    else if (ch && q.answering !== null && timer.remaining > 0) status = `<span class="answering">${esc(teamName(q.answering))} svarar för att behålla streaken</span>`;
    else if (q.result !== null) status = `<span class="correct">✓ ${esc(teamName(q.result))} +${VALUES[q.r]}</span>`;
    else if (q.revealed) status = `<span class="wrong">Ingen fick rätt</span>`;
    else if (!q.open && timer.remaining <= 0) status = `<span class="wrong">Tiden är ute för ${esc(teamName(q.picker))}!</span>`;
    else if (q.answering !== null) status = `<span class="answering">${esc(teamName(q.answering))} svarar…</span>`;
    else if (timer.remaining <= 0) status = `<span class="wrong">Tiden är ute!</span>`;
    else {
      const pen = shoutPenalty(q.r);
      status = `<span class="open">Fel! Fritt fram – ropa ert lagnamn!${pen ? ` <span class="risk">(fel svar = −${pen})</span>` : ""}</span>`;
    }
    $("q-status").innerHTML = status;

    // Answer
    const aBox = $("q-answer");
    const aKey = q.revealed ? qKey(q) + "-a" : "";
    if (aBox.dataset.key !== aKey) {
      aBox.innerHTML = "";
      if (q.revealed) {
        if (!lyrics) aBox.appendChild(document.createTextNode(item.a)); // lyrics show it in the gap
        for (const m of asList(item.answerMedia)) {
          const el = mediaEl(m);
          if (m.type === "video") { el.controls = false; el.autoplay = true; }
          aBox.appendChild(el);
        }
      }
      aBox.dataset.key = aKey;
    }
    renderTimer();
  }

  function renderTimer() {
    if (state.phase !== "question" || !state.q) return;
    const t = $("timer");
    const whole = Math.ceil(timer.remaining);
    Pingis.nerves(timer.running && whole > 0 && whole <= 10 ? whole : null);
    $("timer-num").textContent = whole;
    const total = isChallenge(state.q) ? CHALLENGE_SECONDS : state.q.open ? OPEN_SECONDS : TIMER_SECONDS;
    $("timer-fill").style.width = Math.min(100, (timer.remaining / total) * 100) + "%";
    t.classList.toggle("low", timer.remaining <= 10);
    t.classList.toggle("paused", !timer.running);
    t.classList.toggle("hidden-timer", state.q.revealed);
  }

  function renderScores() {
    const q = state.phase === "question" ? state.q : null;
    $("scorebar").innerHTML = state.teams
      .map((t, i) => {
        const cls = ["team"];
        let tag = "";
        if (i === state.control && state.phase !== "winner") {
          cls.push("control");
          tag = state.phase === "board" ? "Väljer" : "";
        }
        if (q && q.answering === i) { cls.push("answering"); tag = "Svarar"; }
        if (q && q.out.includes(i)) cls.push("out");
        if (ui.adjust && ui.adjustTeam === i) cls.push("selected");
        return `<div class="${cls.join(" ")}" data-i="${i}">
          <span class="key">${i + 1}</span>
          ${tag ? `<span class="tag">${tag}</span>` : ""}
          <div class="name">${esc(t.name)}${flames(i)}</div>
          <div class="score${t.score < 0 ? " neg" : ""}">${t.score}</div>
        </div>`;
      })
      .join("");
  }

  function flames(i) {
    const s = state.streak;
    if (!s || s.team !== i || s.count < 1 || CHALLENGE_AFTER <= 0) return "";
    return ` <span class="flames">${"🔥".repeat(Math.min(s.count, CHALLENGE_AFTER))}</span>`;
  }

  function flashTeam(i, kind) {
    requestAnimationFrame(() => {
      const el = document.querySelector(`.team[data-i="${i}"]`);
      if (el) el.classList.add("flash-" + kind);
    });
  }

  function renderStandings() {
    const ranked = state.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
    const max = Math.max(1, ...ranked.map((t) => t.score));
    const delta = state.lastDelta || [];
    const left = COLS * ROWS - Object.keys(state.used).length;
    let rank = 0;
    $("standings-list").innerHTML = ranked
      .map((t, n) => {
        if (n === 0 || t.score !== ranked[n - 1].score) rank = n + 1; // ties share a place
        const d = delta[t.i] || 0;
        const pct = Math.max(0, (t.score / max) * 100);
        return `<li class="${t.i === state.control ? "next" : ""}">
          <span class="rank">${rank}</span>
          <span class="name">${esc(t.name)}${flames(t.i)}</span>
          <span class="bar"><span class="fill" data-w="${pct}"></span></span>
          <span class="score${t.score < 0 ? " neg" : ""}">${t.score}</span>
          <span class="delta ${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? "+" + d : d < 0 ? d : ""}</span>
        </li>`;
      })
      .join("");
    $("standings-next").innerHTML = state.pendingChallenge
      ? `<span class="challenge-warn">🔥 <b>${esc(teamName(state.streak.team))}</b> har ${state.streak.count} rätt i rad – dags för streakfrågan!</span>`
      : `<b>${esc(teamName(state.control))}</b> väljer nästa · ${left} ${left === 1 ? "fråga" : "frågor"} kvar`;
    $("standings-hint").textContent = state.pendingChallenge ? "Enter = till streakfrågan" : "Enter = till brädet";
    // Grow the bars from zero so the change is visible
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        document.querySelectorAll("#standings-list .fill").forEach((f) => (f.style.width = f.dataset.w + "%"))
      )
    );
  }

  function renderWinner() {
    const ranked = state.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
    const top = ranked.filter((t) => t.score === ranked[0].score);
    $("winner-name").textContent = top.map((t) => t.name).join(" & ");
    $("winner-score").textContent = ranked[0].score + " poäng";
    $("ranking").innerHTML = ranked
      .map((t) => `<li>${1 + ranked.filter((o) => o.score > t.score).length}. ${esc(t.name)}<span class="pts">${t.score}</span></li>`)
      .join("");
    startFireworks();
  }

  let toastTimer = 0;
  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 1800);
  }

  // ---------- Fireworks ----------
  let fw = null;
  function startFireworks() {
    if (fw) return;
    sfx.win();
    const canvas = $("fireworks");
    const ctx = canvas.getContext("2d");
    const parts = [];
    const colors = ["#e6c15a", "#fff0b3", "#ffffff", "#ff8a65", "#7fd1ff", "#c792ea"];
    let lastBurst = 0;
    fw = { raf: 0 };
    const resize = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
    resize();
    fw.resize = resize;
    window.addEventListener("resize", resize);

    const burst = () => {
      const x = canvas.width * (0.15 + Math.random() * 0.7);
      const y = canvas.height * (0.1 + Math.random() * 0.4);
      const color = colors[(Math.random() * colors.length) | 0];
      const n = 70 + ((Math.random() * 40) | 0);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const s = 2 + Math.random() * 4;
        parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, color });
      }
    };
    const frame = (t) => {
      if (t - lastBurst > 550) { burst(); lastBurst = t; }
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "lighter";
      for (let k = parts.length - 1; k >= 0; k--) {
        const p = parts[k];
        p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.012;
        if (p.life <= 0) { parts.splice(k, 1); continue; }
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 3, 3);
      }
      ctx.globalAlpha = 1;
      fw.raf = requestAnimationFrame(frame);
    };
    fw.raf = requestAnimationFrame(frame);
  }
  function stopFireworks() {
    if (!fw) return;
    cancelAnimationFrame(fw.raf);
    window.removeEventListener("resize", fw.resize);
    const c = $("fireworks");
    c.getContext("2d").clearRect(0, 0, c.width, c.height);
    fw = null;
  }

  // ---------- Input ----------
  function addTeam() {
    const input = $("team-input");
    const name = input.value.trim();
    if (!name) {
      if (state.teams.length >= 2) startGame();
      return;
    }
    if (state.teams.length >= MAX_TEAMS) return toast("Max " + MAX_TEAMS + " lag – tryck Enter i tomt fält för att starta");
    state.teams.push({ name, score: 0 });
    input.value = "";
    render();
  }

  $("team-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.repeat) { e.preventDefault(); addTeam(); }
  });
  $("add-team").addEventListener("click", addTeam);
  $("start").addEventListener("click", startGame);
  $("team-list").addEventListener("click", (e) => {
    const i = e.target.dataset?.i;
    if (i === undefined) return;
    state.teams.splice(+i, 1);
    render();
  });
  $("grid").addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (t) openQuestion(+t.dataset.c, +t.dataset.r);
  });
  $("scorebar").addEventListener("click", (e) => {
    const t = e.target.closest(".team");
    if (!t) return;
    const i = +t.dataset.i;
    if (state.phase === "question") teamAnswers(i);
    else if (state.phase === "board") { setControl(i); render(); }
  });
  document.addEventListener("pointerdown", () => audio(), { once: true });
  $("help-icon").addEventListener("click", () => { ui.help = !ui.help; render(); });

  // Mouse/touch buttons. They never take focus, so Space and Enter keep working as game keys.
  for (const id of ["song-btn", "whole-btn", "mute-icon"]) $(id).addEventListener("mousedown", (e) => e.preventDefault());
  $("song-btn").addEventListener("click", () => { if (song) toggleSong(); });
  $("whole-btn").addEventListener("click", playWholeClip);
  $("mute-icon").addEventListener("click", toggleMute);

  function toggleMute() {
    ui.muted = !ui.muted;
    document.querySelectorAll("video").forEach((v) => (v.muted = ui.muted));
    if (song) song.el.muted = ui.muted;
    save();
    $("mute-icon").classList.toggle("hidden", !ui.muted);
    toast(ui.muted ? "Ljud av" : "Ljud på");
  }

  function toggleVideo() {
    if (song) return toggleSong();
    const v = $("q-media").querySelector("video");
    if (!v) return;
    if (v.paused) v.play(); else v.pause();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  document.addEventListener("keydown", (e) => {
    audio(); // the first key press unlocks sound in the browser
    // A held key counts as one press, so nothing is skipped, undone or reset by accident.
    // Arrows may repeat, and so may typing in the team name field.
    if (e.repeat && !e.key.startsWith("Arrow") && (e.target.tagName !== "INPUT" || e.key === "Enter")) return e.preventDefault();
    if (e.target.tagName === "INPUT") {
      if (e.key === "Escape") e.target.blur();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const digit = /^[1-9]$/.test(e.key) ? +e.key - 1 : null;

    // Help overlay
    if (ui.help) {
      if (k === "h" || k === "Escape") {
        e.preventDefault(); // the start screen focuses the name field again: don't type the "h" there
        ui.help = false;
        render();
      }
      return;
    }
    // Score-adjust mode
    if (ui.adjust) {
      e.preventDefault();
      if (k === "Escape" || k === "p") ui.adjust = false;
      else if (digit !== null && digit < state.teams.length) ui.adjustTeam = digit;
      else if (k === "ArrowUp") return adjustScore(ADJUST_STEP);
      else if (k === "ArrowDown") return adjustScore(-ADJUST_STEP);
      return render();
    }

    // Global keys
    if (e.key === "R" && e.shiftKey) {
      if (Date.now() < ui.resetArmedUntil) {
        stopTimer();
        state = fresh();
        history = [];
        ui.resetArmedUntil = 0;
        clearMedia();
        render();
        toast("Nytt spel");
      } else {
        ui.resetArmedUntil = Date.now() + 3000;
        toast("Tryck Shift+R igen för att börja om (allt nollställs)");
      }
      return;
    }
    if (k === "h") { ui.help = true; return render(); }
    if (k === "m") {
      return toggleMute();
    }
    if (k === "f") return toggleFullscreen();
    if (state.phase === "setup") {
      if (k === "Enter") startGame(); // focus left the name field (e.g. after clicking ✕)
      return;
    }
    if (k === "u") return undo();
    if (k === "p") { ui.adjust = true; ui.adjustTeam = state.control; return render(); }

    if (state.phase === "board") {
      const cur = state.cursor;
      if (k === "ArrowLeft") cur.c = (cur.c + COLS - 1) % COLS;
      else if (k === "ArrowRight") cur.c = (cur.c + 1) % COLS;
      else if (k === "ArrowUp") cur.r = (cur.r + ROWS - 1) % ROWS;
      else if (k === "ArrowDown") cur.r = (cur.r + 1) % ROWS;
      else if (k === "Enter" || k === " ") return void (e.preventDefault(), openQuestion(cur.c, cur.r));
      else if (k === "Tab") {
        e.preventDefault();
        cycleControl(e.shiftKey);
      } else if (k === "w") state.phase = "winner";
      else if (k === "s") state.phase = "standings";
      else return;
      e.preventDefault();
      return render();
    }

    if (state.phase === "question") {
      const q = state.q;
      const open = !q.revealed && q.result === null;
      if (k === " ") {
        e.preventDefault();
        // The picking team thinks with the clock running; a team that shouted answers with it paused
        if (open && (q.answering === null || !q.open)) timer.running ? stopTimer() : startTimer();
      } else if (digit !== null) {
        if (open) teamAnswers(digit);
      } else if (k === "Backspace") {
        if (open && q.open && q.answering !== null) { q.answering = null; render(); }
      } else if (k === "j" || k === "n") {
        // A streakfråga can still be judged after its answer is shown
        if (open || challengeUnjudged(q)) judge(k === "j");
      } else if (k === "Enter") {
        if (!q.revealed) reveal();
        else if (challengeUnjudged(q)) toast("Döm streakfrågan först: J = klarad, N = fel");
        else if (isChallenge(q)) closeChallenge();
        else closeQuestion();
      } else if (k === "Escape") {
        if (isChallenge(q)) {
          if (!q.revealed) skipChallenge();
          else if (challengeUnjudged(q)) toast("Döm streakfrågan först: J = klarad, N = fel");
          else closeChallenge();
        } else if (q.revealed) closeQuestion();
        else if (anyJudged(q)) { reveal(); toast("Någon har redan svarat – rutan kan inte sparas, svaret visas"); }
        else abortQuestion();
      } else if (k === "+" || k === "=") {
        if (open) { timer.remaining += 15; timer.lastWhole = Math.ceil(timer.remaining); renderQuestion(); save(); }
      } else if (k === "ArrowLeft" || k === "ArrowRight") {
        const n = asList(qItem(q).media).length;
        if (n > 1) {
          q.mediaIndex = (q.mediaIndex + (k === "ArrowRight" ? 1 : n - 1)) % n;
          render();
        }
      } else if (k === "v") {
        toggleVideo();
      } else if (k === "l") {
        playWholeClip();
      } else if (k === "Tab") {
        e.preventDefault();
      }
      return;
    }

    if (state.phase === "standings") {
      if (k === "Enter" || k === " " || k === "Escape") {
        e.preventDefault();
        if (state.pendingChallenge) {
          if (k !== "Escape") return startChallenge();
          state.pendingChallenge = false;
          toast("Streakfrågan hoppades över");
        }
        state.lastDelta = null; // S on the board later shows the scores without old +/−
        state.phase = "board";
        render();
      } else if (k === "Tab" && !state.pendingChallenge) {
        e.preventDefault();
        cycleControl(e.shiftKey);
        render();
      }
      return;
    }

    if (state.phase === "winner") {
      if (k === "Escape" || k === "w") { state.phase = "board"; render(); }
    }
  });

  // ---------- Go ----------
  load();
  render();
})();
