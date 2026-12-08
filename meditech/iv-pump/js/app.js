/* UI wiring: renders the pump, bedside panel, scenario coach, library. */
const APP_SRC = (document.currentScript && document.currentScript.src) || location.href;
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const setHTML = (el, html) => { if (el._h !== html) { el._h = html; el.innerHTML = html; } };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };

  // Which pump the student practices on: "mod" (modular, pump.js) or "sq" (single channel, spectrum.js).
  const CFG0 = window.IVP_CONFIG || {};
  let DEV = CFG0.device || store.get("ivp-dev") || null;
  if (!["mod", "sq", "plum", "space", "syr"].includes(DEV)) DEV = null;
  const ENGINES = { mod: Pump, sq: Spectrum, plum: Plum, space: Space, syr: Syringe };
  const DEVICE_EL = { mod: "#pump", sq: "#sq", plum: "#plum", space: "#space", syr: "#syr" };
  let P = ENGINES[DEV] || Pump;

  let speed = 1;
  let scn = null;   // current scenario definition
  let X = null;     // scenario runtime state
  let hintsShown = 0;
  const practiceScore = { correct: 0, total: 0, streak: 0, best: +(store.get("ivp-best") || 0) };
  let practiceFilter = store.get("ivp-spec") || "all";
  // Optional settings injected by a build (e.g. the SCORM package locks the page to the check-off).
  const CFG = window.IVP_CONFIG || {};
  let quiz = null; // { count, specs, used, results, done }
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ------------------------------------------------------------ tabs
  $$(".tab").forEach((t) => t.addEventListener("click", () => showTab(t.id.replace("tab-", ""))));
  function showTab(name) {
    $$(".tab").forEach((t) => t.setAttribute("aria-selected", String(t.id === "tab-" + name)));
    $$(".view").forEach((v) => (v.hidden = v.id !== "view-" + name));
    store.set("ivp-tab", name);
    if (name === "practice") requestAnimationFrame(fitPump);
  }
  const hashTab = location.hash.replace("#", "");
  showTab(["practice", "library", "basics"].includes(hashTab) ? hashTab : store.get("ivp-tab") || "practice");

  // ------------------------------------------------------------ pump keys
  $$(".sk").forEach((b) => b.addEventListener("click", () => { keyTone(); Pump.softKey(b.dataset.side, +b.dataset.i); }));
  $$(".key[data-key]").forEach((b) => b.addEventListener("click", () => { keyTone(); Pump.key(b.dataset.key); }));
  $("#powerKey").addEventListener("click", () => {
    audioUnlock();
    Pump.systemOn();
    if (Pump.state.screen.id === "boot") powerOnTone();
  });
  $("#lcd").addEventListener("click", (e) => {
    const l = e.target.closest("[data-side]");
    if (l) { keyTone(); Pump.softKey(l.dataset.side, +l.dataset.i); }
  });
  document.addEventListener("keydown", (e) => {
    if ($("#view-practice").hidden || !DEV || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (DEV === "sq") {
      if (/^[0-9.]$/.test(e.key)) { keyTone(); Spectrum.key(e.key); }
      else if (e.key === "Enter" && !/BUTTON/.test(document.activeElement.tagName)) { keyTone(); Spectrum.key("OK"); }
      return;
    }
    if (DEV === "syr") {
      const map = { Enter: "ENTER", Backspace: "BACK", Escape: "BACK" };
      if (/^[0-9.]$/.test(e.key)) { keyTone(); Syringe.key(e.key); }
      else if (map[e.key] && !(e.key === "Enter" && /BUTTON/.test(document.activeElement.tagName))) { e.preventDefault(); keyTone(); Syringe.key(map[e.key]); }
      return;
    }
    if (DEV === "space") {
      const map = { ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT", Backspace: "C", Escape: "C" };
      if (map[e.key]) { e.preventDefault(); keyTone(); Space.key(map[e.key]); }
      else if (e.key === "Enter" && !/BUTTON/.test(document.activeElement.tagName)) { keyTone(); Space.key("OK"); }
      return;
    }
    if (DEV === "plum") {
      const map = { ArrowUp: "UP", ArrowDown: "DOWN", Backspace: "CLEAR", Escape: "CLEAR" };
      if (/^[0-9.]$/.test(e.key)) { keyTone(); Plum.key(e.key); }
      else if (map[e.key]) { e.preventDefault(); keyTone(); Plum.key(map[e.key]); }
      return;
    }
    if (/^[0-9.]$/.test(e.key)) P.key(e.key);
    else if (e.key === "Enter" && !/BUTTON/.test(document.activeElement.tagName)) P.key("ENTER");
    else if (e.key === "Backspace" || e.key === "Escape") P.key("CLEAR");
  });

  CHANNEL_IDS.forEach((id) => {
    const m = $("#mod" + id);
    m.innerHTML = `
      <div class="mod-top"><span class="mod-letter">${id}</span><span class="mod-name">PUMP<br>MODULE</span></div>
      <div class="mod-disp dim" aria-live="polite"></div>
      <div class="mod-status"><span><i class="led red"></i>ALARM</span><span><i class="led green"></i>INFUSING</span></div>
      <button class="mbtn select" data-mk="SELECT">CHANNEL<br>SELECT</button>
      <div class="mod-btns">
        <button class="mbtn pause" data-mk="PAUSE">PAUSE</button>
        <button class="mbtn restart" data-mk="RESTART">RESTART</button>
        <button class="mbtn off" data-mk="OFF">CHANNEL OFF</button>
      </div>
      <div class="mod-door">
        <svg viewBox="0 0 100 150" aria-hidden="true">
          <rect x="44" y="0" width="12" height="150" rx="4" fill="#f2f6f5" stroke="#8d9795" class="tube"></rect>
          <rect x="30" y="52" width="40" height="46" rx="5" fill="#b4bdbb" stroke="#8d9795"></rect>
          <g class="drops"><circle class="drop" cx="50" cy="18" r="3"></circle><circle class="drop" cx="50" cy="104" r="3" style="animation-delay:.6s"></circle></g>
        </svg>
        <div class="door-state"></div>
      </div>`;
    $$("[data-mk]", m).forEach((b) => b.addEventListener("click", () => { keyTone(); Pump.moduleKey(id, b.dataset.mk); }));
  });

  // Single-channel pump keys
  $$(".sqk").forEach((b) => b.addEventListener("click", () => { keyTone(); Spectrum.softKey("B", +b.dataset.i); }));
  $$("[data-sq]").forEach((b) => b.addEventListener("click", () => { keyTone(); Spectrum.key(b.dataset.sq); }));
  $("#sqPower").addEventListener("click", () => {
    audioUnlock();
    const was = Spectrum.state.on;
    if (was) keyTone();
    Spectrum.power();
    if (!was && Spectrum.state.screen.id === "boot") sqPowerTone();
  });
  $("#sqScreen").addEventListener("click", (e) => {
    const l = e.target.closest("[data-i]");
    if (l) { keyTone(); Spectrum.softKey("B", +l.dataset.i); }
  });

  // Dual-line cassette pump keys
  // The recorded start beep plays when a line actually starts.
  const plumAct = (fn) => { const n = Plum.state.log.length; fn(); if (Plum.state.log.slice(n).some((e) => /^(start|startSecondary|titrate|resume)$/.test(e.type))) plumPowerTone(); };
  $$(".plk").forEach((b) => b.addEventListener("click", () => { keyTone(); plumAct(() => Plum.softKey("B", +b.dataset.i)); }));
  $$("[data-pl]").forEach((b) => b.addEventListener("click", () => { keyTone(); plumAct(() => Plum.key(b.dataset.pl)); }));
  $("#plPower").addEventListener("click", () => {
    audioUnlock();
    const was = Plum.state.on;
    if (was) keyTone();
    Plum.power();
    if (!was && Plum.state.screen.id === "boot") plumPowerTone();
  });
  $("#plScreen").addEventListener("click", (e) => {
    const l = e.target.closest("[data-i]");
    if (l) { keyTone(); Plum.softKey("B", +l.dataset.i); }
  });

  // Syringe pump keys
  $$("[data-sy]").forEach((b) => {
    if (b.dataset.sy === "BOLUS") return;
    b.addEventListener("click", () => { keyTone(); Syringe.key(b.dataset.sy); });
  });
  // BOLUS: a press opens priming from the ready screen; on the prime screen
  // it must be pressed and held (priming volume counts up while held).
  const syBolus = $('[data-sy="BOLUS"]');
  syBolus.addEventListener("pointerdown", (e) => {
    e.preventDefault(); keyTone();
    if (Syringe.state.screen.id === "prime") Syringe.bolusDown(); else Syringe.key("BOLUS");
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => syBolus.addEventListener(ev, () => Syringe.bolusUp()));
  $$(".syk").forEach((b) => b.addEventListener("click", () => { keyTone(); Syringe.softKey("B", +b.dataset.i); }));
  $("#syScreen").addEventListener("click", (e) => { const l = e.target.closest("[data-i]"); if (l) { keyTone(); Syringe.softKey("B", +l.dataset.i); } });
  $("#syPower").addEventListener("click", () => {
    audioUnlock();
    const was = Syringe.state.on;
    if (was) keyTone();
    Syringe.power();
    if (!was && Syringe.state.screen.id === "boot") syrPowerTone();
  });

  // Compact arrow-key pump keys
  $$("[data-bb]").forEach((b) => b.addEventListener("click", () => { keyTone(); Space.key(b.dataset.bb); }));
  $("#bbPower").addEventListener("click", () => {
    audioUnlock();
    const was = Space.state.on;
    if (was) keyTone();
    Space.power();
    if (!was && Space.state.screen.id === "boot") spacePowerTone();
  });

  // ------------------------------------------------------------ pump picker
  // Clinical facilities and the pump each one uses.
  const FACILITIES = {
    conway: { name: "Conway", dev: "plum" },
    childrens: { name: "Children's", dev: ["sq", "syr"] },
    stmarys: { name: "St. Mary's", dev: "sq" },
    chambers: { name: "Chambers", dev: "space" },
    clarksville: { name: "Clarksville", dev: "space" },
    northwest: { name: "Northwest", dev: "mod" },
  };
  const PUMP_NAMES = { mod: "Modular pump", sq: "Single-channel pump", plum: "Dual-line cassette pump", space: "Compact arrow-key pump", syr: "Syringe pump" };
  let FAC = store.get("ivp-fac");
  function showFacLabel() {
    const f = FACILITIES[FAC];
    $("#facLabel").textContent = CFG0.device || !DEV ? "" : `${f ? f.name + " · " : ""}${PUMP_NAMES[DEV]}`;
  }

  function setDevice(dev, keepMode) {
    DEV = dev;
    if (!CFG0.device) store.set("ivp-dev", dev);
    const next = ENGINES[dev];
    if (next !== P) { P.reset(); P = next; }
    document.body.classList.toggle("dev-sq", dev === "sq");
    document.body.classList.toggle("dev-plum", dev === "plum");
    document.body.classList.toggle("dev-space", dev === "space");
    document.body.classList.toggle("dev-syr", dev === "syr");
    document.body.classList.toggle("dev-mod", dev === "mod");
    document.body.classList.remove("picking");
    $("#pumpPicker").hidden = true;
    $("#facilityPicker").hidden = true;
    $("#pump").hidden = dev !== "mod";
    $("#sq").hidden = dev !== "sq";
    $("#plum").hidden = dev !== "plum";
    $("#space").hidden = dev !== "space";
    $("#syr").hidden = dev !== "syr";
    $(".pump-wrap").hidden = false;
    $("#changePump").hidden = !!CFG0.device;
    showFacLabel();
    if (keepMode !== false && scn) loadScenario(sel.value);
    requestAnimationFrame(fitPump);
  }
  // Start screen: pick the clinical facility (or "See all pumps").
  function showFacilities() {
    document.body.classList.add("picking");
    $("#facilityPicker").hidden = false;
    $("#pumpPicker").hidden = true;
    $(".pump-wrap").hidden = true;
    $("#changePump").hidden = true;
  }
  // All pumps, or only the pumps one facility uses (e.g. Children's: two).
  function showPicker(only, facName) {
    $$(".pp-card").forEach((c) => (c.hidden = !!only && !only.includes(c.dataset.dev)));
    $("#pumpPicker h2").textContent = facName ? `${facName} uses these pumps: pick one` : "Choose the pump you want to practice on";
    document.body.classList.add("picking");
    $("#facilityPicker").hidden = true;
    $("#pumpPicker").hidden = false;
    $(".pump-wrap").hidden = true;
    $("#changePump").hidden = true;
  }
  let pickingFor = null;
  $$(".pp-card").forEach((b) => b.addEventListener("click", () => { audioUnlock(); FAC = pickingFor || "all"; store.set("ivp-fac", FAC); setDevice(b.dataset.dev); }));
  $$(".fac-card").forEach((b) => b.addEventListener("click", () => {
    audioUnlock();
    if (b.dataset.fac === "all") { pickingFor = null; return showPicker(); }
    const f = FACILITIES[b.dataset.fac];
    if (Array.isArray(f.dev)) { pickingFor = b.dataset.fac; return showPicker(f.dev, f.name); }
    pickingFor = null;
    FAC = b.dataset.fac; store.set("ivp-fac", FAC);
    setDevice(f.dev);
  }));
  $("#ppBack").addEventListener("click", showFacilities);
  $("#changePump").addEventListener("click", showFacilities);

  // ------------------------------------------------------------ fit to screen
  // Scale the whole pump (A | PC unit | B) to the available width so phones
  // see the same layout as the real device instead of wrapping the modules.
  function fitPump() {
    const wrap = $(".pump-wrap"), pump = $(DEVICE_EL[DEV] || "#pump");
    if (!wrap || !pump || wrap.offsetParent === null) return;
    pump.style.zoom = "";
    const natural = pump.scrollWidth;
    const avail = wrap.clientWidth;
    let z = Math.min(1, avail / natural);
    // Short screens (a phone held sideways): also fit the height so the
    // whole pump, keypad included, is visible without scrolling.
    if (window.innerHeight < 560) z = Math.min(z, Math.max(0.45, (window.innerHeight - 16) / pump.scrollHeight));
    if (z < 0.995) pump.style.zoom = z.toFixed(3);
  }
  window.addEventListener("resize", fitPump);
  window.addEventListener("orientationchange", () => setTimeout(fitPump, 250));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPump);

  // ------------------------------------------------------------ speed
  $$("#speedSeg button").forEach((b) => b.addEventListener("click", () => {
    speed = +b.dataset.speed;
    $$("#speedSeg button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));

  // ------------------------------------------------------------ audio
  let actx = null, audioPrimed = false;
  // Browsers (iPad/iPhone Safari especially) only allow sound after a tap, start
  // it paused, and pause it again when the app goes to the background.
  function audioUnlock() {
    if (CFG.silent) return; // Skills Day: a room full of iPads, so no pump sounds
    try {
      if (!actx) {
        // iPadOS 17+: play pump tones even when the iPad is set to silent.
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* not supported */ }
        actx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (actx.state !== "running") { const r = actx.resume(); if (r && r.catch) r.catch(() => {}); }
      if (!audioPrimed) {
        // A silent sound played inside the tap unlocks audio on iOS.
        audioPrimed = true;
        const src = actx.createBufferSource();
        src.buffer = actx.createBuffer(1, 1, 22050);
        src.connect(actx.destination);
        src.start(0);
      }
    } catch (e) { actx = null; }
  }
  ["touchend", "pointerup", "click", "keydown"].forEach((ev) => document.addEventListener(ev, audioUnlock, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && actx && actx.state !== "running") { const r = actx.resume(); if (r && r.catch) r.catch(() => {}); } });
  // Pump tones are near-pure sine beeps. Pitches and lengths were measured
  // from a recording of the real pump; the sound itself is synthesized here.
  function tone(freq, dur, when = 0, gain = 0.08, third = 0) {
    if (!actx || CFG.silent) return;
    const t = actx.currentTime + when;
    const g = actx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.setValueAtTime(gain, t + dur - 0.015);
    g.gain.linearRampToValueAtTime(0, t + dur);
    g.connect(actx.destination);
    [[freq, 1], [freq * 3, third]].forEach(([f, level]) => {
      if (!level) return;
      const o = actx.createOscillator(), lg = actx.createGain();
      o.type = "sine"; o.frequency.value = f; lg.gain.value = level;
      o.connect(lg); lg.connect(g);
      o.start(t); o.stop(t + dur + 0.01);
    });
  }
  // Haptics: a short buzz on devices with a vibration motor (Android).
  // Devices without one (iPads, laptops) skip it silently.
  function buzz(pattern, delayMs = 0) {
    if (CFG.silent || !("vibrate" in navigator)) return;
    const go = () => { try { navigator.vibrate(pattern); } catch (e) { /* not supported */ } };
    delayMs > 0 ? setTimeout(go, delayMs) : go();
  }
  // SYSTEM ON: two short high beeps, then a lower longer tone.
  function powerOnTone() { tone(3480, 0.08, 0, 0.06); tone(3480, 0.08, 0.12, 0.06); tone(3000, 0.15, 0.24, 0.06); buzz([60, 60, 60, 60, 120]); }
  // Every key press on a powered-on pump: one 1.2 kHz beep, about 0.1 s
  // (single-channel pump: 1 kHz, about 0.09 s).
  function keyTone() {
    audioUnlock();
    if (!P.state.on) return;
    if (DEV === "sq") tone(1000, 0.09, 0, 0.07, 0.12);
    else if (DEV === "plum") tone(2877, 0.05, 0, 0.05);
    else if (DEV === "space") tone(3915, 0.06, 0, 0.04);
    else if (DEV === "syr") tone(2000, 0.05, 0, 0.05);
    else tone(1200, 0.1, 0, 0.07, 0.16);
    buzz(20);
  }
  // Single-channel pump power on: a short rising two-note chime.
  // Cassette pump: one beep at power on (the manual says to listen for it).
  // Syringe pump start-up (measured from a recording): 717 Hz for 0.3 s, then a short 717 Hz beep.
  function syrPowerTone() { tone(717, 0.3, 0, 0.08, 0.12); tone(717, 0.09, 0.33, 0.08, 0.12); buzz([300, 30, 90]); }
  // Compact pump power on (measured from a recording): a 613 Hz tone, 0.55 s,
  // then a short high 3.9 kHz beep (the manual: two tones during the self test).
  function spacePowerTone() { tone(613, 0.55, 0, 0.08, 0.1); tone(3915, 0.1, 0.9, 0.04); buzz([200, 300, 60]); }
  // Cassette pump: a single 2.88 kHz beep, 0.21 s (measured from a recording);
  // used at power on and when a line is started.
  function plumPowerTone() { tone(2877, 0.21, 0, 0.06); buzz([120]); }
  function sqPowerTone() { tone(1000, 0.12, 0, 0.06); tone(1500, 0.18, 0.15, 0.06); buzz([60, 60, 120]); }
  // A channel is "selected but not started" from CHANNEL SELECT until START:
  // any step of the programming flow, or an edited (not yet started) change.
  const FLOW_SCREENS = ["infusionMenu", "list", "conc", "drugConfirm", "advisory", "setup", "weight", "program", "limit"];
  function channelPending(S) {
    const sc = S.screen;
    if (!FLOW_SCREENS.includes(sc.id)) return false;
    const d = sc.draft || (sc.back && sc.back.draft);
    if (d && d.titrate) return d.changed;
    return true;
  }
  let lastRemind = 0;
  let lastBeep = 0;
  function alarmAudio(S) {
    if (!S.on || Date.now() < S.silencedUntil) return;
    if (DEV === "sq") return sqAlarmAudio(S);
    if (DEV === "plum") return plumAlarmAudio(S);
    if (DEV === "space") return spaceAlarmAudio(S);
    if (DEV === "syr") return syrAlarmAudio(S);
    const alarms = CHANNEL_IDS.map((id) => S.channels[id].alarm).filter(Boolean);
    if (!alarms.length) {
      // Steady single reminder beep until the program is started.
      if (channelPending(S) && Date.now() - lastRemind >= 1500) { lastRemind = Date.now(); tone(2200, 0.25, 0, 0.05, 0.07); }
      return;
    }
    const high = alarms.some((a) => a.level === "high");
    // High priority (occlusion, air in line, infusion complete): two 0.5 s
    // beeps at 2.2 kHz, 0.12 s apart, repeating every ~2 s (measured from the
    // pump's occlusion alarm). Low priority: one short 2.2 kHz beep every 5 s.
    const gap = high ? 2040 : 5000;
    // Schedule on the audio clock so the repeat stays on its cadence even
    // though this check runs every 250 ms.
    const now = Date.now();
    const next = lastBeep + gap;
    if (now < next - 260) return;
    const lead = now < next ? (next - now) / 1000 : 0;
    lastBeep = now < next + 260 ? next : now;
    if (high) { tone(2200, 0.51, lead, 0.08, 0.07); tone(2200, 0.51, lead + 0.63, 0.08, 0.07); buzz([500, 120, 500], lead * 1000); }
    else { tone(2200, 0.25, lead, 0.06, 0.07); buzz(200, lead * 1000); }
  }

  // Single-channel pump: three short 1 kHz beeps, then a long 1 kHz tone
  // that steps up to 3 kHz and back (measured from a recording), repeating
  // about every 4 s. Low priority: one short beep every 5 s. Reminder while a
  // program is set up but not started: one short beep every 1.5 s.
  function sqAlarmAudio(S) {
    const a = S.channels.A.alarm;
    const now = Date.now();
    if (!a) {
      if (Spectrum.pending() && now - lastRemind >= 1500) { lastRemind = now; tone(1000, 0.2, 0, 0.05, 0.08); }
      return;
    }
    const gap = a.level === "high" ? 4000 : 5000;
    const next = lastBeep + gap;
    if (now < next - 260) return;
    const lead = now < next ? (next - now) / 1000 : 0;
    lastBeep = now < next + 260 ? next : now;
    if (a.level === "high") {
      [0, 0.18, 0.36].forEach((t) => tone(1000, 0.1, lead + t, 0.08, 0.08));
      tone(1000, 0.65, lead + 0.62, 0.08, 0.08); tone(3000, 0.2, lead + 1.27, 0.06); tone(1000, 0.15, lead + 1.47, 0.08, 0.08);
      buzz([100, 80, 100, 80, 100, 180, 900], lead * 1000);
    } else { tone(1000, 0.2, lead, 0.06, 0.08); buzz(200, lead * 1000); }
  }

  // Cassette pump: alarm = three of its 2.88 kHz beeps every 3 s (the alarm
  // itself was not in the recording); one short beep every 1.5 s while a line
  // is programmed but not started.
  function plumAlarmAudio(S) {
    const a = ["A", "B"].map((id) => S.channels[id].alarm).find(Boolean);
    const now = Date.now();
    if (!a) {
      if (Plum.pending() && now - lastRemind >= 1500) { lastRemind = now; tone(2877, 0.1, 0, 0.04); }
      return;
    }
    const next = lastBeep + 3000;
    if (now < next - 260) return;
    const lead = now < next ? (next - now) / 1000 : 0;
    lastBeep = now < next + 260 ? next : now;
    [0, 0.3, 0.6].forEach((t) => tone(2877, 0.21, lead + t, 0.07));
    buzz([150, 100, 150, 100, 150], lead * 1000);
  }

  // Compact pump operating alarm (measured from an upstream-occlusion alarm):
  // three notes, about 984 -> 555 -> 655 Hz, repeating every 7.5 s.
  // Programming not started: one short beep every 1.5 s.
  function spaceAlarmAudio(S) {
    const a = S.channels.A.alarm;
    const now = Date.now();
    if (!a) {
      if (Space.pending() && now - lastRemind >= 1500) { lastRemind = now; tone(3915, 0.1, 0, 0.035); }
      return;
    }
    const gap = 7500;
    const next = lastBeep + gap;
    if (now < next - 260) return;
    const lead = now < next ? (next - now) / 1000 : 0;
    lastBeep = now < next + 260 ? next : now;
    tone(984, 0.09, lead, 0.08, 0.08); tone(555, 0.13, lead + 0.08, 0.09, 0.08); tone(655, 0.11, lead + 0.19, 0.08, 0.08);
    buzz([100, 30, 130, 30, 110], lead * 1000);
  }

  // Syringe pump alarms (measured from a recording; occlusion, near empty and
  // infusion complete all use it): a 962 Hz tone for about 1 s, then a louder
  // 719 Hz tone for about 0.9 s, repeating every 5.2 s.
  // Programming not started: one short beep every 1.5 s.
  function syrAlarmAudio(S) {
    const a = S.channels.A.alarm, now = Date.now();
    if (!a) {
      if (Syringe.pending() && now - lastRemind >= 1500) { lastRemind = now; tone(719, 0.12, 0, 0.05, 0.1); }
      return;
    }
    const next = lastBeep + 5200;
    if (now < next - 260) return;
    const lead = now < next ? (next - now) / 1000 : 0;
    lastBeep = now < next + 260 ? next : now;
    tone(962, 1.04, lead, 0.05, 0.3); tone(719, 0.93, lead + 1.05, 0.09, 0.15);
    buzz([1000, 50, 900], lead * 1000);
  }

  // ------------------------------------------------------------ render syringe pump
  function renderSyr(S) {
    const scr = $("#syScreen");
    const spec = Syringe.render();
    const c = S.channels.A, p = c.primary;
    const running = S.on && c.state === "running";
    $("#syPower").classList.toggle("pulse", !S.on);
    $("#syLedG").className = "led" + (running && !c.alarm ? " on" : "");
    $("#syLedR").className = "led" + (S.on && c.alarm ? " alarm" : "");
    $$("#syOcc i").forEach((i, n) => i.classList.toggle("on", running && n === 0));
    const dev = $("#syr");
    // The syringe at the bedside: size and brand printed on the barrel; bigger syringes draw bigger.
    const sy = S.syringe;
    const cap = p && p.syrSize ? p.syrSize : sy ? sy.size : 60;
    const fill = p ? Math.max(4, Math.min(100, (p.remaining / Math.max(cap, 0.1)) * 90)) : 90;
    dev.style.setProperty("--fill", fill.toFixed(1));
    const scale = { 1: 0.45, 3: 0.55, 5: 0.65, 10: 0.75, 20: 0.85, 30: 0.92, 60: 1 }[sy ? sy.size : 60] || 1;
    dev.style.setProperty("--syr", scale);
    $(".sy-syringe").classList.toggle("none", !sy);
    $(".sy-syringe").classList.toggle("out", !!sy && !S.loaded);
    setHTML($(".sy-label"), sy ? `${sy.brand} ${sy.size} mL` : "");
    setHTML($(".sy-load"), !sy ? "NO SYRINGE" : S.loaded ? "SYRINGE LOADED" : "SYRINGE READY TO LOAD");
    scr.className = "sy-screen" + (!S.on || spec.off ? " off" : "");
    if (!S.on || spec.off) { setHTML(scr, ""); return; }
    if (spec.boot) { setHTML(scr, `<div class="sys-boot"><b>SYRINGE PUMP</b><span>SELF TEST IN PROGRESS</span><span style="font-size:11px">DO NOT MOVE THE PLUNGER DRIVER</span></div>`); return; }
    // Menus and number entry: the prompt in an inverse bar, the profile boxed at the right.
    const top = spec.head
      ? `<div class="sys-head"><span>${spec.head.bar}</span>${spec.head.box ? `<i>${spec.head.box}</i>` : ""}</div>`
      : `<div class="sys-top"><span class="t">${spec.title}</span><span class="u">${spec.unit ? `<i class="pbox">${spec.unit}</i>` : ""}${spec.running ? `<span class="run go"> ◀◀</span>` : ""}</span></div>`;
    let body = "";
    if (spec.alarm) body += `<div class="sys-alarm">${spec.alarm.msg}</div>`;
    // Numbers run top to bottom, left column first.
    if (spec.menu) body += `<div class="sys-menu${spec.oneCol ? " one" : ""}" style="grid-template-rows:repeat(${spec.oneCol ? spec.menu.length : Math.max(1, Math.ceil(spec.menu.length / 2))},auto)">${spec.menu.map((m) => `<span><b>${m.n}</b>${m.label}</span>`).join("")}</div>${spec.page ? `<div style="text-align:right;font-size:10px">${spec.page}</div>` : ""}`;
    if (spec.entry) {
      const e = spec.entry;
      body += `<div class="sys-entry"><div class="et">${e.title}</div>
        <div class="lim">${e.hi != null ? `<span>HIGH</span><b>${e.hi} ${e.unit}</b>` : ""}${e.lo != null ? `<span>LOW</span><b>${e.lo} ${e.unit}</b>` : ""}</div>
        <div class="in"><b>${e.value || "&nbsp;"}</b><span>${e.unit}</span></div>
        ${e.current != null ? `<div class="cur">CURRENT SETTING ${e.current} ${e.unit}</div>` : ""}${e.hint ? `<div class="cur">${e.hint}</div>` : ""}</div>`;
    }
    if (spec.rows) body += `<div class="sys-rows">${spec.rows.map((r) => `<div class="${r.big ? "big" : ""}${r.on ? " on" : ""}${r.rev ? " rev" : ""}"><span>${r.k}</span><b>${r.v}</b></div>`).join("")}</div>`;
    if (spec.msg) body += `<div class="sys-msg">${spec.msg}</div>`;
    if (S.flash) body += `<div class="sys-flash">${S.flash.text}</div>`;
    const prompt = `<div class="sys-prompt${spec.alert ? " warn" : ""}">${spec.prompt || ""}</div>`;
    const soft = `<div class="sys-soft">${spec.soft.map((k, i) => k ? `<div data-i="${i}">${k.label}</div>` : `<div class="empty"></div>`).join("")}</div>`;
    setHTML(scr, top + `<div class="sys-body">${body}</div>` + prompt + soft);
  }

  // ------------------------------------------------------------ render compact pump
  function renderSpace(S) {
    const scr = $("#bbScreen");
    const spec = Space.render();
    const c = S.channels.A;
    const running = S.on && (c.state === "running" || c.state === "kvo");
    $("#bbPower").classList.toggle("pulse", !S.on);
    $("#bbLedY").classList.toggle("on", S.on && (Space.pending() || (c.alarm && c.alarm.level !== "high")));
    const g = $("#bbLedG");
    g.classList.toggle("on", running && !(c.alarm && c.alarm.level === "high"));
    g.classList.toggle("red", S.on && !!c.alarm && c.alarm.level === "high");
    $("#bbLedB").classList.toggle("on", S.on && S.screen.id === "boot");
    const dev = $("#space");
    dev.classList.toggle("dripping", running);
    dev.style.setProperty("--drip", `${Math.max(0.25, Math.min(3, 60 / Math.max(1, Space.currentRate(c))))}s`);
    scr.className = "bb-screen" + (!S.on || spec.off ? " off" : "");
    if (!S.on || spec.off) { setHTML(scr, ""); return; }
    if (spec.boot) { setHTML(scr, `<div class="bbs-landing"><span>Self-test active</span><span style="font-size:11px">Version 1.0 · practice</span></div>`); return; }
    const tags = (spec.tags || []).map((t) => `<span class="bbs-tag">${t}</span>`).join("");
    let html = "";
    const alarmLine = spec.alarm ? `<div class="bbs-alarm">Alarm: ${spec.alarm.msg}${Date.now() < S.silencedUntil ? "" : " · OK"}</div>` : "";
    if (spec.landing) html = `<div class="bbs-landing"><b>LVP</b><span>Press <span class="bbs-tag">OK</span> to program an infusion</span></div>`;
    else if (spec.box) html = `<div class="bbs-box">${spec.box}<br><span class="bbs-tag">${spec.boxTag}</span></div>`;
    else if (spec.editor) {
      html = `<div class="bbs-top">${tags}</div><div class="bbs-mid"><span class="bbs-big">${spec.label}</span><span class="bbs-digits">${spec.cells.map((x) => `<i class="${x.on ? "on" : ""}">${x.ch}</i>`).join("")}</span></div><div class="bbs-foot"><span>${spec.foot}</span><span>${spec.unit}</span></div>`;
    } else if (spec.run) {
      html = `${alarmLine || `<div class="bbs-top">${tags}<span class="bbs-run${spec.running ? " go" : ""}">${spec.running ? (spec.kvo ? "KVO" : "◀◀◀") : "STOP"}</span></div>`}<div class="bbs-mid"><span class="bbs-big name">${spec.limit ? `<small style="font-size:14px">${spec.limit}</small>` : ""}${spec.drug}</span><span class="bbs-big val">${spec.big} ◀</span></div><div class="bbs-foot"><span>${spec.info}</span><span>${spec.unit}</span></div>`;
    } else {
      const head = spec.home ? `<div class="bbs-top">${spec.home ? "⌂ " : ""}${tags}<span class="drug">${spec.drug || ""}</span>${spec.start ? `<span class="bbs-tag start">START</span>` : ""}</div>`
        : spec.head ? `<div class="bbs-top"><span class="drug">${spec.head}</span>${tags}</div>` : "";
      const lines = (spec.lines || []).map((l) => `<div class="bbs-line${l.sel ? " sel" : ""}${l.header ? " hdr" : ""}"><span class="txt">${l.header ? "" : ""}${l.text}</span>${l.right ? `<span class="rt">${l.right}</span>` : ""}${l.arrow ? `<span class="arr">◀</span>` : ""}</div>`).join("");
      html = (spec.alarm && spec.home ? alarmLine : head) + lines;
    }
    if (S.flash) html += `<div class="bbs-flash">${S.flash.text}</div>`;
    setHTML(scr, html);
  }

  // ------------------------------------------------------------ render cassette pump
  function renderPlum(S) {
    const scr = $("#plScreen");
    const spec = Plum.render();
    $("#plPower").classList.toggle("pulse", !S.on);
    const A = S.channels.A, B = S.channels.B;
    const anyAlarm = A.alarm || B.alarm;
    $("#plLed").className = "led" + (S.on ? (anyAlarm ? " alarm" : " on") : "");
    const run = (L) => S.on && (L.state === "running" || L.state === "kvo");
    $("#plDropA").classList.toggle("on", run(A));
    $("#plDropB").classList.toggle("on", run(B));
    const left = $(".pl-left");
    const rate = Plum.currentRate(A) + Plum.currentRate(B);
    left.classList.toggle("pl-dripping", run(A) || run(B));
    left.style.setProperty("--drip", `${Math.max(0.25, Math.min(3, 60 / Math.max(1, rate)))}s`);
    scr.className = "pl-screen" + (!S.on || spec.off ? " off" : "");
    if (!S.on || spec.off) { setHTML(scr, ""); return; }
    if (spec.boot) { setHTML(scr, `<div class="pls-boot"><b>Cassette Pump</b><span>Practice · Release 1.0</span><span>System Self Test In Progress</span></div>`); return; }
    let top, body = "";
    if (spec.main) {
      const a = spec.main.A, b = spec.main.B;
      top = `<div class="pls-hdr"><span class="ab">A</span><span class="st${a.alarm ? " alarm" : ""}">${a.status}</span><span class="st${b.alarm ? " alarm" : ""}">${b.status}</span><span class="ab">B</span></div>`;
      const cell = (c) => `${c.name ? `<div class="nm">${c.name}</div>` : ""}${c.therapy ? `<div class="lbl">${c.therapy}</div><div class="dose">${c.dose} <small>${c.doseUnit}</small></div>` : ""}`;
      body = `<div class="pls-main"><div>${cell(a)}<div class="big">${a.rate}</div><div class="lbl" style="margin-top:6px">${a.vi}</div></div>
        <div><div class="lbl">&nbsp;</div><div class="lbl">Rate<br>mL/hr</div><div class="lbl" style="margin-top:8px">Vol Inf<br>mL</div></div>
        <div>${cell(b)}<div class="big">${b.rate}</div><div class="lbl" style="margin-top:6px">${b.vi}</div></div></div>`;
    } else {
      top = `<div class="pls-title">${spec.line ? `<span class="ab">${spec.line}</span>` : ""}<span>${spec.title}</span></div>${spec.drug ? `<div class="pls-drug">${spec.drug}</div>` : ""}`;
      const rows = spec.rows ? `<div class="pls-rows">${spec.rows.map((r) => `<div class="${r.on ? "on" : ""}${r.lock ? " lock" : ""}"><span>${r.label}</span><b>${r.value}${r.on && S.buffer === "" && r.label !== "Mode" ? "" : ""}</b><small>${r.unit}</small></div>`).join("")}</div>` : "";
      body = (spec.body || "") + rows;
    }
    const msgText = S.flash ? S.flash.text : spec.msg || "";
    const msg = `<div class="pls-msg${(S.flash && S.flash.kind === "warn") || spec.alert ? " warn" : ""}"><span>${msgText}${anyAlarm && Date.now() < S.silencedUntil ? " (silenced)" : ""}</span><span class="bat"></span></div>`;
    const soft = `<div class="pls-soft">${spec.soft.map((k, i) => k ? `<div data-i="${i}">${k.label}</div>` : `<div class="empty"></div>`).join("")}</div>`;
    setHTML(scr, top + `<div class="pls-body">${body}</div>` + msg + soft);
  }

  // ------------------------------------------------------------ render single-channel pump
  function renderSq(S) {
    const scr = $("#sqScreen");
    const spec = Spectrum.render();
    $("#sqPower").classList.toggle("pulse", !S.on);
    const c = S.channels.A;
    const running = S.on && (c.state === "running" || c.state === "kvo");
    $("#sqLed").className = "led" + (S.on ? (c.alarm && c.alarm.level === "high" ? " alarm" : " on") : "");
    const door = $(".sq-door"), b = c.bedside;
    door.classList.toggle("sq-dripping", running && b.loaded);
    door.style.setProperty("--drip", `${Math.max(0.25, Math.min(3, 60 / Math.max(1, Spectrum.currentRate(c))))}s`);
    $(".tube", door).setAttribute("fill", b.loaded ? (b.primed ? "#e3f1f7" : "#fbe3df") : "none");
    const ds = $(".door-state", door);
    ds.textContent = b.loaded ? "SET LOADED" : "DOOR OPEN";
    ds.className = "door-state" + (b.loaded ? "" : " open");
    scr.className = "sq-screen" + (!S.on || spec.off ? " off" : "");
    if (!S.on || spec.off) { setHTML(scr, ""); return; }
    if (spec.boot) { setHTML(scr, `<div class="sqs-boot"><div class="logo">LVP<small>Single-channel · Practice</small></div><div class="bar"><i></i></div><div style="font-size:12px;color:#56656f">Self test…</div></div>`); return; }
    const al = spec.alarm;
    const title = al
      ? `<div class="sqs-title ${al.level === "high" ? "alarm" : "soft"}"><span>${al.msg}</span><span class="bat"></span></div>`
      : `<div class="sqs-title"><span>${spec.title || "&nbsp;"}</span><span class="bat"></span></div>`;
    const drug = spec.drug ? `<div class="sqs-drug"><b>${spec.drug}</b>${spec.sub ? `<span>${spec.sub}</span>` : ""}</div>` : "";
    const alarmBox = al ? `<div class="sq-alarmbox">${al.msg}<br><small>${Date.now() < S.silencedUntil ? "Silenced" : "Press silence"}${al.level === "high" && al.type !== "complete" ? " · fix the cause, then RUN/STOP" : ""}</small></div>` : "";
    const prompt = S.flash
      ? `<div class="sqs-prompt${S.flash.kind === "warn" ? " warn" : ""}">${S.flash.text}</div>`
      : `<div class="sqs-prompt">${spec.prompt || ""}</div>`;
    const labels = `<div class="sqs-labels">${spec.soft.map((k, i) => k ? `<div data-i="${i}">${k.label}</div>` : `<div class="empty"></div>`).join("")}</div>`;
    setHTML(scr, title + drug + `<div class="sqs-body">${alarmBox}${spec.body || ""}</div>` + prompt + labels);
  }

  // ------------------------------------------------------------ render pump
  const BOOT_HTML = `<div class="boot">
    <div class="logo"><div class="drop"></div><div class="name">PC UNIT<small>Point-of-Care Unit · Practice</small></div></div>
    <div class="bar"><i></i></div>
    <ul>
      <li style="animation-delay:1.2s">Self test in progress<b>…</b></li>
      <li style="animation-delay:1.8s">Keypad and display<b>OK</b></li>
      <li style="animation-delay:2.4s">Audio<b>OK</b></li>
      <li style="animation-delay:3.0s">Pump module A (left)<b>OK</b></li>
      <li style="animation-delay:3.5s">Pump module B (right)<b>OK</b></li>
      <li style="animation-delay:4.2s">Data set: ${HOSPITAL}<b>v1.0</b></li>
    </ul></div>`;

  function renderLCD(S) {
    const spec = P.render();
    const lcd = $("#lcd");
    $("#powerKey").classList.toggle("pulse", !S.on);
    lcd.className = "lcd" + (!S.on || spec.off ? " off" : "") + (spec.alert ? " alert-" + spec.alert : "");
    if (!S.on || spec.off) { setHTML(lcd, ""); return; }
    if (spec.boot) { setHTML(lcd, BOOT_HTML); return; }

    const alarmCh = CHANNEL_IDS.map((id) => S.channels[id]).find((c) => c.alarm);
    const hdr = alarmCh
      ? `<div class="lcd-hdr alarm"><span class="badge">${alarmCh.id}</span><span class="t"><span class="t1">${alarmCh.alarm.msg}</span><span class="t2">${Date.now() < S.silencedUntil ? "Silenced" : "Press SILENCE"} · ${spec.title}</span></span></div>`
      : `<div class="lcd-hdr">${spec.badge ? `<span class="badge">${spec.badge}</span>` : ""}<span class="t"><span class="t1">${spec.title || ""}</span><span class="t2">${spec.sub || ""}</span></span>${S.patientId && !spec.badge ? `<span class="wt">ID ${S.patientId}</span>` : ""}</div>`;

    const lbl = (side, arr) => arr.map((k, i) => {
      if (!k) return "";
      const row = i + 2;
      const cls = `lcd-lbl ${side}${k.active ? " active" : ""}${k.inert ? " inert" : ""}${k.small ? " small" : ""}`;
      const inner = k.box || k.small ? `<span class="box">${k.label}</span>` : k.label;
      return `<div class="${cls}" ${k.inert ? "" : `data-side="${side}" data-i="${i}"`} style="grid-row:${row}">${inner}</div>`;
    }).join("");
    const hasL = spec.left.some(Boolean), hasR = spec.right.some(Boolean);

    let middle = "";
    if (spec.rows) {
      middle = spec.rows.map((html, i) => html ? `<div class="lcd-row" style="grid-row:${i + 2}">${html}</div>` : "").join("");
    } else if (spec.text) {
      middle = `<div class="lcd-text" style="grid-row:2 / 7;grid-column:${hasL ? 2 : 1} / ${hasR ? 3 : 4}">${spec.text}</div>`;
    }
    const prompt = S.flash
      ? `<div class="lcd-prompt${S.flash.kind === "warn" ? " warn" : ""}">${S.flash.text}</div>`
      : `<div class="lcd-prompt">${spec.prompt || ""}</div>`;
    const bar = `<div class="lcd-bar">${spec.bottom.map((k, i) => k
      ? `<div class="${k.disabled ? "disabled" : ""}" data-side="B" data-i="${i}"><span>${k.label}</span></div>`
      : `<div class="empty"></div>`).join("")}</div>`;
    setHTML(lcd, hdr + lbl("L", spec.left) + middle + lbl("R", spec.right) + prompt + bar);
  }

  function renderModules(S) {
    CHANNEL_IDS.forEach((id) => {
      const ch = S.channels[id], m = $("#mod" + id), disp = $(".mod-disp", m);
      const [r, g] = $$(".led", m);
      const running = S.on && (ch.state === "running" || ch.state === "kvo");
      g.classList.toggle("on", running && !(ch.alarm && ch.alarm.level === "high"));
      r.classList.toggle("on", S.on && !!ch.alarm && ch.alarm.level === "high");
      $(".mod-letter", m).classList.toggle("sel", !!(S.screen && ((S.screen.ch === id) || (S.screen.draft && S.screen.draft.ch === id))));
      let cls = "mod-disp", html = "";
      if (!S.on) { cls += " dim"; html = ""; }
      else if (S.screen.id === "boot") { html = "SELF TEST"; }
      else if (!ch.primary) { cls += " dim"; html = "CHANNEL<br>AVAILABLE"; }
      else {
        const p = ch.onSecondary && ch.secondary ? ch.secondary : ch.primary;
        const rate = P.currentRate(ch);
        const name = p.mode === "basic" ? "BASIC INFUSION" : p.drug.name.toUpperCase();
        const flag = p.overrides && p.overrides.length ? (p.overrides.some((o) => o.dir === "max") ? " ↑↑↑" : " LLL") : "";
        const dose = P.hasDose(p) ? ` ${fmtNum(p.dose, 2)} ${P.doseUnit(p)}` : "";
        const scroll = `<span class="scroll">${ch.onSecondary ? "SECONDARY " : ""}${name}${dose}${flag}</span>`;
        if (ch.alarm && ch.alarm.level === "high") { cls += " red"; html = ch.alarm.msg; }
        else if (ch.state === "paused") { cls += " amber"; html = `${scroll}<br><span class="big">PAUSED</span>`; }
        else if (ch.state === "kvo") { cls += " amber"; html = `${scroll}<br><span class="big">KVO ${fmtNum(rate, 1)}</span>`; }
        else {
          if (ch.alarm) cls += " amber";
          html = `${scroll}<br><span class="big">${fmtNum(rate, 1)} mL/h</span>`;
        }
      }
      disp.className = cls;
      setHTML(disp, html);
      const door = $(".mod-door", m), ds = $(".door-state", m);
      const b = ch.bedside;
      door.classList.toggle("dripping", running && b.loaded);
      door.style.setProperty("--drip", `${Math.max(0.25, Math.min(3, 60 / Math.max(1, P.currentRate(ch))))}s`);
      $(".tube", m).setAttribute("fill", b.loaded ? (b.primed ? "#e3f1f7" : "#fbe3df") : "none");
      ds.textContent = b.loaded ? "SET LOADED" : "DOOR OPEN";
      ds.className = "door-state" + (b.loaded ? "" : " open");
    });
    const led = $("#pcuLed");
    led.className = "led" + (S.on ? (CHANNEL_IDS.some((id) => S.channels[id].alarm && S.channels[id].alarm.level === "high") ? " alarm" : " on") : "");
  }

  // ------------------------------------------------------------ bedside
  const FREE_BAGS = SCENARIOS.find((s) => s.id === "free").bags;
  function bagsFor(secondary) {
    const list = scn && scn.bags && scn.bags.length ? scn.bags : FREE_BAGS;
    return list.map((b, i) => ({ b, i })).filter(({ b }) => !!b.secondary === secondary);
  }

  function renderBedside(S) {
    const html = CHANNEL_IDS.map((id) => {
      const ch = S.channels[id], b = ch.bedside;
      const pct = (v, cap) => Math.max(0, Math.min(100, (v / cap) * 100));
      const pCap = Math.max(b.primaryBag, bagCap(b.primaryBagName, 1000));
      const isBlood = /PRBC|blood/i.test(b.primaryBagName);
      const prim = b.primed || b.primaryBag
        ? `<div class="bag${isBlood ? " blood" : ""}"><div class="shape"><div class="fill" style="height:${pct(b.primaryBag, pCap)}%"></div></div>${fmtNum(b.primaryBag, 0)} mL</div>`
        : `<div class="bag"><div class="shape"></div>no bag</div>`;
      const sec = b.secondaryHung
        ? `<div class="bag sec"><div class="shape"><div class="fill" style="height:${pct(b.secondaryBag, bagCap(b.secondaryBagName, 100))}%"></div></div>${fmtNum(b.secondaryBag, 0)} mL</div>` : "";
      const chip = (on, okTxt, noTxt, bad) => `<span class="chip ${on ? "ok" : bad ? "bad" : ""}">${on ? okTxt : noTxt}</span>`;
      const problems = [];
      if (b.occluded) problems.push(`<span class="chip bad">Line kinked / arm bent</span>`);
      if (b.air) problems.push(`<span class="chip bad">Air in tubing</span>`);
      const primOpts = bagsFor(false).map(({ b: bg, i }) => `<option value="${i}">${bg.name}</option>`).join("");
      const secOpts = bagsFor(true).map(({ b: bg, i }) => `<option value="${i}">${bg.name}</option>`).join("");
      return `<div class="bs-ch">
        <h4>Channel ${id}</h4>
        <div class="bags">${sec}${prim}<div class="bag-meta">${b.primaryBagName ? `<b>${b.primaryBagName}</b>` : "No primary bag hung"}${b.secondaryHung ? `<br>Secondary: <b>${b.secondaryBagName}</b>` : ""}</div></div>
        <div class="chips">
          ${chip(b.primed, "Primed", "Not primed")}${chip(b.loaded, "Set loaded", "Door open")}
          ${chip(b.clampOpen, "Roller clamp open", "Roller clamp closed")}${chip(b.traced, "Line traced", "Not traced")}
          ${b.secondaryHung ? chip(b.secondaryClampOpen, "Sec clamp open", "Sec clamp closed", true) : ""}
          ${problems.join("")}
        </div>
        <div class="bag-pick">${primOpts ? `<select id="bagSel${id}" aria-label="Primary bag for channel ${id}">${primOpts}</select><button class="act" data-bs="prime" data-ch="${id}">Spike &amp; prime</button>` : ""}</div>
        <div class="acts">
          <button class="act" data-bs="${b.loaded ? "unload" : "load"}" data-ch="${id}">${b.loaded ? "Open door" : "Load set / close door"}</button>
          <button class="act" data-bs="clamp" data-ch="${id}">${b.clampOpen ? "Close" : "Open"} roller clamp</button>
          <button class="act" data-bs="trace" data-ch="${id}">Trace line</button>
          <button class="act${b.occluded ? " prob" : ""}" data-bs="fixOcclusion" data-ch="${id}">Check site / straighten line</button>
          <button class="act${b.air ? " prob" : ""}" data-bs="clearAir" data-ch="${id}">Clear air from line</button>
        </div>
        ${secOpts ? `<div class="bag-pick" style="margin-top:8px"><select id="secSel${id}" aria-label="Secondary bag for channel ${id}">${secOpts}</select><button class="act" data-bs="hangSecondary" data-ch="${id}">Hang secondary above primary</button></div>
        ${b.secondaryHung ? `<div class="acts"><button class="act" data-bs="secClamp" data-ch="${id}">${b.secondaryClampOpen ? "Close" : "Open"} secondary clamp</button></div>` : ""}` : ""}
      </div>`;
    }).join("");
    const box = $("#bedside");
    const keep = CHANNEL_IDS.map((id) => [$("#bagSel" + id, box), $("#secSel" + id, box)].map((s) => (s ? s.value : null)));
    setHTML(box, html);
    CHANNEL_IDS.forEach((id, i) => {
      const [p, s] = keep[i];
      if (p != null && $("#bagSel" + id)) $("#bagSel" + id).value = p;
      if (s != null && $("#secSel" + id)) $("#secSel" + id).value = s;
    });
  }

  function bagCap(name, dflt) {
    const all = (scn && scn.bags) || [];
    const m = all.find((b) => b.name === name);
    return m ? m.vol : dflt;
  }

  $("#bedside").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-bs]");
    if (!btn) return;
    const id = btn.dataset.ch, act = btn.dataset.bs;
    const list = scn && scn.bags && scn.bags.length ? scn.bags : FREE_BAGS;
    let arg;
    if (act === "prime") { const sel = $("#bagSel" + id); arg = list[+sel.value]; arg = { name: arg.name, vol: arg.vol }; }
    if (act === "hangSecondary") { const sel = $("#secSel" + id); arg = list[+sel.value]; arg = { name: arg.name, vol: arg.vol }; }
    P.bedside(id, act, arg);
  });

  // ------------------------------------------------------------ scenarios
  const sel = $("#scenarioSelect");
  const MODES = SCENARIOS.filter((s) => !(s.lmsOnly || s.pageOnly) || CFG.mode === s.id);
  const levels = [...new Set(MODES.map((s) => s.level))];
  sel.innerHTML = levels.map((lv) => `<optgroup label="${lv}">${MODES.filter((s) => s.level === lv).map((s) => `<option value="${s.id}">${s.title}</option>`).join("")}</optgroup>`).join("");
  sel.addEventListener("change", () => loadScenario(sel.value));
  $("#restartBtn").addEventListener("click", () => loadScenario(sel.value));

  function loadScenario(id) {
    scn = MODES.find((s) => s.id === id) || MODES[0];
    sel.value = scn.id;
    X = { phase: 0, decisions: {}, met: {}, miss: {}, metAt: {}, startedAt: new Date(), showDebrief: false };
    hintsShown = 0;
    document.body.classList.toggle("practice-mode", !!(scn.practice || scn.noBedside));
    document.body.classList.toggle("orient-mode", !!scn.sequential);
    if (scn.quiz) startQuiz();
    if (scn.practice) newPracticeOrder(); else scn.setup(P);
    store.set("ivp-scn", scn.id);
    $("#scenarioSummary").textContent = scn.summary || "";
    $("#decisions")._h = null;
    renderCoach(P.state);
  }

  // ------------------------------------------------------------ practice mode
  // Check-off: one order from each specialty (plus one extra), no drug repeated.
  function startQuiz() {
    const count = scn.count || 5;
    const specs = shuffle(["medsurg", "icu", "ld", "peds"]);
    while (specs.length < count) specs.push(shuffle(["medsurg", "icu", "ld", "peds"])[0]);
    quiz = { count, specs: shuffle(specs), used: new Set(), results: [], done: false };
    // Bank check-offs (Level 1): a random set from a fixed bank, half primary fluids and
    // half secondaries, never the same fluid or IVPB drug twice in one attempt.
    if (scn.bank === "level1") quiz.bank = level1Set(count);
  }

  function level1Set(count) {
    const pickUnique = (type, n) => {
      const used = new Set(), out = [];
      shuffle(LEVEL1_BANK.map((b, i) => i).filter((i) => LEVEL1_BANK[i].t === type)).forEach((i) => {
        const key = LEVEL1_BANK[i].f || LEVEL1_BANK[i].d;
        if (out.length < n && !used.has(key)) { used.add(key); out.push(i); }
      });
      return out;
    };
    const nSec = Math.floor(count / 2);
    return shuffle(pickUnique("p", count - nSec).concat(pickUnique("s", nSec)));
  }

  function quizOrder() {
    if (quiz.bank) return PRACTICE.bankOrder(LEVEL1_BANK[quiz.bank[quiz.results.length]]);
    const spec = quiz.specs[quiz.results.length];
    let o = null;
    for (let i = 0; i < 30; i++) { o = DEV === "syr" ? PRACTICE.syringeOrder() : PRACTICE.newOrder(spec, { noHold: DEV === "plum" }); if (o && !quiz.used.has(o.drugId)) break; }
    quiz.used.add(o.drugId);
    return o;
  }

  function newPracticeOrder(same) {
    if (scn.quiz && quiz.results.length >= quiz.count) {
      quiz.done = true;
      X = { phase: 0, decisions: {}, met: {}, miss: {}, order: null, result: null };
      ["#patientBand", "#orders", "#goals"].forEach((s) => ($(s)._h = null));
      return;
    }
    const order = scn.quiz ? quizOrder() : same && X.order ? X.order : DEV === "syr" ? PRACTICE.syringeOrder() : PRACTICE.newOrder(practiceFilter, { noHold: DEV === "plum" });
    X = { phase: 0, decisions: {}, met: {}, miss: {}, order, result: null, held: false, showAnswer: false };
    PRACTICE.setup(P, order);
    X.logStart = P.state.log.length;
    ["#patientBand", "#orders", "#goals", "#decisions", "#debrief"].forEach((s) => ($(s)._h = null));
  }

  function checkPractice(S) {
    if (!scn || !scn.practice || !X.order || X.result) return;
    const r = PRACTICE.evaluate(S, X.order, X);
    if (!r) return;
    X.result = r;
    if (scn.quiz) {
      quiz.results.push({ order: X.order, result: r });
      if (quiz.results.length === quiz.count) {
        const correct = quiz.results.filter((q) => q.result.ok).length;
        window.dispatchEvent(new CustomEvent("ivp-quiz-done", { detail: { correct, total: quiz.count, pct: Math.round((correct / quiz.count) * 100) } }));
      }
      return;
    }
    practiceScore.total++;
    if (r.ok) {
      practiceScore.correct++;
      practiceScore.streak++;
      if (practiceScore.streak > practiceScore.best) { practiceScore.best = practiceScore.streak; store.set("ivp-best", String(practiceScore.best)); }
    } else practiceScore.streak = 0;
    window.dispatchEvent(new CustomEvent("ivp-result", { detail: { correct: practiceScore.correct, total: practiceScore.total, ok: r.ok } }));
  }

  function renderQuizSummary() {
    const correct = quiz.results.filter((q) => q.result.ok).length;
    const pct = Math.round((correct / quiz.count) * 100);
    ["#patientBand", "#orders", "#vitals", "#decisions", "#debrief"].forEach((s) => setHTML($(s), ""));
    setHTML($("#goals"), `<div class="pr-head"><h3>Check-off results</h3></div>
      <div class="pr-result"><strong>Score: ${pct}% (${correct} of ${quiz.count} correct)</strong>
      ${CFG.lms ? `<p class="pr-math">Your score has been sent to your course. You can close this window.</p>` : ""}
      <table class="pr-table"><thead><tr><th>Order</th><th>Result</th></tr></thead><tbody>
      ${quiz.results.map((q, i) => `<tr class="${q.result.ok ? "ok" : "no"}"><td>${i + 1}. ${q.order.patient.unit}: ${q.order.text.split("<br>")[0]}${q.result.ok ? "" : `<div class="pr-math">${q.order.math}</div>`}</td><td>${q.result.ok ? "✓ Correct" : "✕ " + q.result.items.filter((x) => !x.ok).map((x) => x.label).join(", ")}</td></tr>`).join("")}
      </tbody></table></div>
      ${CFG.lms ? "" : `<div class="pr-actions"><button class="btn-main" data-pr="newquiz">Start a new check-off</button></div>`}`);
    setHTML($("#historyList"), "<li>Check-off complete.</li>");
  }

  function renderPractice(S) {
    if (scn.quiz && quiz.done) return renderQuizSummary();
    const o = X.order, p = o.patient;
    setHTML($("#patientBand"), `<dl class="band">
        <div class="name">${p.name}</div>
        <dt>Patient ID</dt><dd class="mrn">${p.mrn}</dd>
        <dt>Age</dt><dd>${p.age}</dd><dt>Weight</dt><dd>${p.weight} kg</dd>
        <dt>Unit</dt><dd>${p.unit} <span class="src">${DEV === "syr" ? (["primary", "hold"].includes(o.kind) ? "(pick the matching profile on the pump)" : "") : ["primary", "hold"].includes(o.kind) ? "(select this unit on the pump)" : "(unit already selected)"}</span></dd></dl>`);
    setHTML($("#orders"), `<h3>Provider order</h3><p>${DEV === "sq" || DEV === "space" ? o.text.replace(/ on Channel A/g, " on the pump") : DEV === "plum" ? o.text.replace(/ on Channel A/g, " on Line A").replace(/The secondary bag is hung above the primary with its clamp open\./, "The secondary container is attached to the Line B inlet.") : o.text}</p>`);
    setHTML($("#vitals"), "");
    setHTML($("#decisions"), "");
    setHTML($("#debrief"), "");
    const sc = practiceScore;
    const specOpts = Object.entries(PRACTICE.SPECIALTIES).map(([k, v]) => `<option value="${k}"${k === practiceFilter ? " selected" : ""}>${v}</option>`).join("");
    let body;
    if (X.result) {
      const r = X.result;
      body = `<div class="pr-result ${r.ok ? "good" : "bad"}"><strong>${r.ok ? "Correct" : "Not quite"}</strong>
        <table class="pr-table"><thead><tr><th></th><th>Order needs</th><th>You programmed</th></tr></thead><tbody>
        ${r.items.map((i) => `<tr class="${i.ok ? "ok" : "no"}"><td>${i.ok ? "✓" : "✕"} ${i.label}</td><td>${i.want}</td><td>${i.got}</td></tr>`).join("")}
        </tbody></table>
        <p class="pr-math">${o.math}</p></div>
        <div class="pr-actions">${scn.quiz
          ? `<button class="btn-main" data-pr="next">${quiz.results.length < quiz.count ? `Next order (${quiz.results.length + 1} of ${quiz.count})` : "See my results"}</button>`
          : `<button class="btn-main" data-pr="next">Next order</button>${r.ok ? "" : `<button class="btn-plain" data-pr="retry">Try this order again</button>`}`}</div>`;
    } else {
      const help = DEV === "syr"
        ? (o.kind === "titrate" ? "The drip is running. Press <b>CHG DOSE</b>, type the new dose, ENTER, then <b>START</b>."
          : "Menus are numbered: <b>press the number</b>. Select the mode, the syringe type, load the syringe, enter the settings, prime with <b>BOLUS</b> (press and hold), then <b>START</b>.")
        : DEV === "space"
        ? (o.kind === "titrate" ? "The drip is running. Press <b>◀</b>, dial the new doserate, press <b>OK</b>. Your work is checked when you confirm it."
          : o.kind === "secondary" ? "The primary is running. <b>Start/Stop</b> to stop it, ▼ to <b>SECondary</b> → New SECondary. Your work is checked when the SEC starts."
          : "No number keys: <b>◀ ▶</b> pick the digit, <b>▲ ▼</b> change it, <b>OK</b> confirms. Press <b>OK</b> to begin. Your work is checked when you press <b>Start/Stop</b>.")
        : DEV === "plum"
        ? (o.kind === "titrate" ? "The drip is running on Line A. Press <b>[A]</b>, type the new Dose, then <b>START</b>. Your work is checked when you press START."
          : o.kind === "secondary" ? "Line A is running. Press <b>[B]</b> and program a <b>Piggyback</b>. Your work is checked when you press <b>START</b>."
          : "This pump has <b>no dose limits</b>: check your numbers. Press <b>[A]</b> and program the order. Your work is checked when the line starts.")
        : DEV === "sq"
        ? (o.kind === "titrate" ? "The drip is running. Use <b>dose change</b> on the RUN screen. Your work is checked when you press <b>RUN/STOP</b>."
          : o.kind === "secondary" ? "The primary is running. Stop it with <b>RUN/STOP</b>, then <b>program pri/sec</b> → <b>program secndry</b>. Your work is checked when the secondary starts."
          : "The pump is on the Drug Search screen. Program the order. Your work is checked when the infusion starts (<b>RUN/STOP</b> → Check Flow <b>yes</b>).")
        : `Press <b>CHANNEL SELECT</b> on ${o.kind === "secondary" || o.kind === "titrate" ? "module <b>A</b>" : "either module"} and program the order. Your work is checked when you press <b>START</b>.`;
      let steps = DEV === "sq" ? PRACTICE.sqSteps(o) : DEV === "plum" ? PRACTICE.plumSteps(o) : DEV === "space" ? PRACTICE.spaceSteps(o) : DEV === "syr" ? PRACTICE.syrSteps(o) : o.steps;
      // New starts begin with New Patient and the unit (not on the syringe pump).
      if (DEV !== "syr" && (o.kind === "primary" || o.kind === "hold") && PROFILES[o.profile]) {
        const u = PROFILES[o.profile].name;
        const first = {
          mod: `New Patient? <b>Yes</b> → profile <b>${u}</b> → Yes → Patient ID <b>${p.mrn}</b> → CONFIRM`,
          sq: `New Patient? <b>yes</b> → care area <b>${u}</b> (▲▼) → OK`,
          plum: `New Patient? <b>Yes</b> → unit <b>${u}</b> (SELECT ▲▼) → Choose`,
          space: "New patient? <b>Yes ▲</b>",
        }[DEV];
        if (first) steps = [first].concat(steps);
      }
      const newStart = DEV !== "syr" && (o.kind === "primary" || o.kind === "hold");
      body = `<p class="pr-help">${newStart ? "Start with <b>New Patient? Yes</b> and select the unit. " : ""}${help}</p>
        <div class="pr-actions">${scn.bank ? "" : `<button class="btn-plain" data-pr="hold">Can't give: hold and clarify</button>`}${scn.quiz ? "" : `<button class="btn-plain" data-pr="answer">${X.showAnswer ? "Hide" : "Show"} the answer</button><button class="btn-plain" data-pr="skip">Skip</button>`}</div>
        ${X.showAnswer ? `<div class="pr-answer"><ol>${steps.map((s) => `<li>${s}</li>`).join("")}</ol><p class="pr-math">${o.math}</p></div>` : ""}`;
    }
    const head = scn.quiz
      ? `<div class="pr-head"><h3>Check-off · order ${quiz.results.length + (X.result ? 0 : 1)} of ${quiz.count}</h3></div>
         <div class="pr-score"><span>One attempt per order. Your score is the percent programmed correctly.</span></div>`
      : `<div class="pr-head"><h3>Practice mode</h3>
        ${DEV === "syr" ? `<span class="pr-spec">NICU · PICU · AcuteCare</span>` : `<label for="specSel" class="pr-spec">Specialty <select id="specSel">${specOpts}</select></label>`}</div>
      <div class="pr-score"><span><b>${sc.correct}</b>/${sc.total} correct</span><span>Streak <b>${sc.streak}</b></span><span>Best streak <b>${sc.best}</b></span></div>`;
    setHTML($("#goals"), head + body);
    const hist = S.log.slice(X.logStart).slice(-20).reverse().map((e) => `<li><span>${fmtClock(e.t)}</span>${describe(e)}</li>`).join("");
    setHTML($("#historyList"), hist || "<li>No events yet.</li>");
  }

  // "Show me": ring the key or screen button to press next for a guided task.
  function showTarget(t) {
    if (!t) return null;
    if (t.startsWith("lcd:")) return $$("#lcd [data-side]").find((el) => el.textContent.trim() === t.slice(4)) || null;
    if (t.startsWith("mk:")) { const [, ch, k] = t.split(":"); return $(`#mod${ch} [data-mk="${k}"]`); }
    return $(t);
  }
  let ringTimer = null;
  function showMe(g) {
    if (!g) return;
    const S = P.state;
    let pick = g.show ? g.show(S) : null;
    let el = pick ? showTarget(pick.t) : null;
    if (!el) {
      // The furthest step already on the screen, else the first key of the task.
      const ts = g.targets || [];
      for (let i = ts.length - 1; i >= 0 && !el; i--) if (ts[i].startsWith("lcd:")) { el = showTarget(ts[i]); pick = { t: ts[i] }; }
      if (!el) { const pd = showTarget("lcd:PAGE DOWN"); if (pd && ts.some((t) => t.startsWith("lcd:"))) { el = pd; pick = { t: "", tip: "Page down to find it" }; } }
      if (!el && ts.length) { el = showTarget(ts[0]); pick = { t: ts[0] }; }
    }
    if (!el) return;
    if (!S.on && g.targets && g.targets[0] !== "#powerKey") { el = $("#powerKey"); pick = { tip: "Turn the pump on first" }; }
    let ring = $("#showRing");
    if (!ring) { ring = document.createElement("div"); ring.id = "showRing"; ring.innerHTML = "<span></span>"; document.body.appendChild(ring); }
    ring.querySelector("span").textContent = (pick && pick.tip) || "Press here";
    const place = () => {
      const r = el.isConnected ? el.getBoundingClientRect() : null;
      if (!r || !r.width) { ring.hidden = true; return; }
      Object.assign(ring.style, { left: r.left - 6 + "px", top: r.top - 6 + "px", width: r.width + 12 + "px", height: r.height + 12 + "px" });
      ring.hidden = false;
    };
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    place();
    clearInterval(ringTimer);
    const until = Date.now() + 4500, tgt = pick && pick.t;
    ringTimer = setInterval(() => {
      if (!el.isConnected && tgt) el = showTarget(tgt) || el; // the screen redraws: find the button again
      if (Date.now() > until) { clearInterval(ringTimer); ring.hidden = true; return; }
      place();
    }, 150);
  }

  // One-page completion record for a guided scenario, printed from a hidden block.
  function printCompletion() {
    const name = ($("#certName").value || "").trim();
    const group = (($("#certGroup") && $("#certGroup").value) || "").trim();
    store.set("ivp-cert-group", group);
    if (!name) { $("#certName").focus(); $("#certName").setAttribute("aria-invalid", "true"); return; }
    $("#certName").removeAttribute("aria-invalid");
    store.set("ivp-cert-name", name);
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const fmtT = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const goals = scn.goals || [];
    const end = new Date(Math.max(...goals.map((g, i) => +X.metAt[i] || 0)));
    const mins = Math.max(1, Math.round((end - X.startedAt) / 60000));
    const log = P.state.log;
    const alerts = log.filter((e) => e.type === "hardLimit" || e.type === "softLimit").length;
    let box = $("#printArea");
    if (!box) { box = document.createElement("div"); box.id = "printArea"; document.body.appendChild(box); }
    box.innerHTML = `<div class="pc-head"><div class="pc-kicker">Clinical simulation · IV pump</div><h1>${esc(scn.title.split(":")[0])}: completion summary</h1></div>
      <table class="pc-meta"><tr><th>Student</th><td>${esc(name)}</td></tr>${group ? `<tr><th>Group</th><td>${esc(group)}</td></tr>` : ""}<tr><th>Date</th><td>${end.toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" })}</td></tr>
      <tr><th>Pump</th><td>${esc(PUMP_NAMES[DEV] || "")}</td></tr><tr><th>Time on task</th><td>${mins} min (${fmtT(X.startedAt)} to ${fmtT(end)})</td></tr>
      <tr><th>Limit alerts during practice</th><td>${alerts}</td></tr></table>
      <table class="pc-tasks"><thead><tr><th></th><th>Task</th><th>Completed</th></tr></thead><tbody>
      ${goals.map((g, i) => `<tr><td>${X.met[i] ? "✓" : "—"}</td><td>${g.text}</td><td>${X.metAt[i] ? fmtT(X.metAt[i]) : "Not done"}</td></tr>`).join("")}</tbody></table>
      <p class="pc-sign">Instructor initials: ____________ &nbsp;&nbsp; Date: ____________</p>
      <p class="pc-foot">Practice simulator for education only. Not a clinical competency validation on its own.</p>`;
    document.body.classList.add("printing");
    const done = () => { document.body.classList.remove("printing"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
    setTimeout(done, 1500);
  }

  function renderCoach(S) {
    if (scn.practice) return renderPractice(S);
    const p = scn.patient;
    setHTML($("#patientBand"), p ? `<dl class="band">
        <div class="name">${p.name}</div>
        <dt>Patient ID</dt><dd class="mrn">${p.mrn || "—"}</dd>
        <dt>Age</dt><dd>${p.age}</dd><dt>Weight</dt><dd>${p.weight}</dd>
        <dt>Allergies</dt><dd>${p.allergies}</dd><dt>Dx</dt><dd>${p.dx}</dd><dt>Unit</dt><dd>${p.unit}</dd>
        <div class="src">From: ${p.source}</div></dl>` : "");
    setHTML($("#orders"), `<h3>${p ? "Provider orders" : "Instructions"}</h3>${scn.order(S, X)}`);
    const v = scn.vitals ? scn.vitals(S, X) : null;
    setHTML($("#vitals"), v ? Object.entries(v).map(([k, val]) => `<div class="vital"><div class="k">${k}</div><div class="v">${val}</div></div>`).join("") : "");

    const dec = (scn.decisions || []).filter((d) => X.decisions[d.id] || d.when(S, X)).map((d) => {
      const chosen = X.decisions[d.id];
      if (chosen) {
        const o = d.options.find((x) => x.id === chosen);
        return `<div class="decision done"><p>${d.prompt}</p><div>You chose: <b>${o.label}</b></div><div class="fb ${o.correct ? "good" : "bad"}">${o.feedback}</div>${o.correct ? "" : `<button class="btn-plain" data-retry="${d.id}" style="margin-top:6px">Try again</button>`}</div>`;
      }
      return `<div class="decision"><p>${d.prompt}</p><div class="opts">${d.options.map((o) => `<button data-dec="${d.id}" data-opt="${o.id}">${o.label}</button>`).join("")}</div></div>`;
    }).join("");
    setHTML($("#decisions"), dec);

    const goals = scn.goals || [];
    goals.forEach((g, i) => {
      if (!X.met[i] && g.check(S, X)) { X.met[i] = true; X.metAt[i] = new Date(); }
      if (!X.met[i] && g.negative && g.negative(S, X)) X.miss[i] = true;
    });
    const metCount = goals.filter((g, i) => X.met[i]).length;
    // Guided (sequential) scenarios show the steps for the first task not yet done.
    const nextGoal = scn.sequential ? goals.findIndex((g, i) => !X.met[i]) : -1;
    // Hint when what is running does not match the order (cleared once it is fixed).
    const wrongs = goals.map((g, i) => (!X.met[i] && g.wrong ? g.wrong(S) : null));
    const hints = scn.hints || [];
    const goalHTML = goals.length ? `<h3>Your checklist · ${metCount}/${goals.length}</h3><div class="progress"><i style="width:${(metCount / goals.length) * 100}%"></i></div>
      <ol>${goals.map((g, i) => `<li class="${X.met[i] ? "met" : X.miss[i] ? "miss" : ""}${i === nextGoal ? " now" : ""}"><span class="mark">${X.met[i] ? "✓" : X.miss[i] ? "✕" : ""}</span><span>${g.text}${X.miss[i] && !X.met[i] ? ` <em>(an error was recorded, try again)</em>` : ""}${i === nextGoal && g.how ? `<ol class="how">${g.how.map((h) => `<li>${h}</li>`).join("")}</ol>` : ""}${wrongs[i] ? `<div class="wrong-hint">${wrongs[i]}</div>` : ""}${i === nextGoal && (g.show || g.targets) ? `<button class="btn-plain showme-btn" data-showme="${i}">Show me</button>` : ""}</span></li>`).join("")}</ol>` : `<h3>Free practice</h3><p style="margin:0;font-size:14px">No checklist. Watch the event history below to see what the pump recorded.</p>`;
    const hintHTML = hints.length ? `<div style="margin-top:12px"><button class="btn-plain" id="hintBtn" ${hintsShown >= hints.length ? "disabled" : ""}>${hintsShown ? "Next hint" : "Show a hint"} (${hintsShown}/${hints.length})</button>${hintsShown ? `<ol class="hintlist">${hints.slice(0, hintsShown).map((h) => `<li>${h}</li>`).join("")}</ol>` : ""}</div>` : "";
    setHTML($("#goals"), goalHTML + hintHTML);

    const done = goals.length && metCount === goals.length;
    const deb = scn.debrief ? (done || X.showDebrief
      ? `<div class="${done ? "complete" : "panel"}">${done ? `<p style="margin:0 0 6px"><strong>Scenario complete.</strong> Every checklist item met.</p>` : `<h3>Debrief</h3>`}<div class="debrief">${scn.debrief}</div></div>`
      : `<button class="btn-plain" id="debriefBtn">Show debrief</button>`) : "";
    // Completion record (orientation): name + print / save as PDF.
    const cert = done && scn.sequential ? `<div class="cert-box"><h3>Completion summary</h3>
      <div class="cert-row"><label for="certName">Name<input id="certName" type="text" autocomplete="name" placeholder="First and last name"></label>
      <label for="certGroup">Group<input id="certGroup" type="text" placeholder="e.g. Group 2"></label></div>
      <div class="cert-row"><button class="btn-main" id="certPrint">Print completion summary</button><button class="btn-plain" id="certRestart">Start over</button></div>
      <p class="pr-math">Prints one page. To save a PDF, choose <b>Save as PDF</b> as the printer.</p></div>` : "";
    setHTML($("#debrief"), deb + cert);
    if (cert && !$("#certName").value) { $("#certName").value = store.get("ivp-cert-name") || ""; $("#certGroup").value = store.get("ivp-cert-group") || ""; }

    const hist = S.log.slice(-40).reverse().map((e) => `<li><span>${fmtClock(e.t)}</span>${describe(e)}</li>`).join("");
    setHTML($("#historyList"), hist || "<li>No events yet.</li>");
  }

  $("#coach").addEventListener("change", (e) => {
    if (e.target.id === "specSel") { practiceFilter = e.target.value; store.set("ivp-spec", practiceFilter); newPracticeOrder(); renderCoach(P.state); }
  });
  $("#coach").addEventListener("click", (e) => {
    const pr = e.target.closest("[data-pr]");
    if (pr) {
      const a = pr.dataset.pr;
      if (a === "next" || a === "skip") newPracticeOrder();
      else if (a === "retry") newPracticeOrder(true);
      else if (a === "answer") X.showAnswer = !X.showAnswer;
      else if (a === "hold") { X.held = true; checkPractice(P.state); }
      else if (a === "newquiz") { startQuiz(); newPracticeOrder(); }
      renderCoach(P.state);
      return;
    }
    const d = e.target.closest("[data-dec]");
    if (d) { X.decisions[d.dataset.dec] = d.dataset.opt; P.log("decision", { id: d.dataset.dec, opt: d.dataset.opt }); renderCoach(P.state); return; }
    const r = e.target.closest("[data-retry]");
    if (r) { delete X.decisions[r.dataset.retry]; renderCoach(P.state); return; }
    if (e.target.id === "hintBtn") { hintsShown++; renderCoach(P.state); }
    if (e.target.id === "debriefBtn") { X.showDebrief = true; renderCoach(P.state); }
    if (e.target.id === "certPrint") printCompletion();
    if (e.target.id === "certRestart") loadScenario(scn.id);
    const sm = e.target.closest("[data-showme]");
    if (sm) showMe((scn.goals || [])[+sm.dataset.showme]);
  });

  function fmtClock(t) {
    const s = Math.floor(t), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
  }

  function describe(e) {
    const dn = (id) => (DRUGS[id] ? DRUGS[id].name : id || "");
    switch (e.type) {
      case "powerOn": return "System on";
      case "powerOff": return "System off";
      case "newPatient": return `New patient: ${e.yes ? "Yes" : "No"}`;
      case "profile": return `Profile: ${(PROFILES[e.profile] || SYR_PROFILES[e.profile] || { name: e.profile }).name}`;
      case "weight": return `Weight entered: ${e.kg} kg`;
      case "select": return `Channel ${e.ch} selected`;
      case "drugSelected": return `Ch ${e.ch}: ${dn(e.drugId)} ${e.conc}${e.secondary ? " (secondary)" : ""}`;
      case "basicSelected": return `Ch ${e.ch}: BASIC INFUSION selected (no limits)`;
      case "softLimit": return `Ch ${e.ch}: soft ${e.dir} alert (${e.val} vs ${e.limit})`;
      case "hardLimit": return `Ch ${e.ch}: HARD ${e.dir} limit (${e.val} vs ${e.limit})`;
      case "override": return `Ch ${e.ch}: soft limit OVERRIDDEN`;
      case "start": return `Ch ${e.ch}: START ${e.mode === "basic" ? "Basic" : dn(e.drugId)} ${e.dose != null ? e.dose + " / " : ""}${e.rate} mL/h, VTBI ${e.vtbi}${e.traced ? "" : " (line not traced)"}`;
      case "startSecondary": return `Ch ${e.ch}: SECONDARY ${e.mode === "basic" ? "Basic" : dn(e.drugId)} ${e.rate} mL/h, VTBI ${e.vtbi}${e.hung && e.clamp ? "" : " — secondary bag not hung/clamp closed"}`;
      case "titrate": return `Ch ${e.ch}: change ${e.fromDose != null ? `${e.fromDose} → ${e.toDose}` : `${e.fromRate} → ${e.toRate} mL/h`}`;
      case "newVtbi": return `Ch ${e.ch}: new VTBI ${e.vtbi} mL at ${e.rate} mL/h`;
      case "pause": return `Ch ${e.ch}: paused`;
      case "patientId": return `Patient ID entered: ${e.id}`;
      case "drugPicked": return `Ch ${e.ch}: ${dn(e.drugId)} chosen from list`;
      case "resume": return `Ch ${e.ch}: RESTART${e.fromAlarm ? ` (after ${e.fromAlarm} alarm)` : ""}`;
      case "alarm": return `Ch ${e.ch}: ALARM ${ALARM_TEXT[e.alarm] || e.alarm}`;
      case "silence": return "Alarm silenced";
      case "complete": return `Ch ${e.ch}: VTBI complete → KVO`;
      case "secondaryComplete": return `Ch ${e.ch}: secondary complete${e.fromPrimary >= 1 ? ` — ${fmtNum(e.fromPrimary, 0)} mL came from the PRIMARY bag` : ""}`;
      case "channelOff": return `Ch ${e.ch}: channel off`;
      case "startFailed": return `Ch ${e.ch}: cannot start, set not loaded`;
      case "bedside": return `Bedside ch ${e.ch}: ${BEDSIDE_TEXT[e.action] ? BEDSIDE_TEXT[e.action](e) : e.action}`;
      case "decision": return `Decision recorded`;
      case "cancelProgram": return `Ch ${e.ch}: programming cancelled`;
      case "softReenter": return `Ch ${e.ch}: re-entered after soft limit`;
      case "clearVolume": return "Volumes infused cleared";
    }
    return e.type;
  }
  const ALARM_TEXT = { air: "air in line", patientOcc: "patient side occlusion", fluidOcc: "fluid side occlusion", complete: "infusion complete", near: "near empty / near end of infusion", secComplete: "secondary complete", paused: "paused too long" };
  const BEDSIDE_TEXT = {
    prime: () => "spiked and primed bag", load: () => "set loaded, door closed", unload: () => "door opened", trace: () => "line traced",
    clamp: (e) => `roller clamp ${e.clampOpen ? "opened" : "closed"}`, fixOcclusion: () => "site checked, line straightened", clearAir: () => "air cleared",
    hangSecondary: () => "secondary hung above primary", secClamp: () => "secondary clamp toggled", newBag: () => "new bag hung",
  };

  // ------------------------------------------------------------ library tab
  const libProfile = $("#libProfile");
  libProfile.innerHTML = `<optgroup label="Large-volume pumps">${Object.keys(PROFILES).map((id) => `<option value="${id}">${PROFILES[id].name}</option>`).join("")}</optgroup>
    <optgroup label="Syringe pump">${Object.keys(SYR_PROFILES).map((id) => `<option value="${id}">Syringe: ${SYR_PROFILES[id].name}</option>`).join("")}</optgroup>`;
  libProfile.value = DEV === "syr" ? "picuCont" : "icu";
  const libDrugs = (pid) => (SYR_PROFILES[pid] ? SYR_PROFILES[pid].drugs.map((id) => SYR_DRUGS[id]).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase())) : profileDrugList(pid));
  function renderLibrary() {
    const q = $("#libSearch").value.trim().toLowerCase();
    const rows = libDrugs(libProfile.value).filter((d) => !q || d.name.toLowerCase().includes(q)).map((d) => {
      const l = d.limits;
      return `<tr><td><b>${d.name}</b>${d.highAlert ? `<span class="ha">HIGH ALERT</span>` : ""}<div class="note">${d.prog ? d.prog + " · " + d.syrCat : d.cls}</div></td>
        <td>${d.concs.map((c) => concLabel(d, c) + (c.amt ? ` <span class="note">(${concPerMlLabel(c)})</span>` : "")).join("<br>")}</td>
        <td class="num">${d.mode === "int" ? `${d.dose.unit} per dose<div class="note">limits per kg</div>` : doseUnitLabel(d)}</td>
        <td class="num">${l.softMin != null ? fmtNum(l.softMin, 3) : "—"}</td>
        <td class="num">${l.softMax != null ? fmtNum(l.softMax, 3) : "—"}</td>
        <td class="num hard">${l.hardMax != null ? fmtNum(l.hardMax, 3) : "—"}</td>
        <td><span class="note">${d.note || ""}</span></td></tr>`;
    }).join("");
    $("#libBody").innerHTML = rows || `<tr><td colspan="7">No drugs match.</td></tr>`;
  }
  libProfile.addEventListener("change", renderLibrary);
  $("#libSearch").addEventListener("input", renderLibrary);
  renderLibrary();

  // ------------------------------------------------------------ main loop
  function renderAll() {
    const S = P.state;
    if (DEV === "sq") renderSq(S);
    else if (DEV === "plum") renderPlum(S);
    else if (DEV === "space") renderSpace(S);
    else if (DEV === "syr") renderSyr(S);
    else { renderLCD(S); renderModules(S); }
    if (!scn || !(scn.practice || scn.noBedside)) renderBedside(S);
    if (scn) renderCoach(S);
    $("#clock").textContent = fmtClock(S.t);
    alarmAudio(S);
  }
  setInterval(() => {
    const S = P.state;
    P.tick(0.25 * speed);
    if (scn && scn.tick) scn.tick(S, X, P);
    checkPractice(S);
    renderAll();
  }, 250);
  // Instant feedback for key presses (don't wait for the next tick)
  [Pump, Spectrum, Plum, Space, Syringe].forEach((eng) => eng.onChange(() => { if (eng === P) requestAnimationFrame(renderAll); }));

  // Read-only hook for automated tests.
  window.ivpPractice = { get order() { return X && X.order; }, get result() { return X && X.result; } };
  if (CFG.lockMode) {
    // Locked build (e.g. SCORM): only the configured mode is offered.
    sel.disabled = true;
    $("#restartBtn").hidden = true;
  }
  // Installable app on phones and tablets (the public website only, not an LMS package).
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && window.isSecureContext && !CFG.lms && !CFG.noOffline) {
    // sw.js sits at the site root (one folder above js/), also for pages in subfolders like modular/.
    try { navigator.serviceWorker.register(new URL("../sw.js", APP_SRC).href).catch(() => {}); } catch (e) { /* not allowed here */ }
  }
  if (DEV) setDevice(DEV, false); else showFacilities();
  loadScenario(CFG.mode || store.get("ivp-scn") || "practice");
  fitPump();
})();
