// B.5 deck slides 3–19 (Parts 1 and 2): charge and current, conventional current and electrons, conductors,
// insulators and semiconductors, potential difference, cells and emf, circuit symbols, resistance and its origin,
// Ohm’s law, the I–V characteristics of an ohmic conductor and a filament lamp, resistivity and its measurement, and
// electrical power. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Current, resistance and power',
  file: 'B.5 - Current, Resistance and Power',
  footer: 'Current, Resistance and Power, DP Physics: Practice',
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
          text: 'Which is equivalent to the ampere?',
          options: ['J~C^{-1}', 'C~s', 'C~s^{-1}', 'V~A^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: 'One coulomb per second, from \\(I = \\frac{\\Delta q}{\\Delta t}\\).'
        },
        {
          text: 'A charge of 450~C passes through a heater in 2.5 minutes. What is the current in the heater?',
          options: ['0.33~A', '3.0~A', '180~A', '1100~A'],
          columns: 2,
          answer: 'B',
          scheme: '\\(I = \\frac{\\Delta q}{\\Delta t} = \\frac{450}{150}\\) = 3.0~A.'
        },
        {
          text: 'A wire carries a current of 0.40~A for 20~s. How many electrons pass a point in the wire?',
          options: ['\\(1.3 \\times 10^{-18}\\)', '\\(2.5 \\times 10^{18}\\)', '\\(5.0 \\times 10^{19}\\)', '\\(3.1 \\times 10^{20}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta q = 0.40 \\times 20\\) = 8.0~C; \\(N = \\dfrac{8.0}{1.60 \\times 10^{-19}} = 5.0 \\times 10^{19}\\).'
        },
        {
          text: 'A cell drives a current through a metal wire. Which statement is correct?',
          options: [
            'Conventional current and the electrons both move from the positive terminal to the negative terminal.',
            'The electrons are used up in the wire, so fewer return to the cell than leave it.',
            'Conventional current is from the negative terminal to the positive terminal, through the wire.',
            'The electrons drift through the wire from the negative terminal toward the positive terminal.'
          ],
          answer: 'D',
          scheme: 'Electrons are negative, so they drift opposite to conventional current, which is from + to − through the wire.'
        },
        'break',
        {
          text: 'A lamp several meters from a switch lights almost as soon as the switch is closed. What is the reason?',
          options: [
            'Each free electron travels from the switch to the lamp at almost the speed of light.',
            'The electric field travels along the wire at almost the speed of light, so electrons everywhere start to drift at once.',
            'The random speed of the free electrons, about \\(10^{6}\\)~m~s^{-1}, carries them to the lamp quickly.',
            'Charge stored in the lamp flows out of it as soon as the switch is closed.'
          ],
          answer: 'B',
          scheme: 'The drift speed is tiny, but every electron in the circuit starts to drift at once.'
        },
        {
          text: 'Which property mainly decides whether a material is a good electrical conductor?',
          options: [
            'the number of charge carriers that are free to move',
            'the total number of electrons in each atom',
            'the density of the material',
            'the speed at which electrons move in random motion'
          ],
          answer: 'A',
          scheme: 'Every material is full of electrons; what matters is how many are free to move.'
        },
        {
          text: 'A motor carries a current of 2.0~A for 1.0 minute. In this time 1440~J of energy is transferred in the motor. What is the potential difference across the motor?',
          options: ['6.0~V', '12~V', '24~V', '720~V'],
          columns: 2,
          answer: 'B',
          scheme: '\\(q = 2.0 \\times 60\\) = 120~C; \\(V = \\frac{W}{q} = \\frac{1440}{120}\\) = 12~V.'
        },
        {
          text: 'Which is an advantage of a solar cell compared with a chemical cell?',
          options: [
            'It supplies energy at any time of day or night.',
            'One cell has a much larger emf.',
            'It is small and can be carried anywhere.',
            'It needs no fuel and produces no emissions while in use.'
          ],
          answer: 'D',
          scheme: 'A solar cell gives no output in the dark, has a small emf and needs a large area.'
        },
        {
          text: 'Which symbol represents a thermistor?',
          options: ['<svg xmlns="http://www.w3.org/2000/svg" width="24mm" height="13.33mm" viewBox="0 0 18 10"><path d="M1,5.5 L17,5.5" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(9 5.5) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-3,3 L2.6,-2.6" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,0 L-1.4,-0.75 V0.75 Z" fill="#1b1b1b" transform="translate(3 -3) rotate(-45)"/></g></svg>', '<svg xmlns="http://www.w3.org/2000/svg" width="24mm" height="13.33mm" viewBox="0 0 18 10"><path d="M1,5.5 L17,5.5" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(9 5.5) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-3.4,-5.2 L-1.9,-3.7 M-1.4,-5.6 L0.1,-4.1" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,0 L-1.4,-0.75 V0.75 Z" fill="#1b1b1b" transform="translate(-1.4 -3.2) rotate(45)"/><path d="M0,0 L-1.4,-0.75 V0.75 Z" fill="#1b1b1b" transform="translate(0.6 -3.6) rotate(45)"/></g></svg>', '<svg xmlns="http://www.w3.org/2000/svg" width="24mm" height="13.33mm" viewBox="0 0 18 10"><path d="M1,5.5 L17,5.5" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(9 5.5) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M-4,3 L2.2,-2.8 H4" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/></g></svg>', '<svg xmlns="http://www.w3.org/2000/svg" width="24mm" height="13.33mm" viewBox="0 0 18 10"><path d="M1,5.5 L17,5.5" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(9 5.5) rotate(0)"><rect x="-3.8" y="-1.4" width="7.6" height="2.8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><path d="M0,-6 V-2.2" fill="none" stroke="#1b1b1b" stroke-width="0.35" stroke-linecap="round" stroke-linejoin="round"/><path d="M0,0 L-1.4,-0.75 V0.75 Z" fill="#1b1b1b" transform="translate(0 -1.5) rotate(90)"/></g></svg>'],
          columns: 2,
          answer: 'C',
          scheme: 'A line through the resistor with a flat end. A is a variable resistor, B a light-dependent resistor and D a potentiometer.'
        },
        'break',
        {
          text: 'There is a potential difference of 4.5~V across a resistor and the current in it is 15~mA. What is its resistance?',
          options: ['0.068~Ω', '0.30~Ω', '68~Ω', '300~Ω'],
          columns: 2,
          answer: 'D',
          scheme: '\\(R = \\frac{V}{I} = \\frac{4.5}{15 \\times 10^{-3}}\\) = 300~Ω.'
        },
        {
          text: 'Why does the resistance of a metal wire increase when its temperature rises?',
          options: [
            'The ions vibrate with a larger amplitude, so the free electrons collide with them more often.',
            'There are fewer free electrons in the metal at a higher temperature.',
            'The free electrons move faster at random, so they drift faster.',
            'The wire expands, so its cross-sectional area increases.'
          ],
          answer: 'A',
          scheme: 'More scattering by the vibrating lattice means a smaller drift for the same potential difference.'
        },
        {
          text: 'The current \\(I\\) in a filament lamp is plotted against the potential difference \\(V\\) across it. As \\(V\\) increases, what happens to the gradient of the graph and to the resistance of the lamp?',
          optionHead: ['Gradient', 'Resistance'],
          options: [
            ['increases', 'decreases'],
            ['decreases', 'decreases'],
            ['decreases', 'increases'],
            ['stays constant', 'increases']
          ],
          answer: 'C',
          scheme: 'The filament heats up, so each extra volt gives less extra current: the curve bends toward the \\(V\\) axis.'
        },
        {
          text: 'A filament lamp carries a current of 0.30~A when the potential difference across it is 6.0~V. At this point the tangent to its graph of \\(I\\) against \\(V\\) has a gradient of 0.025~A~V^{-1}. What is the resistance of the lamp at 6.0~V?',
          options: ['1.8~Ω', '20~Ω', '40~Ω', '240~Ω'],
          columns: 2,
          answer: 'B',
          scheme: '\\(R = \\frac{V}{I} = \\frac{6.0}{0.30}\\) = 20~Ω: the ratio at the point, not the inverse of the tangent gradient (40~Ω).'
        },
        'break',
        {
          text: 'Which is a statement of Ohm’s law?',
          options: [
            'For a metal at constant temperature, the current is proportional to the potential difference.',
            'The resistance of a component is the potential difference across it divided by the current in it.',
            '\\(V = IR\\) for every component.',
            'The current in a component is inversely proportional to its resistance.'
          ],
          answer: 'A',
          scheme: 'B and C are the definition of resistance, which is always true; Ohm’s law says that \\(R\\) is constant.'
        },
        {
          text: 'Wires X and Y are made of the same metal. Y is twice as long as X and has twice the diameter. What is \\(\\dfrac{\\text{resistance of Y}}{\\text{resistance of X}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '1', '2'],
          columns: 2,
          answer: 'B',
          scheme: '\\(R = \\frac{\\rho L}{A}\\): twice \\(L\\) doubles \\(R\\); twice the diameter gives four times \\(A\\), so \\(R\\) is \\(\\frac{2}{4}\\) as large.'
        },
        {
          text: 'A nichrome wire is 0.50~m long and has a cross-sectional area of \\(2.0 \\times 10^{-7}\\)~m^{2}. The resistivity of nichrome is \\(1.1 \\times 10^{-6}\\)~Ω~m. What is the resistance of the wire?',
          options: ['0.091~Ω', '2.8~Ω', '11~Ω', '28~Ω'],
          columns: 2,
          answer: 'B',
          scheme: '\\(R = \\dfrac{\\rho L}{A} = \\dfrac{(1.1 \\times 10^{-6}) \\times 0.50}{2.0 \\times 10^{-7}}\\) = 2.8~Ω.'
        },
        {
          text: 'A car headlamp is rated 12~V, 24~W. What is its resistance at normal brightness?',
          options: ['0.50~Ω', '2.0~Ω', '6.0~Ω', '290~Ω'],
          columns: 2,
          answer: 'C',
          scheme: '\\(P = \\frac{V^{2}}{R}\\), so \\(R = \\frac{12^{2}}{24}\\) = 6.0~Ω.'
        },
        {
          text: 'Two heaters, of resistance 50~Ω and 100~Ω, are each connected to the same 230~V supply. Which statement is correct?',
          options: [
            'The 100~Ω heater has twice the power of the 50~Ω heater.',
            'The 100~Ω heater has four times the power of the 50~Ω heater.',
            'Both heaters have the same power.',
            'The 50~Ω heater has twice the power of the 100~Ω heater.'
          ],
          answer: 'D',
          scheme: 'The same \\(V\\) across each: \\(P = \\frac{V^{2}}{R}\\), so half the resistance gives twice the power.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A phone is charged for 45 minutes. The current in the charging cable is a steady 1.8~A and the potential difference supplied by the charger is 5.0~V.',
          body: [
            {
              part: 'Calculate the charge that passes through the cable.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta q = I \\Delta t\\), with \\(\\Delta t = 45 \\times 60\\) = 2700~s (1)', '\\(\\Delta q = 1.8 \\times 2700\\) = **\\(4.9 \\times 10^{3}\\)~C** (1)']
            },
            {
              part: 'Calculate the number of electrons that pass through the cable.',
              marks: 1, lines: 2,
              scheme: '\\(N = \\dfrac{\\Delta q}{e} = \\dfrac{4860}{1.60 \\times 10^{-19}}\\) = **\\(3.0 \\times 10^{22}\\)** (1). Allow ecf.'
            },
            {
              part: 'Calculate the energy transferred by the charger.',
              marks: 2, lines: 3,
              scheme: ['\\(V = \\dfrac{W}{q}\\), so \\(W = qV\\) (1)', '\\(W = 4860 \\times 5.0\\) = **\\(2.4 \\times 10^{4}\\)~J** (1). Allow ecf.']
            },
            {
              part: 'Outline what is meant by a potential difference of 5.0~V.',
              marks: 1, lines: 2,
              scheme: '5.0~J of energy is transferred for each coulomb of charge that moves between the two points (1)'
            },
            {
              part: 'A student says that the current is used up in the phone, so the current in the wire returning to the charger is smaller. Explain why the student is wrong.',
              marks: 2, lines: 4,
              scheme: ['Charge is conserved: as much charge leaves the phone each second as enters it, so the current is the same (1)', 'What the charge gives up in the phone is energy, not charge (1)']
            }
          ]
        },
        'break',
        {
          text: 'A weather station on a remote hillside is powered by a panel of solar cells. A rechargeable chemical battery stores energy for use at night.',
          body: [
            {
              part: 'State the energy transfer that takes place in a solar cell and in a chemical cell as each supplies a current.',
              marks: 2, lines: 3,
              scheme: ['Solar cell: light energy to electrical energy (1)', 'Chemical cell: chemical energy to electrical energy (1)']
            },
            {
              part: 'Define the emf of a source.',
              marks: 1, lines: 2,
              scheme: 'The energy transferred to electrical energy per unit charge passing through the source (1)'
            },
            {
              part: 'Each solar cell has an emf of 0.55~V. Suggest why the panel contains many cells joined together.',
              marks: 1, lines: 2,
              scheme: 'One cell has too small an emf to run the station, so many are joined in series to give a useful emf (1)'
            },
            {
              part: 'Discuss the use of solar cells rather than chemical cells alone to power the station. Give two advantages and two disadvantages of solar cells.',
              marks: 4, lines: 7,
              scheme: ['Advantages, any two: no fuel to replace or transport to the hillside (1); no emissions in use (1); last for decades with little maintenance (1)', 'Disadvantages, any two: no output at night or much less in cloud (1); small emf per cell, so many are needed (1); a large area is needed (1)', 'Maximum 4: two of each.']
            },
            {
              part: 'Explain why the battery must be a secondary cell rather than a primary cell.',
              marks: 1, lines: 2,
              scheme: 'Its reaction can be reversed: a current from the solar panel recharges it each day, while a primary cell would have to be replaced (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student measures the current \\(I\\) in a filament lamp for different potential differences \\(V\\) across it.',
          body: [
            { table: { head: ['*V* / V', '0', '1.0', '2.0', '4.0', '6.0', '8.0', '10.0', '12.0'], rows: [['*I* / A', '0', '0.53', '0.89', '1.33', '1.60', '1.78', '1.90', '2.00']] } },
            {
              figure: 'graph', size: [120, 54],
              x: { min: 0, max: 12, major: 2, minor: 4, label: '*V* / V', decimals: 0 },
              y: { min: 0, max: 2.5, major: 0.5, minor: 5, label: '*I* / A', decimals: 1 }
            },
            {
              part: 'Plot the data on the grid and draw a line of best fit.',
              marks: 3,
              scheme: ['At least six points plotted correctly (1); all points correct to within half a small square (1)', 'Smooth curve through the origin, bending toward the \\(V\\) axis (1)']
            },
            {
              part: 'Determine the resistance of the lamp when \\(V\\) = 2.0~V and when \\(V\\) = 10.0~V.',
              marks: 2, lines: 3,
              scheme: ['\\(R = \\dfrac{V}{I} = \\dfrac{2.0}{0.89}\\) = **2.2~Ω** (1)', '\\(R = \\dfrac{10.0}{1.90}\\) = **5.3~Ω** (1)']
            },
            {
              part: 'Explain, in terms of electrons and ions, why the resistance of the lamp increases as \\(V\\) increases.',
              marks: 3, lines: 3,
              scheme: ['A larger current transfers more energy to the filament, so its temperature rises (1)', 'The ions vibrate with a larger amplitude (1)', 'The drifting electrons collide with them more often, so less current flows for each volt (1)']
            },
            {
              part: 'State, with a reason, whether the lamp is an ohmic conductor.',
              marks: 1, lines: 2,
              scheme: 'No: \\(I\\) is not proportional to \\(V\\), since the graph is not a straight line through the origin (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student determines the resistivity of a constantan wire. They measure the resistance \\(R\\) of different lengths \\(L\\) of the wire, and the diameter of the wire with a micrometer. The mean diameter is 0.32 ± 0.01~mm. The graph shows the results.',
          body: [
            {
              figure: 'graph', size: [100, 40],
              x: { min: 0, max: 1.0, major: 0.2, minor: 4, label: '*L* / m', decimals: 1 },
              y: { min: 0, max: 7, major: 1, minor: 5, label: '*R* / Ω', decimals: 0 },
              points: [[0.2, 1.35], [0.4, 2.50], [0.6, 3.78], [0.8, 4.95], [1.0, 6.21]],
              line: [[0, 0.10], [1.0, 6.20]]
            },
            {
              part: 'Suggest why the diameter is measured at several places along the wire.',
              marks: 1, lines: 2,
              scheme: 'The wire may not be uniform, so a mean of several readings reduces the effect of random variation (1)'
            },
            {
              part: 'Determine the resistivity of constantan.',
              marks: 4, lines: 4,
              scheme: ['Gradient \\(\\dfrac{6.20 - 0.10}{1.0}\\) = 6.1~Ω~m^{-1} (1)', '\\(A = \\pi r^{2} = \\pi \\times (0.16 \\times 10^{-3})^{2}\\) = \\(8.0 \\times 10^{-8}\\)~m^{2} (1)', '\\(R = \\dfrac{\\rho L}{A}\\), so gradient \\(= \\dfrac{\\rho}{A}\\) and \\(\\rho\\) = gradient \\(\\times A\\) (1)', '\\(\\rho = 6.1 \\times (8.0 \\times 10^{-8})\\) = **\\(4.9 \\times 10^{-7}\\)~Ω~m** (1)']
            },
            {
              part: 'Calculate the percentage uncertainty in the cross-sectional area of the wire.',
              marks: 2, lines: 2,
              scheme: ['Percentage uncertainty in \\(d\\): \\(\\dfrac{0.01}{0.32} \\times 100\\) = 3.1% (1)', '\\(A \\propto d^{2}\\), so twice this: **6%** (1)']
            },
            {
              part: 'The line does not pass through the origin. Suggest a reason for this, and state its effect on the value of the resistivity.',
              marks: 2, lines: 3,
              scheme: ['The leads and contacts add a constant resistance, about 0.1~Ω (1)', 'No effect: the resistivity comes from the gradient, which is unchanged (1)']
            }
          ]
        },
        'break',
        {
          text: 'The element of an electric heater is designed to have a power of 1.2~kW on a 230~V supply. It is made from nichrome wire of diameter 0.50~mm. The resistivity of nichrome at its working temperature is \\(1.1 \\times 10^{-6}\\)~Ω~m.',
          body: [
            {
              part: 'Show that the resistance of the element is about 44~Ω.',
              marks: 2, lines: 3,
              scheme: ['\\(P = \\dfrac{V^{2}}{R}\\), so \\(R = \\dfrac{V^{2}}{P}\\) (1)', '\\(R = \\dfrac{230^{2}}{1.2 \\times 10^{3}}\\) = 44.1~Ω (1)']
            },
            {
              part: 'Determine the length of wire needed for the element.',
              marks: 3, lines: 4,
              scheme: ['\\(A = \\pi \\times (0.25 \\times 10^{-3})^{2}\\) = \\(1.96 \\times 10^{-7}\\)~m^{2} (1)', '\\(\\rho = \\dfrac{RA}{L}\\), so \\(L = \\dfrac{RA}{\\rho}\\) (1)', '\\(L = \\dfrac{44.1 \\times (1.96 \\times 10^{-7})}{1.1 \\times 10^{-6}}\\) = **7.9~m** (1)']
            },
            {
              part: 'Explain why copper, of resistivity \\(1.7 \\times 10^{-8}\\)~Ω~m, is not used for the element.',
              marks: 1, lines: 3,
              scheme: 'Its resistivity is about 65 times smaller, so the same wire would need to be about 500~m long to have 44~Ω (1)'
            },
            {
              part: 'A quarter of the length of the wire is cut off and the element is used on the same supply. Determine the new power of the heater. Ignore any change in resistivity.',
              marks: 2, lines: 3,
              scheme: ['\\(R \\propto L\\), so the new resistance is \\(0.75 \\times 44.1\\) = 33~Ω (1)', '\\(P = \\dfrac{230^{2}}{33.1}\\) = **1.6~kW** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A generator supplies 40~kW to a farm through a cable of total resistance 0.50~Ω. The generator delivers the power at a potential difference of 400~V.',
          body: [
            {
              part: 'Calculate the current in the cable.',
              marks: 1, lines: 2,
              scheme: '\\(P = IV\\), \\(I = \\dfrac{40 \\times 10^{3}}{400}\\) = **100~A** (1)'
            },
            {
              part: 'Calculate the power dissipated in the cable, and express it as a percentage of the power supplied.',
              marks: 3, lines: 4,
              scheme: ['\\(P = I^{2} R = 100^{2} \\times 0.50\\) (1); = **5.0~kW** (1)', '\\(\\dfrac{5.0}{40} \\times 100\\) = **13%** (1). Allow ecf.']
            },
            {
              part: 'The same power is delivered at 2000~V through the same cable. Show that the power dissipated in the cable is now 25 times smaller.',
              marks: 2, lines: 3,
              scheme: ['The current is five times smaller, \\(\\dfrac{40 \\times 10^{3}}{2000}\\) = 20~A (1)', '\\(P = I^{2} R\\), so the power dissipated is \\(5^{2}\\) = 25 times smaller, 200~W (1)']
            },
            {
              part: 'Suggest one advantage of the higher potential difference other than the smaller energy loss.',
              marks: 1, lines: 2,
              scheme: 'A thinner, lighter and cheaper cable can be used for the same loss (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'An electric shower is rated 8.5~kW, 230~V. It has its own circuit from the household supply.',
          body: [
            {
              part: 'Calculate the current in the shower.',
              marks: 1, lines: 2,
              scheme: '\\(I = \\dfrac{P}{V} = \\dfrac{8.5 \\times 10^{3}}{230}\\) = **37~A** (1)'
            },
            {
              part: 'The shower is used for 6.0 minutes each day. Calculate the energy transferred each day, in joules and in kilowatt hours.',
              marks: 3, lines: 4,
              scheme: ['\\(E = Pt = (8.5 \\times 10^{3}) \\times 360\\) (1); = **\\(3.1 \\times 10^{6}\\)~J** (1)', '\\(8.5 \\times 0.10\\) = **0.85~kWh** (1)']
            },
            {
              part: 'The cable to the shower has a total resistance of 0.040~Ω. Calculate the power dissipated in the cable.',
              marks: 2, lines: 3,
              scheme: ['\\(P = I^{2} R = 37^{2} \\times 0.040\\) (1); = **55~W** (1). Allow ecf.']
            },
            {
              part: 'The circuit is protected by a 40~A fuse. Explain how the fuse protects the cable, and why its rating is only a little above the working current.',
              marks: 2, lines: 4,
              scheme: ['If the current rises above 40~A the thin fuse wire heats up and melts, breaking the circuit (1)', 'A rating just above the working current lets the shower run but stops a fault current large enough to overheat the cable (1)']
            }
          ]
        },
        'break',
        {
          text: 'Copper, glass and silicon conduct electricity very differently.',
          body: [
            {
              part: 'Explain, in terms of charge carriers, why copper is a good conductor and glass is an insulator.',
              marks: 2, lines: 4,
              scheme: ['Copper: about one free electron per atom, free to move through the whole metal (1)', 'Glass: the electrons are bound to their atoms, so there are almost no free charge carriers (1)']
            },
            {
              part: 'Sketch a graph to show how the resistance of a copper wire varies with its temperature, from 0~°C to 100~°C.',
              marks: 2, box: { height: 48 },
              scheme: ['Resistance increases with temperature (1)', 'A non-zero resistance at 0~°C (1)']
            },
            {
              part: 'When silicon is heated, its resistance falls. Explain why, and why this is the opposite of the behavior of copper.',
              marks: 2, lines: 4,
              scheme: ['Heating frees more electrons from their atoms, so the number of charge carriers rises steeply (1)', 'In copper the number of carriers is fixed, so only the extra scattering by the vibrating ions matters (1)']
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
          text: 'A fuse is a short length of thin wire. With a steady current, the wire reaches the temperature at which the power dissipated in it equals the rate at which it loses energy from its surface. At a given temperature, the rate of energy loss is proportional to the surface area of the wire. A fuse wire of diameter 0.20~mm melts at a current of 5.0~A.',
          body: [
            {
              part: 'Show that the power dissipated in a wire of length \\(L\\), diameter \\(d\\) and resistivity \\(\\rho\\), carrying a current \\(I\\), is \\(\\frac{4\\rho L I^{2}}{\\pi d^{2}}\\).',
              marks: 2, lines: 3,
              scheme: ['\\(R = \\dfrac{\\rho L}{A}\\), with \\(A = \\dfrac{\\pi d^{2}}{4}\\) (1)', '\\(P = I^{2} R = \\dfrac{4\\rho L I^{2}}{\\pi d^{2}}\\) (1)']
            },
            {
              part: 'Hence show that the current at which a wire of this metal melts is proportional to \\(d^{1.5}\\), and does not depend on \\(L\\).',
              marks: 3, lines: 5,
              scheme: ['Surface area \\(\\pi d L\\), so the rate of loss at the melting temperature is \\(k \\pi d L\\) (1)', '\\(\\dfrac{4\\rho L I^{2}}{\\pi d^{2}} = k \\pi d L\\), and \\(L\\) cancels (1)', '\\(I^{2} = \\dfrac{k \\pi^{2} d^{3}}{4\\rho}\\), so \\(I \\propto d^{1.5}\\) (1)']
            },
            {
              part: 'Determine the diameter of a wire of the same metal that melts at 13~A.',
              marks: 2, lines: 3,
              scheme: ['\\(d = 0.20 \\times \\left(\\dfrac{13}{5.0}\\right)^{\\tfrac{2}{3}}\\) (1); = **0.38~mm** (1)']
            },
            {
              part: 'A very short fuse wire is found to melt at a larger current than the model predicts. Suggest why.',
              marks: 2, lines: 3,
              scheme: ['The model ignores energy conducted along the wire into the terminals at its ends (1)', 'For a short wire this is a large share of the loss, so a larger current is needed to reach the melting temperature (1)']
            }
          ]
        },
        'break',
        {
          text: 'A 12~V, 21~W car lamp has a tungsten filament. At room temperature, 293~K, the resistance of the filament is 0.60~Ω.',
          body: [
            {
              part: 'Calculate the resistance of the filament at normal brightness.',
              marks: 1, lines: 2,
              scheme: '\\(R = \\dfrac{V^{2}}{P} = \\dfrac{12^{2}}{21}\\) = **6.9~Ω** (1)'
            },
            {
              part: 'Determine the current and the power at the instant the lamp is switched on, and compare the power with the rated power.',
              marks: 2, lines: 3,
              scheme: ['\\(I = \\dfrac{12}{0.60}\\) = **20~A** (1)', '\\(P = \\dfrac{12^{2}}{0.60}\\) = **240~W**, about 11 times the rated power (1)']
            },
            {
              part: 'Suggest why filament lamps most often fail at the instant they are switched on.',
              marks: 2, lines: 4,
              scheme: ['The cold filament has a low resistance, so a large power heats it very rapidly (1)', 'A thinner section has a larger resistance, so it heats fastest and can melt or break under the sudden thermal stress (1)']
            },
            {
              part: 'Assume that the resistivity of tungsten is proportional to its absolute temperature. Estimate the temperature of the filament at normal brightness.',
              marks: 2, lines: 2,
              scheme: ['\\(\\dfrac{R_{\\text{hot}}}{R_{\\text{cold}}} = \\dfrac{6.86}{0.60}\\) = 11.4 (1)', '\\(T = 11.4 \\times 293\\) = **\\(3.3 \\times 10^{3}\\)~K** (1)']
            },
            {
              part: 'Tungsten melts at about 3700~K, and filaments of this kind work at about 2800~K. Comment on the assumption in (d).',
              marks: 2, lines: 3,
              scheme: ['The estimate is too high, close to the melting point, so the assumption is not valid over this range (1)', 'The resistivity must rise faster than in proportion to the temperature; the expansion of the filament is also ignored (1)']
            }
          ]
        }
      ]
    }
  ]
});
