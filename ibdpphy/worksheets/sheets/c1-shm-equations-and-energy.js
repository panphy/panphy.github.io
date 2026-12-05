// C.1 deck slides 28–36 (Part 4, Additional HL): displacement and velocity as functions of time,
// x = x0 sin(ωt + φ) and v = ωx0 cos(ωt + φ), the phase angle and phase difference, v = ±ω√(x0² − x²),
// and the energy equations E_T = ½mω²x0² and E_p = ½mω²x². Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'SHM equations and energy',
  file: 'C.1 - SHM Equations and Energy',
  footer: 'SHM Equations and Energy, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~m~s^{-2}. Angles in the equations of motion are in radians.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'The displacement \\(x\\), in meters, of an oscillator at time \\(t\\), in seconds, is \\(x = 0.040 \\sin (5.0t)\\). What is the period of the oscillation?',
          options: ['0.80~s', '1.3~s', '5.0~s', '31~s'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\omega\\) = 5.0~rad~s^{-1}: \\(T = \\frac{2\\pi}{5.0}\\) = 1.3~s.'
        },
        {
          text: 'A body oscillates with simple harmonic motion of amplitude 3.0~cm and frequency 4.0~Hz. What is its greatest speed?',
          options: ['0.12~m~s^{-1}', '0.24~m~s^{-1}', '0.38~m~s^{-1}', '0.75~m~s^{-1}'],
          columns: 2,
          answer: 'D',
          scheme: '\\(v = \\omega x_{0} = 2\\pi \\times 4.0 \\times 0.030\\) = 0.75~m~s^{-1}.'
        },
        {
          text: 'The displacement of an oscillator is \\(x = x_{0} \\sin (\\omega t + \\phi)\\). At \\(t\\) = 0 the oscillator is at \\(x = -x_{0}\\). What is a possible value of \\(\\phi\\)?',
          options: ['0', '\\(\\dfrac{\\pi}{2}\\)', '\\(\\pi\\)', '\\(\\dfrac{3\\pi}{2}\\)'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\sin \\phi = -1\\), so \\(\\phi = \\dfrac{3\\pi}{2}\\).'
        },
        {
          text: 'The displacement of an oscillator is \\(x = x_{0} \\sin (\\omega t + \\phi)\\). At \\(t\\) = 0 its displacement is \\(+\\frac{x_{0}}{2}\\) and it is moving in the positive direction. What is \\(\\phi\\)?',
          options: ['\\(\\dfrac{\\pi}{6}\\)', '\\(\\dfrac{\\pi}{3}\\)', '\\(\\dfrac{\\pi}{2}\\)', '\\(\\dfrac{5\\pi}{6}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\sin \\phi = \\frac{1}{2}\\), and \\(v\\) positive needs \\(\\cos \\phi \\gt 0\\).'
        },
        'break',
        {
          text: 'Two pendulums each have a period of 1.2~s. One reaches its greatest displacement 0.40~s after the other. What is the phase difference between them?',
          options: ['\\(\\dfrac{\\pi}{6}\\)~rad', '\\(\\dfrac{\\pi}{3}\\)~rad', '\\(\\dfrac{2\\pi}{3}\\)~rad', '\\(\\pi\\)~rad'],
          columns: 2,
          answer: 'C',
          scheme: 'A third of a cycle: \\(\\frac{2\\pi}{3}\\)~rad.'
        },
        {
          text: 'What is the phase difference between the displacement and the acceleration of a body moving with simple harmonic motion?',
          options: ['0', '\\(\\dfrac{\\pi}{2}\\)~rad', '\\(\\pi\\)~rad', '\\(2\\pi\\)~rad'],
          columns: 2,
          answer: 'C',
          scheme: '\\(a = -\\omega^{2} x\\): the acceleration is always opposite to the displacement, in antiphase.'
        },
        {
          text: 'An oscillator has angular frequency 4.0~rad~s^{-1} and amplitude 0.25~m. What is its speed when its displacement is 0.15~m?',
          options: ['0.40~m~s^{-1}', '0.80~m~s^{-1}', '1.0~m~s^{-1}', '1.2~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(v = \\omega \\sqrt{x_{0}^{2} - x^{2}} = 4.0 \\sqrt{0.25^{2} - 0.15^{2}}\\) = 0.80~m~s^{-1}.'
        },
        {
          text: 'An oscillator has amplitude \\(x_{0}\\). At what displacement is its speed half its greatest speed?',
          options: ['\\(\\dfrac{x_{0}}{2}\\)', '\\(\\dfrac{x_{0}}{\\sqrt{2}}\\)', '\\(\\dfrac{\\sqrt{3}}{2} x_{0}\\)', '\\(\\dfrac{3}{4} x_{0}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(x_{0}^{2} - x^{2} = \\frac{1}{4} x_{0}^{2}\\).'
        },
        {
          text: 'A mass of 0.50~kg oscillates with simple harmonic motion of angular frequency 6.0~rad~s^{-1} and amplitude 0.10~m. What is its total energy?',
          options: ['0.090~J', '0.15~J', '0.18~J', '0.90~J'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E_{\\mathrm{T}} = \\tfrac{1}{2} m \\omega^{2} x_{0}^{2} = \\tfrac{1}{2} \\times 0.50 \\times 6.0^{2} \\times 0.10^{2}\\) = 0.090~J.'
        },
        'break',
        {
          text: 'The amplitude of an oscillator is halved and its frequency is doubled. By what factor does its total energy change?',
          options: ['\\(\\dfrac{1}{4}\\)', '1', '4', '16'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E_{\\mathrm{T}} \\propto \\omega^{2} x_{0}^{2}\\): the changes cancel.'
        },
        {
          text: 'What fraction of the total energy of an oscillator is kinetic when its displacement is \\(\\frac{x_{0}}{3}\\)?',
          options: ['\\(\\dfrac{1}{9}\\)', '\\(\\dfrac{1}{3}\\)', '\\(\\dfrac{2}{3}\\)', '\\(\\dfrac{8}{9}\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'Potential energy is \\(\\frac{1}{9}\\) of the total; the rest is kinetic.'
        },
        {
          text: 'At which displacement are the kinetic energy and the potential energy of an oscillator equal?',
          options: ['\\(\\dfrac{x_{0}}{\\sqrt{2}}\\)', '\\(\\dfrac{x_{0}}{4}\\)', '\\(\\dfrac{x_{0}}{2}\\)', '\\(\\dfrac{\\sqrt{3}}{2} x_{0}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(x^{2} = \\frac{1}{2} x_{0}^{2}\\).'
        },
        {
          text: 'What is the shape of a graph of the velocity of a simple harmonic oscillator against its displacement?',
          options: ['a straight line', 'a parabola', 'a sine curve', 'an ellipse'],
          columns: 2,
          answer: 'D',
          scheme: 'Squaring \\(v = \\pm \\omega \\sqrt{x_{0}^{2} - x^{2}}\\) gives the equation of an ellipse.'
        },
        {
          text: 'The displacement \\(x\\), in meters, of an oscillator at time \\(t\\), in seconds, is \\(x = 0.020 \\sin (10\\pi t)\\). What is its speed at \\(t\\) = 0.050~s?',
          options: ['0', '0.31~m~s^{-1}', '0.54~m~s^{-1}', '0.63~m~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\omega t = \\frac{\\pi}{2}\\)~rad: at rest at \\(+x_{0}\\). 0.63~m~s^{-1} comes from working in degrees.'
        },
        'break',
        {
          text: 'An oscillator of amplitude 5.0~cm and period 2.0~s passes through its equilibrium position, moving in the positive direction, at \\(t\\) = 0. What is its displacement at \\(t\\) = 0.25~s?',
          options: ['0.069~cm', '2.5~cm', '3.5~cm', '5.0~cm'],
          columns: 2,
          answer: 'C',
          scheme: '\\(x = 5.0 \\sin \\frac{\\pi}{4}\\) = 3.5~cm.'
        },
        {
          text: 'An oscillator of period \\(T\\) passes through its equilibrium position. How long does it take to reach a displacement of \\(\\frac{\\sqrt{3}}{2} x_{0}\\)?',
          options: ['\\(\\dfrac{T}{12}\\)', '\\(\\dfrac{T}{8}\\)', '\\(\\dfrac{T}{6}\\)', '\\(\\dfrac{T}{3}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\omega t = \\frac{\\pi}{3}\\), a sixth of a cycle.'
        },
        {
          text: 'A mass of 0.40~kg oscillates with angular frequency 5.0~rad~s^{-1}. What is its potential energy when its displacement is 0.040~m?',
          options: ['0.0016~J', '0.0080~J', '0.016~J', '0.040~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\tfrac{1}{2} \\times 0.40 \\times 5.0^{2} \\times 0.040^{2}\\) = 0.0080~J.'
        },
        {
          text: 'An oscillator has a greatest speed of 0.60~m~s^{-1} and an amplitude of 0.040~m. What is its greatest acceleration?',
          options: ['0.36~m~s^{-2}', '9.0~m~s^{-2}', '15~m~s^{-2}', '380~m~s^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\omega = \\frac{0.60}{0.040}\\) = 15~rad~s^{-1}; \\(a = \\omega v_{\\max}\\) = 9.0~m~s^{-2}.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A glider on an air track oscillates between two springs. Its displacement \\(x\\), in meters, from the equilibrium position at time \\(t\\), in seconds, is given by \\(x = 0.060 \\sin (5.0t)\\).',
          body: [
            {
              part: 'State the amplitude and calculate the period of the oscillation.',
              marks: 2, lines: 2,
              scheme: '\\(x_{0}\\) = **0.060~m** (1); \\(T = \\dfrac{2\\pi}{\\omega} = \\dfrac{2\\pi}{5.0}\\) = **1.3~s** (1)'
            },
            {
              part: 'Calculate the greatest speed and the greatest acceleration of the glider.',
              marks: 2, lines: 3,
              scheme: '\\(v = \\omega x_{0} = 5.0 \\times 0.060\\) = **0.30~m~s^{-1}** (1); \\(a = \\omega^{2} x_{0} = 5.0^{2} \\times 0.060\\) = **1.5~m~s^{-2}** (1)'
            },
            {
              part: 'Calculate the displacement and the velocity of the glider at \\(t\\) = 0.50~s.',
              marks: 3, lines: 5,
              scheme: ['\\(\\omega t = 5.0 \\times 0.50\\) = 2.5~rad (1)', '\\(x = x_{0} \\sin \\omega t = 0.060 \\sin 2.5\\) = **0.036~m** (1)', '\\(v = \\omega x_{0} \\cos \\omega t = 0.30 \\cos 2.5\\) = **\\(-0.24\\)~m~s^{-1}** (1)']
            },
            {
              part: 'State the direction in which the glider is moving at \\(t\\) = 0.50~s, and whether it is speeding up or slowing down. Explain your answer.',
              marks: 2, lines: 4,
              scheme: ['Moving in the negative direction, toward the equilibrium position (1)', 'Speeding up: \\(x\\) is positive, so the acceleration is negative, in the same direction as the velocity (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the displacement \\(x\\) of an oscillator varies with time \\(t\\). Its displacement is given by \\(x = x_{0} \\sin (\\omega t + \\phi)\\).',
          body: [
            {
              figure: 'graph', size: [110, 34],
              x: { min: 0, max: 3.2, major: 0.4, minor: 2, label: '*t* / s', decimals: 1 },
              y: { min: -5, max: 5, major: 1, minor: 2, label: '*x* / cm', decimals: 0 },
              line: [[0, 0], [3.2, 0]],
              path: Array.from({ length: 161 }, (_, i) => [i * 0.02, 4 * Math.sin(2 * Math.PI * i * 0.02 / 1.6 + Math.PI / 6)])
            },
            {
              part: 'State the amplitude and the period of the oscillation.',
              marks: 2, lines: 2,
              scheme: 'Amplitude **4.0~cm** (1); period **1.6~s** (1)'
            },
            {
              part: 'Determine the phase angle \\(\\phi\\).',
              marks: 2, lines: 2,
              scheme: ['At \\(t\\) = 0, \\(x\\) = 2.0~cm: \\(\\sin \\phi = \\dfrac{2.0}{4.0}\\), so \\(\\phi = \\dfrac{\\pi}{6}\\) or \\(\\dfrac{5\\pi}{6}\\) (1)', '\\(x\\) is increasing at \\(t\\) = 0, so \\(\\phi\\) = **\\(\\dfrac{\\pi}{6}\\)~rad**, 0.52~rad (1)']
            },
            {
              part: 'Write down the equation for \\(x\\), in cm, as a function of \\(t\\), in s, with numerical values.',
              marks: 1, lines: 2,
              scheme: '\\(x = 4.0 \\sin \\left(3.9t + \\dfrac{\\pi}{6}\\right)\\), with \\(\\omega = \\dfrac{2\\pi}{1.6}\\) = 3.9~rad~s^{-1} (1). Allow ecf.'
            },
            {
              part: 'Determine the first time at which the oscillator passes through \\(x\\) = 0 moving in the negative direction.',
              marks: 2, lines: 2,
              scheme: '\\(\\omega t + \\dfrac{\\pi}{6} = \\pi\\) (1); \\(t = \\dfrac{5\\pi}{6} \\times \\dfrac{1}{3.93}\\) = **0.67~s** (1)'
            },
            {
              part: 'A second oscillator has the same amplitude and period, and lags behind the first by \\(\\frac{\\pi}{2}\\)~rad. Determine its displacement at \\(t\\) = 0.',
              marks: 2, lines: 2,
              scheme: '\\(x = 4.0 \\sin \\left(\\dfrac{\\pi}{6} - \\dfrac{\\pi}{2}\\right) = 4.0 \\sin \\left(-\\dfrac{\\pi}{3}\\right)\\) (1); = **\\(-3.5\\)~cm** (1)'
            }
          ]
        },
        'break',
        {
          text: 'A block of mass 0.40~kg is attached to a spring of spring constant 90~N~m^{-1} and oscillates on a frictionless horizontal surface with an amplitude of 6.0~cm.',
          body: [
            {
              part: 'Show that the angular frequency of the oscillation is 15~rad~s^{-1}.',
              marks: 1, lines: 2,
              scheme: '\\(\\omega = \\dfrac{2\\pi}{T}\\) with \\(T = 2\\pi\\sqrt{\\dfrac{m}{k}}\\), so \\(\\omega = \\sqrt{\\dfrac{k}{m}} = \\sqrt{\\dfrac{90}{0.40}}\\) = 15~rad~s^{-1} (1)'
            },
            {
              part: 'Calculate the speed of the block when its displacement is 4.0~cm.',
              marks: 2, lines: 3,
              scheme: '\\(v = \\pm \\omega \\sqrt{x_{0}^{2} - x^{2}} = 15 \\sqrt{0.060^{2} - 0.040^{2}}\\) (1); = **0.67~m~s^{-1}** (1)'
            },
            {
              part: 'Determine the displacements at which the speed of the block is 0.50~m~s^{-1}.',
              marks: 2, lines: 4,
              scheme: '\\(x^{2} = x_{0}^{2} - \\dfrac{v^{2}}{\\omega^{2}} = 0.060^{2} - \\dfrac{0.50^{2}}{15^{2}}\\) (1); \\(x\\) = **\\(\\pm\\)0.050~m** (1)'
            },
            {
              part: 'Explain why the equation for \\(v\\) has the sign \\(\\pm\\).',
              marks: 1, lines: 2,
              scheme: 'At each displacement the block passes twice in a cycle, once moving each way (1)'
            },
            {
              part: 'Sketch a graph to show how the velocity \\(v\\) of the block varies with its displacement \\(x\\). Mark the values where the graph meets the axes.',
              marks: 2, box: { height: 42 },
              scheme: ['An ellipse centered on the origin (1)', 'Meeting the \\(x\\)-axis at \\(\\pm\\)0.060~m and the \\(v\\)-axis at \\(\\pm\\)0.90~m~s^{-1} (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A simple pendulum has a bob of mass 0.25~kg on a string of length 0.80~m. The bob swings with an amplitude of 6.0~cm, measured along its arc.',
          body: [
            {
              part: 'Show that the angular frequency of the pendulum is 3.5~rad~s^{-1}.',
              marks: 1, lines: 2,
              scheme: '\\(T = 2\\pi\\sqrt{\\dfrac{l}{g}}\\), so \\(\\omega = \\sqrt{\\dfrac{g}{l}} = \\sqrt{\\dfrac{9.8}{0.80}}\\) = 3.5~rad~s^{-1} (1)'
            },
            {
              part: 'Calculate the total energy of the oscillation.',
              marks: 2, lines: 3,
              scheme: '\\(E_{\\mathrm{T}} = \\tfrac{1}{2} m \\omega^{2} x_{0}^{2} = \\tfrac{1}{2} \\times 0.25 \\times 3.5^{2} \\times 0.060^{2}\\) (1); = **\\(5.5 \\times 10^{-3}\\)~J** (1)'
            },
            {
              part: 'Calculate the potential energy and the kinetic energy of the bob when its displacement is 2.0~cm.',
              marks: 3, lines: 4,
              scheme: ['\\(E_{\\mathrm{p}} = \\tfrac{1}{2} m \\omega^{2} x^{2} = \\tfrac{1}{2} \\times 0.25 \\times 3.5^{2} \\times 0.020^{2}\\) (1); = **\\(6.1 \\times 10^{-4}\\)~J** (1)', '\\(E_{\\mathrm{k}} = E_{\\mathrm{T}} - E_{\\mathrm{p}}\\) = **\\(4.9 \\times 10^{-3}\\)~J** (1). Allow ecf.']
            },
            {
              part: 'Calculate the greatest speed of the bob.',
              marks: 1, lines: 2,
              scheme: '\\(v = \\omega x_{0} = 3.5 \\times 0.060\\) = **0.21~m~s^{-1}** (1)'
            },
            {
              part: 'Use the total energy to determine how high the bob rises above its lowest point, and show that this agrees with the geometry of the swing.',
              marks: 2, lines: 5,
              scheme: ['\\(E_{\\mathrm{T}} = mgh\\), so \\(h = \\dfrac{5.5 \\times 10^{-3}}{0.25 \\times 9.8}\\) = 2.2~mm (1)', 'Angle \\(\\theta = \\dfrac{0.060}{0.80}\\) = 0.075~rad; \\(l(1 - \\cos\\theta) = 0.80(1 - \\cos 0.075)\\) = 2.2~mm, the same (1)']
            }
          ]
        },
        'break',
        {
          text: 'A body of mass 0.50~kg moves with simple harmonic motion. The graph shows how its potential energy \\(E_{\\mathrm{p}}\\) varies with its displacement \\(x\\).',
          body: [
            {
              figure: 'graph', size: [110, 50],
              x: { min: -0.08, max: 0.08, major: 0.02, minor: 2, label: '*x* / m', decimals: 2 },
              y: { min: 0, max: 0.05, major: 0.01, minor: 2, label: '*E*_{p} / J', decimals: 2 },
              path: Array.from({ length: 81 }, (_, i) => { const x = -0.08 + i * 0.002; return [x, 6.25 * x * x]; })
            },
            {
              part: 'State the amplitude and the total energy of the oscillation.',
              marks: 2, lines: 2,
              scheme: 'Amplitude **0.080~m** (1); total energy **0.040~J**, the potential energy at the end (1)'
            },
            {
              part: 'Determine the angular frequency of the oscillation.',
              marks: 2, lines: 3,
              scheme: '\\(E_{\\mathrm{T}} = \\tfrac{1}{2} m \\omega^{2} x_{0}^{2}\\), so \\(\\omega = \\sqrt{\\dfrac{2 \\times 0.040}{0.50 \\times 0.080^{2}}}\\) (1); = **5.0~rad~s^{-1}** (1)'
            },
            {
              part: 'Determine the kinetic energy of the body when its displacement is 0.040~m.',
              marks: 2, lines: 3,
              scheme: '\\(E_{\\mathrm{p}}\\) = 0.010~J, read from the graph or from \\(\\tfrac{1}{2} m \\omega^{2} x^{2}\\) (1); \\(E_{\\mathrm{k}} = 0.040 - 0.010\\) = **0.030~J** (1)'
            },
            {
              part: 'On the graph, sketch how the kinetic energy of the body varies with its displacement.',
              marks: 2,
              scheme: ['An upside-down parabola, 0.040~J at \\(x\\) = 0 and zero at \\(\\pm\\)0.080~m (1)', 'Crossing the potential energy curve at 0.020~J, at \\(x = \\pm\\dfrac{0.080}{\\sqrt{2}}\\) = \\(\\pm\\)0.057~m (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A motion sensor records the displacement \\(x\\) and velocity \\(v\\) of an oscillating trolley.',
          body: [
            { table: { head: ['\\(x\\) / m', '0.020', '0.040', '0.060', '0.080', '0.090'], rows: [['\\(v\\) / m~s^{-1}', '0.59', '0.55', '0.48', '0.36', '0.26'], ['\\(x^{2}\\) / 10^{-3}~m^{2}', '0.40', '1.60', '3.60', '', ''], ['\\(v^{2}\\) / m^{2}~s^{-2}', '0.348', '0.303', '0.230', '', '']] } },
            {
              figure: 'graph', size: [100, 46],
              x: { min: 0, max: 9, major: 1, minor: 2, label: '*x*^{2} / 10^{-3}~m^{2}', decimals: 0 },
              y: { min: 0, max: 0.4, major: 0.05, minor: 2, label: '*v*^{2} / m^{2}~s^{-2}', decimals: 2 },
              points: [[0.4, 0.348], [1.6, 0.303], [3.6, 0.230]]
            },
            {
              part: 'Show that, for simple harmonic motion, \\(v^{2} = \\omega^{2} x_{0}^{2} - \\omega^{2} x^{2}\\).',
              marks: 1, lines: 2,
              scheme: 'Square \\(v = \\pm \\omega \\sqrt{x_{0}^{2} - x^{2}}\\) and expand (1)'
            },
            {
              part: 'Complete the table, and plot the two remaining points on the graph. Draw the line of best fit.',
              marks: 3,
              scheme: ['\\(x^{2}\\) = 6.40 and 8.10; \\(v^{2}\\) = 0.130 and 0.068 (1)', 'Both points plotted correctly (1); a single straight line of best fit (1)']
            },
            {
              part: 'Use the graph to determine the angular frequency and the amplitude of the trolley.',
              marks: 4, lines: 6,
              scheme: ['Gradient \\(= -\\omega^{2}\\), about \\(-36\\)~s^{-2} (1); \\(\\omega\\) = **6.0~rad~s^{-1}** (1). Accept 5.8 to 6.2~rad~s^{-1}.', 'Intercept \\(= \\omega^{2} x_{0}^{2}\\), about 0.36~m^{2}~s^{-2} (1); \\(x_{0} = \\dfrac{\\sqrt{0.36}}{6.0}\\) = **0.10~m** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'Two children sit on identical swings, each with a period of 3.0~s. Child A passes through the lowest point, moving forward, 0.50~s before child B does the same.',
          body: [
            {
              part: 'Calculate the phase difference between the two swings.',
              marks: 2, lines: 3,
              scheme: '\\(\\dfrac{\\Delta t}{T} \\times 2\\pi = \\dfrac{0.50}{3.0} \\times 2\\pi\\) (1); = **\\(\\dfrac{\\pi}{3}\\)~rad**, 1.0~rad (1)'
            },
            {
              part: 'Explain why the phase difference stays the same as the children swing.',
              marks: 1, lines: 2,
              scheme: 'The swings have the same period, so each completes the same fraction of a cycle in any time (1)'
            },
            {
              part: 'Child B is now pushed so that B is 1.5~s behind A. State the phase difference, and describe where B is when A is at its greatest forward displacement.',
              marks: 2, lines: 3,
              scheme: '\\(\\pi\\)~rad, in antiphase (1); B is at its greatest backward displacement (1)'
            },
            {
              part: 'State the phase difference between the velocity and the displacement of one swing.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{\\pi}{2}\\)~rad, the velocity leading (1)'
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the velocity \\(v\\) of an oscillator varies with time \\(t\\).',
          body: [
            {
              figure: 'graph', size: [120, 44],
              x: { min: 0, max: 3.0, major: 0.25, minor: 1, label: '*t* / s', decimals: 2 },
              y: { min: -0.6, max: 0.6, major: 0.2, minor: 4, label: '*v* / m~s^{-1}', decimals: 1 },
              line: [[0, 0], [3.0, 0]],
              path: Array.from({ length: 151 }, (_, i) => [i * 0.02, 0.40 * Math.cos(2 * Math.PI * i * 0.02 / 1.5)])
            },
            {
              part: 'State the greatest speed and the period of the oscillator.',
              marks: 2, lines: 2,
              scheme: '**0.40~m~s^{-1}** (1); **1.5~s** (1)'
            },
            {
              part: 'Determine the amplitude of the oscillation.',
              marks: 2, lines: 2,
              scheme: '\\(\\omega = \\dfrac{2\\pi}{1.5}\\) = 4.19~rad~s^{-1} (1); \\(x_{0} = \\dfrac{v_{\\max}}{\\omega} = \\dfrac{0.40}{4.19}\\) = **0.095~m** (1)'
            },
            {
              part: 'The displacement is given by \\(x = x_{0} \\sin (\\omega t + \\phi)\\). State the value of \\(\\phi\\), and explain your answer.',
              marks: 2, lines: 3,
              scheme: '\\(\\phi\\) = **0** (1): \\(v = \\omega x_{0} \\cos (\\omega t + \\phi)\\) is greatest and positive at \\(t\\) = 0, so \\(\\cos \\phi = 1\\) (1)'
            },
            {
              part: 'Calculate the greatest acceleration of the oscillator.',
              marks: 1, lines: 2,
              scheme: '\\(a = \\omega^{2} x_{0} = \\omega v_{\\max} = 4.19 \\times 0.40\\) = **1.7~m~s^{-2}** (1)'
            },
            {
              part: 'State one time on the graph at which the acceleration is greatest and positive.',
              marks: 1, lines: 1,
              scheme: '**1.125~s** (or 2.625~s): \\(x = -x_{0}\\) there, where \\(v\\) = 0 after a negative half-cycle (1)'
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
          text: 'A straight tunnel is drilled through the Earth between two cities P and Q, 1000~km apart. A train runs through the tunnel with no engine and no friction. Model the Earth as a uniform sphere of radius \\(R = 6.4 \\times 10^{6}\\)~m, in which the gravitational force on a mass \\(m\\) at a distance \\(r\\) from the center is \\(\\frac{mgr}{R}\\), directed toward the center.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="44mm" height="41.25mm" viewBox="0 0 64 60"><circle cx="28" cy="27" r="21" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><line x1="13.2" y1="12.1" x2="42.8" y2="12.1" stroke="#1b1b1b" stroke-width="0.5"/><circle cx="28" cy="27" r="0.8" fill="#1b1b1b"/><text x="29.3" y="30.5" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">center</text><text x="8.5" y="11" font-size="3.4" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><text x="45" y="11" font-size="3.4" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Q</text><text x="28" y="15.6" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">tunnel</text><text x="28" y="57" font-size="2.7" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#444">Diagram not to scale</text></svg>' },
            {
              part: 'Show that the train moves with simple harmonic motion along the tunnel, with \\(\\omega = \\sqrt{\\frac{g}{R}}\\).',
              marks: 3, lines: 4,
              scheme: ['At distance \\(x\\) from the midpoint of the tunnel, the component of the force along the tunnel is \\(\\dfrac{mgr}{R} \\times \\dfrac{x}{r} = \\dfrac{mg}{R} x\\) (1)', 'It points toward the midpoint, so \\(F = -\\dfrac{mg}{R} x\\) and \\(a = -\\dfrac{g}{R} x\\) (1)', 'This is \\(a = -\\omega^{2} x\\) with \\(\\omega^{2} = \\dfrac{g}{R}\\) (1)']
            },
            {
              part: 'Determine the time taken for the journey from P to Q, starting from rest.',
              marks: 2, lines: 2,
              scheme: '\\(T = \\dfrac{2\\pi}{\\omega} = 2\\pi\\sqrt{\\dfrac{6.4 \\times 10^{6}}{9.8}}\\) = 5080~s (1); P to Q is half a period: 2540~s, **about 42 minutes** (1)'
            },
            {
              part: 'Calculate the greatest speed of the train.',
              marks: 2, lines: 2,
              scheme: '\\(x_{0}\\) = 500~km, at the midpoint (1); \\(v = \\omega x_{0} = (1.24 \\times 10^{-3}) \\times (5.0 \\times 10^{5})\\) = **620~m~s^{-1}** (1)'
            },
            {
              part: 'Determine the time the train takes to travel the first 100~km from P.',
              marks: 2, lines: 3,
              scheme: 'Starting at \\(x = x_{0}\\): \\(x = x_{0} \\sin \\left(\\omega t + \\dfrac{\\pi}{2}\\right) = x_{0} \\cos \\omega t\\), with \\(x\\) = 400~km (1); \\(t = \\dfrac{1}{\\omega} \\cos^{-1} 0.80 = \\dfrac{0.644}{1.24 \\times 10^{-3}}\\) = **520~s** (1)'
            },
          ]
        },
        'break',
        {
          text: 'A block of mass 0.30~kg rests on a frictionless horizontal surface, attached to a spring of spring constant 120~N~m^{-1}. It is set oscillating. At \\(t\\) = 0 its displacement is +2.0~cm and its velocity is +0.30~m~s^{-1}.',
          body: [
            {
              part: 'Show that the amplitude of the oscillation is 2.5~cm.',
              marks: 2, lines: 3,
              scheme: '\\(\\omega = \\sqrt{\\dfrac{k}{m}} = \\sqrt{\\dfrac{120}{0.30}}\\) = 20~rad~s^{-1} (1); \\(v = \\omega \\sqrt{x_{0}^{2} - x^{2}}\\), so \\(x_{0} = \\sqrt{0.020^{2} + \\left(\\dfrac{0.30}{20}\\right)^{2}}\\) = 0.025~m (1)'
            },
            {
              part: 'Determine the phase angle \\(\\phi\\) in \\(x = x_{0} \\sin (\\omega t + \\phi)\\).',
              marks: 2, lines: 3,
              scheme: '\\(\\sin \\phi = \\dfrac{2.0}{2.5}\\) = 0.80 (1); \\(v\\) is positive, so \\(\\cos \\phi\\) is positive: \\(\\phi\\) = **0.93~rad** (1)'
            },
            {
              part: 'When the block is at \\(x = +x_{0}\\), a lump of putty of mass 0.30~kg is placed gently on it and sticks. Determine the new period and the new greatest speed.',
              marks: 3, lines: 5,
              scheme: ['\\(\\omega = \\sqrt{\\dfrac{120}{0.60}}\\) = 14.1~rad~s^{-1}, so \\(T = \\dfrac{2\\pi}{14.1}\\) = **0.44~s** (1)', 'The block was at rest, so the amplitude stays 0.025~m (1)', '\\(v = \\omega x_{0} = 14.1 \\times 0.025\\) = **0.35~m~s^{-1}** (1)']
            },
            {
              part: 'Instead, the putty is dropped vertically onto the block as it passes through \\(x\\) = 0. Determine the new amplitude.',
              marks: 3, lines: 5,
              scheme: ['Speed before: \\(\\omega x_{0} = 20 \\times 0.025\\) = 0.50~m~s^{-1}; horizontal momentum is conserved: \\(0.30 \\times 0.50 = 0.60v\\), \\(v\\) = 0.25~m~s^{-1} (1)', 'This is the new greatest speed, with \\(\\omega\\) = 14.1~rad~s^{-1} (1)', '\\(x_{0} = \\dfrac{v}{\\omega} = \\dfrac{0.25}{14.1}\\) = **0.018~m** (1)']
            }
          ]
        }
      ]
    }
  ]
});
