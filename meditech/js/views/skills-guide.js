/*
 * Level 2 Skills Day — station-by-station guide (skills-level2.html only).
 *
 * One link / QR code for everyone. After signing in, the student picks a group (A–F). The guide then:
 *  - sends the student to the group's first station (room, faculty, scheduled time) and waits for "I'm here";
 *  - shows only that station's tasks, with hints and "Show me" (highlights the next thing to tap);
 *  - limits the Worklist to that station's documentation, and shows only that station's practice labels on the MAR;
 *  - checks each task off from what the student actually charted (the student enters every value);
 *  - records arrival, finish, and time at each station, and the time each task was charted;
 *  - sends the student to the next station, in the group's rotation order.
 * At the end, a grading report lists times and every entry the student charted (recording only, no scoring).
 * Inside Blackboard (SCORM, js/scorm.js) progress and completion are also reported, as in Level 0.
 * Station content (scene, facts, hints) is below; the rotation and rooms are in js/skills-level2-config.js.
 */
(function () {
  'use strict';
  const esc = U.esc;
  const C = window.EHR_CONFIG;
  const TITLE = C.orientationTitle || 'Level 2 Skills Day';
  const STATIONS = C.skillsStations;
  const ROT = C.skillsRotation;
  const GROUPS = Object.keys(ROT);
  const MOM = 'l2-mom', PEDS = ['l2-peds1', 'l2-peds2', 'l2-peds3'], ALL_PIDS = [MOM].concat(PEDS);
  const PT = id => (window.SIM_PATIENTS || []).find(x => x.id === id);
  const ptName = id => { const p = PT(id); return p ? `${p.name.last}, ${p.name.first}` : id; };
  const chart = (pid, tab) => `#/patient/${pid}/${tab}`;
  // Bedside findings and hints fold away (tap to open), so each step stays short on phones and iPads.
  // Each one gets a key, so it stays open across re-renders once the student opens it.
  let foldN = 0;
  const vals = (items, label) => `<details class="sg-find" data-k="f${++foldN}"><summary>📋 ${label || 'Bedside findings'} <span>(${items.length})</span></summary><ul>` + items.map(i => `<li>${i}</li>`).join('') + '</ul></details>';
  const hint = text => `<details class="sg-hint" data-k="h${++foldN}"><summary>💡 Hint</summary><div>${text}</div></details>`;
  const SCAN_TIP = '<div class="sg-tip">📱 <strong>No camera needed.</strong> On the MAR, tap the yellow <strong>practice labels</strong> at the top — wristband first, then the medication — to “scan” them.</div>';
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }); };
  // IV station: the practice IV pump (modular pump, Natasha's orders), opened in its own tab and reused.
  // A real link (works with popup blockers and on iPads). If the pump tab is already open, switch to it
  // instead of reloading it, so the LR the student programmed is still running for the piggyback.
  const pumpBtn = label => C.skillsPumpUrl ? `<a class="btn btn-block sg-pump" href="${esc(C.skillsPumpUrl)}" target="atuL2Pump" data-tut="pump">🩺 ${label}</a>` : '';
  const openPump = e => {
    let w = null;
    try { w = window.open('', 'atuL2Pump'); } catch (err) { w = null; }
    if (!w) return; // blocked: the link opens the pump itself
    let blank = true;
    try { blank = w.location.href === 'about:blank'; } catch (err) { blank = false; } // another site = the pump is already open
    if (!blank) { e.preventDefault(); w.focus(); }
  };
  const fmtClock = hhmm => { const [h, m] = hhmm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
  const addMin = (hhmm, n) => { const [h, m] = hhmm.split(':').map(Number); const t = h * 60 + m + n; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
  const fmtDur = ms => { const s = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    return h ? `${h} hr ${m} min` : m ? `${m} min ${sec} sec` : `${sec} sec`; };
  const fmtTS = t => t ? new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '—';

  /* ---------- Shared devices: each signed-in student charts on their own copy of both charts ----------
   * Without this, a second student on the same iPad or lab computer would find the first student's
   * cefazolin already given (and be blocked from giving it). Charting is kept per student name on the device. */
  const lc = v => String(v || '').trim().toLowerCase();
  const baseDoc = Store.doc.bind(Store), baseSaveDoc = Store.saveDoc.bind(Store);
  const docKey = pid => { const s = Store.session(); return s && s.name ? `${pid}~${lc(s.name)}` : pid; };
  Store.doc = pid => baseDoc(docKey(pid));
  Store.saveDoc = (pid, d) => baseSaveDoc(docKey(pid), d);

  /* ---------- Whose charting counts: only this student's own entries ---------- */
  function own(pid, section) {
    const s = Store.session() || {};
    return (Store.doc(pid)[section] || []).filter(e => e.status === 'active' && e.user && lc(e.user.name) === lc(s.name));
  }
  const formDone = (pid, formId) => () => own(pid, 'assess').some(e => e.data.formId === formId);

  /* ---------- "Show me" targets (same approach as the Level 0 guide) ---------- */
  const ROW = pid => `.census-row[data-open="${pid}"]`;
  const HOME = 'a.tb-btn[href="#/census"]';
  const DOC_BTN = '.tb-split a.tb-btn[href$="/worklist"]';
  const DOC_CARET = '.tb-split .tb-caret';
  const onMar = () => /\/mar$/.test(location.hash);
  const onPt = pid => location.hash.indexOf(`#/patient/${pid}/`) === 0;
  const worklistSteps = (pid, key) => [
    { sel: '[data-wl="document"]:not([disabled])', when: () => onPt(pid) && !!document.querySelector(`.wl-row[data-key="${key}"].wl-checked`) },
    { sel: `.wl-row[data-key="${key}"]`, when: () => onPt(pid) },
    { sel: DOC_BTN, when: () => onPt(pid) }, { sel: ROW(pid) }, { sel: HOME }];
  const marSteps = (pid, labelSel) => [
    { sel: '[data-qsave]', when: onMar },
    { sel: labelSel, when: () => onMar() && !!document.querySelector('.pt-verified') },
    { sel: '.tut-label.tut-wrist', when: onMar },
    { sel: '.tb-menu:not([hidden]) a[href$="/mar"]', when: () => onPt(pid) },
    { sel: DOC_CARET, when: () => onPt(pid) }, { sel: ROW(pid) }, { sel: HOME }];

  // Open-the-chart task. A station with several charts (Peds) passes its own task id; it is then checked per chart.
  const openTask = (sid, pid, extra, tid) => ({
    id: tid || sid + '-open', pid, title: `Open ${PT(pid).name.first}'s chart`,
    how: `On the <strong>Status Board</strong>, double-click <strong>${esc(ptName(pid))}</strong> — MRN <strong>${esc(PT(pid).mrn)}</strong>, DOB <strong>${esc(U.fmtDOB(PT(pid).dob))}</strong>.${extra || ''}`
      + hint('There is <strong>more than one Romanoff</strong> on the board. Match two identifiers (name + MRN or date of birth) before you chart.'),
    show: [{ sel: ROW(pid) }, { sel: HOME }],
    done: st => !!(st.opened || {})[tid ? `${sid}:${pid}` : sid]
  });
  const signSave = ' Then tap <strong>Sign &amp; Save</strong>.';
  const wl = name => `On the <strong>Worklist</strong>, check <strong>${name}</strong>, then tap <strong>Document</strong>.`;

  /* ---------- Station content ---------- */
  const CONTENT = {
    iv: {
      pid: MOM,
      scene: '<strong>Before surgery, L&amp;D.</strong> Natasha Romanoff, 34, NPO for a scheduled cesarean. She has <strong>no IV yet</strong>. Start her IV, then hang her LR and her pre-op antibiotic (IVPB). Both practice bags are <strong>250 mL and unlabeled</strong> — the practice labels on the MAR identify them.',
      keys: { 'iv-insert': ['form:iv-insert'] },
      labels: { 'iv-lr': ['l2-lr'], 'iv-ivpb': ['l2-cefazolin'] },
      tasks: [
        openTask('iv', MOM),
        { id: 'iv-insert', pid: MOM, title: 'Start the 22 gauge IV and chart it',
          how: 'Start the IV at the station. ' + wl('Peripheral IV Insertion') + ' Chart what you did.' + signSave
            + vals(['Indication, device, gauge, and site', 'Attempts, and who inserted it (you, SN)', 'Skin prep, blood return, flush, patency', 'Site and dressing — labeled?', 'How she tolerated it'], 'What to chart')
            + hint('The gauge is in the order (Orders). Chart the site where you actually placed the IV.'),
          show: worklistSteps(MOM, 'form:iv-insert'),
          done: formDone(MOM, 'iv-insert') },
        { id: 'iv-lr', pid: MOM, title: 'Hang the LR and chart it on the MAR',
          how: 'Open <strong>Document ▾ → Mar</strong>. Scan the wristband, then the <strong>LR</strong> label. Choose <strong>Started / hung</strong>, the rate, and your new IV site, then <strong>Save</strong> and <strong>Document</strong>. Program the LR on the pump and keep the pump tab open.'
            + SCAN_TIP + pumpBtn('Open the IV pump')
            + hint('The rate is in the order: 250 mL bag at <strong>125 mL/hr</strong>. The LR is the primary line the piggyback runs into. The pump’s own checklist walks you through each key.'),
          show: marSteps(MOM, '.tut-label[data-med="l2-lr"]'),
          done: () => own(MOM, 'mar').some(e => e.data.medId === 'l2-lr' && /Started/.test(e.data.action || '')) },
        { id: 'iv-ivpb', pid: MOM, title: 'Give the cefazolin IVPB and chart it',
          how: 'Read the cefazolin order on the <strong>MAR</strong>. Program it on the pump as a <strong>SECONDARY</strong>. Back on the MAR, scan the wristband, then the <strong>cefazolin</strong> label. Chart dose, route, site, then <strong>Save</strong> and <strong>Document</strong>.'
            + SCAN_TIP + pumpBtn('Back to the IV pump')
            + hint('It piggybacks into the LR line — same IV site. Bag volume ÷ time = pump rate (mL/hr). Put volume, time, and rate in the <strong>Comment</strong>. Hang the piggyback higher than the primary bag.'),
          show: marSteps(MOM, '.tut-label[data-med="l2-cefazolin"]'),
          done: () => own(MOM, 'mar').some(e => e.data.medId === 'l2-cefazolin' && e.data.action === 'Given') }
      ]
    },
    surg: {
      pid: MOM,
      scene: '<strong>Before surgery, L&amp;D.</strong> The OR has called for Natasha. Complete her pre-operative checklist before she leaves the unit.',
      keys: { 'surg-check': ['form:preop-checklist'] },
      tasks: [
        openTask('surg', MOM),
        { id: 'surg-check', pid: MOM, title: 'Complete the Pre-Operative Checklist',
          how: wl('Pre-Operative Checklist') + ' Complete every section — her pre-op labs are shown in the <strong>Labs</strong> section.' + signSave
            + vals(['Last ate <strong>dinner at 1900</strong> last night; <strong>water at 2330</strong>',
                    '<strong>Earrings and hair clip</strong> removed, bagged and labeled for her mother. <strong>Glasses</strong> (no contacts), no dentures, no nail polish',
                    '<strong>CHG wipes at 0600</strong>; in a hospital gown',
                    'Vitals: T <strong>98.4 °F</strong>, HR <strong>88</strong>, RR <strong>16</strong>, BP <strong>122/76</strong>, SpO₂ <strong>99%</strong> RA, FHR <strong>145</strong>, pain <strong>0</strong>',
                    'Her mother will wait in the L&amp;D waiting room after surgery'])
            + hint('Consents: <strong>Other Clinical → Documents</strong>. Allergies: the side panel. IV and antibiotic: chart what the chart shows now (the IV station may not have happened yet for your group — if not, chart “not yet”).'),
          show: worklistSteps(MOM, 'form:preop-checklist'),
          done: formDone(MOM, 'preop-checklist') }
      ]
    },
    foley: {
      pid: MOM,
      scene: '<strong>Before surgery, L&amp;D.</strong> Insert Natasha’s urinary catheter before surgery, as ordered.',
      keys: { 'fol-form': ['form:foley-insert'], 'fol-io': ['io'] },
      tasks: [
        openTask('foley', MOM),
        { id: 'fol-form', pid: MOM, title: 'Chart the catheter insertion',
          how: 'Insert the catheter at the station. ' + wl('Indwelling Urinary Catheter Insertion') + signSave
            + vals([`Last bowel movement: <strong>yesterday morning</strong> (${yesterday()})`, 'Urine returned: <strong>150 mL</strong>, <strong>pale yellow</strong>, <strong>clear</strong>', 'Mild discomfort; you explained each step'])
            + hint('Chart the type, size, and balloon volume from the kit you used, and where you secured it.'),
          show: worklistSteps(MOM, 'form:foley-insert'),
          done: formDone(MOM, 'foley-insert') },
        { id: 'fol-io', pid: MOM, title: 'Chart the urine on Intake & Output',
          how: wl('Intake and Output Measurement') + ' Enter the urine as an <strong>Output</strong> with a description, then <strong>Save Entry</strong>.'
            + hint('Pick the output category that matches how the urine was collected.'),
          show: [{ sel: '.io-form button[type="submit"]', when: () => /\/io$/.test(location.hash) }].concat(worklistSteps(MOM, 'io')),
          done: () => own(MOM, 'io').some(e => e.data.kind === 'out' && /Foley/i.test(e.data.cat || '')) }
      ]
    },
    // Before the rotation (in class): BUBBLE-HE only. The station rotation unlocks at 1:00 PM on skills day (or faculty PIN).
    pre: {
      pid: MOM,
      scene: '<strong>In class, before the rotation.</strong> Natasha had her cesarean birth an hour ago; her baby girl is healthy and skin-to-skin. Chart her postpartum assessment (<strong>BUBBLE-HE</strong>).',
      keys: { 'pre-bubble': ['form:bubble-he'] },
      tasks: [
        { id: 'pre-bubble', pid: MOM, title: 'Chart the BUBBLE-HE assessment',
          how: 'Open <strong>Romanoff, Natasha</strong> (MRN <strong>' + esc(PT(MOM).mrn) + '</strong>) on the Status Board. ' + wl('Postpartum Assessment (BUBBLE-HE)') + ' Chart every letter.' + signSave
            + vals(['<strong>B</strong>reasts: soft; nipples intact, everted; not tender; breastfed once',
                    '<strong>U</strong>terus: firm, <strong>at the umbilicus</strong>, midline; no massage',
                    '<strong>B</strong>ladder: Foley draining clear yellow urine',
                    '<strong>B</strong>owel: hypoactive bowel sounds; no flatus',
                    '<strong>L</strong>ochia: dark red, <strong>6 cm</strong> stain in 15 min, no clots, normal odor',
                    '<strong>E</strong>: incision dressing clean, dry, intact; no redness, swelling, bruising, drainage',
                    '<strong>H</strong>: no calf pain, redness, warmth, swelling; SCDs on; no hemorrhoids',
                    '<strong>E</strong>motional: tearful and happy; mother at bedside'], 'Findings (if the manikin can’t show it)')
            + hint('After a cesarean, the first <strong>E</strong> is the incision — use <strong>REEDA</strong>. Fundal height is in fingerbreadths (cm) above or below the umbilicus.'),
          show: worklistSteps(MOM, 'form:bubble-he'),
          done: formDone(MOM, 'bubble-he') }
      ]
    },
    ob: {
      pid: MOM,
      scene: '<strong>Recovery — 1 hour after birth.</strong> The OR team saved Natasha’s soiled pads, labeled <strong>A and B</strong>. First <strong>guess</strong> the blood on each pad and lock in your guess; then <strong>weigh</strong> the pads as a group.',
      keys: { 'ob-est': ['form:qbl-est'], 'ob-qbl': ['form:qbl'] },
      tasks: [
        openTask('ob', MOM),
        { id: 'ob-est', pid: MOM, once: true, title: 'Guess the blood on pads A and B (locks in)',
          how: 'Look at each pad — <strong>do not weigh yet</strong>. ' + wl('QBL — Estimate (before weighing)') + ' Enter your guess for each pad and the total, in mL.' + signSave + ' Your guess is then locked.'
            + hint('Think about how big and how soaked each stain is. There is no penalty for a wrong guess — the point is to see how far a visual estimate is from the real amount.'),
          show: worklistSteps(MOM, 'form:qbl-est'),
          done: formDone(MOM, 'qbl-est') },
        { id: 'ob-qbl', pid: MOM, after: 'ob-est', title: 'Weigh pads A and B and chart the QBL',
          how: 'Weigh each soiled pad on the lab scale (<strong>kg</strong>). ' + wl('Quantitative Blood Loss (QBL) — Weighed') + ' The clean blue pad weight is on the form. Enter each soiled weight and blood loss, the total, and your action.' + signSave
            + hint('Soiled kg − clean blue pad kg = blood loss in kg; <strong>1 kg = 1,000 mL</strong> (move the decimal 3 places: 0.250 kg = 250 mL). Add pads A and B. Check the order: at what total do you call the provider?'),
          show: worklistSteps(MOM, 'form:qbl'),
          done: formDone(MOM, 'qbl') }
      ]
    },
    peds: {
      pid: PEDS[0], pids: PEDS,
      scene: '<strong>Pediatrics — Anastasia through the years.</strong> One scenario at a time: PEWS on each, and FLACC on the 7-week-old. Scenario 1 is required; if you have time, close it and move on to Scenario 2, then 3.',
      keys: {}, tasks: []
    }
  };
  // Peds: three scenarios, each = open that chart, PEWS, FLACC.
  const PEDS_SCEN = [
    { age: '7 weeks', dx: 'pyloric stenosis',
      pews: ['Crying and <strong>not easily consoled</strong> by her mother', 'Capillary refill <strong>3 seconds</strong>; HR <strong>180</strong>', 'RR <strong>57</strong>', 'No nebulizers; no vomiting after surgery (she has not had surgery yet)', 'Her mother is tearful and says she is worried about her daughter'],
      flacc: ['Occasional grimace', 'Legs tense and restless', 'Squirming', 'Crying steadily', 'Difficult to console, even when her mother holds her'] },
    { age: '4 years', dx: 'gastroenteritis',
      pews: ['Alert, watching a movie; answers questions and responds as expected for her age', 'Skin pink; capillary refill <strong>2 seconds</strong>; HR <strong>90</strong>', 'Breathing unlabored; RR <strong>24</strong>', 'No nebulizers; no vomiting since admission', 'Her family has no concerns right now'],
      flacc: ['Relaxed face, smiles at the movie', 'Legs relaxed', 'Lying quietly', 'No crying or complaints', 'Content'] },
    { age: '10 years', dx: 'AML (leukemia), receiving chemotherapy',
      pews: ['<strong>Anxious and irritable</strong>', 'Skin <strong>mottled</strong>; capillary refill <strong>3 seconds</strong>; HR <strong>130</strong>', 'RR <strong>35</strong>', 'Temperature <strong>39 °C</strong>', 'No nebulizers; no vomiting'],
      flacc: ['Frowning', 'Legs restless', 'Shifting in bed', 'Occasionally says she feels awful', 'Settles a little when her mother talks to her and holds her hand'] }
  ];
  PEDS_SCEN.forEach((sc, i) => {
    const pid = PEDS[i], n = i + 1, opt = i > 0;
    const tag = `Scenario ${n}`;
    CONTENT.peds.keys[`peds${n}-pews`] = ['form:pews'];
    if (i === 0) CONTENT.peds.keys[`peds${n}-flacc`] = ['form:flacc'];
    CONTENT.peds.tasks.push(
      Object.assign(openTask('peds', pid, ` She is <strong>${sc.age}</strong> old: ${sc.dx}.`, `peds${n}-open`), { title: `${tag}: open her chart (${sc.age})`, optional: opt, scen: n }),
      { id: `peds${n}-pews`, pid, optional: opt, scen: n, title: `${tag}: score and chart PEWS`,
        how: wl('Pediatric Early Warning Score (PEWS)') + ' Pick the description that fits each category, and chart your <strong>Action taken</strong>.' + signSave
          + vals(sc.pews)
          + hint('Compare HR and RR with the normal ranges for <strong>her age</strong> (H&amp;P under <strong>Provider Notes</strong>). Then add 1 point each for parent concern, chemotherapy, or ventilation if they apply. Check the PEWS order for when to notify the provider.'),
        show: worklistSteps(pid, 'form:pews'),
        done: formDone(pid, 'pews') });
    // FLACC: scenario 1 only (the 7-week-old).
    if (i === 0) CONTENT.peds.tasks.push(
      { id: `peds${n}-flacc`, pid, optional: opt, scen: n, title: `${tag}: score and chart FLACC`,
        how: 'Observe her for 1–5 minutes. ' + wl('FLACC Pain Assessment') + ' Score each category and chart comfort measures.' + signSave
          + vals(sc.flacc)
          + hint('Each category scores 0, 1, or 2 (Face, Legs, Activity, Cry, Consolability).'),
        show: worklistSteps(pid, 'form:flacc'),
        done: formDone(pid, 'flacc') });
  });
  // Peds: one scenario at a time. pedsShown = the scenario the student is on (1–3). Only that Anastasia chart
  // is on the status board; "Close Scenario N → Scenario N+1" moves on (scenario 1 is required, 2 and 3 optional).
  const pedsShown = st => Math.min(PEDS.length, Math.max(1, st.pedsShown || 1));
  const pedsVisible = (st, pid) => { const i = PEDS.indexOf(pid); return i < 0 || finished(st) || i === pedsShown(st) - 1; };
  const PRE = { name: 'Before rotation', title: 'BUBBLE-HE (in class)', room: 'Class', faculty: '' };
  const stName = sid => (STATIONS[sid] || PRE).name;
  const ALL_TASKS = Object.keys(CONTENT).flatMap(sid => CONTENT[sid].tasks.map(t => Object.assign({ sid }, t)));
  // Required tasks count toward progress and completion; optional ones (Peds scenarios 2 and 3) are recorded when done.
  const REQ_TASKS = ALL_TASKS.filter(t => !t.optional);

  /* ---------- Per-student progress (kept on this device; also in Blackboard when run as SCORM) ---------- */
  const key = () => `${C.storagePrefix}.skills.${lc((Store.session() || {}).name || 'guest')}`;
  let lmsSaved = window.LMS && LMS.available ? LMS.restore() : null;
  let lmsSent = '';
  const blank = () => ({ group: '', idx: 0, arrived: {}, left: {}, opened: {}, doneAt: {}, collapsed: false });
  function load() {
    let st;
    try { st = Object.assign(blank(), JSON.parse(localStorage.getItem(key()) || '{}')); } catch (e) { st = blank(); }
    if (lmsSaved && lmsSaved.group && !st.group) Object.assign(st, lmsSaved);   // resume on another device
    lmsSaved = null;
    return st;
  }
  function save(st) { try { localStorage.setItem(key(), JSON.stringify(st)); } catch (e) { /* storage blocked */ } }
  function reportLMS(st, done) {
    if (!(window.LMS && LMS.available)) return;
    const state = { pinOK: st.pinOK, group: st.group, idx: st.idx, arrived: st.arrived, left: st.left, opened: st.opened, doneAt: st.doneAt, started: st.started, pedsShown: st.pedsShown };
    const sig = done + JSON.stringify(state);
    if (sig === lmsSent) return;
    lmsSent = sig;
    LMS.progress(done, REQ_TASKS.length, state);
  }

  // Station rotation lock: opens at skillsUnlockTime on skillsUnlockDate (this device's clock), or with the faculty PIN.
  function unlockAt() {
    const [h, m] = String(C.skillsUnlockTime || '13:00').split(':').map(Number);
    const d = C.skillsUnlockDate ? new Date(C.skillsUnlockDate + 'T00:00:00') : new Date();
    d.setHours(h, m, 0, 0);
    return d;
  }
  const unlocked = st => !!st.pinOK || !C.skillsPin && !C.skillsUnlockDate || Date.now() >= unlockAt().getTime();
  const unlockLabel = () => { const d = unlockAt(); return `${fmtClock(String(C.skillsUnlockTime || '13:00'))}${C.skillsUnlockDate ? ' on ' + d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : ''}`; };
  const preTasks = () => ALL_TASKS.filter(t => t.sid === 'pre');
  const route = st => (ROT[st.group] || []).map(([sid, start]) => ({ sid, start, end: addMin(start, STATIONS[sid].minutes), s: STATIONS[sid], c: CONTENT[sid] }));
  const finished = st => st.group && st.idx >= route(st).length;
  const current = st => (!st.group || finished(st)) ? null : route(st)[st.idx];
  const here = st => { const cur = current(st); return cur && st.arrived[cur.sid] ? cur : null; };

  // Which tasks are open now: the current station's (Peds: the current scenario's); after the last station, anything unfinished.
  function openTasks(st) {
    if (finished(st)) return REQ_TASKS.filter(t => !st.doneAt[t.id]);
    const pre = preTasks().filter(t => !st.doneAt[t.id]);   // BUBBLE-HE stays open until it is charted
    const cur = unlocked(st) && here(st);
    if (!cur) return pre;
    let list = pre.concat(ALL_TASKS.filter(t => t.sid === cur.sid)).filter(t => !t.after || st.doneAt[t.after]).filter(t => !(t.once && st.doneAt[t.id]));   // a 'once' form (the QBL guess) locks after it is signed
    return list.filter(t => pedsVisible(st, t.pid));
  }

  function status(st) {
    let changed = false;
    // A station's "open the chart" task counts when the student opens the right chart while at that station.
    const cur = here(st);
    if (cur && App.current && (cur.c.pids || [cur.c.pid]).includes(App.current.id) && pedsVisible(st, App.current.id)) {
      const k = cur.c.pids ? `${cur.sid}:${App.current.id}` : cur.sid;
      if (!st.opened[k]) { st.opened[k] = Date.now(); changed = true; }
    }
    ALL_TASKS.forEach(t => {
      if (!st.doneAt[t.id] && t.done(st)) { st.doneAt[t.id] = Date.now(); changed = true; }
    });
    if (changed) save(st);
    return REQ_TASKS.filter(t => st.doneAt[t.id]).length;
  }

  /* ---------- Panel ---------- */
  function root() {
    let el = document.getElementById('tut-root');
    if (!el) { el = document.createElement('div'); el.id = 'tut-root'; document.body.appendChild(el); }
    return el;
  }

  function groupPicker(st) {
    return `<div class="sg-sec"><p><strong>Choose your group.</strong> Your group letter is on your skills day assignment. You will rotate through every station in your group's order.</p>
      <div class="sg-groups">${GROUPS.map(g => `<button type="button" class="sg-group ${st.pick === g ? 'sg-on' : ''}" data-pick="${g}">Group ${g}</button>`).join('')}</div>
      ${st.pick ? `<h4 class="sg-h4">Group ${esc(st.pick)} rotation</h4><ol class="sg-route">${route({ group: st.pick }).map(r => `<li><strong>${fmtClock(r.start)}</strong> ${esc(r.s.name)} — ${esc(r.s.room)}</li>`).join('')}</ol>
        <button type="button" class="btn btn-primary btn-block" data-tut="group">Start as Group ${esc(st.pick)}</button>` : ''}</div>`;
  }

  function routeStrip(st) {
    return `<ol class="sg-strip" aria-label="Your rotation">${route(st).map((r, i) => {
      const cls = i < st.idx ? 'sg-past' : i === st.idx ? 'sg-now' : 'sg-next';
      return `<li class="${cls}" title="${esc(r.s.name)} — ${fmtClock(r.start)}"><span>${i < st.idx ? '✔' : esc(r.s.name)}</span></li>`;
    }).join('')}</ol>`;
  }

  function stationHead(r, st) {
    const now = new Date(), [eh, em] = r.end.split(':').map(Number);
    const late = here(st) && (now.getHours() * 60 + now.getMinutes()) >= eh * 60 + em;
    return `<div class="sg-station"><div class="sg-st-name">${esc(r.s.name)} <span>· ${esc(r.s.title)}</span></div>
      <div class="sg-st-meta">📍 ${esc(r.s.room)}<br>👩‍🏫 ${esc(r.s.faculty)} · 🕐 ${fmtClock(r.start)}–${fmtClock(r.end)}</div>
      ${here(st) ? `<div class="sg-timer">At this station: <strong data-since="${st.arrived[r.sid]}">${fmtDur(Date.now() - st.arrived[r.sid])}</strong></div>` : ''}
      ${late ? '<div class="sg-late">⏰ Scheduled time is up — finish your entry and rotate when your instructor says.</div>' : ''}</div>`;
  }

  function taskList(st, tasks) {
    const open = tasks.filter(t => !st.doneAt[t.id]);
    const cur = open[0];
    return `<ol class="tut-list">${tasks.map(t => {
      const ok = !!st.doneAt[t.id], isCur = cur === t;
      return `<li class="${ok ? 'tut-done' : isCur ? 'tut-cur' : ''}"><div class="tut-t"><span class="tut-mark" aria-hidden="true">${ok ? '✔' : ''}</span><span>${esc(t.title)}${t.optional && !t.scen ? ' <span class="muted small">(if time allows)</span>' : ''}${finished(st) ? ` <span class="muted small">(${esc(stName(t.sid))})</span>` : ''}</span></div>
        ${isCur ? `<div class="tut-how">${t.how}</div><button type="button" class="btn btn-sm tut-show" data-show="${t.id}">👀 Show me</button>` : ''}</li>`;
    }).join('')}</ol>`;
  }

  // What the student sees at the current station: its tasks (Peds: the current scenario only) and what comes next.
  function stationView(st) {
    const r = here(st);
    if (!r) return null;
    const tasks = ALL_TASKS.filter(t => t.sid === r.sid);
    const nShown = pedsShown(st);
    const shown = r.c.pids ? tasks.filter(t => t.scen === nShown) : tasks;
    const allDone = tasks.filter(t => !t.optional).every(t => st.doneAt[t.id]);
    const scenDone = shown.every(t => st.doneAt[t.id]);
    const nextScen = r.c.pids && nShown < PEDS.length ? PEDS_SCEN[nShown] : null;
    const cur = shown.find(t => !st.doneAt[t.id]) || null;
    return { r, tasks, shown, allDone, scenDone, nShown, nextScen, cur };
  }

  function body(st) {
    const preT = preTasks(), preLeft = preT.filter(t => !st.doneAt[t.id]);
    const preHtml = `<div class="sg-go-h">Before the rotation (in class)</div><div class="sg-scene">${CONTENT.pre.scene}</div>${taskList(st, preT)}`;
    if (!unlocked(st)) {
      return `${preHtml}${preLeft.length ? '' : '<div class="sg-alldone">✔ BUBBLE-HE charted.</div>'}
        <div class="sg-lock"><div class="sg-lock-h">🔒 Station rotation opens at ${esc(unlockLabel())}</div>
          <p>Your stations, group, and rotation appear here then. If your instructor gives you the PIN, you can open it now.</p>
          <form class="sg-pin" data-tut="pin"><label>Faculty PIN <input name="pin" inputmode="numeric" autocomplete="off" maxlength="8"></label><button type="submit" class="btn btn-primary">Open</button></form>
          <div class="tut-msg bad" data-pinmsg></div></div>`;
    }
    if (!st.group) return (preLeft.length ? preHtml + '<p class="sg-note">Finish BUBBLE-HE if you have not, then choose your group.</p>' : '') + groupPicker(st);
    if (finished(st)) {
      const left = REQ_TASKS.filter(t => !st.doneAt[t.id]);
      return `${routeStrip(st)}<div class="tut-complete"><strong>Skills day complete!</strong> You finished all ${route(st).length} stations.
        ${left.length ? ` ${left.length} task${left.length > 1 ? 's were' : ' was'} not charted — finish ${left.length > 1 ? 'them' : 'it'} below only if your instructor tells you to.` : ''}
        ${window.LMS && LMS.available ? '<br>Your progress has been recorded in Blackboard.' : ''}
        <button type="button" class="btn btn-primary btn-block" data-tut="summary">View / print my grading report</button></div>
        ${left.length ? taskList(st, left) : ''}`;
    }
    const r = current(st);
    const nextR = route(st)[st.idx + 1];
    if (!here(st)) {
      return `${routeStrip(st)}<div class="sg-go"><div class="sg-go-h">${st.idx === 0 ? 'Your first station' : 'Next station'}</div>
        ${stationHead(r, st)}
        <p>${st.idx === 0 ? 'Go to this room to begin.' : 'Walk to this room now.'} Tap <strong>I'm here</strong> when you arrive — your station time starts then.</p>
        <button type="button" class="btn btn-primary btn-block" data-tut="arrive">I'm here — start ${esc(r.s.name)}</button></div>
        ${st.idx === 0 ? '<button type="button" class="tut-link" data-tut="regroup">Wrong group? Change it</button>' : ''}`;
    }
    const v = stationView(st);
    const c = r.c;
    let peds = '';
    if (c.pids) {
      const sc = PEDS_SCEN[v.nShown - 1];
      const past = PEDS_SCEN.slice(0, v.nShown - 1).map((x, i) => {
        const ts = v.tasks.filter(t => t.scen === i + 1), d = ts.filter(t => st.doneAt[t.id]).length;
        return `<div class="sg-closed">${d === ts.length ? "✔" : "◻"} Scenario ${i + 1} (${esc(x.age)}) closed · ${d} of ${ts.length} charted</div>`;
      }).join('');
      peds = `${past}<div class="sg-part"><strong>Scenario ${v.nShown} of ${PEDS.length}</strong> · Anastasia at ${esc(sc.age)} · ${esc(sc.dx)}${v.nShown > 1 ? ' <span class="muted">(if time allows)</span>' : ' <span class="muted">(required)</span>'}</div>`;
    }
    const nextLabel = nextR ? `Go to next station: ${esc(nextR.s.name)}` : 'Finish skills day';
    return `${routeStrip(st)}${stationHead(r, st)}
      <div class="sg-scene">${c.scene}</div>${peds}
      ${taskList(st, v.shown)}
      ${v.allDone ? `<div class="sg-alldone">✔ All required ${esc(r.s.name)} charting is done.${v.nextScen ? ' Move on to the next scenario if you have time.' : ''}</div>` : ''}
      ${v.nextScen ? `<button type="button" class="btn ${v.scenDone ? 'btn-primary' : ''} btn-block sg-nextbtn" data-tut="peds-next">Close Scenario ${v.nShown} → Start Scenario ${v.nShown + 1} (${esc(v.nextScen.age)})</button>` : ''}
      ${c.pids && v.nShown > 1 ? `<button type="button" class="tut-link sg-back" data-tut="peds-back">◀ Back to Scenario ${v.nShown - 1}</button>` : ''}
      <button type="button" class="btn ${v.allDone && !v.nextScen ? 'btn-primary' : ''} btn-block sg-nextbtn" data-tut="leave">${nextLabel} →</button>`;
  }

  // Phones and iPads (narrow screens, or any touch screen up to iPad landscape): the guide is a slim bar at the
  // bottom showing the current step; tapping it opens the full guide as a sheet on top of everything (forms too).
  // Computers: the guide is a side panel and forms open beside it.
  const SMALL = '(max-width: 1100px)';
  const isSmall = () => window.matchMedia && matchMedia(SMALL).matches;
  let sheetOpen = true;                 // the sheet starts open (choose a group); closes when the student goes to chart
  const openFolds = new Set();          // findings / hints the student opened (kept open across re-renders)

  function barText(st) {
    if (!unlocked(st)) { const p = preTasks().find(t => !st.doneAt[t.id]); return { k: 'In class', t: p ? p.title : `Done — stations open at ${unlockLabel()}` }; }
    if (!st.group) return { k: 'Start', t: 'Choose your group' };
    if (finished(st)) return { k: 'Done', t: 'Skills day complete — view your report' };
    const r = current(st);
    if (!here(st)) return { k: r.s.name, t: `Go to ${r.s.room}, then tap I'm here` };
    const v = stationView(st);
    if (v.cur) return { k: r.s.name, t: v.cur.title };
    if (v.nextScen) return { k: r.s.name, t: `Scenario ${v.nShown} done — tap for Scenario ${v.nShown + 1}` };
    return { k: r.s.name, t: 'All done here — tap for your next station' };
  }

  function render() {
    const el = root();
    const s = Store.session();
    if (!s) { el.innerHTML = ''; document.body.classList.remove('tut-open', 'sg-small', 'sg-sheet-open'); return; }
    const st = load();
    if (!st.started) { st.started = Date.now(); save(st); }
    if (st.group && s.group !== st.group) { s.group = st.group; Store.setSession(s); }
    const n = status(st);
    reportLMS(st, n);
    const small = isSmall();
    lastUnl = unlocked(st);
    const r = current(st);
    const label = !st.group ? 'Choose group' : finished(st) ? 'Complete' : `${r.s.name} (${st.idx + 1}/${route(st).length})`;
    const head = closeBtn => `<div class="tut-h"><strong>🧭 ${esc(TITLE)}</strong><span class="tut-count">${st.group ? 'Group ' + esc(st.group) + ' · ' : ''}${n}/${REQ_TASKS.length}</span>${closeBtn}</div>
        <div class="tut-bar"><span style="width:${Math.round(100 * n / REQ_TASKS.length)}%"></span></div>`;
    const foot = '<div class="tut-foot"><button type="button" class="tut-link" data-tut="summary">Grading report</button><button type="button" class="tut-link" data-tut="reset">Start over</button></div>';
    document.body.classList.toggle('sg-small', small);
    if (small) {
      document.body.classList.remove('tut-open');
      document.body.classList.toggle('sg-sheet-open', sheetOpen);
      const b = barText(st);
      el.innerHTML = `<button type="button" class="sg-bar" data-tut="${sheetOpen ? 'sheet-close' : 'sheet-open'}" aria-expanded="${sheetOpen}">
          <span class="sg-bar-k">🧭 ${esc(b.k)}</span><span class="sg-bar-t">${esc(b.t)}</span><span class="sg-bar-b">${sheetOpen ? 'Close ▾' : 'Guide ▴'}</span></button>
        ${sheetOpen ? `<div class="sg-dim" data-tut="sheet-close"></div><aside class="tut sg sg-sheet" aria-label="Skills day guide">
          ${head('<button type="button" class="sg-x" data-tut="sheet-close" aria-label="Close guide">✕</button>')}${body(st)}${foot}</aside>` : ''}`;
    } else {
      document.body.classList.remove('sg-sheet-open');
      document.body.classList.toggle('tut-open', !st.collapsed);
      el.innerHTML = st.collapsed
        ? `<button type="button" class="tut-pill" data-tut="expand" aria-label="Show skills day guide">🧭 ${esc(TITLE)} · ${esc(label)}</button>`
        : `<aside class="tut sg" aria-label="Skills day guide">${head('<button type="button" class="tut-min" data-tut="collapse" aria-label="Hide guide">–</button>')}${body(st)}${foot}</aside>`;
    }
    el.querySelectorAll('details[data-k]').forEach(d => {
      const k = d.dataset.k;
      if (openFolds.has(k)) d.open = true;
      d.addEventListener('toggle', () => { if (d.open) openFolds.add(k); else openFolds.delete(k); });
    });
    bind(el, st);
  }

  function bind(el, st) {
    const on = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.addEventListener('click', fn));
    const toChart = () => { if (isSmall()) sheetOpen = false; };
    // Dialogs (report, confirmations) open under the sheet's layer, so close the sheet first.
    const closeSheet = () => { if (isSmall() && sheetOpen) { sheetOpen = false; render(); } };
    on('[data-tut="pump"]', openPump);
    el.querySelectorAll('form[data-tut="pin"]').forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      if (String(f.pin.value).trim() === String(C.skillsPin || '')) { st.pinOK = Date.now(); save(st); UI.toast('Station rotation opened.'); render(); }
      else { el.querySelector('[data-pinmsg]').textContent = 'That PIN is not right. Ask your instructor.'; f.pin.value = ''; }
    }));
    on('[data-tut="sheet-open"]', () => { sheetOpen = true; render(); });
    on('[data-tut="sheet-close"]', () => { sheetOpen = false; render(); });
    const toScen = n => {
      st.pedsShown = n; save(st); toChart();
      UI.toast(`Scenario ${n}: Anastasia at ${PEDS_SCEN[n - 1].age} is now on the status board.`);
      location.hash = '#/census'; App.render();
    };
    on('[data-tut="peds-next"]', () => {
      const v = stationView(st);
      if (v.scenDone) return toScen(v.nShown + 1);
      closeSheet();
      UI.confirm(`Close Scenario ${v.nShown}?`, `Scenario ${v.nShown} is not fully charted. ${v.nShown === 1 ? 'Scenario 1 is required — unfinished tasks will show as not done on your report. ' : ''}You can come back to it with “Back to Scenario ${v.nShown}”.`, () => toScen(v.nShown + 1), `Go to Scenario ${v.nShown + 1}`);
    });
    on('[data-tut="peds-back"]', () => toScen(pedsShown(st) - 1));
    on('[data-tut="collapse"]', () => { st.collapsed = true; save(st); render(); });
    on('[data-tut="expand"]', () => { st.collapsed = false; save(st); render(); });
    on('[data-tut="summary"]', () => { closeSheet(); summary(); });
    on('[data-pick]', e => { st.pick = e.currentTarget.dataset.pick; save(st); render(); });
    on('[data-tut="group"]', () => {
      st.group = st.pick; delete st.pick; st.idx = 0; save(st);
      const s = Store.session(); s.group = st.group; Store.setSession(s);
      App.render();
    });
    on('[data-tut="regroup"]', () => { st.pick = st.group; st.group = ''; save(st); App.render(); });
    on('[data-tut="arrive"]', () => {
      const r = current(st); st.arrived[r.sid] = Date.now(); save(st);
      // Start the chart clock fresh for this station, so scheduled doses (the cefazolin) are due now, not late
      // because the chart was first opened at an earlier station. Charting already saved keeps its times.
      (r.c.pids || [r.c.pid]).forEach(pid => Store.restartScenario(pid));
      toChart();
      UI.toast(`Welcome to ${r.s.name}. Your next step is in the guide bar.`);
      location.hash = '#/census'; App.render();
    });
    on('[data-tut="leave"]', () => {
      const r = current(st);
      const missing = REQ_TASKS.filter(t => t.sid === r.sid && !st.doneAt[t.id]);
      const go = () => { st.left[r.sid] = Date.now(); st.idx += 1; save(st); sheetOpen = true; location.hash = '#/census'; App.render(); };
      if (!missing.length) return go();
      closeSheet();
      UI.confirm('Leave this station?', `You have not charted: ${missing.map(t => t.title).join('; ')}. Leave ${r.s.name} anyway? These will show as not done on your report.`, go, 'Leave Station');
    });
    on('[data-tut="reset"]', () => closeSheet() || UI.confirm('Start Over', 'Erase all of your practice charting on the Romanoff charts, your group, and your station times, and start over?', () => {
      ALL_PIDS.forEach(pid => { Store.saveDoc(pid, {}); Store.restartScenario(pid); });
      try { localStorage.removeItem(key()); } catch (e) { /* ignore */ }
      lmsSaved = null; lmsSent = ''; sheetOpen = true;
      if (window.LMS && LMS.available) LMS.progress(0, REQ_TASKS.length, {});
      location.hash = '#/census';
      App.render();
    }, 'Start Over'));
    on('[data-show]', e => {
      e.stopPropagation();
      const t = ALL_TASKS.find(x => x.id === e.currentTarget.dataset.show);
      if (isSmall()) { sheetOpen = false; render(); }
      showMe(t);
    });
  }
  // Rotating an iPad or resizing a window switches between the bar and the side panel.
  let rz = 0;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Store.session() && isSmall() !== document.body.classList.contains('sg-small')) render(); }, 150); });

  function showMe(t) {
    const visible = el => el.offsetParent !== null || el.getClientRects().length > 0;
    let els = [];
    for (const step of t.show) {
      if (step.when && !step.when()) continue;
      els = (step.find ? step.find() : Array.from(document.querySelectorAll(step.sel))).filter(Boolean).filter(visible);
      if (els.length) break;
    }
    if (!els.length) { UI.toast('Read the step above for where to start. Return To takes you back to the status board.', 'info'); return; }
    els.forEach(x => x.classList.add('tut-glow'));
    els[0].scrollIntoView({ block: 'center' });
    setTimeout(() => els.forEach(x => x.classList.remove('tut-glow')), 4500);
  }

  // Station timer: update the minutes in place (a full re-render could interrupt typing).
  let lastUnl = null;
  setInterval(() => {
    document.querySelectorAll('#tut-root [data-since]').forEach(x => { x.textContent = fmtDur(Date.now() - Number(x.dataset.since)); });
    // At 1:00 PM the lock opens by itself: redraw the guide (the chart itself is not touched).
    if (Store.session() && lastUnl === false && unlocked(load())) render();
  }, 15000);

  /* ---------- Worklist: only the current station's documentation ---------- */
  function worklistFilter(p, it) {
    const st = load();
    status(st);   // a form just signed counts at once (the QBL guess locks as soon as it is saved)
    const allowed = openTasks(st).filter(t => t.pid === p.id).flatMap(t => (CONTENT[t.sid].keys || {})[t.id] || []);
    return allowed.includes(it.key);
  }

  /* ---------- Practice labels on the MAR (tap = scan): wristband plus this step's medication ---------- */
  function practiceLabels(app) {
    const bar = app.querySelector('.mg-scanbar');
    if (!bar || !App.current) return;
    const p = App.current;
    const st = load();
    const medIds = openTasks(st).filter(t => t.pid === p.id).flatMap(t => (CONTENT[t.sid].labels || {})[t.id] || []);
    const labels = [{ code: String(p.mrn), text: `Wristband — ${p.name.last.toUpperCase()}, ${p.name.first}`, cls: 'tut-wrist' }];
    p.meds.filter(m => m.status === 'Active' && medIds.includes(m.id)).forEach(m => labels.push({ code: Model.barcodeFor(m), med: m.id, text: `${m.name} ${m.dose} — pharmacy label` }));
    bar.insertAdjacentHTML('afterend', `<div class="tut-labels" role="group" aria-label="Practice labels">
      <div class="tut-labels-h">🏷 Practice labels — tap to scan. <strong>No camera needed.</strong> Wristband first, then the medication.</div>
      ${labels.map(l => `<button type="button" class="tut-label ${l.cls || ''}" data-code="${esc(l.code)}" ${l.med ? `data-med="${esc(l.med)}"` : ''}><span class="tut-bars" aria-hidden="true"></span>${esc(l.text)}</button>`).join('')}
      ${labels.length === 1 ? '<div class="muted small">No medication is given at this step of the skills day.</div>' : ''}</div>`);
    app.querySelectorAll('.tut-label').forEach(b => b.addEventListener('click', () => Views.mar.scan(Model.get(p.id), b.dataset.code)));
  }

  /* ---------- Grading report (printable) — recording only, no scoring ---------- */
  function evidence() {
    const fields = (data, labels) => Object.entries(labels).map(([k, label]) =>
      '<div><strong>' + esc(label) + ':</strong> ' + esc(String(data[k] != null ? data[k] : '').trim() ? String(data[k]) : 'No entry') + '</div>').join('');
    const section = (title, entries, bodyFn) => '<h4>' + esc(title) + '</h4>' + (entries.length ? entries.map(e =>
      '<article class="sg-ev"><strong>Chart time ' + esc(U.fmtDT(e.time)) + ' · charted ' + esc(fmtTS(e.recorded)) + '</strong>' + bodyFn(e.data) + '</article>').join('') : '<p>No saved entry for this student on this device.</p>');
    const form = (pid, id, title) => section(title, own(pid, 'assess').filter(e => e.data.formId === id), d => Views.assess.detail(PT(pid), window.ASSESSMENT_FORMS[id], d));
    const mar = (id, title) => section(title, own(MOM, 'mar').filter(e => e.data.medId === id), d => fields(d, { action: 'Action', dose: 'Dose', route: 'Route', rate: 'Rate', site: 'Site', comment: 'Comment' })
      + (d.scan ? `<div><strong>Scan:</strong> patient ${esc(d.scan.patient || '—')}, medication ${esc(d.scan.med || '—')}</div>` : ''));
    // Guess vs weighed, per pad (latest entry of each).
    const qblCompare = () => {
      const est = own(MOM, 'assess').filter(e => e.data.formId === 'qbl-est').pop(), wt = own(MOM, 'assess').filter(e => e.data.formId === 'qbl').pop();
      if (!est && !wt) return '';
      const v = (e, k) => { const x = e && e.data.values ? e.data.values[k] : e && e.data[k]; return x == null || x === '' ? '—' : esc(String(x)); };
      const rows = ['a', 'b'].map(p => `<tr><td>Pad ${p.toUpperCase()}</td><td>${v(est, 'p' + p + '.est')}</td><td>${v(wt, 'p' + p + '.ml')}</td></tr>`).join('')
        + `<tr><th>Total</th><th>${v(est, 'tot.est')}</th><th>${v(wt, 'tot.cumulative')}</th></tr>`;
      return `<h4>Guess vs weighed (mL)</h4><table class="grid"><thead><tr><th>Pad</th><th>Guess</th><th>Weighed</th></tr></thead><tbody>${rows}</tbody></table>`;
    };
    return '<h3>Before the rotation (in class)</h3>' + form(MOM, 'bubble-he', 'Postpartum assessment (BUBBLE-HE)')
      + '<h3>IV station</h3>' + form(MOM, 'iv-insert', 'Peripheral IV (22 gauge) insertion') + mar('l2-lr', 'Lactated Ringer\'s (MAR)') + mar('l2-cefazolin', 'Cefazolin 2 g IVPB (MAR)') 
      + '<h3>Surgical station</h3>' + form(MOM, 'preop-checklist', 'Pre-operative checklist')
      + '<h3>Foley station</h3>' + form(MOM, 'foley-insert', 'Urinary catheter insertion')
      + section('Intake & Output', own(MOM, 'io'), d => fields(d, { kind: 'Type', cat: 'Category', amt: 'Amount (mL)', desc: 'Description' }))
      + '<h3>OB station</h3>' + form(MOM, 'qbl-est', 'QBL estimate (guess, before weighing)') + form(MOM, 'qbl', 'QBL weighed (pads A and B)') + qblCompare()
      + '<h3>Peds station</h3>' + PEDS_SCEN.map((sc, i) => `<h4>Scenario ${i + 1}: Anastasia at ${esc(sc.age)} (MRN ${esc(PT(PEDS[i]).mrn)})${i ? ' — if time allowed' : ''}</h4>`
        + form(PEDS[i], 'pews', 'PEWS') + form(PEDS[i], 'flacc', 'FLACC')).join('');
  }

  function summary() {
    const s = Store.session() || {};
    const st = load();
    const n = status(st);
    const r = route(st);
    const stRows = r.map((x, i) => {
      const a = st.arrived[x.sid], l = st.left[x.sid];
      const tasks = REQ_TASKS.filter(t => t.sid === x.sid);
      return `<tr><td>${i + 1}</td><td>${esc(x.s.name)}</td><td>${esc(x.s.room)}</td><td>${fmtClock(x.start)}–${fmtClock(x.end)}</td><td>${fmtTS(a)}</td><td>${fmtTS(l)}</td><td>${a && l ? esc(fmtDur(l - a)) : a ? 'In progress' : '—'}</td><td>${tasks.filter(t => st.doneAt[t.id]).length} of ${tasks.length}</td></tr>`;
    }).join('');
    const taskRows = preTasks().concat(r.flatMap(x => ALL_TASKS.filter(t => t.sid === x.sid))).map(t => {
      const a = st.arrived[t.sid], d = st.doneAt[t.id];
      return `<tr><td>${d ? '✔' : '—'}</td><td>${esc(stName(t.sid))}</td><td>${esc(t.title)}${t.optional ? ' (if time allowed)' : ''}</td><td>${d ? esc(fmtTS(d)) : t.optional ? 'Not done (optional)' : 'Not done'}</td><td>${d && a ? esc(fmtDur(d - a)) : '—'}</td></tr>`;
    }).join('');
    const html = `<h2 style="margin:0 0 4px">${esc(TITLE)} — ${finished(st) ? 'Completed' : 'Progress'}</h2>
      <p style="margin:0 0 10px">${esc(C.hospitalName)} · Practice patients: ${esc(ptName(MOM))} (MRN ${esc(PT(MOM).mrn)}) and ${esc(ptName(PEDS[0]))} at three ages (Peds scenarios)</p>
      <p><strong>Student:</strong> ${esc(s.name || '')}${s.cred ? ', ' + esc(s.cred) : ''} · <strong>Group:</strong> ${esc(st.group || 'not chosen')}<br>
        <strong>Printed:</strong> ${esc(new Date().toLocaleString('en-US'))}<br><strong>Required tasks charted:</strong> ${n} of ${REQ_TASKS.length} · <strong>Extra Peds scenario tasks:</strong> ${ALL_TASKS.filter(t => t.optional && st.doneAt[t.id]).length} of ${ALL_TASKS.filter(t => t.optional).length}</p>
      <h3>Stations</h3>
      <table class="grid"><thead><tr><th>#</th><th>Station</th><th>Room</th><th>Scheduled</th><th>Arrived</th><th>Left</th><th>Time at station</th><th>Tasks</th></tr></thead><tbody>${stRows || '<tr><td colspan="8">No group chosen yet.</td></tr>'}</tbody></table>
      <h3>Tasks</h3>
      <table class="grid"><thead><tr><th></th><th>Station</th><th>Task</th><th>Charted at</th><th>After arriving</th></tr></thead><tbody>${taskRows}</tbody></table>
      <h2>Student documentation for grading</h2><p class="muted">Everything below was entered by the student. Compare it with the Level 2 Skills Day answer key.</p>${evidence()}`;
    UI.modal({
      title: 'Skills Day Grading Report', wide: true, body: `<div class="tut-summary">${html}</div>`,
      buttons: [{ label: 'Close' }, { label: 'Print / Save PDF', cls: 'btn-primary', onClick: () => {
        const w = window.open('', '_blank');
        if (!w) { window.print(); return false; }
        w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(TITLE)} — ${esc(s.name || '')}</title><style>body{font:14px Arial,sans-serif;margin:32px;color:#111}table{border-collapse:collapse;width:100%;margin-bottom:12px}th,td{border:1px solid #999;padding:6px 8px;text-align:left}th{background:#eee}h3{margin:18px 0 6px;border-bottom:2px solid #333}h4{margin:12px 0 4px}article{margin-bottom:10px;white-space:pre-wrap;overflow-wrap:anywhere}.detail-row{margin:2px 0}</style></head><body>${html}</body></html>`);
        w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
        return false;
      } }]
    });
  }

  window.Tutorial = {
    afterRender(app) {
      const nameIn = !Store.session() && app.querySelector('.login-card input[name="name"]');
      if (nameIn && !nameIn.value && window.LMS && LMS.available) nameIn.value = LMS.studentName();
      if (/^#\/patient\/[^/]+\/mar/.test(location.hash)) practiceLabels(app);
      render();
    },
    worklistFilter,
    // Status board: hide Peds scenario 2 and 3 charts until the student continues to them.
    censusFilter: p => !Store.session() || pedsVisible(load(), p.id),
    tasks: ALL_TASKS
  };
})();
