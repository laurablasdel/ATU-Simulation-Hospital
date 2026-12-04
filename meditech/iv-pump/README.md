# Level 2 Skills Day IV pump

The practice IV pump for the IV station of the Level 2 Skills Day activity (`../skills-level2.html`).
The guide's **Open the IV pump** button opens `iv-pump/` in its own tab. It opens straight to the
modular pump in the **Level 2 Skills Day: Natasha Romanoff** mode:

- L&D / Postpartum profile, patient ID 0412
- Lactated Ringer's 250 mL at 125 mL/hr (VTBI 250), Channel A
- Cefazolin 2 g / 250 mL as a secondary over 30 minutes (500 mL/hr)

The pump's checklist is practice only. It does not report a score; the EHR charting is the record.

## Source

Copied from [LauraJobe/IV-INFUSION-PUMPS](https://github.com/LauraJobe/IV-INFUSION-PUMPS) (commit f2f9da5), with these changes:

- `js/scenarios.js`: the `skills-l2` mode (Natasha), and, on this page only, LR 250 mL and cefazolin
  2 g / 250 mL in the L&D profile with a cefazolin soft limit of 500 mL/hr.
- `index.html`: built from the pump's single-pump page; no SCORM reporting (`scorm.js` is left out so the
  pump never talks to Blackboard), no home-screen manifest, and file links versioned (`?v=`).
- `js/app.js`: `noOffline` setting so the page does not install the pump's offline service worker.

The other pump engines (`spectrum.js`, `plum.js`, `space.js`, `syringe.js`) are loaded because the pump's
app script expects them; students only see the modular pump.

For education only. Not affiliated with or endorsed by any pump manufacturer. Drug concentrations and
limits are teaching values.
