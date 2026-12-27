/* Unit review in sections (workbook.html?review): six one-page summaries, each followed by its
   questions, then background radiation, medical uses, fission and fusion (Triple Science only) and the
   mark scheme on the last page. About 40 Combined marks for about 50 minutes. Most questions are the
   unit's earlier review questions (UNIT.review), split into marked parts with a mark scheme entry (ms)
   each. Load after reference.js. */
(function () {
  "use strict";

  const { F, N, ALPHA, BETA, GAMMA, NEUTRON, EQ, dfig, deckFig, fission } = window.WB;
  const U = window.UNIT;
  const R = U.review;
  const X = U.extension;
  // This unit has no equations to learn; the review's equation box is then left out.
  const halving = [["Half-lives"], ["Halve"], ["Answer", "unit:"]];
  const msFig = (svg) => `<div class="ms-fig">${svg}</div>`;
  const reuse = (q, extra) => Object.assign({}, q, extra);

  const sections = [
    { title: "Atoms, isotopes and ions",
      learn: [
        { t: "key", h: "An atom has a tiny, positive <strong>nucleus</strong> of protons and neutrons, with electrons in energy levels around it. It has the same number of electrons as protons, so <strong>no overall charge</strong>." },
        { t: "compare", head: ["Particle", "Relative charge", "Relative mass", "Where"], rows: [
          ["Proton", "+1", "1", "nucleus"], ["Neutron", "0", "1", "nucleus"], ["Electron", "−1", "very small", "energy levels around the nucleus"]] },
        { t: "list", items: ["Radius of an atom: about 1 × 10<sup>−10</sup> m. The nucleus is less than 1/10 000 of that, but holds almost all the mass."] },
        { t: "sub", h: "Reading the symbol" },
        { t: "split", cls: "wide-fig", left: [{ t: "fig", h: deckFig("notation", "", "", 40) }], right: [
          { t: "list", items: ["<b>Mass number</b> (top) = protons + neutrons.", "<b>Atomic number</b> (bottom) = protons. It decides the element.", "Neutrons = mass number − atomic number.", `Example: ${N(23, 11, "Na")} has 11 protons, 12 neutrons and 11 electrons.`] }] },
        { t: "sub", h: "Isotopes and ions" },
        { t: "list", items: ["<b>Isotopes</b>: atoms of the same element with the same number of protons but different numbers of neutrons, such as " + N(12, 6, "C") + " and " + N(14, 6, "C") + ".", "<b>Positive ion</b>: an atom that has lost one or more outer electrons. The nucleus does not change.", "Losing 2 electrons gives a charge of +2."] },
      ],
      questions: [
        reuse(R[0], { ms: "Proton: +1, nucleus (1)<br>Neutron: 1, nucleus (1)<br>Electron: −1, energy levels around the nucleus (1)" }),
        { p: `An atom of cobalt is ${N(59, 27, "Co")}.`,
          after: [
            { t: "part", p: "(a) Give the numbers of protons, neutrons and electrons in the atom.", marks: 1, lines: 1,
              ms: "27 protons, 32 neutrons, 27 electrons (1)" },
            { t: "part", p: "(b) The atom loses two electrons. Give the number of electrons in the ion and the charge of the ion.", marks: 2, lines: 1,
              ms: "25 electrons (1)<br>Charge +2 (1)" },
          ] },
        reuse(R[2], { ms: "Both have 17 protons, so the same element (1)<br>Different numbers of neutrons: 18 and 20 (1)" }),
      ] },

    { title: "Models of the atom",
      learn: [
        { t: "key", h: "A scientific model changes when new evidence does not fit it. Each model of the atom was <strong>replaced</strong> or <strong>improved</strong> by new experiments." },
        { t: "figs", cols: 4, items: [
          deckFig("mini-solid", "<b>Before 1897</b><br>Tiny solid spheres", "", 26),
          deckFig("mini-plum", "<b>1904</b><br>Plum pudding: a ball of positive charge with electrons in it", "", 26),
          deckFig("mini-nuclear", "<b>1911</b><br>Nuclear model: from alpha scattering", "", 26),
          deckFig("mini-bohr", "<b>1913</b><br>Bohr model: electrons in energy levels", "", 26)] },
        { t: "sub", h: "Alpha particle scattering" },
        { t: "p", h: "Alpha particles were fired at a very thin gold foil. The plum pudding model predicted that they would all pass straight through." },
        { t: "compare", head: ["Observation", "Conclusion"], rows: [
          ["Most went straight through", "The atom is mostly empty space"],
          ["Some were deflected", "The centre is positive: it repels the positive alpha particles"],
          ["A very few bounced back", "The mass and charge are in a tiny centre: the nucleus"]] },
        { t: "sub", h: "Energy levels and the neutron" },
        { t: "list", items: ["Bohr: electrons orbit the nucleus at fixed distances, called energy levels. His calculations agreed with experiments.", "An electron that <b>absorbs</b> electromagnetic radiation moves to a higher energy level, further from the nucleus.", "An electron that <b>emits</b> electromagnetic radiation moves to a lower energy level, closer to the nucleus.", "Later experiments showed the positive charge is shared between protons (1919). In 1932 Chadwick showed that neutrons exist."] },
      ],
      questions: [
        reuse(R[3], { ms: "Level 3 (5–6): each result linked to a conclusion, and why plum pudding failed.<br>Level 2 (3–4): some results linked to conclusions.<br>Level 1 (1–2): results or conclusions stated.<br>Points: plum pudding predicted almost no deflection; most straight through, so mostly empty space; some deflected, so positive centre; a few bounced back, so mass in a tiny centre; so replaced by the nuclear model." }),
        reuse(R[4], { ms: "Moves to a lower energy level (1)<br>Closer to the nucleus (1)" }),
      ] },

    { title: "Radioactive decay and nuclear equations",
      learn: [
        { t: "key", h: "Some nuclei are <strong>unstable</strong>. They give out radiation to become more stable. Decay is <strong>random</strong>: you cannot predict which nucleus will decay next, or when." },
        { t: "list", items: ["<b>Activity</b>: the rate at which a source of unstable nuclei decays. Unit: becquerel (Bq); 1 Bq = 1 decay per second.", "<b>Count rate</b>: the number of decays recorded each second by a detector, such as a Geiger–Müller tube."] },
        { t: "sub", h: "Four kinds of nuclear radiation" },
        { t: "compare", head: ["Emitted", "What it is", "Symbol", "Mass number", "Atomic number"], rows: [
          ["Alpha (α)", "2 protons + 2 neutrons: a helium nucleus", ALPHA, "− 4", "− 2"],
          ["Beta (β)", "a fast electron from the nucleus: a neutron turns into a proton", BETA, "no change", "+ 1"],
          ["Gamma (γ)", "electromagnetic radiation from the nucleus", GAMMA, "no change", "no change"],
          ["Neutron (n)", "a neutron", NEUTRON, "− 1", "no change"]] },
        { t: "sub", h: "Nuclear equations" },
        { t: "list", items: ["The top numbers add up to the same total on both sides, and so do the bottom numbers.", "If the atomic number changes, a new element forms."] },
        { t: "html", h: EQ([N(226, 88, "Ra"), "→", N(222, 86, "Rn"), "+", ALPHA], "alpha") },
        { t: "html", h: EQ([N(14, 6, "C"), "→", N(14, 7, "N"), "+", BETA], "beta") },
      ],
      questions: [
        { p: "Draw a ring around the correct answer in each box.", marks: 2,
          fill: ["It is {{possible|impossible*}} to predict when one unstable nucleus will decay.", "The activity of a source is measured in {{becquerels*|counts|joules}}."],
          ms: "impossible (1)<br>becquerels (1)" },
        reuse(R[5], { ms: `Th: mass number 234 (1)<br>atomic number 90 (1)<br>Xe: 131 and 54 (1)<br>Beta particle ${BETA} (1)` }),
      ] },

    { title: "Properties and uses of radiation",
      learn: [
        { t: "key", h: "Nuclear radiation is <strong>ionising</strong>: it knocks electrons off atoms. <strong>More ionising → less penetrating</strong>, because the radiation loses its energy faster." },
        { t: "compare", head: ["", "Alpha (<span class='nocase'>α</span>)", "Beta (<span class='nocase'>β</span>)", "Gamma (<span class='nocase'>γ</span>)"], rows: [
          ["Charge", "+2", "−1", "0"], ["Ionising", "strongly", "moderately", "weakly"], ["Range in air", "a few cm", "about 1 m", "very far"],
          ["Stopped by", "a sheet of paper, or skin", "a few mm of aluminium", "reduced by thick lead or concrete"]] },
        { t: "fig", h: deckFig("penetration", "", "", 44) },
        { t: "sub", h: "Identifying radiation from absorbers" },
        { t: "list", items: ["Compare each count rate with the one before it, and with the background count rate.", "A big fall with paper: alpha. A big fall with aluminium: beta. Still above background after lead: gamma."] },
        { t: "sub", h: "Choosing a source" },
        { t: "list", items: ["<b>Smoke alarm</b>: alpha ionises the air so a small current flows; smoke absorbs the alpha and the alarm sounds.", "<b>Thickness gauge</b>: paper absorbs some beta, so the count rate changes when the thickness changes.", "Think about penetration, ionising power and half-life."] },
      ],
      questions: [
        reuse(R[6], { ms: "Paper makes almost no difference: no alpha (1)<br>Aluminium reduces the count rate a lot: beta (1)<br>Still above background after lead: gamma (1)" }),
        reuse(R[13], { ms: "Alpha would be stopped completely; gamma would pass through almost unaffected (1)<br>Beta is partly absorbed by the paper (1)<br>So the count rate changes when the thickness changes (1)" }),
      ] },

    { title: "Half-life",
      learn: [
        { t: "key", h: "The <strong>half-life</strong> of a radioactive isotope is the time it takes for the number of unstable nuclei in a sample, or the count rate (or activity), to <strong>halve</strong>." },
        { t: "list", items: ["Decay is random, but a large sample is predictable. In a small sample the numbers vary more."] },
        { t: "sub", h: "From a graph" },
        { t: "split", cls: "wide-fig", left: [{ t: "fig", h: deckFig("half-life", "", "", 44) }], right: [
          { t: "html", h: "<ol class='steps'><li>Read the starting value.</li><li>Halve it.</li><li>Read across to the curve, then down to the time axis.</li><li>Check with a second halving: it takes the same time.</li></ol>" }] },
        { t: "sub", h: "Calculations" },
        { t: "split", cls: "top", left: [
          { t: "list", items: ["Number of half-lives = time ÷ half-life. Use the same units for both.", "Halve the starting value that many times: 800 → 400 → 200 → 100 Bq.", "Net decline = initial − final. As a ratio of the initial value, it is 1 − (½)<sup><em>n</em></sup>."] }],
          right: [{ t: "compare", head: ["Half-lives", "Fraction left", "Net decline"], rows: [["1", "½", "½"], ["2", "¼", "¾"], ["3", "⅛", "⅞"], ["4", "1/16", "15/16"]] }] },
      ],
      questions: [
        { p: R[8].p.replace(" Determine the half-life.", ""), table: R[8].table,
          after: [
            { t: "part", p: "(a) Plot the points on the grid. Draw a smooth curve through them.", marks: 3,
              graph: { w: 130, h: 80, x: [0.5, 2], y: [80, 1], xLabel: "time / hours", yLabel: "count rate / counts per second",
                points: [[0, 640], [1, 453], [2, 320], [3, 226], [4, 160], [5, 113], [6, 80]], fit: (t) => 640 * Math.pow(2, -t / 2), fitRange: [0, 6.4], read: [[2, 320], [4, 160]] },
              ms: "All 7 points correct to within half a small square (2); 5 or 6 correct (1)<br>Smooth curve through the points (1)" },
            { t: "part", p: "(b) Use your graph to determine the half-life. Show on the graph how you found it.", marks: 2, lines: 1,
              ms: "640 → 320 at 2 hours, shown on the graph (1)<br>Half-life = 2 hours (1)" },
          ] },
        { p: "A source has an initial activity of 800 Bq. Its half-life is 3 hours.",
          after: [
            { t: "part", p: "(a) Calculate its activity after 12 hours.", marks: 2, frame: halving,
              ms: "12 ÷ 3 = 4 half-lives (1)<br>800 → 400 → 200 → 100 → 50 Bq (1)" },
            { t: "part", p: "(b) Calculate the net decline in activity after 12 hours, as a ratio of the initial activity.", marks: 1, lines: 1,
              ms: "(800 − 50) ÷ 800 = 15/16 (1)" },
          ] },
      ] },

    { title: "Contamination and irradiation",
      learn: [
        { t: "key", h: "An irradiated object does <strong>not</strong> become radioactive. A contaminated object keeps giving out radiation until the radioactive atoms are removed or have decayed." },
        { t: "compare", head: ["", "Irradiation", "Contamination"], rows: [
          ["What is it?", "exposing an object to nuclear radiation from outside", "unwanted radioactive atoms on or in an object"],
          ["Example", "gamma rays used to sterilise medical equipment", "breathing in radon gas; radioactive dust on skin"]] },
        { t: "sub", h: "How big is the hazard?" },
        { t: "p", h: "Ionising radiation can damage cells and their DNA: cells may die or divide out of control (cancer)." },
        { t: "compare", head: ["Radiation", "Source outside the body", "Source inside the body"], rows: [
          ["Alpha", "low hazard: stopped by the skin", "<strong>most hazardous</strong>: strongly ionising, all its energy goes into nearby cells"],
          ["Beta", "can pass through skin to tissues below", "hazardous: moderately ionising"],
          ["Gamma", "<strong>most hazardous</strong> outside: reaches organs inside", "least hazardous inside: much of it passes out of the body"]] },
        { t: "sub", h: "Staying safe" },
        { t: "list", items: ["Tongs or gloves, distance, short exposure time, lead-lined storage boxes, a dosimeter badge.", "Findings about the effects of radiation must be published and checked by other scientists (peer review)."] },
      ],
      questions: [
        { p: "Is each example irradiation or contamination? Draw a ring around one answer for each.", marks: 2,
          options: { cols: 4, items: [
            { label: "A", text: "Surgical instruments are sterilised with gamma rays.", choice: ["irradiation", "contamination"], c: 0 },
            { label: "B", text: "A person breathes in radon gas.", choice: ["irradiation", "contamination"], c: 1 },
            { label: "C", text: "Radioactive dust sticks to a worker's gloves.", choice: ["irradiation", "contamination"], c: 1 },
            { label: "D", text: "Strawberries are treated with gamma rays to keep them fresh.", choice: ["irradiation", "contamination"], c: 0 }] },
          ms: "A and D irradiation; B and C contamination<br>All four correct (2); two or three correct (1)" },
        reuse(R[11], { ms: "Irradiation: alpha is stopped by the skin or a few cm of air, so low risk (1)<br>The person does not become radioactive (1)<br>Contamination: the source is breathed in or swallowed, so inside the body (1)<br>Strongly ionising alpha damages nearby cells, and it keeps emitting until it decays or is removed (1)" }),
      ] },
  ];

  const triple = { title: "Using the nucleus",
    learn: [
      { t: "key", h: "Background radiation is around us all the time. Radiation <strong>dose</strong> is measured in <strong>sieverts (Sv)</strong>: 1000 millisieverts (mSv) = 1 Sv." },
      { t: "sub", h: "Background radiation and half-life" },
      { t: "list", items: ["<b>Natural</b> sources: rocks (radon gas) and cosmic rays from space. <b>Man-made</b>: fallout from nuclear weapons testing and nuclear accidents.", "The level depends on where you live and on your job. Subtract the background count rate to get the corrected count rate.", "For the same number of nuclei, a short half-life means a high activity that falls quickly; a long half-life means the source stays radioactive for a very long time."] },
      { t: "sub", h: "Nuclear radiation in medicine" },
      { t: "compare", head: ["Use", "How it works"], rows: [
        ["Tracer", "a gamma emitter with a short half-life (such as technetium-99m, 6 hours) is injected or swallowed; a detector outside the body shows where it goes"],
        ["Radiotherapy", "gamma beams from outside, or a source placed inside a tumour, kill cancer cells"]] },
      { t: "p", h: "Doctors weigh the <strong>risk</strong> (damage to healthy cells) against the <strong>benefit</strong>." },
      { t: "sub", h: "Fission and fusion" },
      { t: "split", cls: "wide-fig", left: [{ t: "fig", h: dfig(fission(), "", "", 34) }], right: [
        { t: "list", items: ["<b>Fission</b>: a large nucleus (uranium-235, plutonium-239) absorbs a neutron and splits into two smaller nuclei, 2 or 3 neutrons and gamma rays. Energy is released.", "The neutrons cause more fissions: a <b>chain reaction</b>, controlled in a reactor and uncontrolled in a weapon.", "<b>Fusion</b>: two light nuclei join to form a heavier nucleus. Some mass is converted into energy. Fusion powers the stars."] }] },
    ],
    questions: [
      reuse(X[0].questions[0], { ms: "Natural: rocks / radon gas / cosmic rays (1)<br>Man-made: fallout from weapons testing / nuclear accidents (1)" }),
      reuse(R[7], { ms: "B (1)<br>Gamma passes out of the body to the detector and is weakly ionising (1)<br>Short half-life: lasts for the scan, then the activity soon falls (1)" }),
      reuse(X[1].questions[0], { ms: `A neutron hits a uranium-235 nucleus (1)<br>It splits into two smaller nuclei and 2 or 3 neutrons (1)<br>These neutrons cause more fissions (1)${msFig(F.figure("chain"))}` }),
      { p: "Describe what happens in nuclear fusion.", marks: 2, lines: 2,
        ms: "Two light nuclei join to form a heavier nucleus (1)<br>Some of the mass is converted into energy (1)" },
    ] };

  // Keep each value on the same line as its unit; the mark scheme prints from ms, so a leaves the questions.
  const NB = /(\d) (?=(?:Bq|mSv|Sv|cm|mm|m|s|minutes|hours|days|years)(?![A-Za-z]))/g;
  const tidy = (b) => {
    const out = Object.assign({}, b, b.p ? { p: b.p.replace(NB, "$1 ") } : {}, b.after ? { after: b.after.map(tidy) } : {});
    delete out.a;
    if (out.t === "q") delete out.t;
    return out;
  };
  sections.forEach((s) => { s.questions = s.questions.map(tidy); });
  triple.questions = triple.questions.map(tidy);

  U.reviewSections = { minutes: 50, sections, triple };
})();
