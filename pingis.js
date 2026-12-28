// Pingis the rabbit reacts to the game. game.js calls:
//   Pingis.correct(points, passedChallenge) · Pingis.wrong(failedChallenge)
//   Pingis.nerves(seconds left, or null)
//   Pingis.clear()                          – remove every reaction (new screen, undo)
// He never takes clicks or keys, so the host can play on while he moves.
window.Pingis = (() => {
  "use strict";

  const LINES = {
    correct: ["Pingis är stolt!", "Morot på det!", "Skutt!"],
    wrong: ["Nej.", "Pingis är besviken.", "Pinsamt."],
    passed: ["Okej då. Passera."],
    failed: ["Stopp där."],
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const layer = document.createElement("div");
  layer.id = "pingis";
  document.getElementById("scorebar").before(layer);
  for (const n of ["happy", "grumpy", "nervous"]) new Image().src = `media/pingis-${n}.webp`; // no delay the first time

  // Take the lines in turn, so none repeats until all have been used
  const turn = {};
  const line = (kind) => LINES[kind][(turn[kind] = (turn[kind] ?? -1) + 1) % LINES[kind].length];

  function rabbit(mood, cls, text, points) {
    const el = document.createElement("div");
    el.className = "rabbit " + cls;
    const img = document.createElement("img");
    img.src = `media/pingis-${mood}.webp`;
    img.alt = "";
    el.append(img);
    if (text) {
      const b = document.createElement("div");
      b.className = "bubble";
      if (points) {
        const p = document.createElement("b");
        p.textContent = "+" + points + "!";
        b.append(p);
      }
      b.append(text);
      el.append(b);
    }
    layer.append(el);
    return el;
  }

  // Run the animation, then remove him
  const play = (el, frames, duration) => {
    const a = el.animate(frames, { duration, fill: "both" });
    a.onfinish = () => el.remove();
  };

  function confetti() {
    if (calm) return;
    for (let k = 0; k < 40; k++) {
      const el = document.createElement("i");
      const carrot = k % 3 === 0;
      el.className = carrot ? "carrot" : "bit";
      if (carrot) el.textContent = "🥕";
      el.style.left = Math.random() * 100 + "%";
      layer.append(el);
      const spin = (Math.random() - 0.5) * 1080;
      const drift = (Math.random() - 0.5) * 20;
      const a = el.animate(
        [{ transform: "translate(0, -10vh) rotate(0)" }, { transform: `translate(${drift}vh, 95vh) rotate(${spin}deg)` }],
        { duration: 1500 + Math.random() * 900, delay: Math.random() * 500, easing: "cubic-bezier(.3,.1,.8,.9)", fill: "both" }
      );
      a.onfinish = () => el.remove();
    }
  }

  function correct(points, passedChallenge) {
    clear();
    const el = rabbit("happy", "happy", line(passedChallenge ? "passed" : "correct"), points);
    // Never cover the answer: shrink when it is wide and there is little room under it
    const answer = (document.querySelector("#question.lyrics .gap") ?? document.getElementById("q-answer")).getBoundingClientRect();
    const box = layer.getBoundingClientRect();
    const vh = innerHeight / 100;
    const room = answer.right > innerWidth * 0.62 ? box.bottom - answer.bottom - 2 * vh : 40 * vh;
    el.style.height = Math.max(20 * vh, Math.min(40 * vh, room)) + "px";
    play(el, [
      { transform: "translateY(110%)", easing: "ease-out" },
      { transform: "translateY(0) scale(0.96, 1.05)", offset: 0.12, easing: "ease-in" },
      { transform: "translateY(8%) scale(1.05, 0.94)", offset: 0.19, easing: "ease-out" },
      { transform: "translateY(-5%) rotate(-4deg)", offset: 0.28, easing: "ease-in" },
      { transform: "translateY(8%) scale(1.05, 0.94)", offset: 0.36, easing: "ease-out" },
      { transform: "translateY(-3%) rotate(4deg)", offset: 0.44, easing: "ease-in" },
      { transform: "translateY(2%)", offset: 0.52 },
      { transform: "translateY(2%)", offset: 0.88, easing: "ease-in" },
      { transform: "translateY(110%)" },
    ], 2800);
    confetti();
  }

  function wrong(failedChallenge) {
    clear();
    // Slow in, a long silent stare, slow out
    const el = rabbit("grumpy", "judge", line(failedChallenge ? "failed" : "wrong"));
    play(el, [
      { transform: "translateX(115%)", easing: "ease-out" },
      { transform: "translateX(0)", offset: 0.3 },
      { transform: "translateX(0)", offset: 0.75, easing: "ease-in" },
      { transform: "translateX(115%)" },
    ], 3000);
    el.querySelector(".bubble").animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.42 }, { opacity: 1, offset: 0.45 }, { opacity: 1 }], { duration: 3000, fill: "both" });
  }

  // The last ten seconds: he peeks up and shakes more and more
  function nerves(seconds) {
    let el = layer.querySelector(".nervous");
    if (seconds === null) return void el?.remove();
    el ??= rabbit("nervous", "nervous");
    el.style.setProperty("--shake", calm ? "0vh" : (0.05 + (10 - seconds) * 0.07).toFixed(2) + "vh");
  }

  const clear = () => { layer.innerHTML = ""; };

  return { correct, wrong, nerves, clear };
})();
