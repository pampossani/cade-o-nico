(() => {
  "use strict";

  const levels = [
    { title: "Um dia na praia", kicker: "CENÁRIO 01", theme: "beach", target: { x: 755, y: 385 } },
    { title: "Confusão na feira", kicker: "CENÁRIO 02", theme: "market", target: { x: 270, y: 300 } },
    { title: "Festa no parque", kicker: "CENÁRIO 03", theme: "park", target: { x: 820, y: 260 } }
  ];

  const $ = (id) => document.getElementById(id);
  const scene = $("scene");
  const timerEl = $("timer");
  const timerWrap = $("timerWrap");
  const scoreEl = $("score");
  const feedback = $("feedback");
  const overlay = $("overlay");
  const nextBtn = $("nextBtn");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let levelIndex = 0;
  let score = 0;
  let attempts = 0;
  let seconds = 60;
  let timed = true;
  let interval = null;
  let finished = false;
  let found = false;

  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const rnd = (seed) => {
    let x = seed >>> 0;
    return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
  };

  function person(x, y, i, isTarget = false, scale = 1) {
    const colors = ["#d96c52","#4b8c83","#e4b44e","#7394bc","#d77c9a","#8c77ae","#e18d4b","#5c9870"];
    const hair = ["#4a342c","#332d2a","#b87943","#5b4336","#292c2c"];
    const shirt = isTarget ? "#b7df4b" : colors[i % colors.length];
    const skin = ["#c98758","#e0aa7d","#9c6248","#f0c49a"][i % 4];
    const headwear = isTarget ? "#7651a8" : (i % 7 === 0 ? "#e9c65a" : "none");
    const bag = isTarget ? "#ef8b39" : (i % 5 === 0 ? "#c58a55" : "none");
    const w = 34 * scale, h = 64 * scale;
    return `<g class="person ${isTarget ? "hidden-target" : ""}" data-x="${x}" data-y="${y}" transform="translate(${x} ${y}) scale(${scale})">
      ${bag !== "none" ? `<path d="M-14 27 Q-25 28 -22 53 L-12 55 L-7 31Z" fill="${bag}" stroke="#594c3c" stroke-width="1.8"/>` : ""}
      <path d="M-10 24 Q0 18 10 24 L14 54 L-14 54Z" fill="${shirt}" stroke="#384c42" stroke-width="1.7"/>
      ${isTarget ? `<path d="M-11 31 H11 M-12 40 H12 M-13 49 H13" stroke="#fff8dd" stroke-width="4"/>` : ""}
      <path d="M-8 53 L-9 63 M8 53 L9 63" stroke="#45413c" stroke-width="5" stroke-linecap="round"/>
      <path d="M-15 29 L-19 47 M15 29 L19 47" stroke="${skin}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="0" cy="12" rx="12" ry="14" fill="${skin}" stroke="#684b3b" stroke-width="1.5"/>
      <path d="M-11 9 Q-12 -5 0 -5 Q13 -4 12 10 Q5 1 -2 4 Q-7 7 -11 9" fill="${hair[i % hair.length]}"/>
      <circle cx="-4" cy="13" r="1.5" fill="#302f2b"/><circle cx="4" cy="13" r="1.5" fill="#302f2b"/>
      ${headwear !== "none" ? `<path d="M-13 2 Q-11 -12 0 -13 Q12 -11 13 2Z" fill="${headwear}" stroke="#49336b" stroke-width="1.7"/><path d="M-17 3 Q0 -1 17 3" stroke="${headwear}" stroke-width="5" stroke-linecap="round"/>` : ""}
      ${isTarget ? `<path d="M-5 20 Q0 24 5 20" fill="none" stroke="#754936" stroke-width="1.5"/>` : ""}
    </g>`;
  }

  function umbrella(x,y,color,scale=1) {
    return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M0 0 Q-42 -42 -75 0 Q-40 -10 0 0 Q38 -40 75 0 Q38 -10 0 0Z" fill="${color}" stroke="#775d48" stroke-width="2"/><path d="M0 0 V65" stroke="#775d48" stroke-width="3"/><path d="M0 65 Q0 74 9 70" fill="none" stroke="#775d48" stroke-width="3"/></g>`;
  }

  function palm(x,y,s=1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 Q-5 -48 9 -91" fill="none" stroke="#9a6d48" stroke-width="13"/><path d="M8 -87 Q-35 -120 -57 -92 Q-22 -102 8 -82 Q-3 -125 20 -139 Q18 -105 13 -82 Q43 -125 69 -107 Q36 -108 13 -78 Q65 -83 75 -57 Q42 -76 8 -74" fill="#4e936d" stroke="#386e56" stroke-width="3"/></g>`;
  }

  function marketStall(x,y,color,label) {
    return `<g transform="translate(${x} ${y})"><rect x="-62" y="0" width="124" height="72" rx="4" fill="#d6a36a" stroke="#7b6048" stroke-width="2"/><path d="M-68 0 L-55 -38 H55 L68 0Z" fill="${color}" stroke="#7b6048" stroke-width="2"/><path d="M-34 -38 V0 M0 -38 V0 M34 -38 V0" stroke="#fff4d8" stroke-width="14"/><rect x="-48" y="18" width="96" height="38" rx="3" fill="#f3d9a4"/><text x="0" y="42" text-anchor="middle" font-size="12" font-weight="bold" fill="#72513b">${label}</text></g>`;
  }

  function tree(x,y,s=1) {
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 V75" stroke="#8c6346" stroke-width="13"/><circle cx="-22" cy="-12" r="31" fill="#6e9c62"/><circle cx="17" cy="-28" r="35" fill="#80ad6d"/><circle cx="34" cy="1" r="27" fill="#5d8e5a"/></g>`;
  }

  function background(theme) {
    if (theme === "beach") return `
      <rect width="1000" height="600" fill="#9bd4e0"/>
      <circle cx="865" cy="82" r="48" fill="#ffe18a"/>
      <path d="M0 210 Q150 170 300 215 T600 205 T1000 210 V600 H0Z" fill="#4daeb4"/>
      <path d="M0 300 Q200 260 400 305 T800 298 T1000 300 V600 H0Z" fill="#62c1bd"/>
      <path d="M0 390 Q240 360 500 392 T1000 380 V600 H0Z" fill="#f2d39b"/>
      <path d="M0 440 Q230 415 470 445 T1000 430 V600 H0Z" fill="#f7dfae"/>
      ${palm(90,380,.8)}${palm(925,365,.72)}
      ${umbrella(255,350,"#e77859",.8)}${umbrella(690,335,"#e9c85e",.8)}
      <path d="M0 515 Q170 500 340 520 T690 510 T1000 520" fill="none" stroke="#dfbd83" stroke-width="3"/>`;
    if (theme === "market") return `
      <rect width="1000" height="600" fill="#d7e5cb"/>
      <rect y="0" width="1000" height="220" fill="#b8d4b6"/>
      <path d="M0 220 L1000 220 V600 H0Z" fill="#d9bd8e"/>
      <path d="M0 390 L1000 350 V600 H0Z" fill="#cba879"/>
      <path d="M0 245 H1000 M0 270 H1000" stroke="#f4e4bf" stroke-width="7"/>
      ${marketStall(155,220,"#d86d51","FRUTAS")}${marketStall(500,205,"#e8bd58","FLORES")}${marketStall(835,220,"#6b9d86","PÃES")}
      <path d="M0 540 Q250 510 500 540 T1000 530" fill="none" stroke="#b28d65" stroke-width="4"/>
      ${tree(35,250,.7)}${tree(960,245,.7)}`;
    return `
      <rect width="1000" height="600" fill="#b9d9ec"/>
      <circle cx="130" cy="88" r="38" fill="#ffe08a"/>
      <path d="M0 250 Q190 190 390 250 T800 235 T1000 245 V600 H0Z" fill="#84b77c"/>
      <path d="M0 360 Q250 315 500 355 T1000 340 V600 H0Z" fill="#6caa70"/>
      <path d="M0 465 Q230 430 480 460 T1000 450 V600 H0Z" fill="#d9c58e"/>
      ${tree(80,340,.85)}${tree(910,330,.95)}
      <path d="M390 0 V190 M610 0 V190" stroke="#bd6f68" stroke-width="7"/>
      <path d="M390 35 L430 78 L470 35 L510 78 L550 35 L590 78 L610 35" fill="none" stroke="#f3d9a4" stroke-width="15"/>
      <rect x="430" y="205" width="145" height="90" rx="7" fill="#d67c56" stroke="#87563f" stroke-width="3"/>
      <path d="M420 205 L502 150 L585 205Z" fill="#e9c46b" stroke="#87563f" stroke-width="3"/>
      <rect x="486" y="237" width="34" height="58" fill="#f6dca6"/>`;
  }

  function props(theme, random) {
    let out = "";
    for (let i=0;i<32;i++) {
      const x = 25 + random()*950, y = 245 + random()*320;
      if (theme === "beach") {
        const kind = i%4;
        if (kind===0) out += `<g transform="translate(${x} ${y})"><path d="M-12 5 Q0 -10 12 5Z" fill="#f4a94e"/><path d="M0 4 V16" stroke="#7c6144" stroke-width="2"/></g>`;
        else if (kind===1) out += `<path d="M${x-8} ${y} q8 -15 16 0 q-8 10 -16 0" fill="#fff2d2" stroke="#d7a86b" stroke-width="2"/>`;
        else if (kind===2) out += `<circle cx="${x}" cy="${y}" r="7" fill="#f0a4a0" stroke="#fff0d5" stroke-width="2"/>`;
        else out += `<path d="M${x-10} ${y} q10 -14 20 0 q-10 14 -20 0" fill="#f7e7c1"/>`;
      } else if (theme === "market") {
        out += `<g transform="translate(${x} ${y})"><circle r="8" fill="${["#d96e54","#e8c451","#8da95c"][i%3]}"/><path d="M-5 -3 Q0 -13 5 -3" stroke="#6b8b51" stroke-width="3" fill="none"/></g>`;
      } else {
        out += `<g transform="translate(${x} ${y})"><circle r="8" fill="${["#f3d06d","#e68c8b","#9e8ac2"][i%3]}"/><path d="M0 8 V19" stroke="#477c50" stroke-width="2"/></g>`;
      }
    }
    return out;
  }

  function buildScene(index) {
    const level = levels[index];
    const random = rnd(145 + index*919);
    let svg = `<svg viewBox="0 0 1000 600" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(level.title)} com muitas pessoas e detalhes">
      <defs>
        <pattern id="grain" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="1" fill="#fff" opacity=".18"/><circle cx="24" cy="19" r="1.3" fill="#765c3e" opacity=".08"/></pattern>
      </defs>
      ${background(level.theme)}
      ${props(level.theme, random)}
      <rect width="1000" height="600" fill="url(#grain)"/>`;

    // Personagens distribuídos em planos, com variação de tamanho para dar profundidade.
    const people = [];
    for (let i=0;i<64;i++) {
      let x = 28 + random()*944;
      let y = 290 + random()*270;
      const scale = .64 + random()*.48;
      people.push({x,y,scale,i});
    }
    people.sort((a,b)=>a.y-b.y);
    people.forEach(p => { svg += person(p.x,p.y,p.i,false,p.scale); });

    // Elementos extras e pequenos grupos tornam cada cenário mais movimentado.
    for (let i=0;i<16;i++) {
      const x=35+random()*930, y=285+random()*270;
      const c=["#e9b75c","#7fa4bb","#d88a77","#7eaa83"][i%4];
      svg += `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="13" ry="5" fill="#6f6a52" opacity=".18"/><path d="M-9 -3 Q0 -12 9 -3 L11 17 H-11Z" fill="${c}" stroke="#5b594b" stroke-width="1.3"/><circle cy="-10" r="7" fill="#d5a17b" stroke="#795b48" stroke-width="1.2"/></g>`;
    }

    const t = level.target;
    svg += person(t.x,t.y,99,true,1.03);
    // Área de acerto não fica marcada até o jogador encontrar o personagem.
    svg += `<circle class="found-ring" id="foundRing" cx="${t.x}" cy="${t.y+3}" r="39" opacity="0"/>`;
    svg += `</svg>`;
    scene.innerHTML = svg;
  }

  function stopTimer() {
    if (interval) { clearInterval(interval); interval = null; }
  }

  function updateTimer() {
    timerEl.textContent = timed ? seconds : "∞";
    timerEl.classList.toggle("urgent", timed && seconds <= 10);
  }

  function startTimer() {
    stopTimer();
    if (!timed || finished || found) return;
    interval = setInterval(() => {
      seconds--;
      updateTimer();
      if (seconds <= 0) {
        stopTimer();
        finished = true;
        showOverlay("⏰", "O tempo acabou!", "Não tem problema: tente novamente e encontre o Nico.", "Tentar de novo");
        nextBtn.onclick = restartLevel;
      }
    }, 1000);
  }

  function setFeedback(message, type="") {
    feedback.textContent = message;
    feedback.className = "scene-feedback" + (type ? " " + type : "");
  }

  function updateStats() {
    scoreEl.textContent = score;
    $("attempts").textContent = `${attempts} ${attempts === 1 ? "tentativa" : "tentativas"}`;
  }

  function showOverlay(icon, title, text, buttonText) {
    $("overlayIcon").textContent = icon;
    $("overlayTitle").textContent = title;
    $("overlayText").textContent = text;
    nextBtn.textContent = buttonText;
    overlay.hidden = false;
  }

  function hideOverlay() { overlay.hidden = true; }

  function startLevel() {
    stopTimer();
    seconds = 60;
    attempts = 0;
    finished = false;
    found = false;
    hideOverlay();
    buildScene(levelIndex);
    $("levelCount").textContent = `FASE ${levelIndex+1} DE ${levels.length}`;
    $("progressFill").style.width = `${((levelIndex+1)/levels.length)*100}%`;
    $("sceneKicker").textContent = levels[levelIndex].kicker;
    $("sceneTitle").textContent = levels[levelIndex].title;
    updateTimer();
    updateStats();
    setFeedback("Encontre o Nico!");
    startTimer();
  }

  function restartLevel() {
    startLevel();
  }

  function findTarget(event) {
    if (finished || found) return;
    const svg = scene.querySelector("svg");
    if (!svg) return;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(svg.getScreenCTM().inverse());
    attempts++;
    updateStats();

    const target = levels[levelIndex].target;
    const dx = local.x - target.x;
    const dy = local.y - (target.y + 20);
    const distance = Math.sqrt(dx*dx + dy*dy);

    if (distance < 38) {
      found = true;
      stopTimer();
      const bonus = timed ? Math.max(0, seconds) * 2 : 0;
      const earned = 100 + bonus;
      score += earned;
      updateStats();
      const ring = $("foundRing");
      if (ring) ring.setAttribute("opacity", "1");
      setFeedback("Você encontrou o Nico! ✨", "good");
      showOverlay("✦", "Encontrou!", `Mandou bem! Você ganhou ${earned} pontos${timed ? ` (incluindo ${bonus} de bônus)` : ""}.`, levelIndex === levels.length-1 ? "Jogar novamente ↻" : "Próxima fase →");
      nextBtn.onclick = () => {
        if (levelIndex === levels.length-1) {
          levelIndex = 0;
          score = 0;
          startLevel();
        } else {
          levelIndex++;
          startLevel();
        }
      };
    } else {
      setFeedback("Ainda não! Continue procurando…", "bad");
      if (!reducedMotion) {
        scene.animate([{transform:"translateX(0)"},{transform:"translateX(-3px)"},{transform:"translateX(3px)"},{transform:"translateX(0)"}], {duration:180});
      }
    }
  }

  $("timedMode").addEventListener("click", () => {
    if (timed) return;
    timed = true;
    $("timedMode").classList.add("active");
    $("relaxedMode").classList.remove("active");
    $("timedMode").setAttribute("aria-pressed","true");
    $("relaxedMode").setAttribute("aria-pressed","false");
    timerWrap.style.opacity = "1";
    startLevel();
  });

  $("relaxedMode").addEventListener("click", () => {
    if (!timed) return;
    timed = false;
    $("relaxedMode").classList.add("active");
    $("timedMode").classList.remove("active");
    $("relaxedMode").setAttribute("aria-pressed","true");
    $("timedMode").setAttribute("aria-pressed","false");
    timerWrap.style.opacity = ".55";
    startLevel();
  });

  $("restartBtn").addEventListener("click", restartLevel);
  scene.addEventListener("click", findTarget);
  $("year").textContent = new Date().getFullYear();
  startLevel();
})();