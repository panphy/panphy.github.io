// C.1 deck slides 3–27 (Parts 1–3, SL + HL): the conditions for simple harmonic motion, a = −ω²x, period, frequency
// and angular frequency, the circle picture, graphs of displacement, velocity and acceleration against time, the mass on
// a spring, the simple pendulum and measuring g, and energy through a cycle in words and sketches. HL-only content
// (Part 4) is left out. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Simple harmonic motion',
  file: 'C.1 - Simple Harmonic Motion',
  footer: 'Simple Harmonic Motion, DP Physics: Practice',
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
          text: 'Which statement describes the acceleration of a body moving with simple harmonic motion?',
          options: [
            'It is proportional to the displacement and directed toward the equilibrium position.',
            'It is proportional to the displacement and directed away from the equilibrium position.',
            'It is constant in size and directed toward the equilibrium position.',
            'It is proportional to the velocity and directed opposite to the velocity.'
          ],
          answer: 'A',
          scheme: 'Both conditions: proportional to the displacement, and toward equilibrium.'
        },
        {
          text: 'Which motion is **not** simple harmonic?',
          options: [
            'a mass on a spring, oscillating with a small amplitude',
            'a simple pendulum, swinging through a small angle',
            'the free end of a ruler clamped to a bench, vibrating with a small amplitude',
            'a ball bouncing repeatedly on a hard floor'
          ],
          answer: 'D',
          scheme: 'In the air the only force is the constant weight: periodic, but not simple harmonic.'
        },
        {
          text: 'A graph shows how the acceleration \\(a\\) of a body moving with simple harmonic motion varies with its displacement \\(x\\). What is the shape of the graph?',
          options: [
            'a straight line through the origin with a negative gradient',
            'a straight line through the origin with a positive gradient',
            'a horizontal straight line',
            'a sine curve through the origin'
          ],
          answer: 'A',
          scheme: '\\(a = -\\omega^{2} x\\): \\(a\\) is proportional to \\(x\\), with a negative constant.'
        },
        {
          text: 'A body makes 30 oscillations in 12~s. What is its angular frequency?',
          options: ['0.40~rad~s^{-1}', '2.5~rad~s^{-1}', '16~rad~s^{-1}', '75~rad~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(T = \\dfrac{12}{30}\\) = 0.40~s, so \\(\\omega = \\dfrac{2\\pi}{T} = \\dfrac{2\\pi}{0.40}\\) = 16~rad~s^{-1}.'
        },
        'break',
        {
          text: 'The two ends of an oscillation are 12~cm apart. The period is 2.0~s. What distance does the oscillating body travel in 5.0~s?',
          options: ['15~cm', '30~cm', '60~cm', '120~cm'],
          columns: 2,
          answer: 'C',
          scheme: 'Amplitude 6.0~cm; four amplitudes per period: \\(2.5 \\times 4 \\times 6.0\\) = 60~cm.'
        },
        {
          text: 'A body oscillates with simple harmonic motion of angular frequency 5.0~rad~s^{-1}. What is the magnitude of its acceleration when its displacement is 2.0~cm?',
          options: ['10~m~s^{-2}', '0.50~m~s^{-2}', '0.10~m~s^{-2}', '50~m~s^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(a = \\omega^{2} x = 5.0^{2} \\times 0.020\\) = 0.50~m~s^{-2}.'
        },
        {
          text: 'A body moves with simple harmonic motion. Which describes its speed and the magnitude of its acceleration at its greatest displacement?',
          optionHead: ['Speed', 'Magnitude of acceleration'],
          options: [
            ['zero', 'zero'],
            ['zero', 'greatest'],
            ['greatest', 'zero'],
            ['greatest', 'greatest']
          ],
          answer: 'B',
          scheme: 'At each end it is at rest for an instant, and \\(a = -\\omega^{2} x\\) is greatest where \\(x\\) is greatest.'
        },
        {
          text: 'A mass on a spring is released from its greatest positive displacement. Which describes its displacement and velocity a quarter of a period later?',
          optionHead: ['Displacement', 'Velocity'],
          options: [
            ['zero', 'zero'],
            ['negative and greatest', 'zero'],
            ['zero', 'positive and greatest'],
            ['zero', 'negative and greatest']
          ],
          answer: 'D',
          scheme: 'At the center, moving back at its greatest speed.'
        },
        {
          text: 'How does the acceleration–time graph of a body moving with simple harmonic motion compare with its displacement–time graph?',
          options: [
            'It has the same shape and is in step with it.',
            'It is a quarter of a cycle ahead of it.',
            'It is the displacement–time graph turned upside down.',
            'It is a horizontal line.'
          ],
          answer: 'C',
          scheme: '\\(a = -\\omega^{2} x\\): the acceleration is always opposite to the displacement.'
        },
        'break',
        {
          text: 'A point moves round a circle of radius 0.15~m at a steady 4.0 revolutions per second. A distant lamp casts its shadow on a wall, and the shadow moves with simple harmonic motion. What are the amplitude and the period of the shadow’s motion?',
          optionHead: ['Amplitude', 'Period'],
          options: [
            ['0.15~m', '0.25~s'],
            ['0.30~m', '0.25~s'],
            ['0.15~m', '4.0~s'],
            ['0.30~m', '4.0~s']
          ],
          answer: 'A',
          scheme: 'The amplitude is the radius; one revolution, \\(\\frac{1}{4.0}\\) = 0.25~s, is one period.'
        },
        {
          text: 'A mass \\(m\\) on a spring of spring constant \\(k\\) oscillates with period \\(T\\). The mass is replaced by \\(2m\\) and the spring by one of spring constant \\(8k\\). What is the new period?',
          options: ['\\(\\dfrac{T}{4}\\)', '\\(\\dfrac{T}{2}\\)', '\\(T\\)', '\\(2T\\)'],
          columns: 2,
          answer: 'B',
          scheme: '\\(T = 2\\pi\\sqrt{\\dfrac{m}{k}}\\): \\(\\dfrac{m}{k}\\) becomes \\(\\dfrac{1}{4}\\) as large, so \\(T\\) halves.'
        },
        {
          text: 'A mass of 0.25~kg on a spring oscillates with a period of 0.50~s. What is the spring constant?',
          options: ['1.0~N~m^{-1}', '3.1~N~m^{-1}', '20~N~m^{-1}', '39~N~m^{-1}'],
          columns: 2,
          answer: 'D',
          scheme: '\\(T = 2\\pi\\sqrt{\\dfrac{m}{k}}\\), so \\(k = \\dfrac{4\\pi^{2} m}{T^{2}} = \\dfrac{4\\pi^{2} \\times 0.25}{0.50^{2}}\\) = 39~N~m^{-1}.'
        },
        {
          text: 'What is the period of a simple pendulum of length 0.60~m?',
          options: ['0.25~s', '0.38~s', '25~s', '1.6~s'],
          columns: 2,
          answer: 'D',
          scheme: '\\(T = 2\\pi\\sqrt{\\dfrac{l}{g}} = 2\\pi\\sqrt{\\dfrac{0.60}{9.8}}\\) = 1.6~s.'
        },
        'break',
        {
          text: 'The mass of the bob of a simple pendulum is doubled and its length is made four times as great. By what factor does the period change?',
          options: ['2', '1', '\\(\\sqrt{2}\\)', '\\(2\\sqrt{2}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(T = 2\\pi\\sqrt{\\dfrac{l}{g}}\\): the mass does not appear, and four times the length doubles the period.'
        },
        {
          text: 'A simple pendulum and a mass on a spring each have a period of 2.0~s on the Earth. Both are taken to a planet where the acceleration of free fall is one quarter of that on the Earth. What are their periods on the planet?',
          optionHead: ['Pendulum', 'Mass on a spring'],
          options: [
            ['1.0~s', '2.0~s'],
            ['4.0~s', '4.0~s'],
            ['4.0~s', '2.0~s'],
            ['8.0~s', '2.0~s']
          ],
          answer: 'C',
          scheme: '\\(T \\propto \\dfrac{1}{\\sqrt{g}}\\) for the pendulum, so it doubles; \\(2\\pi\\sqrt{\\dfrac{m}{k}}\\) has no \\(g\\).'
        },
        {
          text: 'A student plots the square of the period \\(T^{2}\\) of a simple pendulum against its length \\(l\\). The gradient of the line is 4.0~s^{2}~m^{-1}. What is the value of \\(g\\) from these data?',
          options: ['0.25~m~s^{-2}', '1.6~m~s^{-2}', '9.9~m~s^{-2}', '160~m~s^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(T^{2} = \\dfrac{4\\pi^{2}}{g} l\\), so the gradient is \\(\\dfrac{4\\pi^{2}}{g}\\) and \\(g = \\dfrac{4\\pi^{2}}{4.0}\\) = 9.9~m~s^{-2}.'
        },
        {
          text: 'A mass on a spring oscillates horizontally with simple harmonic motion on a frictionless surface. Which statement about the energy of the oscillating system is correct?',
          options: [
            'The kinetic energy is greatest at each end of the motion.',
            'The total energy is constant, and the elastic potential energy is greatest at each end of the motion.',
            'The elastic potential energy is greatest at the equilibrium position.',
            'The total energy is greatest at the equilibrium position.'
          ],
          answer: 'B',
          scheme: 'The spring is stretched or compressed most at each end; with no friction the total energy is constant.'
        },
        {
          text: 'A body oscillates with simple harmonic motion at a frequency of 2.5~Hz. What is the period of the variation of its kinetic energy?',
          options: ['0.10~s', '0.20~s', '0.40~s', '0.80~s'],
          columns: 2,
          answer: 'B',
          scheme: 'Period 0.40~s; the kinetic energy peaks twice per period: every 0.20~s.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A glider on a level air track is held between two stretched springs. It is pulled to one side and released. The graph shows how its displacement \\(x\\) from the equilibrium position varies with time.',
          body: [
            {
              figure: 'graph', size: [110, 44],
              x: { min: 0, max: 2.4, major: 0.3, minor: 3, label: '*t* / s', decimals: 1 },
              y: { min: -3, max: 3, major: 1, minor: 2, label: '*x* / cm', decimals: 0 },
              line: [[0, 0], [2.4, 0]],
              path: Array.from({ length: 121 }, (_, i) => [i * 0.02, 2.5 * Math.cos(2 * Math.PI * i * 0.02 / 1.2)])
            },
            {
              part: 'State the amplitude and the period of the oscillation.',
              marks: 2, lines: 2,
              scheme: 'Amplitude **2.5~cm** (1); period **1.2~s** (1)'
            },
            {
              part: 'Calculate the frequency and the angular frequency of the oscillation.',
              marks: 2, lines: 3,
              scheme: '\\(f = \\dfrac{1}{T} = \\dfrac{1}{1.2}\\) = **0.83~Hz** (1); \\(\\omega = \\dfrac{2\\pi}{T} = \\dfrac{2\\pi}{1.2}\\) = **5.2~rad~s^{-1}** (1). Allow ecf from (a).'
            },
            {
              part: 'Calculate the greatest acceleration of the glider.',
              marks: 2, lines: 3,
              scheme: '\\(a = -\\omega^{2} x\\), greatest at \\(x = x_{0}\\): \\(a = 5.24^{2} \\times 0.025\\) (1); = **0.69~m~s^{-2}** (1). Allow ecf from (b).'
            },
            {
              part: 'State one time shown on the graph at which the speed of the glider is greatest.',
              marks: 1, lines: 1,
              scheme: 'Any of **0.3~s, 0.9~s, 1.5~s, 2.1~s**, where \\(x = 0\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A small block attached to a spring oscillates on a smooth horizontal surface. The graph shows how the acceleration \\(a\\) of the block varies with its displacement \\(x\\) from the equilibrium position.',
          body: [
            {
              figure: 'graph', size: [100, 44],
              x: { min: -0.05, max: 0.05, major: 0.01, minor: 2, label: '*x* / m', decimals: 2 },
              y: { min: -1.2, max: 1.2, major: 0.4, minor: 4, label: '*a* / m~s^{-2}', decimals: 1 },
              line: [[-0.05, 0], [0.05, 0]],
              path: [[-0.04, 1.0], [0.04, -1.0]]
            },
            {
              part: 'Explain how the graph shows that the block moves with simple harmonic motion.',
              marks: 2, lines: 2,
              scheme: ['A straight line through the origin: \\(a\\) is proportional to \\(x\\) (1)', 'The gradient is negative: \\(a\\) is always opposite to \\(x\\), toward the equilibrium position (1)']
            },
            {
              part: 'Determine the angular frequency of the oscillation.',
              marks: 2, lines: 2,
              scheme: ['Gradient \\(= \\dfrac{-1.0}{0.040}\\) = \\(-25\\)~s^{-2}, and \\(a = -\\omega^{2} x\\), so \\(\\omega^{2} = 25\\) (1)', '\\(\\omega\\) = **5.0~rad~s^{-1}** (1)']
            },
            {
              part: 'Calculate the period of the oscillation.',
              marks: 1, lines: 2,
              scheme: '\\(T = \\dfrac{2\\pi}{\\omega} = \\dfrac{2\\pi}{5.0}\\) = **1.3~s** (1). Allow ecf from (b).'
            },
            {
              part: 'The block is set oscillating again with an amplitude of 0.030~m. State and explain how the graph changes.',
              marks: 2, lines: 3,
              scheme: ['Same gradient: \\(\\omega\\) depends only on the spring and the mass (1)', 'The line is shorter, running only from \\(x = -0.030\\)~m to \\(x = +0.030\\)~m (1)']
            }
          ]
        },
        'break',
        {
          text: 'The bob of a simple pendulum is pulled to one side and released at time \\(t\\) = 0. The graph shows how its displacement \\(x\\) varies with time.',
          body: [
            {
              figure: 'graph', size: [110, 36],
              x: { min: 0, max: 3.6, major: 0.45, minor: 1, label: '*t* / s', decimals: 2 },
              y: { min: -8, max: 8, major: 2, minor: 2, label: '*x* / cm', decimals: 0 },
              line: [[0, 0], [3.6, 0]],
              path: Array.from({ length: 121 }, (_, i) => [i * 0.03, 6 * Math.cos(2 * Math.PI * i * 0.03 / 1.8)])
            },
            {
              part: 'Sketch a graph to show how the velocity of the bob varies with time over the same 3.6~s. No values are needed on the velocity axis.',
              marks: 2, box: { height: 25 },
              scheme: ['Starts at zero and goes negative first (1)', 'Sinusoidal, same period of 1.8~s: zero where \\(x\\) is greatest, greatest where \\(x = 0\\) (1)']
            },
            {
              part: 'Sketch a graph to show how the acceleration of the bob varies with time over the same 3.6~s. No values are needed on the acceleration axis.',
              marks: 2, box: { height: 25 },
              scheme: ['The displacement graph turned upside down: starts at its most negative value (1)', 'Same period of 1.8~s; zero where \\(x = 0\\) (1)']
            },
            {
              part: 'State the fraction of a period between the bob being at its greatest displacement and next passing through the equilibrium position.',
              marks: 1, lines: 1,
              scheme: '**A quarter** of a period (1)'
            },
            {
              part: 'The bob is at rest for an instant at each end of its swing. Explain why its acceleration is greatest there.',
              marks: 2, lines: 3,
              scheme: ['The restoring force is proportional to the displacement, which is greatest at the ends: \\(a = -\\omega^{2} x\\) (1)', 'Zero velocity does not mean zero acceleration: the velocity is changing from one direction to the other there (1)']
            }
          ]
        },
        'break',
        {
          text: 'A mass of 0.60~kg is hung from a vertical spring. The spring extends by 0.15~m.',
          body: [
            {
              part: 'Calculate the spring constant of the spring.',
              marks: 2, lines: 3,
              scheme: 'At equilibrium \\(kx = mg\\) (1); \\(k = \\dfrac{0.60 \\times 9.8}{0.15}\\) = **39~N~m^{-1}** (1)'
            },
            {
              part: 'The mass is pulled down a further 2.0~cm and released. Show that the period of the oscillation is about 0.78~s.',
              marks: 2, lines: 3,
              scheme: '\\(T = 2\\pi\\sqrt{\\dfrac{m}{k}}\\) (1); \\(= 2\\pi\\sqrt{\\dfrac{0.60}{39.2}}\\) = 0.78~s (1)'
            },
            {
              part: 'The mass is now pulled down 4.0~cm instead and released. State and explain the effect on the period.',
              marks: 2, lines: 4,
              scheme: ['The period is **unchanged** (1)', 'Twice the distance, but twice the force, so every acceleration and speed is doubled (1)']
            },
            {
              part: 'Determine the mass that must be added to the 0.60~kg for the period to be twice as long.',
              marks: 2, lines: 4,
              scheme: '\\(T \\propto \\sqrt{m}\\), so the mass must be four times as great, 2.4~kg (1); add **1.8~kg** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A pendulum clock has a pendulum of length 1.20~m. The diagram shows the pendulum at an angle \\(\\theta\\) to the vertical during its swing.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="56mm" height="50mm" viewBox="0 0 56 50"><line x1="14" y1="5" x2="38" y2="5" stroke="#1b1b1b" stroke-width="0.6"/><line x1="26" y1="5" x2="26" y2="47" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="26" y1="5" x2="38.3" y2="38.8" stroke="#1b1b1b" stroke-width="0.4"/><circle cx="39.3" cy="41.6" r="3" fill="#1b1b1b"/><path d="M26,15 A10,10 0 0,0 29.4,14.4" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="27" y="20" font-size="3.3" font-family="Arial, Helvetica, sans-serif" font-style="italic" fill="#1b1b1b">θ</text></svg>' },
            {
              part: 'Calculate the period of the pendulum.',
              marks: 1, lines: 2,
              scheme: '\\(T = 2\\pi\\sqrt{\\dfrac{l}{g}} = 2\\pi\\sqrt{\\dfrac{1.20}{9.8}}\\) = **2.2~s** (1)'
            },
            {
              part: 'Draw and label, on the diagram, the forces acting on the bob.',
              marks: 2,
              scheme: 'Weight vertically down from the center of the bob (1); tension along the string, from the bob toward the point of suspension (1)'
            },
            {
              part: 'Explain why the motion of the bob is simple harmonic only for small angles \\(\\theta\\).',
              marks: 3, lines: 5,
              scheme: ['The restoring force is the component of the weight along the arc, \\(mg\\sin\\theta\\) (1)', 'The displacement along the arc is \\(l\\theta\\), so simple harmonic motion needs a force proportional to \\(\\theta\\) (1)', '\\(\\sin\\theta \\approx \\theta\\), in radians, only for small angles (1)']
            },
            {
              part: 'The clock keeps perfect time at a place where \\(g\\) = 9.81~m~s^{-2}. It is moved to a place where \\(g\\) = 9.78~m~s^{-2}. Determine the time, in seconds, that the clock now loses each day.',
              marks: 2, lines: 4,
              scheme: ['\\(T \\propto \\dfrac{1}{\\sqrt{g}}\\): the period is \\(\\sqrt{\\dfrac{9.81}{9.78}}\\) = 1.0015 times as long, so the clock counts fewer swings (1)', 'Loss \\(= 86\\,400 \\times \\left(1 - \\dfrac{1}{1.0015}\\right)\\) = **130~s** per day (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student measures \\(g\\) with a simple pendulum. For each length \\(l\\), measured from the point of suspension to the top of the bob, the student times 20 oscillations.',
          body: [
            { table: { head: ['\\(l\\) / m', '0.20', '0.40', '0.60', '0.80', '1.00'], rows: [['Time for 20 oscillations / s', '18.9', '25.8', '31.7', '36.5', '40.4'], ['\\(T\\) / s', '0.945', '1.290', '1.585', '', ''], ['\\(T^{2}\\) / s^{2}', '0.89', '1.66', '2.51', '', '']] } },
            {
              figure: 'graph', size: [100, 40],
              x: { min: 0, max: 1.0, major: 0.2, minor: 4, label: '*l* / m', decimals: 1 },
              y: { min: 0, max: 4.5, major: 0.5, minor: 5, label: '*T*^{2} / s^{2}', decimals: 1 },
              points: [[0.20, 0.89], [0.40, 1.66], [0.60, 2.51]]
            },
            {
              part: 'Explain why the student times 20 oscillations rather than one.',
              marks: 1, lines: 1,
              scheme: 'The reaction-time uncertainty is shared over 20 periods, so the percentage uncertainty in \\(T\\) is 20 times smaller (1)'
            },
            {
              part: 'Complete the table.',
              marks: 2,
              scheme: '\\(T\\) = 1.825~s and 2.020~s (1); \\(T^{2}\\) = 3.33~s^{2} and 4.08~s^{2} (1)'
            },
            {
              part: 'Plot the two remaining points on the graph and draw the line of best fit.',
              marks: 2,
              scheme: 'Both points plotted correctly (1); a single straight line of best fit (1)'
            },
            {
              part: 'Determine a value for \\(g\\) from the graph.',
              marks: 3, lines: 3,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{4.08 - 0.89}{1.00 - 0.20}\\) = 3.99~s^{2}~m^{-1} (1)', '\\(T^{2} = \\dfrac{4\\pi^{2}}{g} l\\), so \\(g = \\dfrac{4\\pi^{2}}{\\text{gradient}}\\) (1)', '\\(g = \\dfrac{4\\pi^{2}}{3.99}\\) = **9.9~m~s^{-2}** (1). Accept 9.6 to 10.0~m~s^{-2}.']
            },
            {
              part: 'The line of best fit does not pass through the origin. Suggest the reason, and state the effect on the value of \\(g\\).',
              marks: 2, lines: 3,
              scheme: ['Each length was measured to the top of the bob, not its center, so every \\(l\\) is too small by the same amount (1)', 'This shifts the line but does not change its gradient, so \\(g\\) is unaffected (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A mass on a spring oscillates horizontally with simple harmonic motion on a frictionless surface. Its amplitude is \\(x_{0}\\). It is released from rest at \\(x = +x_{0}\\) at time \\(t\\) = 0.',
          body: [
            {
              part: 'Describe the energy changes from the moment of release until the mass reaches \\(x = -x_{0}\\).',
              marks: 3, lines: 5,
              scheme: ['At release all the energy is elastic potential energy in the spring; the kinetic energy is zero (1)', 'Potential energy is transferred to kinetic energy until, at the equilibrium position, all the energy is kinetic (1)', 'Kinetic energy is transferred back to potential energy, all potential at \\(x = -x_{0}\\); the total stays constant (1)']
            },
            {
              part: 'Sketch, on the same axes, graphs to show how the potential energy and the kinetic energy of the mass vary with its displacement, from \\(-x_{0}\\) to \\(+x_{0}\\). The exact shape of each curve is not required. Label each graph.',
              marks: 3, box: { height: 40 },
              scheme: ['Potential energy: zero at \\(x = 0\\), rising to its greatest value at \\(\\pm x_{0}\\) (1)', 'Kinetic energy: greatest at \\(x = 0\\), falling to zero at \\(\\pm x_{0}\\) (1)', 'Both with the same greatest value, and the potential energy rises as the kinetic energy falls, so their sum is constant (1). Any smooth curves; the shape need not be exact.']
            },
            {
              part: 'Sketch a graph to show how the kinetic energy of the mass varies with time over one period \\(T\\), from \\(t\\) = 0.',
              marks: 2, box: { height: 32 },
              scheme: ['Starts at zero and is never negative (1)', 'Two peaks in one period, at \\(\\frac{T}{4}\\) and \\(\\frac{3T}{4}\\), with zeros at \\(\\frac{T}{2}\\) and \\(T\\) (1)']
            },
            {
              part: 'At \\(x = \\pm x_{0}\\) all the energy is elastic potential energy, \\(\\tfrac{1}{2}kx^{2}\\). The mass is set oscillating again with twice the amplitude. State the factor by which the total energy changes.',
              marks: 1, lines: 2,
              scheme: '**4**: the energy stored at the end, \\(\\tfrac{1}{2}kx_{0}^{2}\\), is proportional to the square of the amplitude (1)'
            }
          ]
        },
        'break',
        {
          text: 'The needle of a sewing machine moves up and down with simple harmonic motion. Its amplitude is 8.0~mm and its frequency is 12~Hz.',
          body: [
            {
              part: 'Calculate the angular frequency of the needle.',
              marks: 1, lines: 2,
              scheme: '\\(\\omega = 2\\pi f = 2\\pi \\times 12\\) = **75~rad~s^{-1}** (1)'
            },
            {
              part: 'Calculate the greatest acceleration of the needle.',
              marks: 2, lines: 3,
              scheme: '\\(a = \\omega^{2} x_{0} = 75.4^{2} \\times 0.0080\\) (1); = **45~m~s^{-2}** (1). Allow ecf from (a).'
            },
            {
              part: 'State where in its motion the needle has its greatest acceleration, and the direction of this acceleration when the needle is at its lowest point.',
              marks: 2, lines: 3,
              scheme: 'At each end of its motion, the top and the bottom (1); upward, toward the equilibrium position (1)'
            },
            {
              part: 'Determine the acceleration of the needle when it is 3.0~mm below its equilibrium position.',
              marks: 2, lines: 3,
              scheme: '\\(a = -\\omega^{2} x = 75.4^{2} \\times 0.0030\\) (1); = **17~m~s^{-2} upward** (1)'
            },
            {
              part: 'The machine is run at twice the frequency, with the same amplitude. State the factor by which the greatest acceleration of the needle changes.',
              marks: 1, lines: 2,
              scheme: '**4**: \\(a = \\omega^{2} x_{0}\\) and \\(\\omega\\) doubles (1)'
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
          text: 'A test tube loaded with lead shot floats upright in water of density 1000~kg~m^{-3}. The tube and shot have a total mass of 0.030~kg, and the tube has a uniform cross-sectional area of \\(2.0 \\times 10^{-4}\\)~m^{2}. The tube is pushed down a little and released, and it bobs up and down.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="52mm" height="38.6mm" viewBox="0 0 62 46"><rect x="4" y="16" width="44" height="27" fill="#e4e8ec"/><line x1="4" y1="16" x2="48" y2="16" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="4,6 4,43 48,43 48,6" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><path d="M23,3 L23,34 A3,3 0 0,0 29,34 L29,3" fill="#ffffff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="25" cy="35" r="0.9" fill="#1b1b1b"/><circle cx="27" cy="35" r="0.9" fill="#1b1b1b"/><circle cx="26" cy="33.4" r="0.9" fill="#1b1b1b"/><circle cx="24.4" cy="33.2" r="0.9" fill="#1b1b1b"/><circle cx="27.6" cy="33.2" r="0.9" fill="#1b1b1b"/><line x1="30" y1="34" x2="50" y2="34" stroke="#666" stroke-width="0.2"/><text x="51" y="35.2" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">lead shot</text><line x1="30" y1="8" x2="50" y2="8" stroke="#666" stroke-width="0.2"/><text x="51" y="9.2" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">test tube</text><text x="7" y="40.5" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">water</text></svg>' },
            {
              part: 'Determine the depth of the bottom of the tube below the water surface when the tube floats at rest.',
              marks: 2, lines: 2,
              scheme: 'Buoyancy equals weight: \\(\\rho A d g = mg\\) (1); \\(d = \\dfrac{m}{\\rho A} = \\dfrac{0.030}{1000 \\times (2.0 \\times 10^{-4})}\\) = **0.15~m** (1)'
            },
            {
              part: 'The tube is pushed down a distance \\(x\\) below its equilibrium position. Show that it then moves with simple harmonic motion.',
              marks: 3, lines: 4,
              scheme: ['The extra volume submerged is \\(Ax\\), giving an extra upward buoyancy force \\(\\rho A g x\\) (1)', 'The resultant force is \\(F = -\\rho A g x\\), so \\(a = -\\dfrac{\\rho A g}{m} x\\) (1)', 'The acceleration is proportional to \\(x\\) and opposite to it, with \\(\\omega^{2} = \\dfrac{\\rho A g}{m}\\) (1)']
            },
            {
              part: 'Determine the period of the oscillation.',
              marks: 2, lines: 2,
              scheme: '\\(\\omega^{2} = \\dfrac{1000 \\times (2.0 \\times 10^{-4}) \\times 9.8}{0.030}\\) = 65.3, \\(\\omega\\) = 8.08~rad~s^{-1} (1); \\(T = \\dfrac{2\\pi}{\\omega}\\) = **0.78~s** (1). Allow ecf.'
            },
            {
              part: 'State one reason why the motion of a real tube is not exactly simple harmonic.',
              marks: 1, lines: 2,
              scheme: 'Drag from the water damps the motion, so the amplitude falls (1). Or: for a large push the tube leaves the water or sinks under, and the force is no longer \\(-\\rho A g x\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A simple pendulum of length 0.50~m and a mass on a spring hang side by side in an elevator. When the elevator is at rest, both oscillate with the same period.',
          body: [
            {
              part: 'The elevator accelerates upward at 2.0~m~s^{-2}. Determine the period of the pendulum.',
              marks: 3, lines: 6,
              scheme: ['At equilibrium \\(T_{\\mathrm{s}} - mg = ma\\), so the tension is \\(m(g + a)\\): the bob behaves as if the acceleration of free fall were \\(g + a\\) = 11.8~m~s^{-2} (1)', '\\(T = 2\\pi\\sqrt{\\dfrac{l}{g + a}} = 2\\pi\\sqrt{\\dfrac{0.50}{11.8}}\\) (1); = **1.3~s**, shorter than 1.4~s at rest (1)']
            },
            {
              part: 'Explain why the period of the mass on the spring does not change while the elevator accelerates.',
              marks: 2, lines: 4,
              scheme: ['The acceleration only changes the extension at equilibrium (1)', 'About the new equilibrium the resultant force is still \\(-kx\\), so \\(T = 2\\pi\\sqrt{\\frac{m}{k}}\\), which contains no \\(g\\) (1)']
            },
            {
              part: 'The elevator cable breaks and the elevator falls freely. Describe and explain what happens to each oscillator, as seen by an observer inside the elevator.',
              marks: 3, lines: 6,
              scheme: ['In free fall the bob behaves as if \\(g\\) were zero, so there is no restoring force on it (1)', 'The pendulum stops oscillating: the bob stays where it is, or moves round in a circle at constant speed if it was moving (1)', 'The mass on the spring keeps oscillating with the same period, because the spring still provides \\(-kx\\) (1)']
            }
          ]
        }
      ]
    }
  ]
});
