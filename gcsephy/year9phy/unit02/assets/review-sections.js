/* Unit review in sections (workbook.html?review): five one-page summaries, each followed by its
   questions, then the mark scheme on the last page. About 40 marks for about 50 minutes; no Triple
   section (the only Triple-only content is the cooling cups practical). Most questions are the unit's
   earlier review questions (UNIT.review), split into marked parts with a mark scheme entry (ms) each.
   Maths is LaTeX for MathJax, as in the rest of the unit. Load after content.js and figures.js. */
(function () {
  "use strict";

  const R = String.raw;
  const F = window.EnergyFigures;
  const U = window.UNIT;
  const G = "Gravitational field strength = 9.8 N/kg";
  const frame3 = [["Equation"], ["Substitute"], ["Answer", "unit:"]];
  const frameRe = [["Equation"], ["Rearrange"], ["Substitute"], ["Answer", "unit:"]];
  const msFig = (svg) => `<div class="ms-fig">${svg}</div>`;
  const eq = (e, words, units) => ({ t: "eq", eq: e, words, units });
  const eqRow = (...cards) => ({ t: "html", h: `<div class="eq-row" style="--n:${cards.length}">${cards.map((c) => `<div class="eq-card stack"><div class="eq">${c.eq}</div><div class="words">${c.words}</div><div class="units">${c.units}</div></div>`).join("")}</div>` });
  // Equation cards straight from the toolkit (content.js), without their triangles.
  const card = (lesson, i = 0) => { const e = U.equations.filter((x) => x.lesson === lesson)[i]; return eq(e.eq, e.words, e.units); };

  const sections = [
    { title: "Energy stores, transfers and systems",
      learn: [
        { t: "key", h: "Energy is never made or destroyed. <strong>Stores hold energy. Transfers move it</strong> from one store to another. Energy is measured in <strong>joules (J)</strong>." },
        { t: "sub", h: "The five main energy stores" },
        { t: "compare", head: ["Store", "Energy is stored because…", "Example"], rows: [
          ["Kinetic", "the object is moving", "a rolling football"],
          ["Gravitational potential", "the object is raised up", "a book on a high shelf"],
          ["Elastic potential", "the object is stretched or squashed", "a drawn bow"],
          ["Thermal", "the object is hot", "a cup of tea"],
          ["Chemical", "of the substances it is made of", "food, fuel, a battery"],
        ] },
        { t: "sub", h: "Four ways to transfer energy" },
        { t: "compare", head: ["Transferred…", "What happens", "Example"], rows: [
          ["mechanically", "a force moves something", "pushing a trolley"],
          ["electrically", "a current flows", "a battery lighting a lamp"],
          ["by heating", "a hotter object warms a colder one", "a hob heating a pan"],
          ["by waves", "light, infrared or sound carries it", "the Sun warming your face"],
        ] },
        { t: "list", items: ["Light, sound and electricity are <strong>not</strong> stores: they are ways energy is transferred."] },
        { t: "sub", h: "Systems" },
        { t: "list", items: ["A <strong>system</strong> is the object, or group of objects, that we choose to study.", "In a <strong>closed system</strong> no energy gets in or out, so the total energy stays the same."] },
        { t: "steps", items: ["Which store <strong>empties</strong>?", "Which store <strong>fills</strong>?", "<strong>How</strong> is the energy transferred: mechanically, electrically, by heating or by waves?"] },
      ],
      questions: [
        { p: "Draw <strong>one</strong> line from each object to the energy store that is filling up.", marks: 3,
          match: { left: ["a book being lifted onto a shelf", "a bow being pulled back", "a cup of tea being heated"], right: ["elastic potential store", "thermal store", "gravitational potential store"], a: [[0, 2], [1, 0], [2, 1]] },
          ms: "book: gravitational potential store (1)<br>bow: elastic potential store (1)<br>tea: thermal store (1)" },
        { p: "Draw a ring around the correct answer in each box.", marks: 2,
          ring: [["Light is", ["an energy store", "a way energy is transferred"], 1], ["In a closed system, the total energy", ["increases", "stays the same", "decreases"], 1]],
          ms: "a way energy is transferred (1)<br>stays the same (1)" },
        { p: "A battery-powered fan is switched on. Describe the useful energy transfer.", marks: 2, lines: 2,
          ms: "Energy is transferred electrically from the chemical store of the battery (1)<br>to the kinetic store of the fan blades (1)" },
      ] },

    { title: "The kinetic and gravitational potential stores",
      learn: [
        { t: "key", h: "A moving object has energy in its <strong>kinetic store</strong>. A raised object has energy in its <strong>gravitational potential store</strong>." },
        eqRow(card(2), card(3)),
        card(2, 1),
        { t: "sub", h: "The kinetic store" },
        { t: "list", items: ["Mass in kg, speed in m/s, energy in J. Grams to kilograms: divide by 1000.", R`Square the speed first: \(v^2 = v \times v\). Then multiply by the mass and by 0.5.`, "Only the speed is squared: 2 × the speed gives 4 × the energy; 2 × the mass gives 2 × the energy."] },
        { t: "sub", h: "The gravitational potential store" },
        { t: "list", items: [R`\(g = 9.8\) N/kg: gravity pulls each kilogram down with a force of 9.8 N.`, "Use the height <strong>gained</strong>, in metres.", R`Rearranged: \(h = \dfrac{E_p}{m\,g}\) and \(m = \dfrac{E_p}{g\,h}\).`, "Twice the height or twice the mass gives twice the energy."] },
      ],
      questions: [
        { p: R`A dog runs 240 m in 30 s. Calculate the speed of the dog. Use \(\text{speed} = \dfrac{\text{distance}}{\text{time}}\)`, marks: 2, frame: frame3,
          ms: R`\(\text{speed} = \dfrac{\text{distance}}{\text{time}} = \dfrac{240}{30}\) (1)<br>speed = 8.0 m/s (1)` },
        { p: R`A car of mass 1200 kg travels at 15 m/s. Calculate the energy in the kinetic store of the car. Use \(E_k = \tfrac{1}{2}\,m\,v^2\)`, marks: 3, frame: frame3,
          ms: R`\(E_k = \tfrac{1}{2}\,m\,v^2\) (1)<br>\(E_k = \tfrac{1}{2} \times 1200 \times 15^2\) (1)<br>\(E_k = 135\,000\) J (1)` },
        { p: "A climber of mass 60 kg climbs 12 m up a rock face. Calculate the energy transferred to the climber's gravitational potential store. " + G, marks: 3, frame: frame3,
          ms: R`\(E_p = m\,g\,h\) (1)<br>\(E_p = 60 \times 9.8 \times 12\) (1)<br>\(E_p = 7056\) J (accept 7100 J) (1)` },
      ] },

    { title: "Springs and the elastic potential store",
      learn: [
        { t: "key", h: "<strong>Hooke's law:</strong> the extension of a spring is directly proportional to the force on it, up to the <strong>limit of proportionality</strong>. Double the force, double the extension." },
        eqRow(card(4), card(5)),
        { t: "sub", h: "Stretching springs" },
        { t: "split", left: [
          { t: "list", items: ["Two forces are needed to stretch, squash or bend an object.", "Extension = stretched length − original length. Convert cm to m: divide by 100.", R`On a force–extension graph (force on the y-axis) the straight part goes through the origin, and its gradient is \(k\).`, "Beyond the limit of proportionality the line curves.", "<strong>Elastic</strong> deformation: the object goes back to its original shape. <strong>Inelastic</strong>: it stays stretched."] }],
          right: [{ t: "fig", cls: "fig-small", h: F.extension() }] },
        { t: "sub", h: "The elastic potential store" },
        { t: "list", items: ["The work done stretching a spring is stored in its elastic potential store.", R`Given a force and an extension? Find \(k = \dfrac{F}{e}\) first.`, "Only the extension is squared: 2 × the extension gives 4 × the energy.", "The equation works only up to the limit of proportionality."] },
      ],
      questions: [
        { p: "A student hangs weights on a spring and measures its extension.",
          table: { head: ["Force / N", "0", "1.0", "2.0", "3.0", "4.0", "5.0"], rows: [["Extension / cm", "0", "2.0", "4.0", "6.0", "8.0", "10.9"]] },
          after: [
            { t: "part", p: R`(a) Calculate the spring constant. Use the reading at 2.0 N, and \(F = k\,e\)`, marks: 3, frame: frameRe,
              ms: R`\(F = k\,e\), so \(k = \dfrac{F}{e}\) (1)<br>\(k = \dfrac{2.0}{0.040}\) (extension in metres) (1)<br>\(k = 50\) N/m (1)` },
            { t: "part", p: R`(b) Calculate the energy in the elastic potential store when the extension is 0.060 m. Use \(E_e = \tfrac{1}{2}\,k\,e^2\)`, marks: 2, frame: frame3,
              ms: R`\(E_e = \tfrac{1}{2} \times 50 \times 0.060^2\) (1)<br>\(E_e = 0.090\) J (1)<br>Allow ecf from (a).` },
            { t: "part", p: "(c) Explain what the result at 5.0 N shows.", marks: 1, lines: 2,
              ms: "The extension is no longer proportional to the force (it would be 10.0 cm), so the limit of proportionality has been passed (1)" },
          ] },
      ] },

    { title: "Conservation of energy and power",
      learn: [
        { t: "key", h: "<strong>Conservation of energy:</strong> energy can be transferred usefully, stored or dissipated, but it cannot be created or destroyed." },
        { t: "sub", h: "A falling ball" },
        { t: "list", items: ["Falling: energy is transferred from the G.P.E. store to the kinetic store. Rising: the other way.", "Ignoring air resistance, the energy gained by the kinetic store equals the energy lost from the G.P.E. store.", "On an energy bar chart the bars change, but the total stays the same.", "Real systems dissipate some energy to the thermal store of the surroundings, so a ball never bounces back to its starting height."] },
        { t: "figs", cols: 3, items: [F.barChart({ max: 20, step: 5, title: "released", values: [20, 0, 0] }), F.barChart({ max: 20, step: 5, title: "half-way down", values: [10, 10, 0] }), F.barChart({ max: 20, step: 5, title: "just before landing", values: [0, 20, 0] })] },
        { t: "sub", h: "Power" },
        card(7),
        { t: "list", items: ["Power is the rate of energy transfer: the energy transferred each second.", "1 W = 1 J/s, and 1 kW = 1000 W. Time in seconds: minutes × 60.", R`Rearranged: \(E = P\,t\) and \(t = \dfrac{E}{P}\).`, "A more powerful machine transfers the same energy in less time."] },
      ],
      questions: [
        { p: "A ball of mass 0.50 kg is dropped from a height of 3.2 m. " + G,
          after: [
            { t: "part", p: "(a) Calculate the energy in the ball's gravitational potential store before it is dropped.", marks: 2, frame: frame3,
              ms: R`\(E_p = m\,g\,h = 0.50 \times 9.8 \times 3.2\) (1)<br>\(E_p = 15.68\) J (accept 15.7 J) (1)` },
            { t: "part", p: "(b) Ignoring air resistance, state the energy in the ball's kinetic store just before it hits the ground.", marks: 1, lines: 1,
              ms: "15.7 J, the same as the energy lost from the gravitational potential store (1)<br>Allow ecf from (a)." },
            { t: "part", p: "(c) The ball bounces back to a height of only 2.4 m. Explain why, using the idea of conservation of energy.", marks: 2, lines: 2,
              ms: "Energy is not destroyed, but some is dissipated (1)<br>to the thermal store of the ball and the surroundings / by sound when it hits the ground (1)" },
          ] },
        { p: "A motor lifts a load. It transfers 4800 J to the load in 12 s.",
          after: [
            { t: "part", p: R`(a) Calculate the power of the motor. Use \(P = \dfrac{E}{t}\)`, marks: 2, frame: frame3,
              ms: R`\(P = \dfrac{E}{t} = \dfrac{4800}{12}\) (1)<br>\(P = 400\) W (1)` },
            { t: "part", p: "(b) A 600 W motor transfers the same 4800 J. Calculate how long it takes.", marks: 2, frame: frameRe,
              ms: R`\(P = \dfrac{E}{t}\), so \(t = \dfrac{E}{P} = \dfrac{4800}{600}\) (1)<br>\(t = 8.0\) s (1)` },
          ] },
      ] },

    { title: "Wasted energy and efficiency",
      learn: [
        { t: "key", h: "Efficiency is <strong>never more than 1</strong> (100%) and has no unit. Change a percentage to a decimal before using it: 25% = 0.25." },
        card(9),
        { t: "sub", h: "Reducing wasted energy" },
        { t: "list", items: ["Dissipated (“wasted”) energy usually goes to the thermal store of the surroundings.", "<strong>Lubricate</strong> moving parts (less friction) and <strong>streamline</strong> vehicles (less air resistance).", "A material with a higher <strong>thermal conductivity</strong> transfers energy faster by conduction.", "A house cools more slowly if its walls are <strong>thicker</strong> and have a <strong>lower</strong> thermal conductivity. Loft insulation, cavity-wall insulation and double glazing trap air."] },
        { t: "sub", h: "Sankey diagrams" },
        { t: "split", left: [
          { t: "list", items: ["The <strong>width</strong> of each arrow shows the amount of energy.", "Useful energy goes <strong>straight on</strong>. Wasted energy <strong>bends away</strong>.", "Input = useful + wasted. Here: 100 J = 20 J + 80 J.", R`Efficiency = \(\dfrac{20}{100}\) = 0.20 (20%).`] }],
          right: [{ t: "fig", cls: "fig-small", h: F.sankey({ input: 100, useful: 20, wasted: 80, s: 1.4, useLabel: "by light", wasteLabel: "heating the room" }) }] },
      ],
      questions: [
        { p: "A family wants to waste less energy heating their house. Describe how energy is transferred out of the house, and explain <strong>three</strong> ways to reduce the energy wasted.", marks: 6, type: "6-mark question", lines: 9,
          ms: "Level 3 (5–6): how energy leaves, and three ways each linked to a lower rate of transfer<br>Level 2 (3–4): two ways with some explanation<br>Level 1 (1–2): ways listed, little explanation<br>Points: heating from the warm house to the colder surroundings through walls, roof, windows and gaps; loft or cavity-wall insulation, double glazing: low thermal conductivity / trapped air, so a lower rate; thicker walls; draught excluders" },
        { p: "A kettle is supplied with 2000 J. It transfers 1700 J to the thermal store of the water.",
          after: [
            { t: "part", p: "(a) Calculate the efficiency of the kettle.", marks: 2, frame: frame3,
              ms: R`\(\text{efficiency} = \dfrac{\text{useful output}}{\text{total input}} = \dfrac{1700}{2000}\) (1)<br>efficiency = 0.85 or 85% (1)` },
            { t: "part", p: "(b) Draw a Sankey diagram for the kettle. Label each arrow with its energy.", marks: 2, box: 40, grid: true,
              ms: `2000 J in, 1700 J useful straight on and 300 J wasted bending away (1)<br>Arrow widths in proportion to the energy (1)${msFig(F.sankey({ input: 2000, useful: 1700, wasted: 300, s: 0.06, useLabel: "water", wasteLabel: "surroundings" }))}` },
          ] },
      ] },
  ];

  // Keep each value on the same line as its unit in prompt text (not inside the maths); the mark
  // scheme prints from ms, so a and frameA leave the questions.
  const NB = /(\d) (?=(?:kg|kJ|kW|N\/kg|N\/m|m\/s|cm|m|s|J|W|N|g|%|minutes)(?![A-Za-z]))/g;
  const fix = (p) => p.split(/(\\\(.*?\\\))/).map((x, i) => (i % 2 ? x : x.replace(NB, "$1 "))).join("");
  const tidy = (b) => {
    const out = Object.assign({}, b, b.p ? { p: fix(b.p) } : {}, b.after ? { after: b.after.map(tidy) } : {});
    delete out.a;
    delete out.frameA;
    return out;
  };
  sections.forEach((s) => { s.questions = s.questions.map(tidy); });

  U.reviewSections = { minutes: 50, sections };
})();
