// C.4 deck slides 3–28 (Parts 1–3): how a standing wave forms, nodes and antinodes, amplitude and phase, standing and
// traveling waves compared, boundary conditions, harmonics on strings and in pipes open at both ends or closed at one,
// measuring the speed of sound with a resonance tube, natural and driving frequency, resonance, light, critical and
// heavy damping, the effect of damping on the resonance curve, and useful and destructive resonance. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Standing waves and resonance',
  file: 'C.4 - Standing Waves and Resonance',
  footer: 'Standing Waves and Resonance, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Take the speed of sound in air as 340~m~s^{-1} unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which two waves superpose to form a standing wave?',
          options: [
            'same frequency and amplitude, traveling in the same direction',
            'same frequency and amplitude, traveling in opposite directions',
            'different frequencies, traveling in opposite directions',
            'same frequency, different speeds, traveling in the same direction'
          ],
          answer: 'B',
          scheme: 'Usually a wave and its own reflection.'
        },
        {
          text: 'A standing wave of frequency 600~Hz forms on a string. Neighboring nodes are 0.25~m apart. What is the speed of the waves on the string?',
          options: ['150~m~s^{-1}', '300~m~s^{-1}', '600~m~s^{-1}', '1200~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Node to node is \\(\\frac{\\lambda}{2}\\), so \\(\\lambda\\) = 0.50~m; \\(v = f\\lambda = 600 \\times 0.50\\) = 300~m~s^{-1}.'
        },
        {
          text: 'Two points on a standing wave have exactly two nodes between them. What is the phase difference between their oscillations?',
          options: ['0', '\\(\\dfrac{\\pi}{2}\\) rad', '\\(\\pi\\) rad', '\\(\\dfrac{3\\pi}{2}\\) rad'],
          columns: 2,
          answer: 'A',
          scheme: 'Each node reverses the phase: two reversals bring it back in phase.'
        },
        {
          text: 'Which is a property of a standing wave but not of a traveling wave?',
          options: ['energy transferred along it', 'equal amplitude at every point', 'amplitude varying with position', 'phase changing steadily along it'],
          columns: 2,
          answer: 'C',
          scheme: 'Zero at the nodes, greatest at the antinodes.'
        },
        'break',
        {
          text: 'Twice in each cycle, every point on a string carrying a standing wave passes through its equilibrium position at the same instant. In what form is the energy of the oscillation at that instant?',
          options: ['all kinetic', 'all potential', 'half kinetic and half potential', 'there is no energy'],
          columns: 2,
          answer: 'A',
          scheme: 'The string is straight but every point except the nodes is moving.'
        },
        {
          text: 'A pipe of length \\(L\\) is closed at one end and open at the other. What is the wavelength of its first harmonic?',
          options: ['\\(\\dfrac{L}{4}\\)', '\\(\\dfrac{L}{2}\\)', '\\(2L\\)', '\\(4L\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'A node at the closed end and an antinode at the open end: a quarter of a wavelength.'
        },
        {
          text: 'A pipe 0.68~m long is open at both ends. What is the frequency of its first harmonic?',
          options: ['125~Hz', '250~Hz', '500~Hz', '1000~Hz'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\lambda_{1} = 2L\\) = 1.36~m; \\(f_{1} = \\dfrac{340}{1.36}\\) = 250~Hz.'
        },
        {
          text: 'A string fixed at both ends vibrates in its third harmonic. How many nodes are there on the string, including the two ends?',
          options: ['2', '3', '4', '6'],
          columns: 2,
          answer: 'C',
          scheme: 'Three loops need four nodes.'
        },
        {
          text: 'The first harmonic of a pipe closed at one end has a frequency of 120~Hz. Which frequency can the pipe **not** produce as a harmonic?',
          options: ['360~Hz', '600~Hz', '240~Hz', '840~Hz'],
          columns: 2,
          answer: 'C',
          scheme: 'Odd harmonics only: 120, 360, 600, 840~Hz; 240~Hz would be the second.'
        },
        'break',
        {
          text: 'The tension in a guitar string is increased, and the wave speed on the string increases. The length of the string is unchanged. What happens to the wavelength and the frequency of the first harmonic?',
          optionHead: ['Wavelength', 'Frequency'],
          options: [
            ['unchanged', 'increases'],
            ['unchanged', 'unchanged'],
            ['increases', 'increases'],
            ['increases', 'unchanged']
          ],
          answer: 'A',
          scheme: '\\(\\lambda_{1} = 2L\\) is fixed by the length; \\(f_{1} = \\dfrac{v}{2L}\\) rises.'
        },
        {
          text: 'A pipe open at both ends has the same first harmonic frequency as a pipe closed at one end. What is \\(\\dfrac{\\text{length of the open pipe}}{\\text{length of the closed pipe}}\\)?',
          options: ['\\(\\dfrac{1}{2}\\)', '1', '2', '4'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{v}{2L_{\\mathrm{o}}} = \\dfrac{v}{4L_{\\mathrm{c}}}\\), so \\(L_{\\mathrm{o}} = 2L_{\\mathrm{c}}\\).'
        },
        {
          text: 'A standing sound wave forms in a pipe. How do the air molecules move at a displacement antinode?',
          options: [
            'They oscillate across the pipe with the greatest amplitude.',
            'They oscillate along the pipe with the greatest amplitude.',
            'They do not move.',
            'They travel along the pipe at the speed of sound.'
          ],
          answer: 'B',
          scheme: 'Sound is longitudinal: the air moves to and fro along the length of the pipe.'
        },
        {
          text: 'A tuning fork of frequency 680~Hz is held over a tube whose lower end is in water. The tube is raised slowly. By how much does the length of the air column change between two neighboring positions where the sound is loudest?',
          options: ['0.125~m', '0.25~m', '0.50~m', '1.0~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\lambda = \\dfrac{340}{680}\\) = 0.50~m, and the change is \\(\\frac{\\lambda}{2}\\) = 0.25~m.'
        },
        'break',
        {
          text: 'A mass on a spring has a natural frequency of 2.0~Hz. It is driven by a vibrator at 1.5~Hz. At what frequency does the mass oscillate once its motion is steady?',
          options: ['0.5~Hz', '1.5~Hz', '2.0~Hz', '3.5~Hz'],
          columns: 2,
          answer: 'B',
          scheme: 'A driven system oscillates at the driving frequency.'
        },
        {
          text: 'The damping of a driven oscillator is increased. What happens to the height of the resonance peak and to the driving frequency at which the peak occurs?',
          optionHead: ['Peak height', 'Peak frequency'],
          options: [
            ['decreases', 'slightly higher'],
            ['decreases', 'slightly lower'],
            ['increases', 'slightly lower'],
            ['unchanged', 'unchanged']
          ],
          answer: 'B',
          scheme: 'A lower, broader peak, moved slightly to lower frequency.'
        },
        {
          text: 'A system is displaced and released. Which describes critical damping?',
          options: [
            'The system oscillates with an amplitude that decreases slowly.',
            'The system returns to equilibrium in the shortest time, without oscillating.',
            'The system returns to equilibrium slowly, without oscillating.',
            'The system oscillates with constant amplitude.'
          ],
          answer: 'B',
          scheme: 'Heavier damping than critical gives a slower return.'
        },
        {
          text: 'A lightly damped pendulum is released with an amplitude of 10~cm. After one oscillation its amplitude is 8.0~cm. The amplitude falls by the same fraction in every oscillation. What is the amplitude after three oscillations?',
          options: ['4.0~cm', '5.1~cm', '6.4~cm', '8.0~cm'],
          columns: 2,
          answer: 'B',
          scheme: '\\(10 \\times 0.80^{3}\\) = 5.1~cm.'
        },
        {
          text: 'In which situation is resonance a problem to be avoided?',
          options: [
            'a radio tuned to one station',
            'a column of air in a flute',
            'a car that shakes at one particular speed',
            'an MRI scanner'
          ],
          columns: 2,
          answer: 'C',
          scheme: 'An unbalanced wheel drives the car at its natural frequency at one speed.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A rope 1.2~m long is fixed at both ends and vibrates at 25~Hz. The graph shows the displacement of the rope against the position along it, at an instant when the displacement is greatest.',
          body: [
            {
              figure: 'graph', size: [120, 54],
              x: { min: 0, max: 1.2, major: 0.2, minor: 2, label: 'Position / m', decimals: 1 },
              y: { min: -6, max: 6, major: 2, minor: 2, label: 'Displacement / mm', decimals: 0 },
              line: [[0, 0], [1.2, 0]],
              path: Array.from({ length: 121 }, (_, i) => [i / 100, 5 * Math.sin(Math.PI * i / 40)])
            },
            {
              part: 'Determine the speed of the waves on the rope.',
              marks: 2, lines: 3,
              scheme: ['Three loops, each \\(\\frac{\\lambda}{2}\\): \\(\\lambda = \\dfrac{2 \\times 1.2}{3}\\) = 0.80~m (1)', '\\(v = f\\lambda = 25 \\times 0.80\\) = **20~m~s^{-1}** (1)']
            },
            {
              part: 'State the phase difference between the oscillations of the points at 0.2~m and 0.6~m, and between those at 0.2~m and 1.0~m.',
              marks: 2, lines: 2,
              scheme: ['0.2~m and 0.6~m: \\(\\pi\\) rad, neighboring loops (1)', '0.2~m and 1.0~m: 0, two nodes between them (1)']
            },
            {
              part: 'Draw, on the graph, the rope 0.020~s later.',
              marks: 1,
              scheme: 'Half a period later (\\(T\\) = 0.040~s): the same curve inverted, amplitude 5~mm (1)'
            },
            {
              part: 'Describe the rope 0.010~s after the instant shown, and state the form of the energy of the oscillation then.',
              marks: 2, lines: 3,
              scheme: ['A quarter of a period later: the rope is straight, every point at its equilibrium position (1)', 'Every point except the nodes is moving, fastest at the antinodes: the energy is all kinetic (1)']
            }
          ]
        },
        'break',
        {
          text: 'A microwave transmitter faces a flat metal plate. A small detector is moved along the line between them, and its reading rises and falls as it moves.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="120mm" height="34.3mm" viewBox="0 0 140 40"><rect x="4" y="12" width="18" height="14" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><polygon points="22,15 30,11 30,27 22,23" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><line x1="30" y1="19" x2="124" y2="19" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><rect x="124" y="4" width="3" height="30" fill="#bbb" stroke="#1b1b1b" stroke-width="0.4"/><line x1="72" y1="19" x2="72" y2="27" stroke="#1b1b1b" stroke-width="0.4"/><rect x="69" y="15.5" width="6" height="3.5" fill="#1b1b1b"/><line x1="60" y1="31" x2="84" y2="31" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="62.4,29.6 60,31 62.4,32.4" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="81.6,29.6 84,31 81.6,32.4" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="13" y="32" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">transmitter</text><text x="72" y="38" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">detector</text><text x="125.5" y="39" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">metal plate</text></svg>' },
            {
              part: 'Explain why the reading of the detector rises and falls as it moves.',
              marks: 2, lines: 3,
              scheme: ['The waves reflected by the plate superpose with the waves arriving from the transmitter, forming a standing wave (1)', 'The reading is least at the nodes and greatest at the antinodes, which are at fixed positions (1)']
            },
            {
              part: 'The student moves the detector from one minimum to the eleventh minimum along the line, a distance of 14.0~cm. Determine the wavelength of the microwaves.',
              marks: 2, lines: 2,
              scheme: ['From the first to the eleventh minimum is 10 half wavelengths (1)', '\\(\\lambda = \\dfrac{2 \\times 14.0}{10}\\) = **2.80~cm** (1)']
            },
            {
              part: 'Calculate the frequency of the microwaves.',
              marks: 1, lines: 2,
              scheme: '\\(f = \\dfrac{c}{\\lambda} = \\dfrac{3.00 \\times 10^{8}}{0.0280}\\) = **\\(1.07 \\times 10^{10}\\)~Hz** (1). Allow ecf.'
            },
            {
              part: 'Each position of the detector is read to ±0.1~cm. Determine the absolute uncertainty in the wavelength.',
              marks: 2, lines: 2,
              scheme: ['Uncertainty in the distance: ±0.2~cm (1)', '\\(\\lambda\\) is the distance multiplied by \\(\\frac{2}{10}\\), so its uncertainty is \\(\\dfrac{2 \\times 0.2}{10}\\) = **±0.04~cm** (1)']
            },
            {
              part: 'The reading at each minimum is small but not zero. Suggest why.',
              marks: 2, lines: 3,
              scheme: ['The reflected wave has a smaller amplitude than the incident wave: some energy is absorbed by the plate or spreads out (1)', 'So the two waves do not cancel completely at the nodes (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A violin string has a vibrating length of 0.33~m and is fixed at both ends. Its first harmonic has a frequency of 440~Hz.',
          body: [
            {
              part: 'Calculate the speed of the waves on the string.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda_{1} = 2L\\) = 0.66~m (1)', '\\(v = f\\lambda = 440 \\times 0.66\\) = **290~m~s^{-1}** (1)']
            },
            {
              part: 'State the frequencies of the second and third harmonics.',
              marks: 1, lines: 2,
              scheme: '880~Hz and 1320~Hz (1)'
            },
            {
              part: 'The violinist presses the string against the fingerboard to shorten its vibrating length. The first harmonic is now 587~Hz. The wave speed is unchanged. Calculate the new vibrating length.',
              marks: 2, lines: 3,
              scheme: ['\\(f_{1} = \\dfrac{v}{2L}\\), so \\(L = \\dfrac{v}{2f_{1}}\\) (1)', '\\(L = \\dfrac{290}{2 \\times 587}\\) = **0.25~m** (1). Allow ecf.']
            },
            {
              part: 'The string sounds its 440~Hz note. Calculate the wavelength of the sound in the air, and explain why it differs from the wavelength of the wave on the string.',
              marks: 2, lines: 4,
              scheme: ['\\(\\lambda = \\dfrac{v}{f} = \\dfrac{340}{440}\\) = **0.77~m** (1)', 'The frequency is the same, set by the string, but the speed of sound in air is different from the wave speed on the string (1)']
            },
            {
              part: 'The open string is bowed while the violinist touches it lightly one third of the way along. Determine the lowest frequency it can now sound.',
              marks: 2, lines: 4,
              scheme: ['The touch forces a node one third of the way along, so only harmonics with a node there remain: \\(n\\) = 3, 6, 9… (1)', 'Lowest: \\(3 \\times 440\\) = **1320~Hz** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A pipe 0.60~m long is closed at the left end and open at the right end. Each diagram shows the pipe.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="150mm" height="62mm" viewBox="0 0 150 62"><g stroke="#1b1b1b" fill="none"><line x1="20" y1="6" x2="140" y2="6" stroke-width="0.5"/><line x1="20" y1="22" x2="140" y2="22" stroke-width="0.5"/><line x1="20" y1="6" x2="20" y2="22" stroke-width="1.2"/><line x1="20" y1="34" x2="140" y2="34" stroke-width="0.5"/><line x1="20" y1="50" x2="140" y2="50" stroke-width="0.5"/><line x1="20" y1="34" x2="20" y2="50" stroke-width="1.2"/><line x1="20" y1="57" x2="140" y2="57" stroke-width="0.25"/><line x1="20" y1="55.6" x2="20" y2="58.4" stroke-width="0.25"/><line x1="140" y1="55.6" x2="140" y2="58.4" stroke-width="0.25"/></g><g font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><text x="6" y="15.2">(i)</text><text x="6" y="43.2">(ii)</text><text x="80" y="61" text-anchor="middle">0.60 m</text></g></svg>' },
            {
              part: 'On diagram (i), sketch the displacement of the air for the first harmonic. Label a node N and an antinode A.',
              marks: 2,
              scheme: ['A quarter of a wavelength: the curves meet at the closed end and are farthest apart at the open end (1)', 'N at the closed end and A at the open end (1)']
            },
            {
              part: 'Calculate the frequency of the first harmonic.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda_{1} = 4L\\) = 2.4~m (1)', '\\(f_{1} = \\dfrac{v}{\\lambda_{1}} = \\dfrac{340}{2.4}\\) = **140~Hz** (1)']
            },
            {
              part: 'On diagram (ii), sketch the displacement of the air for the next harmonic the pipe can produce, and calculate its frequency.',
              marks: 2, lines: 2,
              scheme: ['Three quarters of a wavelength: a node at the closed end, a node one third of the way from the open end, an antinode at the open end (1)', '\\(f_{3} = 3f_{1} = 3 \\times 141.7\\) = **425~Hz** (1). Allow ecf.']
            },
            {
              part: 'Explain why the pipe cannot produce a standing wave at twice the frequency of the first harmonic.',
              marks: 2, lines: 4,
              scheme: ['At \\(2f_{1}\\) the wavelength is \\(2L\\), so the pipe would hold half a wavelength (1)', 'That puts a node, or an antinode, at both ends, but the pipe needs a node at the closed end and an antinode at the open end (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student measures the shortest length \\(L\\) of an air column, closed at the bottom by water, that resonates with each of five tuning forks of frequency \\(f\\). The model is \\(L = \\dfrac{v}{4f} - e\\), where \\(e\\) is the end correction, the distance the antinode sits above the open end.',
          body: [
            { table: { head: ['\\(f\\) / Hz', '256', '320', '384', '448', '512'], rows: [['\\(\\frac{1}{f}\\) / \\(10^{-3}\\)~s', '3.91', '3.13', '2.60', '2.23', '1.95'], ['\\(L\\) / m', '0.321', '0.252', '0.211', '0.177', '0.155']] } },
            {
              figure: 'graph', size: [120, 60],
              x: { min: 0, max: 4, major: 0.5, minor: 5, label: '*f*^{-1} / 10^{-3}~s', decimals: 1 },
              y: { min: -0.04, max: 0.36, major: 0.04, minor: 4, label: '*L* / m', decimals: 2 },
              line: [[0, 0], [4, 0]],
              points: [[3.91, 0.321], [2.60, 0.211], [1.95, 0.155]]
            },
            {
              part: 'Plot the two missing points and draw the line of best fit. Extend it to meet the vertical axis.',
              marks: 2,
              scheme: ['Both points plotted correctly (1)', 'Straight line through the points, extended to cut the vertical axis just below zero (1)']
            },
            {
              part: 'Determine the speed of sound from the gradient of the line.',
              marks: 3, lines: 3,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{0.321 - 0.155}{(3.91 - 1.95) \\times 10^{-3}}\\) = 85~m~s^{-1} (1)', 'Gradient \\(= \\dfrac{v}{4}\\) (1)', '\\(v = 4 \\times 85\\) = **340~m~s^{-1}** (1). Accept 330–350~m~s^{-1}.']
            },
            {
              part: 'Determine the end correction \\(e\\).',
              marks: 1, lines: 1,
              scheme: 'The intercept is \\(-e\\): \\(e\\) = **0.011~m** (1). Accept 0.008–0.014~m.'
            },
            {
              part: 'Suggest how the student can locate each loudest position more precisely.',
              marks: 1, lines: 1,
              scheme: 'Approach each position from above and from below and take the average (1)'
            }
          ]
        },
        'break',
        {
          text: 'A mass hangs from a spring attached to a vibrator. The graph shows how the steady amplitude of the mass varies with the driving frequency of the vibrator.',
          body: [
            {
              figure: 'graph', size: [120, 56],
              x: { min: 0, max: 4, major: 0.5, minor: 5, label: 'Driving frequency / Hz', decimals: 1 },
              y: { min: 0, max: 50, major: 10, minor: 2, label: 'Amplitude / mm', decimals: 0 },
              path: Array.from({ length: 161 }, (_, i) => { const f = i / 40; return [f, 16 / Math.sqrt((4 - f * f) ** 2 + (0.2 * f) ** 2)]; })
            },
            {
              part: 'State the natural frequency of the mass–spring system.',
              marks: 1, lines: 1,
              scheme: '2.0~Hz, the frequency of the peak (1)'
            },
            {
              part: 'The vibrator runs at 3.0~Hz. State the frequency at which the mass oscillates.',
              marks: 1, lines: 1,
              scheme: '3.0~Hz: a driven system oscillates at the driving frequency (1)'
            },
            {
              part: 'Explain, in terms of energy, why the amplitude is greatest when the driving frequency equals the natural frequency.',
              marks: 2, lines: 3,
              scheme: ['At resonance the driving force always acts in the direction the mass is moving, so it does positive work through every cycle (1)', 'At other frequencies the force acts against the motion for part of each cycle and takes energy back, so less energy is transferred to the mass (1)']
            },
            {
              part: 'Explain why the amplitude at resonance does not keep growing.',
              marks: 1, lines: 3,
              scheme: 'The energy lost to resistance in each cycle grows with the amplitude, until it equals the energy supplied in each cycle (1)'
            },
            {
              part: 'The mass is placed in water, which increases the damping. Sketch, on the graph, how the amplitude now varies with driving frequency.',
              marks: 3,
              scheme: ['A lower peak (1)', 'A broader peak, the curve below the original everywhere and never crossing it (1)', 'The peak at a slightly lower frequency (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A pendulum swings in air. The graph shows its displacement against time after it is released.',
          body: [
            {
              figure: 'graph', size: [120, 45],
              x: { min: 0, max: 4, major: 0.4, minor: 4, label: 'Time / s', decimals: 1 },
              y: { min: -50, max: 50, major: 10, minor: 2, label: 'Displacement / mm', decimals: 0 },
              line: [[0, 0], [4, 0]],
              path: Array.from({ length: 401 }, (_, i) => { const t = i / 100; return [t, 40 * 0.85 ** (t / 0.8) * Math.cos(2 * Math.PI * t / 0.8)]; })
            },
            {
              part: 'Show that the amplitude falls by the same fraction in each oscillation.',
              marks: 2, lines: 3,
              scheme: ['Reads at least three successive peaks: 40, 34 and 29~mm (1)', '\\(\\dfrac{34}{40}\\) = 0.85 and \\(\\dfrac{29}{34}\\) = 0.85, the same (1)']
            },
            {
              part: 'Determine the amplitude after 8 oscillations.',
              marks: 1, lines: 1,
              scheme: '\\(40 \\times 0.85^{8}\\) = **11~mm** (1). Allow ecf.'
            },
            {
              part: 'The same pendulum is released from the same displacement with critical damping, and then with heavy damping. Sketch, on one set of axes, displacement against time for both. Label each line.',
              marks: 2, box: { height: 34 },
              scheme: ['Critical: falls smoothly to zero in the shortest time, without crossing the time axis (1)', 'Heavy: falls more slowly, staying above the critical line, without crossing the axis (1)']
            },
            {
              part: 'The suspension of a car is designed to be close to critical damping. Explain why.',
              marks: 2, lines: 3,
              scheme: ['With light damping the car would keep bouncing after a bump (1)', 'Critical damping returns it to its level in the shortest time without bouncing; heavy damping would return it slowly (1)']
            }
          ]
        },
        'break',
        {
          text: 'A footbridge has a natural frequency of vertical oscillation of 2.0~Hz. A crowd of people walks across it in step, at two steps per second.',
          body: [
            {
              part: 'Explain why the bridge may oscillate with a large amplitude.',
              marks: 2, lines: 4,
              scheme: ['The footsteps are a periodic driving force at 2.0~Hz, equal to the natural frequency (1)', 'Resonance: energy is transferred to the bridge most efficiently, so the amplitude grows large (1)']
            },
            {
              part: 'Suggest two changes engineers could make to the bridge to reduce the problem.',
              marks: 2, lines: 4,
              scheme: ['Change the mass or stiffness of the bridge so that its natural frequency moves away from walking frequencies (1)', 'Add dampers, to lower the resonance peak (1)']
            },
            {
              part: 'A singer breaks a wine glass with a loud note at exactly the natural frequency of the glass. A note a little higher or lower has no effect. Explain these observations in terms of damping.',
              marks: 2, lines: 4,
              scheme: ['A glass has very little damping, so its resonance peak is very tall and the amplitude at resonance can be large enough to break it (1)', 'Light damping also makes the peak very narrow, so slightly different frequencies give only a small amplitude (1)']
            },
            {
              part: 'Describe one useful application of resonance. State what provides the driving force and what resonates.',
              marks: 2, lines: 4,
              scheme: ['A suitable application, such as a radio tuner, a musical instrument or an MRI scanner (1)', 'The driver and the resonator correctly identified, such as: the radio waves drive a circuit that resonates at one station’s frequency; the vibrating string drives the body of a guitar; radio waves drive the nuclei (1)']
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
          text: 'A loudspeaker is held at the open end of a tube of unknown type, and its frequency is slowly increased. Between 200~Hz and 650~Hz, the only resonances are at 255~Hz, 425~Hz and 595~Hz.',
          body: [
            {
              part: 'Deduce whether the tube is closed at one end or open at both ends, and determine the frequency of its first harmonic.',
              marks: 3, lines: 5,
              scheme: ['The resonances are 170~Hz apart, so they are two harmonics apart for a closed tube, or one apart for an open tube (1)', 'An open tube with \\(f_{1}\\) = 170~Hz would also resonate at 340~Hz and 510~Hz, which are not observed; the frequencies are in the ratio 3 : 5 : 7 (1)', 'Closed at one end, with \\(f_{1}\\) = **85~Hz** (1)']
            },
            {
              part: 'Calculate the effective length of the air column.',
              marks: 1, lines: 2,
              scheme: '\\(L = \\dfrac{v}{4f_{1}} = \\dfrac{340}{4 \\times 85}\\) = **1.00~m** (1). Allow ecf.'
            },
            {
              part: 'The tube is measured to be 0.980~m long. The antinode at an open end sits about \\(0.3d\\) beyond it, where \\(d\\) is the diameter of the tube. Estimate \\(d\\).',
              marks: 2, lines: 3,
              scheme: ['End correction \\(1.00 - 0.980\\) = 0.020~m (1)', '\\(d = \\dfrac{0.020}{0.3}\\) = **0.067~m** (1)']
            },
            {
              part: 'The closed end of the tube is opened. Predict the frequencies of the resonances between 200~Hz and 650~Hz.',
              marks: 3, lines: 6,
              scheme: ['Two open ends: effective length \\(0.980 + 2 \\times 0.020\\) = 1.02~m (1)', '\\(f_{1} = \\dfrac{v}{2L} = \\dfrac{340}{2 \\times 1.02}\\) = 167~Hz, with every harmonic (1)', '**333~Hz and 500~Hz** (1). Allow 347~Hz and 520~Hz (end correction ignored, \\(L\\) = 0.980~m), or 340~Hz and 510~Hz (\\(L\\) = 1.00~m), for 2 marks.']
            }
          ]
        },
        'break',
        {
          text: 'A car bounces on its springs with a natural frequency of 1.2~Hz. It drives at constant speed along a road crossed by low ridges 12~m apart.',
          body: [
            {
              part: 'Explain why the car bounces strongly at one particular speed.',
              marks: 2, lines: 3,
              scheme: ['The ridges give the car a periodic push, with a frequency of \\(\\dfrac{\\text{speed}}{12~\\mathrm{m}}\\) that rises with speed (1)', 'At one speed this equals the natural frequency of the car: resonance (1)']
            },
            {
              part: 'Determine this speed.',
              marks: 2, lines: 3,
              scheme: ['\\(f = \\dfrac{v}{d}\\), so \\(v = fd\\) (1)', '\\(v = 1.2 \\times 12\\) = **14~m~s^{-1}** (1)']
            },
            {
              part: 'The car has a mass of 1100~kg. Passengers and luggage add 320~kg. The natural frequency is proportional to \\(\\dfrac{1}{\\sqrt{m}}\\), where \\(m\\) is the total mass. Determine the speed at which the loaded car bounces most strongly.',
              marks: 3, lines: 4,
              scheme: ['\\(f = 1.2 \\times \\sqrt{\\dfrac{1100}{1420}}\\) (1)', '= 1.06~Hz (1)', '\\(v = 1.06 \\times 12\\) = **13~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'The shock absorbers of the car wear out, so its damping becomes lighter. Discuss how this changes the bouncing of the car over the ridges, both at the speed found in (b) and at other speeds.',
              marks: 2, lines: 4,
              scheme: ['At the resonant speed the amplitude of bouncing is larger, because the resonance peak is taller (1)', 'At speeds well away from it there is little change, because lighter damping also makes the peak narrower (1)']
            }
          ]
        }
      ]
    }
  ]
});
