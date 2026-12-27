// B.5 deck slides 20–36 (Parts 3 and 4): resistors in series and in parallel, currents at a junction and potential
// differences round a loop from conservation of charge and energy, combinations, the potential divider, ammeters and
// voltmeters, emf and internal resistance, terminal potential difference and lost volts, measuring emf and internal
// resistance, thermistors, LDRs and the potentiometer. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Circuits, cells and sensors',
  file: 'B.5 - Circuits, Cells and Sensors',
  footer: 'Circuits, Cells and Sensors, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Meters are ideal and cells have negligible internal resistance unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Resistors of 10~Ω, 20~Ω and 30~Ω are connected in series to a 12~V supply. What is the potential difference across the 20~Ω resistor?',
          options: ['2.0~V', '4.0~V', '6.0~V', '12~V'],
          columns: 2,
          answer: 'B',
          scheme: 'The same current in each: the 20~Ω resistor takes \\(\\frac{20}{60}\\) of 12~V, 4.0~V.'
        },
        {
          text: 'A 20~Ω resistor and a 30~Ω resistor are connected in parallel. What is their combined resistance?',
          options: ['0.083~Ω', '12~Ω', '25~Ω', '50~Ω'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\frac{1}{R_{\\mathrm{p}}} = \\frac{1}{20} + \\frac{1}{30}\\) = 0.083~Ω^{-1}, so \\(R_{\\mathrm{p}}\\) = 12~Ω.'
        },
        {
          text: 'Four 8.0~Ω resistors are connected in parallel. What is their combined resistance?',
          options: ['0.50~Ω', '2.0~Ω', '8.0~Ω', '32~Ω'],
          columns: 2,
          answer: 'B',
          scheme: '\\(n\\) equal resistors in parallel: \\(\\frac{R}{n} = \\frac{8.0}{4}\\) = 2.0~Ω.'
        },
        {
          text: 'A resistor is connected in parallel with a resistor already connected to a cell. What happens to the total resistance of the circuit and to the current from the cell?',
          optionHead: ['Total resistance', 'Current from the cell'],
          options: [
            ['increases', 'decreases'],
            ['increases', 'increases'],
            ['decreases', 'decreases'],
            ['decreases', 'increases']
          ],
          answer: 'D',
          scheme: 'A new branch is one more path: the first branch carries what it did before and the new one adds its own current.'
        },
        'break',
        {
          text: 'A current of 2.5~A enters a junction. Three wires leave it. One carries 0.80~A, and the other two carry equal currents. What is the current in each of the other two wires?',
          options: ['0.85~A', '1.3~A', '1.7~A', '3.3~A'],
          columns: 2,
          answer: 'A',
          scheme: 'Charge is conserved at the junction: \\(\\frac{2.5 - 0.80}{2}\\) = 0.85~A.'
        },
        {
          text: 'Round any closed loop of a circuit, the sum of the potential differences equals the emf of the cell. This is a consequence of the conservation of',
          options: ['charge.', 'current.', 'energy.', 'momentum.'],
          columns: 2,
          answer: 'C',
          scheme: 'Each coulomb gives up, round the loop, all the energy the cell gave it.'
        },
        {
          text: 'Two 6.0~Ω resistors are connected in parallel, and the pair is connected in series with a 4.0~Ω resistor. What is the total resistance?',
          options: ['1.7~Ω', '7.0~Ω', '10~Ω', '16~Ω'],
          columns: 2,
          answer: 'B',
          scheme: 'The pair is 3.0~Ω; \\(3.0 + 4.0\\) = 7.0~Ω.'
        },
        {
          text: 'Four identical resistors, each of resistance \\(R\\), are joined to form a square. What is the resistance between two opposite corners of the square?',
          options: ['\\(\\dfrac{R}{4}\\)', '\\(\\dfrac{3R}{4}\\)', '\\(R\\)', '\\(4R\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'Two paths, each \\(2R\\), in parallel: \\(\\frac{2R}{2} = R\\).'
        },
        {
          text: 'A 1.2~kΩ resistor and a 3.6~kΩ resistor are connected in series to a 9.0~V supply. What is the potential difference across the 1.2~kΩ resistor?',
          options: ['2.3~V', '3.0~V', '6.8~V', '9.0~V'],
          columns: 2,
          answer: 'A',
          scheme: 'It takes \\(\\frac{1.2}{4.8}\\) of the supply: \\(0.25 \\times 9.0\\) = 2.3~V.'
        },
        'break',
        {
          text: 'How is an ammeter connected in a circuit, and what is the resistance of an ideal ammeter?',
          optionHead: ['Connected', 'Ideal resistance'],
          options: [
            ['in series', 'zero'],
            ['in series', 'infinite'],
            ['in parallel', 'zero'],
            ['in parallel', 'infinite']
          ],
          answer: 'A',
          scheme: 'All the current passes through it, and it must add no resistance to the circuit.'
        },
        {
          text: 'A 10~kΩ resistor and a 20~kΩ resistor are connected in series to a 6.0~V supply. A voltmeter of resistance 20~kΩ is connected across the 20~kΩ resistor. What does the voltmeter read?',
          options: ['2.0~V', '3.0~V', '4.0~V', '6.0~V'],
          columns: 2,
          answer: 'B',
          scheme: 'The voltmeter and resistor form a 10~kΩ pair, so it takes half of 6.0~V. An ideal voltmeter would read 4.0~V.'
        },
        {
          text: 'A cell of emf 9.0~V and internal resistance 2.0~Ω is connected to a 16~Ω resistor. What is the potential difference across the terminals of the cell?',
          options: ['1.0~V', '7.0~V', '8.0~V', '9.0~V'],
          columns: 2,
          answer: 'C',
          scheme: '\\(I = \\frac{9.0}{18}\\) = 0.50~A; \\(V = \\varepsilon - Ir = 9.0 - 0.50 \\times 2.0\\) = 8.0~V.'
        },
        {
          text: 'A cell of emf 4.5~V drives a current of 0.80~A through a 5.0~Ω resistor. What current would flow if the terminals of the cell were joined by a wire of negligible resistance?',
          options: ['0.80~A', '0.90~A', '5.6~A', '7.2~A'],
          columns: 2,
          answer: 'D',
          scheme: '\\(r = \\frac{4.5 - 4.0}{0.80}\\) = 0.625~Ω; \\(I = \\frac{\\varepsilon}{r} = \\frac{4.5}{0.625}\\) = 7.2~A.'
        },
        {
          text: 'A graph of the terminal potential difference of a cell against the current in it is a straight line. It meets the potential difference axis at 3.0~V and would meet the current axis at 6.0~A. What are the emf and the internal resistance of the cell?',
          optionHead: ['Emf', 'Internal resistance'],
          options: [
            ['3.0~V', '0.50~Ω'],
            ['3.0~V', '2.0~Ω'],
            ['6.0~V', '0.50~Ω'],
            ['6.0~V', '2.0~Ω']
          ],
          answer: 'A',
          scheme: 'The intercept on the \\(V\\) axis is \\(\\varepsilon\\); the gradient is \\(-r = -\\frac{3.0}{6.0}\\).'
        },
        'break',
        {
          text: 'A battery of emf 12~V and internal resistance 4.0~Ω is connected to an external resistor. Which resistor receives the greatest power?',
          options: ['1.0~Ω', '2.0~Ω', '4.0~Ω', '8.0~Ω'],
          columns: 2,
          answer: 'C',
          scheme: '\\(I = \\frac{\\varepsilon}{R + r}\\) and \\(P = I^{2}R\\): 2.4~A and 5.8~W; 2.0~A and 8.0~W; 1.5~A and 9.0~W; 1.0~A and 8.0~W. The 4.0~Ω resistor receives the most.'
        },
        {
          text: 'A thermistor and a fixed resistor are connected in series to a cell. The thermistor is warmed. What happens to the resistance of the thermistor and to the potential difference across it?',
          optionHead: ['Resistance', 'Potential difference'],
          options: [
            ['increases', 'increases'],
            ['increases', 'decreases'],
            ['decreases', 'increases'],
            ['decreases', 'decreases']
          ],
          answer: 'D',
          scheme: 'Warming frees more carriers, so its resistance and its share of the potential difference both fall.'
        },
        {
          text: 'Why does the resistance of a light-dependent resistor (LDR) fall as the light on it gets brighter?',
          options: [
            'Its atoms vibrate less, so the electrons collide less often.',
            'Photons of light free more charge carriers in the semiconductor.',
            'The light warms it, so its atoms vibrate more.',
            'The light pushes the electrons along the LDR.'
          ],
          answer: 'B',
          scheme: 'The energy to free the carriers comes from the photons.'
        },
        {
          text: 'A student wants to vary the potential difference across a lamp from zero to the full emf of a battery. Which arrangement allows this?',
          options: [
            'a variable resistor in series with the lamp',
            'a variable resistor in parallel with the lamp',
            'a potentiometer, with the lamp connected between the slider and one end',
            'a fixed resistor in series with the lamp'
          ],
          answer: 'C',
          scheme: 'A potential divider gives any output from 0 to the full input; a series resistor cannot bring the potential difference across the lamp to zero.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'In the circuit shown, the cell has an emf of 14~V.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="39.27mm" viewBox="0 0 82 46"><path d="M8,26 L8,8 L72,8 L72,26 L66,26" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M8,26 L40,26" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,26 L66,26" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,26 L40,38 L66,38 L66,26" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(40 8) rotate(0)"><rect x="-0.7" y="-0.6" width="1.3" height="1.2" fill="#fff"/><path d="M-0.8,-2.8 V2.8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0.8,-1.4 V1.4" stroke="#1b1b1b" stroke-width="0.8"/></g><g transform="translate(22 26) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(53 26) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(53 38) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><circle cx="40" cy="26" r="0.65" fill="#1b1b1b"/><circle cx="66" cy="26" r="0.65" fill="#1b1b1b"/><text x="40" y="4" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">14 V</text><text x="22" y="32" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">15 Ω</text><text x="53" y="22.5" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">30 Ω</text><text x="53" y="44" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">60 Ω</text></svg>' },
            {
              part: 'Show that the combined resistance of the 30~Ω and 60~Ω resistors is 20~Ω.',
              marks: 2, lines: 2,
              scheme: ['\\(\\dfrac{1}{R_{\\mathrm{p}}} = \\dfrac{1}{30} + \\dfrac{1}{60}\\) (1)', '\\(\\dfrac{1}{R_{\\mathrm{p}}} = \\dfrac{3}{60}\\), so \\(R_{\\mathrm{p}}\\) = 20~Ω (1)']
            },
            {
              part: 'Calculate the current from the cell.',
              marks: 2, lines: 2,
              scheme: ['Total resistance \\(15 + 20\\) = 35~Ω (1)', '\\(I = \\dfrac{V}{R} = \\dfrac{14}{35}\\) = **0.40~A** (1)']
            },
            {
              part: 'Calculate the current in the 60~Ω resistor.',
              marks: 2, lines: 2,
              scheme: ['Potential difference across the pair \\(0.40 \\times 20\\) = 8.0~V (1)', '\\(I = \\dfrac{8.0}{60}\\) = **0.13~A** (1). Allow ecf.']
            },
            {
              part: 'Calculate the power dissipated in the 15~Ω resistor.',
              marks: 1, lines: 2,
              scheme: '\\(P = I^{2} R = 0.40^{2} \\times 15\\) = **2.4~W** (1). Allow ecf.'
            },
            {
              part: 'The 60~Ω resistor is removed. State and explain what happens to the current in the 30~Ω resistor.',
              marks: 2, lines: 3,
              scheme: ['The total resistance rises to 45~Ω, so the cell current falls and so does the potential difference across the 15~Ω resistor (1)', 'The potential difference across the 30~Ω resistor rises, from 8.0~V to 9.3~V, so its current **increases**, from 0.27~A to 0.31~A (1)']
            }
          ]
        },
        'break',
        {
          text: 'In the circuit shown, the current from the 12~V cell is 1.5~A and the current in the lamp is 0.90~A. The potential difference across \\(R_{1}\\) is 4.5~V.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="50mm" viewBox="0 0 112 56"><path d="M60,48 L8,48 L8,8 L84,8 L84,48 L60,48" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M60,8 L60,48" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(24 8) rotate(0)"><rect x="-0.7" y="-0.6" width="1.3" height="1.2" fill="#fff"/><path d="M-0.8,-2.8 V2.8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0.8,-1.4 V1.4" stroke="#1b1b1b" stroke-width="0.8"/></g><g transform="translate(42 8) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(60 28) rotate(0)"><circle r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-1.7,-1.7 L1.7,1.7 M1.7,-1.7 L-1.7,1.7" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(84 20) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(84 36) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><circle cx="60" cy="8" r="0.65" fill="#1b1b1b"/><circle cx="60" cy="48" r="0.65" fill="#1b1b1b"/><text x="24" y="4" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">12 V</text><text x="42" y="4.6" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif"><tspan font-style="italic">R</tspan><tspan dy="0.73" font-size="2.38">1</tspan><tspan dy="-0.73">\u200b</tspan></text><text x="56" y="29.2" font-size="3.3" text-anchor="end" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">lamp</text><text x="88" y="21.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif"><tspan font-style="italic">R</tspan><tspan dy="0.73" font-size="2.38">3</tspan><tspan dy="-0.73">\u200b</tspan> = 6.0 Ω</text><text x="88" y="37.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif"><tspan font-style="italic">R</tspan><tspan dy="0.73" font-size="2.38">4</tspan><tspan dy="-0.73">\u200b</tspan></text></svg>' },
            {
              part: 'Determine the current in \\(R_{3}\\), and state the conservation law you used.',
              marks: 2, lines: 2,
              scheme: ['\\(1.5 - 0.90\\) = **0.60~A** (1)', 'Conservation of charge: the current into a junction equals the current out (1)']
            },
            {
              part: 'Determine the potential difference across the lamp, and state the conservation law you used.',
              marks: 2, lines: 2,
              scheme: ['\\(12 - 4.5\\) = **7.5~V** (1)', 'Conservation of energy: round the loop, the potential differences add up to the emf (1)']
            },
            {
              part: 'Determine the resistance of \\(R_{4}\\).',
              marks: 2, lines: 3,
              scheme: ['Across \\(R_{3}\\): \\(0.60 \\times 6.0\\) = 3.6~V, so across \\(R_{4}\\): \\(7.5 - 3.6\\) = 3.9~V (1)', '\\(R_{4} = \\dfrac{3.9}{0.60}\\) = **6.5~Ω** (1). Allow ecf.']
            },
            {
              part: 'Calculate the resistance of the lamp.',
              marks: 1, lines: 2,
              scheme: '\\(R = \\dfrac{7.5}{0.90}\\) = **8.3~Ω** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'A sensor needs a supply of 3.0~V. A student builds a potential divider from a 9.0~V battery, a 12~kΩ resistor \\(R_{1}\\) and a resistor \\(R_{2}\\).',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="79.9mm" height="49.3mm" viewBox="0 0 94 58"><g transform="translate(12 0)"><path d="M40,30 L40,8 L10,8 L10,52 L40,52 L40,30" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,30 L64,30" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,52 L64,52" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(10 30) rotate(90)"><rect x="-0.7" y="-0.6" width="1.3" height="1.2" fill="#fff"/><path d="M-0.8,-2.8 V2.8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0.8,-1.4 V1.4" stroke="#1b1b1b" stroke-width="0.8"/></g><g transform="translate(40 19) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(40 41) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><circle cx="40" cy="30" r="0.65" fill="#1b1b1b"/><circle cx="40" cy="52" r="0.65" fill="#1b1b1b"/><circle cx="64.7" cy="30" r="0.7" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><circle cx="64.7" cy="52" r="0.7" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><text x="6" y="31.2" font-size="3.3" text-anchor="end" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">9.0 V</text><text x="45" y="20.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif"><tspan font-style="italic">R</tspan><tspan dy="0.73" font-size="2.38">1</tspan><tspan dy="-0.73">\u200b</tspan> = 12 kΩ</text><text x="45" y="42.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif"><tspan font-style="italic">R</tspan><tspan dy="0.73" font-size="2.38">2</tspan><tspan dy="-0.73">\u200b</tspan></text><text x="68" y="42.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif"><tspan font-style="italic">V</tspan><tspan dy="0.73" font-size="2.38">out</tspan><tspan dy="-0.73">\u200b</tspan></text></g></svg>' },
            {
              part: 'Determine the resistance of \\(R_{2}\\) that gives an output of 3.0~V.',
              marks: 2, lines: 3,
              scheme: ['The same current in both: \\(\\dfrac{V_{\\mathrm{out}}}{V_{\\mathrm{in}}} = \\dfrac{R_{2}}{R_{1} + R_{2}} = \\dfrac{1}{3}\\) (1)', '\\(R_{2}\\) is half of \\(R_{1}\\): **6.0~kΩ** (1)']
            },
            {
              part: 'The sensor has a resistance of 6.0~kΩ. Calculate the output potential difference when the sensor is connected to the output.',
              marks: 3, lines: 4,
              scheme: ['The sensor and \\(R_{2}\\) in parallel: 3.0~kΩ (1)', '\\(I = \\dfrac{9.0}{12 + 3.0}\\) = 0.60~mA (1)', '\\(V_{\\mathrm{out}} = 0.60 \\times 3.0\\) = **1.8~V** (1). Allow ecf.']
            },
            {
              part: 'Suggest how the student could choose \\(R_{1}\\) and \\(R_{2}\\) so that the output stays close to 3.0~V when the sensor is connected. State one disadvantage of this choice.',
              marks: 2, lines: 4,
              scheme: ['Use resistors in the same 2 : 1 ratio but much smaller than 6.0~kΩ, such as 120~Ω and 60~Ω, so the sensor hardly changes the resistance of the lower part (1)', 'A much larger current flows through the divider, so the battery runs down faster (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student investigates how the current in a filament lamp varies with the potential difference across it, from 0 to 6.0~V. They have a 6.0~V battery, a potentiometer, an ammeter and a voltmeter.',
          body: [
            {
              part: 'Draw a circuit diagram for the investigation.',
              marks: 3, box: { height: 50 },
              scheme: ['Potentiometer across the battery, with the lamp between the slider and one end (1)', 'Ammeter in series with the lamp (1)', 'Voltmeter in parallel with the lamp only (1)']
            },
            {
              part: 'Explain why a potentiometer is used rather than a variable resistor in series with the lamp.',
              marks: 2, lines: 4,
              scheme: ['A series variable resistor cannot reduce the potential difference across the lamp to zero: the lamp always takes a share (1)', 'The potentiometer is a potential divider, so its output can be set to any value from 0 to 6.0~V (1)']
            },
            {
              part: 'Explain why an ideal voltmeter has an infinite resistance.',
              marks: 2, lines: 3,
              scheme: ['It is connected in parallel, so it offers the charge another path round the component (1)', 'With infinite resistance it draws no current, so it does not change the potential difference it measures (1)']
            },
            {
              part: 'By mistake, the student connects the voltmeter across both the lamp and the ammeter. The ammeter has a resistance of 0.20~Ω. State the effect on the readings of the voltmeter.',
              marks: 1, lines: 2,
              scheme: 'Each reading is too large, by the potential difference across the ammeter, \\(I \\times 0.20\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student measures the emf and internal resistance of a cell with the circuit shown. They vary the variable resistor and record the current \\(I\\) and the terminal potential difference \\(V\\).',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="52mm" height="33.8mm" viewBox="0 0 80 52"><path d="M16,18 L8,18 L8,44 L70,44 L70,18 L16,18" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M16,18 L16,6 L44,6 L44,18" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(30 18) rotate(0)"><rect x="-0.7" y="-0.6" width="1.3" height="1.2" fill="#fff"/><path d="M-0.8,-2.8 V2.8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0.8,-1.4 V1.4" stroke="#1b1b1b" stroke-width="0.8"/></g><g transform="translate(30 6) rotate(0)"><circle r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(70 31) rotate(90)"><circle r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(44 44) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-3,3 L2.6,-2.6" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,0 L-1.4,-0.75 V0.75 Z" fill="#1b1b1b" transform="translate(3 -3) rotate(-45)"/></g><g transform="translate(20 44) rotate(0)"><rect x="-2.2" y="-0.5" width="4.4" height="1" fill="#fff"/><path d="M-2.4,0 L2.0,-2.2" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-2.4" r="0.5" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><circle cx="2.4" r="0.5" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/></g><circle cx="16" cy="18" r="0.65" fill="#1b1b1b"/><circle cx="44" cy="18" r="0.65" fill="#1b1b1b"/><text x="30" y="7.1" font-size="3.1" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif" font-weight="bold">V</text><text x="70" y="32.1" font-size="3.1" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif" font-weight="bold">A</text></svg>' },
            { table: { head: ['*I* / A', '0.10', '0.20', '0.30', '0.40', '0.50', '0.60', '0.70'], rows: [['*V* / V', '1.47', '1.40', '1.30', '1.24', '1.15', '1.08', '0.98']] } },
            {
              figure: 'graph', size: [110, 36],
              x: { min: 0, max: 0.8, major: 0.1, minor: 5, label: '*I* / A', decimals: 1 },
              y: { min: 0.9, max: 1.6, major: 0.1, minor: 5, label: '*V* / V', decimals: 1 }
            },
            {
              part: 'Plot the data on the grid and draw a line of best fit.',
              marks: 2,
              scheme: ['All points plotted correctly to within half a small square (1)', 'Straight line of best fit, extended to \\(I\\) = 0 (1)']
            },
            {
              part: 'Use your graph to determine the emf and the internal resistance of the cell.',
              marks: 3, lines: 3,
              scheme: ['\\(V = \\varepsilon - Ir\\): the intercept is \\(\\varepsilon\\) = **1.55~V** (1). Allow 1.53 to 1.57~V.', 'Gradient from a large triangle, about \\(-\\dfrac{1.55 - 0.99}{0.70}\\) (1)', '\\(r\\) = −gradient = **0.80~Ω** (1). Allow 0.75 to 0.85~Ω.']
            },
            {
              part: 'Suggest why the switch is opened between readings.',
              marks: 1, lines: 2,
              scheme: 'So the cell does not run down or warm up, which would change its emf and internal resistance during the experiment (1)'
            },
            {
              part: 'Suggest why the student does not take a reading with the variable resistor set to zero.',
              marks: 1, lines: 2,
              scheme: 'The cell would be short-circuited: a large current, about 1.9~A, would heat it and change \\(r\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A car battery has an emf of 12.6~V and an internal resistance of 0.020~Ω. It supplies the headlamps and, when switch S is closed, the starter motor.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="46.73mm" viewBox="0 0 104 54"><path d="M88,44 L8,44 L8,10 L88,10 L88,44" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M56,10 L56,44" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M72,10 L72,44" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(20 10) rotate(0)"><rect x="-0.7" y="-0.6" width="1.3" height="1.2" fill="#fff"/><path d="M-0.8,-2.8 V2.8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0.8,-1.4 V1.4" stroke="#1b1b1b" stroke-width="0.8"/></g><g transform="translate(34 10) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><rect x="13" y="4" width="28" height="12" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.2 1"/><g transform="translate(56 27) rotate(0)"><circle r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-1.7,-1.7 L1.7,1.7 M1.7,-1.7 L-1.7,1.7" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(72 27) rotate(0)"><circle r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-1.7,-1.7 L1.7,1.7 M1.7,-1.7 L-1.7,1.7" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(88 20) rotate(90)"><rect x="-2.2" y="-0.5" width="4.4" height="1" fill="#fff"/><path d="M-2.4,0 L2.0,-2.2" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-2.4" r="0.5" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><circle cx="2.4" r="0.5" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/></g><g transform="translate(88 33) rotate(0)"><circle r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><circle cx="56" cy="10" r="0.65" fill="#1b1b1b"/><circle cx="72" cy="10" r="0.65" fill="#1b1b1b"/><circle cx="56" cy="44" r="0.65" fill="#1b1b1b"/><circle cx="72" cy="44" r="0.65" fill="#1b1b1b"/><text x="20" y="21.5" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">12.6 V</text><text x="34" y="21.5" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">0.020 Ω</text><text x="88" y="34.1" font-size="3.1" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif" font-weight="bold">M</text><text x="64" y="51" font-size="3.3" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">headlamps</text><text x="92" y="34.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">starter</text><text x="92" y="38.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">motor</text><text x="92" y="21.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">S</text></svg>' },
            {
              part: 'With S open, the headlamps draw a total current of 9.0~A. Calculate the terminal potential difference of the battery.',
              marks: 1, lines: 1,
              scheme: '\\(V = \\varepsilon - Ir = 12.6 - 9.0 \\times 0.020\\) = **12.4~V** (1)'
            },
            {
              part: 'S is closed, and the current from the battery rises to 160~A. Calculate the terminal potential difference now.',
              marks: 2, lines: 2,
              scheme: ['Lost volts \\(Ir = 160 \\times 0.020\\) = 3.2~V (1)', '\\(V = 12.6 - 3.2\\) = **9.4~V** (1)']
            },
            {
              part: 'Explain why the headlamps dim while the starter motor runs.',
              marks: 2, lines: 2,
              scheme: ['The headlamps are in parallel with the battery terminals, so they have the terminal potential difference across them (1)', 'It falls from 12.4~V to 9.4~V because of the large lost volts, so the power of each lamp falls (1)']
            },
            {
              part: 'Calculate the power dissipated inside the battery while the starter motor runs.',
              marks: 2, lines: 2,
              scheme: ['\\(P = I^{2} r = 160^{2} \\times 0.020\\) (1); = **510~W** (1)']
            },
            {
              part: 'An old battery reads 12.5~V on a voltmeter connected across its terminals, but it cannot start the car. Suggest why.',
              marks: 2, lines: 3,
              scheme: ['The voltmeter draws almost no current, so it reads close to the emf whatever the internal resistance (1)', 'The internal resistance of the old battery is large, so with a large current most of the emf is lost inside it (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A fan switches on when the output of the circuit shown reaches 3.0~V. The graph shows how the resistance \\(R\\) of the thermistor varies with its temperature \\(\\theta\\).',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="71.28mm" height="38.28mm" viewBox="0 0 108 58"><g transform="translate(12 0)"><path d="M40,30 L40,8 L10,8 L10,52 L40,52 L40,30" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,30 L64,30" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,52 L64,52" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(10 30) rotate(90)"><rect x="-0.7" y="-0.6" width="1.3" height="1.2" fill="#fff"/><path d="M-0.8,-2.8 V2.8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0.8,-1.4 V1.4" stroke="#1b1b1b" stroke-width="0.8"/></g><g transform="translate(40 19) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-4,3 L2.2,-2.8 H4" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(40 41) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><circle cx="40" cy="30" r="0.65" fill="#1b1b1b"/><circle cx="40" cy="52" r="0.65" fill="#1b1b1b"/><circle cx="64.7" cy="30" r="0.7" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><circle cx="64.7" cy="52" r="0.7" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><text x="6" y="31.2" font-size="3.3" text-anchor="end" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">5.0 V</text><text x="45" y="20.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">thermistor</text><text x="45" y="42.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">4.7 kΩ</text><text x="68" y="42.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">output to fan</text></g></svg>' },
            {
              figure: 'graph', size: [110, 32],
              x: { min: 0, max: 80, major: 10, minor: 5, label: '*θ* / °C', decimals: 0 },
              y: { min: 0, max: 30, major: 5, minor: 5, label: '*R* / kΩ', decimals: 0 },
              path: [[0, 29.28], [4, 24.34], [8, 20.34], [12, 17.08], [16, 14.41], [20, 12.22], [24, 10.40], [28, 8.90], [32, 7.64], [36, 6.59], [40, 5.70], [44, 4.95], [48, 4.31], [52, 3.77], [56, 3.31], [60, 2.91], [64, 2.57], [68, 2.28], [72, 2.02], [76, 1.80], [80, 1.61]]
            },
            {
              part: 'Explain why the output potential difference rises as the temperature rises.',
              marks: 3, lines: 3,
              scheme: ['The resistance of the thermistor falls (1)', 'The two components share 5.0~V in proportion to their resistances, so the thermistor’s share falls (1)', 'The potential difference across the 4.7~kΩ resistor, the output, rises (1)']
            },
            {
              part: 'Determine the output potential difference at 20~°C.',
              marks: 2, lines: 2,
              scheme: ['From the graph \\(R\\) = 12~kΩ (1)', '\\(V_{\\mathrm{out}} = \\dfrac{4.7}{4.7 + 12} \\times 5.0\\) = **1.4~V** (1)']
            },
            {
              part: 'Determine the temperature at which the fan switches on.',
              marks: 2, lines: 2,
              scheme: ['Across the thermistor 2.0~V, so \\(R = \\dfrac{2.0}{3.0} \\times 4.7\\) = 3.1~kΩ (1)', 'From the graph, **58~°C** (1). Allow 55 to 61~°C.']
            },
            {
              part: 'Suggest one change to the circuit so that the fan switches on at a lower temperature.',
              marks: 1, lines: 2,
              scheme: 'Use a larger fixed resistor, so 3.0~V is reached when the thermistor resistance is larger (1)'
            }
          ]
        },
        'break',
        {
          text: 'A street lamp is controlled by a potential divider made from an LDR and a 10~kΩ fixed resistor connected to a 6.0~V supply. The lamp switches on when the output of the divider rises above 4.0~V.',
          body: [
            {
              part: 'State and explain whether the output should be taken across the LDR or across the fixed resistor, for the lamp to switch on at dusk.',
              marks: 3, lines: 5,
              scheme: ['Across the LDR (1)', 'As it gets dark, the resistance of the LDR rises (1)', 'So its share of the 6.0~V rises, and the output passes 4.0~V (1)']
            },
            {
              part: 'Calculate the resistance of the LDR when the lamp switches on.',
              marks: 2, lines: 3,
              scheme: ['The fixed resistor has 2.0~V across it, so \\(I = \\dfrac{2.0}{10 \\times 10^{3}}\\) = 0.20~mA (1)', '\\(R = \\dfrac{4.0}{0.20 \\times 10^{-3}}\\) = **20~kΩ** (1)']
            },
            {
              part: 'Explain, in terms of charge carriers, why the resistance of the LDR falls when light shines on it.',
              marks: 2, lines: 3,
              scheme: ['The LDR is a semiconductor, in which most electrons are bound (1)', 'Photons give electrons the energy to break free, so there are more charge carriers (1)']
            }
          ]
        }
      ]
    },
    {
      title: 'Challenge',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A student connects a small solar cell in a constant bright light to a range of loads. The table shows the current \\(I\\) in the load and the terminal potential difference \\(V\\) of the cell.',
          body: [
            { table: { head: ['*I* / mA', '0', '10', '20', '30', '40', '45', '48', '50'], rows: [['*V* / V', '0.60', '0.58', '0.56', '0.53', '0.47', '0.40', '0.30', '0']] } },
            {
              part: 'State the emf of the cell.',
              marks: 1, lines: 1,
              scheme: '0.60~V, the terminal potential difference when no current flows (1)'
            },
            {
              part: 'A student models the cell as a fixed emf in series with a constant internal resistance. Use the data to show that this model does not describe the cell.',
              marks: 3, lines: 3,
              scheme: ['\\(\\varepsilon = V + Ir\\), so \\(r = \\dfrac{\\varepsilon - V}{I}\\) (1)', 'At 10~mA: \\(r = \\dfrac{0.60 - 0.58}{0.010}\\) = 2.0~Ω; at 45~mA: \\(r = \\dfrac{0.60 - 0.40}{0.045}\\) = 4.4~Ω (1)', 'The values are different, so \\(r\\) is not constant and the model fails (1)']
            },
            {
              part: 'Determine the resistance of the load that receives the greatest power from the cell.',
              marks: 3, lines: 3,
              scheme: ['\\(P = IV\\) for each row: 5.8, 11, 16, 19, 18 and 14~mW (1)', 'The greatest power is at 40~mA and 0.47~V (1)', '\\(R = \\dfrac{V}{I} = \\dfrac{0.47}{0.040}\\) = **12~Ω** (1)']
            },
            {
              part: 'For a cell with a constant internal resistance, the greatest power is delivered when the load resistance equals the internal resistance. Explain why this rule does not apply to the solar cell.',
              marks: 1, lines: 2,
              scheme: 'At 40~mA, \\(\\dfrac{\\varepsilon - V}{I}\\) = 3.3~Ω, not 12~Ω: the rule assumes a constant \\(r\\), which the solar cell does not have (1)'
            },
            {
              part: 'Solar cells like this one are joined in series to make a panel that delivers 12~V at its greatest power. Estimate the number of cells needed.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{12}{0.47}\\) = 25.5, so **26** cells (1)'
            }
          ]
        },
        'break',
        {
          text: 'The circuit shown is used to monitor the temperature of an incubator. The voltmeter between points P and Q is ideal, and the battery has negligible internal resistance.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="74mm" height="41.27mm" viewBox="0 0 104 58"><g transform="translate(8 0)"><path d="M40,8 L10,8 L10,52 L70,52 L70,8 L40,8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,8 L40,52" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M40,30 L70,30" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(10 30) rotate(90)"><rect x="-0.7" y="-0.6" width="1.3" height="1.2" fill="#fff"/><path d="M-0.8,-2.8 V2.8" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0.8,-1.4 V1.4" stroke="#1b1b1b" stroke-width="0.8"/></g><g transform="translate(40 19) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(40 41) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(70 19) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-4,3 L2.2,-2.8 H4" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(70 41) rotate(90)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><g transform="translate(55 30) rotate(0)"><circle r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/></g><circle cx="40" cy="8" r="0.65" fill="#1b1b1b"/><circle cx="40" cy="52" r="0.65" fill="#1b1b1b"/><circle cx="40" cy="30" r="0.65" fill="#1b1b1b"/><circle cx="70" cy="30" r="0.65" fill="#1b1b1b"/><text x="6" y="31.2" font-size="3.3" text-anchor="end" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">6.0 V</text><text x="36" y="20.2" font-size="3.3" text-anchor="end" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">2.0 kΩ</text><text x="36" y="42.2" font-size="3.3" text-anchor="end" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">3.0 kΩ</text><text x="75" y="20.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">thermistor</text><text x="75" y="42.2" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif">4.5 kΩ</text><text x="55" y="31.1" font-size="3.1" text-anchor="middle" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif" font-weight="bold">V</text><text x="38.5" y="34" font-size="3.3" text-anchor="end" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif" font-weight="bold">P</text><text x="71.5" y="34" font-size="3.3" text-anchor="start" fill="#1b1b1b" font-family="Arial, Helvetica, sans-serif" font-weight="bold">Q</text></g></svg>' },
            {
              part: 'Show that the voltmeter reads zero when the resistance of the thermistor is 3.0~kΩ.',
              marks: 2, lines: 2,
              scheme: ['P: \\(\\dfrac{3.0}{2.0 + 3.0} \\times 6.0\\) = 3.6~V above the negative terminal (1)', 'Q: \\(\\dfrac{4.5}{3.0 + 4.5} \\times 6.0\\) = 3.6~V, the same, so there is no potential difference between P and Q (1)']
            },
            {
              part: 'The incubator warms, and the resistance of the thermistor falls to 2.0~kΩ. Determine the voltmeter reading, and state which of P and Q is at the higher potential.',
              marks: 3, lines: 3,
              scheme: ['Q: \\(\\dfrac{4.5}{2.0 + 4.5} \\times 6.0\\) = 4.15~V (1)', 'Reading \\(4.15 - 3.60\\) = **0.55~V** (1)', '**Q** is at the higher potential: the thermistor takes a smaller share, so the lower resistor takes more (1)']
            },
            {
              part: 'The battery is replaced by one with a different emf and a significant internal resistance. Explain why the voltmeter still reads zero when the thermistor has a resistance of 3.0~kΩ.',
              marks: 2, lines: 2,
              scheme: ['Both dividers have the same terminal potential difference across them, whatever its value (1)', 'P and Q are each the same fraction, \\(\\frac{3}{5}\\), of the way up from the negative terminal, so they stay at the same potential (1)']
            },
            {
              part: 'The ideal voltmeter is replaced by one of resistance 10~kΩ. State and explain whether the thermistor resistance at which it reads zero changes.',
              marks: 2, lines: 3,
              scheme: ['No change (1)', 'With P and Q at the same potential, no current flows through the meter whatever its resistance, so the dividers are unaffected (1)']
            }
          ]
        }
      ]
    }
  ]
});
