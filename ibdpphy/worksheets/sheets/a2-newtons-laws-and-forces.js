// A.2 deck slides 3–30 (Parts 1 and 2): forces as interactions, free-body diagrams, the resultant force,
// Newton's three laws, weight and the normal force, slopes, static and dynamic friction, tension, Hooke's law,
// buoyancy, viscous drag and terminal velocity, and field forces. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Newton’s laws and forces',
  file: 'A.2 - Newton’s Laws and Forces',
  footer: 'Newton’s Laws and Forces, DP Physics: Practice',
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
          text: 'Which of these is a field force?',
          options: ['the normal force', 'tension', 'weight', 'buoyancy'],
          columns: 2,
          answer: 'C',
          scheme: 'Weight is the gravitational force, which acts at a distance; the others are contact forces.'
        },
        {
          text: 'A book rests on a table. What is the third-law partner of the weight of the book?',
          options: [
            'the normal force of the table on the book',
            'the force of the book on the table',
            'the gravitational force of the book on the Earth',
            'the friction force of the table on the book'
          ],
          answer: 'C',
          scheme: 'The weight is the force of the Earth on the book, so its partner is the force of the book on the Earth.'
        },
        {
          text: 'A parachutist falls vertically at a constant velocity. Which statement is correct?',
          options: [
            'The resultant force on the parachutist is zero.',
            'The resultant force on the parachutist is downward and equal to the weight.',
            'The air resistance is greater than the weight.',
            'No forces act on the parachutist.'
          ],
          answer: 'A',
          scheme: 'Constant velocity, so by the first law the forces are balanced.'
        },
        {
          text: 'Two forces act on a body: 5.0~N to the east and 12~N to the north. What is the magnitude of the resultant force?',
          options: ['7.0~N', '13~N', '17~N', '60~N'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\sqrt{5.0^{2} + 12^{2}}\\) = 13~N.'
        },
        'break',
        {
          text: 'A car of mass 900~kg has a driving force of 2700~N. The resistive forces on it total 900~N. What is the acceleration of the car?',
          options: ['1.0~m~s^{-2}', '2.0~m~s^{-2}', '3.0~m~s^{-2}', '4.0~m~s^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F = ma\\): \\(a = \\dfrac{2700 - 900}{900}\\) = 2.0~m~s^{-2}.'
        },
        {
          text: 'A ball is thrown vertically upward. Air resistance is negligible. Which forces act on the ball while it is rising after it has left the hand?',
          options: [
            'its weight only',
            'its weight and an upward force from the throw',
            'an upward force from the throw only',
            'no forces'
          ],
          answer: 'A',
          scheme: 'Once released, nothing touches the ball: only the Earth pulls on it.'
        },
        {
          text: 'A person of mass 60~kg stands on bathroom scales in an elevator that is accelerating downward at 2.0~m~s^{-2}. What is the reading on the scales?',
          options: ['470~N', '590~N', '710~N', '120~N'],
          columns: 2,
          answer: 'A',
          scheme: 'Down positive: \\(mg - F_\\mathrm{N} = ma\\), so \\(F_\\mathrm{N} = 60 \\times (9.8 - 2.0)\\) = 470~N.'
        },
        {
          text: 'An elevator moves downward at a constant speed. How does the normal force of the floor on a passenger compare with the weight of the passenger?',
          options: ['It is greater.', 'It is equal.', 'It is smaller.', 'It is zero.'],
          columns: 2,
          answer: 'B',
          scheme: 'Constant velocity: no resultant force, whichever way the elevator moves.'
        },
        {
          text: 'A block of mass \\(m\\) rests without sliding on a rough slope at an angle \\(\\theta\\) to the horizontal. What is the magnitude of the friction force on the block?',
          options: ['\\(mg \\cos \\theta\\)', '\\(mg \\sin \\theta\\)', '\\(\\mu_\\mathrm{s} mg \\cos \\theta\\)', '\\(mg\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'At rest, friction balances the component of the weight down the slope; \\(\\mu_\\mathrm{s} F_\\mathrm{N}\\) is only its largest possible value.'
        },
        'break',
        {
          text: 'A crate of mass 20~kg rests on a level floor. The coefficients of friction are \\(\\mu_\\mathrm{s}\\) = 0.50 and \\(\\mu_\\mathrm{d}\\) = 0.35. A horizontal push of 80~N acts on the crate. What is the friction force on the crate?',
          options: ['0', '69~N', '80~N', '98~N'],
          columns: 2,
          answer: 'C',
          scheme: 'The most static friction is \\(0.50 \\times 20 \\times 9.8\\) = 98~N, more than the push, so the crate stays at rest and friction equals the push.'
        },
        {
          text: 'The push on the crate in question 10 is increased to 120~N. What is the acceleration of the crate?',
          options: ['1.1~m~s^{-2}', '2.6~m~s^{-2}', '4.1~m~s^{-2}', '6.0~m~s^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: 'It slides: \\(F_\\mathrm{f} = 0.35 \\times 196\\) = 68.6~N, so \\(a = \\dfrac{120 - 68.6}{20}\\) = 2.6~m~s^{-2}.'
        },
        {
          text: 'A spring extends by 4.0~cm when a force of 2.0~N stretches it. What is the spring constant?',
          options: ['0.020~N~m^{-1}', '0.50~N~m^{-1}', '50~N~m^{-1}', '500~N~m^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(k = \\dfrac{F}{x} = \\dfrac{2.0}{0.040}\\) = 50~N~m^{-1}.'
        },
        {
          text: 'A mass of 0.50~kg hangs at rest from a spring of spring constant 200~N~m^{-1}. What is the extension of the spring?',
          options: ['0.25~cm', '2.5~cm', '4.0~cm', '25~cm'],
          columns: 2,
          answer: 'B',
          scheme: '\\(kx = mg\\): \\(x = \\dfrac{0.50 \\times 9.8}{200}\\) = 0.025~m.'
        },
        {
          text: 'A solid block of volume \\((2.0 \\times 10^{-3})\\)~m^{3} is held completely under water of density 1000~kg~m^{-3}. What is the buoyancy force on the block?',
          options: ['0.020~N', '2.0~N', '20~N', '200~N'],
          columns: 2,
          answer: 'C',
          scheme: '\\(F_\\mathrm{b} = \\rho V g = 1000 \\times (2.0 \\times 10^{-3}) \\times 9.8\\) = 20~N.'
        },
        'break',
        {
          text: 'A body floats at rest with part of it above the surface of a liquid. Which statement is correct?',
          options: [
            'The buoyancy force is greater than the weight of the body.',
            'The buoyancy force is equal to the weight of the body.',
            'The density of the body is greater than the density of the liquid.',
            'The volume of liquid displaced equals the volume of the body.'
          ],
          answer: 'B',
          scheme: 'At rest, so the forces balance; only part of the body is under the surface.'
        },
        {
          text: 'A small sphere moves slowly at a constant speed through a fluid. The sphere is replaced by one of twice the radius, moving at the same speed through the same fluid. By what factor does the viscous drag change?',
          options: ['\\(\\tfrac{1}{2}\\)', '2', '4', '8'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F_\\mathrm{d} = 6 \\pi \\eta r v\\): the drag is proportional to the radius.'
        },
        {
          text: 'A sphere falls through oil at its terminal velocity. \\(F_\\mathrm{g}\\) is its weight, \\(F_\\mathrm{b}\\) the buoyancy force and \\(F_\\mathrm{d}\\) the viscous drag. Which equation is correct?',
          options: ['\\(F_\\mathrm{g} = F_\\mathrm{d}\\)', '\\(F_\\mathrm{g} + F_\\mathrm{b} = F_\\mathrm{d}\\)', '\\(F_\\mathrm{g} = F_\\mathrm{b} + F_\\mathrm{d}\\)', '\\(F_\\mathrm{b} = F_\\mathrm{g} + F_\\mathrm{d}\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'Weight down balances buoyancy and drag, which both act upward.'
        },
        {
          text: 'A sign of weight 40~N hangs at rest from two strings. Each string makes an angle of 30° with the horizontal. What is the tension in each string?',
          options: ['20~N', '23~N', '40~N', '80~N'],
          columns: 2,
          answer: 'C',
          scheme: 'Vertically: \\(2T \\sin 30^{\\circ} = 40\\), so \\(T\\) = 40~N.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A box of mass 15~kg is pulled at constant velocity along a rough horizontal floor by a rope. The rope makes an angle of 30° with the horizontal, and the tension in it is 60~N.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="38mm" viewBox="0 0 130 49"><line x1="5.00" y1="40.00" x2="125.00" y2="40.00" stroke="#1b1b1b" stroke-width="0.5"/><rect x="45" y="22" width="26" height="18" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><line x1="71.00" y1="24.00" x2="105.64" y2="4.00" stroke="#1b1b1b" stroke-width="0.4"/><line x1="71.00" y1="24.00" x2="93.00" y2="24.00" stroke="#1b1b1b" stroke-width="0.2"/><path d="M83,24 A12,12 0 0 0 81.39,18.00" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="85.0" y="21.8" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif">30°</text><text x="107.1" y="5.0" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif">rope</text></svg>' },
            {
              part: 'On the diagram, draw and label arrows to show the forces acting on the box. Draw each force where it acts.',
              marks: 3, lines: 0,
              scheme: ['Weight vertically down from the center of the box (1)', 'Normal force up and friction backward along the floor, both at the contact with the floor (1)', 'Tension along the rope, from where the rope is attached (1)']
            },
            {
              part: 'Determine the friction force on the box.',
              marks: 1, lines: 2,
              scheme: 'Constant velocity: \\(F_\\mathrm{f} = 60 \\cos 30^{\\circ}\\) = **52~N** (1)'
            },
            {
              part: 'Determine the normal force of the floor on the box.',
              marks: 2, lines: 3,
              scheme: ['Vertically: \\(F_\\mathrm{N} + 60 \\sin 30^{\\circ} = 15 \\times 9.8\\) (1); \\(F_\\mathrm{N}\\) = **117~N** (1)']
            },
            {
              part: 'Calculate the coefficient of dynamic friction between the box and the floor.',
              marks: 1, lines: 2,
              scheme: '\\(\\mu_\\mathrm{d} = \\dfrac{F_\\mathrm{f}}{F_\\mathrm{N}} = \\dfrac{52}{117}\\) = **0.44** (1). Allow ecf.'
            },
            {
              part: 'Explain why the normal force is less than the weight of the box.',
              marks: 2, lines: 3,
              scheme: 'The rope pulls partly upward, with a vertical component of 30~N (1); the vertical forces balance, so the floor needs to push up less than the weight (1)'
            }
          ]
        },
        'break',
        {
          text: 'A passenger of mass 75~kg stands on bathroom scales in an elevator. The graph shows how the velocity of the elevator varies with time as it travels upward between two floors.',
          body: [
            {
              figure: 'graph', size: [120, 52],
              x: { min: 0, max: 12, major: 1, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 4, major: 1, minor: 2, label: 'Velocity / m~s^{-1}', decimals: 0 },
              path: [[0, 0], [2, 3], [8, 3], [11, 0], [12, 0]]
            },
            {
              part: 'Calculate the reading on the scales during the first 2.0~s.',
              marks: 2, lines: 3,
              scheme: ['\\(a = \\dfrac{3.0}{2.0}\\) = 1.5~m~s^{-2}; \\(F_\\mathrm{N} - mg = ma\\) (1); \\(F_\\mathrm{N} = 75 \\times (9.8 + 1.5)\\) = **850~N** (1)']
            },
            {
              part: 'State the reading on the scales between 2.0~s and 8.0~s.',
              marks: 1, lines: 1,
              scheme: '\\(75 \\times 9.8\\) = **740~N** (1)'
            },
            {
              part: 'Calculate the reading on the scales between 8.0~s and 11~s.',
              marks: 2, lines: 3,
              scheme: '\\(a = \\dfrac{0 - 3.0}{3.0}\\) = −1.0~m~s^{-2} (1); \\(F_\\mathrm{N} = 75 \\times (9.8 - 1.0)\\) = **660~N** (1)'
            },
            {
              part: 'The passenger feels lighter between 8.0~s and 11~s. Explain why.',
              marks: 2, lines: 3,
              scheme: ['The passenger feels the normal force of the floor, not the weight (1)', 'The elevator slows, so the resultant force on the passenger is downward and the normal force is less than the weight (1)']
            }
          ]
        },
        'break',
        {
          text: 'Block A of mass 2.0~kg rests on a smooth horizontal table. A light string attached to A passes over a light, frictionless pulley at the edge of the table to block B of mass 0.50~kg, which hangs freely. The blocks are released from rest.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="45mm" viewBox="0 0 130 58"><line x1="5.00" y1="20.00" x2="96.00" y2="20.00" stroke="#1b1b1b" stroke-width="0.5"/><line x1="96.00" y1="20.00" x2="96.00" y2="56.00" stroke="#1b1b1b" stroke-width="0.5"/><rect x="32" y="9" width="24" height="11" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><text x="44.0" y="16.5" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">A</text><circle cx="99" cy="17" r="3" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><line x1="96.00" y1="20.00" x2="99.00" y2="17.00" stroke="#1b1b1b" stroke-width="0.3"/><line x1="56.00" y1="14.00" x2="99.00" y2="14.00" stroke="#1b1b1b" stroke-width="0.35"/><line x1="102.00" y1="17.00" x2="102.00" y2="38.00" stroke="#1b1b1b" stroke-width="0.35"/><rect x="97.5" y="38" width="9" height="9" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><text x="102.0" y="44.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">B</text><text x="30.0" y="26.5" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif">table</text></svg>' },
            {
              part: 'Show that the acceleration of the blocks is about 2.0~m~s^{-2}.',
              marks: 2, lines: 3,
              scheme: ['Resultant force on the system is the weight of B: \\(0.50 \\times 9.8\\) = 4.9~N (1); \\(a = \\dfrac{4.9}{2.0 + 0.50}\\) = 1.96~m~s^{-2} (1)']
            },
            {
              part: 'Calculate the tension in the string.',
              marks: 2, lines: 3,
              scheme: ['On A: \\(T = m_\\mathrm{A} a\\) (1); \\(T = 2.0 \\times 1.96\\) = **3.9~N** (1)']
            },
            {
              part: 'Explain why the tension in the string is less than the weight of B.',
              marks: 2, lines: 3,
              scheme: ['B accelerates downward, so the resultant force on B is downward (1)', 'So the upward tension must be less than the weight of B (1)']
            },
            {
              part: 'The table is replaced by a rough one. The coefficient of dynamic friction between A and the table is 0.15. Calculate the new acceleration of the blocks.',
              marks: 2, lines: 4,
              scheme: ['\\(F_\\mathrm{f} = 0.15 \\times 2.0 \\times 9.8\\) = 2.94~N (1); \\(a = \\dfrac{4.9 - 2.94}{2.5}\\) = **0.78~m~s^{-2}** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A crate of mass 4.0~kg is placed on a ramp at 30° to the horizontal. The coefficient of static friction between the crate and the ramp is 0.40, and the coefficient of dynamic friction is 0.30.',
          body: [
            { figure: 'incline', angle: 30, label: '30°', motion: false },
            {
              part: 'Show that the crate slides down the ramp when it is released.',
              marks: 3, lines: 4,
              scheme: ['Component of the weight down the ramp \\(4.0 \\times 9.8 \\times \\sin 30^{\\circ}\\) = 19.6~N (1)', 'Largest static friction \\(\\mu_\\mathrm{s} mg \\cos 30^{\\circ} = 0.40 \\times 4.0 \\times 9.8 \\times \\cos 30^{\\circ}\\) = 13.6~N (1); 19.6~N &gt; 13.6~N, so it slides (1)']
            },
            {
              part: 'Calculate the acceleration of the crate down the ramp.',
              marks: 2, lines: 3,
              scheme: ['\\(ma = mg \\sin \\theta - \\mu_\\mathrm{d} mg \\cos \\theta\\) (1); \\(a = 9.8 \\times (\\sin 30^{\\circ} - 0.30 \\cos 30^{\\circ})\\) = **2.4~m~s^{-2}** (1)']
            },
            {
              part: 'A worker pushes the crate up the ramp at constant velocity, with a force parallel to the ramp. Determine the size of the push.',
              marks: 3, lines: 4,
              scheme: ['Friction now acts down the ramp (1)', 'Push \\(= mg \\sin 30^{\\circ} + \\mu_\\mathrm{d} mg \\cos 30^{\\circ}\\) (1); \\(= 19.6 + 10.2\\) = **30~N** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A horizontal force is applied to a box of mass 15~kg at rest on a level floor. The force is increased slowly from zero. The graph shows how the friction force on the box varies with the applied force.',
          body: [
            {
              figure: 'graph', size: [120, 55],
              x: { min: 0, max: 100, major: 10, minor: 2, label: 'Applied force / N', decimals: 0 },
              y: { min: 0, max: 80, major: 10, minor: 2, label: 'Friction force / N', decimals: 0 },
              path: [[0, 0], [60, 60], [60, 45], [100, 45]]
            },
            {
              part: 'Explain why the friction force equals the applied force up to 60~N.',
              marks: 2, lines: 3,
              scheme: ['The box stays at rest, so the forces on it balance (1)', 'Static friction is only as large as it needs to be, up to its largest value \\(\\mu_\\mathrm{s} F_\\mathrm{N}\\) (1)']
            },
            {
              part: 'Determine the coefficient of static friction and the coefficient of dynamic friction.',
              marks: 3, lines: 4,
              scheme: ['\\(F_\\mathrm{N} = 15 \\times 9.8\\) = 147~N (1)', '\\(\\mu_\\mathrm{s} = \\dfrac{60}{147}\\) = **0.41** (1); \\(\\mu_\\mathrm{d} = \\dfrac{45}{147}\\) = **0.31** (1)']
            },
            {
              part: 'Calculate the acceleration of the box when the applied force is 75~N.',
              marks: 2, lines: 3,
              scheme: '\\(F = ma\\): \\(a = \\dfrac{75 - 45}{15}\\) (1); = **2.0~m~s^{-2}** (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student hangs loads from a spring and measures its extension. The table shows the results.',
          body: [
            { table: { head: ['Force / N', '1.0', '2.0', '3.0', '4.0', '5.0'], rows: [['Extension / cm', '2.6', '4.9', '7.6', '10.0', '12.6']] } },
            {
              figure: 'graph', size: [110, 55],
              x: { min: 0, max: 0.14, major: 0.02, minor: 4, label: 'Extension / m', decimals: 2 },
              y: { min: 0, max: 6, major: 1, minor: 5, label: 'Force / N', decimals: 0 }
            },
            {
              part: 'On the grid, plot the data and draw the line of best fit.',
              marks: 2, lines: 0,
              scheme: ['All five points plotted correctly, with the extension in meters (1); a straight line through the origin (1)']
            },
            {
              part: 'Determine the spring constant of the spring.',
              marks: 2, lines: 3,
              scheme: ['Gradient of the line, from a large triangle (1); \\(k\\) = **40~N~m^{-1}** (1). Allow 38 to 42.']
            },
            {
              part: 'A mass of 0.30~kg hangs at rest from the spring. Calculate the extension of the spring.',
              marks: 2, lines: 3,
              scheme: ['\\(kx = mg\\) (1); \\(x = \\dfrac{0.30 \\times 9.8}{40}\\) = **0.074~m** (1). Allow ecf from (b).']
            },
            {
              part: 'State what the straight line through the origin shows about the spring.',
              marks: 1, lines: 2,
              scheme: 'The force is proportional to the extension: the spring obeys Hooke’s law (1)'
            }
          ]
        },
        'break',
        {
          text: 'A steel ball bearing of radius 1.5~mm and density 7800~kg~m^{-3} is released from rest in a tall tube of glycerol. The glycerol has density 1260~kg~m^{-3} and viscosity 1.4~Pa~s.',
          body: [
            {
              part: 'Calculate the weight of the ball bearing.',
              marks: 2, lines: 3,
              scheme: ['\\(V = \\tfrac{4}{3} \\pi r^{3} = \\tfrac{4}{3} \\pi \\times (1.5 \\times 10^{-3})^{3}\\) = \\(1.41 \\times 10^{-8}\\)~m^{3} (1); \\(F_\\mathrm{g} = 7800 \\times (1.41 \\times 10^{-8}) \\times 9.8\\) = **\\(1.08 \\times 10^{-3}\\)~N** (1)']
            },
            {
              part: 'Calculate the buoyancy force on the ball bearing.',
              marks: 1, lines: 2,
              scheme: '\\(F_\\mathrm{b} = 1260 \\times (1.41 \\times 10^{-8}) \\times 9.8\\) = **\\(1.75 \\times 10^{-4}\\)~N** (1)'
            },
            {
              part: 'Determine the terminal velocity of the ball bearing.',
              marks: 2, lines: 4,
              scheme: ['\\(F_\\mathrm{g} = F_\\mathrm{b} + F_\\mathrm{d}\\), so \\(F_\\mathrm{d}\\) = \\(9.06 \\times 10^{-4}\\)~N (1); \\(v = \\dfrac{F_\\mathrm{d}}{6 \\pi \\eta r} = \\dfrac{9.06 \\times 10^{-4}}{6 \\pi \\times 1.4 \\times (1.5 \\times 10^{-3})}\\) = **0.023~m~s^{-1}** (1)']
            },
            {
              part: 'Sketch a graph to show how the velocity of the ball bearing varies with time from its release.',
              marks: 2, box: { height: 30 },
              scheme: ['Starts at zero with its steepest gradient (1)', 'Gradient decreases to zero as the curve levels off at the terminal velocity (1)']
            },
            {
              part: 'A ball bearing of radius 3.0~mm, made of the same steel, falls through the same glycerol. Explain why its terminal velocity is four times as large.',
              marks: 2, lines: 4,
              scheme: ['Weight and buoyancy are proportional to \\(r^{3}\\), so \\(F_\\mathrm{d}\\) at terminal velocity is 8 times as large (1)', '\\(F_\\mathrm{d} = 6 \\pi \\eta r v\\) with twice the radius, so \\(v\\) is \\(\\dfrac{8}{2}\\) = 4 times as large (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A wooden block measuring 0.20~m × 0.10~m × 0.050~m has density 600~kg~m^{-3}. It floats at rest in water of density 1000~kg~m^{-3}, with its largest face horizontal.',
          body: [
            {
              part: 'Determine the depth of the bottom of the block below the surface of the water.',
              marks: 3, lines: 4,
              scheme: ['Weight \\(600 \\times (1.0 \\times 10^{-3}) \\times 9.8\\) = 5.88~N (1)', 'Floating, so \\(F_\\mathrm{b} = \\rho V g\\) = 5.88~N and \\(V = 6.0 \\times 10^{-4}\\)~m^{3} (1); depth \\(\\dfrac{6.0 \\times 10^{-4}}{0.20 \\times 0.10}\\) = **0.030~m** (1)']
            },
            {
              part: 'Calculate the vertical force needed to hold the block completely under the water.',
              marks: 2, lines: 3,
              scheme: ['Buoyancy when submerged \\(1000 \\times (1.0 \\times 10^{-3}) \\times 9.8\\) = 9.8~N (1); force \\(9.8 - 5.88\\) = **3.9~N** downward (1)']
            }
          ]
        },
        {
          text: 'An apple hangs at rest from a branch by its stem.',
          body: [
            {
              part: 'Identify the two forces acting on the apple. For each, state its third-law partner, naming the body it acts on.',
              marks: 4, lines: 5,
              scheme: ['Weight: the gravitational force of the Earth on the apple (1); partner: the gravitational force of the apple on the Earth, upward (1)', 'Tension: the force of the stem on the apple, upward (1); partner: the force of the apple on the stem, downward (1)']
            },
            {
              part: 'The stem breaks and the apple falls. State which force still acts on the apple, and explain why the Earth’s motion is not noticeably affected by its partner.',
              marks: 2, lines: 3,
              scheme: 'Only the weight (1); the Earth feels an equal force, but its mass is so large that its acceleration is negligible (1)'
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
          text: 'Block A of mass 3.0~kg rests on a rough ramp at 30° to the horizontal. A light string attached to A runs parallel to the ramp, over a light, frictionless pulley at the top, to block B of mass 2.5~kg, which hangs freely 0.80~m above the floor. The coefficient of dynamic friction between A and the ramp is 0.20. The blocks are released from rest and begin to move.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="86mm" height="40mm" viewBox="0 0 120 62"><line x1="4.00" y1="58.00" x2="108.00" y2="58.00" stroke="#1b1b1b" stroke-width="0.5"/><line x1="10.00" y1="58.00" x2="88.00" y2="12.97" stroke="#1b1b1b" stroke-width="0.5"/><line x1="88.00" y1="12.97" x2="88.00" y2="58.00" stroke="#1b1b1b" stroke-width="0.5"/><path d="M20,58 A10,10 0 0 0 18.66,53.00" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="21.5" y="56.2" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif">30°</text><g transform="translate(45.10 37.74) rotate(-30)"><rect x="-7" y="-9" width="14" height="9" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><text x="0" y="-3" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">A</text></g><line x1="48.91" y1="30.34" x2="89.00" y2="7.19" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="90.25" cy="9.36" r="2.5" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><line x1="88.00" y1="12.97" x2="90.25" y2="9.36" stroke="#1b1b1b" stroke-width="0.3"/><line x1="92.75" y1="9.36" x2="92.75" y2="30.00" stroke="#1b1b1b" stroke-width="0.35"/><rect x="88.25" y="30" width="9" height="9" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><text x="92.8" y="36.0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">B</text></svg>' },
            {
              part: 'Determine the direction in which A moves and the acceleration of the blocks.',
              marks: 4, lines: 5,
              scheme: ['Weight of B 24.5~N is greater than the component of A’s weight down the ramp, \\(3.0 \\times 9.8 \\times \\sin 30^{\\circ}\\) = 14.7~N, so A moves **up the ramp** (1)', 'Friction on A acts down the ramp: \\(0.20 \\times 3.0 \\times 9.8 \\times \\cos 30^{\\circ}\\) = 5.1~N (1)', '\\(F = ma\\) for the system: \\(24.5 - 14.7 - 5.1 = (3.0 + 2.5)a\\) (1); \\(a\\) = **0.86~m~s^{-2}** (1)']
            },
            {
              part: 'Calculate the tension in the string while the blocks move.',
              marks: 2, lines: 2,
              scheme: '\\(m_\\mathrm{B} g - T = m_\\mathrm{B} a\\) (1); \\(T = 2.5 \\times (9.8 - 0.86)\\) = **22~N** (1). Allow ecf from (a).'
            },
            {
              part: 'B hits the floor and the string goes slack. Determine how much further A slides up the ramp.',
              marks: 4, lines: 5,
              scheme: ['Speed when B lands: \\(v^{2} - u^{2} = 2as\\), \\(v^{2} = 2 \\times 0.86 \\times 0.80\\) = 1.37~m^{2}~s^{-2} (1)', 'Now both the weight component and friction act down the ramp (1); deceleration \\(9.8 \\times (\\sin 30^{\\circ} + 0.20 \\cos 30^{\\circ})\\) = 6.6~m~s^{-2} (1)', '\\(s = \\dfrac{1.37}{2 \\times 6.6}\\) = **0.10~m** (1). Allow ecf.']
            },
            'break',
            {
              part: 'The coefficient of static friction between A and the ramp is 0.35. State and explain whether A stays at rest when it stops.',
              marks: 2, lines: 2,
              scheme: ['Component down the ramp 14.7~N; largest static friction \\(0.35 \\times 3.0 \\times 9.8 \\times \\cos 30^{\\circ}\\) = 8.9~N (1)', '14.7~N &gt; 8.9~N, so A **slides back down** (1). Or: \\(\\tan 30^{\\circ}\\) = 0.58 &gt; 0.35 (1)(1)']
            }
          ]
        },
        {
          text: 'A student drops steel spheres of different radii into a tall tube of oil and measures the terminal velocity of each. The steel has density 7800~kg~m^{-3} and the oil has density 900~kg~m^{-3}.',
          body: [
            { table: { head: ['Radius / mm', '0.50', '1.00', '1.50', '2.00', '2.50'], rows: [['Terminal velocity / mm~s^{-1}', '4.8', '18.6', '42.5', '74.6', '104']] } },
            {
              part: 'Show that, if Stokes’s law applies, the terminal velocity \\(v\\) of a sphere of radius \\(r\\) is given by \\(v = \\dfrac{2(\\rho_\\mathrm{s} - \\rho_\\mathrm{o}) g r^{2}}{9 \\eta}\\), where \\(\\rho_\\mathrm{s}\\) and \\(\\rho_\\mathrm{o}\\) are the densities of the steel and the oil.',
              marks: 3, lines: 4,
              scheme: ['At terminal velocity \\(F_\\mathrm{g} = F_\\mathrm{b} + F_\\mathrm{d}\\), so \\(\\rho_\\mathrm{s} V g = \\rho_\\mathrm{o} V g + 6 \\pi \\eta r v\\) (1)', '\\(V = \\tfrac{4}{3} \\pi r^{3}\\), so \\(\\tfrac{4}{3} \\pi r^{3} (\\rho_\\mathrm{s} - \\rho_\\mathrm{o}) g = 6 \\pi \\eta r v\\) (1)', 'Dividing by \\(6 \\pi \\eta r\\) gives the result (1)']
            },
            {
              part: 'Use the data for the sphere of radius 1.00~mm to determine the viscosity of the oil.',
              marks: 2, lines: 2,
              scheme: ['\\(\\eta = \\dfrac{2 \\times 6900 \\times 9.8 \\times (1.00 \\times 10^{-3})^{2}}{9 \\times (18.6 \\times 10^{-3})}\\) (1); = **0.81~Pa~s** (1)']
            },
            {
              part: 'Determine whether the largest sphere follows the same relationship, and suggest one reason for any difference.',
              marks: 3, lines: 3,
              scheme: ['Predicted \\(v = 18.6 \\times \\dfrac{2.50^{2}}{1.00^{2}}\\) = 116~mm~s^{-1} (1)', 'Measured 104~mm~s^{-1} is clearly less, so it does not fit (1)', 'Stokes’s law holds only for small spheres moving slowly; or the walls of the tube add drag on a large sphere (1)']
            }
          ]
        }
      ]
    }
  ]
});
