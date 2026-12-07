// A.3 deck slides 20–35 (Parts 3 and 4): conservation of mechanical energy, graphs of energy in a fall, the speed
// after a drop, frictional and resistive forces and thermal energy, power and P = Fv, efficiency and Sankey diagrams,
// and the specific energy and energy density of fuels. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Energy conservation, power and efficiency',
  file: 'A.3 - Energy Conservation, Power and Efficiency',
  footer: 'Energy Conservation, Power and Efficiency, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~m~s^{-2}. Ignore air resistance unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'A pendulum bob is released from rest 0.20~m above the lowest point of its swing. What is its speed at the lowest point?',
          options: ['1.4~m~s^{-1}', '2.0~m~s^{-1}', '2.8~m~s^{-1}', '3.9~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\tfrac{1}{2}mv^{2} = mg\\Delta h\\): \\(v = \\sqrt{2 \\times 9.8 \\times 0.20}\\) = 2.0~m~s^{-1}.'
        },
        {
          text: 'A stone is dropped from rest. How does its kinetic energy vary with the distance fallen and with the time of fall?',
          optionHead: ['Against distance fallen', 'Against time'],
          options: [
            ['straight line', 'straight line'],
            ['straight line', 'steepening curve'],
            ['steepening curve', 'straight line'],
            ['flattening curve', 'steepening curve']
          ],
          answer: 'B',
          scheme: '\\(E_{\\mathrm{k}} = mgs\\), and \\(s = \\tfrac{1}{2}gt^{2}\\) gives \\(E_{\\mathrm{k}} = \\tfrac{1}{2}mg^{2}t^{2}\\).'
        },
        {
          text: 'A graph shows the gravitational potential energy of a body against its height above the ground. What does the gradient of the graph represent?',
          options: ['the mass of the body', 'the weight of the body', 'the acceleration of free fall', 'the kinetic energy of the body'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta E_{\\mathrm{p}} = mg\\Delta h\\): the gradient is \\(mg\\).'
        },
        'break',
        {
          text: 'Two identical carts are released from rest at the same height on two frictionless tracks, one steep and one gentle, that end at the same level. How do the speeds at the bottom and the times taken compare?',
          optionHead: ['Speed at the bottom', 'Time taken'],
          options: [
            ['the same', 'the same'],
            ['the same', 'different'],
            ['different', 'the same'],
            ['different', 'different']
          ],
          answer: 'B',
          scheme: 'The speed depends only on the drop in height; the gentle track is longer and takes more time.'
        },
        {
          text: 'A roller coaster car passes over the top of a hill 12~m high at 4.0~m~s^{-1}. Friction is negligible. What is its speed at the top of the next hill, 8.0~m high?',
          options: ['8.9~m~s^{-1}', '9.7~m~s^{-1}', '13~m~s^{-1}', '16~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\tfrac{1}{2}mv^{2} = \\tfrac{1}{2}mu^{2} + mg \\times 4.0\\), so \\(v = \\sqrt{4.0^{2} + 2 \\times 9.8 \\times 4.0}\\) = 9.7~m~s^{-1}. Energies add, not speeds.'
        },
        {
          text: 'A ball is thrown vertically upward at 15~m~s^{-1}. What is the greatest height it reaches above the point of release?',
          options: ['0.77~m', '5.7~m', '11~m', '23~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(mg\\Delta h = \\tfrac{1}{2}mu^{2}\\): \\(\\Delta h = \\dfrac{15^{2}}{2 \\times 9.8}\\) = 11~m.'
        },
        {
          text: 'A box of mass 3.0~kg slides 4.0~m along a level floor and slows from 5.0~m~s^{-1} to 3.0~m~s^{-1}. What is the average friction force on the box?',
          options: ['3.0~N', '6.0~N', '12~N', '24~N'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta E_{\\mathrm{k}} = \\tfrac{1}{2} \\times 3.0 \\times (3.0^{2} - 5.0^{2})\\) = −24~J; \\(\\dfrac{24}{4.0}\\) = 6.0~N.'
        },
        {
          text: 'In which situation is the mechanical energy of the body conserved?',
          options: [
            'a parachutist falling at terminal velocity',
            'a puck sliding to rest on a rough floor',
            'a ball in flight inside a vacuum chamber',
            'a car braking to a stop'
          ],
          answer: 'C',
          scheme: 'With no air, no resistive force acts on the ball.'
        },
        'break',
        {
          text: 'A parachutist falls at terminal velocity. Which describes the kinetic energy and the total mechanical energy of the parachutist?',
          optionHead: ['Kinetic energy', 'Mechanical energy'],
          options: [
            ['constant', 'decreases'],
            ['constant', 'constant'],
            ['increases', 'decreases'],
            ['decreases', 'decreases']
          ],
          answer: 'A',
          scheme: 'The speed is constant, while potential energy is lost to thermal energy of the air.'
        },
        {
          text: 'A student of mass 55~kg runs up a flight of stairs 4.0~m high in 5.0~s. What is the useful power developed by the student?',
          options: ['44~W', '430~W', '670~W', '2200~W'],
          columns: 2,
          answer: 'B',
          scheme: '\\(P = \\dfrac{\\Delta W}{\\Delta t} = \\dfrac{55 \\times 9.8 \\times 4.0}{5.0}\\) = 430~W.'
        },
        {
          text: 'Which is the watt in SI base units?',
          options: ['kg~m^{2}~s^{-3}', 'kg~m^{2}~s^{-2}', 'kg~m~s^{-3}', 'kg~m^{2}~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '1~W = 1~J~s^{-1}, and 1~J = 1~kg~m^{2}~s^{-2}.'
        },
        {
          text: 'A car moves at a steady 20~m~s^{-1}. The engine delivers a useful power of 24~kW. What is the total resistive force on the car?',
          options: ['1200~N', '2400~N', '12~000~N', '\\(4.8 \\times 10^{5}\\)~N'],
          columns: 2,
          answer: 'A',
          scheme: 'Steady speed, so the driving force equals the resistive force: \\(F = \\dfrac{P}{v} = \\dfrac{24\\,000}{20}\\) = 1200~N.'
        },
        {
          text: 'A crane lifts a load of mass 500~kg at a steady 0.40~m~s^{-1}. What is the useful output power of the crane?',
          options: ['200~W', '2.0~kW', '12~kW', '20~kW'],
          columns: 2,
          answer: 'B',
          scheme: '\\(P = Fv = mgv = 500 \\times 9.8 \\times 0.40\\) = 2.0~kW.'
        },
        'break',
        {
          text: 'A 2.0~kW heater is switched on for 3.0 hours. How much energy does it transfer?',
          options: ['\\(6.0 \\times 10^{3}\\)~J', '\\(2.2 \\times 10^{4}\\)~J', '\\(3.6 \\times 10^{5}\\)~J', '\\(2.2 \\times 10^{7}\\)~J'],
          columns: 2,
          answer: 'D',
          scheme: '6.0~kW~h, and 1~kW~h = \\(3.6 \\times 10^{6}\\)~J: \\(6.0 \\times (3.6 \\times 10^{6})\\) = \\(2.2 \\times 10^{7}\\)~J.'
        },
        {
          text: 'An electric motor has an input power of 800~W and an efficiency of 0.65. What power does it waste?',
          options: ['280~W', '520~W', '650~W', '1200~W'],
          columns: 2,
          answer: 'A',
          scheme: 'Useful output \\(0.65 \\times 800\\) = 520~W, so \\(800 - 520\\) = 280~W is wasted.'
        },
        {
          text: 'A generator of efficiency 0.80 drives a motor of efficiency 0.75. The motor delivers a useful power of 300~W. What is the input power to the generator?',
          options: ['180~W', '375~W', '400~W', '500~W'],
          columns: 2,
          answer: 'D',
          scheme: 'Overall efficiency \\(0.80 \\times 0.75\\) = 0.60: \\(P_{\\mathrm{input}} = \\dfrac{300}{0.60}\\) = 500~W.'
        },
        {
          text: 'The fuel tank of a car holds 0.050~m^{3} of gasoline. The energy density of gasoline is \\(3.4 \\times 10^{4}\\)~MJ~m^{-3}. How much energy can the fuel release?',
          options: ['\\(1.7 \\times 10^{3}\\)~J', '\\(1.7 \\times 10^{6}\\)~J', '\\(1.7 \\times 10^{9}\\)~J', '\\(6.8 \\times 10^{11}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\((3.4 \\times 10^{4}) \\times 0.050\\) = 1700~MJ = \\(1.7 \\times 10^{9}\\)~J.'
        },
        {
          text: 'Fuel X has a greater specific energy (the energy released per unit mass of fuel) than fuel Y, but a smaller energy density. Which statement is correct?',
          options: [
            'X has a smaller density than Y.',
            'X releases more energy per cubic meter than Y.',
            'Y releases more energy per kilogram than X.',
            'X has a greater density than Y.'
          ],
          answer: 'A',
          scheme: 'Energy density = specific energy \\(\\times\\) density, so the density of X must be smaller.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A skateboarder of mass 50~kg starts from rest at the rim of a half-pipe, 3.2~m above its lowest point. Model the half-pipe as frictionless and ignore air resistance.',
          body: [
            {
              part: 'Calculate the speed of the skateboarder at the lowest point.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta E_{\\mathrm{k}} + \\Delta E_{\\mathrm{p}} = 0\\): \\(\\tfrac{1}{2}mv^{2} = mg \\times 3.2\\) (1); \\(v = \\sqrt{2 \\times 9.8 \\times 3.2}\\) = **7.9~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the speed of the skateboarder at a point 1.5~m above the lowest point.',
              marks: 2, lines: 3,
              scheme: ['Drop from the rim 1.7~m (1); \\(v = \\sqrt{2 \\times 9.8 \\times 1.7}\\) = **5.8~m~s^{-1}** (1)']
            },
            {
              part: 'Explain why a heavier skateboarder reaches the same speeds.',
              marks: 1, lines: 2,
              scheme: 'Both the kinetic and the potential energy are proportional to the mass, so the mass cancels (1)'
            },
            {
              part: 'In fact the skateboarder rises only 2.9~m above the lowest point on the other side. Calculate the energy transferred to thermal energy, and state where it goes.',
              marks: 2, lines: 3,
              scheme: ['\\(mg\\Delta h = 50 \\times 9.8 \\times 0.30\\) = **150~J** (1)', 'To thermal energy of the wheels, the surface and the air (1)']
            },
            {
              part: 'Skilled skateboarders can rise higher than the rim. Explain how, in terms of energy.',
              marks: 1, lines: 2,
              scheme: 'They do work with their legs, by crouching and standing, so energy from their muscles adds to the mechanical energy (1)'
            }
          ]
        },
        'break',
        {
          text: 'A ball of mass 0.50~kg is dropped from rest from a height of 5.0~m above the ground. It reaches the ground 1.0~s later.',
          body: [
            {
              part: 'On the grid, draw graphs to show how the kinetic energy and the gravitational potential energy of the ball vary with the distance fallen. Take the potential energy at the ground as zero, and label each line.',
              marks: 3,
              scheme: ['Potential energy a straight line from 24.5~J at 0 to zero at 5.0~m (1)', 'Kinetic energy a straight line from zero to 24.5~J at 5.0~m (1)', 'Both labeled, crossing at 2.5~m and 12~J (1)']
            },
            {
              figure: 'graph', size: [110, 56],
              x: { min: 0, max: 5, major: 1, minor: 5, label: 'Distance fallen / m', decimals: 0 },
              y: { min: 0, max: 30, major: 5, minor: 5, label: 'Energy / J', decimals: 0 }
            },
            {
              part: 'Sketch a graph to show how the kinetic energy of the ball varies with time during the fall. Mark the values where the graph starts and ends.',
              marks: 2, box: { height: 40 },
              scheme: ['From zero at 0 to 24.5~J at 1.0~s (1)', 'A curve that starts flat and gets steeper (1)']
            },
            {
              part: 'Explain why the graph in (b) is not a straight line.',
              marks: 2, lines: 3,
              scheme: ['The ball speeds up, so it falls a greater distance in each equal time interval (1)', 'The kinetic energy gained equals \\(mg\\) times the distance fallen, so it grows with \\(t^{2}\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A rider of mass 60~kg starts from rest at the top of a water slide, 8.0~m above the bottom. The slide is 25~m long.',
          body: [
            {
              part: 'Calculate the speed of the rider at the bottom if there were no resistive forces.',
              marks: 2, lines: 3,
              scheme: ['\\(\\tfrac{1}{2}mv^{2} = mg\\Delta h\\) (1); \\(v = \\sqrt{2 \\times 9.8 \\times 8.0}\\) = **13~m~s^{-1}** (1)']
            },
            { p: 'In fact an average resistive force of 70~N acts on the rider along the slide.' },
            {
              part: 'Calculate the work done by the resistive force.',
              marks: 1, lines: 2,
              scheme: '\\(W = Fs\\cos\\theta = 70 \\times 25 \\times \\cos 180^{\\circ}\\) = **−1750~J** (1)'
            },
            {
              part: 'Determine the speed of the rider at the bottom of the slide.',
              marks: 3, lines: 4,
              scheme: ['Change in mechanical energy = work done by the resistive force: \\(\\tfrac{1}{2}mv^{2} - mg \\times 8.0 = -1750\\) (1)', '\\(\\tfrac{1}{2} \\times 60 \\times v^{2} = 4704 - 1750\\) = 2954~J (1)', '\\(v\\) = **9.9~m~s^{-1}** (1). Allow ecf from (b).']
            },
            {
              part: 'A rider of mass 90~kg meets the same average resistive force. Explain why this rider reaches the bottom at a greater speed.',
              marks: 2, lines: 4,
              scheme: ['The potential energy lost is proportional to the mass, but the work done against the resistive force is the same, 1750~J (1)', 'So a smaller fraction of the energy is lost: \\(\\tfrac{1}{2}v^{2} = g\\Delta h - \\dfrac{Fs}{m}\\) is larger (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A cyclist and bicycle have a total mass of 80~kg. On a level road the cyclist rides at a steady 8.0~m~s^{-1} against a total resistive force of 25~N.',
          body: [
            {
              part: 'Calculate the useful power output of the cyclist.',
              marks: 1, lines: 2,
              scheme: '\\(P = Fv = 25 \\times 8.0\\) = **200~W** (1)'
            },
            { p: 'The cyclist keeps the same power output and rides up a slope that rises 1.0~m for every 20~m traveled along the road. Assume the resistive force is still 25~N.' },
            {
              part: 'Show that the component of the weight along the slope is about 39~N.',
              marks: 1, lines: 2,
              scheme: '\\(mg\\sin\\theta = 80 \\times 9.8 \\times \\dfrac{1.0}{20}\\) = 39~N (1)'
            },
            {
              part: 'Determine the steady speed of the cyclist up the slope.',
              marks: 2, lines: 3,
              scheme: ['Driving force \\(39 + 25\\) = 64~N (1)', '\\(v = \\dfrac{P}{F} = \\dfrac{200}{64}\\) = **3.1~m~s^{-1}** (1). Allow ecf from (a).']
            },
            {
              part: 'Calculate the rate at which the cyclist gains gravitational potential energy on the slope.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{\\Delta E_{\\mathrm{p}}}{\\Delta t} = mg\\dfrac{\\Delta h}{\\Delta t} = 80 \\times 9.8 \\times \\dfrac{3.1}{20}\\) (1); = **120~W**, the rest of the 200~W does work against the resistive force (1)']
            },
            {
              part: 'On level ground the resistive force increases roughly with the square of the speed. Explain why the cyclist would need much more than twice the power to ride at twice the speed.',
              marks: 2, lines: 4,
              scheme: ['At twice the speed the resistive force is about four times as large (1)', '\\(P = Fv\\), so the power needed is about eight times as large (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a small hydroelectric scheme, 40~kg of water flows each second down a pipe through a height of 25~m to a turbine. The generator delivers an electrical power of 7.5~kW.',
          body: [
            {
              part: 'Calculate the gravitational potential energy lost by the water each second.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta E_{\\mathrm{p}} = mg\\Delta h = 40 \\times 9.8 \\times 25\\) (1); = **9800~J** each second (1)']
            },
            {
              part: 'Calculate the efficiency of the scheme.',
              marks: 1, lines: 2,
              scheme: '\\(\\eta = \\dfrac{P_{\\mathrm{output}}}{P_{\\mathrm{input}}} = \\dfrac{7500}{9800}\\) = **0.77** (1). Allow ecf from (a).'
            },
            {
              part: 'Calculate the power wasted, and suggest two forms that this energy takes.',
              marks: 2, lines: 3,
              scheme: ['\\(9800 - 7500\\) = **2300~W** (1)', 'Two of: thermal energy in the turbine, generator and pipe; sound; kinetic energy of the water leaving the turbine (1)']
            },
            {
              part: 'Draw a Sankey diagram for the scheme, to scale. State your scale.',
              marks: 3, box: { height: 62 },
              scheme: ['Input arrow labeled gravitational potential energy, 9800~W, with a stated scale (1)', 'Useful output labeled electrical, 7500~W, carrying straight on; wasted 2300~W peeling away, labeled (1)', 'Widths in proportion, and the output widths add up to the input width (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table shows the total resistive force \\(F\\) on a car at different steady speeds \\(v\\).',
          body: [
            { table: { head: ['\\(v\\) / m~s^{-1}', '0', '10', '20', '30', '40'], rows: [['\\(F\\) / N', '0', '160', '460', '960', '1660'], ['\\(P\\) / kW', '0', '', '', '', '']] } },
            {
              part: 'Complete the table to show the power needed to drive the car at each steady speed.',
              marks: 2,
              scheme: ['\\(P = Fv\\) (1)', '1.6, 9.2, 28.8, 66.4 (1)']
            },
            {
              part: 'On the grid, plot a graph of \\(P\\) against \\(v\\) and draw a smooth curve through the points.',
              marks: 2,
              scheme: ['Points plotted correctly (1)', 'A smooth curve, getting steeper (1)']
            },
            {
              figure: 'graph', size: [110, 56],
              x: { min: 0, max: 40, major: 10, minor: 5, label: '*v* / m~s^{-1}', decimals: 0 },
              y: { min: 0, max: 70, major: 10, minor: 5, label: '*P* / kW', decimals: 0 }
            },
            {
              part: 'The greatest useful power of the engine is 45~kW. Use your graph to find the top speed of the car.',
              marks: 1, lines: 1,
              scheme: '**35~m~s^{-1}** (accept 34 to 36) (1)'
            },
            {
              part: 'At top speed the engine has an efficiency of 0.30. The specific energy of gasoline is 46~MJ~kg^{-1}. Determine the mass of gasoline burned each second.',
              marks: 2, lines: 3,
              scheme: ['\\(P_{\\mathrm{input}} = \\dfrac{P_{\\mathrm{output}}}{\\eta} = \\dfrac{45}{0.30}\\) = 150~kW (1)', '\\(\\dfrac{150 \\times 10^{3}}{46 \\times 10^{6}}\\) = **\\(3.3 \\times 10^{-3}\\)~kg~s^{-1}** (1)']
            },
            {
              part: 'Calculate the mass of gasoline burned for each kilometer at top speed.',
              marks: 1, lines: 2,
              scheme: '1~km takes \\(\\dfrac{1000}{35}\\) = 28.6~s: \\((3.26 \\times 10^{-3}) \\times 28.6\\) = **0.093~kg** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A city bus needs \\(3.6 \\times 10^{9}\\)~J of useful energy at its wheels each day. The bus can be powered either by a diesel engine, with an efficiency of 0.35, or by batteries and an electric motor, with an overall efficiency of 0.90. The table gives the specific energy, the energy released per unit mass, and the energy density of diesel and of the batteries.',
          body: [
            { table: { head: ['', 'Specific energy / MJ~kg^{-1}', 'Energy density / MJ~m^{-3}'], rows: [['Diesel', '45', '\\(3.8 \\times 10^{4}\\)'], ['Batteries', '0.90', '\\(2.5 \\times 10^{3}\\)']] } },
            {
              part: 'State what is meant by energy density.',
              marks: 1, lines: 2,
              scheme: 'The energy released per unit volume (1)'
            },
            {
              part: 'Determine the mass of diesel the bus burns each day.',
              marks: 2, lines: 3,
              scheme: ['Energy input \\(\\dfrac{3.6 \\times 10^{9}}{0.35}\\) = \\(1.03 \\times 10^{10}\\)~J (1)', '\\(\\dfrac{1.03 \\times 10^{10}}{45 \\times 10^{6}}\\) = **230~kg** (1)']
            },
            {
              part: 'Determine the mass of batteries needed to power the bus for a day.',
              marks: 2, lines: 3,
              scheme: ['Energy stored \\(\\dfrac{3.6 \\times 10^{9}}{0.90}\\) = \\(4.0 \\times 10^{9}\\)~J (1)', '\\(\\dfrac{4.0 \\times 10^{9}}{0.90 \\times 10^{6}}\\) = **\\(4.4 \\times 10^{3}\\)~kg** (1)']
            },
            {
              part: 'Calculate the volume of these batteries.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{4.0 \\times 10^{9}}{2.5 \\times 10^{9}}\\) = **1.6~m^{3}** (1). Allow ecf from (c).'
            },
            {
              part: 'Use the data to explain why batteries are much less suited to powering long-distance aircraft than city buses.',
              marks: 2, lines: 3,
              scheme: ['The specific energy of batteries is about 50 times smaller than that of diesel, so the same energy needs far more mass (1)', 'An aircraft must lift all its fuel or batteries, so mass matters most; a bus can carry the extra mass (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student measures the efficiency of a small electric motor. The motor lifts a mass of 0.20~kg at a steady speed through a height of 0.80~m. A joulemeter measures the electrical energy supplied to the motor, and the student times each lift.',
          body: [
            { table: { head: ['Trial', '1', '2', '3'], rows: [['Energy supplied / J', '3.1', '3.3', '3.0'], ['Time / s', '2.6', '2.4', '2.5']] } },
            {
              part: 'Calculate the useful energy output of the motor in each lift.',
              marks: 1, lines: 2,
              scheme: '\\(\\Delta E_{\\mathrm{p}} = mg\\Delta h = 0.20 \\times 9.8 \\times 0.80\\) = **1.6~J** (1)'
            },
            {
              part: 'Determine the efficiency of the motor, using the mean of the trials.',
              marks: 2, lines: 3,
              scheme: ['Mean energy supplied 3.13~J (1)', '\\(\\eta = \\dfrac{1.57}{3.13}\\) = **0.50** (1). Allow ecf from (a).']
            },
            {
              part: 'Calculate the mean useful power output of the motor.',
              marks: 1, lines: 2,
              scheme: '\\(P = \\dfrac{1.57}{2.5}\\) = **0.63~W** (1)'
            },
            {
              part: 'Explain why the mass should move at a steady speed while the energy is measured.',
              marks: 2, lines: 4,
              scheme: ['Then the lifting force equals the weight, and all the useful energy becomes gravitational potential energy (1)', 'If the mass speeds up, some energy becomes kinetic energy, and \\(mg\\Delta h\\) is no longer the whole useful output (1)']
            },
            {
              part: 'State one way in which energy is wasted in the motor.',
              marks: 1, lines: 2,
              scheme: 'Thermal energy from friction in the bearings or from the resistance of the coils; or sound (1)'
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
          text: 'In a pumped-storage power station, water is pumped up to a reservoir at night and released through turbines in the day. The upper reservoir holds \\(6.0 \\times 10^{9}\\)~kg of water, 500~m above the turbines. The turbines and generators have an efficiency of 0.85, and the pumps have an efficiency of 0.80.',
          body: [
            {
              part: 'Calculate the gravitational potential energy of the water in the full reservoir, relative to the turbines.',
              marks: 2, lines: 2,
              scheme: ['\\(\\Delta E_{\\mathrm{p}} = mg\\Delta h = (6.0 \\times 10^{9}) \\times 9.8 \\times 500\\) (1); = **\\(2.9 \\times 10^{13}\\)~J** (1)']
            },
            {
              part: 'The reservoir empties in 6.0 hours. Determine the average electrical power output.',
              marks: 2, lines: 2,
              scheme: ['Electrical energy \\(0.85 \\times (2.94 \\times 10^{13})\\) = \\(2.5 \\times 10^{13}\\)~J (1)', '\\(P = \\dfrac{2.5 \\times 10^{13}}{6.0 \\times 3600}\\) = **\\(1.2 \\times 10^{9}\\)~W** (1). Allow ecf from (a).']
            },
            {
              part: 'Determine the fraction of the electrical energy used for pumping that the station returns, and suggest why the station is still worth building.',
              marks: 2, lines: 3,
              scheme: ['\\(0.80 \\times 0.85\\) = **0.68** (1)', 'It stores energy when demand is low and supplies it quickly when demand is high (1)']
            },
            {
              part: 'Calculate the energy stored per kilogram of water, and compare it with the specific energy of coal, 30~MJ~kg^{-1}.',
              marks: 2, lines: 2,
              scheme: ['\\(g\\Delta h = 9.8 \\times 500\\) = 4900~J~kg^{-1} (1)', 'About 6000 times less than coal, so a huge mass of water is needed (1)']
            },
            {
              part: 'The water level in the upper reservoir falls by 30~m as it empties. Explain why your answer to (a) is too large, and estimate a better value.',
              marks: 2, lines: 3,
              scheme: ['Not all the water falls 500~m: the average height of the water above the turbines is about 485~m (1)', '\\((6.0 \\times 10^{9}) \\times 9.8 \\times 485\\) = **\\(2.85 \\times 10^{13}\\)~J**, 3% less (1)']
            }
          ]
        },
        'break',
        {
          text: 'An elevator car of mass 1200~kg is joined by a cable over a pulley at the top of the shaft to a counterweight of mass 1500~kg. A motor turns the pulley. The car carries passengers of total mass 450~kg up 30~m in 20~s at a steady speed. Ignore friction.',
          body: [
            {
              part: 'Determine the useful output power of the motor.',
              marks: 3, lines: 4,
              scheme: ['The car and passengers gain \\(1650 \\times 9.8 \\times 30\\) J while the counterweight loses \\(1500 \\times 9.8 \\times 30\\) J (1)', 'Net gain in potential energy \\(150 \\times 9.8 \\times 30\\) = 44~kJ (1)', '\\(P = \\dfrac{44\\,100}{20}\\) = **\\(2.2 \\times 10^{3}\\)~W** (1)']
            },
            {
              part: 'Calculate the useful output power that would be needed with no counterweight.',
              marks: 1, lines: 2,
              scheme: '\\(P = mgv = 1650 \\times 9.8 \\times 1.5\\) = **24~kW** (1)'
            },
            {
              part: 'The motor has an efficiency of 0.70. Calculate its input power during the lift in (a).',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{2205}{0.70}\\) = **3.2~kW** (1). Allow ecf from (a).'
            },
            {
              part: 'The empty car then rises 30~m at the same steady speed. Explain what the motor must now do, in terms of energy.',
              marks: 2, lines: 3,
              scheme: ['The counterweight is 300~kg heavier than the empty car, so the system loses potential energy, \\(300 \\times 9.8 \\times 30\\) = 88~kJ (1)', 'The motor must do negative work, braking the system; this energy could be recovered as electrical energy (1)']
            },
            {
              part: 'The elevator can carry up to 600~kg, so the counterweight equals the mass of the car plus half the greatest load. Suggest why it is chosen this way.',
              marks: 2, lines: 3,
              scheme: ['The greatest difference between the two sides is then half the greatest load, whether the car is full or empty (1)', 'So the greatest power the motor must supply or absorb is as small as possible (1)']
            }
          ]
        }
      ]
    }
  ]
});
