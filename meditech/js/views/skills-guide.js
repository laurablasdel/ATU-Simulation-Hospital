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
  const vals = items => '<div class="tut-vals">' + items.map(i => `<div>• ${i}</div>`).join('') + '</div>';
  const hint = text => `<details class="sg-hint"><summary>💡 Hint</summary><div>${text}</div></details>`;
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
    how: `On the <strong>PCS Status Board</strong>, find <strong>${esc(ptName(pid))}</strong> — MRN <strong>${esc(PT(pid).mrn)}</strong>, DOB <strong>${esc(U.fmtDOB(PT(pid).dob))}</strong> — and double-click the row (or select it, then <strong>Open Chart</strong>).${extra || ''}`
      + hint('There is <strong>more than one Romanoff</strong> on the board (Natasha, and Anastasia). Always match two identifiers (name + MRN or date of birth) before you chart.'),
    show: [{ sel: ROW(pid) }, { sel: HOME }],
    done: st => !!(st.opened || {})[tid ? `${sid}:${pid}` : sid]
  });

  /* ---------- Station content ---------- */
  const CONTENT = {
    iv: {
      pid: MOM,
      scene: '<strong>Before surgery, Labor &amp; Delivery.</strong> Natasha Romanoff, 34, is NPO for her scheduled cesarean birth. She has a <strong>20 gauge IV in her left forearm</strong> from admission (saline locked). <strong>Part 1:</strong> hang her maintenance fluid on that IV and give her pre-op antibiotic as an IV piggyback. <strong>Part 2:</strong> start the second, 18 gauge IV anesthesia ordered.<br><strong>Practice bags:</strong> both bags are <strong>250 mL and unlabeled</strong>. The <strong>practice labels on the MAR</strong> tell you which bag is which — scan them before you hang each bag.',
      keys: { 'iv-insert': ['form:iv-insert'] },
      labels: { 'iv-lr': ['l2-lr'], 'iv-ivpb': ['l2-cefazolin'] },
      parts: [
        { label: 'Part 1 of 2: IV fluids and IVPB', room: 'Dean 205', tasks: ['iv-open', 'iv-lr', 'iv-ivpb'] },
        { label: 'Part 2 of 2: IV start', room: 'Dean 220 (Skills Lab)', tasks: ['iv-insert'] }
      ],
      tasks: [
        openTask('iv', MOM),
        { id: 'iv-lr', pid: MOM, title: 'Hang the lactated Ringer\'s on the MAR',
          how: 'Select <strong>Document ▾ → Mar</strong>. Tap the <strong>wristband</strong> practice label first, then the <strong>lactated Ringer\'s</strong> label. Choose <strong>Started / hung</strong>, confirm the ordered rate, choose the site of her <strong>existing IV</strong>, then <strong>Save</strong> and <strong>Document</strong>.'
            + '<br>Then program the LR on the practice pump. Keep the pump tab open — you will use it again for the piggyback.'
            + pumpBtn('Open the IV pump')
            + hint('The rate is in the order (250 mL bag at 125 mL/hr). Her 20 gauge IV is in the <strong>left forearm</strong> (see the Nursing Admission Note under <strong>Provider Notes</strong>). This is the primary (main) line that the piggyback will run into. The bag has no label — the LR practice label on the MAR is how you identify it. On the pump, the pump’s own checklist walks you through each key.'),
          show: marSteps(MOM, '.tut-label[data-med="l2-lr"]'),
          done: () => own(MOM, 'mar').some(e => e.data.medId === 'l2-lr' && /Started/.test(e.data.action || '')) },
        { id: 'iv-ivpb', pid: MOM, title: 'Give the cefazolin IVPB on the MAR',
          how: 'On the <strong>MAR</strong>, read the cefazolin order and its instructions. Program the piggyback on the practice pump (<strong>SECONDARY</strong>), then come back. Tap the <strong>wristband</strong>, then the <strong>cefazolin</strong> pharmacy label. Chart the dose you gave, the route, and the IV site. Select <strong>Save</strong>, review, then <strong>Document</strong>.'
            + pumpBtn('Back to the IV pump')
            + hint('The piggyback runs into the LR line, so the site is the same IV. Read the order instructions: the bag volume and how long it runs. What pump rate (mL/hr) do you set? Put the volume, time, and rate in the <strong>Comment</strong>. Hang the piggyback higher than the primary bag. Rights of medication administration: right patient, drug, dose, route, time — and right documentation.'),
          show: marSteps(MOM, '.tut-label[data-med="l2-cefazolin"]'),
          done: () => own(MOM, 'mar').some(e => e.data.medId === 'l2-cefazolin' && e.data.action === 'Given') },
        { id: 'iv-insert', pid: MOM, title: 'Start the second IV and document it',
          how: 'Start the 18 gauge IV at the station. Then select <strong>Document</strong> (the Worklist), check <strong>Peripheral IV Insertion</strong>, select <strong>Document</strong>, and chart what you did:'
            + vals(['Indication, device, gauge, and site', 'Number of attempts and who inserted it (you, SN)', 'Skin prep, blood return, flush, and patency', 'Site assessment and dressing — was it labeled?', 'How the patient tolerated it'])
            + 'Then select <strong>Sign &amp; Save</strong>.'
            + hint('Check the order for the gauge anesthesia asked for. Her left forearm already has the 20 gauge IV — chart the site where you actually placed this one.'),
          show: worklistSteps(MOM, 'form:iv-insert'),
          done: formDone(MOM, 'iv-insert') }
      ]
    },
    surg: {
      pid: MOM,
      scene: '<strong>Before surgery, Labor &amp; Delivery.</strong> The OR has called for Natasha. Complete her pre-operative checklist before she leaves the unit.',
      keys: { 'surg-check': ['form:preop-checklist'] },
      tasks: [
        openTask('surg', MOM),
        { id: 'surg-check', pid: MOM, title: 'Complete the Pre-Operative Checklist',
          how: 'On the Worklist, check <strong>Pre-Operative Checklist</strong>, select <strong>Document</strong>, and complete every section. Look up what the chart already has; use these facts from the bedside:'
            + vals(['She says she last ate <strong>dinner at 1900</strong> last night and had <strong>water at 2330</strong>.',
                    'She removed her <strong>earrings and a hair clip</strong>; they are bagged and labeled for her mother. She wore <strong>glasses</strong> (no contacts), no dentures, no nail polish.',
                    'She did her <strong>CHG wipes at 0600</strong> and is in a hospital gown.',
                    'Pre-op vital signs now: T <strong>98.4 °F</strong>, HR <strong>88</strong>, RR <strong>16</strong>, BP <strong>122/76</strong>, SpO₂ <strong>99%</strong> room air, FHR <strong>145</strong>, pain <strong>0</strong>.',
                    'Her mother is caring for Anastasia at home; she will come to the L&amp;D waiting room after surgery.'])
            + 'Then select <strong>Sign &amp; Save</strong>.'
            + hint('Consents are under <strong>Other Clinical → Documents</strong>. Labs are under <strong>Diagnostics</strong>. Her IV access is in the Nursing Admission Note and on the Worklist. Allergies are in the side panel — what precaution does her allergy need in the OR? The antibiotic time is on the <strong>MAR</strong> (if you have not been to the IV station yet, chart what the MAR shows).'),
          show: worklistSteps(MOM, 'form:preop-checklist'),
          done: formDone(MOM, 'preop-checklist') }
      ]
    },
    foley: {
      pid: MOM,
      scene: '<strong>Before surgery, Labor &amp; Delivery.</strong> Insert Natasha\'s indwelling urinary catheter before surgery, as ordered. Remember her allergies.',
      keys: { 'fol-form': ['form:foley-insert'], 'fol-io': ['io'] },
      tasks: [
        openTask('foley', MOM),
        { id: 'fol-form', pid: MOM, title: 'Document the Foley insertion',
          how: 'Insert the catheter at the station. Then, on the Worklist, check <strong>Indwelling Urinary Catheter Insertion</strong>, select <strong>Document</strong>, and chart what you did. Bedside facts:'
            + vals(['Urine returned: <strong>150 mL</strong>, <strong>pale yellow</strong>, <strong>clear</strong>.', 'She tolerated the procedure with mild discomfort; you explained each step.'])
            + 'Then select <strong>Sign &amp; Save</strong>.'
            + hint('Which catheter type is safe with her allergy? Chart the size and balloon volume printed on the kit you used, and where you secured the catheter.'),
          show: worklistSteps(MOM, 'form:foley-insert'),
          done: formDone(MOM, 'foley-insert') },
        { id: 'fol-io', pid: MOM, title: 'Chart the urine on Intake & Output',
          how: 'On the Worklist, check <strong>Intake and Output Measurement</strong> and select <strong>Document</strong> (or open <strong>Flowsheets → Intake &amp; Output</strong>). Enter the urine returned as an <strong>Output</strong> in the correct category, with a description. Select <strong>Save Entry</strong>.'
            + hint('Choose the output category that matches how the urine was collected.'),
          show: [{ sel: '.io-form button[type="submit"]', when: () => /\/io$/.test(location.hash) }].concat(worklistSteps(MOM, 'io')),
          done: () => own(MOM, 'io').some(e => e.data.kind === 'out' && /Foley/i.test(e.data.cat || '')) }
      ]
    },
    ob: {
      pid: MOM,
      scene: '<strong>Recovery — 1 hour after birth.</strong> Natasha had her cesarean birth an hour ago; her baby girl is healthy and skin-to-skin. Do her postpartum assessment (<strong>BUBBLE-HE</strong>). The OR team saved her soiled pads, labeled <strong>A–D</strong>: weigh them for her QBL.',
      keys: { 'ob-bubble': ['form:bubble-he'], 'ob-qbl': ['form:qbl'] },
      tasks: [
        openTask('ob', MOM),
        { id: 'ob-bubble', pid: MOM, title: 'Chart the BUBBLE-HE assessment',
          how: 'Assess her on the manikin, using your BUBBLE-HE reference sheet. Then, on the Worklist, check <strong>Postpartum Assessment (BUBBLE-HE)</strong>, select <strong>Document</strong>, and chart every letter. If the station cannot show a finding, use these:'
            + vals(['<strong>B</strong>reasts: soft; nipples intact and everted; no tenderness; baby went to breast once',
                    '<strong>U</strong>terus: firm, <strong>at the umbilicus</strong>, midline; no massage needed',
                    '<strong>B</strong>ladder: Foley draining clear yellow urine',
                    '<strong>B</strong>owel: bowel sounds hypoactive; no flatus yet',
                    '<strong>L</strong>ochia: dark red, a <strong>6 cm</strong> stain on the pad in 15 minutes, no clots, normal odor',
                    '<strong>E</strong>: low transverse incision under a dressing that is clean, dry, and intact; no redness, swelling, bruising, or drainage around it',
                    '<strong>H</strong>: no calf pain, redness, warmth, or swelling; SCDs on; no hemorrhoids',
                    '<strong>E</strong>motional: tearful and happy, holding her baby skin-to-skin; her mother is at the bedside'])
            + 'Then select <strong>Sign &amp; Save</strong>.'
            + hint('After a cesarean, the <strong>E</strong> is the incision: check it with <strong>REEDA</strong> (redness, edema, ecchymosis, discharge, approximation). Support the lower uterine segment with one hand while you palpate the fundus with the other. Fundal height is charted in fingerbreadths (cm) above or below the umbilicus.'),
          show: worklistSteps(MOM, 'form:bubble-he'),
          done: formDone(MOM, 'bubble-he') },
        { id: 'ob-qbl', pid: MOM, title: 'Weigh pads A–D and chart the QBL',
          how: 'Weigh each soiled pad (A, B, C, D) at the station, and get its clean (dry) weight. On the Worklist, check <strong>Quantitative Blood Loss (QBL)</strong>, select <strong>Document</strong>, and enter each pad, the cumulative QBL, and your action. Then select <strong>Sign &amp; Save</strong>.'
            + hint('Soiled weight − clean (dry) weight = blood loss, and <strong>1 g = 1 mL</strong>. Add pads A–D for the cumulative QBL. Check her order: at what cumulative QBL do you call the provider?'),
          show: worklistSteps(MOM, 'form:qbl'),
          done: formDone(MOM, 'qbl') }
      ]
    },
    peds: {
      pid: PEDS[0], pids: PEDS,
      scene: '<strong>Pediatrics — Anastasia Romanoff through the years.</strong> Natasha\'s adopted daughter has a chart for each scenario, and she is older in each one. Start with <strong>Scenario 1</strong> (required). If you have time, tap <strong>Continue</strong> and the next scenario’s chart appears on the status board (<strong>up to 3</strong>).',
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
    const tag = `Scenario ${n} (${sc.age})`;
    CONTENT.peds.keys[`peds${n}-pews`] = ['form:pews'];
    CONTENT.peds.keys[`peds${n}-flacc`] = ['form:flacc'];
    CONTENT.peds.tasks.push(
      Object.assign(openTask('peds', pid, ` This is <strong>Scenario ${n}</strong>: Anastasia at <strong>${sc.age}</strong>, ${sc.dx}.`, `peds${n}-open`), { title: `${tag}: open her chart`, optional: opt }),
      { id: `peds${n}-pews`, pid, optional: opt, title: `${tag}: score and chart her PEWS`,
        how: `On the Worklist, check <strong>Pediatric Early Warning Score (PEWS)</strong>, select <strong>Document</strong>, and pick the description that fits in each category. Bedside findings:`
          + vals(sc.pews)
          + 'Chart what you would do next in <strong>Action taken</strong>, then select <strong>Sign &amp; Save</strong>.'
          + hint('Compare her heart rate and respiratory rate with the normal ranges for <strong>her age</strong> (in the H&amp;P under <strong>Provider Notes</strong>). Score the highest description that fits in each category. Then check the PEWS order for when to notify the provider.'),
        show: worklistSteps(pid, 'form:pews'),
        done: formDone(pid, 'pews') },
      { id: `peds${n}-flacc`, pid, optional: opt, title: `${tag}: score and chart her FLACC`,
        how: `Observe her for 1–5 minutes. On the Worklist, check <strong>FLACC Pain Assessment</strong>, select <strong>Document</strong>, and score each category. Bedside findings:`
          + vals(sc.flacc)
          + 'Chart your comfort measures, then select <strong>Sign &amp; Save</strong>.'
          + hint('Each FLACC category scores 0, 1, or 2 (Face, Legs, Activity, Cry, Consolability).'),
        show: worklistSteps(pid, 'form:flacc'),
        done: formDone(pid, 'flacc') });
  });
  // Peds charts are revealed one at a time: scenario 1 is always on the status board; the student taps
  // "Continue to Scenario 2 / 3" to add the next one. pedsShown = how many Peds charts this student can see.
  const pedsShown = st => Math.min(PEDS.length, Math.max(1, st.pedsShown || 1));
  const pedsVisible = (st, pid) => { const i = PEDS.indexOf(pid); return i < 0 || i < pedsShown(st); };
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
    const state = { group: st.group, idx: st.idx, arrived: st.arrived, left: st.left, opened: st.opened, doneAt: st.doneAt, started: st.started, pedsShown: st.pedsShown };
    const sig = done + JSON.stringify(state);
    if (sig === lmsSent) return;
    lmsSent = sig;
    LMS.progress(done, REQ_TASKS.length, state);
  }

  const route = st => (ROT[st.group] || []).map(([sid, start]) => ({ sid, start, end: addMin(start, STATIONS[sid].minutes), s: STATIONS[sid], c: CONTENT[sid] }));
  const finished = st => st.group && st.idx >= route(st).length;
  const current = st => (!st.group || finished(st)) ? null : route(st)[st.idx];
  const here = st => { const cur = current(st); return cur && st.arrived[cur.sid] ? cur : null; };
  const ivPart = st => (st.doneAt['iv-ivpb'] ? 1 : 0);

  // Which tasks are open now: the current station's (and for IV, the current part's); after the last station, anything unfinished.
  function openTasks(st) {
    if (finished(st)) return REQ_TASKS.filter(t => !st.doneAt[t.id]);
    const cur = here(st);
    if (!cur) return [];
    let list = ALL_TASKS.filter(t => t.sid === cur.sid);
    if (cur.c.parts) { const ids = cur.c.parts[ivPart(st)].tasks; list = list.filter(t => ids.includes(t.id)); }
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

  function taskList(st, tasks, showAll) {
    const open = tasks.filter(t => !st.doneAt[t.id]);
    const cur = open[0];
    return `<ol class="tut-list">${(showAll ? tasks : tasks).map(t => {
      const ok = !!st.doneAt[t.id], isCur = cur === t;
      return `<li class="${ok ? 'tut-done' : isCur ? 'tut-cur' : ''}"><div class="tut-t"><span class="tut-mark" aria-hidden="true">${ok ? '✔' : ''}</span>${esc(t.title)}${t.optional ? ' <span class="muted small">(if time allows)</span>' : ''}${finished(st) ? ` <span class="muted small">(${esc(STATIONS[t.sid].name)})</span>` : ''}</div>
        ${isCur ? `<div class="tut-how">${t.how}</div><button type="button" class="btn btn-sm tut-show" data-show="${t.id}">👀 Show me</button>` : ''}</li>`;
    }).join('')}</ol>`;
  }

  function body(st) {
    if (!st.group) return groupPicker(st);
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
    const c = r.c;
    const tasks = ALL_TASKS.filter(t => t.sid === r.sid);
    let partHtml = '';
    let shown = tasks;
    if (c.parts) {
      const pi = ivPart(st), part = c.parts[pi];
      shown = tasks.filter(t => part.tasks.includes(t.id));
      partHtml = `<div class="sg-part"><strong>${esc(part.label)}</strong> · 📍 ${esc(part.room)} · ${esc(part.faculty || r.s.faculty)}</div>`
        + (pi === 1 ? `<div class="sg-moved">✔ Part 1 (IV fluids and IVPB) charted. <strong>Walk to ${esc(part.room)}</strong> for the IV start.</div>` : '');
    }
    if (c.pids) shown = shown.filter(t => pedsVisible(st, t.pid));
    const allDone = tasks.filter(t => !t.optional).every(t => st.doneAt[t.id]);
    // Peds: once the newest scenario is charted, offer the next one.
    const nShown = pedsShown(st), lastPid = PEDS[nShown - 1];
    const nextScen = c.pids && nShown < PEDS.length && shown.filter(t => t.pid === lastPid).every(t => st.doneAt[t.id]) ? PEDS_SCEN[nShown] : null;
    const moreOpt = allDone && !nextScen && shown.some(t => t.optional && !st.doneAt[t.id]);
    const nextLabel = nextR ? `Go to next station: ${esc(nextR.s.name)}` : 'Finish skills day';
    return `${routeStrip(st)}${stationHead(r, st)}
      <div class="sg-scene">${c.scene}</div>${partHtml}
      ${taskList(st, shown)}
      ${allDone ? `<div class="sg-alldone">✔ All required ${esc(r.s.name)} charting is done.${nextScen ? ' If you have time, continue to the next scenario.' : moreOpt ? ' Finish this scenario if you have time.' : ''}</div>` : ''}
      ${nextScen ? `<button type="button" class="btn btn-primary btn-block" data-tut="peds-next">Continue to Scenario ${nShown + 1}: Anastasia at ${esc(nextScen.age)} →</button>` : ''}
      <button type="button" class="btn ${allDone ? 'btn-primary' : ''} btn-block sg-nextbtn" data-tut="leave">${nextLabel} →</button>`;
  }

  function render() {
    const el = root();
    const s = Store.session();
    if (!s) { el.innerHTML = ''; document.body.classList.remove('tut-open'); return; }
    const st = load();
    if (!st.started) { st.started = Date.now(); save(st); }
    if (st.group && s.group !== st.group) { s.group = st.group; Store.setSession(s); }
    const n = status(st);
    reportLMS(st, n);
    document.body.classList.toggle('tut-open', !st.collapsed);
    const r = current(st);
    const label = !st.group ? 'Choose group' : finished(st) ? 'Complete' : `${r.s.name} (${st.idx + 1}/${route(st).length})`;
    if (st.collapsed) {
      el.innerHTML = `<button type="button" class="tut-pill" data-tut="expand" aria-label="Show skills day guide">🧭 ${esc(TITLE)} · ${esc(label)}</button>`;
    } else {
      el.innerHTML = `<aside class="tut sg" aria-label="Skills day guide">
        <div class="tut-h"><strong>🧭 ${esc(TITLE)}</strong><span class="tut-count">${st.group ? 'Group ' + esc(st.group) + ' · ' : ''}${n}/${REQ_TASKS.length}</span>
          <button type="button" class="tut-min" data-tut="collapse" aria-label="Hide guide">–</button></div>
        <div class="tut-bar"><span style="width:${Math.round(100 * n / REQ_TASKS.length)}%"></span></div>
        ${body(st)}
        <div class="tut-foot"><button type="button" class="tut-link" data-tut="summary">Grading report</button><button type="button" class="tut-link" data-tut="reset">Start over</button></div>
      </aside>`;
    }
    bind(el, st);
  }

  function bind(el, st) {
    const on = (sel, fn) => el.querySelectorAll(sel).forEach(b => b.addEventListener('click', fn));
    on('[data-tut="pump"]', openPump);
    on('[data-tut="peds-next"]', () => {
      st.pedsShown = pedsShown(st) + 1; save(st);
      UI.toast(`Scenario ${st.pedsShown}: Anastasia at ${PEDS_SCEN[st.pedsShown - 1].age} is now on the status board.`);
      location.hash = '#/census'; App.render();
    });
    on('[data-tut="collapse"]', () => { st.collapsed = true; save(st); render(); });
    on('[data-tut="expand"]', () => { st.collapsed = false; save(st); render(); });
    on('[data-tut="summary"]', () => summary());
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
      UI.toast(`Welcome to ${r.s.name}. Follow the steps in the guide.`);
      location.hash = '#/census'; App.render();
    });
    on('[data-tut="leave"]', () => {
      const r = current(st);
      const missing = REQ_TASKS.filter(t => t.sid === r.sid && !st.doneAt[t.id]);
      const go = () => { st.left[r.sid] = Date.now(); st.idx += 1; save(st); location.hash = '#/census'; App.render(); };
      if (!missing.length) return go();
      UI.confirm('Leave this station?', `You have not charted: ${missing.map(t => t.title).join('; ')}. Leave ${r.s.name} anyway? These will show as not done on your report.`, go, 'Leave Station');
    });
    on('[data-tut="reset"]', () => UI.confirm('Start Over', 'Erase all of your practice charting on the Romanoff charts, your group, and your station times, and start over?', () => {
      ALL_PIDS.forEach(pid => { Store.saveDoc(pid, {}); Store.restartScenario(pid); });
      try { localStorage.removeItem(key()); } catch (e) { /* ignore */ }
      lmsSaved = null; lmsSent = '';
      if (window.LMS && LMS.available) LMS.progress(0, REQ_TASKS.length, {});
      location.hash = '#/census';
      App.render();
    }, 'Start Over'));
    on('[data-show]', e => { e.stopPropagation(); showMe(ALL_TASKS.find(t => t.id === e.currentTarget.dataset.show)); });
  }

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
  setInterval(() => document.querySelectorAll('#tut-root [data-since]').forEach(x => { x.textContent = fmtDur(Date.now() - Number(x.dataset.since)); }), 15000);

  /* ---------- Worklist: only the current station's documentation ---------- */
  function worklistFilter(p, it) {
    const st = load();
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
      <div class="tut-labels-h">🏷 Practice labels — tap a label to scan it (wristband first)</div>
      ${labels.map(l => `<button type="button" class="tut-label ${l.cls || ''}" data-code="${esc(l.code)}" ${l.med ? `data-med="${esc(l.med)}"` : ''}><span class="tut-bars" aria-hidden="true"></span>${esc(l.text)}</button>`).join('')}
      ${labels.length === 1 ? '<div class="muted small">No medication is given at this step of the skills day.</div>' : ''}</div>`);
    app.querySelectorAll('.tut-label').forEach(b => b.addEventListener('click', () => Views.mar.scan(Model.get(p.id), b.dataset.code)));
  }

  /* ---------- Grading report (printable) — recording only, no scoring ---------- */
  function evidence() {
    const fields = (data, labels) => Object.entries(labels).map(([k, label]) =>
      '<div><strong>' + esc(label) + ':</strong> ' + esc(String(data[k] ?? '').trim() ? String(data[k]) : 'No entry') + '</div>').join('');
    const section = (title, entries, bodyFn) => '<h4>' + esc(title) + '</h4>' + (entries.length ? entries.map(e =>
      '<article class="sg-ev"><strong>Chart time ' + esc(U.fmtDT(e.time)) + ' · charted ' + esc(fmtTS(e.recorded)) + '</strong>' + bodyFn(e.data) + '</article>').join('') : '<p>No saved entry for this student on this device.</p>');
    const form = (pid, id, title) => section(title, own(pid, 'assess').filter(e => e.data.formId === id), d => Views.assess.detail(PT(pid), window.ASSESSMENT_FORMS[id], d));
    const mar = (id, title) => section(title, own(MOM, 'mar').filter(e => e.data.medId === id), d => fields(d, { action: 'Action', dose: 'Dose', route: 'Route', rate: 'Rate', site: 'Site', comment: 'Comment' })
      + (d.scan ? `<div><strong>Scan:</strong> patient ${esc(d.scan.patient || '—')}, medication ${esc(d.scan.med || '—')}</div>` : ''));
    return '<h3>IV station</h3>' + mar('l2-lr', 'Lactated Ringer\'s (MAR)') + mar('l2-cefazolin', 'Cefazolin 2 g IVPB (MAR)') + form(MOM, 'iv-insert', 'Second peripheral IV (18 gauge) insertion')
      + '<h3>Surgical station</h3>' + form(MOM, 'preop-checklist', 'Pre-operative checklist')
      + '<h3>Foley station</h3>' + form(MOM, 'foley-insert', 'Indwelling urinary catheter insertion')
      + section('Intake & Output', own(MOM, 'io'), d => fields(d, { kind: 'Type', cat: 'Category', amt: 'Amount (mL)', desc: 'Description' }))
      + '<h3>OB station</h3>' + form(MOM, 'bubble-he', 'Postpartum assessment (BUBBLE-HE)') + form(MOM, 'qbl', 'Quantitative blood loss (pads A–D)')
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
    const taskRows = r.flatMap(x => ALL_TASKS.filter(t => t.sid === x.sid)).map(t => {
      const a = st.arrived[t.sid], d = st.doneAt[t.id];
      return `<tr><td>${d ? '✔' : '—'}</td><td>${esc(STATIONS[t.sid].name)}</td><td>${esc(t.title)}${t.optional ? ' (if time allowed)' : ''}</td><td>${d ? esc(fmtTS(d)) : t.optional ? 'Not done (optional)' : 'Not done'}</td><td>${d && a ? esc(fmtDur(d - a)) : '—'}</td></tr>`;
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
        w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(TITLE)} — ${esc(s.name || '')}</title><style>body{font:14px Arial,sans-serif;margin:32px;color:#111}table{border-collapse:collapse;width:100%;margin-bottom:12px}th,td{border:1px solid #999;padding:6px 8px;text-align:left}th{background:#eee}h3{margin:18px 0 6px;border-bottom:2px solid #333}h4{margin:12px 0 4px}article{margin-bottom:10px;white-space:pre-wrap;overflow-wrap:anywhere}.detail-row{margin:2px 0}</style></head><body>${html}<p style="margin-top:28px">Faculty initials: ____________ &nbsp; Date: ____________</p></body></html>`);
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
