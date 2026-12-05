// B.4 deck slides 22–40 (Parts 3 and 4, HL only): irreversible processes, microstates and macrostates, entropy
// S = k ln Ω and ΔS = ΔQ/T, the second law in its entropy, Clausius and Kelvin forms, local decreases in entropy,
// heat engines and their efficiency, the Carnot cycle and the Carnot efficiency, and refrigerators as engines run in
// reverse. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Entropy and heat engines',
  file: 'B.4 - Entropy and Heat Engines',
  footer: 'Entropy and Heat Engines, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Five coins are tossed. How many microstates have exactly two heads?',
          options: ['2', '5', '10', '32'],
          columns: 2,
          answer: 'C',
          scheme: 'The two heads can be any 2 of the 5 coins: \\(\\frac{5 \\times 4}{2}\\) = 10.'
        },
        {
          text: 'Six coins are tossed. Which macrostate has the greatest entropy?',
          options: ['six heads', 'five heads and one tail', 'four heads and two tails', 'three heads and three tails'],
          columns: 2,
          answer: 'D',
          scheme: 'It has the most microstates, 20.'
        },
        {
          text: 'The number of microstates of a system increases by a factor of 1000. What is the increase in its entropy?',
          options: ['\\(4.1 \\times 10^{-23}\\)~J~K^{-1}', '\\(9.5 \\times 10^{-23}\\)~J~K^{-1}', '\\(1.4 \\times 10^{-20}\\)~J~K^{-1}', '6.9~J~K^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta S = k_{\\mathrm{B}}\\ln 1000 = (1.38 \\times 10^{-23}) \\times 6.91\\) = \\(9.5 \\times 10^{-23}\\)~J~K^{-1}.'
        },
        {
          text: 'Which quantity has the same unit as entropy?',
          options: ['the Boltzmann constant', 'specific heat capacity', 'the molar gas constant', 'specific latent heat'],
          columns: 2,
          answer: 'A',
          scheme: '\\(S = k_{\\mathrm{B}}\\ln\\Omega\\), and \\(\\ln\\Omega\\) has no unit: both are in J~K^{-1}.'
        },
        'break',
        {
          text: '0.050~kg of water boils at 373~K. The specific latent heat of vaporization of water is \\(2.26 \\times 10^{6}\\)~J~kg^{-1}. What is the increase in the entropy of the water?',
          options: ['\\(3.3 \\times 10^{-3}\\)~J~K^{-1}', '300~J~K^{-1}', '1100~J~K^{-1}', '\\(1.1 \\times 10^{5}\\)~J~K^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta S = \\dfrac{\\Delta Q}{T} = \\dfrac{0.050 \\times (2.26 \\times 10^{6})}{373}\\) = 300~J~K^{-1}.'
        },
        {
          text: 'The same quantity of thermal energy is supplied to body X at 200~K and to body Y at 400~K. The temperature of each body stays constant. What is \\(\\dfrac{\\text{entropy change of X}}{\\text{entropy change of Y}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta S = \\frac{\\Delta Q}{T}\\): half the temperature gives twice the entropy change.'
        },
        {
          text: 'An irreversible process takes place in an isolated system. What happens to the entropy of the system?',
          options: ['It decreases.', 'It stays the same.', 'It increases.', 'It may increase or decrease.'],
          columns: 2,
          answer: 'C',
          scheme: 'Second law: only a reversible process leaves the entropy unchanged.'
        },
        {
          text: '1200~J of thermal energy flows from a body at 600~K to a body at 300~K. The temperatures of the bodies do not change. What is the change in the total entropy of the two bodies?',
          options: ['−2.0~J~K^{-1}', '+2.0~J~K^{-1}', '+4.0~J~K^{-1}', '+6.0~J~K^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(-\\frac{1200}{600} + \\frac{1200}{300} = -2.0 + 4.0\\) = +2.0~J~K^{-1}.'
        },
        {
          text: 'Water in a freezer turns to ice, and its entropy decreases. Why does this not break the second law of thermodynamics?',
          options: [
            'The water is an isolated system.',
            'The entropy of the surroundings increases by more than the entropy of the water decreases.',
            'The second law applies only to gases.',
            'The thermal energy given out by the water is zero.'
          ],
          answer: 'B',
          scheme: 'The water is not isolated: the latent heat it releases raises the entropy of the colder surroundings by more.'
        },
        'break',
        {
          text: 'Which is the Clausius form of the second law of thermodynamics?',
          options: [
            'Energy cannot be created or destroyed.',
            'Thermal energy does not flow by itself from a colder body to a hotter body.',
            'No engine working in a cycle can turn thermal energy entirely into work.',
            'The internal energy of an ideal gas depends only on its temperature.'
          ],
          answer: 'B',
          scheme: 'C is the Kelvin form; A is the first law.'
        },
        {
          text: 'Which of these is impossible?',
          options: [
            'Thermal energy flows from a hot body to a cold body.',
            'A refrigerator uses work to move thermal energy from a cold body to a hot body.',
            'Work is turned entirely into thermal energy by friction.',
            'An engine working in a cycle takes thermal energy from one reservoir and turns it all into work.'
          ],
          answer: 'D',
          scheme: 'The Kelvin form: an engine must reject some thermal energy to a colder body.'
        },
        {
          text: 'In each cycle a heat engine takes in 800~J of thermal energy and does 200~J of work. How much thermal energy does it reject each cycle?',
          options: ['200~J', '600~J', '800~J', '1000~J'],
          columns: 2,
          answer: 'B',
          scheme: 'Energy is conserved: \\(800 - 200\\) = 600~J.'
        },
        {
          text: 'In each cycle a heat engine takes in 2500~J of thermal energy and rejects 1600~J. What is its efficiency?',
          options: ['0.36', '0.56', '0.64', '1.6'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\eta = \\dfrac{W}{Q_{\\mathrm{h}}} = \\dfrac{2500 - 1600}{2500}\\) = 0.36.'
        },
        'break',
        {
          text: 'A heat engine works between reservoirs at 227~°C and 27~°C. What is its greatest possible efficiency?',
          options: ['0.12', '0.40', '0.60', '0.88'],
          columns: 2,
          answer: 'B',
          scheme: '500~K and 300~K: \\(\\eta_{\\mathrm{Carnot}} = 1 - \\frac{300}{500}\\) = 0.40.'
        },
        {
          text: 'In which stages of a Carnot cycle is thermal energy transferred between the gas and the reservoirs?',
          options: ['the two isothermal stages only', 'the two adiabatic stages only', 'all four stages', 'the isothermal expansion only'],
          columns: 2,
          answer: 'A',
          scheme: '\\(Q = 0\\) in the adiabatic stages; heat enters in the isothermal expansion and leaves in the isothermal compression.'
        },
        {
          text: 'A Carnot engine works between reservoirs at 600~K and 300~K. Which change gives the greatest efficiency?',
          options: [
            'raising the hot reservoir by 100~K',
            'lowering the cold reservoir by 100~K',
            'raising both reservoirs by 100~K',
            'lowering both reservoirs by 100~K'
          ],
          columns: 2,
          answer: 'B',
          scheme: '\\(1 - \\frac{200}{600}\\) = 0.67, more than \\(1 - \\frac{300}{700}\\) = 0.57, \\(1 - \\frac{400}{700}\\) = 0.43 and \\(1 - \\frac{200}{500}\\) = 0.60.'
        },
        {
          text: 'Each second a refrigerator removes 300~J of thermal energy from its contents, and its motor does 100~J of work. How much thermal energy does it give out to the kitchen each second?',
          options: ['100~J', '200~J', '300~J', '400~J'],
          columns: 2,
          answer: 'D',
          scheme: 'Energy is conserved: \\(300 + 100\\) = 400~J.'
        },
        {
          text: 'An engine has an efficiency of 0.25 and a useful power output of 50~kW. At what rate does it reject thermal energy?',
          options: ['12.5~kW', '37.5~kW', '150~kW', '200~kW'],
          columns: 2,
          answer: 'C',
          scheme: 'Input \\(\\frac{50}{0.25}\\) = 200~kW; rejected \\(200 - 50\\) = 150~kW.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A box is divided into a left half and a right half. It contains six molecules of a gas, each equally likely to be found in either half. A macrostate is described by the number of molecules in the left half.',
          body: [
            {
              table: {
                head: ['Molecules in the left half', '0', '1', '2', '3', '4', '5', '6'],
                rows: [['Number of microstates \\(\\Omega\\)', '1', '6', '', '', '', '6', '1']]
              }
            },
            {
              part: 'Complete the table.',
              marks: 2,
              scheme: ['15 for 2 and for 4 (1)', '20 for 3 (1)']
            },
            {
              part: 'Calculate the probability that all six molecules are found in the left half.',
              marks: 2, lines: 2,
              scheme: 'Total number of microstates \\(2^{6}\\) = 64 (1); probability \\(\\dfrac{1}{64}\\) = **0.016** (1)'
            },
            {
              part: 'Calculate the entropy of the macrostate with three molecules in each half.',
              marks: 2, lines: 3,
              scheme: ['\\(S = k_{\\mathrm{B}}\\ln\\Omega = (1.38 \\times 10^{-23}) \\times \\ln 20\\) (1)', '= **\\(4.1 \\times 10^{-23}\\)~J~K^{-1}** (1)']
            },
            {
              part: 'A real gas in a box contains about \\(10^{23}\\) molecules. Explain why the gas is never seen to gather by itself in one half of the box.',
              marks: 2, lines: 4,
              scheme: ['Every microstate is equally likely, but only one has all the molecules in one half (1)', 'Its probability, \\((\\frac{1}{2})^{N}\\), is so small that it never happens: macrostates with the molecules spread evenly have almost all the microstates (1)']
            }
          ]
        },
        'break',
        {
          text: 'Steam at 373~K from a kettle condenses into water at 373~K. The thermal energy released passes to the air in the room, at 293~K. The mass of steam that condenses is 0.020~kg. The specific latent heat of vaporization of water is \\(2.26 \\times 10^{6}\\)~J~kg^{-1}.',
          body: [
            {
              part: 'Calculate the thermal energy released as the steam condenses.',
              marks: 1, lines: 2,
              scheme: '\\(Q = mL = 0.020 \\times (2.26 \\times 10^{6})\\) = **\\(4.5 \\times 10^{4}\\)~J** (1)'
            },
            {
              part: 'Calculate the change in the entropy of the water as it condenses.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta S = \\dfrac{\\Delta Q}{T}\\), with \\(\\Delta Q\\) negative, since energy leaves (1)', '\\(\\Delta S = \\dfrac{-4.52 \\times 10^{4}}{373}\\) = **−120~J~K^{-1}** (1)']
            },
            {
              part: 'Calculate the change in the entropy of the air in the room. Treat the air as staying at 293~K.',
              marks: 1, lines: 2,
              scheme: '\\(\\Delta S = \\dfrac{+4.52 \\times 10^{4}}{293}\\) = **+150~J~K^{-1}** (1)'
            },
            {
              part: 'A student says that condensation breaks the second law of thermodynamics, because the water becomes more ordered. Discuss whether the student is correct.',
              marks: 2, lines: 4,
              scheme: ['The water is not an isolated system: the air gains more entropy than the water loses (1)', 'The total change is about +33~J~K^{-1}, an increase, so the second law holds (1)']
            },
            {
              part: 'Explain why \\(\\Delta S = \\frac{\\Delta Q}{T}\\) can be used to find the entropy change of the water.',
              marks: 1, lines: 2,
              scheme: 'The temperature of the water stays at 373~K during the change of state (1)'
            }
          ]
        },
        'break',
        {
          text: 'A metal rod connects a large tank of hot oil at 500~K to a large tank of cold water at 300~K. In one minute, 9000~J of thermal energy flows along the rod. The temperatures of the tanks do not change.',
          body: [
            {
              part: 'Determine the change in entropy of each tank in one minute, and the total change in entropy.',
              marks: 3, lines: 5,
              scheme: ['Hot tank: \\(\\dfrac{-9000}{500}\\) = −18~J~K^{-1} (1)', 'Cold tank: \\(\\dfrac{+9000}{300}\\) = +30~J~K^{-1} (1)', 'Total **+12~J~K^{-1}** (1)']
            },
            {
              part: 'Calculate the rate at which the entropy of the two tanks increases.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{12}{60}\\) = **0.20~J~K^{-1}~s^{-1}** (1). Allow ecf.'
            },
            {
              part: 'Use your answer to (a) to explain why thermal energy cannot flow by itself along the rod from the cold tank to the hot tank.',
              marks: 2, lines: 4,
              scheme: ['The same energy would leave a body at a lower temperature and enter one at a higher temperature (1)', 'The total entropy of the isolated pair would decrease by 12~J~K^{-1}, which the second law forbids (1)']
            },
            {
              part: 'State what is needed to move thermal energy from the cold tank to the hot tank.',
              marks: 1, lines: 2,
              scheme: 'Work must be done, by a refrigerator or heat pump (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'In each cycle a car engine takes in 1800~J of thermal energy from burning fuel and rejects 1170~J to the surroundings. The engine completes 40 cycles each second.',
          body: [
            {
              part: 'Calculate the work done by the engine in each cycle.',
              marks: 1, lines: 1,
              scheme: '\\(W = Q_{\\mathrm{h}} - Q_{\\mathrm{c}} = 1800 - 1170\\) = **630~J** (1)'
            },
            {
              part: 'Calculate the efficiency of the engine.',
              marks: 1, lines: 1,
              scheme: '\\(\\eta = \\dfrac{W}{Q_{\\mathrm{h}}} = \\dfrac{630}{1800}\\) = **0.35** (1)'
            },
            {
              part: 'Calculate the useful power output of the engine.',
              marks: 2, lines: 2,
              scheme: '\\(630 \\times 40\\) (1); = **25~kW** (1)'
            },
            {
              part: 'The burning gases are at 1100~K and the surroundings are at 300~K. Calculate the greatest possible efficiency of an engine working between these temperatures.',
              marks: 1, lines: 2,
              scheme: '\\(\\eta_{\\mathrm{Carnot}} = 1 - \\dfrac{T_{\\mathrm{c}}}{T_{\\mathrm{h}}} = 1 - \\dfrac{300}{1100}\\) = **0.73** (1)'
            },
            {
              part: 'Suggest two reasons why the efficiency of the real engine is less than this.',
              marks: 2, lines: 3,
              scheme: 'Any two (1) each: friction between moving parts; thermal energy flows across large temperature differences; the gas is changed quickly, not reversibly; thermal energy leaks out through the engine block'
            },
            {
              part: 'Draw an energy flow diagram for one cycle of the engine. Show the hot and cold reservoirs and the values of the energy transfers.',
              marks: 2, box: { height: 42 },
              scheme: ['Engine between a hot reservoir and a cold reservoir, with 1800~J in from the hot and 1170~J out to the cold (1)', '630~J of work out of the engine (1)']
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows a Carnot cycle A → B → C → D → A for a fixed mass of a monatomic ideal gas. A → B and C → D are isothermal; B → C and D → A are adiabatic.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="74mm" height="53.9mm" viewBox="0 0 118 86"><line x1="14" y1="72" x2="114" y2="72" stroke="#1b1b1b" stroke-width="0.35"/><line x1="14" y1="6" x2="14" y2="72" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="111.81,71.02 114.00,72.00 111.81,72.98" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="13.02,8.19 14.00,6.00 14.98,8.19" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="64.0" y="79.0" font-size="4.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><tspan font-style="italic">V</tspan></text><text x="9.0" y="40.6" font-size="4.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><tspan font-style="italic">P</tspan></text><polyline points="35.74,11.66 36.28,13.13 36.83,14.53 37.37,15.87 37.91,17.14 38.46,18.36 39.00,19.53 39.54,20.64 40.09,21.71 40.63,22.74 41.17,23.73 41.72,24.67 42.26,25.58 42.80,26.46 43.35,27.30 43.89,28.11 44.43,28.90 44.98,29.65 45.52,30.38 46.07,31.09 46.61,31.77 47.15,32.43 47.70,33.07 48.24,33.69 48.78,34.29 49.33,34.87 49.87,35.43 50.41,35.97 50.96,36.50 51.50,37.02 52.04,37.52 52.59,38.00 53.13,38.48 53.67,38.94 54.22,39.38 54.76,39.82 55.30,40.24 55.85,40.65 56.39,41.05 56.93,41.45 57.48,41.83" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polyline points="44.42,27.15 44.86,29.51 42.81,28.27" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="57.48,41.83 58.59,43.07 59.70,44.24 60.82,45.33 61.93,46.35 63.04,47.32 64.16,48.22 65.27,49.08 66.38,49.88 67.49,50.64 68.61,51.36 69.72,52.05 70.83,52.69 71.95,53.31 73.06,53.89 74.17,54.45 75.28,54.97 76.40,55.48 77.51,55.96 78.62,56.41 79.74,56.85 80.85,57.27 81.96,57.67 83.07,58.05 84.19,58.42 85.30,58.77 86.41,59.11 87.53,59.43 88.64,59.74 89.75,60.04 90.86,60.33 91.98,60.60 93.09,60.87 94.20,61.13 95.32,61.37 96.43,61.61 97.54,61.84 98.66,62.06 99.77,62.28 100.88,62.48 101.99,62.68" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polyline points="77.29,54.81 78.95,56.55 76.55,56.62" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="101.99,62.68 100.89,62.56 99.79,62.44 98.69,62.32 97.59,62.19 96.49,62.06 95.39,61.93 94.29,61.79 93.19,61.65 92.09,61.50 90.99,61.35 89.89,61.20 88.79,61.04 87.69,60.87 86.59,60.71 85.49,60.53 84.40,60.35 83.30,60.17 82.20,59.98 81.10,59.78 80.00,59.58 78.90,59.37 77.80,59.15 76.70,58.92 75.60,58.69 74.50,58.45 73.40,58.20 72.30,57.94 71.20,57.67 70.10,57.38 69.00,57.09 67.90,56.79 66.80,56.47 65.70,56.14 64.60,55.80 63.50,55.44 62.40,55.06 61.30,54.67 60.20,54.25 59.10,53.82 58.00,53.37" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polyline points="80.45,60.66 78.48,59.29 80.82,58.74" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="58.00,53.37 57.44,52.97 56.88,52.55 56.33,52.12 55.77,51.68 55.21,51.22 54.66,50.75 54.10,50.25 53.55,49.74 52.99,49.21 52.43,48.65 51.88,48.08 51.32,47.48 50.76,46.86 50.21,46.21 49.65,45.54 49.09,44.84 48.54,44.10 47.98,43.34 47.42,42.54 46.87,41.70 46.31,40.83 45.76,39.91 45.20,38.95 44.64,37.95 44.09,36.89 43.53,35.78 42.97,34.61 42.42,33.39 41.86,32.09 41.30,30.73 40.75,29.29 40.19,27.76 39.63,26.15 39.08,24.44 38.52,22.63 37.96,20.71 37.41,18.66 36.85,16.48 36.30,14.15 35.74,11.66" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polyline points="42.56,36.02 42.50,33.62 44.33,35.18" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="35.74" cy="11.66" r="0.9" fill="#1b1b1b"/><text x="33.9" y="10.2" font-size="4.4" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><circle cx="57.48" cy="41.83" r="0.9" fill="#1b1b1b"/><text x="59.3" y="40.0" font-size="4.4" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><circle cx="101.99" cy="62.68" r="0.9" fill="#1b1b1b"/><text x="103.5" y="67.9" font-size="4.4" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text><circle cx="58.00" cy="53.37" r="0.9" fill="#1b1b1b"/><text x="56.2" y="58.8" font-size="4.4" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">D</text><text x="114.0" y="84.0" font-size="3.4" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">Diagram not to scale</text></svg>' },
            {
              part: 'State the stage in which the gas takes in thermal energy and the stage in which it rejects thermal energy.',
              marks: 2, lines: 2,
              scheme: 'Takes in: A → B, the isothermal expansion at \\(T_{\\mathrm{h}}\\) (1); rejects: C → D, the isothermal compression at \\(T_{\\mathrm{c}}\\) (1)'
            },
            {
              part: 'Explain why the temperature of the gas falls from B to C.',
              marks: 2, lines: 2,
              scheme: ['Adiabatic: \\(Q = 0\\), and the gas expands, doing work, so \\(W\\) is positive (1)', '\\(\\Delta U = -W\\) is negative, so the temperature falls (1)']
            },
            {
              part: 'Shade, on the diagram, the area that represents the net work done by the gas in one cycle.',
              marks: 1,
              scheme: 'The area enclosed by the cycle (1)'
            },
            { p: 'The temperatures of the reservoirs are 480~K and 300~K. In each cycle the gas takes in 350~J of thermal energy.' },
            {
              part: 'Determine the work done by the gas in each cycle, and the thermal energy it rejects.',
              marks: 3, lines: 3,
              scheme: ['\\(\\eta_{\\mathrm{Carnot}} = 1 - \\dfrac{300}{480}\\) = 0.375 (1)', '\\(W = 0.375 \\times 350\\) = **130~J** (1)', 'Rejected \\(350 - 131\\) = **220~J** (1). Allow ecf.']
            },
            {
              part: 'Show that the entropy lost by the hot reservoir is equal to the entropy gained by the cold reservoir.',
              marks: 2, lines: 2,
              scheme: ['Hot: \\(\\dfrac{350}{480}\\) = 0.73~J~K^{-1} lost; cold: \\(\\dfrac{219}{300}\\) = 0.73~J~K^{-1} gained (1)', 'Equal, so the total entropy does not change: the Carnot cycle is reversible (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the Carnot efficiency of a power station depends on the temperature \\(T_{\\mathrm{h}}\\) of its steam, when the cooling water is at 300~K.',
          body: [
            {
              figure: 'graph', size: [110, 46],
              x: { min: 300, max: 1500, major: 200, minor: 4, label: '*T*_{h} / K', decimals: 0 },
              y: { min: 0, max: 1, major: 0.2, minor: 4, label: 'Carnot efficiency', decimals: 1 },
              path: Array.from({ length: 61 }, (_, i) => [300 + i * 20, 1 - 300 / (300 + i * 20)])
            },
            {
              part: 'Explain why the graph passes through zero at 300~K and never reaches 1.',
              marks: 2, lines: 2,
              scheme: ['At 300~K the steam is at the temperature of the cooling water: \\(\\frac{T_{\\mathrm{c}}}{T_{\\mathrm{h}}}\\) = 1, so \\(\\eta\\) = 0 (1)', '\\(\\eta\\) = 1 needs \\(T_{\\mathrm{c}} = 0\\) or an infinite \\(T_{\\mathrm{h}}\\), neither of which is possible (1)']
            },
            {
              part: 'A real power station uses steam at 840~K and has an efficiency of 0.42. Plot this point on the graph, and determine the efficiency of the station as a fraction of the Carnot efficiency.',
              marks: 2, lines: 2,
              scheme: 'Point plotted at (840, 0.42) (1); \\(\\dfrac{0.42}{0.64}\\) = **0.65** (1)'
            },
            {
              part: 'The station has an electrical power output of 500~MW. Calculate the rate at which it rejects thermal energy.',
              marks: 2, lines: 2,
              scheme: 'Input \\(\\dfrac{500}{0.42}\\) = 1190~MW (1); rejected \\(1190 - 500\\) = **690~MW** (1)'
            },
            {
              part: 'The rejected thermal energy warms river water by 8.0~K. The specific heat capacity of water is 4180~J~kg^{-1}~K^{-1}. Calculate the mass of river water needed each second.',
              marks: 2, lines: 2,
              scheme: '\\(Q = mc\\Delta T\\): each second \\(690 \\times 10^{6} = m \\times 4180 \\times 8.0\\) (1); \\(m\\) = **\\(2.1 \\times 10^{4}\\)~kg** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The inside of a freezer is kept at 260~K in a kitchen at 295~K. Each second the freezer removes 120~J of thermal energy from its inside, and its motor does 40~J of work.',
          body: [
            {
              part: 'Calculate the thermal energy given out to the kitchen each second.',
              marks: 1, lines: 2,
              scheme: 'Energy is conserved: \\(120 + 40\\) = **160~J** (1)'
            },
            {
              part: 'Determine the change in the total entropy of the inside of the freezer and the kitchen each second.',
              marks: 3, lines: 4,
              scheme: ['Inside: \\(\\dfrac{-120}{260}\\) = −0.46~J~K^{-1} (1)', 'Kitchen: \\(\\dfrac{+160}{295}\\) = +0.54~J~K^{-1} (1)', 'Total **+0.081~J~K^{-1}** each second (1). Allow ecf.']
            },
            {
              part: 'Explain, with reference to the second law of thermodynamics, why the freezer needs a motor.',
              marks: 2, lines: 4,
              scheme: ['Thermal energy does not flow by itself from the cold inside to the warmer kitchen (the Clausius form) (1)', 'Without the work, the kitchen would gain only 120~J, \\(\\dfrac{120}{295}\\) = 0.41~J~K^{-1}, less than the 0.46~J~K^{-1} the inside loses: the total entropy would fall (1)']
            },
            {
              part: 'A student suggests cooling the kitchen on a hot day by leaving the freezer door open. Explain why this does not work.',
              marks: 2, lines: 4,
              scheme: ['The freezer gives out more thermal energy to the kitchen than it removes from it, by the work done (1)', 'With the door open, both transfers are in the kitchen, so the kitchen gains 40~J each second and warms (1)']
            }
          ]
        },
        'break',
        {
          text: 'A rubber ball is dropped onto a floor. It bounces several times and comes to rest. Its kinetic energy of 12~J at the first impact ends up as thermal energy in the floor and the air, at 290~K.',
          body: [
            {
              part: 'Explain, in terms of microstates, why the reverse process, in which the floor and the air cool and the ball jumps up, is never seen.',
              marks: 2, lines: 4,
              scheme: ['Energy spread randomly among very many molecules has vastly more microstates than the ordered motion of the ball (1)', 'The chance that the molecules all push the ball upward together is negligible: the entropy would have to decrease (1)']
            },
            {
              part: 'Estimate the increase in entropy of the floor and the air.',
              marks: 2, lines: 2,
              scheme: '\\(\\Delta S = \\dfrac{\\Delta Q}{T} = \\dfrac{12}{290}\\) (1); = **0.041~J~K^{-1}** (1)'
            },
            {
              part: 'The ocean holds a huge amount of internal energy. Explain why a ship cannot be driven by an engine that takes thermal energy from the ocean and rejects nothing.',
              marks: 2, lines: 4,
              scheme: ['An engine working in a cycle cannot turn thermal energy entirely into work: the Kelvin form of the second law (1)', 'It needs a colder reservoir to reject thermal energy to, and with only the ocean there is none (1)']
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
          text: 'An ocean thermal energy plant uses warm surface water at 298~K as its hot reservoir and cold deep water at 278~K as its cold reservoir. It produces a useful power output of 10~MW with an efficiency of 0.030.',
          body: [
            {
              part: 'Calculate the Carnot efficiency of the plant, and comment on the actual efficiency.',
              marks: 2, lines: 3,
              scheme: ['\\(\\eta_{\\mathrm{Carnot}} = 1 - \\dfrac{278}{298}\\) = **0.067** (1)', 'The actual efficiency is less than half of this: the small temperature difference allows very little work, and the real plant is irreversible (1)']
            },
            {
              part: 'The warm water is cooled by 3.0~K as it passes through the plant. The specific heat capacity of seawater is 4000~J~kg^{-1}~K^{-1}. Determine the mass of warm water that must pass through the plant each second.',
              marks: 3, lines: 4,
              scheme: ['Rate of thermal energy input \\(\\dfrac{10 \\times 10^{6}}{0.030}\\) = \\(3.3 \\times 10^{8}\\)~W (1)', '\\(Q = mc\\Delta T\\): \\(3.33 \\times 10^{8} = m \\times 4000 \\times 3.0\\) (1)', '\\(m\\) = **\\(2.8 \\times 10^{4}\\)~kg** each second (1). Allow ecf.']
            },
            {
              part: 'Treating the surface water and the deep water as reservoirs at fixed temperatures, determine the rate at which the plant increases the total entropy.',
              marks: 3, lines: 5,
              scheme: ['Rejected \\((3.33 \\times 10^{8}) - (1.0 \\times 10^{7})\\) = \\(3.23 \\times 10^{8}\\)~W (1)', '\\(-\\dfrac{3.33 \\times 10^{8}}{298} + \\dfrac{3.23 \\times 10^{8}}{278}\\) (1)', '= **\\(+4.5 \\times 10^{4}\\)~J~K^{-1}~s^{-1}** (1)']
            },
            {
              part: 'Explain one limitation of treating the surface water as a reservoir at a fixed temperature.',
              marks: 2, lines: 3,
              scheme: ['The water that passes through cools by 3.0~K, so heat is taken in over a range of temperatures (1)', 'Its temperature is not fixed, so \\(\\frac{\\Delta Q}{T}\\) with \\(T\\) = 298~K and the Carnot efficiency from 298~K are only estimates (1)']
            }
          ]
        },
        'break',
        {
          text: 'The inside of a freezer is kept at 255~K in a kitchen at 295~K. Thermal energy leaks into the freezer through its walls at a rate of 60~W.',
          body: [
            {
              part: 'Explain why the freezer must remove 60~J of thermal energy from its inside each second.',
              marks: 1, lines: 2,
              scheme: 'To keep the inside at a constant temperature, its internal energy must not change, so the energy removed must equal the energy leaking in (1)'
            },
            {
              part: 'Use the second law of thermodynamics to determine the least power the motor of the freezer must supply.',
              marks: 3, lines: 5,
              scheme: ['The total entropy cannot decrease: the kitchen must gain at least \\(\\dfrac{60}{255}\\) = 0.235~J~K^{-1} each second (1)', 'Least thermal energy given to the kitchen each second \\(0.235 \\times 295\\) = 69.4~J (1)', 'Least power \\(69.4 - 60\\) = **9.4~W** (1)']
            },
            {
              part: 'The real motor supplies 30~W. Determine the rate at which the freezer increases the total entropy.',
              marks: 2, lines: 4,
              scheme: ['Kitchen gains \\(\\dfrac{60 + 30}{295}\\) = 0.305~J~K^{-1} each second; inside loses \\(\\dfrac{60}{255}\\) = 0.235~J~K^{-1} (1)', 'Total **+0.070~J~K^{-1}~s^{-1}** (1)']
            },
            {
              part: 'On a hot day the kitchen is at 305~K. Explain why the freezer then needs more power, giving two reasons.',
              marks: 2, lines: 4,
              scheme: ['The larger temperature difference makes thermal energy leak in faster, so more must be removed (1)', 'Each joule removed must be given out at a higher temperature, so more must be given out to carry the entropy away: the least work per joule rises (1)']
            }
          ]
        }
      ]
    }
  ]
});
