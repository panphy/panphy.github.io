// B.3 deck slides 3–23 (Parts 1 and 2): pressure, how a gas exerts a pressure, amount of substance and the
// Avogadro constant, Boyle’s law and isotherms, the pressure law, Charles’s law and absolute zero, the combined gas
// law, the ideal gas equation and changes on a pressure–volume diagram. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Pressure and the gas laws',
  file: 'B.3 - Pressure and the Gas Laws',
  footer: 'Pressure and the Gas Laws, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~m~s^{-2}. Treat every gas as ideal unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'What is the pascal in SI base units?',
          options: ['kg~m^{-1}~s^{-2}', 'kg~m~s^{-2}', 'kg~m^{-2}~s^{-2}', 'kg~m^{2}~s^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: '1~Pa = 1~N~m^{-2} and 1~N = 1~kg~m~s^{-2}, so 1~Pa = 1~kg~m^{-1}~s^{-2}.'
        },
        {
          text: 'A force of 25~N acts at right angles to an area of 5.0~cm^{2}. What is the pressure?',
          options: ['5.0~Pa', '\\(5.0 \\times 10^{2}\\)~Pa', '\\(5.0 \\times 10^{4}\\)~Pa', '\\(5.0 \\times 10^{6}\\)~Pa'],
          columns: 2,
          answer: 'C',
          scheme: '\\(P = \\frac{F}{A} = \\frac{25}{5.0 \\times 10^{-4}}\\) = \\(5.0 \\times 10^{4}\\)~Pa.'
        },
        {
          text: 'A block of mass 12~kg rests on a table on a face that measures 0.20~m by 0.15~m. What pressure does the block exert on the table?',
          options: ['400~Pa', '590~Pa', '780~Pa', '\\(3.9 \\times 10^{3}\\)~Pa'],
          columns: 2,
          answer: 'D',
          scheme: '\\(P = \\frac{mg}{A} = \\frac{12 \\times 9.8}{0.20 \\times 0.15}\\) = \\(3.9 \\times 10^{3}\\)~Pa.'
        },
        {
          text: 'What causes the pressure of a gas on the walls of its container?',
          options: [
            'the weight of the gas pressing down on the base',
            'the molecules changing momentum as they collide with the walls',
            'the attraction between the molecules and the walls',
            'the molecules colliding with each other'
          ],
          answer: 'B',
          scheme: 'The walls change the momentum of the molecules, so the molecules push on the walls.'
        },
        {
          text: 'A sample of gas contains \\(3.0 \\times 10^{24}\\) molecules. What is the amount of gas?',
          options: ['0.20~mol', '5.0~mol', '18~mol', '\\(1.8 \\times 10^{48}\\)~mol'],
          columns: 2,
          answer: 'B',
          scheme: '\\(n = \\frac{N}{N_\\mathrm{A}} = \\frac{3.0 \\times 10^{24}}{6.02 \\times 10^{23}}\\) = 5.0~mol.'
        },
        'break',
        {
          text: 'Argon has a molar mass of 40~g~mol^{-1}. What is the mass of one argon atom?',
          options: ['\\(6.6 \\times 10^{-26}\\)~kg', '\\(6.6 \\times 10^{-23}\\)~kg', '\\(2.4 \\times 10^{22}\\)~kg', '\\(2.4 \\times 10^{25}\\)~kg'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\frac{0.040}{6.02 \\times 10^{23}}\\) = \\(6.6 \\times 10^{-26}\\)~kg.'
        },
        {
          text: 'Which sample contains the greatest number of molecules?',
          options: [
            '2.0~g of hydrogen, H_{2} (molar mass 2.0~g~mol^{-1})',
            '16~g of oxygen, O_{2} (molar mass 32~g~mol^{-1})',
            '22~g of carbon dioxide, CO_{2} (molar mass 44~g~mol^{-1})',
            '14~g of nitrogen, N_{2} (molar mass 28~g~mol^{-1})'
          ],
          answer: 'A',
          scheme: 'The hydrogen is 1.0~mol; each of the others is 0.50~mol.'
        },
        {
          text: 'Air in a syringe has a volume of 300~cm^{3} at a pressure of \\(1.2 \\times 10^{5}\\)~Pa. The plunger is pushed in slowly until the volume is 90~cm^{3}. The temperature does not change. What is the new pressure?',
          options: ['\\(3.6 \\times 10^{4}\\)~Pa', '\\(1.2 \\times 10^{5}\\)~Pa', '\\(4.0 \\times 10^{5}\\)~Pa', '\\(3.6 \\times 10^{7}\\)~Pa'],
          columns: 2,
          answer: 'C',
          scheme: '\\(P_{1} V_{1} = P_{2} V_{2}\\): \\(P_{2} = \\dfrac{(1.2 \\times 10^{5}) \\times 300}{90}\\) = \\(4.0 \\times 10^{5}\\)~Pa.'
        },
        {
          text: 'A student tests Boyle’s law for a fixed mass of gas at constant temperature. Which graph is a straight line through the origin?',
          options: ['pressure against volume', 'pressure against \\(\\dfrac{1}{\\text{volume}}\\)', 'pressure \\(\\times\\) volume against volume', 'volume against pressure'],
          columns: 2,
          answer: 'B',
          scheme: 'Boyle’s law: \\(P \\propto \\frac{1}{V}\\).'
        },
        {
          text: 'A fixed mass of gas in a sealed rigid container is heated from 27~°C to 327~°C. By what factor does its pressure increase?',
          options: ['1.0', '2.0', '4.0', '12'],
          columns: 2,
          answer: 'B',
          scheme: '\\(P \\propto T\\) in kelvin: \\(\\frac{600}{300}\\) = 2.0.'
        },
        'break',
        {
          text: 'A fixed mass of gas is heated at constant pressure. Which describes the graph of its volume against its temperature in kelvin?',
          options: [
            'a straight line through the origin',
            'a straight line that meets the temperature axis at 273~K',
            'a curve that approaches the temperature axis',
            'a horizontal straight line'
          ],
          answer: 'A',
          scheme: '\\(V \\propto T\\) for a fixed mass of gas at constant pressure.'
        },
        {
          text: 'Which statement about absolute zero is correct?',
          options: [
            'It is the temperature at which every gas turns to liquid.',
            'It is the temperature at which the pressure of an ideal gas at constant volume would fall to zero.',
            'It is −273~K.',
            'It is the lowest temperature reached in a pressure law experiment.'
          ],
          answer: 'B',
          scheme: 'Absolute zero, 0~K, is where the extended pressure line meets zero.'
        },
        {
          text: 'The pressure of a fixed mass of gas is doubled and its kelvin temperature is tripled. By what factor does its volume change?',
          options: ['\\(\\dfrac{1}{6}\\)', '\\(\\dfrac{2}{3}\\)', '\\(\\dfrac{3}{2}\\)', '6'],
          columns: 2,
          answer: 'C',
          scheme: '\\(V \\propto \\frac{T}{P}\\), so the factor is \\(\\frac{3}{2}\\).'
        },
        {
          text: 'What is the volume of 0.25~mol of gas at a pressure of \\(1.0 \\times 10^{5}\\)~Pa and a temperature of 17~°C?',
          options: ['\\(3.5 \\times 10^{-4}\\)~m^{3}', '\\(6.0 \\times 10^{-3}\\)~m^{3}', '6.0~m^{3}', '\\(1.7 \\times 10^{2}\\)~m^{3}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(V = \\dfrac{nRT}{P} = \\dfrac{0.25 \\times 8.31 \\times 290}{1.0 \\times 10^{5}}\\) = \\(6.0 \\times 10^{-3}\\)~m^{3}.'
        },
        'break',
        {
          text: 'How many molecules are there in 1.0~m^{3} of gas at a pressure of \\(1.0 \\times 10^{5}\\)~Pa and a temperature of 27~°C?',
          options: ['40', '\\(2.4 \\times 10^{22}\\)', '\\(2.4 \\times 10^{25}\\)', '\\(2.7 \\times 10^{26}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(N = \\dfrac{PV}{k_\\mathrm{B} T} = \\dfrac{(1.0 \\times 10^{5}) \\times 1.0}{(1.38 \\times 10^{-23}) \\times 300}\\) = \\(2.4 \\times 10^{25}\\).'
        },
        {
          text: 'The table gives four states of the same fixed mass of gas. In which state is the gas hottest?',
          optionHead: ['\\(P\\) / \\(10^{5}\\)~Pa', '\\(V\\) / \\(10^{-3}\\)~m^{3}'],
          options: [
            ['1.0', '4.0'],
            ['2.0', '2.5'],
            ['3.0', '1.5'],
            ['4.0', '1.0']
          ],
          answer: 'B',
          scheme: '\\(T \\propto PV\\): the products are 4.0, 5.0, 4.5 and 4.0.'
        },
        {
          text: 'Gas in a sealed rigid container is at 27~°C. It is heated until its pressure rises from \\(1.0 \\times 10^{5}\\)~Pa to \\(1.5 \\times 10^{5}\\)~Pa. What is its final temperature?',
          options: ['41~°C', '177~°C', '450~°C', '723~°C'],
          columns: 2,
          answer: 'B',
          scheme: '\\(T_{2} = 300 \\times \\frac{1.5}{1.0}\\) = 450~K, which is 177~°C.'
        },
        {
          text: 'Two identical sealed containers are at the same temperature. One holds 4.0~g of helium (molar mass 4.0~g~mol^{-1}) and the other holds 4.0~g of nitrogen (molar mass 28~g~mol^{-1}). What is \\(\\dfrac{\\text{pressure of the helium}}{\\text{pressure of the nitrogen}}\\)?',
          options: ['\\(\\dfrac{1}{7}\\)', '1', '7', '49'],
          columns: 2,
          answer: 'C',
          scheme: '\\(P \\propto n\\) at the same \\(V\\) and \\(T\\): 1.0~mol of helium and \\(\\frac{1}{7}\\)~mol of nitrogen.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A plastic food box is sealed with air inside at 20~°C and a pressure of \\(1.01 \\times 10^{5}\\)~Pa. It is put in a freezer at −18~°C. The lid measures 0.18~m by 0.12~m. The air outside the box stays at \\(1.01 \\times 10^{5}\\)~Pa, and the volume of the box does not change.',
          body: [
            {
              part: 'Show that the pressure of the air inside the box falls to about \\(8.8 \\times 10^{4}\\)~Pa.',
              marks: 2, lines: 3,
              scheme: ['Constant volume: \\(\\dfrac{P_{1}}{T_{1}} = \\dfrac{P_{2}}{T_{2}}\\), with 293~K and 255~K (1)', '\\(P_{2} = (1.01 \\times 10^{5}) \\times \\dfrac{255}{293}\\) = \\(8.79 \\times 10^{4}\\)~Pa (1)']
            },
            {
              part: 'Calculate the resultant force on the lid due to the air.',
              marks: 3, lines: 4,
              scheme: ['Area \\(0.18 \\times 0.12\\) = 0.0216~m^{2} (1)', 'Pressure difference \\((1.01 \\times 10^{5}) - (8.79 \\times 10^{4})\\) = \\(1.3 \\times 10^{4}\\)~Pa (1)', '\\(F = PA = (1.31 \\times 10^{4}) \\times 0.0216\\) = **280~N**, into the box (1)']
            },
            {
              part: 'Explain, in terms of molecules, how the air inside the box exerts a force on the lid.',
              marks: 3, lines: 5,
              scheme: ['Molecules collide with the lid and their momentum changes (1)', 'The lid exerts a force on the molecules, equal to the rate of change of momentum (1)', 'By Newton’s third law the molecules exert an equal and opposite force on the lid (1)']
            }
          ]
        },
        'break',
        {
          text: 'A sealed glass ampoule of volume 25~cm^{3} contains 0.50~g of neon at 20~°C. Neon has a molar mass of 20~g~mol^{-1}.',
          body: [
            {
              part: 'Calculate the amount of neon, in moles.',
              marks: 1, lines: 2,
              scheme: '\\(n = \\dfrac{0.50}{20}\\) = **0.025~mol** (1)'
            },
            {
              part: 'Calculate the number of neon atoms in the ampoule.',
              marks: 1, lines: 2,
              scheme: '\\(N = n N_\\mathrm{A} = 0.025 \\times (6.02 \\times 10^{23})\\) = **\\(1.5 \\times 10^{22}\\)** (1)'
            },
            {
              part: 'Determine the mass of one neon atom, in kg.',
              marks: 2, lines: 3,
              scheme: ['Molar mass 0.020~kg~mol^{-1} (1)', '\\(m = \\dfrac{0.020}{6.02 \\times 10^{23}}\\) = **\\(3.3 \\times 10^{-26}\\)~kg** (1)']
            },
            {
              part: 'Calculate the pressure of the neon, using \\(PV = Nk_\\mathrm{B}T\\).',
              marks: 2, lines: 3,
              scheme: ['\\(P = \\dfrac{Nk_\\mathrm{B}T}{V}\\), with \\(V = 2.5 \\times 10^{-5}\\)~m^{3} (1)', '\\(P = \\dfrac{(1.5 \\times 10^{22}) \\times (1.38 \\times 10^{-23}) \\times 293}{2.5 \\times 10^{-5}}\\) = **\\(2.4 \\times 10^{6}\\)~Pa** (1). Allow ecf from (b).']
            },
            {
              part: 'Show that \\(PV = nRT\\) gives the same pressure, and explain why.',
              marks: 2, lines: 4,
              scheme: ['\\(P = \\dfrac{0.025 \\times 8.31 \\times 293}{2.5 \\times 10^{-5}}\\) = \\(2.4 \\times 10^{6}\\)~Pa (1)', '\\(nR = \\dfrac{N}{N_\\mathrm{A}} R = Nk_\\mathrm{B}\\), because \\(k_\\mathrm{B} = \\dfrac{R}{N_\\mathrm{A}}\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student traps air in a sealed syringe connected to a pressure gauge. The student pushes the plunger in slowly and records the volume \\(V\\) and the pressure \\(P\\) of the air.',
          body: [
            { table: { head: ['\\(V\\) / cm^{3}', '50', '40', '30', '25', '20'], rows: [['\\(P\\) / kPa', '100', '126', '166', '199', '251'], ['\\(\\dfrac{1}{V}\\) / cm^{-3}', '0.020', '', '', '0.040', '']] } },
            {
              part: 'Complete the table.',
              marks: 1, lines: 0,
              scheme: '0.025, 0.033, 0.050 (1)'
            },
            {
              figure: 'graph', size: [110, 42],
              x: { min: 0, max: 0.06, major: 0.01, minor: 5, label: '*V*^{-1} / cm^{-3}', decimals: 2 },
              y: { min: 0, max: 300, major: 50, minor: 5, label: '*P* / kPa', decimals: 0 }
            },
            {
              part: 'On the grid, plot the data and draw the line of best fit.',
              marks: 2, lines: 0,
              scheme: ['All five points plotted correctly (1); a straight line through the origin (1)']
            },
            {
              part: 'Explain how the graph shows that the air obeys Boyle’s law.',
              marks: 2, lines: 2,
              scheme: ['A straight line through the origin, so \\(P\\) is proportional to \\(\\frac{1}{V}\\) (1)', 'So \\(PV\\) is constant for this fixed mass of gas (1)']
            },
            {
              part: 'Explain why the student pushes the plunger in slowly.',
              marks: 2, lines: 2,
              scheme: ['Pushing the plunger does work on the air and warms it (1)', 'Slowly, so the energy has time to escape and the temperature stays constant (1)']
            },
            {
              part: 'The temperature of the air is 20~°C. Use the gradient of the graph to determine the amount of air in the syringe.',
              marks: 3, lines: 3,
              scheme: ['Gradient \\(= PV\\) = 5000~kPa~cm^{3} = 5.0~J (1)', '\\(PV = nRT\\), so \\(n = \\dfrac{PV}{RT} = \\dfrac{5.0}{8.31 \\times 293}\\) (1)', '= **\\(2.1 \\times 10^{-3}\\)~mol** (1). Allow 4800 to 5200~kPa~cm^{3} for the gradient.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student heats a sealed flask of air in a water bath and measures its pressure at six temperatures. The points are plotted on the graph.',
          body: [
            {
              figure: 'graph', size: [112, 50],
              x: { min: -300, max: 100, major: 50, minor: 5, label: 'Temperature / °C', decimals: 0 },
              y: { min: 0, max: 140, major: 20, minor: 4, label: 'Pressure / kPa', decimals: 0 },
              points: [[0, 92.0], [20, 98.9], [40, 105.3], [60, 112.4], [80, 118.8], [100, 125.9]]
            },
            {
              part: 'On the graph, draw the line of best fit and extend it to zero pressure.',
              marks: 1, lines: 0,
              scheme: 'A straight line through the points, extended to the temperature axis (1)'
            },
            {
              part: 'Use the graph to estimate absolute zero, in °C.',
              marks: 1, lines: 2,
              scheme: 'About **−270~°C** (1). Allow −260 to −290~°C.'
            },
            {
              part: 'Explain why the line can be extended to zero pressure, although no gas could be cooled that far and stay a gas.',
              marks: 2, lines: 3,
              scheme: ['The extended line describes an ideal gas, which never turns to liquid (1)', 'Every gas gives a line to the same point, so it marks a real limit of temperature, absolute zero (1)']
            },
            {
              part: 'A student says that, because the pressure is proportional to the temperature, heating the flask from 40~°C to 80~°C doubles the pressure. Explain why the student is wrong, and calculate the factor by which the pressure increases.',
              marks: 2, lines: 3,
              scheme: ['The pressure is proportional to the kelvin temperature, not the Celsius temperature (1)', '\\(\\dfrac{353}{313}\\) = **1.13** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Gas is trapped in a vertical cylinder by a frictionless piston of mass 2.0~kg and area \\(4.0 \\times 10^{-3}\\)~m^{2}. The atmospheric pressure is \\(1.0 \\times 10^{5}\\)~Pa. The piston is free to move, and it is at rest.',
          body: [
            {
              part: 'Show that the pressure of the gas is about \\(1.05 \\times 10^{5}\\)~Pa.',
              marks: 2, lines: 3,
              scheme: ['The gas supports the piston’s weight as well as the atmosphere: \\(P = P_\\mathrm{atm} + \\dfrac{mg}{A}\\) (1)', '\\(P = (1.0 \\times 10^{5}) + \\dfrac{2.0 \\times 9.8}{4.0 \\times 10^{-3}}\\) = \\(1.049 \\times 10^{5}\\)~Pa (1)']
            },
            {
              part: 'The gas has a volume of \\(6.0 \\times 10^{-4}\\)~m^{3} at 20~°C. It is heated to 100~°C. Calculate its new volume.',
              marks: 2, lines: 3,
              scheme: ['Constant pressure: \\(\\dfrac{V_{1}}{T_{1}} = \\dfrac{V_{2}}{T_{2}}\\), with 293~K and 373~K (1)', '\\(V_{2} = (6.0 \\times 10^{-4}) \\times \\dfrac{373}{293}\\) = **\\(7.6 \\times 10^{-4}\\)~m^{3}** (1)']
            },
            {
              part: 'Calculate how far the piston rises.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{(7.64 - 6.0) \\times 10^{-4}}{4.0 \\times 10^{-3}}\\) = **0.041~m** (1). Allow ecf from (b).'
            },
            {
              part: 'Sketch a graph to show how the volume of the gas would vary with its temperature in °C, from −300~°C to 100~°C, if it behaved as an ideal gas throughout.',
              marks: 2, box: { height: 55 },
              scheme: ['A straight line with a positive gradient (1)', 'Meeting zero volume at −273~°C (1)']
            }
          ]
        },
        'break',
        {
          text: 'A diver breathes out a bubble of air with a volume of 2.0~cm^{3} at a depth where the pressure is \\(3.5 \\times 10^{5}\\)~Pa and the temperature is 8~°C. The bubble rises to the surface, where the pressure is \\(1.0 \\times 10^{5}\\)~Pa and the temperature is 22~°C. No air enters or leaves the bubble.',
          body: [
            {
              part: 'Calculate the volume of the bubble at the surface.',
              marks: 3, lines: 5,
              scheme: ['\\(\\dfrac{P_{1} V_{1}}{T_{1}} = \\dfrac{P_{2} V_{2}}{T_{2}}\\), so \\(V_{2} = \\dfrac{P_{1} V_{1} T_{2}}{T_{1} P_{2}}\\) (1)', 'Temperatures 281~K and 295~K (1)', '\\(V_{2} = \\dfrac{(3.5 \\times 10^{5}) \\times 2.0 \\times 295}{281 \\times (1.0 \\times 10^{5})}\\) = **7.3~cm^{3}** (1)']
            },
            {
              part: 'Explain why the volume can be left in cm^{3} in this calculation, but the temperature must be in kelvin.',
              marks: 2, lines: 4,
              scheme: ['\\(V\\) appears on both sides of the equation, so any unit cancels, as do the pressure units (1)', 'The gas laws need \\(T\\) proportional to \\(PV\\), which is true only for the absolute (kelvin) temperature (1)']
            },
            {
              part: 'Determine which change has the greater effect on the volume of the bubble: the fall in pressure or the rise in temperature.',
              marks: 2, lines: 4,
              scheme: ['Pressure alone multiplies the volume by \\(\\dfrac{3.5}{1.0}\\) = 3.5 (1)', 'Temperature alone multiplies it by \\(\\dfrac{295}{281}\\) = 1.05, so the fall in pressure has the greater effect (1)']
            },
            {
              part: 'Explain why a diver must breathe out while rising to the surface.',
              marks: 1, lines: 3,
              scheme: 'The air in the lungs expands as the pressure falls, and could damage the lungs if it cannot escape (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A helium cylinder used to fill party balloons has an internal volume of 0.0080~m^{3}. It contains helium at a pressure of \\(1.4 \\times 10^{7}\\)~Pa and a temperature of 20~°C. Each balloon is filled to a volume of 0.0062~m^{3} at a pressure of \\(1.03 \\times 10^{5}\\)~Pa and a temperature of 20~°C. Helium has a molar mass of 4.0~g~mol^{-1}.',
          body: [
            {
              part: 'Calculate the amount of helium in the cylinder, in moles.',
              marks: 2, lines: 3,
              scheme: ['\\(PV = nRT\\), so \\(n = \\dfrac{PV}{RT}\\) (1)', '\\(n = \\dfrac{(1.4 \\times 10^{7}) \\times 0.0080}{8.31 \\times 293}\\) = **46~mol** (1)']
            },
            {
              part: 'Calculate the amount of helium in one balloon.',
              marks: 1, lines: 2,
              scheme: '\\(n = \\dfrac{(1.03 \\times 10^{5}) \\times 0.0062}{8.31 \\times 293}\\) = **0.26~mol** (1)'
            },
            {
              part: 'Helium stops flowing into a balloon when the pressure in the cylinder has fallen to \\(1.03 \\times 10^{5}\\)~Pa. Determine the number of balloons that the cylinder can fill.',
              marks: 3, lines: 5,
              scheme: ['Helium left in the cylinder \\(\\dfrac{(1.03 \\times 10^{5}) \\times 0.0080}{8.31 \\times 293}\\) = 0.34~mol (1)', 'Helium used \\(46.0 - 0.34\\) = 45.7~mol (1)', '\\(\\dfrac{45.7}{0.262}\\) = 174, so **174 balloons** (1). Allow 174 to 176 from rounded values, and ecf.']
            },
            {
              part: 'A filled balloon is taken outside, where the temperature is 5~°C. The pressure in the balloon does not change. Calculate its new volume.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{V_{1}}{T_{1}} = \\dfrac{V_{2}}{T_{2}}\\), with 293~K and 278~K (1)', '\\(V_{2} = 0.0062 \\times \\dfrac{278}{293}\\) = **0.0059~m^{3}** (1)']
            }
          ]
        },
        'break',
        {
          text: 'The pressure–volume diagram shows changes of a fixed mass of gas. The gas starts in state A at a temperature of 300~K. It is heated from A to B, cooled from B to C, and returned along the curve from C to A.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="82mm" height="63.5mm" viewBox="0 0 102 79"><line x1="18.00" x2="18.00" y1="4" y2="64" stroke="#b4bac1" stroke-width="0.22"/><line y1="64.00" y2="64.00" x1="18" x2="98" stroke="#b4bac1" stroke-width="0.22"/><line x1="22.00" x2="22.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="61.00" y2="61.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="26.00" x2="26.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="58.00" y2="58.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="30.00" x2="30.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="55.00" y2="55.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="34.00" x2="34.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="52.00" y2="52.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="38.00" x2="38.00" y1="4" y2="64" stroke="#b4bac1" stroke-width="0.22"/><line y1="49.00" y2="49.00" x1="18" x2="98" stroke="#b4bac1" stroke-width="0.22"/><line x1="42.00" x2="42.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="46.00" y2="46.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="46.00" x2="46.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="43.00" y2="43.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="50.00" x2="50.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="40.00" y2="40.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="54.00" x2="54.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="37.00" y2="37.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="58.00" x2="58.00" y1="4" y2="64" stroke="#b4bac1" stroke-width="0.22"/><line y1="34.00" y2="34.00" x1="18" x2="98" stroke="#b4bac1" stroke-width="0.22"/><line x1="62.00" x2="62.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="31.00" y2="31.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="66.00" x2="66.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="28.00" y2="28.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="70.00" x2="70.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="25.00" y2="25.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="74.00" x2="74.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="22.00" y2="22.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="78.00" x2="78.00" y1="4" y2="64" stroke="#b4bac1" stroke-width="0.22"/><line y1="19.00" y2="19.00" x1="18" x2="98" stroke="#b4bac1" stroke-width="0.22"/><line x1="82.00" x2="82.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="16.00" y2="16.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="86.00" x2="86.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="13.00" y2="13.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="90.00" x2="90.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="10.00" y2="10.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="94.00" x2="94.00" y1="4" y2="64" stroke="#e2e5e9" stroke-width="0.15"/><line y1="7.00" y2="7.00" x1="18" x2="98" stroke="#e2e5e9" stroke-width="0.15"/><line x1="98.00" x2="98.00" y1="4" y2="64" stroke="#b4bac1" stroke-width="0.22"/><line y1="4.00" y2="4.00" x1="18" x2="98" stroke="#b4bac1" stroke-width="0.22"/><line x1="18" y1="64" x2="98" y2="64" stroke="#1b1b1b" stroke-width="0.3"/><line x1="18" y1="4" x2="18" y2="64" stroke="#1b1b1b" stroke-width="0.3"/><text x="18.00" y="69" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0</text><text x="15.8" y="65.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0</text><text x="38.00" y="69" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1</text><text x="15.8" y="50.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1</text><text x="58.00" y="69" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2</text><text x="15.8" y="35.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2</text><text x="78.00" y="69" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3</text><text x="15.8" y="20.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3</text><text x="98.00" y="69" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4</text><text x="15.8" y="5.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4</text><text x="58.0" y="76" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">V / 10⁻³ m³</text><text transform="translate(9 34.0) rotate(-90)" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P / 10⁵ Pa</text><polyline points="38.00,19.00 78.00,19.00 78.00,49.00 77.00,48.75 76.00,48.48 75.00,48.21 74.00,47.93 73.00,47.64 72.00,47.33 71.00,47.02 70.00,46.69 69.00,46.35 68.00,46.00 67.00,45.63 66.00,45.25 65.00,44.85 64.00,44.43 63.00,44.00 62.00,43.55 61.00,43.07 60.00,42.57 59.00,42.05 58.00,41.50 57.00,40.92 56.00,40.32 55.00,39.68 54.00,39.00 53.00,38.29 52.00,37.53 51.00,36.73 50.00,35.88 49.00,34.97 48.00,34.00 47.00,32.97 46.00,31.86 45.00,30.67 44.00,29.38 43.00,28.00 42.00,26.50 41.00,24.87 40.00,23.09 39.00,21.14 38.00,19.00" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polygon points="59.10,19.00 56.90,20.10 56.90,17.90" fill="#1b1b1b"/><polygon points="78.00,35.10 76.90,32.90 79.10,32.90" fill="#1b1b1b"/><polygon points="49.17,35.15 51.55,35.78 50.10,37.43" fill="#1b1b1b"/><circle cx="38.00" cy="19.00" r="0.9" fill="#1b1b1b"/><text x="34.00" y="17.50" font-size="3.6" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><circle cx="78.00" cy="19.00" r="0.9" fill="#1b1b1b"/><text x="79.50" y="17.50" font-size="3.6" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><circle cx="78.00" cy="49.00" r="0.9" fill="#1b1b1b"/><text x="79.50" y="53.00" font-size="3.6" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text></svg>' },
            {
              part: 'Calculate the amount of gas, in moles.',
              marks: 2, lines: 3,
              scheme: ['\\(n = \\dfrac{PV}{RT}\\), at A (1)', '\\(n = \\dfrac{(3.0 \\times 10^{5}) \\times (1.0 \\times 10^{-3})}{8.31 \\times 300}\\) = **0.12~mol** (1)']
            },
            {
              part: 'Determine the temperature of the gas in state B.',
              marks: 2, lines: 2,
              scheme: ['\\(\\dfrac{P_\\mathrm{A} V_\\mathrm{A}}{T_\\mathrm{A}} = \\dfrac{P_\\mathrm{B} V_\\mathrm{B}}{T_\\mathrm{B}}\\), and \\(P\\) is the same, so \\(T_\\mathrm{B} = 300 \\times \\dfrac{3.0}{1.0}\\) (1)', '= **900~K** (1)']
            },
            {
              part: 'Show that the temperature in state C is 300~K, and state the name of the curve from C to A.',
              marks: 2, lines: 3,
              scheme: ['\\(PV\\) at C is \\((1.0 \\times 10^{5}) \\times (3.0 \\times 10^{-3})\\) = 300~J, the same as at A, so 300~K (1)', 'An isotherm (1)']
            },
            {
              part: 'Determine the volume of the gas on the curve from C to A when its pressure is \\(2.0 \\times 10^{5}\\)~Pa.',
              marks: 1, lines: 2,
              scheme: '\\(V = \\dfrac{300}{2.0 \\times 10^{5}}\\) = **\\(1.5 \\times 10^{-3}\\)~m^{3}** (1)'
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
          text: 'Two rigid flasks, X and Y, are joined by a narrow tube with a closed tap. Flask X has a volume of \\(2.0 \\times 10^{-3}\\)~m^{3} and contains gas at \\(3.0 \\times 10^{5}\\)~Pa. Flask Y has a volume of \\(3.0 \\times 10^{-3}\\)~m^{3} and contains the same gas at \\(1.0 \\times 10^{5}\\)~Pa. Both flasks are at 300~K. Ignore the volume of the tube.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="96mm" height="34mm" viewBox="0 0 96 34"><rect x="4" y="6" width="26" height="22" rx="3" fill="none" stroke="#1b1b1b" stroke-width="0.45"/><rect x="58" y="3" width="34" height="28" rx="3" fill="none" stroke="#1b1b1b" stroke-width="0.45"/><line x1="30" y1="15.6" x2="58" y2="15.6" stroke="#1b1b1b" stroke-width="0.4"/><line x1="30" y1="18.4" x2="58" y2="18.4" stroke="#1b1b1b" stroke-width="0.4"/><circle cx="44" cy="17" r="3" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><line x1="41.9" y1="19.1" x2="46.1" y2="14.9" stroke="#1b1b1b" stroke-width="0.6"/><text x="44" y="11" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">tap</text><text x="17" y="18.2" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">X</text><text x="75" y="18.2" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Y</text></svg>' },
            {
              part: 'The tap is opened and the temperature stays at 300~K. Determine the final pressure.',
              marks: 3, lines: 4,
              scheme: ['The total amount of gas is unchanged: \\(P_\\mathrm{X} V_\\mathrm{X} + P_\\mathrm{Y} V_\\mathrm{Y} = P(V_\\mathrm{X} + V_\\mathrm{Y})\\) (1)', '\\((3.0 \\times 10^{5}) \\times (2.0 \\times 10^{-3}) + (1.0 \\times 10^{5}) \\times (3.0 \\times 10^{-3})\\) = 900~J (1)', '\\(P = \\dfrac{900}{5.0 \\times 10^{-3}}\\) = **\\(1.8 \\times 10^{5}\\)~Pa** (1)']
            },
            {
              part: 'With the tap still open, flask Y is heated to 400~K while flask X is kept at 300~K. Determine the new pressure.',
              marks: 4, lines: 6,
              scheme: ['The pressure is the same in both flasks, but the temperatures differ (1)', '\\(nR = \\dfrac{900}{300}\\) = 3.0~J~K^{-1} in total (1)', '\\(P \\left(\\dfrac{V_\\mathrm{X}}{300} + \\dfrac{V_\\mathrm{Y}}{400}\\right) = 3.0\\) (1)', '\\(P = \\dfrac{3.0}{(6.67 \\times 10^{-6}) + (7.50 \\times 10^{-6})}\\) = **\\(2.1 \\times 10^{5}\\)~Pa** (1)']
            },
            {
              part: 'Determine the fraction of the gas that is now in flask Y, and explain why it is less than when both flasks were at 300~K.',
              marks: 2, lines: 4,
              scheme: ['\\(\\dfrac{7.50 \\times 10^{-6}}{(6.67 \\times 10^{-6}) + (7.50 \\times 10^{-6})}\\) = **0.53**, against 0.60 before (1)', 'At the same pressure, hotter gas needs fewer molecules in each unit volume, so some gas moves from Y to X (1)']
            }
          ]
        },
        'break',
        {
          text: 'A hot-air balloon has an envelope of volume 2500~m^{3}, open at the bottom, so the air inside stays at the pressure of the air outside, \\(1.01 \\times 10^{5}\\)~Pa. The air outside is at 290~K. Air has a molar mass of 29~g~mol^{-1}. In a simple model, the greatest load the balloon can lift (envelope, basket and passengers) has a mass equal to the mass of outside air that the envelope displaces minus the mass of hot air inside it.',
          body: [
            {
              part: 'Show that the density of the outside air is about 1.2~kg~m^{-3}.',
              marks: 2, lines: 3,
              scheme: ['\\(PV = nRT\\) with \\(n = \\dfrac{m}{M}\\), so \\(\\rho = \\dfrac{m}{V} = \\dfrac{PM}{RT}\\) (1)', '\\(\\rho = \\dfrac{(1.01 \\times 10^{5}) \\times 0.029}{8.31 \\times 290}\\) = 1.22~kg~m^{-3} (1)']
            },
            {
              part: 'The air inside is heated to 370~K. Determine the greatest load the balloon can lift.',
              marks: 3, lines: 4,
              scheme: ['At constant pressure \\(\\rho \\propto \\dfrac{1}{T}\\): \\(\\rho_\\mathrm{in} = 1.215 \\times \\dfrac{290}{370}\\) = 0.952~kg~m^{-3} (1)', 'Mass difference \\((1.215 - 0.952) \\times 2500\\) (1)', '= **660~kg** (1)']
            },
            {
              part: 'Determine the temperature of the air inside needed to lift a load of 800~kg.',
              marks: 3, lines: 5,
              scheme: ['\\(\\rho_\\mathrm{in} = 1.215 - \\dfrac{800}{2500}\\) = 0.895~kg~m^{-3} (1)', '\\(T = 290 \\times \\dfrac{1.215}{0.895}\\) (1)', '= **390~K** (1)']
            },
            {
              part: 'Explain why the balloon can lift less on a hot day, with the air inside still at 370~K.',
              marks: 2, lines: 4,
              scheme: ['The outside air is less dense, so the envelope displaces a smaller mass of air (1)', 'The hot air inside has the same density as before, so the difference, and the load, is smaller (1)']
            }
          ]
        }
      ]
    }
  ]
});
