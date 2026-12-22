/*
 * Assessment forms. WDL definitions come from the ATU Simulation Hospital
 * "Physical Assessment" pages in Notion.
 *
 * Field types:
 *   wdl       WDL / WDL Except, with an exceptions box (uses section definition)
 *   select    dropdown           checks   checkbox group
 *   radio     one choice         text     single-line text
 *   number    number             textarea free text
 *   score     scored choice ([label, points]); the form shows a running total
 */
window.ASSESSMENT_FORMS = {

  'wdl-adult': {
    title: 'Physical Assessment (WDL)',
    intro: 'Document your physical assessment for your shift. If you have exceptions, document what was NOT WDL.',
    sections: [
      { id: 'cog', title: 'Cognitive', wdl: 'Alert; opens eyes spontaneously; arouses to voice/touch; oriented x 4, follows commands; speech spontaneous; logical, purposeful, motor response; behavior appropriate to situation' },
      { id: 'cv', title: 'Cardiovascular', wdl: 'Regular rhythm, S1S2, no murmurs/gallops, no reported chest pain' },
      { id: 'resp', title: 'Respiratory', wdl: 'Regular depth and pattern; unlabored; expansion symmetrical; breath sounds clear and equal bilaterally; no cough' },
      { id: 'gi', title: 'Gastrointestinal', wdl: 'Abdomen soft non distended; bowel sounds audible, normoactive in 4 quadrants; no reported/observed nausea, vomiting, diarrhea or constipation' },
      { id: 'gu', title: 'Genitourinary', wdl: 'No reported or observed difficulties with voiding; urine reported or observed as clear, yellow and without foul odor' },
      { id: 'skin', title: 'Skin', wdl: 'Warm; dry; intact, elastic; without discoloration; pressure points without redness' },
      { id: 'msk', title: 'Musculoskeletal', wdl: 'No observed or reported muscle weakness, joint swelling or tenderness; all extremities with symmetrical movement bilaterally' },
      { id: 'pnv', title: 'Peripheral Neurovascular', wdl: 'Capillary refill less than/equal to 3 seconds; extremities warm with 2+ pulses; no discoloration or edema; no reported numbness, tingling, or tenderness' },
      { id: 'safety', title: 'Safety', wdl: 'Bed in low position, wheels locked; call light in reach; upper side rails up x 2; ID band on' }
    ]
  },

  mse: {
    title: 'Mental Status Exam',
    sections: [
      { id: 'appear', title: 'General Appearance', fields: [
        { id: 'items', type: 'checks', options: ['Appropriately dressed for age and weather', 'Well groomed', 'Poorly groomed', 'Unkempt', 'Odiferous', 'Hostile', 'Evidence of self neglect'] }
      ] },
      { id: 'behavior', title: 'Behaviors', fields: [
        { id: 'items', type: 'checks', options: ['Appropriate for age', 'Restless', 'Poor eye contact', 'Tics', 'Fidgety', 'Psychomotor agitation', 'Psychomotor retardation', 'Inappropriate mannerisms', 'Inappropriate gestures', 'Tremor', 'Hypermotoric'] }
      ] },
      { id: 'mood', title: 'Mood and Affect', fields: [
        { id: 'mood', label: 'Mood', type: 'checks', options: ['Normal', 'Happy', 'Sad', 'Anxious', 'Angry', 'Irritable', 'Elation'] },
        { id: 'affect', label: 'Affect', type: 'checks', options: ['Euthymic (stable, balanced mood)', 'Sad', 'Anxious', 'Depressed', 'Irritable/angry', 'Blunted/flat', 'Euphoric'] },
        { id: 'congruent', label: 'Is affect congruent with thoughts?', type: 'radio', options: ['Yes', 'No'] }
      ] },
      { id: 'speech', title: 'Speech and Language', fields: [
        { id: 'speech', label: 'Speech', type: 'checks', options: ['Increased rate', 'Decreased rate', 'Soft', 'Mute', 'Stuttering', 'Poor articulation', 'Newly coined phrases', 'Repeats same words / mimics others'] },
        { id: 'language', label: 'Language', type: 'checks', options: ['Difficulty naming objects', 'Difficulty repeating phrases', 'Non-verbal'] }
      ] },
      { id: 'thought', title: 'Thought Content and Process; Cognition', fields: [
        { id: 'process', label: 'Thought process abnormalities', type: 'checks', options: ['Disorganized', 'Blocking', 'Derailed', 'Incoherent', 'Racing', 'Illogical'] },
        { id: 'content', label: 'Thought content abnormalities', type: 'checks', options: ['Delusional', 'Paranoid', 'Persecution', 'Broadcasting', 'Thought insertion', 'Obsessive thoughts', 'Phobias', 'Hopelessness', 'Helplessness', 'Religiosity'] },
        { id: 'cognitive', label: 'Cognitive abnormalities', type: 'checks', options: ['Concrete', 'Unable to follow instructions'] }
      ] },
      { id: 'halluc', title: 'Hallucinations', fields: [
        { id: 'items', type: 'checks', options: ['None reported', 'Auditory', 'Visual', 'Tactile', 'Olfactory'] },
        { id: 'describe', label: 'Describe (content, command hallucinations)', type: 'textarea' }
      ] },
      { id: 'risk', title: 'Self Harm, Suicide, or Homicidal Urges', fields: [
        { id: 'suicide', label: 'Suicidality', type: 'checks', options: ['Denies', 'Ideation (passive, without plan/intent)', 'Plan', 'Intent', 'Means'] },
        { id: 'selfharm', label: 'Self harm', type: 'radio', options: ['Denies', 'Acts'] },
        { id: 'homicide', label: 'Homicidal ideation', type: 'checks', options: ['Denies', 'Ideation (passive, without plan/intent)', 'Plan', 'Intent', 'Means'] }
      ] },
      { id: 'orient', title: 'Orientation, Memory, Insight, Judgment', fields: [
        { id: 'orientation', label: 'Oriented to', type: 'checks', options: ['Person', 'Place', 'Time'] },
        { id: 'memory', label: 'Memory', type: 'checks', options: ['Intact', 'Long-term deficits', 'Short-term deficits'] },
        { id: 'attention', label: 'Attention span', type: 'radio', options: ['Focused', 'Easily distracted'] },
        { id: 'insight', label: 'Insight', type: 'radio', options: ['Good', 'Partial', 'Poor', 'Impaired'] },
        { id: 'judgment', label: 'Judgment', type: 'radio', options: ['Good', 'Partial', 'Poor', 'Impaired'] }
      ] },
      { id: 'comments', title: 'Comments', fields: [
        { id: 'note', type: 'textarea' }
      ] }
    ]
  },

  pain: {
    title: 'Pain Assessment',
    sections: [
      { id: 'pain', title: 'Pain', fields: [
        { id: 'scale', label: 'Scale used', type: 'select', options: ['Numeric 0–10', 'Wong-Baker FACES', 'PAINAD', 'CPOT', 'Patient denies pain'] },
        { id: 'score', label: 'Score (0–10)', type: 'number', min: 0, max: 10 },
        { id: 'goal', label: 'Patient\'s pain goal', type: 'number', min: 0, max: 10 },
        { id: 'location', label: 'Location', type: 'text' },
        { id: 'quality', label: 'Quality', type: 'checks', options: ['Aching', 'Sharp', 'Dull', 'Burning', 'Stabbing', 'Throbbing', 'Cramping', 'Pressure', 'Crushing', 'Pleuritic'] },
        { id: 'onset', label: 'Onset / duration', type: 'text' },
        { id: 'radiation', label: 'Radiation', type: 'text' },
        { id: 'aggravating', label: 'Aggravating factors', type: 'text' },
        { id: 'alleviating', label: 'Alleviating factors', type: 'text' },
        { id: 'intervention', label: 'Interventions / plan', type: 'textarea' }
      ] }
    ]
  },

  braden: {
    title: 'Braden Scale (Pressure Injury Risk)',
    scored: 'braden',
    sections: [
      { id: 'b', title: 'Braden Subscales', fields: [
        { id: 'sensory', label: 'Sensory perception', type: 'score', options: [['Completely limited', 1], ['Very limited', 2], ['Slightly limited', 3], ['No impairment', 4]] },
        { id: 'moisture', label: 'Moisture', type: 'score', options: [['Constantly moist', 1], ['Very moist', 2], ['Occasionally moist', 3], ['Rarely moist', 4]] },
        { id: 'activity', label: 'Activity', type: 'score', options: [['Bedfast', 1], ['Chairfast', 2], ['Walks occasionally', 3], ['Walks frequently', 4]] },
        { id: 'mobility', label: 'Mobility', type: 'score', options: [['Completely immobile', 1], ['Very limited', 2], ['Slightly limited', 3], ['No limitation', 4]] },
        { id: 'nutrition', label: 'Nutrition', type: 'score', options: [['Very poor', 1], ['Probably inadequate', 2], ['Adequate', 3], ['Excellent', 4]] },
        { id: 'friction', label: 'Friction & shear', type: 'score', options: [['Problem', 1], ['Potential problem', 2], ['No apparent problem', 3]] }
      ] }
    ]
  },

  morse: {
    title: 'Morse Fall Scale',
    scored: 'morse',
    sections: [
      { id: 'm', title: 'Morse Fall Scale', fields: [
        { id: 'history', label: 'History of falling (immediate or within 3 months)', type: 'score', options: [['No', 0], ['Yes', 25]] },
        { id: 'secondary', label: 'Secondary diagnosis', type: 'score', options: [['No', 0], ['Yes', 15]] },
        { id: 'aid', label: 'Ambulatory aid', type: 'score', options: [['None / bed rest / nurse assist', 0], ['Crutches / cane / walker', 15], ['Furniture', 30]] },
        { id: 'iv', label: 'IV therapy / heparin lock', type: 'score', options: [['No', 0], ['Yes', 20]] },
        { id: 'gait', label: 'Gait', type: 'score', options: [['Normal / bed rest / wheelchair', 0], ['Weak', 10], ['Impaired', 20]] },
        { id: 'mental', label: 'Mental status', type: 'score', options: [['Oriented to own ability', 0], ['Overestimates or forgets limitations', 15]] }
      ] }
    ]
  },

  gcs: {
    title: 'Glasgow Coma Scale',
    scored: 'gcs',
    sections: [
      { id: 'g', title: 'Glasgow Coma Scale', fields: [
        { id: 'eye', label: 'Eye opening', type: 'score', options: [['Spontaneous', 4], ['To sound', 3], ['To pressure', 2], ['None', 1]] },
        { id: 'verbal', label: 'Verbal response', type: 'score', options: [['Oriented', 5], ['Confused', 4], ['Words', 3], ['Sounds', 2], ['None', 1]] },
        { id: 'motor', label: 'Motor response', type: 'score', options: [['Obeys commands', 6], ['Localizing', 5], ['Normal flexion', 4], ['Abnormal flexion', 3], ['Extension', 2], ['None', 1]] }
      ] }
    ]
  },

  // Incident (occurrence) report for falls and other patient-safety events.
  'incident-report': {
    title: 'Incident Report',
    intro: 'Complete for any fall or patient-safety event. Describe only what you saw, heard, and did — objective facts, no opinions or blame. The incident report is a confidential quality document: do not mention it in the nursing note.',
    sections: [
      { id: 'event', title: 'Event', fields: [
        { id: 'when', label: 'Date and time of the event', type: 'text' },
        { id: 'where', label: 'Location', type: 'select', options: ['Patient room', 'Bathroom', 'Hallway', 'Other'] },
        { id: 'type', label: 'Type of event', type: 'checks', options: ['Fall — unassisted', 'Fall — assisted to the floor', 'Found on the floor', 'IV / line dislodged', 'Medication event', 'Other'] },
        { id: 'witnessed', label: 'Was the event witnessed?', type: 'radio', options: ['Yes', 'No'] },
        { id: 'witnesses', label: 'Witness names / roles (if any)', type: 'text' },
        { id: 'what', label: 'What happened (objective description)', type: 'textarea' },
        { id: 'quote', label: "Patient's own words about what happened", type: 'text' }
      ] },
      { id: 'before', title: 'Before the event', fields: [
        { id: 'risk', label: 'Fall risk before the event', type: 'select', options: ['High fall risk', 'Moderate fall risk', 'Low fall risk', 'Not assessed'] },
        { id: 'precautions', label: 'Precautions in place', type: 'checks', wide: true, options: ['Bed in low, locked position', 'Bed alarm on', 'Call light in reach', 'Non-skid socks on', 'Side rails up × 2', 'Toileting schedule', 'Sitter / frequent rounding', 'None'] },
        { id: 'factors', label: 'Contributing factors', type: 'checks', wide: true, options: ['Confusion / change in mental status', 'Got up without help', 'IV pole / tubing', 'Fever / infection', 'Medication (sedative, opioid, diuretic)', 'Wet floor / clutter', 'Footwear', 'Poor lighting', 'Other'] }
      ] },
      { id: 'patient', title: 'Patient assessment after the event', fields: [
        { id: 'loc', label: 'Level of consciousness / orientation', type: 'text' },
        { id: 'injury', label: 'Injuries found', type: 'checks', wide: true, options: ['No injury found', 'Pain — hip', 'Pain — other', 'Bleeding from IV site', 'Bruising', 'Skin tear / laceration', 'Head strike', 'Other'] },
        { id: 'severity', label: 'Injury level', type: 'select', options: ['None', 'Minor (first aid only)', 'Moderate (needed treatment, such as sutures or an X-ray)', 'Major (fracture, surgery, or transfer to a higher level of care)', 'Unknown — awaiting results'] },
        { id: 'findings', label: 'Assessment details', type: 'textarea' }
      ] },
      { id: 'vitals', title: 'Vital signs after the event', fields: [
        { id: 'vsTime', label: 'Time taken', type: 'text' },
        { id: 'temp', label: 'Temperature (°F)', type: 'number', min: 90, max: 110 },
        { id: 'hr', label: 'Heart rate (/min)', type: 'number', min: 0, max: 250 },
        { id: 'rr', label: 'Respirations (/min)', type: 'number', min: 0, max: 80 },
        { id: 'sbp', label: 'Blood pressure — systolic', type: 'number', min: 0, max: 300 },
        { id: 'dbp', label: 'Blood pressure — diastolic', type: 'number', min: 0, max: 200 },
        { id: 'spo2', label: 'SpO₂ (%)', type: 'number', min: 0, max: 100 },
        { id: 'o2', label: 'Oxygen (L/min and device)', type: 'text' },
        { id: 'painScore', label: 'Pain score (0–10)', type: 'number', min: 0, max: 10 },
        { id: 'painSite', label: 'Pain location', type: 'text' },
        { id: 'recheck', label: 'Repeat vital signs (time and values), if taken', type: 'text' }
      ] },
      { id: 'actions', title: 'Actions taken', fields: [
        { id: 'done', label: 'Actions', type: 'checks', wide: true, options: ['Stayed with the patient and called for help', 'Did not move the patient until assessed for injury', 'Applied pressure to the IV site', 'Obtained vital signs', 'Returned the patient to bed with help', 'Bed in low position; call light in reach', 'Bed alarm on', 'IV restarted or reported for restart', 'Fall precautions reviewed with the patient'] },
        { id: 'other', label: 'Other actions', type: 'textarea' }
      ] },
      { id: 'notify', title: 'Notifications', fields: [
        { id: 'who', label: 'Notified', type: 'checks', wide: true, options: ['Charge nurse', 'Provider', 'Family / emergency contact', 'Risk management (per policy)'] },
        { id: 'provider', label: 'Provider name and time notified', type: 'text' },
        { id: 'family', label: 'Family member name and time notified', type: 'text' },
        { id: 'orders', label: 'New orders received', type: 'textarea' }
      ] },
      { id: 'prevent', title: 'Follow-up and prevention', fields: [
        { id: 'plan', label: 'Plan to prevent another event', type: 'textarea' }
      ] }
    ]
  },

  /* ---------- Level 2 Skills Day forms (skills-level2.html) ----------
   * Students enter every value themselves: nothing is pre-filled and nothing is graded here.
   * Faculty compare the saved entries with the Level 2 Skills Day answer key. */

  // Peripheral IV insertion (MEDITECH Lines/Drains/Airways style).
  'iv-insert': {
    title: 'Peripheral IV Insertion',
    intro: 'Document the peripheral IV you inserted. Fluids and medications are charted on the MAR, not here.',
    sections: [
      { id: 'ins', title: 'Insertion', fields: [
        { id: 'indication', label: 'Indication', type: 'select', options: ['Surgery / pre-op access', 'IV fluids', 'IV medications', 'Blood products', 'Other'] },
        { id: 'device', label: 'Device', type: 'select', options: ['Peripheral IV catheter', 'Midline catheter'] },
        { id: 'gauge', label: 'Gauge', type: 'select', options: ['24 gauge', '22 gauge', '20 gauge', '18 gauge', '16 gauge'] },
        { id: 'site', label: 'Site', type: 'select', options: ['Right hand', 'Left hand', 'Right forearm', 'Left forearm', 'Right antecubital', 'Left antecubital', 'Right upper arm', 'Left upper arm'] },
        { id: 'attempts', label: 'Number of attempts', type: 'number', min: 1, max: 5 },
        { id: 'by', label: 'Inserted by', type: 'text' },
        { id: 'prep', label: 'Skin prep', type: 'select', options: ['Chlorhexidine (CHG)', 'Alcohol', 'Povidone-iodine'] },
        { id: 'return', label: 'Blood return', type: 'radio', options: ['Yes', 'No'] },
        { id: 'flush', label: 'Flushed with (solution and mL)', type: 'text' },
        { id: 'patency', label: 'Patency', type: 'radio', options: ['Flushes without resistance', 'Resistance met', 'Swelling at site'] }
      ] },
      { id: 'dress', title: 'Site and Dressing', fields: [
        { id: 'site', label: 'Site assessment', type: 'checks', wide: true, options: ['No redness', 'No swelling', 'No drainage', 'No pain or tenderness', 'Phlebitis', 'Infiltration'] },
        { id: 'dressing', label: 'Dressing', type: 'select', options: ['Transparent semipermeable dressing', 'Gauze dressing'] },
        { id: 'labeled', label: 'Dressing labeled (date, time, gauge, initials)', type: 'radio', options: ['Yes', 'No'] },
        { id: 'secured', label: 'Tubing secured', type: 'radio', options: ['Yes', 'No'] }
      ] },
      { id: 'pt', title: 'Patient Response', fields: [
        { id: 'tolerance', label: 'Patient tolerance and teaching', type: 'textarea' }
      ] }
    ]
  },

  // Pre-operative checklist (completed before transfer to the OR).
  'preop-checklist': {
    title: 'Pre-Operative Checklist',
    intro: 'Complete before the patient leaves the unit for surgery. Check only what you verified.',
    sections: [
      { id: 'id', title: 'Identification and Consents', fields: [
        { id: 'items', label: 'Verified', type: 'checks', wide: true, options: ['ID band on, 2 identifiers match', 'Allergy band on', 'Surgical consent signed', 'Anesthesia consent signed', 'Blood consent signed', 'History & physical on chart', 'Surgical site / procedure verified with patient'] },
        { id: 'procedure', label: 'Procedure (as written on the consent)', type: 'text' }
      ] },
      { id: 'npo', title: 'NPO Status', fields: [
        { id: 'solids', label: 'Last solid food (date/time)', type: 'text' },
        { id: 'liquids', label: 'Last clear liquid (date/time)', type: 'text' }
      ] },
      { id: 'allergy', title: 'Allergies', fields: [
        { id: 'list', label: 'Allergies and reactions', type: 'text' },
        { id: 'precautions', label: 'Precautions', type: 'checks', wide: true, options: ['Latex precautions — OR notified', 'Latex-free supplies at bedside', 'None needed'] }
      ] },
      { id: 'labs', title: 'Labs', info: '<strong>Pre-op labs on file</strong> (drawn on admission, 0550)<table class="form-labs"><tbody>'
          + '<tr><th>Blood type (ABO/Rh)</th><td>A positive</td><td>Antibody screen negative</td></tr>'
          + '<tr><th>Hemoglobin</th><td class="lab-lo">11.8 g/dL &nbsp;L</td><td>Normal 12.0–16.0</td></tr>'
          + '<tr><th>Hematocrit</th><td class="lab-lo">35% &nbsp;L</td><td>Normal 36–46</td></tr>'
          + '</tbody></table>', fields: [
        { id: 'reviewed', label: 'Labs', type: 'checks', wide: true, options: ['Blood type and screen reviewed', 'Hemoglobin reviewed', 'Hematocrit reviewed'] },
        { id: 'abn', label: 'Abnormal values and what you did about them', type: 'text' }
      ] },
      { id: 'prep', title: 'Patient Preparation', fields: [
        { id: 'items', label: 'Completed', type: 'checks', wide: true, options: ['Jewelry and piercings removed', 'Glasses / contacts removed', 'Dentures / partials removed (or none)', 'Nail polish removed', 'Hair pins removed', 'Hospital gown only', 'Voided or Foley in place', 'Pre-op skin prep (CHG) done', 'Valuables given to family'] },
        { id: 'abx', label: 'Pre-op antibiotic (drug, dose, time given)', type: 'text' },
        { id: 'iv', label: 'IV access (gauge, site)', type: 'text' }
      ] },
      { id: 'vs', title: 'Pre-Op Vital Signs', fields: [
        { id: 'temp', label: 'Temperature (°F)', type: 'number', min: 90, max: 110 },
        { id: 'hr', label: 'Heart rate', type: 'number', min: 0, max: 250 },
        { id: 'rr', label: 'Respirations', type: 'number', min: 0, max: 80 },
        { id: 'bp', label: 'Blood pressure', type: 'text' },
        { id: 'spo2', label: 'SpO₂ (%)', type: 'number', min: 0, max: 100 },
        { id: 'fhr', label: 'Fetal heart rate (bpm), if pregnant', type: 'number', min: 0, max: 250 },
        { id: 'pain', label: 'Pain (0–10)', type: 'number', min: 0, max: 10 }
      ] },
      { id: 'handoff', title: 'Handoff', fields: [
        { id: 'family', label: 'Family / support person location', type: 'text' },
        { id: 'by', label: 'Checklist completed by', type: 'text' }
      ] }
    ]
  },

  // Indwelling urinary catheter insertion.
  'foley-insert': {
    title: 'Indwelling Urinary Catheter Insertion',
    intro: 'Document the indwelling (Foley) catheter you inserted. Chart the urine returned on Intake & Output as well.',
    sections: [
      { id: 'pre', title: 'Before Insertion', fields: [
        { id: 'indication', label: 'Indication', type: 'select', options: ['Surgery — perioperative', 'Acute urinary retention', 'Accurate I&O in critical illness', 'Comfort at end of life', 'Other'] },
        { id: 'order', label: 'Provider order verified', type: 'radio', options: ['Yes', 'No'] },
        { id: 'peri', label: 'Perineal care before insertion', type: 'radio', options: ['Yes', 'No'] },
        { id: 'lastbm', label: 'Last bowel movement (date)', type: 'date' }
      ] },
      { id: 'ins', title: 'Insertion', fields: [
        { id: 'type', label: 'Catheter type', type: 'select', options: ['Indwelling', 'Straight', 'Coude', 'Suprapubic', 'External'] },
        { id: 'size', label: 'Size', type: 'select', options: ['12 Fr', '14 Fr', '16 Fr', '18 Fr', '20 Fr', 'N/A (external)'] },
        { id: 'balloon', label: 'Balloon inflated with (mL sterile water)', hint: 'N/A for straight or external', type: 'number', min: 0, max: 30 },
        { id: 'sterile', label: 'Sterile technique maintained', type: 'radio', options: ['Yes', 'No — catheter replaced'] },
        { id: 'attempts', label: 'Number of attempts', type: 'number', min: 1, max: 5 },
        { id: 'by', label: 'Inserted by', type: 'text' }
      ] },
      { id: 'urine', title: 'Urine Returned', fields: [
        { id: 'amount', label: 'Amount (mL)', type: 'number', min: 0, max: 3000 },
        { id: 'color', label: 'Color', type: 'select', options: ['Pale yellow', 'Yellow', 'Amber', 'Pink-tinged', 'Red', 'Brown'] },
        { id: 'clarity', label: 'Clarity', type: 'select', options: ['Clear', 'Slightly cloudy', 'Cloudy', 'With sediment'] }
      ] },
      { id: 'after', title: 'After Insertion', fields: [
        { id: 'secured', label: 'Catheter secured', type: 'select', options: ['Right inner thigh', 'Left inner thigh', 'Abdomen', 'Not secured'] },
        { id: 'bag', label: 'Drainage bag below bladder, off the floor, tubing without loops', type: 'radio', options: ['Yes', 'No'] },
        { id: 'tolerance', label: 'Patient tolerance and teaching', type: 'textarea' }
      ] }
    ]
  },

  // Postpartum fundus and lochia check (after a cesarean birth also includes the incision).
  'pp-fundal': {
    title: 'Postpartum Assessment — Fundus and Lochia',
    sections: [
      { id: 'fundus', title: 'Fundus', fields: [
        { id: 'height', label: 'Fundal height', type: 'select', options: ['U+2 (2 cm above umbilicus)', 'U+1 (1 cm above umbilicus)', 'U/U (at umbilicus)', 'U-1 (1 cm below umbilicus)', 'U-2 (2 cm below umbilicus)', 'U-3 (3 cm below umbilicus)'] },
        { id: 'tone', label: 'Tone', type: 'select', options: ['Firm', 'Firm after massage', 'Boggy'] },
        { id: 'position', label: 'Position', type: 'select', options: ['Midline', 'Deviated to the right', 'Deviated to the left'] },
        { id: 'massage', label: 'Fundal massage done', type: 'radio', options: ['Yes', 'No'] }
      ] },
      { id: 'lochia', title: 'Lochia', fields: [
        { id: 'color', label: 'Color', type: 'select', options: ['Rubra (dark red)', 'Serosa (pink-brown)', 'Alba (yellow-white)'] },
        { id: 'amount', label: 'Amount', type: 'select', options: ['Scant (< 2.5 cm on pad)', 'Light (< 10 cm on pad)', 'Moderate (> 10 cm on pad)', 'Heavy (saturated pad in 1 hour)'] },
        { id: 'clots', label: 'Clots', type: 'select', options: ['None', 'Small (smaller than a quarter)', 'Large (larger than a quarter)'] },
        { id: 'odor', label: 'Odor', type: 'radio', options: ['Fleshy / normal', 'Foul'] }
      ] },
      { id: 'other', title: 'Bladder and Incision', fields: [
        { id: 'bladder', label: 'Bladder', type: 'select', options: ['Foley draining', 'Voiding', 'Distended'] },
        { id: 'incision', label: 'Incision / dressing', type: 'select', options: ['Dressing clean, dry, intact', 'Small drainage on dressing (marked)', 'Saturated dressing', 'No dressing — incision approximated'] },
        { id: 'comment', label: 'Comment', type: 'textarea' }
      ] }
    ]
  },

  // Postpartum assessment, BUBBLE-HE (Breasts, Uterus, Bladder, Bowel, Lochia, Episiotomy/incision, Homans'/hemorrhoids, Emotional).
  // After a cesarean birth, E is the abdominal incision (REEDA).
  'bubble-he': {
    title: 'Postpartum Assessment (BUBBLE-HE)',
    intro: 'Breasts · Uterus · Bladder · Bowel · Lochia · Episiotomy/Incision · Homans\u2019/Hemorrhoids · Emotional status',
    sections: [
      { id: 'b1', title: 'B — Breasts', fields: [
        { id: 'breasts', label: 'Breasts', type: 'select', options: ['Soft', 'Filling', 'Engorged'] },
        { id: 'nipples', label: 'Nipples', type: 'select', options: ['Intact, everted', 'Intact, flat', 'Inverted', 'Cracked or bleeding'] },
        { id: 'tender', label: 'Tenderness', type: 'radio', options: ['No', 'Yes'] },
        { id: 'feeding', label: 'Feeding', type: 'select', options: ['Breastfeeding', 'Formula feeding', 'Both', 'Not yet fed'] }
      ] },
      { id: 'u', title: 'U — Uterus', fields: [
        { id: 'height', label: 'Fundal height', type: 'select', options: ['U+2 (2 cm above umbilicus)', 'U+1 (1 cm above umbilicus)', 'U/U (at umbilicus)', 'U-1 (1 cm below umbilicus)', 'U-2 (2 cm below umbilicus)', 'U-3 (3 cm below umbilicus)'] },
        { id: 'tone', label: 'Tone', type: 'select', options: ['Firm', 'Firm after massage', 'Boggy'] },
        { id: 'position', label: 'Position', type: 'select', options: ['Midline', 'Deviated to the right', 'Deviated to the left'] },
        { id: 'massage', label: 'Fundal massage done', type: 'radio', options: ['Yes', 'No'] }
      ] },
      { id: 'b2', title: 'B — Bladder', fields: [
        { id: 'bladder', label: 'Bladder', type: 'select', options: ['Foley catheter draining', 'Voiding without difficulty', 'Distended', 'Incontinent'] },
        { id: 'urine', label: 'Urine', type: 'text' }
      ] },
      { id: 'b3', title: 'B — Bowel', fields: [
        { id: 'sounds', label: 'Bowel sounds', type: 'select', options: ['Active, all 4 quadrants', 'Hypoactive', 'Absent'] },
        { id: 'flatus', label: 'Passing flatus', type: 'radio', options: ['Yes', 'No'] },
        { id: 'bm', label: 'Last bowel movement', type: 'text' }
      ] },
      { id: 'l', title: 'L — Lochia', fields: [
        { id: 'color', label: 'Color', type: 'select', options: ['Rubra (dark red)', 'Serosa (pink-brown)', 'Alba (yellow-white)'] },
        { id: 'amount', label: 'Amount', type: 'select', options: ['Scant (< 2.5 cm on pad)', 'Light (< 10 cm on pad)', 'Moderate (> 10 cm on pad)', 'Heavy (saturated pad in 1 hour)'] },
        { id: 'clots', label: 'Clots', type: 'select', options: ['None', 'Small (smaller than a quarter)', 'Large (larger than a quarter)'] },
        { id: 'odor', label: 'Odor', type: 'radio', options: ['Fleshy / normal', 'Foul'] }
      ] },
      { id: 'e1', title: 'E — Episiotomy / Perineum / Incision (REEDA)', fields: [
        { id: 'site', label: 'Site assessed', type: 'select', options: ['Cesarean incision', 'Episiotomy', 'Perineal laceration', 'Intact perineum'] },
        { id: 'redness', label: 'Redness', type: 'radio', options: ['No', 'Yes'] },
        { id: 'edema', label: 'Edema', type: 'radio', options: ['No', 'Yes'] },
        { id: 'ecchymosis', label: 'Ecchymosis', type: 'radio', options: ['No', 'Yes'] },
        { id: 'discharge', label: 'Discharge', type: 'radio', options: ['No', 'Yes'] },
        { id: 'approx', label: 'Approximation', type: 'select', options: ['Well approximated', 'Not approximated', 'Under dressing — not visible'] },
        { id: 'dressing', label: 'Dressing', type: 'select', options: ['Clean, dry, intact', 'Small drainage (marked)', 'Saturated', 'No dressing'] }
      ] },
      { id: 'h', title: 'H — Homans\u2019 Sign (calf) / Hemorrhoids', fields: [
        { id: 'calf', label: 'Calves (DVT screening)', type: 'select', options: ['No pain, redness, warmth, or swelling', 'Pain, redness, warmth, or swelling — reported'] },
        { id: 'scd', label: 'SCDs on', type: 'radio', options: ['Yes', 'No'] },
        { id: 'hemorrhoids', label: 'Hemorrhoids', type: 'select', options: ['None', 'Present — small, no discomfort', 'Present — with discomfort'] }
      ] },
      { id: 'e2', title: 'E — Emotional Status', fields: [
        { id: 'bonding', label: 'Bonding', type: 'select', options: ['Holding, skin-to-skin, talking to baby', 'Interested in baby', 'Little interest in baby'] },
        { id: 'mood', label: 'Mood', type: 'select', options: ['Happy, calm', 'Tearful — happy', 'Anxious', 'Sad, withdrawn'] },
        { id: 'support', label: 'Support person present', type: 'text' },
        { id: 'comment', label: 'Comment', type: 'textarea' }
      ] }
    ]
  },

  // Quantitative blood loss, Skills Day: students guess each pad first (qbl-est, locked once signed),
  // then weigh it (qbl). The lab scale reads kg: soiled kg − clean blue pad kg = blood loss; 1 kg = 1,000 mL.
  'qbl-est': {
    title: 'QBL — Estimate (before weighing)',
    intro: 'Look at each soiled pad and estimate the blood on it, in mL. Do not weigh yet. When you Sign & Save, your estimate is locked; then the weighed QBL opens.',
    sections: ['A', 'B'].map(p => ({ id: 'p' + p.toLowerCase(), title: 'Pad ' + p, fields: [
      { id: 'est', label: 'Estimated blood loss (mL)', type: 'number', min: 0, max: 5000 }] }))
      .concat([{ id: 'tot', title: 'Total', fields: [{ id: 'est', label: 'Estimated total, pads A and B (mL)', type: 'number', min: 0, max: 20000 }] }])
  },
  qbl: {
    title: 'Quantitative Blood Loss (QBL) — Weighed',
    intro: 'Weigh each soiled pad on the lab scale (kg). Soiled weight − clean blue pad weight = blood loss in kg; 1 kg = 1,000 mL (1 g = 1 mL). Add the pads for the cumulative QBL in mL.',
    sections: [{ id: 'clean', title: 'Clean (dry) blue pad', info: (() => {
      const kg = (window.EHR_CONFIG || {}).skillsCleanPadKg;
      if (kg == null || kg === '') return '<strong>Clean blue pad weight:</strong> posted at the station — use it for every pad.';
      const g = Math.round(kg * 1000 * 10) / 10;
      const kgTxt = Number(kg.toFixed(2)) === kg ? kg.toFixed(2) : String(kg);
      return `<strong>Clean blue pad weight:</strong> ${kgTxt} kg = ${g} g = ${g} mL — subtract it from each soiled pad.`;
    })(), fields: [] }].concat(['A', 'B'].map(p => ({ id: 'p' + p.toLowerCase(), title: 'Pad ' + p, fields: [
      { id: 'wet', label: 'Soiled (wet) weight (kg)', type: 'number', min: 0, step: 0.001 },
      { id: 'ml', label: 'Blood loss (mL)', type: 'number', min: 0 }] })))
      .concat([{ id: 'tot', title: 'Totals', fields: [
        { id: 'cumulative', label: 'Cumulative QBL — pads A and B (mL)', type: 'number', min: 0 },
        { id: 'action', label: 'Action', type: 'select', options: ['Within expected range — continue monitoring', 'Notified charge nurse', 'Notified provider'] },
        { id: 'comment', label: 'Comment', type: 'textarea' }] }])
  },

  pews: {
    title: 'Pediatric Early Warning Score (PEWS)',
    scored: 'pews',
    sections: [
      { id: 'p', title: 'PEWS', fields: [
        { id: 'behavior', label: 'Behavior', type: 'score', options: [['Playing / appropriate', 0], ['Sleeping', 1], ['Irritable', 2], ['Lethargic / confused, or reduced response to pain', 3]] },
        { id: 'cv', label: 'Cardiovascular', type: 'score', options: [['Pink, or capillary refill 1–2 seconds', 0], ['Pale, or capillary refill 3 seconds', 1], ['Gray, or capillary refill 4 seconds, or heart rate 20 above normal', 2], ['Gray and mottled, or capillary refill 5 seconds or more, or heart rate 30 above normal, or bradycardia', 3]] },
        { id: 'resp', label: 'Respiratory', type: 'score', options: [['Within normal parameters, no retractions', 0], ['More than 10 above normal, using accessory muscles, or 30% or more FiO₂, or 3 L/min or more', 1], ['More than 20 above normal with retractions, or 40% or more FiO₂, or 6 L/min or more', 2], ['5 below normal with sternal retractions, tugging, or grunting, or 50% or more FiO₂, or 8 L/min or more', 3]] },
        { id: 'extra', label: 'Nebulizers every 15 minutes or persistent vomiting after surgery', type: 'score', options: [['No', 0], ['Yes', 2]] }
      ] },
      { id: 'add', title: 'Add 1 point for each', note: 'Added to the PEWS total (used in many modified PEWS tools; match your agency’s version).', fields: [
        { id: 'parent', label: 'Parent / family concern', type: 'score', options: [['No', 0], ['Yes', 1]] },
        { id: 'chemo', label: 'Receiving chemotherapy', type: 'score', options: [['No', 0], ['Yes', 1]] },
        { id: 'vent', label: 'Ventilated, or high-flow airway / respiratory support', type: 'score', options: [['No', 0], ['Yes', 1]] }
      ] },
      { id: 'n', title: 'Notes', fields: [
        { id: 'action', label: 'Action taken', type: 'textarea' }
      ] }
    ]
  },

  // FLACC behavioral pain scale (ages 2 months to 7 years, or patients unable to self-report).
  flacc: {
    title: 'FLACC Pain Scale',
    scored: 'flacc',
    sections: [
      { id: 'f', title: 'FLACC', fields: [
        { id: 'face', label: 'Face', type: 'score', options: [['No particular expression or smile', 0], ['Occasional grimace or frown, withdrawn, disinterested', 1], ['Frequent to constant quivering chin, clenched jaw', 2]] },
        { id: 'legs', label: 'Legs', type: 'score', options: [['Normal position or relaxed', 0], ['Uneasy, restless, tense', 1], ['Kicking, or legs drawn up', 2]] },
        { id: 'activity', label: 'Activity', type: 'score', options: [['Lying quietly, normal position, moves easily', 0], ['Squirming, shifting back and forth, tense', 1], ['Arched, rigid, or jerking', 2]] },
        { id: 'cry', label: 'Cry', type: 'score', options: [['No cry (awake or asleep)', 0], ['Moans or whimpers; occasional complaint', 1], ['Crying steadily, screams or sobs, frequent complaints', 2]] },
        { id: 'consol', label: 'Consolability', type: 'score', options: [['Content, relaxed', 0], ['Reassured by occasional touching, hugging, or being talked to; distractible', 1], ['Difficult to console or comfort', 2]] }
      ] },
      { id: 'n', title: 'Notes', fields: [
        { id: 'interventions', label: 'Comfort measures / interventions', type: 'textarea' }
      ] }
    ]
  }
};

// Interpretation of scored tools (total -> text).
window.SCORE_INTERP = {
  braden: t => t <= 9 ? 'Very high risk' : t <= 12 ? 'High risk' : t <= 14 ? 'Moderate risk' : t <= 18 ? 'Mild risk' : 'No risk',
  morse: t => t >= 45 ? 'High fall risk' : t >= 25 ? 'Moderate fall risk' : 'Low fall risk',
  gcs: t => t <= 8 ? 'Severe (≤ 8)' : t <= 12 ? 'Moderate (9–12)' : 'Mild (13–15)',
  // Faculty: match these action levels to ATU / clinical-agency policy.
  pews: t => t >= 5 ? 'Call rapid response; notify provider' : t === 4 ? 'Notify charge nurse and provider; reassess every hour' : t === 3 ? 'Notify charge nurse; increase monitoring' : 'Continue routine monitoring',
  flacc: t => t === 0 ? 'Relaxed and comfortable' : t <= 3 ? 'Mild discomfort' : t <= 6 ? 'Moderate pain' : 'Severe pain or discomfort'
};
