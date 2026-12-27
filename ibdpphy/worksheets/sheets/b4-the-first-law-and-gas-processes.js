// B.4 deck slides 3–21 (Parts 1 and 2, HL only): closed and isolated systems, the internal energy of a monatomic ideal
// gas, work done by a gas and the area under a P–V path, the first law, isovolumetric, isobaric, isothermal and adiabatic
// changes, PV^(5/3) for a monatomic gas, and cyclic processes. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'The first law and gas processes',
  file: 'B.4 - The First Law and Gas Processes',
  footer: 'The First Law and Gas Processes, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Treat every gas as an ideal gas. \\(W\\) is the work done by the gas.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which can cross the boundary of a closed system?',
          options: ['neither mass nor energy', 'energy only', 'mass only', 'both mass and energy'],
          columns: 2,
          answer: 'B',
          scheme: 'A closed system keeps its mass; energy crosses as heat or work.'
        },
        {
          text: 'What is the internal energy of a monatomic ideal gas?',
          options: [
            'the total random kinetic energy of its atoms',
            'the total potential energy of its atoms',
            'the average kinetic energy of one atom',
            'the thermal energy supplied to the gas'
          ],
          answer: 'A',
          scheme: 'No forces between the atoms, so no potential energy: only random kinetic energy.'
        },
        {
          text: 'The temperature of 3.0~mol of a monatomic ideal gas rises by 40~K. What is the increase in its internal energy?',
          options: ['\\(1.0 \\times 10^{3}\\)~J', '\\(1.5 \\times 10^{3}\\)~J', '\\(2.5 \\times 10^{3}\\)~J', '\\(3.0 \\times 10^{3}\\)~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta U = \\tfrac{3}{2} nR\\Delta T = 1.5 \\times 3.0 \\times 8.31 \\times 40\\) = 1500~J.'
        },
        {
          text: 'Which unit is equivalent to the joule?',
          options: ['Pa~m^{-3}', 'Pa~m^{2}', 'Pa~m^{3}', 'N~m^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(W = P\\Delta V\\): Pa × m^{3} = N~m^{-2} × m^{3} = N~m = J.'
        },
        'break',
        {
          text: 'A gas at a constant pressure of \\(2.5 \\times 10^{5}\\)~Pa expands from \\(1.2 \\times 10^{-3}\\)~m^{3} to \\(3.0 \\times 10^{-3}\\)~m^{3}. What is the work done by the gas?',
          options: ['300~J', '450~J', '750~J', '1050~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(W = P\\Delta V = (2.5 \\times 10^{5}) \\times (1.8 \\times 10^{-3})\\) = 450~J.'
        },
        {
          text: '300~J of work is done on a gas while it loses 120~J of thermal energy to its surroundings. What is the change in the internal energy of the gas?',
          options: ['−420~J', '−180~J', '+180~J', '+420~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(Q = -120\\)~J, \\(W = -300\\)~J: \\(\\Delta U = Q - W = -120 - (-300)\\) = +180~J.'
        },
        {
          text: 'A gas is supplied with 250~J of thermal energy and its internal energy increases by 100~J. What work is done?',
          options: ['150~J by the gas', '150~J on the gas', '350~J by the gas', '350~J on the gas'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\Delta U = Q - W\\): \\(100 = 250 - W\\), so \\(W\\) = +150~J, done by the gas.'
        },
        {
          text: 'A gas expands from \\(1.0 \\times 10^{-3}\\)~m^{3} to \\(3.0 \\times 10^{-3}\\)~m^{3}. Its pressure falls steadily, along a straight line on a P–V diagram, from \\(4.0 \\times 10^{5}\\)~Pa to \\(2.0 \\times 10^{5}\\)~Pa. What is the work done by the gas?',
          options: ['400~J', '600~J', '800~J', '1200~J'],
          columns: 2,
          answer: 'B',
          scheme: 'Area of the trapezoid: \\(\\tfrac{1}{2} \\times (6.0 \\times 10^{5}) \\times (2.0 \\times 10^{-3})\\) = 600~J.'
        },
        {
          text: 'Which change is shown by a vertical line on a P–V diagram?',
          options: ['isobaric', 'isovolumetric', 'isothermal', 'adiabatic'],
          columns: 2,
          answer: 'B',
          scheme: 'The volume does not change.'
        },
        'break',
        {
          text: 'A gas expands isothermally. Which describes the thermal energy \\(Q\\) supplied to the gas, the work \\(W\\) done by the gas and the change in internal energy \\(\\Delta U\\)?',
          optionHead: ['\\(Q\\)', '\\(W\\)', '\\(\\Delta U\\)'],
          options: [
            ['zero', 'positive', 'negative'],
            ['positive', 'positive', 'zero'],
            ['positive', 'zero', 'positive'],
            ['negative', 'positive', 'zero']
          ],
          answer: 'B',
          scheme: 'Constant \\(T\\), so \\(\\Delta U = 0\\) and \\(Q = W\\), both positive in an expansion.'
        },
        {
          text: 'A gas does 350~J of work as it expands adiabatically. Which is correct?',
          optionHead: ['\\(Q\\)', '\\(\\Delta U\\)'],
          options: [
            ['0', '−350~J'],
            ['0', '+350~J'],
            ['−350~J', '0'],
            ['+350~J', '0']
          ],
          answer: 'A',
          scheme: 'Adiabatic: \\(Q = 0\\), so \\(\\Delta U = -W\\) = −350~J.'
        },
        {
          text: 'A gas in a cylinder is compressed very quickly. Why does its temperature rise?',
          options: [
            'Thermal energy flows in from the walls of the cylinder.',
            'Work is done on the gas, and there is no time for thermal energy to leave it.',
            'The pressure rises, and the temperature always rises with the pressure.',
            'The atoms are pushed closer together, so their potential energy rises.'
          ],
          answer: 'B',
          scheme: 'Nearly adiabatic: \\(Q \\approx 0\\) and \\(W\\) is negative, so \\(\\Delta U\\) is positive.'
        },
        {
          text: 'A monatomic ideal gas is compressed adiabatically to half its volume. By what factor does its pressure increase?',
          options: ['1.5', '2.0', '2.5', '3.2'],
          columns: 2,
          answer: 'D',
          scheme: '\\(PV^{\\frac{5}{3}}\\) is constant: \\(\\dfrac{P_{2}}{P_{1}} = 2^{\\frac{5}{3}}\\) = 3.2.'
        },
        'break',
        {
          text: 'A monatomic ideal gas at a constant pressure of \\(1.0 \\times 10^{5}\\)~Pa expands from \\(2.0 \\times 10^{-3}\\)~m^{3} to \\(6.0 \\times 10^{-3}\\)~m^{3}. What is the increase in its internal energy?',
          options: ['400~J', '600~J', '1000~J', '1200~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta U = \\tfrac{3}{2} nR\\Delta T = \\tfrac{3}{2} P\\Delta V = 1.5 \\times (1.0 \\times 10^{5}) \\times (4.0 \\times 10^{-3})\\) = 600~J.'
        },
        {
          text: 'A monatomic ideal gas is heated at constant pressure. What fraction of the thermal energy supplied increases its internal energy?',
          options: ['\\(\\dfrac{2}{5}\\)', '\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{3}{5}\\)', '1'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta U = \\tfrac{3}{2} P\\Delta V\\) and \\(W = P\\Delta V\\), so the thermal energy supplied is \\(\\tfrac{5}{2} P\\Delta V\\) and \\(\\dfrac{\\Delta U}{Q} = \\dfrac{3}{5}\\).'
        },
        {
          text: 'An isothermal curve and an adiabatic curve pass through the same point on a P–V diagram. Why is the adiabatic curve steeper?',
          options: [
            'In an adiabatic expansion the gas also cools, so its pressure falls further.',
            'In an adiabatic expansion thermal energy flows into the gas.',
            'In an adiabatic expansion no work is done.',
            'In an isothermal expansion the internal energy of the gas falls.'
          ],
          answer: 'A',
          scheme: 'With \\(Q = 0\\) the work done comes from the internal energy, so \\(T\\) falls as well as \\(V\\) rising.'
        },
        {
          text: 'A gas is taken once round a cycle and returns to its starting state. Which quantity must be zero for the whole cycle?',
          options: ['the net work done by the gas', 'the net thermal energy supplied', 'the change in internal energy', 'the area enclosed by the cycle'],
          columns: 2,
          answer: 'C',
          scheme: 'The gas ends at its starting temperature, so \\(\\Delta U = 0\\).'
        },
        {
          text: 'A gas is taken clockwise round a rectangle on a P–V diagram. Its pressure changes between \\(1.5 \\times 10^{5}\\)~Pa and \\(4.0 \\times 10^{5}\\)~Pa, and its volume between \\(2.0 \\times 10^{-3}\\)~m^{3} and \\(5.0 \\times 10^{-3}\\)~m^{3}. What is the net work done by the gas in one cycle?',
          options: ['450~J', '750~J', '1200~J', '1650~J'],
          columns: 2,
          answer: 'B',
          scheme: 'Area enclosed: \\((2.5 \\times 10^{5}) \\times (3.0 \\times 10^{-3})\\) = 750~J.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A monatomic ideal gas is trapped in a vertical cylinder by a piston of cross-sectional area \\(5.0 \\times 10^{-3}\\)~m^{2}, which moves without friction. The pressure of the gas stays at \\(1.2 \\times 10^{5}\\)~Pa. The gas is at 290~K and the piston is 0.20~m above the base of the cylinder. The gas is heated slowly and the piston rises by 0.080~m.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="52.8mm" viewBox="0 0 80 66"><polyline points="20,8 20,58 50,58 50,8" fill="none" stroke="#1b1b1b" stroke-width="0.6"/><rect x="20.4" y="21" width="29.2" height="5" fill="#d6d9dd" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="28.2" cy="43.2" r="0.45" fill="#6b7280"/><circle cx="31.6" cy="44.9" r="0.45" fill="#6b7280"/><circle cx="38.3" cy="29.8" r="0.45" fill="#6b7280"/><circle cx="22.3" cy="51.4" r="0.45" fill="#6b7280"/><circle cx="28.7" cy="34.6" r="0.45" fill="#6b7280"/><circle cx="47.9" cy="41.2" r="0.45" fill="#6b7280"/><circle cx="43.7" cy="41.3" r="0.45" fill="#6b7280"/><circle cx="38.6" cy="32.2" r="0.45" fill="#6b7280"/><circle cx="38.5" cy="52.3" r="0.45" fill="#6b7280"/><circle cx="35.6" cy="48.8" r="0.45" fill="#6b7280"/><circle cx="39.5" cy="29.8" r="0.45" fill="#6b7280"/><circle cx="41.7" cy="44.6" r="0.45" fill="#6b7280"/><circle cx="29.8" cy="28.9" r="0.45" fill="#6b7280"/><circle cx="44.5" cy="41.2" r="0.45" fill="#6b7280"/><circle cx="40.7" cy="52.6" r="0.45" fill="#6b7280"/><circle cx="40.6" cy="53.8" r="0.45" fill="#6b7280"/><circle cx="32.3" cy="50.4" r="0.45" fill="#6b7280"/><circle cx="33.6" cy="54.2" r="0.45" fill="#6b7280"/><circle cx="44.9" cy="30.7" r="0.45" fill="#6b7280"/><circle cx="25.5" cy="34.1" r="0.45" fill="#6b7280"/><circle cx="47.1" cy="40.2" r="0.45" fill="#6b7280"/><circle cx="38.3" cy="36.4" r="0.45" fill="#6b7280"/><circle cx="35.2" cy="38.8" r="0.45" fill="#6b7280"/><circle cx="31.1" cy="44.4" r="0.45" fill="#6b7280"/><circle cx="37.2" cy="53.3" r="0.45" fill="#6b7280"/><circle cx="39.7" cy="54.0" r="0.45" fill="#6b7280"/><circle cx="44.3" cy="55.7" r="0.45" fill="#6b7280"/><circle cx="39.5" cy="32.6" r="0.45" fill="#6b7280"/><circle cx="44.4" cy="55.0" r="0.45" fill="#6b7280"/><circle cx="45.5" cy="43.9" r="0.45" fill="#6b7280"/><circle cx="40.6" cy="33.9" r="0.45" fill="#6b7280"/><circle cx="43.6" cy="44.1" r="0.45" fill="#6b7280"/><circle cx="29.4" cy="29.8" r="0.45" fill="#6b7280"/><circle cx="44.2" cy="55.7" r="0.45" fill="#6b7280"/><circle cx="24.3" cy="50.4" r="0.45" fill="#6b7280"/><circle cx="32.7" cy="32.2" r="0.45" fill="#6b7280"/><circle cx="29.6" cy="49.5" r="0.45" fill="#6b7280"/><circle cx="44.7" cy="29.2" r="0.45" fill="#6b7280"/><circle cx="38.0" cy="29.3" r="0.45" fill="#6b7280"/><circle cx="40.7" cy="37.3" r="0.45" fill="#6b7280"/><text x="35.0" y="44.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">gas</text><text x="53.0" y="24.5" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">piston</text><rect x="20.4" y="9" width="29.2" height="5" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.2 1"/><text x="53.0" y="12.5" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">final position</text><line x1="15" y1="14" x2="15" y2="26" stroke="#555" stroke-width="0.25"/><polyline points="14.27,15.64 15.00,14.00 15.73,15.64" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="15.73,24.36 15.00,26.00 14.27,24.36" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="13.5" y="21.2" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.080 m</text><line x1="15" y1="28" x2="15" y2="58" stroke="#555" stroke-width="0.25"/><polyline points="14.27,29.64 15.00,28.00 15.73,29.64" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="15.73,56.36 15.00,58.00 14.27,56.36" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="13.5" y="44.0" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.20 m</text><rect x="26" y="59.5" width="18" height="2.5" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="53.0" y="62.0" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">heater</text></svg>' },
            {
              part: 'Calculate the work done by the gas.',
              marks: 2, lines: 2,
              scheme: ['\\(\\Delta V = A\\Delta x = (5.0 \\times 10^{-3}) \\times 0.080 = 4.0 \\times 10^{-4}\\)~m^{3} (1)', '\\(W = P\\Delta V = (1.2 \\times 10^{5}) \\times (4.0 \\times 10^{-4})\\) = **48~J** (1)']
            },
            {
              part: 'Show that the internal energy of the gas increases by about 70~J.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta U = \\tfrac{3}{2} nR\\Delta T\\), and at constant pressure \\(nR\\Delta T = P\\Delta V\\) (1)', '\\(\\Delta U = \\tfrac{3}{2} \\times 48\\) = 72~J (1)']
            },
            {
              part: 'Determine the thermal energy supplied to the gas.',
              marks: 2, lines: 2,
              scheme: ['\\(\\Delta U = Q - W\\): \\(72 = Q - 48\\) (1)', 'Thermal energy supplied **120~J** (1). Allow ecf.']
            },
            {
              part: 'Calculate the final temperature of the gas.',
              marks: 2, lines: 2,
              scheme: ['At constant pressure \\(\\dfrac{V}{T}\\) is constant, and \\(\\dfrac{V_{2}}{V_{1}} = \\dfrac{0.28}{0.20}\\) (1)', '\\(T_{2} = 290 \\times 1.4\\) = **410~K** (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table shows four changes to a fixed mass of gas. \\(Q\\) is the thermal energy supplied to the gas, \\(W\\) is the work done by the gas and \\(\\Delta U\\) is the change in its internal energy.',
          body: [
            {
              table: {
                head: ['Change', '\\(Q\\) / J', '\\(W\\) / J', '\\(\\Delta U\\) / J'],
                rows: [
                  ['1', '+400', '+150', ''],
                  ['2', '−200', '', '+100'],
                  ['3', '', '+80', '0'],
                  ['4', '0', '−250', '']
                ]
              }
            },
            {
              part: 'Complete the table.',
              marks: 4,
              scheme: ['Change 1: \\(\\Delta U\\) = +250 (1)', 'Change 2: \\(W\\) = −300 (1)', 'Change 3: \\(Q\\) = +80 (1)', 'Change 4: \\(\\Delta U\\) = +250 (1)']
            },
            {
              part: 'Identify the type of change in change 3 and in change 4.',
              marks: 2, lines: 2,
              scheme: 'Change 3: isothermal expansion (1); change 4: adiabatic compression (1)'
            },
            {
              part: 'In change 1 the gas pushes a piston outward. Explain, in terms of the atoms of the gas, why the internal energy of the gas rises by less than the thermal energy supplied.',
              marks: 2, lines: 4,
              scheme: ['Atoms that hit the piston as it moves away rebound with a smaller speed (1)', 'So part of the energy supplied leaves the gas as work done on the piston, and the total kinetic energy of the atoms, the internal energy, rises by less (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the pressure \\(P\\) of a gas changes with its volume \\(V\\) as the gas expands from state X (\\(1.0 \\times 10^{-3}\\)~m^{3}, \\(6.0 \\times 10^{5}\\)~Pa) to state Y (\\(4.0 \\times 10^{-3}\\)~m^{3}, \\(1.5 \\times 10^{5}\\)~Pa).',
          body: [
            {
              figure: 'graph', size: [110, 48],
              x: { min: 0, max: 4.5, major: 0.5, minor: 5, label: '*V* / 10^{-3}~m^{3}', decimals: 1 },
              y: { min: 0, max: 7, major: 1, minor: 5, label: '*P* / 10^{5}~Pa', decimals: 0 },
              path: Array.from({ length: 61 }, (_, i) => [1 + i * 0.05, 6 / (1 + i * 0.05)])
            },
            {
              part: 'Show that the change from X to Y is isothermal.',
              marks: 2, lines: 2,
              scheme: ['\\(PV\\) at X: \\((6.0 \\times 10^{5}) \\times (1.0 \\times 10^{-3})\\) = 600~J; at Y: \\((1.5 \\times 10^{5}) \\times (4.0 \\times 10^{-3})\\) = 600~J (1)', 'Checked at a third point, such as \\((3.0 \\times 10^{5}) \\times (2.0 \\times 10^{-3})\\) = 600~J: \\(PV\\) constant, so \\(T\\) constant (1)']
            },
            {
              part: 'Estimate the work done by the gas from X to Y.',
              marks: 3, lines: 3,
              scheme: ['Area under the curve; one large square is \\((1.0 \\times 10^{5}) \\times (0.5 \\times 10^{-3})\\) = 50~J (1)', 'About 16.6 large squares (1)', '\\(W\\) = **830~J**; accept 780–880~J (1)']
            },
            {
              part: 'Hence state the change in internal energy of the gas and the thermal energy supplied to it.',
              marks: 2, lines: 2,
              scheme: '\\(\\Delta U\\) = 0 (1); \\(\\Delta U = Q - W\\), so the thermal energy supplied equals the work done, **830~J** (1). Allow ecf.'
            },
            {
              part: 'The gas is taken from X to Y by a different route: first at constant pressure until its volume is \\(4.0 \\times 10^{-3}\\)~m^{3}, then at constant volume. Calculate the work done by the gas, and explain why the thermal energy supplied is different from your answer to (c).',
              marks: 2, lines: 3,
              scheme: ['\\(W = P\\Delta V = (6.0 \\times 10^{5}) \\times (3.0 \\times 10^{-3})\\) = **1800~J**; no work at constant volume (1)', 'The end states are the same, so \\(\\Delta U\\) is still 0 and the thermal energy supplied equals the work done, 1800~J: work and heat depend on the route (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A sample of 0.40~mol of helium, a monatomic ideal gas, is heated from 280~K to 380~K.',
          body: [
            {
              part: 'Calculate the increase in the internal energy of the helium.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta U = \\tfrac{3}{2} nR\\Delta T = 1.5 \\times 0.40 \\times 8.31 \\times 100\\) (1)', '= **500~J** (1)']
            },
            {
              part: 'The helium is first heated in a sealed rigid container. State the work done by the helium and the thermal energy supplied to it.',
              marks: 2, lines: 2,
              scheme: '\\(W\\) = 0, since the volume does not change (1); \\(\\Delta U = Q - W\\), so the thermal energy supplied is **500~J** (1)'
            },
            {
              part: 'The same sample is now heated from 280~K to 380~K at a constant pressure of \\(1.0 \\times 10^{5}\\)~Pa. Calculate the work done by the helium.',
              marks: 2, lines: 3,
              scheme: ['\\(W = P\\Delta V\\), and \\(P\\Delta V = nR\\Delta T\\) (1)', '\\(W = 0.40 \\times 8.31 \\times 100\\) = **330~J** (1)']
            },
            {
              part: 'Determine the thermal energy supplied to the helium at constant pressure.',
              marks: 1, lines: 2,
              scheme: '\\(\\Delta U = Q - W\\): \\(500 = Q - 332\\), so **830~J** (1). Allow ecf.'
            },
            {
              part: 'Explain why more thermal energy is needed to raise the temperature of the helium by 100~K at constant pressure than at constant volume.',
              marks: 2, lines: 4,
              scheme: ['The rise in internal energy is the same, since it depends only on \\(\\Delta T\\) (1)', 'At constant pressure the gas expands and does work, which also has to be supplied (1)']
            }
          ]
        },
        'break',
        {
          text: 'A sample of argon, a monatomic ideal gas, is held in a well-insulated cylinder at a pressure of \\(1.0 \\times 10^{5}\\)~Pa, a volume of \\(5.0 \\times 10^{-4}\\)~m^{3} and a temperature of 290~K. A piston compresses it rapidly to a volume of \\(1.0 \\times 10^{-4}\\)~m^{3}.',
          body: [
            {
              part: 'Show that the final pressure of the argon is about \\(1.5 \\times 10^{6}\\)~Pa.',
              marks: 2, lines: 3,
              scheme: ['\\(P_{1}V_{1}^{\\frac{5}{3}} = P_{2}V_{2}^{\\frac{5}{3}}\\), so \\(P_{2} = P_{1}\\left(\\dfrac{V_{1}}{V_{2}}\\right)^{\\frac{5}{3}}\\) (1)', '\\(P_{2} = (1.0 \\times 10^{5}) \\times 5.0^{\\frac{5}{3}}\\) = \\(1.46 \\times 10^{6}\\)~Pa (1)']
            },
            {
              part: 'Calculate the final temperature of the argon.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{P_{1}V_{1}}{T_{1}} = \\dfrac{P_{2}V_{2}}{T_{2}}\\), so \\(T_{2} = T_{1}\\dfrac{P_{2}V_{2}}{P_{1}V_{1}}\\) (1)', '\\(T_{2} = 290 \\times \\dfrac{(1.46 \\times 10^{6}) \\times (1.0 \\times 10^{-4})}{(1.0 \\times 10^{5}) \\times (5.0 \\times 10^{-4})}\\) = **850~K** (1). Allow ecf.']
            },
            {
              part: 'Determine the work done on the argon during the compression.',
              marks: 2, lines: 4,
              scheme: ['\\(\\Delta U = \\tfrac{3}{2} nR\\Delta T = \\tfrac{3}{2}(P_{2}V_{2} - P_{1}V_{1}) = 1.5 \\times (146 - 50)\\) = 144~J (1)', '\\(Q = 0\\), so \\(\\Delta U = -W\\): \\(W\\) = −144~J, so **144~J** of work is done on the argon (1)']
            },
            {
              part: 'The argon is returned to its initial state, then compressed slowly and isothermally to the same final volume. Sketch a P–V diagram showing the adiabatic compression and the isothermal compression. Label each.',
              marks: 2, box: { height: 52 },
              scheme: ['Both curves start at the same point and end at the same, smaller volume (1)', 'The adiabatic curve rises more steeply and ends at a higher pressure (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A gas is taken round the cycle A → B → C → A shown on the P–V diagram. The temperature of the gas at A is 300~K.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="86mm" height="65.2mm" viewBox="0 0 120 91"><line x1="20.00" x2="20.00" y1="4" y2="76" stroke="#b4bac1" stroke-width="0.22"/><line y1="76.00" y2="76.00" x1="20" x2="116" stroke="#b4bac1" stroke-width="0.22"/><line x1="24.80" x2="24.80" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="72.40" y2="72.40" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="29.60" x2="29.60" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="68.80" y2="68.80" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="34.40" x2="34.40" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="65.20" y2="65.20" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="39.20" x2="39.20" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="61.60" y2="61.60" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="44.00" x2="44.00" y1="4" y2="76" stroke="#b4bac1" stroke-width="0.22"/><line y1="58.00" y2="58.00" x1="20" x2="116" stroke="#b4bac1" stroke-width="0.22"/><line x1="48.80" x2="48.80" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="54.40" y2="54.40" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="53.60" x2="53.60" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="50.80" y2="50.80" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="58.40" x2="58.40" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="47.20" y2="47.20" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="63.20" x2="63.20" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="43.60" y2="43.60" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="68.00" x2="68.00" y1="4" y2="76" stroke="#b4bac1" stroke-width="0.22"/><line y1="40.00" y2="40.00" x1="20" x2="116" stroke="#b4bac1" stroke-width="0.22"/><line x1="72.80" x2="72.80" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="36.40" y2="36.40" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="77.60" x2="77.60" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="32.80" y2="32.80" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="82.40" x2="82.40" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="29.20" y2="29.20" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="87.20" x2="87.20" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="25.60" y2="25.60" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="92.00" x2="92.00" y1="4" y2="76" stroke="#b4bac1" stroke-width="0.22"/><line y1="22.00" y2="22.00" x1="20" x2="116" stroke="#b4bac1" stroke-width="0.22"/><line x1="96.80" x2="96.80" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="18.40" y2="18.40" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="101.60" x2="101.60" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="14.80" y2="14.80" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="106.40" x2="106.40" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="11.20" y2="11.20" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="111.20" x2="111.20" y1="4" y2="76" stroke="#e2e5e9" stroke-width="0.15"/><line y1="7.60" y2="7.60" x1="20" x2="116" stroke="#e2e5e9" stroke-width="0.15"/><line x1="116.00" x2="116.00" y1="4" y2="76" stroke="#b4bac1" stroke-width="0.22"/><line y1="4.00" y2="4.00" x1="20" x2="116" stroke="#b4bac1" stroke-width="0.22"/><line x1="20" y1="76" x2="116" y2="76" stroke="#1b1b1b" stroke-width="0.3"/><line x1="20" y1="4" x2="20" y2="76" stroke="#1b1b1b" stroke-width="0.3"/><text x="20.0" y="81.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.0</text><text x="17.8" y="77.2" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.0</text><text x="44.0" y="81.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1.0</text><text x="17.8" y="59.1" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1.0</text><text x="68.0" y="81.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2.0</text><text x="17.8" y="41.1" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2.0</text><text x="92.0" y="81.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3.0</text><text x="17.8" y="23.1" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3.0</text><text x="116.0" y="81.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4.0</text><text x="17.8" y="5.2" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4.0</text><text x="68.0" y="88.0" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><tspan font-style="italic">V</tspan> / 10<tspan dy="-1.25" font-size="2.4">−3</tspan><tspan dy="1.25"> m</tspan><tspan dy="-1.25" font-size="2.4">3</tspan></text><text x="0.0" y="0.0" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" transform="translate(6.5 40.0) rotate(-90)"><tspan font-style="italic">P</tspan> / 10<tspan dy="-1.25" font-size="2.4">5</tspan><tspan dy="1.25"> Pa</tspan></text><polyline points="44.00,22.00 92.00,22.00" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polyline points="67.01,21.02 69.20,22.00 67.01,22.98" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="92.00,22.00 92.00,58.00" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polyline points="92.98,39.01 92.00,41.20 91.02,39.01" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="92.00,58.00 44.00,22.00" fill="none" stroke="#1b1b1b" stroke-width="0.45" stroke-linejoin="round"/><polyline points="68.21,41.38 67.04,39.28 69.38,39.81" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="44.00" cy="22.00" r="0.9" fill="#1b1b1b"/><circle cx="92.00" cy="22.00" r="0.9" fill="#1b1b1b"/><circle cx="92.00" cy="58.00" r="0.9" fill="#1b1b1b"/><text x="42.5" y="20.0" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><text x="93.5" y="20.0" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><text x="93.5" y="62.0" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text></svg>' },
            {
              part: 'Determine the work done on the gas from C to A.',
              marks: 2, lines: 2,
              scheme: ['Area under CA, a trapezoid: \\(\\tfrac{1}{2} \\times (4.0 \\times 10^{5}) \\times (2.0 \\times 10^{-3})\\) (1)', '= **400~J** done on the gas (1)']
            },
            {
              part: 'Determine the net work done by the gas in one cycle, and state the net thermal energy supplied to it.',
              marks: 2, lines: 2,
              scheme: 'A to B: \\(W = P\\Delta V = (3.0 \\times 10^{5}) \\times (2.0 \\times 10^{-3})\\) = 600~J, so net \\(600 + 0 - 400\\) = **200~J**, the area enclosed (1); \\(\\Delta U = 0\\) over the cycle, so the net thermal energy supplied is **200~J** (1)'
            },
            {
              part: 'The gas is monatomic. Determine the thermal energy supplied to the gas from A to B.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta U = \\tfrac{3}{2}(P_{B}V_{B} - P_{A}V_{A}) = 1.5 \\times (900 - 300)\\) = 900~J (1)', '\\(\\Delta U = Q - W\\): \\(900 = Q - 600\\), so **1500~J** (1)']
            },
            {
              part: 'A student says that the change from C to A is isothermal because the temperature at C equals the temperature at A. Explain why the student is wrong.',
              marks: 2, lines: 3,
              scheme: ['\\(PV\\) is 300~J at both C and A, but at the midpoint of CA it is \\((2.0 \\times 10^{5}) \\times (2.0 \\times 10^{-3})\\) = 400~J (1)', 'So the temperature rises and then falls along CA: it is not constant, and the line is not a curve of constant \\(PV\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student investigates how the pressure of a fixed mass of air in a sealed syringe depends on its volume. The student pushes the plunger in slowly and records the pressure at each volume. The temperature of the room is 293~K.',
          body: [
            {
              table: {
                head: ['\\(V\\) / cm^{3}', '50', '40', '30', '25', '20'],
                rows: [['\\(P\\) / kPa', '101', '127', '167', '203', '251'], ['\\(V^{-1}\\) / 10^{4}~m^{-3}', '2.00', '2.50', '', '4.00', '']]
              }
            },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '3.33 and 5.00 (1)'
            },
            {
              figure: 'graph', size: [104, 56],
              x: { min: 0, max: 6, major: 1, minor: 5, label: '*V*^{-1} / 10^{4}~m^{-3}', decimals: 0 },
              y: { min: 0, max: 300, major: 50, minor: 5, label: '*P* / kPa', decimals: 0 },
              points: [[2.0, 101], [2.5, 127], [4.0, 203]]
            },
            {
              part: 'Three of the points are plotted. Plot the other two points and draw the line of best fit.',
              marks: 2,
              scheme: ['Points at (3.33, 167) and (5.00, 251), within half a small square (1)', 'A straight line through the points and the origin (1)']
            },
            {
              part: 'Determine the amount of air, in mol, in the syringe.',
              marks: 3, lines: 4,
              scheme: ['Gradient \\(= nRT\\), since \\(P = nRT \\times \\dfrac{1}{V}\\) (1)', 'Gradient \\(\\dfrac{251 \\times 10^{3}}{5.0 \\times 10^{4}}\\) = 5.0~J (1)', '\\(n = \\dfrac{5.0}{8.31 \\times 293}\\) = **\\(2.1 \\times 10^{-3}\\)~mol** (1)']
            },
            {
              part: 'The student repeats the experiment, pushing the plunger in quickly. State and explain where the new points lie compared with the line.',
              marks: 2, lines: 3,
              scheme: ['Above the line: higher pressures at the same volume (1)', 'The compression is nearly adiabatic, so the air warms, and \\(P = \\dfrac{nRT}{V}\\) is larger (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Warm air near the ground rises into the atmosphere, where the pressure is lower. Air is a poor conductor of thermal energy, so a large parcel of rising air exchanges very little thermal energy with the air around it.',
          body: [
            {
              part: 'Use the first law of thermodynamics to explain why the parcel cools as it rises.',
              marks: 3, lines: 5,
              scheme: ['\\(Q \\approx 0\\): the expansion is adiabatic (1)', 'The parcel does work on the surrounding air as it expands, so \\(W\\) is positive (1)', '\\(\\Delta U = -W\\) is negative, so the internal energy and the temperature fall (1)']
            },
            {
              part: 'A student says that in an isothermal expansion no thermal energy is transferred, because the temperature does not change. Explain why the student is wrong.',
              marks: 2, lines: 4,
              scheme: ['In an isothermal expansion \\(\\Delta U = 0\\) but the gas does work, so \\(W\\) is positive (1)', '\\(\\Delta U = Q - W\\) then needs \\(Q = W\\): thermal energy equal to the work done flows in (1)']
            },
            {
              part: 'Two identical samples of gas expand from the same initial state to the same final volume, one isothermally and one adiabatically. State and explain which does more work.',
              marks: 2, lines: 4,
              scheme: ['The isothermal expansion (1)', 'Its pressure stays higher at every volume, since the gas does not cool, so the area under its curve is larger (1)']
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
          text: 'A monatomic ideal gas starts in state A, at a pressure of \\(1.0 \\times 10^{5}\\)~Pa, a volume of \\(1.0 \\times 10^{-3}\\)~m^{3} and a temperature of 300~K. It is taken round a cycle in three steps.',
          body: [
            { p: 'A → B: heated at constant volume until its pressure is \\(3.0 \\times 10^{5}\\)~Pa.<br>B → C: expands adiabatically until its pressure is back to \\(1.0 \\times 10^{5}\\)~Pa.<br>C → A: compressed at constant pressure back to state A.' },
            {
              part: 'Determine the volume and the temperature of the gas at C.',
              marks: 3, lines: 3,
              scheme: ['\\(P_{B}V_{B}^{\\frac{5}{3}} = P_{C}V_{C}^{\\frac{5}{3}}\\), so \\(V_{C} = (1.0 \\times 10^{-3}) \\times 3.0^{\\frac{3}{5}}\\) (1); = **\\(1.9 \\times 10^{-3}\\)~m^{3}** (1)', '\\(\\dfrac{V}{T}\\) is constant from C to A: \\(T_{C} = 300 \\times 1.93\\) = **580~K** (1)']
            },
            {
              part: 'Sketch the cycle on a P–V diagram. Label A, B and C.',
              marks: 2, box: { height: 32 },
              scheme: ['Vertical line up from A to B, then a falling curve from B to C (1)', 'Horizontal line from C back to A, with the arrows going round clockwise (1)']
            },
            {
              part: 'Determine the thermal energy supplied to the gas, or removed from it, in each of the three steps.',
              marks: 4, lines: 5,
              scheme: ['A → B: \\(W\\) = 0, so \\(\\Delta U = Q\\); \\(\\Delta U = \\tfrac{3}{2}(P_{B}V_{B} - P_{A}V_{A}) = 1.5 \\times (300 - 100)\\), so **300~J** supplied (1)', 'B → C: adiabatic, **0** (1)', 'C → A: \\(W = P\\Delta V = (1.0 \\times 10^{5}) \\times (-0.93 \\times 10^{-3})\\) = −93~J and \\(\\Delta U = 1.5 \\times (100 - 193)\\) = −140~J (1)', '\\(\\Delta U = Q - W\\): \\(-140 = Q + 93\\), so **233~J** removed (1). Allow ecf.']
            },
            {
              part: 'Determine the net work done by the gas in one cycle, and show that your answer agrees with the first law over the whole cycle.',
              marks: 2, lines: 3,
              scheme: ['B → C: \\(W = -\\Delta U = -1.5 \\times (193 - 300)\\) = 160~J; net \\(W = 160 - 93\\) = **67~J** (1)', 'Net thermal energy \\(300 - 233\\) = 67~J: equal to the net work, as \\(\\Delta U = 0\\) over a cycle requires (1)']
            }
          ]
        },
        'break',
        {
          text: 'A cyclist pumps up a tire quickly. In one stroke, air in the pump at \\(1.0 \\times 10^{5}\\)~Pa and 290~K is compressed from \\(1.2 \\times 10^{-4}\\)~m^{3} to \\(4.0 \\times 10^{-5}\\)~m^{3} before the valve opens. A simple model treats the compression as adiabatic and the air as a monatomic ideal gas.',
          body: [
            {
              part: 'Show that, for an adiabatic change of a monatomic ideal gas, \\(TV^{\\frac{2}{3}}\\) is constant.',
              marks: 2, lines: 3,
              scheme: ['\\(PV^{\\frac{5}{3}}\\) is constant and \\(P = \\dfrac{nRT}{V}\\) (1)', 'So \\(\\dfrac{nRT}{V} \\times V^{\\frac{5}{3}} = nRTV^{\\frac{2}{3}}\\) is constant, and \\(nR\\) is fixed (1)']
            },
            {
              part: 'Use the model to predict the temperature of the air at the end of the stroke.',
              marks: 2, lines: 3,
              scheme: ['\\(T_{2} = T_{1}\\left(\\dfrac{V_{1}}{V_{2}}\\right)^{\\frac{2}{3}} = 290 \\times 3.0^{\\frac{2}{3}}\\) (1); = **600~K** (1). Allow ecf.']
            },
            {
              part: 'Use the model to determine the work done on the air in one stroke.',
              marks: 2, lines: 4,
              scheme: ['\\(\\Delta U = \\tfrac{3}{2} nR\\Delta T\\), with \\(nR = \\dfrac{P_{1}V_{1}}{T_{1}} = \\dfrac{12}{290}\\)~J~K^{-1}, gives \\(\\Delta U\\) = 19~J (1)', '\\(Q = 0\\), so \\(\\Delta U = -W\\): **19~J** of work is done on the air (1). Allow ecf.']
            },
            {
              part: 'Air is mostly diatomic: for air the power \\(\\frac{5}{3}\\) becomes 1.4, so \\(TV^{0.4}\\) is constant. The temperature measured at the end of a stroke is only about 400~K. Use these data to evaluate the model.',
              marks: 3, lines: 6,
              scheme: ['With the power 1.4, \\(T_{2} = 290 \\times 3.0^{0.4}\\) = 450~K: treating air as monatomic overestimates the temperature (1)', 'The measured 400~K is lower still, so the compression is not fully adiabatic (1)', 'Thermal energy flows from the hot air to the walls of the pump during the stroke, so \\(Q\\) is negative, not zero (1)']
            }
          ]
        }
      ]
    }
  ]
});
