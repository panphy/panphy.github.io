// B.1 deck slides 3–25 (Parts 1 and 2): the particle model of solids, liquids and gases, density, the kelvin and
// Celsius scales, temperature and the average kinetic energy of a monatomic ideal gas, internal energy, thermal
// equilibrium, specific heat capacity and its electrical measurement, mixing, changes of phase, specific latent heat,
// heating curves, and boiling and evaporation. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Temperature, heating and changes of phase',
  file: 'B.1 - Temperature, Heating and Changes of Phase',
  footer: 'Temperature, Heating and Changes of Phase, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Assume no energy is lost to the surroundings unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'A substance melts. Which describes the change in the spacing of its particles and in the forces between them?',
          optionHead: ['Spacing', 'Forces between particles'],
          options: [
            ['increases a great deal', 'become negligible'],
            ['increases slightly', 'still hold the particles together'],
            ['stays the same', 'become negligible'],
            ['decreases slightly', 'hold the particles in fixed places']
          ],
          answer: 'B',
          scheme: 'In a liquid the particles still touch and attract each other, but are free to change places.'
        },
        {
          text: 'A metal bar measures 2.0~cm by 5.0~cm by 10~cm and has a mass of 1.9~kg. What is the density of the metal?',
          options: ['190~kg~m^{-3}', '1900~kg~m^{-3}', '\\(1.9 \\times 10^{4}\\)~kg~m^{-3}', '\\(1.9 \\times 10^{5}\\)~kg~m^{-3}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(V = 0.020 \\times 0.050 \\times 0.10 = 1.0 \\times 10^{-4}\\)~m^{3}; \\(\\rho = \\dfrac{1.9}{1.0 \\times 10^{-4}}\\) = \\(1.9 \\times 10^{4}\\)~kg~m^{-3}.'
        },
        {
          text: 'The density of a rock is 2.7~g~cm^{-3}. What is its density in kg~m^{-3}?',
          options: ['2.7', '270', '2700', '\\(2.7 \\times 10^{6}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(1\\)~g~cm^{-3} = 1000~kg~m^{-3}, since there are \\(10^{6}\\)~cm^{3} in 1~m^{3}.'
        },
        'break',
        {
          text: 'The specific latent heat of vaporization of water is about seven times its specific latent heat of fusion. What is the reason?',
          options: ['Boiling separates the molecules completely, doing work against all the forces between them, while in melting they stay close together.', 'Boiling takes place at a higher temperature than melting.', 'Steam has a greater specific heat capacity than ice.', 'The molecules gain more kinetic energy when water boils than when ice melts.'],
          answer: 'A',
          scheme: 'At constant temperature the energy goes into potential energy, and boiling separates the molecules far more.'
        },
        {
          text: 'What is −40 °C in kelvin?',
          options: ['−313~K', '40~K', '313~K', '233~K'],
          columns: 2,
          answer: 'D',
          scheme: '\\(T = -40 + 273\\) = 233~K.'
        },
        {
          text: 'A monatomic ideal gas is heated from 27 °C to 327 °C. By what factor does the average kinetic energy of its atoms increase?',
          options: ['1.1', '2.0', '4.0', '12'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\bar{E}_{\\mathrm{k}} \\propto T\\): \\(\\dfrac{600}{300}\\) = 2.0. The temperatures must be in kelvin.'
        },
        {
          text: 'What is the average kinetic energy of the atoms of a monatomic ideal gas at 400~K?',
          options: ['\\(2.6 \\times 10^{-21}\\)~J', '\\(5.5 \\times 10^{-21}\\)~J', '\\(8.3 \\times 10^{-21}\\)~J', '\\(8.3 \\times 10^{-18}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\bar{E}_{\\mathrm{k}} = \\tfrac{3}{2} k_{\\mathrm{B}} T = 1.5 \\times (1.38 \\times 10^{-23}) \\times 400\\) = \\(8.3 \\times 10^{-21}\\)~J.'
        },
        {
          text: 'A container holds a mixture of helium atoms and xenon atoms at the same temperature. A xenon atom has about 33 times the mass of a helium atom. Which statement is correct?',
          options: [
            'The xenon atoms have the greater average kinetic energy.',
            'The helium atoms have the greater average kinetic energy.',
            'Both have the same average kinetic energy, and the helium atoms move faster on average.',
            'Both have the same average kinetic energy, and the atoms move at the same speed on average.'
          ],
          answer: 'C',
          scheme: '\\(\\bar{E}_{\\mathrm{k}} = \\tfrac{3}{2} k_{\\mathrm{B}} T\\) has no mass in it; the lighter atom must move faster.'
        },
        'break',
        {
          text: 'Beaker X holds 0.20~kg of water at 50 °C. Beaker Y holds 0.40~kg of water at 50 °C. Which statement is correct?',
          options: [
            'The molecules in Y have twice the average kinetic energy of those in X.',
            'X and Y have the same internal energy.',
            'Energy is transferred from Y to X if they are placed in contact.',
            'Y has about twice the internal energy of X.'
          ],
          answer: 'D',
          scheme: 'Same temperature, so the same average kinetic energy per molecule; Y has twice as many molecules.'
        },
        {
          text: 'A hot block and a cold block are placed in contact, isolated from the surroundings. Which quantity is the same for both blocks when the resultant energy transfer stops?',
          options: ['internal energy', 'heat capacity', 'energy transferred', 'temperature'],
          columns: 2,
          answer: 'D',
          scheme: 'Thermal equilibrium: the temperatures are equal. The internal energies usually differ.'
        },
        {
          text: 'A 0.50~kg aluminum pan is heated from 20 °C to 60 °C. The specific heat capacity of aluminum is 900~J~kg^{-1}~K^{-1}. How much energy does the pan gain?',
          options: ['9.0~kJ', '18~kJ', '27~kJ', '36~kJ'],
          columns: 2,
          answer: 'B',
          scheme: '\\(Q = mc\\Delta T = 0.50 \\times 900 \\times 40\\) = 18~kJ.'
        },
        {
          text: 'Equal masses of water and copper receive the same energy. The specific heat capacity of water is 4200~J~kg^{-1}~K^{-1} and that of copper is 390~J~kg^{-1}~K^{-1}. What is \\(\\dfrac{\\text{temperature rise of the copper}}{\\text{temperature rise of the water}}\\)?',
          options: ['0.093', '1.0', '11', '4200'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta T = \\dfrac{Q}{mc}\\), so the ratio is \\(\\dfrac{4200}{390}\\) = 11.'
        },
        {
          text: 'A pure solid is heated at a steady rate and melts. Which describes what happens to the average kinetic energy and to the potential energy of its molecules while it melts?',
          optionHead: ['Kinetic energy', 'Potential energy'],
          options: [
            ['increases', 'unchanged'],
            ['increases', 'increases'],
            ['unchanged', 'increases'],
            ['unchanged', 'unchanged']
          ],
          answer: 'C',
          scheme: 'The temperature is constant, so the average kinetic energy is unchanged; the separation changes, so the potential energy rises.'
        },
        'break',
        {
          text: 'The specific latent heat of fusion of ice is \\(3.34 \\times 10^{5}\\)~J~kg^{-1}. How much energy melts 0.25~kg of ice at 0 °C?',
          options: ['\\(1.3 \\times 10^{3}\\)~J', '\\(8.4 \\times 10^{4}\\)~J', '\\(5.7 \\times 10^{5}\\)~J', '\\(1.3 \\times 10^{6}\\)~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(Q = mL = 0.25 \\times (3.34 \\times 10^{5})\\) = \\(8.4 \\times 10^{4}\\)~J.'
        },
        {
          text: 'A 50~W heater melts 0.040~kg of a solid at its melting point in 200~s. What is the specific latent heat of fusion of the solid?',
          options: ['\\(4.0 \\times 10^{2}\\)~J~kg^{-1}', '\\(1.0 \\times 10^{4}\\)~J~kg^{-1}', '\\(2.5 \\times 10^{5}\\)~J~kg^{-1}', '\\(4.0 \\times 10^{5}\\)~J~kg^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(Pt = mL\\), so \\(L = \\dfrac{50 \\times 200}{0.040}\\) = \\(2.5 \\times 10^{5}\\)~J~kg^{-1}.'
        },
        {
          text: 'A solid is heated at a steady rate until it has melted and the liquid is warming. The gradient of the temperature–time graph for the solid is twice the gradient for the liquid. What is \\(\\dfrac{\\text{specific heat capacity of the solid}}{\\text{specific heat capacity of the liquid}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'B',
          scheme: 'Gradient \\(= \\dfrac{P}{mc}\\): a gradient twice as steep means half the specific heat capacity.'
        },
        {
          text: '0.10~kg of water at 90 °C is mixed with 0.30~kg of water at 10 °C. What is the final temperature?',
          options: ['30 °C', '40 °C', '50 °C', '70 °C'],
          columns: 2,
          answer: 'A',
          scheme: '\\(0.10\\,c\\,(T - 90) + 0.30\\,c\\,(T - 10) = 0\\), so \\(T = \\dfrac{9 + 3}{0.40}\\) = 30 °C.'
        },
        {
          text: 'Steam at 100 °C causes a far worse scald than the same mass of water at 100 °C. Why?',
          options: [
            'Steam has a higher temperature than the water.',
            'Steam releases its latent heat as it condenses on the skin.',
            'Steam has a larger specific heat capacity than water.',
            'Steam molecules have a smaller average kinetic energy.'
          ],
          answer: 'B',
          scheme: 'Each kilogram that condenses releases \\(2.26 \\times 10^{6}\\)~J before it starts to cool.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A student finds the density of a small stone. The stone has a mass of 48.6~g. The student lowers it into a measuring cylinder of water, and the water level rises from 50.0~cm^{3} to 68.0~cm^{3}.',
          body: [
            {
              part: 'Calculate the density of the stone, in kg~m^{-3}.',
              marks: 3, lines: 4,
              scheme: ['\\(V = 68.0 - 50.0\\) = 18.0~cm^{3} = \\(1.80 \\times 10^{-5}\\)~m^{3} (1)', '\\(\\rho = \\dfrac{m}{V} = \\dfrac{0.0486}{1.80 \\times 10^{-5}}\\) (1); = **\\(2.7 \\times 10^{3}\\)~kg~m^{-3}** (1)']
            },
            { p: 'The density of liquid water is 1000~kg~m^{-3}. The density of steam at 100 °C is about 0.6~kg~m^{-3}.' },
            {
              part: 'Explain, in terms of particles, why the densities of solids and liquids are similar, but the density of a gas is about a thousand times smaller.',
              marks: 2, lines: 4,
              scheme: ['In solids and liquids the particles are in contact, so they are packed about as closely (1)', 'In a gas the particles are far apart, so the same mass takes up a far larger volume (1)']
            },
            {
              part: 'Calculate the volume of 1.0~kg of steam at 100 °C.',
              marks: 1, lines: 2,
              scheme: '\\(V = \\dfrac{m}{\\rho} = \\dfrac{1.0}{0.6}\\) = **1.7~m^{3}** (1)'
            },
            {
              part: 'Ice floats on water. Outline what this shows about the arrangement of the molecules in ice.',
              marks: 1, lines: 3,
              scheme: 'Ice is less dense than water, so its molecules are held in a more open arrangement, further apart on average (1)'
            }
          ]
        },
        'break',
        {
          text: 'Krypton is a monatomic gas. A sealed flask of krypton is kept at 77 °C. The mass of a krypton atom is \\(1.39 \\times 10^{-25}\\)~kg.',
          body: [
            {
              part: 'Calculate the average kinetic energy of a krypton atom in the flask.',
              marks: 2, lines: 3,
              scheme: ['\\(T = 77 + 273\\) = 350~K (1)', '\\(\\bar{E}_{\\mathrm{k}} = \\tfrac{3}{2} k_{\\mathrm{B}} T = 1.5 \\times (1.38 \\times 10^{-23}) \\times 350\\) = **\\(7.2 \\times 10^{-21}\\)~J** (1)']
            },
            {
              part: 'Estimate a typical speed of a krypton atom in the flask.',
              marks: 2, lines: 3,
              scheme: ['\\(\\tfrac{1}{2} m v^{2} = \\bar{E}_{\\mathrm{k}}\\), so \\(v = \\sqrt{\\dfrac{2\\bar{E}_{\\mathrm{k}}}{m}}\\) (1)', '\\(v = \\sqrt{\\dfrac{2 \\times (7.2 \\times 10^{-21})}{1.39 \\times 10^{-25}}}\\) = **320~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'A second flask holds neon, also a monatomic gas, at the same temperature. A neon atom has about a quarter of the mass of a krypton atom. Compare the average kinetic energy and the typical speed of the neon atoms with those of the krypton atoms.',
              marks: 2, lines: 4,
              scheme: ['Same average kinetic energy, because the temperature is the same (1)', '\\(v \\propto \\dfrac{1}{\\sqrt{m}}\\), so the neon atoms move about twice as fast (1)']
            },
            {
              part: 'A student says that heating the krypton to 154 °C doubles the average kinetic energy of its atoms. Determine the temperature, in °C, at which the average kinetic energy is double its value at 77 °C.',
              marks: 2, lines: 3,
              scheme: ['\\(\\bar{E}_{\\mathrm{k}} \\propto T\\) in kelvin, so \\(T = 2 \\times 350\\) = 700~K (1)', '\\(700 - 273\\) = **427 °C** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A cup holds 0.30~kg of tea at 75 °C. A bath holds 150~kg of water at 38 °C.',
          body: [
            {
              part: 'State what is meant by the internal energy of a body.',
              marks: 2, lines: 3,
              scheme: ['The total random kinetic energy of its molecules (1)', 'Plus the total intermolecular potential energy (1)']
            },
            {
              part: 'Explain which has the higher temperature and which has the greater internal energy.',
              marks: 3, lines: 5,
              scheme: ['The tea has the higher temperature: its molecules have the greater average kinetic energy (1)', 'The bath has the greater internal energy (1)', 'It has far more molecules, so the total energy is greater (1)']
            },
            { p: 'A copper block at 90 °C is placed in contact with an aluminum block of larger mass at 20 °C. They are insulated from the surroundings.' },
            {
              part: 'Sketch a graph to show how the temperature of each block changes with time until thermal equilibrium.',
              marks: 2,
              box: { height: 50 },
              scheme: ['Copper falls and aluminum rises, both curving, flattening at the same final temperature (1)', 'The final temperature is not halfway: nearer 20 °C, as the aluminum block has the larger \\(mc\\) (1)']
            },
            {
              part: 'Explain, in terms of molecules, why energy is transferred from the copper to the aluminum.',
              marks: 2, lines: 3,
              scheme: ['At the boundary, faster-moving molecules of the hotter copper collide with slower molecules of the aluminum (1)', 'In these collisions the fast molecules usually lose energy, so the resultant transfer is from hot to cold (1)']
            }
          ]
        },
        'break',
        {
          text: 'A hot-water tank holds 120~kg of water. A 3.0~kW electric heater in the tank warms the water from 15 °C to 55 °C. The specific heat capacity of water is 4200~J~kg^{-1}~K^{-1}.',
          body: [
            {
              part: 'Calculate the energy needed to warm the water.',
              marks: 2, lines: 3,
              scheme: ['\\(Q = mc\\Delta T = 120 \\times 4200 \\times (55 - 15)\\) (1); = **\\(2.0 \\times 10^{7}\\)~J** (1)']
            },
            {
              part: 'Calculate the least time the heater takes to warm the water, in hours.',
              marks: 2, lines: 3,
              scheme: ['\\(P = \\dfrac{Q}{t}\\), so \\(t = \\dfrac{Q}{P} = \\dfrac{2.0 \\times 10^{7}}{3.0 \\times 10^{3}}\\) = 6700~s (1); = **1.9 h** (1). Allow ecf.']
            },
            {
              part: 'In practice the heater takes 2.2 hours. Determine the efficiency of the heating.',
              marks: 2, lines: 3,
              scheme: ['Energy supplied \\((3.0 \\times 10^{3}) \\times 2.2 \\times 3600 = 2.4 \\times 10^{7}\\)~J (1)', 'Efficiency \\(\\dfrac{2.0 \\times 10^{7}}{2.4 \\times 10^{7}}\\) = **0.85** or 85% (1). Allow 0.83 to 0.85, and ecf.']
            },
            {
              part: 'Suggest where the energy that does not warm the water goes.',
              marks: 1, lines: 2,
              scheme: 'It warms the tank and the pipes, and some is transferred to the surroundings (1)'
            },
            {
              part: 'Outline why water is a good choice for storing energy in a tank like this.',
              marks: 1, lines: 2,
              scheme: 'Its specific heat capacity is very large, so each kilogram stores a lot of energy for each kelvin (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student measures the specific heat capacity of cooking oil. An immersion heater in 0.30~kg of oil in an insulated beaker is connected to a 12.0~V supply and takes a current of 2.5~A. The student stirs the oil and records its temperature every 60~s.',
          body: [
            { table: { head: ['Time / s', '0', '60', '120', '180', '240', '300'], rows: [['Temperature / °C', '18.0', '20.6', '23.5', '26.4', '29.3', '32.2']] } },
            {
              figure: 'graph', size: [110, 46],
              x: { min: 0, max: 300, major: 60, minor: 6, label: 'Time / s', decimals: 0 },
              y: { min: 15, max: 35, major: 5, minor: 5, label: 'Temperature / °C', decimals: 0 }
            },
            {
              part: 'On the grid, plot the data and draw the line of best fit for the straight part of the graph.',
              marks: 2, lines: 0,
              scheme: ['All six points plotted correctly (1); a straight line through the points from 60~s onward (1)']
            },
            {
              part: 'Suggest why the first minute does not lie on the straight line.',
              marks: 1, lines: 2,
              scheme: 'The heater and thermometer take time to warm up, so the oil warms slowly at first (1)'
            },
            {
              part: 'Determine the specific heat capacity of the oil from the gradient of the graph.',
              marks: 3, lines: 4,
              scheme: ['Gradient \\(\\dfrac{32.2 - 20.6}{240}\\) = 0.048~K~s^{-1} (1)', '\\(P = mc \\dfrac{\\Delta T}{t}\\), so \\(c = \\dfrac{P}{m \\times \\text{gradient}} = \\dfrac{12.0 \\times 2.5}{0.30 \\times 0.048}\\) (1); = **\\(2.1 \\times 10^{3}\\)~J~kg^{-1}~K^{-1}** (1). Allow 2000 to 2200.']
            },
            {
              part: 'The beaker also warms up. State and explain the effect on the value found for the specific heat capacity.',
              marks: 2, lines: 3,
              scheme: ['Some of the energy supplied warms the beaker, so the oil warms more slowly: the gradient is too small (1)', 'So the value of \\(c\\) is too large (1)']
            }
          ]
        },
        'break',
        {
          text: 'A blacksmith quenches a hot iron horseshoe of mass 0.60~kg at 750 °C by dropping it into a bucket of 5.0~kg of water at 18 °C. The specific heat capacity of iron is 450~J~kg^{-1}~K^{-1} and that of water is 4200~J~kg^{-1}~K^{-1}.',
          body: [
            {
              part: 'Determine the final temperature of the water and the horseshoe. Assume no water boils and no energy is lost.',
              marks: 3, lines: 6,
              scheme: ['\\(Q_{\\mathrm{iron}} + Q_{\\mathrm{w}} = 0\\): \\(0.60 \\times 450 \\times (T - 750) + 5.0 \\times 4200 \\times (T - 18) = 0\\) (1)', '\\(270\\,T - 202\\,500 + 21\\,000\\,T - 378\\,000 = 0\\), so \\(T = \\dfrac{580\\,500}{21\\,270}\\) (1); = **27 °C** (1)']
            },
            {
              part: 'Calculate the energy transferred from the horseshoe to the water.',
              marks: 1, lines: 2,
              scheme: '\\(Q = 0.60 \\times 450 \\times (750 - 27)\\) = **\\(2.0 \\times 10^{5}\\)~J** (1). Allow ecf.'
            },
            {
              part: 'Explain why the horseshoe falls in temperature by far more than the water rises.',
              marks: 2, lines: 3,
              scheme: ['The same energy leaves the iron as enters the water (1)', 'The heat capacity \\(mc\\) of the water, 21~000~J~K^{-1}, is about 80 times that of the iron, 270~J~K^{-1}, so its temperature changes far less (1)']
            },
            {
              part: 'In practice, the water hisses and some of it turns to steam where it touches the horseshoe. State and explain the effect on the final temperature.',
              marks: 2, lines: 3,
              scheme: ['It is lower than calculated (1)', 'Energy goes into changing the phase of some water, and the steam carries it away, so less is left to warm the bucket of water (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A sample of 0.50~kg of a solid at 20 °C is heated by a 200~W heater. All the energy from the heater goes into the sample. The graph shows how its temperature changes with time.',
          body: [
            {
              figure: 'graph', size: [110, 46],
              x: { min: 0, max: 1000, major: 100, minor: 5, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 140, major: 20, minor: 4, label: 'Temperature / °C', decimals: 0 },
              path: [[0, 20], [150, 80], [750, 80], [950, 120]]
            },
            {
              part: 'State the melting point of the substance.',
              marks: 1, lines: 1,
              scheme: '**80 °C** (1)'
            },
            {
              part: 'Explain, in terms of the energy of the molecules, why the temperature stays constant from 150~s to 750~s.',
              marks: 3, lines: 3,
              scheme: ['The energy supplied increases the potential energy of the molecules as their separation changes (1)', 'Their average kinetic energy does not change (1)', 'Temperature depends on the average kinetic energy, so it stays constant (1)']
            },
            {
              part: 'Determine the specific latent heat of fusion of the substance.',
              marks: 2, lines: 3,
              scheme: ['\\(Pt = mL\\), so \\(L = \\dfrac{200 \\times 600}{0.50}\\) (1); = **\\(2.4 \\times 10^{5}\\)~J~kg^{-1}** (1)']
            },
            {
              part: 'Determine the specific heat capacity of the solid and of the liquid.',
              marks: 3, lines: 3,
              scheme: ['\\(Pt = mc\\Delta T\\), so \\(c = \\dfrac{Pt}{m \\Delta T}\\) (1)', 'Solid \\(\\dfrac{200 \\times 150}{0.50 \\times 60}\\) = **1000~J~kg^{-1}~K^{-1}** (1)', 'Liquid \\(\\dfrac{200 \\times 200}{0.50 \\times 40}\\) = **2000~J~kg^{-1}~K^{-1}** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A runner produces thermal energy at a rate 600~W greater than the body can lose by other means. This energy is removed by the evaporation of sweat. The specific latent heat of vaporization of water at skin temperature is \\(2.4 \\times 10^{6}\\)~J~kg^{-1}.',
          body: [
            {
              part: 'Calculate the mass of sweat that must evaporate in one hour.',
              marks: 2, lines: 3,
              scheme: ['\\(Q = mL\\), so \\(m = \\dfrac{Pt}{L} = \\dfrac{600 \\times 3600}{2.4 \\times 10^{6}}\\) (1); = **0.90~kg** (1)']
            },
            {
              part: 'Explain, in terms of molecules, why the evaporation of sweat cools the skin.',
              marks: 3, lines: 5,
              scheme: ['The molecules have a range of speeds; only the fastest at the surface can escape (1)', 'They take more than their share of kinetic energy with them (1)', 'So the average kinetic energy of the molecules left falls, and the temperature falls (1)']
            },
            {
              part: 'Suggest why the runner is cooled more effectively on a windy day.',
              marks: 1, lines: 2,
              scheme: 'The wind carries the escaped molecules away before they can return to the liquid (1)'
            },
            {
              part: 'Outline two differences between evaporation and boiling.',
              marks: 2, lines: 4,
              scheme: ['Evaporation happens at any temperature; boiling only at the boiling point (1)', 'Evaporation happens only at the surface; in boiling, bubbles of vapor form throughout the liquid (1)']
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
          text: 'A coffee machine heats milk by blowing steam at 100 °C into it. The steam condenses in the milk. A barista heats 0.20~kg of milk from 5 °C to 65 °C. The specific heat capacity of milk is 3900~J~kg^{-1}~K^{-1} and that of water is 4200~J~kg^{-1}~K^{-1}. The specific latent heat of vaporization of water is \\(2.26 \\times 10^{6}\\)~J~kg^{-1}.',
          body: [
            {
              part: 'Determine the mass of steam needed. Assume no energy is lost to the jug or the surroundings.',
              marks: 4, lines: 7,
              scheme: ['Energy for the milk \\(0.20 \\times 3900 \\times 60 = 4.68 \\times 10^{4}\\)~J (1)', 'Each kilogram of steam condenses and then cools from 100 °C to 65 °C (1)', '\\(m\\left((2.26 \\times 10^{6}) + 4200 \\times 35\\right) = 4.68 \\times 10^{4}\\) (1); \\(m\\) = **0.019~kg** (1)']
            },
            {
              part: 'Hot water at 100 °C could be poured in instead. Determine the mass of hot water needed, and use your answers to explain why steam is used.',
              marks: 3, lines: 5,
              scheme: ['\\(m \\times 4200 \\times 35 = 4.68 \\times 10^{4}\\), so \\(m\\) = **0.32~kg** (1)', 'This is about 16 times the mass of steam (1)', 'The latent heat released on condensing carries most of the energy, so steam heats the milk while diluting it by only about 10% (1). Allow ecf.']
            },
            {
              part: 'The barista finds that more steam than calculated is needed. Suggest two reasons.',
              marks: 2, lines: 3,
              scheme: ['Energy warms the jug (1)', 'Energy is lost to the air from the milk surface, or some steam escapes without condensing (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student adds an ice cube of mass 0.080~kg at −10 °C to 0.30~kg of a drink at 25 °C in an insulated cup. The drink has the specific heat capacity of water, 4200~J~kg^{-1}~K^{-1}. The specific heat capacity of ice is 2100~J~kg^{-1}~K^{-1} and the specific latent heat of fusion of ice is \\(3.34 \\times 10^{5}\\)~J~kg^{-1}.',
          body: [
            {
              part: 'Show that all the ice melts, and determine the final temperature of the drink.',
              marks: 5, lines: 9,
              scheme: ['Energy to warm the ice to 0 °C and melt it: \\(0.080 \\times 2100 \\times 10 + 0.080 \\times (3.34 \\times 10^{5})\\) = \\(2.84 \\times 10^{4}\\)~J (1)', 'Energy the drink gives out cooling to 0 °C: \\(0.30 \\times 4200 \\times 25 = 3.15 \\times 10^{4}\\)~J, which is more, so all the ice melts (1)', '3100~J is left over to warm all 0.38~kg of water (1)', '\\(3100 = 0.38 \\times 4200 \\times \\Delta T\\) (1); final temperature **1.9 °C** (1)']
            },
            {
              part: 'The student uses two such ice cubes instead. Determine the mass of ice left when the drink stops cooling.',
              marks: 3, lines: 5,
              scheme: ['The drink cools only to 0 °C, giving \\(3.15 \\times 10^{4}\\)~J; warming 0.16~kg of ice to 0 °C takes 3360~J (1)', 'Mass melted \\(\\dfrac{(3.15 \\times 10^{4}) - 3360}{3.34 \\times 10^{5}}\\) = 0.084~kg (1)', 'Ice left \\(0.16 - 0.084\\) = **0.076~kg** (1)']
            },
            {
              part: 'Explain why the ice cools the drink far more than the same mass of cold water at 0 °C would.',
              marks: 1, lines: 3,
              scheme: 'Most of the energy the ice takes in, the latent heat of fusion, is absorbed at 0 °C without any rise in its temperature (1)'
            }
          ]
        }
      ]
    }
  ]
});
