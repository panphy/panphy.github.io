/* Unit review in sections (workbook.html?review): five one-page summaries, each followed by its
   questions, then pressure and volume of gases (Triple Science only) and the mark scheme on the last page.
   About 40 Combined marks for about 50 minutes. Most questions are the unit's earlier review questions
   (UNIT.review) and Triple Science pages (UNIT.extension), split into marked parts with a mark scheme
   entry (ms) each. Load after reference.js. */
(function () {
  "use strict";

  const R = String.raw;
  const F = window.ParticleFigures;
  const U = window.UNIT;
  const { frame3, frameRe } = window.WB_FRAMES;
  const msFig = (svg) => `<div class="ms-fig">${svg}</div>`;
  const eq = (e, words, units) => ({ t: "eq", eq: e, words, units });
  const eqRow = (...cards) => ({ t: "html", h: `<div class="eq-row" style="--n:${cards.length}">${cards.map((c) => `<div class="eq-card stack"><div class="eq">${c.eq}</div><div class="words">${c.words}</div><div class="units">${c.units}</div></div>`).join("")}</div>` });

  // The earlier review questions, found by their opening words.
  const old = (start) => {
    const q = U.review.find((x) => x.p.startsWith(start));
    if (!q) throw new Error(`Review sections: no review question starting "${start}"`);
    return q;
  };
  // A reused question with its parts given marks and ms (the parent's own marks move to the parts).
  const split = (q, parts) => Object.assign({}, q, { marks: undefined, after: q.after.map((b, i) => Object.assign({}, b, parts[i])) });

  const sections = [
    { title: "Solids, liquids and gases",
      learn: [
        { t: "key", h: "A solid, a liquid and a gas of the same substance contain the <strong>same particles</strong>. Only their arrangement and their motion differ." },
        { t: "fig", cls: "fig-wide", h: F.states() },
        { t: "compare", head: ["", "Solid", "Liquid", "Gas"], rows: [
          ["Arrangement", "very close together, in a regular pattern", "close together, in a random arrangement", "far apart, in a random arrangement"],
          ["Motion", "vibrate about fixed positions", "move around, sliding past each other", "move quickly in all directions"],
          ["Can it be squashed?", "no: the particles are touching", "no: the particles are touching", "yes: there is space between the particles"],
        ] },
        { t: "sub", h: "Changes of state" },
        { t: "list", items: ["Solid to liquid: <strong>melting</strong>. Liquid to solid: <strong>freezing</strong>.", "Liquid to gas: <strong>boiling</strong> (at the boiling point) or <strong>evaporating</strong> (at any temperature, from the surface). Gas to liquid: <strong>condensing</strong>.", "Solid straight to gas: <strong>sublimating</strong>."] },
        { t: "sub", h: "Mass is conserved" },
        { t: "list", items: ["No particles are added or taken away in a change of state, so the <strong>mass stays the same</strong>.", "A change of state is a <strong>physical change</strong>: no new substance is made, and reversing it gives back the original material."] },
      ],
      questions: [
        Object.assign({}, old("Draw <strong>one</strong> line"), { ms: "All three correct (3)<br>Two correct (2)<br>One correct (1)" }),
        { p: "The box shows the particles in a solid. In the empty box, draw the particles of the same substance as a <strong>liquid</strong>.", marks: 2,
          after: [{ t: "split", left: [{ t: "fig", cls: "fig-small", h: F.oneState("solid") }], right: [{ t: "html", h: '<div class="draw-box"></div>' }] }],
          ms: `Particles touching, about the same number and size (1)<br>In a random arrangement (1)${msFig(F.oneState("liquid"))}` },
        { p: "A sealed flask contains 200 g of ice. The ice melts.",
          after: [
            { t: "part", p: "(a) State the mass of the water in the flask.", marks: 1, lines: 1, ms: "200 g (1)" },
            { t: "part", p: "(b) Explain your answer.", marks: 1, lines: 2, ms: "No particles are added or removed, so mass is conserved (1)" },
          ] },
      ] },

    { title: "Gas particles and pressure",
      learn: [
        { t: "key", h: "The <strong>temperature</strong> of a gas is related to the <strong>average kinetic energy</strong> of its molecules. The hotter the gas, the faster its molecules move." },
        { t: "list", items: ["The molecules of a gas are in constant <strong>random motion</strong>: in all directions, at a range of speeds."] },
        { t: "sub", h: "What causes gas pressure?" },
        { t: "split", cls: "narrow-fig", left: [
          { t: "list", items: ["The molecules <strong>collide</strong> with the walls of the container.", "Each collision exerts a small <strong>force</strong> on the wall.", "Billions of collisions every second make a steady force on each square metre of wall: the <strong>pressure</strong>."] }],
          right: [{ t: "fig", h: F.gasBox() }] },
        { t: "sub", h: "Heating a gas at constant volume" },
        { t: "fig", cls: "fig-wide", h: F.gasBox({ pair: true }) },
        { t: "steps", items: ["The average kinetic energy of the molecules increases: they move <strong>faster</strong>.", "They hit the walls <strong>more often</strong>, and each collision exerts a <strong>bigger force</strong>.", "So the <strong>pressure increases</strong>. Cooling the gas does the opposite."] },
      ],
      questions: [
        { p: "Draw a ring around the correct answer in each box.", marks: 2, fill: [
          "The temperature of a gas is related to the average {{kinetic energy*|potential energy|size}} of its molecules.",
          "A sealed container of gas is cooled. The pressure of the gas {{increases|decreases*|stays the same}}.",
        ], ms: "kinetic energy (1)<br>decreases (1)" },
        { p: "Explain how the molecules of a gas exert a pressure on the walls of its container.", marks: 2, lines: 3,
          ms: "The molecules collide with the walls (1)<br>Each collision exerts a force on the wall; the force on each unit area is the pressure (1)" },
        Object.assign({}, old("A sealed metal can"), { ms: "The molecules move faster / their average kinetic energy increases (1)<br>They collide with the walls more often (1)<br>and with more force, so the pressure increases (1)" }),
      ] },

    { title: "Density",
      learn: [
        { t: "key", h: "<strong>Density</strong> is the mass of each unit of volume: the mass of 1 m³ (or of 1 cm³) of the material." },
        eq(R`\(\rho = \dfrac{m}{V}\)`, "density = mass ÷ volume", R`kg/m³, kg, m³ (or g/cm³, g, cm³). Rearranged: \(m = \rho\,V\) and \(V = \dfrac{m}{\rho}\)`),
        { t: "list", items: ["Use one set of units or the other; never mix them. 1.0 g/cm³ = 1000 kg/m³ (water).", "Solids and liquids have high densities: their particles are close together. A gas has a very low density: its particles are far apart.", "Ice is less dense than liquid water, so ice floats."] },
        { t: "sub", h: "Required practical: density" },
        { t: "split", left: [
          { t: "list", items: ["Mass: use a balance that reads zero. Weigh a solid before it gets wet.", "Regular solid: volume = length × width × height.", "Irregular solid: lower it into water. Its volume is the volume of water it displaces.", "Liquid: read its volume from a measuring cylinder; its mass = mass of cylinder and liquid − mass of empty cylinder.", "Read the bottom of the meniscus, at eye level."] }],
          right: [{ t: "fig", h: F.displacement(), cap: "Volume of stone = 68 − 50 = 18 cm³" }] },
      ],
      questions: [
        Object.assign({}, old("The density of aluminium"), { ms: R`\(\rho = \dfrac{m}{V}\), so \(m = \rho\,V\) (1)<br>\(m = 2700 \times 0.040\) (1)<br>\(m = 108\) kg (1)` }),
        split(old("A student measures the density of a metal bolt"), [
          { marks: 3, ms: R`\(V = 52 - 40 = 12\) cm³ (1)<br>\(\rho = \dfrac{m}{V} = \dfrac{93.6}{12}\) (1)<br>\(\rho = 7.8\) g/cm³ (1)` },
          { marks: 2, ms: "No difference (1)<br>Both readings are too high by the same amount, so their difference is unchanged (1)" },
        ]),
      ] },

    { title: "Internal energy and specific latent heat",
      learn: [
        { t: "key", h: "<strong>Internal energy</strong> is the total kinetic energy and potential energy of all the particles that make up a system. Heating increases it, and <strong>either</strong> raises the temperature <strong>or</strong> changes the state." },
        { t: "split", left: [
          { t: "list", items: ["<strong>Sloping sections:</strong> one state, getting hotter. The kinetic energy of the particles increases.", "<strong>Flat sections:</strong> the state is changing. The energy supplied increases the potential energy of the particles, so the temperature stays constant.", "The first flat section is at the <strong>melting point</strong>, the second at the <strong>boiling point</strong>."] }],
          right: [{ t: "fig", h: F.curve("heat") }] },
        { t: "sub", h: "Specific latent heat" },
        { t: "list", items: ["The energy needed to change the state of <strong>1 kg</strong> of a substance with <strong>no change in temperature</strong>, in J/kg.", "Specific latent heat of <strong>fusion</strong>: melting or freezing. Of <strong>vaporisation</strong>: boiling or condensing.", "The same energy is given out when the change goes the other way (freezing, condensing)."] },
        eq(R`\(E = m\,L\)`, "energy for a change of state = mass × specific latent heat", R`J, kg, J/kg. Rearranged: \(L = \dfrac{E}{m}\) and \(m = \dfrac{E}{L}\)`),
      ],
      questions: [
        Object.assign({}, old("State what is meant by the internal energy"), { ms: "The total kinetic energy and potential energy (1)<br>of all the particles in the system (1)" }),
        split(old("A solid is heated at a steady rate"), [
          { marks: 1, ms: "D (1)" },
          { marks: 3, ms: "The substance is melting (1)<br>The energy increases the potential energy of the particles (1)<br>not their kinetic energy, so the temperature is constant (1)" },
        ]),
        Object.assign({}, old("Calculate the energy needed to melt"), { ms: R`\(E = m\,L = 0.25 \times 334\,000\) (1)<br>\(E = 83\,500\) J (1)` }),
      ] },

    { title: "Specific heat capacity",
      learn: [
        { t: "key", h: "The <strong>specific heat capacity</strong> of a substance is the energy needed to raise the temperature of <strong>1 kg</strong> of the substance by <strong>1 °C</strong>." },
        eqRow(eq(R`\(\Delta E = m\,c\,\Delta\theta\)`, "change in thermal energy = mass × specific heat capacity × temperature change", "J, kg, J/kg °C, °C"),
          eq(R`\(E = V\,I\,t\)`, "energy supplied = potential difference × current × time", "J, V, A, s")),
        { t: "list", items: [R`\(\Delta\theta\) is the <strong>change</strong> in temperature: final − starting temperature.`, "Water has a high specific heat capacity (4200 J/kg °C): it takes a lot of energy to warm up."] },
        { t: "sub", h: "Required practical: specific heat capacity" },
        { t: "split", left: [
          { t: "list", items: ["Measure the mass of the block, its temperature rise and the energy supplied (joulemeter, or V, I and t).", R`Then \(c = \dfrac{\Delta E}{m\,\Delta\theta}\).`, "Energy is transferred to the surroundings, so the temperature rise is too small and the value of c is <strong>too high</strong>.", "Insulate the block; put oil in the thermometer hole; record the highest temperature."] }],
          right: [{ t: "fig", h: F.shc({ meter: "vi" }) }] },
        { t: "sub", h: "Heat capacity or latent heat?" },
        { t: "compare", head: ["", "Specific heat capacity", "Specific latent heat"], rows: [["What happens", "the temperature changes", "the state changes, at constant temperature"], ["Unit", "J/kg °C", "J/kg"]] },
      ],
      questions: [
        Object.assign(split(old("A student measures the specific heat capacity"), [
          { marks: 2, ms: R`\(E = V\,I\,t = 12 \times 3.0 \times 300\) (1)<br>\(E = 10\,800\) J (1)` },
          { marks: 3, ms: R`\(\Delta E = m\,c\,\Delta\theta\), so \(c = \dfrac{\Delta E}{m\,\Delta\theta}\) (1)<br>\(c = \dfrac{10\,800}{1.0 \times 20}\) (1)<br>\(c = 540\) J/kg °C (1)<br>Allow ecf from (a).` },
          { marks: 2, lines: 2, ms: "Energy transferred to the surroundings, so the temperature rise was too small (1)<br>Insulate the block (1)" },
        ]), { figCls: "fig-xs" }),
        Object.assign({}, old("Give one similarity"), { lines: 2, ms: "Both are the energy for 1 kg of a substance (1)<br>Heat capacity: a 1 °C temperature change; latent heat: a change of state at constant temperature (1)" }),
      ] },
  ];

  const ext = U.extension;
  const [pv, work] = ext.map((e) => e.questions);
  const triple = { title: "Pressure and volume of gases",
    learn: [
      { t: "key", h: "The pressure of a gas produces a net force <strong>at right angles</strong> to the wall of its container, or to any surface in the gas." },
      { t: "sub", h: "Squashing a gas at constant temperature" },
      { t: "split", cls: "narrow-fig", left: [
        { t: "list", items: ["Same temperature, so the molecules move at the same average speed.", "In a <strong>smaller</strong> volume they hit each square metre of wall <strong>more often</strong>: the pressure is greater.", "Halve the volume and the pressure doubles: pressure is <strong>inversely proportional</strong> to volume."] }],
        right: [{ t: "fig", h: F.pvGraph() }] },
      eq(R`\(p\,V = \text{constant}\)`, "pressure × volume = constant, for a fixed mass of gas at constant temperature", R`Pa, m³. Use it as \(p_1\,V_1 = p_2\,V_2\)`),
      { t: "sub", h: "Doing work on a gas" },
      { t: "split", left: [
        { t: "list", items: ["<strong>Work</strong> is the transfer of energy by a force.", "Pushing a pump's piston in quickly does work on the trapped air.", "This increases the <strong>internal energy</strong> of the air, so its <strong>temperature</strong> rises."] }],
        right: [{ t: "fig", h: F.pump() }] },
    ],
    questions: [
      { p: "Draw a ring around the correct answer.", marks: 1, ring: [pv[0].ring[0]], ms: "at right angles to the wall (1)" },
      Object.assign({}, pv[1], { ms: R`\(p_1\,V_1 = p_2\,V_2\), so \(V_2 = \dfrac{p_1\,V_1}{p_2}\) (1)<br>\(V_2 = \dfrac{300 \times 12}{100}\) (1)<br>\(V_2 = 36\) cm³ (1)` }),
      Object.assign({}, pv[2], { ms: "The molecules are more spread out (1)<br>so they collide with the walls less often (1)<br>at the same speed, so the force on each unit area of wall is smaller (1)" }),
      Object.assign({}, work[1], { ms: "The cyclist does work on the air in the pump (1)<br>which increases the internal energy of the air (1)<br>so its temperature increases (1)" }),
    ] };

  // Keep each value on the same line as its unit, and a number's groups of digits together; the
  // mark scheme prints from ms, so the answers (a, frameA) leave the questions.
  const NB = /(\d) (?=(?:J\/kg °C|J\/kg|kg\/m³|g\/cm³|cm³|m³|kPa|Pa|kJ|MJ|kg|J|°C|K|g|V|A|s|minutes)(?![A-Za-z]))/g;
  const GROUP = /(\d) (?=\d{3}(?!\d))/g;
  const tidy = (b) => {
    const out = Object.assign({}, b, b.p ? { p: b.p.replace(NB, "$1 ").replace(GROUP, "$1 ") } : {}, b.after ? { after: b.after.map(tidy) } : {});
    delete out.a;
    delete out.frameA;
    if (out.marks === undefined) delete out.marks;
    return out;
  };
  sections.forEach((s) => { s.questions = s.questions.map(tidy); });
  triple.questions = triple.questions.map(tidy);

  U.reviewSections = { minutes: 50, sections, triple };
})();
