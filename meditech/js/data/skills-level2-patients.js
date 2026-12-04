/*
 * Level 2 Skills Day — practice patients (skills-level2.html only). Charting saves on the student's device.
 *
 *  l2-mom   Natasha Romanoff, 34 — scheduled primary cesarean birth (frank breech). Used at the IV, Surgical,
 *           Foley, and OB stations. Latex allergy (latex-free Foley; OR notified on the pre-op checklist).
 *  l2-baby  Anastasia Romanoff, 7 months — Natasha's adopted daughter, admitted to Pediatrics with RSV
 *           bronchiolitis. Used at the Peds station (PEWS and FLACC). Same last name as her mother, so
 *           students must check the MRN and date of birth before charting.
 *
 * The guide (js/views/skills-guide.js) checks tasks against these ids:
 *   l2-cefazolin   cefazolin 2 g in 250 mL IVPB over 30 min   l2-lr   lactated Ringer's 250 mL at 125 mL/hr (IV station)
 *   Both practice bags at the station are 250 mL and unlabeled; the MAR practice labels identify them.
 * Scenario values students enter are in the guide text and in the Level 2 Skills Day answer key.
 */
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
    assessmentForms: ['iv-insert', 'preop-checklist', 'foley-insert', 'pp-fundal', 'qbl'],
    emergencyContact: 'Mother (Irina Romanoff) — phone on file',
    demographics: {
      'Marital status': 'Single',
      'Primary language': 'English',
      Occupation: 'Middle school science teacher',
      Insurance: 'Commercial',
      Household: 'Lives with her adopted daughter Anastasia (7 months); her mother helps with childcare',
      'Cultural considerations': 'Accepts blood products'
    },
    hpi: '34-year-old G1 P0 at 39 weeks 0 days with an uncomplicated pregnancy. The baby is in frank breech presentation after an unsuccessful external cephalic version at 37 weeks. Admitted this morning for a scheduled primary low transverse cesarean birth under spinal anesthesia. NPO since midnight. No IV yet; anesthesia requests an 18 gauge IV before surgery. Her adopted daughter Anastasia was admitted to Pediatrics last night with RSV bronchiolitis; Natasha\'s mother is with Anastasia.',
    pmh: ['Latex allergy', 'No chronic medical conditions'],
    psh: ['Wisdom teeth extraction (age 19)'],
    familyHx: ['Hypertension — mother'],
    socialHx: ['Never smoker', 'No alcohol during pregnancy', 'Drugs: denies', 'Adopted daughter Anastasia (7 months) — currently admitted to Pediatrics'],
    homeMeds: [{ name: 'Prenatal vitamin', dose: '1 tablet', route: 'PO', freq: 'Daily' }],
    ros: [
      ['General', 'Alert and oriented x4; anxious about surgery and about her daughter'],
      ['OB', 'G1 P0, 39 weeks 0 days; fetal movement present; no contractions, no leaking fluid, no bleeding'],
      ['GU', 'Voiding without difficulty']
    ],
    orders: [
      { id: 'l2m-o1', cat: 'Admission', text: 'Admit to Labor & Delivery for scheduled primary low transverse cesarean section under spinal anesthesia', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o2', cat: 'Code Status', text: 'Full Code', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o3', cat: 'Diet', text: 'NPO', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o4', cat: 'Nursing', text: 'Complete the pre-operative checklist before transfer to the OR. Latex precautions.', time: '05:30', by: 'Dr. Morgan Hayes' },
      { id: 'l2m-o5', cat: 'Nursing', text: 'Insert peripheral IV, 18 gauge, before surgery', time: '05:30', by: 'Dr. Priya Shah (Anesthesia)' },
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
      { id: 'l2m-hp', type: 'History & Physical', author: 'Dr. Morgan Hayes', time: '05:40', md: true, text: '**Reason for admission:** Scheduled primary cesarean birth.\n\n**HPI:** 34-year-old G1 P0 at 39 weeks 0 days, uncomplicated pregnancy. Persistent frank breech after an unsuccessful external cephalic version at 37 weeks. Desires cesarean birth after counseling.\n\n**Allergies:** Latex (hives). **Blood type:** A+, antibody screen negative. **GBS:** negative.\n\n**Exam:** Vital signs stable. Fetal heart rate 140 bpm, reactive.\n\n**Plan:**\n1. Primary low transverse cesarean section under spinal anesthesia this morning.\n2. NPO. Peripheral IV, 18 gauge. Lactated Ringer\'s 250 mL at 125 mL/hr.\n3. Cefazolin 2 g in 250 mL NS IVPB over 30 minutes, within 60 minutes before incision.\n4. Latex-free indwelling urinary catheter before surgery.\n5. Latex precautions; OR notified.' },
      { id: 'l2m-anes', type: 'Anesthesia Pre-Op Note', author: 'Dr. Priya Shah (Anesthesia)', time: '06:00', md: true, text: 'Airway assessed. Plan spinal anesthesia. NPO since midnight confirmed with patient. Requests an 18 gauge peripheral IV before transfer to the OR. Latex allergy noted; latex-free OR set up.' }
    ],
    documents: [
      { id: 'l2m-c-surg', title: 'Surgical Consent — Primary Low Transverse Cesarean Section', category: 'documents', md: '**Consent for Surgery**\n\nPatient: Natasha Romanoff · MRN L2-SKD-0412\n\nProcedure: Primary low transverse cesarean section.\n\nThe risks, benefits, and alternatives were explained, and my questions were answered.\n\nPatient signature: *Natasha Romanoff* · Witness: *Admitting RN* · Provider: *Dr. Morgan Hayes*' },
      { id: 'l2m-c-anes', title: 'Anesthesia Consent', category: 'documents', md: '**Consent for Anesthesia**\n\nPatient: Natasha Romanoff · MRN L2-SKD-0412\n\nPlanned anesthesia: Spinal. General anesthesia if needed.\n\nPatient signature: *Natasha Romanoff* · Provider: *Dr. Priya Shah*' },
      { id: 'l2m-c-blood', title: 'Blood Transfusion Consent', category: 'documents', md: '**Consent for Transfusion of Blood or Blood Products**\n\nPatient: Natasha Romanoff · MRN L2-SKD-0412\n\nI agree to receive blood or blood products during this admission if needed.\n\nPatient signature: *Natasha Romanoff* · Witness: *Admitting RN* · Provider: *Dr. Morgan Hayes*' }
    ],
    io: [],
    events: []
  },
  {
    id: 'l2-baby',
    level: 2,
    experiences: ['skills-l2'],
    name: { first: 'Anastasia', last: 'Romanoff' },
    mrn: 'L2-SKD-0715',
    dob: '2026-07-15',
    age: '7 months',
    sex: 'F',
    unit: 'Pediatrics',
    room: 'P-12',
    service: 'Pediatrics',
    attending: 'Dr. Luis Ortega',
    admitted: { time: '21:00', day: -1 },
    scenarioStart: '06:30',
    admitDx: 'RSV bronchiolitis',
    codeStatus: 'Full Code',
    isolation: 'Contact & Droplet',
    nkda: true,
    allergies: [],
    heightCm: 67,
    weightKg: 8.2,
    flags: ['Practice patient', 'Contact & Droplet precautions', 'Same last name as another patient — verify MRN and DOB'],
    assessmentForms: ['pews', 'flacc'],
    emergencyContact: 'Mother (adoptive) — Natasha Romanoff, admitted to Labor & Delivery today. Grandmother Irina Romanoff at bedside.',
    demographics: { 'Primary language': 'English', Guardian: 'Natasha Romanoff (adoptive mother)', 'At bedside': 'Grandmother, Irina Romanoff' },
    hpi: '7-month-old female, adopted daughter of Natasha Romanoff, with 3 days of runny nose and cough, then increased work of breathing and poor feeding. RSV positive. Admitted last night for supplemental oxygen, nasal suctioning, and feeding support. Immunizations up to date for age.',
    pmh: ['Born at 39 weeks; no NICU stay'],
    psh: [],
    familyHx: [],
    socialHx: ['Adopted at 2 weeks old by Natasha Romanoff', 'Attends daycare'],
    homeMeds: [],
    ros: [
      ['Respiratory', 'Tachypnea, mild subcostal retractions, coarse breath sounds with scattered wheezes; on 1 L/min nasal cannula'],
      ['GI', 'Taking about half of her usual bottle feeds']
    ],
    orders: [
      { id: 'l2b-o1', cat: 'Admission', text: 'Admit to Pediatrics — RSV bronchiolitis', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: 'l2b-o2', cat: 'Code Status', text: 'Full Code', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: 'l2b-o3', cat: 'Nursing', text: 'Vital signs with PEWS every 4 hours and as needed. Notify provider for PEWS of 4 or more.', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: 'l2b-o4', cat: 'Nursing', text: 'FLACC pain assessment every 4 hours, as needed, and after procedures', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: 'l2b-o5', cat: 'Respiratory', text: 'Oxygen per nasal cannula; titrate to keep SpO₂ 90% or greater. Nasal suctioning before feeds and as needed.', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: 'l2b-o6', cat: 'Nursing', text: 'Contact and droplet precautions', time: '21:00', day: -1, by: 'Dr. Luis Ortega' },
      { id: 'l2b-o7', cat: 'Diet', text: 'Formula by bottle as tolerated; strict I & O; weigh diapers', time: '21:00', day: -1, by: 'Dr. Luis Ortega' }
    ],
    meds: [
      { id: 'l2b-apap', name: 'Acetaminophen oral suspension (160 mg/5 mL)', dose: '120 mg', route: 'PO', freq: 'Every 6 hours PRN', type: 'prn', indication: 'Fever over 100.4 °F or pain (FLACC 4 or more)', minIntervalHr: 6, ordered: { time: '21:00', day: -1 } }
    ],
    vitals: [
      { time: '02:00', temp: 100.2, tempRoute: 'Axillary', hr: 150, rr: 60, sbp: 90, dbp: 54, spo2: 94, o2: 'Nasal cannula', o2Flow: 1, by: 'Night shift RN' }
    ],
    labs: [
      { id: 'l2b-rsv', panel: 'Respiratory Viral Panel', time: '20:30', day: -1, results: [
        { t: 'RSV', v: 'Detected' },
        { t: 'Influenza A/B', v: 'Not detected' },
        { t: 'SARS-CoV-2', v: 'Not detected' }] }
    ],
    imaging: [],
    notes: [
      { id: 'l2b-hp', type: 'History & Physical', author: 'Dr. Luis Ortega', time: '21:30', day: -1, md: true, text: '**HPI:** 7-month-old with RSV bronchiolitis, day 3 of illness. Increased work of breathing and poor feeding.\n\n**Exam:** RR 62, mild subcostal retractions, coarse breath sounds with scattered wheezes. SpO₂ 89% on room air, 94% on 1 L/min nasal cannula. Capillary refill 2 seconds. Weight 8.2 kg.\n\n**Normal ranges for her age (infant):** heart rate 100–160; respiratory rate 30–53.\n\n**Plan:** Supportive care: oxygen, nasal suctioning, bottle feeds as tolerated, strict I & O. PEWS and FLACC every 4 hours. Acetaminophen PRN. Contact and droplet precautions.' }
    ],
    documents: [],
    io: [],
    events: []
  }
];
