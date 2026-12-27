// A.2 deck slides 51–64 (Part 5): angular velocity and period, why uniform circular motion is accelerated,
// centripetal acceleration and force, what provides the force, a car on a level bend, the conical pendulum and
// the top and bottom of a vertical circle. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Circular motion',
  file: 'A.2 - Circular Motion',
  footer: 'Circular Motion, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~m~s^{-2}.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'What is the unit of angular velocity?',
          options: ['rad~s^{-1}', 'rad~s', 'm~rad~s^{-1}', 'rad~s^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\omega\\) is the angle turned, in radians, per second.'
        },
        {
          text: 'A wheel turns at 300 revolutions per minute. What is its angular velocity?',
          options: ['5.0~rad~s^{-1}', '31~rad~s^{-1}', '300~rad~s^{-1}', '1900~rad~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '5.0 revolutions per second: \\(\\omega = 2\\pi \\times 5.0\\) = 31~rad~s^{-1}.'
        },
        {
          text: 'A disk of radius 0.40~m rotates with an angular velocity of 15~rad~s^{-1}. What is the speed of a point on its rim?',
          options: ['0.027~m~s^{-1}', '6.0~m~s^{-1}', '38~m~s^{-1}', '90~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(v = \\omega r = 15 \\times 0.40\\) = 6.0~m~s^{-1}.'
        },
        {
          text: 'A body moves in a circle at constant speed. Which quantity is constant?',
          options: ['velocity', 'speed', 'acceleration', 'momentum'],
          columns: 2,
          answer: 'B',
          scheme: 'The others are vectors whose direction keeps changing.'
        },
        'break',
        {
          text: 'A body moves in a circle at constant speed. What is the angle between its velocity and its acceleration?',
          options: ['0°', '45°', '90°', '180°'],
          columns: 2,
          answer: 'C',
          scheme: 'The velocity is along the tangent and the acceleration is toward the center.'
        },
        {
          text: 'A passenger in a car turning left at constant speed seems to be pressed against the right-hand door. Which statement is correct?',
          options: [
            'An outward force acts on the passenger, away from the center of the bend.',
            'The door pushes the passenger toward the center of the bend.',
            'No horizontal force acts on the passenger.',
            'The door pushes the passenger along the direction of motion.'
          ],
          answer: 'B',
          scheme: 'The door provides the centripetal force.'
        },
        {
          text: 'Points P and Q are on a rotating turntable. P is 0.10~m from the axis and Q is 0.20~m from the axis. What is \\(\\dfrac{\\text{centripetal acceleration of Q}}{\\text{centripetal acceleration of P}}\\)?',
          options: ['\\(\\dfrac{1}{2}\\)', '1', '2', '4'],
          columns: 2,
          answer: 'C',
          scheme: 'Same \\(\\omega\\), and \\(a = \\omega^{2} r\\), so twice the radius gives twice the acceleration.'
        },
        {
          text: 'A car takes a bend of fixed radius. Its speed is doubled. By what factor does the centripetal force on the car change?',
          options: ['\\(\\dfrac{1}{2}\\)', '2', '4', '8'],
          columns: 2,
          answer: 'C',
          scheme: '\\(F = \\dfrac{mv^{2}}{r}\\): doubling \\(v\\) multiplies \\(F\\) by 4.'
        },
        {
          text: 'A runner keeps the same speed but runs round a bend of twice the radius. By what factor does the centripetal force on the runner change?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F = \\dfrac{mv^{2}}{r}\\): doubling \\(r\\) halves \\(F\\).'
        },
        'break',
        {
          text: 'A car of mass 1200~kg moves at 15~m~s^{-1} round a level bend of radius 60~m. What is the centripetal force on the car?',
          options: ['300~N', '4500~N', '18~000~N', '270~000~N'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F = \\dfrac{mv^{2}}{r} = \\dfrac{1200 \\times 15^{2}}{60}\\) = 4500~N.'
        },
        {
          text: 'Clothes spin in a drum that rotates about a vertical axis. The clothes press against the side wall of the drum. Which force provides the centripetal force on the clothes?',
          options: ['the weight of the clothes', 'the friction from the wall of the drum', 'the normal force from the wall of the drum', 'the air resistance on the clothes'],
          columns: 2,
          answer: 'C',
          scheme: 'The wall pushes the clothes inward, toward the axis.'
        },
        {
          text: 'A puck on frictionless ice is tied to a fixed peg by a string and moves in a circle at constant speed. Which describes the resultant force on the puck?',
          options: ['zero', 'toward the peg', 'along the direction of motion', 'away from the peg'],
          columns: 2,
          answer: 'B',
          scheme: 'The tension is the resultant force: it points to the center.'
        },
        {
          text: 'A ball on a string moves in a horizontal circle of radius 0.50~m at 1.4~m~s^{-1}, with the string sloping down from its support. What is the angle between the string and the vertical?',
          options: ['16°', '22°', '68°', '74°'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\tan\\theta = \\frac{v^{2}}{rg} = \\frac{1.4^{2}}{0.50 \\times 9.8}\\) = 0.40, so \\(\\theta\\) = 22°.'
        },
        'break',
        {
          text: 'A ball of mass \\(m\\) on a string of length \\(r\\) moves in a vertical circle. At the top of the circle its speed is \\(v\\). What is the tension in the string at the top?',
          options: ['\\(\\dfrac{mv^{2}}{r} - mg\\)', '\\(\\dfrac{mv^{2}}{r} + mg\\)', '\\(mg - \\dfrac{mv^{2}}{r}\\)', '\\(\\dfrac{mv^{2}}{r}\\)'],
          columns: 2,
          answer: 'A',
          scheme: 'At the top \\(T + mg = \\dfrac{mv^{2}}{r}\\): the weight helps to provide the centripetal force.'
        },
        {
          text: 'A ball on a string of length 0.90~m moves in a vertical circle. What is the least speed at the top of the circle for the string to stay taut?',
          options: ['0', '2.1~m~s^{-1}', '3.0~m~s^{-1}', '8.8~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: 'Tension zero: \\(mg = \\dfrac{mv^{2}}{r}\\), so \\(v = \\sqrt{gr} = \\sqrt{9.8 \\times 0.90}\\) = 3.0~m~s^{-1}.'
        },
        {
          text: 'A loaded truck and an empty truck, with the same tires, take the same level bend. Which statement about the greatest speed at which each can take the bend without skidding is correct?',
          options: [
            'The loaded truck can go faster.',
            'The empty truck can go faster.',
            'Both have the same greatest speed.',
            'It depends on the speed of the trucks.'
          ],
          answer: 'C',
          scheme: '\\(\\mu_{\\mathrm{s}} mg = \\dfrac{mv^{2}}{r}\\): the mass cancels.'
        },
        {
          text: 'The Earth turns once on its axis in 24 hours. What is its angular velocity?',
          options: ['\\(7.3 \\times 10^{-5}\\)~rad~s^{-1}', '\\(4.4 \\times 10^{-3}\\)~rad~s^{-1}', '0.26~rad~s^{-1}', '0.042~rad~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\omega = \\frac{2\\pi}{T} = \\frac{2\\pi}{24 \\times 3600}\\) = \\(7.3 \\times 10^{-5}\\)~rad~s^{-1}.'
        },
        {
          text: 'The tip of a fan blade is 0.20~m from the axis. Its centripetal acceleration is 80~m~s^{-2}. What is the period of the fan?',
          options: ['0.050~s', '0.31~s', '3.2~s', '20~s'],
          columns: 2,
          answer: 'B',
          scheme: '\\(a = \\frac{4\\pi^{2} r}{T^{2}}\\), so \\(T = 2\\pi\\sqrt{\\frac{0.20}{80}}\\) = 0.31~s.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The drum of a washing machine has a radius of 0.25~m. In the spin cycle it turns at 1200 revolutions per minute.',
          body: [
            {
              part: 'Show that the angular velocity of the drum is about 130~rad~s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{1200}{60}\\) = 20 revolutions per second (1); \\(\\omega = 2\\pi \\times 20\\) = 126~rad~s^{-1} (1)']
            },
            {
              part: 'Calculate the speed of a sock pressed against the wall of the drum.',
              marks: 1, lines: 2,
              scheme: '\\(v = \\omega r = 126 \\times 0.25\\) = **31~m~s^{-1}** (1)'
            },
            {
              part: 'Calculate the centripetal acceleration of the sock, and compare it with \\(g\\).',
              marks: 3, lines: 4,
              scheme: ['\\(a = \\omega^{2} r = 126^{2} \\times 0.25\\) (1); = **\\(3.9 \\times 10^{3}\\)~m~s^{-2}** (1). Accept \\(4.0 \\times 10^{3}\\)~m~s^{-2}.', 'About 400 times \\(g\\) (1). Allow ecf.']
            },
            {
              part: 'The wall of the drum has small holes in it. Explain how the spinning removes water from the clothes.',
              marks: 2, lines: 4,
              scheme: ['The wall pushes the clothes inward and provides their centripetal force (1)', 'Where there is a hole, nothing pushes the water inward, so it carries on in a straight line along the tangent, out through the hole (1)']
            }
          ]
        },
        'break',
        {
          text: 'A puck of mass 0.050~kg on a frictionless horizontal surface is tied by a string to a fixed peg O. It moves in a circle of radius 0.60~m, as seen from above, and makes one revolution every 0.40~s.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="62mm" viewBox="0 0 70 62"><circle cx="32" cy="30" r="24" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="32" cy="30" r="1" fill="#1b1b1b"/><text x="28" y="34.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">O</text><line x1="32" y1="30" x2="56" y2="30" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="56" cy="30" r="1.8" fill="#1b1b1b"/><text x="59" y="33.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><line x1="56" y1="26" x2="56" y2="14" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="54.6,16.4 56,14 57.4,16.4" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="58" y="18" font-size="2.8" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">motion</text><text x="69" y="60" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">View from above</text></svg>' },
            {
              part: 'The puck moves at constant speed. Explain why it is accelerating.',
              marks: 2, lines: 3,
              scheme: ['The direction of motion, and so the velocity, keeps changing (1)', 'A change of velocity is an acceleration; it is toward the center (1)']
            },
            {
              part: 'Determine the tension in the string.',
              marks: 2, lines: 3,
              scheme: ['\\(F = \\dfrac{4\\pi^{2} m r}{T^{2}} = \\dfrac{4\\pi^{2} \\times 0.050 \\times 0.60}{0.40^{2}}\\) (1); = **7.4~N** (1)']
            },
            {
              part: 'The string breaks when the puck is at P. Draw, on the diagram, the path of the puck after the string breaks.',
              marks: 1,
              scheme: 'A straight line from P along the tangent, in the direction of motion (1)'
            },
            {
              part: 'A student says that the puck flies outward when the string breaks, because a centrifugal force acts on it. Explain why the student is wrong.',
              marks: 2, lines: 4,
              scheme: ['No outward force acts: the only horizontal force was the tension, toward O (1)', 'With no resultant force the puck moves in a straight line at constant speed, along the tangent (1)']
            }
          ]
        },
        'break',
        {
          text: 'A car of mass 1100~kg drives around a level traffic circle of radius 25~m at constant speed. The coefficient of static friction between the tires and the dry road is 0.60.',
          body: [
            {
              part: 'State what provides the centripetal force on the car, and its direction.',
              marks: 1, lines: 2,
              scheme: 'Static friction between the tires and the road, toward the center of the circle (1)'
            },
            {
              part: 'Determine the greatest speed at which the car can drive around the traffic circle without skidding.',
              marks: 3, lines: 4,
              scheme: ['Greatest friction \\(\\mu_{\\mathrm{s}} F_{\\mathrm{N}} = \\mu_{\\mathrm{s}} mg\\) (1)', '\\(\\dfrac{mv^{2}}{r} = \\mu_{\\mathrm{s}} mg\\), so \\(v = \\sqrt{\\mu_{\\mathrm{s}} g r} = \\sqrt{0.60 \\times 9.8 \\times 25}\\) (1); = **12~m~s^{-1}** (1)']
            },
            {
              part: 'On a wet day the coefficient of static friction is 0.30. Calculate the greatest speed now.',
              marks: 1, lines: 2,
              scheme: '\\(\\sqrt{0.30 \\times 9.8 \\times 25}\\) = **8.6~m~s^{-1}** (1)'
            },
            {
              part: 'Explain why the greatest speed does not depend on the mass of the car.',
              marks: 2, lines: 3,
              scheme: ['The greatest friction is proportional to the mass (1)', 'And so is the centripetal force needed, so the mass cancels (1)']
            },
            {
              part: 'On the dry road the car enters the traffic circle at 14~m~s^{-1}. Describe and explain what happens.',
              marks: 2, lines: 4,
              scheme: ['Force needed \\(\\dfrac{1100 \\times 14^{2}}{25}\\) = 8600~N is more than the greatest friction 6500~N (1)', 'The car skids: it moves in a wider curve, toward the outside of the traffic circle (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A ball of mass 0.15~kg hangs from a string of length 0.80~m. The ball moves in a horizontal circle at constant speed, with the string at 30° to the vertical.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="46.4mm" viewBox="0 0 80 58"><line x1="22" y1="4" x2="58" y2="4" stroke="#1b1b1b" stroke-width="0.5"/><line x1="40" y1="4" x2="40" y2="52" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><ellipse cx="40" cy="44" rx="23" ry="6" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><line x1="40" y1="4" x2="63" y2="44" stroke="#1b1b1b" stroke-width="0.4"/><circle cx="63" cy="44" r="2.2" fill="#1b1b1b"/><path d="M40,14 A10,10 0 0,0 45,12.7" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="42" y="19" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">30°</text><text x="54" y="22" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.80 m</text></svg>' },
            {
              part: 'Draw and label, on the diagram, the forces acting on the ball.',
              marks: 2,
              scheme: 'Tension along the string toward the support (1); weight vertically down from the ball (1). No outward force.'
            },
            {
              part: 'Show that the radius of the circle is 0.40~m.',
              marks: 1, lines: 2,
              scheme: '\\(r = 0.80 \\sin 30^{\\circ}\\) = 0.40~m (1)'
            },
            {
              part: 'Calculate the tension in the string.',
              marks: 2, lines: 2,
              scheme: ['Vertically \\(T\\cos\\theta = mg\\) (1); \\(T = \\dfrac{0.15 \\times 9.8}{\\cos 30^{\\circ}}\\) = **1.7~N** (1)']
            },
            {
              part: 'Determine the speed of the ball.',
              marks: 2, lines: 2,
              scheme: ['\\(\\tan\\theta = \\dfrac{v^{2}}{rg}\\) (1); \\(v = \\sqrt{0.40 \\times 9.8 \\times \\tan 30^{\\circ}}\\) = **1.5~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the time for one revolution.',
              marks: 1, lines: 2,
              scheme: '\\(T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi \\times 0.40}{1.5}\\) = **1.7~s** (1). Allow ecf.'
            },
            {
              part: 'Explain why the string can never be horizontal, however fast the ball moves.',
              marks: 2, lines: 3,
              scheme: ['The ball has no vertical acceleration, so an upward force must balance its weight (1)', 'Only the vertical component of the tension can do this, and a horizontal string has none (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a fairground rotor, riders stand against the inside wall of a vertical cylinder of radius 2.5~m. The cylinder spins about its vertical axis, and the floor is then lowered. The riders stay pinned to the wall. The coefficient of static friction between a rider and the wall is 0.40.',
          body: [
            {
              part: 'State which force provides the centripetal force on a rider.',
              marks: 1, lines: 2,
              scheme: 'The normal force of the wall on the rider, toward the axis (1)'
            },
            {
              part: 'Explain why a rider does not slide down the wall when the rotor spins fast enough.',
              marks: 2, lines: 4,
              scheme: ['Friction from the wall acts upward and balances the weight (1)', 'The greatest friction \\(\\mu_{\\mathrm{s}} F_{\\mathrm{N}}\\) grows as the normal force grows, which needs a larger \\(\\omega\\) (1)']
            },
            {
              part: 'Show that the least angular velocity for which the riders do not slide is about 3.1~rad~s^{-1}.',
              marks: 3, lines: 5,
              scheme: ['\\(F_{\\mathrm{N}} = m\\omega^{2} r\\) and \\(\\mu_{\\mathrm{s}} F_{\\mathrm{N}} = mg\\) (1)', '\\(\\omega = \\sqrt{\\dfrac{g}{\\mu_{\\mathrm{s}} r}}\\) (1); \\(\\sqrt{\\dfrac{9.8}{0.40 \\times 2.5}}\\) = 3.1~rad~s^{-1} (1)']
            },
            {
              part: 'Calculate the period of the rotor at this angular velocity.',
              marks: 1, lines: 2,
              scheme: '\\(T = \\dfrac{2\\pi}{\\omega} = \\dfrac{2\\pi}{3.13}\\) = **2.0~s** (1)'
            },
            {
              part: 'State and explain whether a heavier rider is safe at this angular velocity.',
              marks: 1, lines: 2,
              scheme: 'Yes: the mass cancels, so the least \\(\\omega\\) is the same for every rider (1)'
            }
          ]
        },
        'break',
        {
          text: 'A bucket containing 1.2~kg of water is swung in a vertical circle of radius 0.95~m. The water stays in the bucket all the way round.',
          body: [
            {
              part: 'Explain why the water does not fall out at the top of the circle, provided the bucket moves fast enough.',
              marks: 2, lines: 4,
              scheme: ['At the top the water needs a downward centripetal force, \\(\\dfrac{mv^{2}}{r}\\) (1)', 'If this is at least its weight, the weight alone cannot pull the water out of the circle: the base of the bucket pushes down to supply the rest (1)']
            },
            {
              part: 'Calculate the least speed of the bucket at the top for the water to stay in.',
              marks: 2, lines: 3,
              scheme: ['\\(mg = \\dfrac{mv^{2}}{r}\\), so \\(v = \\sqrt{gr}\\) (1); \\(\\sqrt{9.8 \\times 0.95}\\) = **3.1~m~s^{-1}** (1)']
            },
            {
              part: 'At the bottom of the circle the bucket moves at 5.5~m~s^{-1}. Calculate the force of the bucket on the water there.',
              marks: 2, lines: 3,
              scheme: ['\\(F - mg = \\dfrac{mv^{2}}{r}\\) (1); \\(F = 1.2 \\times 9.8 + \\dfrac{1.2 \\times 5.5^{2}}{0.95}\\) = **50~N** upward (1)']
            },
            {
              part: 'At the top of the circle the bucket moves at 3.6~m~s^{-1}. Calculate the force of the bucket on the water there.',
              marks: 2, lines: 3,
              scheme: ['\\(F + mg = \\dfrac{mv^{2}}{r}\\) (1); \\(F = \\dfrac{1.2 \\times 3.6^{2}}{0.95} - 1.2 \\times 9.8\\) = **4.6~N** downward (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A roller coaster car runs through a dip, the bottom of a vertical circle of radius 12~m, at 15~m~s^{-1}. A passenger in the car has a mass of 60~kg.',
          body: [
            {
              part: 'Calculate the force of the seat on the passenger at the bottom of the dip.',
              marks: 2, lines: 3,
              scheme: ['\\(F - mg = \\dfrac{mv^{2}}{r}\\) (1); \\(F = 60 \\times 9.8 + \\dfrac{60 \\times 15^{2}}{12}\\) = **\\(1.7 \\times 10^{3}\\)~N** (1)']
            },
            {
              part: 'Calculate how many times greater this force is than the weight of the passenger.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{1713}{588}\\) = **2.9** (1). Allow ecf.'
            },
            { p: 'Later the car passes over a crest, the top of a vertical circle of radius 20~m.' },
            {
              part: 'Explain why the passenger presses on the seat with a force smaller than the passenger’s weight at the crest.',
              marks: 2, lines: 4,
              scheme: ['The resultant force must point down, toward the center of the circle (1)', 'So the upward force of the seat is less than the weight: \\(F = mg - \\dfrac{mv^{2}}{r}\\) (1)']
            },
            {
              part: 'Determine the greatest speed at which the car can pass over the crest without leaving the track. Assume it is not held on.',
              marks: 2, lines: 3,
              scheme: ['Force of track zero: \\(mg = \\dfrac{mv^{2}}{r}\\) (1); \\(v = \\sqrt{9.8 \\times 20}\\) = **14~m~s^{-1}** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student measures the centripetal force \\(F\\) on a mass moving in a horizontal circle of fixed radius \\(r\\) = 0.50~m, for different speeds \\(v\\). The graph shows \\(F\\) against \\(v^{2}\\), with a line of best fit.',
          body: [
            {
              figure: 'graph', size: [120, 66],
              x: { min: 0, max: 6, major: 1, minor: 5, label: '*v*^{2} / m^{2}~s^{-2}', decimals: 0 },
              y: { min: 0, max: 2.5, major: 0.5, minor: 5, label: '*F* / N', decimals: 1 },
              points: [[0.64, 0.27], [1.44, 0.56], [2.56, 1.05], [4.0, 1.58], [5.76, 2.33]],
              line: [[0, 0], [6, 2.4]]
            },
            {
              part: 'Explain why the graph is a straight line through the origin.',
              marks: 2, lines: 3,
              scheme: ['\\(F = \\dfrac{mv^{2}}{r}\\), with \\(m\\) and \\(r\\) constant (1)', 'So \\(F\\) is proportional to \\(v^{2}\\), with gradient \\(\\dfrac{m}{r}\\) (1)']
            },
            {
              part: 'Determine the mass from the graph.',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, \\(\\dfrac{2.4}{6.0}\\) = 0.40~kg~m^{-1} (1)', 'Gradient \\(= \\dfrac{m}{r}\\) (1); \\(m = 0.40 \\times 0.50\\) = **0.20~kg** (1)']
            },
            {
              part: 'The student measured the radius to the near edge of the mass, 1.0~cm short of its center. State and explain the effect on the value of the mass found in (b).',
              marks: 2, lines: 4,
              scheme: ['The true radius is 0.51~m, so the value of \\(r\\) used is too small (1)', 'The gradient is unchanged, so \\(m = \\text{gradient} \\times r\\) is too small, by about 2% (1)']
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
          text: 'A puck of mass 0.10~kg slides on a frictionless circular table of radius 0.50~m, 0.80~m above the floor. A string runs from the puck through a small hole at the center of the table to a hanging mass of 0.40~kg. The puck moves round the edge of the table in a circle of radius 0.50~m, and the hanging mass stays at rest.',
          body: [
            {
              part: 'Determine the speed of the puck.',
              marks: 3, lines: 4,
              scheme: ['The tension equals the weight of the hanging mass, \\(0.40 \\times 9.8\\) = 3.9~N (1)', '\\(T = \\dfrac{mv^{2}}{r}\\), so \\(v = \\sqrt{\\dfrac{3.92 \\times 0.50}{0.10}}\\) (1); = **4.4~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the time for one revolution.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{2\\pi \\times 0.50}{4.43}\\) = **0.71~s** (1). Allow ecf.'
            },
            {
              part: 'The string is cut. Determine the horizontal distance the puck travels from the edge of the table before it reaches the floor.',
              marks: 3, lines: 5,
              scheme: ['The puck leaves the edge along the tangent, horizontally at 4.4~m~s^{-1} (1)', 'Fall: \\(s = \\tfrac{1}{2}gt^{2}\\), \\(t = \\sqrt{\\dfrac{2 \\times 0.80}{9.8}}\\) = 0.40~s (1); distance \\(4.43 \\times 0.40\\) = **1.8~m** (1). Allow ecf from (a).']
            },
            {
              part: 'The hanging mass is doubled. Determine the speed the puck needs to keep moving in the same circle.',
              marks: 2, lines: 3,
              scheme: ['\\(v = \\sqrt{\\dfrac{Mgr}{m}}\\), so \\(v\\) increases by a factor of \\(\\sqrt{2}\\) (1); = **6.3~m~s^{-1}** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A stunt pilot of mass 70~kg flies a plane round a vertical loop of radius 400~m.',
          body: [
            {
              part: 'At the top of the loop the pilot feels weightless: the seat exerts no force. Determine the speed of the plane there.',
              marks: 3, lines: 4,
              scheme: ['Only the weight acts on the pilot, so it provides the centripetal force (1)', '\\(mg = \\dfrac{mv^{2}}{r}\\), \\(v = \\sqrt{gr} = \\sqrt{9.8 \\times 400}\\) (1); = **63~m~s^{-1}** (1)']
            },
            {
              part: 'The pilot can safely take a force from the seat of up to 5 times their weight. Determine the greatest speed at the bottom of the loop.',
              marks: 3, lines: 5,
              scheme: ['\\(F - mg = \\dfrac{mv^{2}}{r}\\), with \\(F = 5mg\\) (1)', '\\(\\dfrac{v^{2}}{r} = 4g\\), so \\(v = \\sqrt{4 \\times 9.8 \\times 400}\\) (1); = **130~m~s^{-1}** (1)']
            },
            {
              part: 'On another loop the plane moves at 90~m~s^{-1} at the top. Calculate the force of the seat on the pilot there, and state its direction.',
              marks: 2, lines: 4,
              scheme: ['\\(F + mg = \\dfrac{mv^{2}}{r}\\): \\(F = \\dfrac{70 \\times 90^{2}}{400} - 70 \\times 9.8\\) (1); = **730~N, downward**, toward the center (1)']
            },
            {
              part: 'State and explain whether the plane is in uniform circular motion during the loop, if the engine thrust balances air resistance.',
              marks: 1, lines: 3,
              scheme: 'No: gravity slows the plane as it climbs and speeds it up as it descends, so its speed is not constant (1)'
            }
          ]
        }
      ]
    }
  ]
});
