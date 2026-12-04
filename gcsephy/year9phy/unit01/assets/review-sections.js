/* Unit review in sections (workbook.html?review): five one-page summaries, each followed by its
   questions, then the mark scheme on the last page. 40 marks for about 50 minutes. The questions are
   the unit's earlier review questions (UNIT.review), split into marked parts with a mark scheme entry
   (ms) each. Load after content.js and review.js. */
(function () {
  "use strict";

  const F = window.WLPFigures;
  const U = window.UNIT;
  // This unit has no symbol equations: the review's equations table is left out.
  const frame3 = [["Equation"], ["Substitute"], ["Answer", "unit:"]];
  // A word equation printed whole on one line, with what it means underneath.
  const calc = (e, words, units) => ({ t: "html", h: `<div class="eq-card stack"><div class="eq" style="font-size:15pt;white-space:nowrap">${e}</div><div class="words">${words}</div><div class="units">${units}</div></div>` });

  const beam = [[100, 4.1], [200, 7.9], [300, 12.2], [400, 13.0], [500, 20.1], [600, 23.9]];

  const sections = [
    { title: "Precise, accurate and errors",
      learn: [
        { t: "key", h: "<strong>Precise:</strong> repeat readings are close to each other. <strong>Accurate:</strong> close to the true value. You can be perfectly precise and completely wrong." },
        { t: "fig", cls: "fig-mid", h: F.targets() },
        { t: "sub", h: "Two kinds of error" },
        { t: "compare", head: ["Error", "What it does", "Example", "What to do"], rows: [
          ["Random", "spreads readings out unpredictably: some too high, some too low", "reaction time with a stopwatch", "repeat and take a mean; use better equipment, such as light gates"],
          ["Systematic", "shifts every reading by the same amount, in the same direction", "a balance that reads 0.2&nbsp;g with nothing on it (a <strong>zero error</strong>)", "find the cause and correct every reading. Repeats do <strong>not</strong> help"],
        ] },
        { t: "sub", h: "Resolution and trusting results" },
        { t: "list", items: [
          "<strong>Resolution:</strong> the smallest change an instrument can detect. A ruler marked in millimetres has a resolution of 1&nbsp;mm.",
          "Better resolution gives more decimal places. It does not remove a systematic error.",
          "<strong>Repeatable:</strong> the same person, method and equipment give similar results again.",
          "<strong>Reproducible:</strong> another person, or different equipment or method, gives similar results. This is the stronger test.",
        ] },
      ],
      questions: [
        { p: "<strong>Precise or accurate?</strong> Three students measure the length of a rod. Its true length is <strong>50.0 cm</strong>.",
          table: { head: ["Student", "Reading 1 / cm", "Reading 2 / cm", "Reading 3 / cm"], rows: [["A", "49.9", "50.1", "50.0"], ["B", "48.2", "48.3", "48.2"], ["C", "47.0", "52.5", "50.4"]] },
          after: [
            { t: "part", p: "(a) Whose readings are precise but <strong>not</strong> accurate? {{A|B*|C}}", marks: 1, ms: "B (1)" },
            { t: "part", p: "(b) Whose readings are both precise and accurate? {{A*|B|C}}", marks: 1, ms: "A (1)" },
            { t: "part", p: "(c) The mean of C’s readings is 49.97 cm, very close to the true length. Explain why C’s readings are still not precise.", marks: 2, lines: 3,
              ms: "The readings are spread out, from 47.0 cm to 52.5 cm (1)<br>The random errors happen to cancel out in the mean (1)" },
          ] },
        { p: "<strong>Random or systematic?</strong>",
          after: [
            { t: "part", p: "(a) Tick <strong>one</strong> box in each row.", marks: 3, after: [
              { t: "checks", title: "Problem", head: ["Random error", "Systematic error"], a: [1, 0, 1], items: ["A newtonmeter reads 0.5 N with nothing hanging on it.", "The person timing reacts a little differently in each trial.", "The length is measured from the very end of the ruler, not from the zero mark."] },
            ], ms: "Newtonmeter: systematic (1)<br>Reaction time: random (1)<br>End of the ruler: systematic (1)" },
            { t: "part", p: "(b) How should the student correct every reading from the newtonmeter?", marks: 1, lines: 1,
              ms: "Subtract 0.5 N from each reading, or zero the newtonmeter first (1)" },
          ] },
      ] },

    { title: "Variables and types of data",
      learn: [
        { t: "key", h: "Change one thing, measure one thing, and keep everything else the same. Ask: “How does <em>independent</em> affect <em>dependent</em>?”" },
        { t: "list", items: [
          "<strong>Independent variable:</strong> the one thing you change.",
          "<strong>Dependent variable:</strong> the thing you measure.",
          "<strong>Control variables:</strong> everything you keep the same, so they cannot affect the result. Then it is a <strong>fair test</strong>.",
        ] },
        { t: "sub", h: "Continuous or categoric?" },
        { t: "list", items: [
          "<strong>Continuous:</strong> numbers that can take any value on a scale, such as length, time or mass.",
          "<strong>Categoric:</strong> names or groups, such as material, colour or brand. Test: is there a value in between?",
        ] },
        { t: "fig", cls: "fig-mid", h: F.graphChoice() },
        { t: "p", h: "Continuous independent variable → <strong>line graph</strong>. Categoric independent variable → <strong>bar chart</strong>. It depends on what you <em>changed</em>, not on what you measured." },
      ],
      questions: [
        { p: "<strong>Keeping it warm.</strong> A student investigates how the <strong>thickness of insulation</strong> around a beaker of hot water affects the <strong>temperature drop</strong> in 10 minutes.",
          after: [
            { t: "part", p: "(a) The independent variable is {{the thickness of insulation*|the temperature drop|the starting temperature}}", marks: 1, ms: "The thickness of insulation (1)" },
            { t: "part", p: "(b) The dependent variable is {{the thickness of insulation|the temperature drop*|the volume of water}}", marks: 1, ms: "The temperature drop (1)" },
            { t: "part", p: "(c) Name <strong>two</strong> control variables.", marks: 2, lines: 2,
              ms: "Any two (1 each): volume of water, starting temperature, type of insulation, room temperature, size of beaker" },
            { t: "part", p: "(d) The thickness of insulation is {{categoric|continuous*}} so the results should be shown on a {{bar chart|line graph*}}", marks: 1,
              ms: "Continuous and line graph, both needed (1)" },
          ] },
        { p: "<strong>Choosing a graph.</strong> Tick <strong>one</strong> box in each row to show how the results should be presented.", marks: 3, after: [
          { t: "checks", title: "Investigation", head: ["Bar chart", "Line graph"], a: [0, 1, 0], items: ["How the type of ball affects its bounce height", "How the temperature of a wire affects its resistance", "How the colour of a surface affects its temperature rise in sunlight"] },
        ], ms: "Type of ball: bar chart (1)<br>Temperature of a wire: line graph (1)<br>Colour of a surface: bar chart (1)" },
      ] },

    { title: "Repeats, means and uncertainty",
      learn: [
        { t: "key", h: "Take three trials for each value. Repeats show how far the readings spread, and a mean reduces the effect of random error." },
        calc("mean = total of the trials ÷ number of trials", "Add the trials, then divide by how many there are.", "same unit as the readings"),
        calc("uncertainty = (largest − smallest) ÷ 2", "The readings reach about half the spread above the mean and half below.", "same unit as the readings"),
        { t: "fig", cls: "fig-mid", h: F.uncertainty() },
        { t: "list", items: [
          "Write the result as mean ± uncertainty: 1.22&nbsp;s ± 0.03&nbsp;s.",
          "The <strong>range</strong> of these readings is from 1.20&nbsp;s to 1.25&nbsp;s: a range is stated “from … to …”, never as one number.",
          "Units go in the table headings, “Trial 1 / cm”, not in every cell.",
          "A categoric independent variable, such as material, needs a <strong>bar chart</strong>: equal bars, equal gaps, the y-axis from 0, and each bar shows the mean.",
        ] },
      ],
      questions: [
        { p: "<strong>Timing a toy car.</strong> A student times how long a toy car takes to roll down a ramp from two different heights.",
          table: { head: ["Ramp height / cm", "Trial 1 / s", "Trial 2 / s", "Trial 3 / s", "Mean / s"], rows: [["10", "1.52", "1.48", "1.50", "1.50"], ["20", "1.10", "1.14", "1.12", null]], ans: [0, [0, 0, 0, 0, "1.12"]] },
          after: [
            { t: "part", p: "(a) Calculate the mean time for the 20 cm ramp. Write it in the table.", marks: 2, frame: frame3,
              ms: "mean = total of the trials ÷ number of trials = (1.10 + 1.14 + 1.12) ÷ 3 (1)<br>= 1.12 s (1)" },
            { t: "part", p: "(b) Calculate the uncertainty in the mean time for the 20 cm ramp.", marks: 2, frame: frame3,
              ms: "uncertainty = (largest − smallest) ÷ 2 = (1.14 − 1.10) ÷ 2 (1)<br>= 0.02 s (1)" },
            { t: "part", p: "(c) The stopwatch reads to 0.01 s. Its resolution is {{0.01 s*|0.1 s|1 s}}", marks: 1, ms: "0.01 s (1)" },
            { t: "part", p: "(d) Suggest <strong>one</strong> advantage of using light gates instead of a hand-operated stopwatch.", marks: 1, lines: 1,
              ms: "No human reaction time in starting and stopping the timer (1)" },
          ] },
      ] },

    { title: "Line graphs, best-fit lines and anomalies",
      learn: [
        { t: "key", h: "A continuous independent variable needs a <strong>line graph</strong>. Independent variable on the x-axis, dependent variable on the y-axis, both labelled with units: “Ramp height / cm”." },
        { t: "list", items: [
          "Scale: largest value ÷ number of big squares, then round <strong>up</strong> to 0.1, 0.2, 0.5, 1, 2, 5, 10, 20 or 50 per big square. Equal steps that fill the grid.",
          "Plot the means as small, accurate crosses.",
          "Draw one <strong>best-fit line</strong>, straight or curved, with the points balanced on either side. Never dot-to-dot: it claims every reading is exact.",
        ] },
        { t: "split", left: [
          { t: "sub", h: "Anomalous results" },
          { t: "list", items: [
            "A result far from the trend.",
            "<strong>Check</strong> the recording, maths and method, then <strong>repeat</strong> it if you can.",
            "No cause found: keep it, ring it, report it, and leave it out of the best-fit line. Never delete it silently.",
          ] },
          { t: "sub", h: "Conclusions" },
          { t: "list", items: [
            "Name both variables and the direction: “As X increased, Y increased”, with values and units.",
            "A straight line through the origin: Y is <strong>directly proportional</strong> to X.",
          ] }],
          right: [{ t: "fig", h: F.anomaly() }] },
      ],
      questions: [
        { p: "<strong>A sagging beam.</strong> A student hangs masses on the middle of a wooden beam and measures how far it sags (the deflection).",
          table: { head: ["Mass / g", "100", "200", "300", "400", "500", "600"], rows: [["Deflection / mm", "4.1", "7.9", "12.2", "13.0", "20.1", "23.9"]] },
          graph: { w: 140, h: 70, x: [50, 2], y: [4, 1], xLabel: "Mass / g", yLabel: "Deflection / mm", given: beam.slice(0, 4), points: beam.slice(4), rings: [[400, 13.0]], fit: [[0, 0], [700, 28]], guide: [250, 10] },
          after: [
            { t: "part", p: "(a) Plot the results for 500 g and 600 g on the graph.", marks: 2, ms: "(500, 20.1) plotted (1)<br>(600, 23.9) plotted (1)<br>Each within half a small square." },
            { t: "part", p: "(b) Draw a ring around the anomalous result.", marks: 1, ms: "400 g, 13.0 mm ringed (1)" },
            { t: "part", p: "(c) Draw a line of best fit.", marks: 1, ms: "One ruled straight line through the origin and the other points, ignoring 400 g (1)" },
            { t: "part", p: "(d) Use your graph to find the deflection for a mass of 250 g. Deflection = [[10|20]] mm", marks: 1, ms: "10 mm (1)" },
            { t: "part", p: "(e) What should the student do about the anomalous result?", marks: 1, lines: 1, ms: "Repeat the 400 g measurement (1)" },
            { t: "part", p: "(f) Write a conclusion. Use the shape of the graph.", marks: 2, lines: 2,
              ms: "The deflection is directly proportional to the mass (1)<br>because the graph is a straight line through the origin (1)" },
            { t: "part", p: "(g) Explain why a line graph is the right choice for these results.", marks: 1, lines: 1, ms: "Mass, the independent variable, is continuous (1)" },
          ] },
      ] },

    { title: "Planning, evaluating and sharing",
      learn: [
        { t: "key", h: "Start with a testable question: “How does X affect Y?”, with one independent and one dependent variable." },
        { t: "fig", h: F.cycle() },
        { t: "sub", h: "Plan" },
        { t: "list", items: [
          "Name the independent, dependent and control variables, and say how each control variable is kept the same.",
          "Choose the range: four or five values, evenly spaced, from the smallest to the largest you will test.",
          "Make a prediction with a reason.",
          "Draw the table first: independent variable in the first column, three trials and a mean, units in every heading.",
        ] },
        { t: "sub", h: "Evaluate" },
        { t: "list", items: [
          "Problem → effect → fix: “Reaction time when starting the stopwatch caused random error. Film the drops and time them from the video.”",
          "Name the error and the equipment. Never just “human error” or “be more careful”.",
          "Predictions read from a best-fit line are most trustworthy inside the range tested.",
        ] },
        { t: "sub", h: "Share" },
        { t: "list", items: [
          "<strong>Peer review:</strong> other scientists check the method and results for weaknesses before the work is shared.",
        ] },
      ],
      questions: [
        { p: "<strong>Plan an investigation.</strong> A student wants to find out how the <strong>height</strong> a ball is dropped from affects the <strong>height it bounces</strong>. Describe a method the student could use. Include how to make it a fair test and how to make the results repeatable.", marks: 6, lines: 11,
          ms: "<b>L3 (5–6):</b> clear, logical method, variables controlled, repeats. <b>L2 (3–4):</b> missing a step or a control. <b>L1 (1–2):</b> simple statements.<br><b>Points:</b> drop height measured with a vertical metre rule; bounce read at eye level or filmed; at least five heights, e.g. from 20&nbsp;cm to 100&nbsp;cm; same ball and surface, no push; three repeats and a mean; plot bounce height against drop height." },
        { p: "<strong>Whose results can you trust?</strong> Two groups did the bounce investigation. Group A took one reading for each drop height. Group B took three readings and calculated a mean.",
          after: [
            { t: "part", p: "(a) Explain why Group B’s results are more trustworthy.", marks: 2, lines: 2,
              ms: "Repeats show whether the readings are close together, or reveal anomalous results (1)<br>The mean reduces the effect of random errors (1)" },
            { t: "part", p: "(b) Group B publish their method and results so that other scientists can check them. This is called {{a fair test|peer review*|a control variable}}", marks: 1, ms: "Peer review (1)" },
          ] },
      ] },
  ];

  // Keep each value on the same line as its unit; the mark scheme prints from ms, so a leaves the
  // questions (tick-box answers stay: they print as ticks in the answer edition).
  const NB = /(\d) (?=(?:cm|mm|kg|g|N|s|m|°C|minutes)(?![A-Za-z]))/g;
  const tidy = (b) => {
    const out = Object.assign({}, b, b.p ? { p: b.p.replace(NB, "$1 ") } : {}, b.after ? { after: b.after.map(tidy) } : {});
    if (b.t !== "checks") delete out.a;
    return out;
  };
  sections.forEach((s) => { s.questions = s.questions.map(tidy); });

  U.reviewSections = { minutes: 50, sections };
})();
