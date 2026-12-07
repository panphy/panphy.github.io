// B.1 deck slides 26–43 (Parts 3 and 4): conduction, convection and radiation compared, conduction in nonmetals
// and metals, the rate of conduction with the thermal conductivity, convection currents, thermal radiation and black
// bodies, the Stefan–Boltzmann law and luminosity, apparent brightness and the inverse square law, the black-body
// spectrum and Wien’s displacement law. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Conduction, convection and radiation',
  file: 'B.1 - Conduction, Convection and Radiation',
  footer: 'Conduction, Convection and Radiation, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Treat hot bodies as black bodies unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'By which process can thermal energy be transferred through a vacuum?',
          options: ['conduction only', 'convection only', 'radiation only', 'conduction and radiation'],
          columns: 2,
          answer: 'C',
          scheme: 'Radiation is electromagnetic and needs no medium.'
        },
        {
          text: 'Why is a gas a poor thermal conductor?',
          options: [
            'Its molecules move more slowly than those of a solid.',
            'Its molecules have no kinetic energy to pass on.',
            'It cannot transfer energy by convection.',
            'Its molecules are far apart, so they rarely collide to pass on energy.'
          ],
          answer: 'D',
          scheme: 'Energy passes between molecules in collisions, which are rare when the molecules are far apart.'
        },
        {
          text: 'A wall separates a warm room from the cold air outside. The positive \\(x\\)-direction is from the room to the outside. What are the signs of the temperature gradient \\(\\frac{\\Delta T}{\\Delta x}\\) and of the rate of energy transfer \\(\\frac{\\Delta Q}{\\Delta t}\\)?',
          optionHead: ['Temperature gradient', 'Rate of energy transfer'],
          options: [
            ['positive', 'positive'],
            ['positive', 'negative'],
            ['negative', 'negative'],
            ['negative', 'positive']
          ],
          answer: 'D',
          scheme: 'The temperature falls along \\(+x\\); the minus sign in \\(\\frac{\\Delta Q}{\\Delta t} = -kA \\frac{\\Delta T}{\\Delta x}\\) makes the rate positive, from hot to cold.'
        },
        'break',
        {
          text: 'A brick wall of area 10~m^{2} is 0.20~m thick. Its faces are at 18 °C and 3 °C. The thermal conductivity of brick is 0.60~W~m^{-1}~K^{-1}. What is the rate of energy transfer through the wall?',
          options: ['18~W', '45~W', '450~W', '1800~W'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{\\Delta Q}{\\Delta t} = kA \\dfrac{\\Delta T}{\\Delta x} = 0.60 \\times 10 \\times \\dfrac{15}{0.20}\\) = 450~W, in magnitude.'
        },
        {
          text: 'A slab of material is replaced by one of the same material with twice the area and twice the thickness. The temperature difference across it is unchanged. What happens to the rate of conduction?',
          options: ['It is halved.', 'It is unchanged.', 'It is doubled.', 'It is four times as great.'],
          columns: 2,
          answer: 'B',
          scheme: 'The rate is proportional to \\(\\dfrac{A}{\\Delta x}\\), which is unchanged.'
        },
        {
          text: 'Rods of copper (\\(k\\) = 400~W~m^{-1}~K^{-1}) and aluminum (\\(k\\) = 240~W~m^{-1}~K^{-1}) have the same dimensions and the same temperature difference between their ends. What is \\(\\dfrac{\\text{rate of conduction in the copper}}{\\text{rate of conduction in the aluminum}}\\)?',
          options: ['0.60', '1.0', '1.7', '2.8'],
          columns: 2,
          answer: 'C',
          scheme: 'The rate is proportional to \\(k\\): \\(\\dfrac{400}{240}\\) = 1.7.'
        },
        {
          text: 'The faces of a door 0.080~m thick are at 21 °C and 5 °C. What is the magnitude of the temperature gradient across the door?',
          options: ['1.3~K~m^{-1}', '63~K~m^{-1}', '200~K~m^{-1}', '260~K~m^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{\\Delta T}{\\Delta x} = \\dfrac{21 - 5}{0.080}\\) = 200~K~m^{-1}.'
        },
        {
          text: 'In which material can energy be transferred by convection?',
          options: ['steel', 'glass', 'a vacuum', 'water'],
          columns: 2,
          answer: 'D',
          scheme: 'Convection needs a fluid that can flow.'
        },
        'break',
        {
          text: 'The heating element of an electric kettle is at the bottom of the kettle. Why?',
          options: [
            'Water heated at the bottom expands, rises and is replaced by cooler, denser water.',
            'Thermal energy always rises.',
            'Water is a better conductor near the bottom of the kettle.',
            'Radiation from the element travels upward only.'
          ],
          answer: 'A',
          scheme: 'This sets up a convection current through the whole of the water.'
        },
        {
          text: 'Which is the closest to a black body?',
          options: ['a polished silver teapot', 'a sheet of white paper', 'a flat mirror', 'a small hole in the side of a hot furnace'],
          columns: 2,
          answer: 'D',
          scheme: 'Radiation entering the hole is absorbed inside; a black body absorbs all radiation that falls on it.'
        },
        {
          text: 'Which statement about the electromagnetic radiation emitted by bodies is correct?',
          options: [
            'Every body above absolute zero emits it, and a hotter body emits more, with its peak at a shorter wavelength.',
            'Only a body that is hotter than its surroundings emits it.',
            'A body emits it only when it is hot enough to glow.',
            'A black body absorbs all the radiation falling on it, so it emits none.'
          ],
          answer: 'A',
          scheme: 'A body at the temperature of its surroundings still emits; it absorbs as much as it emits.'
        },
        {
          text: 'The kelvin temperature of a black-body sphere is doubled and its radius is halved. By what factor does its luminosity change?',
          options: ['1', '2', '4', '16'],
          columns: 2,
          answer: 'C',
          scheme: '\\(L = \\sigma 4\\pi R^{2} T^{4}\\): \\(\\left(\\tfrac{1}{2}\\right)^{2} \\times 2^{4}\\) = 4.'
        },
        {
          text: 'A black-body sphere of radius 0.10~m has a surface temperature of 500~K. What is its luminosity?',
          options: ['19~W', '110~W', '450~W', '1800~W'],
          columns: 2,
          answer: 'C',
          scheme: '\\(L = \\sigma A T^{4} = (5.67 \\times 10^{-8}) \\times 4\\pi \\times 0.10^{2} \\times 500^{4}\\) = 450~W.'
        },
        'break',
        {
          text: 'The radiation from a black body has its peak intensity at a wavelength of 10~µm. What is the temperature of the body?',
          options: ['29~K', '290~K', '2900~K', '\\(2.9 \\times 10^{4}\\)~K'],
          columns: 2,
          answer: 'B',
          scheme: '\\(T = \\dfrac{2.9 \\times 10^{-3}}{10 \\times 10^{-6}}\\) = 290~K.'
        },
        {
          text: 'A black body is heated. What happens to the wavelength at which its emission peaks, and to the total power it emits?',
          optionHead: ['Peak wavelength', 'Total power'],
          options: [
            ['longer', 'greater'],
            ['shorter', 'greater'],
            ['shorter', 'unchanged'],
            ['longer', 'smaller']
          ],
          answer: 'B',
          scheme: 'Wien’s law: \\(\\lambda_{\\max} \\propto \\frac{1}{T}\\); and \\(L \\propto T^{4}\\).'
        },
        {
          text: 'Star X has 4 times the luminosity of star Y and is 3 times as far away. What is \\(\\dfrac{\\text{apparent brightness of X}}{\\text{apparent brightness of Y}}\\)?',
          options: ['\\(\\dfrac{4}{9}\\)', '\\(\\dfrac{4}{3}\\)', '\\(\\dfrac{9}{4}\\)', '12'],
          columns: 2,
          answer: 'A',
          scheme: '\\(b \\propto \\dfrac{L}{d^{2}}\\): \\(\\dfrac{4}{3^{2}} = \\dfrac{4}{9}\\).'
        },
        {
          text: 'A star of luminosity \\(4.0 \\times 10^{26}\\)~W is \\(2.0 \\times 10^{17}\\)~m from the Earth. What is its apparent brightness at the Earth?',
          options: ['\\(8.0 \\times 10^{-10}\\)~W~m^{-2}', '\\(1.0 \\times 10^{-8}\\)~W~m^{-2}', '\\(1.6 \\times 10^{8}\\)~W~m^{-2}', '\\(2.0 \\times 10^{9}\\)~W~m^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(b = \\dfrac{L}{4\\pi d^{2}} = \\dfrac{4.0 \\times 10^{26}}{4\\pi \\times (2.0 \\times 10^{17})^{2}}\\) = \\(8.0 \\times 10^{-10}\\)~W~m^{-2}.'
        },
        {
          text: 'A black body cools from 500~K to 400~K. What is \\(\\dfrac{\\text{power emitted at 400 K}}{\\text{power emitted at 500 K}}\\)?',
          options: ['0.41', '0.51', '0.64', '0.80'],
          columns: 2,
          answer: 'A',
          scheme: '\\(L \\propto T^{4}\\): \\(0.80^{4}\\) = 0.41.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A park has a steel bench and a wooden bench side by side. On a cool morning both benches are at the same temperature, 8 °C.',
          body: [
            {
              part: 'Describe how energy is conducted through a nonmetal such as wood.',
              marks: 2, lines: 4,
              scheme: ['Particles at the hotter end vibrate with more kinetic energy (1)', 'They pass energy to their neighbors through the forces between them, particle to particle, while staying in place (1)']
            },
            {
              part: 'State why steel is a much better thermal conductor than wood.',
              marks: 1, lines: 2,
              scheme: 'Steel has free electrons, which carry energy quickly through the metal (1)'
            },
            {
              part: 'A student sits on each bench. Explain why the steel bench feels colder, although both benches are at the same temperature.',
              marks: 2, lines: 4,
              scheme: ['Energy is conducted from the warmer body into each bench (1)', 'Steel conducts it away much faster, so the skin cools faster; touch senses the rate of energy loss, not temperature (1)']
            },
            {
              part: 'Explain why a jacket filled with down feathers keeps the student warm.',
              marks: 2, lines: 4,
              scheme: ['The feathers trap air, which is a very poor conductor (1)', 'The trapped air cannot move, so it cannot carry energy away by convection (1)']
            }
          ]
        },
        'break',
        {
          text: 'A copper rod of length 0.40~m and diameter 1.0~cm is lagged along its length. One end is held in steam at 100 °C and the other end in melting ice at 0 °C. The thermal conductivity of copper is 400~W~m^{-1}~K^{-1}.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="120mm" height="40mm" viewBox="0 0 120 40"><rect x="4" y="8" width="22" height="24" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><text x="15" y="14" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">steam</text><text x="15" y="28.5" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">100 °C</text><rect x="94" y="8" width="22" height="24" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><text x="105" y="14" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">melting ice</text><text x="105" y="28.5" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0 °C</text><rect x="22" y="18.5" width="76" height="3" fill="#c98b5a" stroke="#1b1b1b" stroke-width="0.3"/><rect x="30" y="15.5" width="60" height="2.6" fill="#ddd" stroke="#1b1b1b" stroke-width="0.25"/><rect x="30" y="21.9" width="60" height="2.6" fill="#ddd" stroke="#1b1b1b" stroke-width="0.25"/><text x="60" y="12" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">lagging</text><line x1="26" y1="35" x2="94" y2="35" stroke="#1b1b1b" stroke-width="0.25"/><line x1="26" y1="33.5" x2="26" y2="36.5" stroke="#1b1b1b" stroke-width="0.25"/><line x1="94" y1="33.5" x2="94" y2="36.5" stroke="#1b1b1b" stroke-width="0.25"/><rect x="51" y="33" width="18" height="4" fill="#fff"/><text x="60" y="36.1" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.40 m</text></svg>' },
            {
              part: 'Calculate the rate of energy transfer along the rod.',
              marks: 3, lines: 4,
              scheme: ['\\(A = \\pi r^{2} = \\pi \\times 0.0050^{2} = 7.9 \\times 10^{-5}\\)~m^{2} (1)', '\\(\\dfrac{\\Delta Q}{\\Delta t} = -kA \\dfrac{\\Delta T}{\\Delta x} = -400 \\times (7.9 \\times 10^{-5}) \\times \\dfrac{0 - 100}{0.40}\\), \\(x\\) positive from the hot end (1); = **7.9~W**, from the hot end to the cold end (1)']
            },
            {
              part: 'Calculate the energy conducted along the rod in 10 minutes.',
              marks: 1, lines: 2,
              scheme: '\\(7.85 \\times 600\\) = **\\(4.7 \\times 10^{3}\\)~J** (1). Allow ecf.'
            },
            {
              part: 'Sketch a graph to show how the temperature varies with distance along the rod from the hot end.',
              marks: 2,
              box: { height: 36 },
              scheme: ['A straight line (1)', 'Falling from 100 °C at 0 to 0 °C at 0.40~m (1)']
            },
            {
              part: 'The lagging is removed. State and explain how the graph changes.',
              marks: 1, lines: 3,
              scheme: 'Energy is lost from the sides, so the rate of flow falls along the rod and the line curves, steepest near the hot end (1)'
            }
          ]
        },
        'break',
        {
          text: 'A picnic cooler is made of plastic foam 2.5~cm thick, with a total wall area of 0.80~m^{2}. On a hot day the outer surface of the foam is at 30 °C and the inner surface at 4 °C. The thermal conductivity of the foam is 0.033~W~m^{-1}~K^{-1}.',
          body: [
            {
              part: 'Take the positive \\(x\\)-direction from the outside of the cooler to the inside. Determine the rate of energy transfer through the walls, and state what the sign of your answer shows.',
              marks: 3, lines: 4,
              scheme: ['\\(\\dfrac{\\Delta T}{\\Delta x} = \\dfrac{4 - 30}{0.025}\\) = −1040~K~m^{-1} (1)', '\\(\\dfrac{\\Delta Q}{\\Delta t} = -kA \\dfrac{\\Delta T}{\\Delta x} = -0.033 \\times 0.80 \\times (-1040)\\) = **27~W** (1)', 'Positive: energy flows into the cooler, from hot to cold (1)']
            },
            {
              part: 'Calculate the energy that enters the cooler in 2.0 hours.',
              marks: 1, lines: 2,
              scheme: '\\(27.5 \\times 2.0 \\times 3600\\) = **\\(2.0 \\times 10^{5}\\)~J** (1). Allow ecf.'
            },
            {
              part: 'Determine the thickness of foam that would reduce the rate of energy transfer to 15~W, with the same surface temperatures.',
              marks: 1, lines: 2,
              scheme: '\\(\\Delta x = \\dfrac{kA\\Delta T}{15} = \\dfrac{0.033 \\times 0.80 \\times 26}{15}\\) = **0.046~m** (1)'
            },
            {
              part: 'The foam is full of tiny closed bubbles of air. Explain why this makes it a good insulator.',
              marks: 2, lines: 3,
              scheme: ['Air is a very poor conductor (1)', 'The bubbles are small and closed, so the air cannot circulate to carry energy by convection (1)']
            },
            {
              part: 'Suggest why the outside of the cooler is white and shiny.',
              marks: 1, lines: 2,
              scheme: 'It absorbs little of the Sun’s radiation, so its outer surface stays cooler (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'On a sunny day at the coast, a breeze blows from the sea toward the land.',
          body: [
            {
              part: 'The land warms up faster than the sea. Explain how this sets up the sea breeze.',
              marks: 3, lines: 6,
              scheme: ['The air over the land is warmed, expands and becomes less dense (1)', 'The less dense air rises (1)', 'Cooler, denser air from over the sea moves in to replace it (1)']
            },
            { p: 'An electric heater stands against one wall of a room, near the floor.' },
            {
              part: 'Sketch the room, as seen from the side, and draw arrows to show the convection current that the heater sets up.',
              marks: 2,
              box: { height: 55 },
              scheme: ['Warm air rising above the heater and moving across below the ceiling (1)', 'Cooler air sinking at the far side and returning along the floor to the heater (1)']
            },
            {
              part: 'Convection does not happen on board an orbiting space station. Suggest why.',
              marks: 1, lines: 3,
              scheme: 'Convection depends on denser fluid sinking under gravity; in free fall there is no buoyancy, so warm air does not rise (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student measures the electrical power \\(P\\) needed to keep a steady temperature difference of 20~K across glass sheets of area 0.010~m^{2} and different thicknesses \\(x\\).',
          body: [
            { table: { head: ['\\(x\\) / mm', '2.0', '3.0', '4.0', '5.0', '6.0', '8.0'], rows: [['\\(P\\) / W', '80', '53', '40', '32', '27', '20'], ['\\(\\frac{1}{x}\\) / m^{-1}', '500', '', '250', '', '167', '']] } },
            {
              part: 'Complete the table.',
              marks: 1, lines: 0,
              scheme: '333, 200 and 125~m^{-1} (1)'
            },
            {
              figure: 'graph', size: [110, 50],
              x: { min: 0, max: 600, major: 100, minor: 5, label: '1 / *x* / m^{-1}', decimals: 0 },
              y: { min: 0, max: 100, major: 20, minor: 4, label: '*P* / W', decimals: 0 }
            },
            {
              part: 'On the grid, plot \\(P\\) against \\(\\frac{1}{x}\\) and draw the line of best fit.',
              marks: 2, lines: 0,
              scheme: ['All six points plotted correctly (1); a straight line through the origin (1)']
            },
            {
              part: 'Determine the thermal conductivity of the glass.',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, \\(\\dfrac{80}{500}\\) = 0.16~W~m (1)', '\\(P = kA \\dfrac{\\Delta T}{x}\\), so gradient \\(= kA\\Delta T\\) (1); \\(k = \\dfrac{0.16}{0.010 \\times 20}\\) = **0.80~W~m^{-1}~K^{-1}** (1)']
            },
            {
              part: 'State one assumption made in finding \\(k\\) this way.',
              marks: 1, lines: 2,
              scheme: 'All the electrical power is conducted through the glass, with none lost from the edges or the heater (1)'
            }
          ]
        },
        'break',
        {
          text: 'A thermal camera shows a wood-burning stove with a surface temperature of 250 °C.',
          body: [
            {
              part: 'Calculate the wavelength at which the radiation from the stove surface is most intense, and state the region of the electromagnetic spectrum.',
              marks: 2, lines: 4,
              scheme: ['\\(\\lambda_{\\max} T = 2.9 \\times 10^{-3}\\), so \\(\\lambda_{\\max} = \\dfrac{2.9 \\times 10^{-3}}{523}\\) = **\\(5.5 \\times 10^{-6}\\)~m** (1)', 'Infrared (1)']
            },
            {
              part: 'The stove does not glow. Explain why a much hotter stove would glow red.',
              marks: 2, lines: 4,
              scheme: ['A hotter body emits more at every wavelength, with the peak at a shorter wavelength (1)', 'Enough of its short-wavelength tail then reaches the red end of the visible spectrum (1)']
            },
            {
              part: 'Two stoves are at the same temperature. One is painted matt black and the other is polished steel. State and explain which emits more radiation.',
              marks: 2, lines: 4,
              scheme: ['The matt black stove (1)', 'It is a better absorber, and a good absorber is a good emitter: otherwise it would warm itself above its surroundings (1)']
            },
            {
              part: 'A person stands near the stove. Explain why the person feels warm, although the person also emits thermal radiation.',
              marks: 2, lines: 4,
              scheme: ['The person emits radiation, and absorbs radiation from the stove (1)', 'The stove is far hotter, so the person absorbs more than they emit: there is a net transfer to the person (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The glowing element of a radiant heater is a cylinder of length 0.30~m and diameter 8.0~mm. In use, its surface is at 1100~K. Treat the element as a black body and ignore its ends.',
          body: [
            {
              part: 'Calculate the surface area of the element.',
              marks: 1, lines: 2,
              scheme: '\\(A = \\pi d l = \\pi \\times 0.0080 \\times 0.30\\) = \\(7.5 \\times 10^{-3}\\)~m^{2} (1)'
            },
            {
              part: 'Show that the element radiates about 600~W.',
              marks: 2, lines: 3,
              scheme: ['\\(L = \\sigma A T^{4}\\) (1)', '\\(L = (5.67 \\times 10^{-8}) \\times (7.54 \\times 10^{-3}) \\times 1100^{4}\\) = 630~W (1)']
            },
            {
              part: 'Calculate the peak wavelength of the radiation from the element.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda_{\\max} = \\dfrac{2.9 \\times 10^{-3}}{1100}\\) = **\\(2.6 \\times 10^{-6}\\)~m** (1)'
            },
            {
              part: 'The heater takes 750~W of electrical power. Suggest how the rest of the energy leaves the element.',
              marks: 1, lines: 2,
              scheme: 'By conduction to the air touching it and convection of that warm air (1)'
            },
            {
              part: 'Determine the surface temperature at which the element would radiate all 750~W.',
              marks: 2, lines: 4,
              scheme: ['\\(T^{4} \\propto L\\), so \\(T = 1100 \\times \\left(\\dfrac{750}{626}\\right)^{\\frac{1}{4}}\\) (1)', '= **\\(1.15 \\times 10^{3}\\)~K** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A star has a surface temperature of 9900~K and a radius of \\(1.2 \\times 10^{9}\\)~m. It is \\(8.1 \\times 10^{16}\\)~m from the Earth.',
          body: [
            {
              part: 'Show that the luminosity of the star is about \\(1 \\times 10^{28}\\)~W.',
              marks: 2, lines: 4,
              scheme: ['\\(L = \\sigma A T^{4}\\) with \\(A = 4\\pi R^{2}\\) (1)', '\\(L = (5.67 \\times 10^{-8}) \\times 4\\pi \\times (1.2 \\times 10^{9})^{2} \\times 9900^{4}\\) = \\(9.9 \\times 10^{27}\\)~W (1)']
            },
            {
              part: 'Calculate the apparent brightness of the star at the Earth.',
              marks: 2, lines: 4,
              scheme: ['\\(b = \\dfrac{L}{4\\pi d^{2}} = \\dfrac{9.9 \\times 10^{27}}{4\\pi \\times (8.1 \\times 10^{16})^{2}}\\) (1); = **\\(1.2 \\times 10^{-7}\\)~W~m^{-2}** (1)']
            },
            {
              part: 'Outline the difference between luminosity and apparent brightness.',
              marks: 2, lines: 4,
              scheme: ['Luminosity is the total power the star emits; it does not depend on the observer (1)', 'Apparent brightness is the power received per unit area at the observer, which depends on the distance (1)']
            },
            {
              part: 'A second star has 4 times the luminosity of this star but the same apparent brightness at the Earth. Determine its distance from the Earth.',
              marks: 2, lines: 3,
              scheme: ['\\(d = \\sqrt{\\dfrac{L}{4\\pi b}}\\), so \\(d \\propto \\sqrt{L}\\): twice as far (1)', '\\(d\\) = **\\(1.6 \\times 10^{17}\\)~m** (1)']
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
          text: 'A small black sphere of radius \\(r\\) is in space at the same distance from the Sun as the Earth. The intensity of sunlight there is \\(S\\) = \\(1.36 \\times 10^{3}\\)~W~m^{-2}. The sphere conducts well, so its whole surface is at the same temperature \\(T\\).',
          body: [
            {
              part: 'Explain why the sphere absorbs a power \\(S \\pi r^{2}\\) but emits a power \\(4\\pi r^{2} \\sigma T^{4}\\).',
              marks: 2, lines: 3,
              scheme: ['Sunlight arrives from one direction, so the sphere intercepts it over its cross-section, a disk of area \\(\\pi r^{2}\\) (1)', 'It emits from its whole surface, of area \\(4\\pi r^{2}\\) (1)']
            },
            {
              part: 'Determine the steady temperature of the sphere.',
              marks: 3, lines: 4,
              scheme: ['Steady: power absorbed = power emitted, \\(S \\pi r^{2} = \\sigma 4\\pi r^{2} T^{4}\\) (1)', '\\(T = \\left(\\dfrac{S}{4\\sigma}\\right)^{\\frac{1}{4}} = \\left(\\dfrac{1.36 \\times 10^{3}}{4 \\times (5.67 \\times 10^{-8})}\\right)^{\\frac{1}{4}}\\) (1); = **278~K** (1)']
            },
            {
              part: 'Determine the temperature of the same sphere at 1.52 times this distance from the Sun.',
              marks: 2, lines: 2,
              scheme: ['\\(S \\propto \\dfrac{1}{d^{2}}\\) and \\(T \\propto S^{\\frac{1}{4}}\\), so \\(T \\propto \\dfrac{1}{\\sqrt{d}}\\) (1)', '\\(T = \\dfrac{278}{\\sqrt{1.52}}\\) = **226~K** (1). Allow ecf.']
            },
            {
              part: 'A larger black sphere is put in place of the small one at the Earth’s distance. State and explain whether its temperature is different.',
              marks: 1, lines: 2,
              scheme: 'No: both powers are proportional to \\(r^{2}\\), so \\(r\\) cancels (1)'
            },
            {
              part: 'The Earth is not a black body and does not have the same temperature everywhere. Suggest one way in which each of these would change the result of (b).',
              marks: 2, lines: 3,
              scheme: ['Reflecting some sunlight means less is absorbed, so the temperature is lower (1)', 'A sphere hotter on the sunlit side emits more there, by \\(T^{4}\\), so it needs a lower average temperature to balance (1)']
            }
          ]
        },
        'break',
        {
          text: 'An astronomer studies a star at a distance of \\(3.0 \\times 10^{17}\\)~m. Its spectrum peaks at a wavelength of 720~nm, and its apparent brightness at the Earth is \\(2.0 \\times 10^{-9}\\)~W~m^{-2}. The radius of the Sun is \\(6.96 \\times 10^{8}\\)~m.',
          body: [
            {
              part: 'Determine the radius of the star, as a multiple of the radius of the Sun.',
              marks: 5, lines: 8,
              scheme: ['\\(\\lambda_{\\max} T = 2.9 \\times 10^{-3}\\), so \\(T = \\dfrac{2.9 \\times 10^{-3}}{720 \\times 10^{-9}}\\) = 4030~K (1)', '\\(b = \\dfrac{L}{4\\pi d^{2}}\\), so \\(L = 4\\pi d^{2} b = 4\\pi \\times (3.0 \\times 10^{17})^{2} \\times (2.0 \\times 10^{-9})\\) = \\(2.3 \\times 10^{27}\\)~W (1)', '\\(L = \\sigma 4\\pi R^{2} T^{4}\\), so \\(R = \\sqrt{\\dfrac{L}{4\\pi\\sigma T^{4}}}\\) (1)', '\\(R = \\sqrt{\\dfrac{2.26 \\times 10^{27}}{4\\pi \\times (5.67 \\times 10^{-8}) \\times 4030^{4}}}\\) = \\(3.5 \\times 10^{9}\\)~m (1)', '\\(\\dfrac{3.5 \\times 10^{9}}{6.96 \\times 10^{8}}\\) = **5.0** solar radii (1)']
            },
            {
              part: 'The peak wavelength is known only to within 5%. Determine the percentage uncertainty this gives in the radius.',
              marks: 2, lines: 3,
              scheme: ['\\(T \\propto \\dfrac{1}{\\lambda_{\\max}}\\) and \\(R \\propto \\dfrac{1}{T^{2}}\\), so \\(R \\propto \\lambda_{\\max}^{2}\\) (1)', 'Uncertainty in \\(R\\) about \\(2 \\times 5\\%\\) = **10%** (1)']
            },
            {
              part: 'Dust between the star and the Earth absorbs some of its light. State and explain the effect on the radius found in (a).',
              marks: 2, lines: 3,
              scheme: ['The measured brightness is too small, so the luminosity found is too small (1)', 'So the radius found is too small, since \\(R \\propto \\sqrt{L}\\) (1)']
            }
          ]
        }
      ]
    }
  ]
});
