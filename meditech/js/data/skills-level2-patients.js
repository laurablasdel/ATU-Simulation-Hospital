/*
 * Level 2 Skills Day — practice patients (skills-level2.html only). Charting saves on the student's device.
 *
 *  l2-mom   Natasha Romanoff, 34 — scheduled primary cesarean birth (frank breech). Used at the IV, Surgical,
 *           Foley, and OB stations. Latex allergy (latex-free Foley; OR notified on the pre-op checklist).
 *  l2-peds1 / l2-peds2 / l2-peds3  Anastasia Romanoff, Natasha's adopted daughter, at three ages (one chart per
 *           Peds scenario: 7 weeks — pyloric stenosis; 4 years — gastroenteritis; 10 years — AML on chemotherapy).
 *           Used at the Peds station (PEWS and FLACC on each; scenario 1 required, 2 and 3 as time allows).
 *           Each chart has its own MRN and a date of birth worked out from today, so the age is always right.
 *
 * The guide (js/views/skills-guide.js) checks tasks against these ids:
 *   l2-cefazolin   cefazolin 2 g in 250 mL IVPB over 30 min   l2-lr   lactated Ringer's 250 mL at 125 mL/hr (IV station)
 *   Both practice bags at the station are 250 mL and unlabeled; the MAR practice labels identify them.
 * Natasha has a 20 gauge IV (left forearm) from admission: LR and the IVPB run on it at the IV station (Dean 205),
 * then students start the second, 18 gauge IV anesthesia ordered (Dean 220).
 * Scenario values students enter are in the guide text and in the Level 2 Skills Day answer key.
 */
// Date of birth that makes the patient the given age today (the Peds scenarios are written for an exact age).
const l2Dob = (years, days) => { const d = new Date(); d.setFullYear(d.getFullYear() - years); d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
window.SIM_PATIENTS = [
  {
    id: 'l2-mom',
    level: 2,
    experiences: ['skills-l2'],
    name: { first: 'Natasha', last: 'Romanoff' },
    mrn: 'L2-SKD-0412',
    dob: '1992-04-12',
    age: '34 years',
    sex: 'F',
    unit: 'Labor & Delivery',
    room: 'LD-4',
    service: 'Obstetrics',
    attending: 'Dr. Morgan Hayes',
    admitted: { time: '05:30' },
    scenarioStart: '06:30',
    admitDx: 'Scheduled primary cesarean birth — 39 weeks 0 days, frank breech presentation',
    chiefComplaint: 'Scheduled primary cesarean birth (frank breech)',
    codeStatus: 'Full Code',
    advanceDirective: 'None on file',
    isolation: 'Standard',
    nkda: false,
    allergies: [{ agent: 'Latex', reaction: 'Hives and itching', severity: 'Moderate', tags: ['latex'] }],
    heightCm: 168,
    weightKg: 82,
    bloodType: 'A+',
    flags: ['Practice patient', 'LATEX ALLERGY', 'NPO since 0000'],
    assessmentForms: ['iv-insert', 'preop-checklist', 'foley-insert', 'bubble-he', 'qbl'],
    emergencyContact: 'Mother (Irina Romanoff) — phone on file',
    demographics: {
      'Marital status': 'Single',
      'Primary language': 'English',
      Occupation: 'Middle school science teacher',
      Insurance: 'Commercial',
      Household: 'Lives with her adopted daughter Anastasia; her mother helps with childcare',
      'Cultural considerations': 'Accepts blood products'
    },
    hpi: '34-year-old G1 P0 at 39 weeks 0 days with an uncomplicated pregnancy. The baby is in frank breech presentation after an unsuccessful external cephalic version at 37 weeks. Admitted this morning for a scheduled primary low transverse cesarean birth under spinal anesthesia. NPO since midnight. A 20 gauge IV was placed in her left forearm on admission (saline lock); anesthesia requests a second, 18 gauge IV before surgery. Her mother is caring for her adopted daughter, Anastasia, at home.',
    pmh: ['Latex allergy', 'No chronic medical conditions'],
    psh: ['Wisdom teeth extraction (age 19)'],
    familyHx: ['Hypertension — mother'],
    socialHx: ['Never smoker', 'No alcohol during pregnancy', 'Drugs: denies', 'Adopted daughter Anastasia — at home with Natasha\'s mother today'],
    homeMeds: [{ name: 'Prenatal vitamin', dose: '1 tablet', route: 'PO', freq: 'Daily' }],
    ros: [
      ['General', 'Alert and oriented x4; anxious about surgery; excited to meet her baby'],
      ['OB', 'G1 P0, 39 weeks 0 days; fetal movement present; no contractions, no leaking fluid, no bleeding'],
      ['GU', 'Voiding without difficulty']
    ],
    orders: [
      { id: 'l2m-o1', cat: 'Admission', text: 'Admit to Labor & Delivery for scheduled primary low transverse cesarean section under spinal anesthesia', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o2', cat: 'Code Status', text: 'Full Code', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o3', cat: 'Diet', text: 'NPO', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o4', cat: 'Nursing', text: 'Complete the pre-operative checklist before transfer to the OR. Latex precautions.', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o5', cat: 'Nursing', text: 'Insert a second peripheral IV, 18 gauge, before surgery', time: '05:30', by: 'Dr. Priya Shah (Anesthesia)' },
      { id: 'l2m-o6', cat: 'Nursing', text: 'Insert indwelling urinary catheter (latex-free) before surgery; to gravity drainage', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o7', cat: 'Nursing', text: 'I & O every hour after surgery', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o8', cat: 'Nursing', text: 'After birth: fundus and lochia checks every 15 minutes x 4, every 30 minutes x 2, then every hour x 2. Quantitative blood loss (QBL): weigh all pads and underpads. Notify provider for cumulative QBL of 1,000 mL or more, or a boggy fundus that does not firm with massage.', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o9', cat: 'Nursing', text: 'Vital signs on admission, before surgery, then per post-anesthesia recovery protocol', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o10', cat: 'Lab', text: 'CBC and type and screen on admission', time: '05:30', by: 'Dr. Morgan Hayes' }
    ],
    meds: [
      { id: 'l2-cefazolin', name: 'Cefazolin', dose: '2 g', route: 'IVPB', freq: 'Once — within 60 minutes before incision', type: 'scheduled', indication: 'Surgical site infection prevention', ordered: { time: '05:30' },
        instructions: 'Pharmacy bag: cefazolin 2 g in 250 mL 0.9% sodium chloride. Infuse as a piggyback into the primary line over 30 minutes. Give within 60 minutes before the incision.', fixedTimes: true, doses: [{ at: 75 }] },   // 75 min after admission (05:30) = 15 min after the chart clock starts (06:30)
      { id: 'l2-lr', name: 'Lactated Ringer\'s', dose: '125 mL/hr', route: 'IV infusion', freq: 'Continuous — 250 mL bag at 125 mL/hr', type: 'continuous', rate: '125 mL/hr', ordered: { time: '05:30' } }
    ],
    vitals: [
      { time: '05:45', temp: 98.2, tempRoute: 'Oral', hr: 84, rr: 16, sbp: 118, dbp: 74, spo2: 99, o2: 'Room air', pain: 0, note: 'Admission. Fetal heart rate 140 bpm.', by: 'Admitting RN' }
    ],
    labs: [
      { id: 'l2m-cbc', panel: 'Complete Blood Count', time: '05:50', results: [
        { t: 'WBC', v: 9.8, u: 'x10³/µL', lo: 4.5, hi: 11 },
        { t: 'Hgb', v: '11.8', u: 'g/dL', lo: 12, hi: 16 },
        { t: 'HCT', v: 35, u: '%', lo: 36, hi: 46 },
        { t: 'Platelets', v: 215, u: 'x10³/µL', lo: 150, hi: 400 }] },
      { id: 'l2m-ts', panel: 'Blood Bank', time: '05:50', results: [
        { t: 'ABO/Rh (blood type)', v: 'A+' },
        { t: 'Antibody screen', v: 'Negative' }] },
      { id: 'l2m-pn', panel: 'Prenatal Labs (on file)', time: '05:30', results: [
        { t: 'Group B strep', v: 'Negative' },
        { t: 'Rubella', v: 'Immune' },
        { t: 'HIV', v: 'Nonreactive' },
        { t: 'Hepatitis B surface antigen', v: 'Negative' }] }
    ],
    imaging: [],
    notes: [
      { id: 'l2m-hp', type: 'History & Physical', author: 'Dr. Morgan Hayes', time: '05:40', md: true, text: '**Reason for admission:** Scheduled primary cesarean birth.\n\n**HPI:** 34-year-old G1 P0 at 39 weeks 0 days, uncomplicated pregnancy. Persistent frank breech after an unsuccessful external cephalic version at 37 weeks. Desires cesarean birth after counseling.\n\n**Allergies:** Latex (hives). **Blood type:** A+, antibody screen negative. **GBS:** negative.\n\n**Exam:** Vital signs stable. Fetal heart rate 140 bpm, reactive.\n\n**Plan:**\n1. Primary low transverse cesarean section under spinal anesthesia this morning.\n2. NPO. Lactated Ringer\'s 250 mL at 125 mL/hr via the 20 gauge IV placed on admission. Second peripheral IV, 18 gauge, before surgery.\n3. Cefazolin 2 g in 250 mL NS IVPB over 30 minutes, within 60 minutes before incision.\n4. Latex-free indwelling urinary catheter before surgery.\n5. Latex precautions; OR notified.' },
      { id: 'l2m-rn', type: 'Nursing Admission Note', author: 'Admitting RN', time: '05:50', md: true, text: 'Admitted for scheduled cesarean birth. Peripheral IV placed: **20 gauge, left forearm**, 1 attempt, blood return present, flushed with 10 mL NS, saline locked. Transparent dressing, labeled. Site without redness or swelling. Latex allergy band on. Type and screen sent.' },
      { id: 'l2m-anes', type: 'Anesthesia Pre-Op Note', author: 'Dr. Priya Shah (Anesthesia)', time: '06:00', md: true, text: 'Airway assessed. Plan spinal anesthesia. NPO since midnight confirmed with patient. Has a 20 gauge IV in the left forearm from admission. Requests a second, 18 gauge peripheral IV before transfer to the OR. Latex allergy noted; latex-free OR set up.' }
    ],
    documents: [
      { id: 'l2m-c-surg', title: 'Surgical Consent — Primary Low Transverse Cesarean Section', category: 'documents', md: '**Consent for Surgery**\n\nPatient: Natasha Romanoff · MRN L2-SKD-0412\n\nProcedure: Primary low transverse cesarean section.\n\nThe risks, benefits, and alternatives were explained, and my questions were answered.\n\nPatient signature: *Natasha Romanoff* · Witness: *Admitting RN* · Provider: *Dr. Morgan Hayes*' },
      { id: 'l2m-c-anes', title: 'Anesthesia Consent', category: 'documents', md: '**Consent for Anesthesia**\n\nPatient: Natasha Romanoff · MRN L2-SKD-0412\n\nPlanned anesthesia: Spinal. General anesthesia if needed.\n\nPatient signature: *Natasha Romanoff* · Provider: *Dr. Priya Shah*' },
      { id: 'l2m-c-blood', title: 'Blood Transfusion Consent', category: 'documents', md: '**Consent for Transfusion of Blood or Blood Products**\n\nPatient: Natasha Romanoff · MRN L2-SKD-0412\n\nI agree to receive blood or blood products during this admission if needed.\n\nPatient signature: *Natasha Romanoff* · Witness: *Admitting RN* · Provider: *Dr. Morgan Hayes*' }
    ],
    io: [],
    events: []
  },
  // Peds station: Anastasia at three ages (scenario order goes up in age). Normal ranges are in each H&P.
  l2PedsChart(1, {
    age: '7 weeks', years: 0, days: 49, room: 'P-12', weightKg: 4.6, heightCm: 56,
    admitDx: 'Pyloric stenosis', isolation: 'Standard',
    hpi: '7-week-old female, adopted daughter of Natasha Romanoff, with 4 days of forceful (projectile) vomiting after every feeding and fewer wet diapers. Ultrasound shows a thickened pylorus (pyloric stenosis). Admitted for IV fluids and electrolyte correction before a pyloromyotomy.',
    plan: 'NPO. IV fluids per orders. Pyloromyotomy when electrolytes are corrected.',
    ranges: 'Infant (1 to 12 months): heart rate 100–180 (awake); respiratory rate 30–53.',
    orders: ['NPO', 'Strict I & O; weigh diapers']
  }),
  l2PedsChart(2, {
    age: '4 years', years: 4, days: 30, room: 'P-14', weightKg: 16, heightCm: 102,
    admitDx: 'Gastroenteritis with dehydration', isolation: 'Contact',
    hpi: '4-year-old female, adopted daughter of Natasha Romanoff, with 2 days of vomiting and diarrhea and decreased oral intake. Admitted for IV rehydration. Vomiting has stopped; tolerating sips of oral rehydration solution.',
    plan: 'IV fluids, advance oral rehydration as tolerated, strict I & O.',
    ranges: 'Preschool (3 to 5 years): heart rate 80–120; respiratory rate 20–28.',
    orders: ['Clear liquids; oral rehydration solution as tolerated', 'Strict I & O']
  }),
  l2PedsChart(3, {
    age: '10 years', years: 10, days: 60, room: 'P-16', weightKg: 32, heightCm: 138,
    admitDx: 'Acute myeloid leukemia (AML) — receiving chemotherapy', isolation: 'Protective (neutropenic) precautions',
    hpi: '10-year-old female, adopted daughter of Natasha Romanoff, with acute myeloid leukemia, admitted for her second cycle of induction chemotherapy. Day 6 of chemotherapy. New fever this shift.',
    plan: 'Chemotherapy per oncology. Neutropenic precautions. Blood cultures and provider notification for temperature of 38.0 °C or higher.',
    ranges: 'School age (6 to 12 years): heart rate 75–118; respiratory rate 18–25.',
    orders: ['Neutropenic (protective) precautions', 'Notify provider for temperature of 38.0 °C (100.4 °F) or higher']
  })
];

// One Peds scenario chart for Anastasia (n = scenario 1–3).
function l2PedsChart(n, o) {
  const id = 'l2-peds' + n, oid = k => `${id}-o${k}`;
  return {
    id, level: 2, experiences: ['skills-l2'],
    name: { first: 'Anastasia', last: 'Romanoff' },
    mrn: `L2-SKD-07${n}5`,
    dob: l2Dob(o.years, o.days),
    age: o.age, sex: 'F', unit: 'Pediatrics', room: o.room, service: 'Pediatrics', attending: 'Dr. Luis Ortega',
    admitted: { time: '21:00', day: -1 }, scenarioStart: '06:30',
    admitDx: `${o.admitDx} (Peds scenario ${n})`, chiefComplaint: o.admitDx,
    codeStatus: 'Full Code', isolation: o.isolation, nkda: true, allergies: [],
    heightCm: o.heightCm, weightKg: o.weightKg,
    flags: ['Practice patient', `Peds scenario ${n} of 3 — Anastasia at ${o.age}`, 'Same name on more than one chart — verify MRN and DOB'],
    assessmentForms: ['pews', 'flacc'],
    emergencyContact: 'Mother (adoptive) — Natasha Romanoff',
    demographics: { 'Primary language': 'English', Guardian: 'Natasha Romanoff (adoptive mother)' },
    hpi: o.hpi, pmh: ['Born at 39 weeks; adopted at 2 weeks old'], psh: [], familyHx: [], socialHx: ['Lives with her adoptive mother, Natasha Romanoff'], homeMeds: [], ros: [],
    orders: [
      { id: oid(1), cat: 'Admission', text: `Admit to Pediatrics — ${o.admitDx}`, time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: oid(2), cat: 'Code Status', text: 'Full Code', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: oid(3), cat: 'Nursing', text: 'Vital signs with PEWS every 4 hours and as needed. Notify provider for PEWS of 4 or more.', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: oid(4), cat: 'Nursing', text: 'FLACC pain assessment every 4 hours and as needed', time: '21:00', day: -1, by: 'Dr. Luis Ortega' }
    ].concat(o.orders.map((t, i) => ({ id: oid(5 + i), cat: 'Nursing', text: t, time: '21:00', day: -1, by: 'Dr. Luis Ortega' }))),
    meds: [], vitals: [], labs: [], imaging: [],
    notes: [{ id: id + '-hp', type: 'History & Physical', author: 'Dr. Luis Ortega', time: '21:30', day: -1, md: true,
      text: `**Peds scenario ${n} of 3 — Anastasia at ${o.age}.**\n\n**HPI:** ${o.hpi}\n\n**Weight:** ${o.weightKg} kg.\n\n**Normal ranges for her age:** ${o.ranges}\n\n**Plan:** ${o.plan} PEWS and FLACC every 4 hours.` }],
    documents: [], io: [], events: []
  };
}
