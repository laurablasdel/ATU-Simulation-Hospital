/*
 * Level 2 Skills Day settings (skills-level2.html only). Loaded right after js/config.js.
 * Same EHR as the simulation site, with two practice charts (js/data/skills-level2-patients.js),
 * its own saved charting, and the station-by-station guide (js/views/skills-guide.js).
 *
 * To reuse next semester: edit skillsStations (faculty, rooms) and skillsRotation (start times).
 * Each group lists its stations in order as [stationId, 'HH:MM' start time]. The day ends at skillsEnd.
 */
Object.assign(window.EHR_CONFIG, {
  orientation: true,
  orientationTrack: 'level2',
  orientationTitle: 'Level 2 Skills Day',
  systemName: 'SimEHR Level 2 Skills Day',
  // Separate storage: practice charting never mixes with simulation documentation or the orientations.
  storagePrefix: 'atuSimEHR.skillsL2',
  shared: null,
  experiences: [{ id: 'skills-l2', label: 'Level 2 Skills Day' }],

  skillsStations: {
    iv:    { name: 'IV', title: 'IV start, then LR and IVPB', faculty: 'Harless & Keeling', room: 'Dean 220 (Skills Lab)', minutes: 40 },
    surg:  { name: 'Surgical', title: 'Pre-operative checklist', faculty: 'Swatzel', room: 'Dean 212 (Debriefing Room)', minutes: 20 },
    foley: { name: 'Foley', title: 'Foley insertion (female)', faculty: 'Escobar', room: 'Dean 220 (Skills Lab)', minutes: 20 },
    ob:    { name: 'OB', title: 'QBL — guess, then weigh', faculty: 'Darnell', room: 'Dean 211 E (OB Sim Room)', minutes: 20 },
    peds:  { name: 'Peds', title: 'PEWS (and FLACC) — up to 3 scenarios', faculty: 'Henderson', room: 'Dean 211 C (Ped Sim Room)', minutes: 20 }
  },
  skillsRotation: {
    A: [['iv', '13:00'], ['surg', '13:40'], ['foley', '14:00'], ['ob', '14:20'], ['peds', '14:40']],
    B: [['iv', '13:00'], ['foley', '13:40'], ['surg', '14:00'], ['peds', '14:20'], ['ob', '14:40']],
    C: [['ob', '13:00'], ['peds', '13:20'], ['iv', '13:40'], ['surg', '14:20'], ['foley', '14:40']],
    D: [['peds', '13:00'], ['ob', '13:20'], ['iv', '13:40'], ['foley', '14:20'], ['surg', '14:40']],
    E: [['surg', '13:00'], ['foley', '13:20'], ['ob', '13:40'], ['peds', '14:00'], ['iv', '14:20']],
    F: [['foley', '13:00'], ['surg', '13:20'], ['peds', '13:40'], ['ob', '14:00'], ['iv', '14:20']]
  },
  skillsEnd: '15:00',
  // Before the rotation: students chart Natasha's BUBBLE-HE in class. The station rotation stays locked until
  // skillsUnlockTime on skillsUnlockDate (YYYY-MM-DD; '' = that time on any day), by this device's clock.
  // Faculty can open it early with skillsPin. The PIN is in this file, so it keeps students out but is not security.
  skillsUnlockDate: '2027-01-15',
  skillsUnlockTime: '13:00',
  skillsPin: '7531',
  // QBL: weight of one clean (dry) blue pad, in kg, shown on the form in kg, g, and mL (1 g = 1 mL).
  skillsCleanPadKg: 0.04,          // null = not set: the form then says the weight is posted at the station
  // Practice IV pump for the IV station (modular pump, Natasha's LR and cefazolin). Set to '' to hide the pump buttons.
  skillsPumpUrl: 'iv-pump/'
});
