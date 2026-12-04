/* Unit review in sections (workbook.html?review): five one-page summaries, each followed by its
   questions, then static electricity (Triple Science only) and the mark scheme on the last page.
   About 40 Combined marks for about 50 minutes. Most questions are the unit's earlier review questions
   (UNIT.review), split into marked parts with a mark scheme entry (ms) each. Load after content.js. */
(function () {
  "use strict";

  const D = window.Diagrams;
  const U = window.UNIT;
  const frame3 = [["Equation"], ["Substitute"], ["Answer", "unit:"]];
  const frame4 = [["Equation"], ["Rearrange"], ["Substitute"], ["Answer", "unit:"]];
  const convert3 = [["Convert"], ["Equation"], ["Substitute"], ["Answer", "unit:"]];
  const msFig = (svg) => `<div class="ms-fig">${svg}</div>`;
  const eq = (e, words, units) => ({ t: "eq", eq: e, words, units });
  const eqRow = (...cards) => ({ t: "html", h: `<div class="eq-row" style="--n:${cards.length}">${cards.map((c) => `<div class="eq-card stack"><div class="eq">${c.eq}</div><div class="words">${c.words}</div><div class="units">${c.units}</div></div>`).join("")}</div>` });

  // Summary figures.
  const meters = D.circuit({ w: 340, h: 205, wires: ["M40 40 H300 V130 H40 Z", "M110 130 V175 H190 V130"],
    parts: [["battery", 170, 40, "h"], ["resistor", 150, 130, "h"], ["voltmeter", 150, 175, "h"], ["ammeter", 300, 85, "v"]],
    dots: [[110, 130], [190, 130]], caption: "Ammeter in series. Voltmeter in parallel, across the resistor." });
  const standard = D.circuit({ w: 380, h: 220, wires: ["M40 40 H340 V140 H40 Z", "M150 140 V190 H250 V140"],
    parts: [["battery", 110, 40, "h"], ["variable", 260, 40, "h"], ["ammeter", 40, 90, "v"], ["resistor", 200, 140, "h", "test wire"], ["voltmeter", 200, 190, "h"]],
    dots: [[150, 140], [250, 140]], caption: "Measuring resistance: change the current with the variable resistor." });
  const series = D.circuit({ w: 300, h: 165, wires: ["M30 35 H270 V115 H30 Z"],
    parts: [["battery", 150, 35, "h"], ["resistor", 100, 115, "h", "R₁", "b"], ["resistor", 200, 115, "h", "R₂", "b"]], caption: "Series: one loop" });
  const parallel = D.circuit({ w: 300, h: 200, wires: ["M30 35 H270 V110 H30 Z", "M90 110 V165 H210 V110"],
    parts: [["battery", 150, 35, "h"], ["resistor", 150, 110, "h", "R₁"], ["resistor", 150, 165, "h", "R₂", "b"]],
    dots: [[90, 110], [210, 110]], caption: "Parallel: branches" });

  // Answer drawings and blank axes.
  const drawnCircuit = D.circuit({ w: 340, h: 205, wires: ["M40 40 H300 V130 H40 Z", "M90 130 V175 H150 V130"],
    parts: [["cell", 170, 40, "h"], ["lamp", 120, 130, "h"], ["resistor", 230, 130, "h"], ["voltmeter", 120, 175, "h"], ["ammeter", 300, 85, "v"]],
    dots: [[90, 130], [150, 130]] });
  const blankAxes = D.graph({ sketch: true, w: 300, h: 230, x: [-1, 1], y: [-1, 1], xLabel: "p.d. / V", yLabel: "current / A", series: [] });
  const fieldAnswer = U.staticExt.questions[1].a.replace(/<\/svg>[\s\S]*$/, "</svg>");

  const sections = [
    { title: "Circuits, current and charge",
      learn: [
        { t: "key", h: "No complete loop, no current. A gap anywhere stops the current everywhere." },
        { t: "sub", h: "Circuit symbols" },
        { t: "html", h: D.symbolGrid([["cell", "Cell"], ["battery", "Battery"], ["switchOpen", "Switch (open)"], ["switchClosed", "Switch (closed)"], ["lamp", "Lamp"], ["resistor", "Resistor"], ["variable", "Variable resistor"], ["fuse", "Fuse"], ["diode", "Diode"], ["led", "LED"], ["ldr", "LDR"], ["thermistor", "Thermistor"], ["ammeter", "Ammeter"], ["voltmeter", "Voltmeter"]]) },
        { t: "sub", h: "Current is the rate of flow of charge" },
        { t: "split", left: [
          { t: "list", items: ["Charge <b>Q</b> is measured in coulombs (C). Current <b>I</b> is measured in amperes (A).", "1 A means 1 C of charge passes a point every second.", "In a single closed loop, the current is the <b>same everywhere</b>. Current is not used up.", "Time must be in seconds: minutes × 60, hours × 3600."] }],
          right: [{ t: "fig", h: meters }] },
        eq("Q = I t", "charge flow = current × time", "C, A, s"),
      ],
      questions: [
        { p: "Draw a circuit diagram with a cell, a lamp and a resistor connected in series. Include an ammeter to measure the current in the circuit and a voltmeter to measure the potential difference across the lamp.", marks: 3, box: 52, grid: true,
          ms: `Cell, lamp and resistor in one loop (1)<br>Ammeter in series (1)<br>Voltmeter in parallel across the lamp only (1)${msFig(drawnCircuit)}` },
        { p: "A current of 0.80 A flows through a lamp for 2.5 minutes. Calculate the charge that flows.", marks: 3, frame: convert3,
          ms: "t = 2.5 × 60 = 150 s (1)<br>Q = I t = 0.80 × 150 (1)<br>Q = 120 C (1)" },
      ] },

    { title: "Potential difference and resistance",
      learn: [
        { t: "key", h: "Potential difference (p.d.) is the energy transferred per coulomb of charge. 1 V = 1 J per coulomb." },
        eqRow(eq("E = Q V", "energy transferred = charge flow × p.d.", "J, C, V"), eq("V = I R", "p.d. = current × resistance", "V, A, Ω")),
        { t: "sub", h: "Resistance" },
        { t: "list", items: ["Resistance opposes the current. For the same p.d., a bigger resistance means a smaller current.", "To find resistance, measure the p.d. and the current, then use R = V ÷ I.", "An <b>ohmic conductor</b> (a fixed resistor at constant temperature): current is directly proportional to p.d., so its resistance stays the same.", "In a metal, electrons collide with the vibrating ions. A hotter wire has more collisions, so a <b>greater resistance</b>."] },
        { t: "sub", h: "Required practical: resistance of a wire" },
        { t: "split", left: [
          { t: "list", items: ["Independent variable: length of wire. Dependent variable: resistance.", "Control variables: material, diameter (thickness), temperature.", "Read V and I for each length, then R = V ÷ I.", "Keep the current small and switch off between readings, so the wire does not heat up.", "Result: resistance is directly proportional to length."] }],
          right: [{ t: "fig", h: standard }] },
      ],
      questions: [
        { p: "A component transfers 48 J of energy when 8.0 C of charge passes through it.",
          after: [
            { t: "part", p: "(a) Calculate the potential difference across the component.", marks: 2, frame: frame4,
              ms: "E = Q V, so V = E ÷ Q = 48 ÷ 8.0 (1)<br>V = 6.0 V (1)" },
            { t: "part", p: "(b) State what this potential difference means.", marks: 1, lines: 1,
              ms: "6.0 J of energy is transferred for each coulomb of charge (1)" },
          ] },
        { p: "A student investigates how the resistance of a wire depends on its length. One point on the graph of resistance against length is well above the line of best fit.",
          after: [
            { t: "part", p: "(a) Suggest two possible causes.", marks: 2, lines: 2,
              ms: "Any two (1 each):<br>the wire heated up<br>poor contact at a crocodile clip<br>the length or a meter was misread" },
            { t: "part", p: "(b) State what the student should do about this result.", marks: 2, lines: 2,
              ms: "Repeat that reading (1)<br>Leave it out of the line of best fit if it is still anomalous (1)" },
          ] },
      ] },

    { title: "Series and parallel circuits",
      learn: [
        { t: "figs", cols: 2, items: [series, parallel] },
        { t: "compare", head: ["", "Series", "Parallel"], rows: [
          ["Current", "The same through every component", "Branch currents add up to the total current"],
          ["Potential difference", "The supply p.d. is shared between the components", "Each branch has the full supply p.d. across it"],
          ["Total resistance", "Add them: R<sub>total</sub> = R₁ + R₂", "Less than the smallest resistor"],
        ] },
        eq("R<sub>total</sub> = R₁ + R₂", "total resistance of resistors in series (learn it: not on the equation sheet)", "Ω"),
        { t: "list", items: ["In series, the bigger resistor has the bigger share of the p.d.", "Adding a resistor in series increases the total resistance, so the current decreases.", "Adding a resistor in parallel gives the charge another path, so the total resistance decreases and the total current increases."] },
      ],
      questions: [
        { p: "Two 4.0 Ω resistors are connected in series to a 12 V battery.",
          fig: D.circuit({ w: 340, h: 160, wires: ["M40 40 H300 V120 H40 Z"], parts: [["battery", 170, 40, "h", "12 V"], ["resistor", 110, 120, "h", "4.0 Ω", "b"], ["resistor", 230, 120, "h", "4.0 Ω", "b"]] }),
          figCls: "fig-xs",
          after: [
            { t: "part", p: "(a) Calculate the total resistance of the circuit.", marks: 1, lines: 1, ms: "4.0 + 4.0 = 8.0 Ω (1)" },
            { t: "part", p: "(b) Calculate the current in the circuit.", marks: 2, frame: frame3, ms: "V = I R, so I = V ÷ R = 12 ÷ 8.0 (1)<br>I = 1.5 A (1)<br>Allow ecf from (a)." },
            { t: "part", p: "(c) Calculate the potential difference across one resistor.", marks: 1, lines: 1, ms: "V = I R = 1.5 × 4.0 = 6.0 V (1)<br>Allow ecf from (b)." },
          ] },
        { p: "Two lamps are connected in parallel to a 9.0 V battery.",
          fig: D.circuit({ w: 340, h: 210, wires: ["M40 40 H300 V120 H40 Z", "M100 120 V175 H240 V120"], parts: [["battery", 170, 40, "h", "9.0 V"], ["ammeter", 40, 80, "v", "A", "r"], ["lamp", 150, 120, "h", "0.30 A"], ["lamp", 150, 175, "h", "0.45 A", "b"]], dots: [[100, 120], [240, 120]] }),
          figCls: "fig-xs",
          after: [
            { t: "part", p: "(a) State the potential difference across each lamp. Give a reason.", marks: 1, lines: 2, ms: "9.0 V, because each branch of a parallel circuit has the full supply p.d. across it (1)" },
            { t: "part", p: "(b) Determine the reading on ammeter A. Give a reason.", marks: 2, lines: 2, ms: "0.30 + 0.45 = 0.75 A (1)<br>The branch currents add up to the total current (1)" },
          ] },
      ] },

    { title: "I–V characteristics and sensors",
      learn: [
        { t: "p", h: "An I–V graph plots current (y-axis) against potential difference (x-axis). Reversing the supply gives negative values." },
        { t: "figs", cols: 3, items: [
          D.ivSketch("resistor", "<strong>Fixed resistor</strong>: a straight line through the origin. Constant resistance (ohmic)."),
          D.ivSketch("lamp", "<strong>Filament lamp</strong>: gets less steep. The filament heats up, so its resistance increases."),
          D.ivSketch("diode", "<strong>Diode</strong>: current in one direction only. Very high resistance in reverse."),
        ] },
        { t: "sub", h: "Sensing components" },
        { t: "compare", head: ["Component", "Its resistance…", "Used in"], rows: [
          ["Thermistor", "decreases as the temperature increases", "thermostats, fire alarms"],
          ["Light-dependent resistor (LDR)", "decreases as the light intensity increases", "streetlights, night lights"],
        ] },
        { t: "sub", h: "Required practical: I–V characteristics" },
        { t: "list", items: ["Use the measuring circuit from Section 2, with the component in place of the test wire.", "Change the p.d. with the variable resistor and record V and I. Reverse the supply and repeat.", "Plot current against p.d. for a resistor, a filament lamp and a diode."] },
      ],
      questions: [
        { p: "This question is about a diode.",
          after: [
            { t: "part", p: "(a) Sketch the I–V characteristic of a diode on the axes. Include negative values of potential difference.", marks: 2, fig: blankAxes, figCls: "fig-small",
              ms: `Almost zero current for negative p.d. (1)<br>A steep rise above a small positive p.d. (1)${msFig(D.ivSketch("diode"))}` },
            { t: "part", p: "(b) Explain how the I–V characteristic of a diode differs from that of a fixed resistor.", marks: 2, lines: 3,
              ms: "A fixed resistor gives a straight line through the origin in both directions (1)<br>The diode only conducts one way / its resistance is very high in reverse (1)" },
          ] },
        { p: "A thermistor is connected in series with an ammeter and a battery. Explain how the ammeter reading changes as the thermistor cools down.", marks: 3, lines: 4,
          ms: "As it cools, the resistance of the thermistor increases (1)<br>So the total resistance of the circuit increases (1)<br>So the current / ammeter reading decreases (1)" },
      ] },

    { title: "Power and mains electricity",
      learn: [
        { t: "key", h: "Power is the energy transferred per second. 1 W = 1 J per second, and 1 kW = 1000 W." },
        eqRow(eq("P = V I", "power = p.d. × current", "W, V, A"), eq("P = I² R", "power = current² × resistance", "W, A, Ω")),
        eq("E = P t", "energy transferred = power × time", "J, W, s"),
        { t: "sub", h: "Mains electricity" },
        { t: "list", items: ["dc (direct current) flows in one direction only: cells and batteries.", "ac (alternating current) keeps reversing direction. UK mains is ac at about 230 V and 50 Hz."] },
        { t: "compare", head: ["Wire", "Colour", "Job", "p.d."], rows: [
          ["Live", "brown", "Carries the alternating p.d. from the supply", "about 230 V"],
          ["Neutral", "blue", "Completes the circuit", "about 0 V"],
          ["Earth", "green and yellow", "Safety wire: carries a current only if there is a fault", "0 V"],
        ] },
        { t: "list", items: ["Touching the live wire can give a shock: current flows through your body to earth. The live wire is dangerous even when the switch is off."] },
        { t: "sub", h: "The National Grid" },
        { t: "list", items: ["A system of cables and transformers that links power stations to homes.", "Step-up transformers increase the p.d. for transmission. A high p.d. means a small current, so less energy is wasted heating the cables.", "Step-down transformers decrease the p.d. to a safer value for homes."] },
      ],
      questions: [
        { p: "A 1.5 kW heater runs on the 230 V mains for 4.0 minutes.",
          after: [
            { t: "part", p: "(a) Calculate the energy transferred by the heater.", marks: 3, frame: convert3,
              ms: "P = 1500 W and t = 240 s (1)<br>E = P t = 1500 × 240 (1)<br>E = 360 000 J (1)" },
            { t: "part", p: "(b) Calculate the current in the heater.", marks: 2, frame: frame3,
              ms: "P = V I, so I = P ÷ V = 1500 ÷ 230 (1)<br>I = 6.5 A (1)" },
          ] },
        { p: "A kettle has a metal case connected to the earth wire. Explain why the earth wire is needed. Include the role of the fuse in your answer.", marks: 5, lines: 5,
          ms: "If the live wire touches the case (1)<br>the earth wire gives a low-resistance path to earth (1)<br>so a very large current flows (1)<br>which melts the fuse (1)<br>and disconnects the live wire, so the case is safe to touch (1)" },
        { p: "Use the equations P = V I and P = I² R to explain why the National Grid transmits electricity at a very high potential difference.", marks: 3, lines: 3,
          ms: "For the same power, P = V I, so a higher p.d. means a smaller current (1)<br>P = I² R, so a smaller current means much less heating in the cables (1)<br>So less energy is wasted (1)" },
      ] },
  ];

  const ext = U.staticExt;
  const triple = { title: "Static electricity",
    learn: ext.learn,
    questions: [
      Object.assign({}, ext.questions[0], { ms: "Electrons moved from the cloth to the rod (1)<br>The cloth is left positively charged (1)" }),
      Object.assign({}, ext.questions[1], { ms: `Lines radially outwards from the sphere (1)<br>Arrows pointing away from the sphere (1)<br>Lines closest together at the sphere, where the field is strongest (1)${msFig(fieldAnswer)}` }),
      Object.assign({}, ext.questions[2], { ms: "The small sphere is in the electric field of the large sphere (1)<br>Unlike charges attract, so the force is attractive (1)<br>It is a non-contact force (1)<br>The field is stronger closer to the sphere, so the force increases as they get closer (1)" }),
    ] };

  // Keep each value on the same line as its unit; the mark scheme prints from ms, so a leaves the questions.
  const NB = /(\d) (?=(?:kΩ|Ω|mA|kW|V|A|J|C|s|W|minutes)(?![A-Za-z]))/g;
  const tidy = (b) => {
    const out = Object.assign({}, b, b.p ? { p: b.p.replace(NB, "$1 ") } : {}, b.after ? { after: b.after.map(tidy) } : {});
    delete out.a;
    return out;
  };
  sections.forEach((s) => { s.questions = s.questions.map(tidy); });
  triple.questions = triple.questions.map(tidy);

  U.reviewSections = { minutes: 50, sections, triple };
})();
