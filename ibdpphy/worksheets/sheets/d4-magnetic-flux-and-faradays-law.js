// D.4 deck slides 3–12 (Part 1, HL only): inducing an emf by relative motion, emf and current, magnetic flux
// Φ = BA cos θ and the weber, flux linkage, Faraday’s law, changing B, A or θ, a search coil in a solenoid, and
// flux–time and emf–time graphs (gradient and area). Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Magnetic flux and Faraday’s law',
  file: 'D.4 - Magnetic Flux and Faraday’s Law',
  footer: 'Magnetic Flux and Faraday’s Law, DP Physics: HL Practice',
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
          text: 'Which unit is equivalent to the weber?',
          options: ['T~m^{2}', 'T~m^{-2}', 'V~s^{-1}', 'A~m'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\Phi = BA\\cos\\theta\\): tesla times square meters.'
        },
        {
          text: 'A loop of area 0.050~m^{2} is in a uniform magnetic field of 0.40~T. The normal to the loop is at 30° to the field. What is the magnetic flux through the loop?',
          options: ['0.010~Wb', '0.017~Wb', '0.020~Wb', '0.080~Wb'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Phi = BA\\cos\\theta = 0.40 \\times 0.050 \\times \\cos 30^{\\circ}\\) = 0.017~Wb.'
        },
        {
          text: 'A loop of area 0.020~m^{2} is in a uniform magnetic field of 0.60~T. The plane of the loop is at 30° to the field. What is the magnetic flux through the loop?',
          options: ['zero', '\\(6.0 \\times 10^{-3}\\)~Wb', '\\(1.0 \\times 10^{-2}\\)~Wb', '\\(1.2 \\times 10^{-2}\\)~Wb'],
          columns: 2,
          answer: 'B',
          scheme: 'The normal is at 60° to the field: \\(0.60 \\times 0.020 \\times \\cos 60^{\\circ}\\) = \\(6.0 \\times 10^{-3}\\)~Wb.'
        },
        {
          text: 'A coil of 200 turns, each of area 5.0~cm^{2}, faces a uniform magnetic field of 0.12~T. What is the flux linkage of the coil?',
          options: ['\\(6.0 \\times 10^{-5}\\)~Wb', '\\(1.2 \\times 10^{-2}\\)~Wb', '1.2~Wb', '120~Wb'],
          columns: 2,
          answer: 'B',
          scheme: '\\(N\\Phi = NBA = 200 \\times 0.12 \\times (5.0 \\times 10^{-4})\\) = \\(1.2 \\times 10^{-2}\\)~Wb.'
        },
        'break',
        {
          text: 'A flat coil lies with its plane along the field lines of a magnetic field. The field strength is increased steadily. What is the induced emf?',
          options: [
            'zero, because the flux through the coil stays zero',
            'constant, because the field increases steadily',
            'increasing, because the field increases',
            'zero, because the field is uniform'
          ],
          answer: 'A',
          scheme: '\\(\\theta = 90^{\\circ}\\), so \\(\\Phi = BA\\cos\\theta\\) is zero whatever \\(B\\) is.'
        },
        {
          text: 'In which situation is no emf induced in a coil?',
          options: [
            'The coil moves toward a stationary magnet.',
            'A magnet moves away from a stationary coil.',
            'The coil and a magnet move side by side with the same velocity.',
            'The current in a nearby coil is switched off.'
          ],
          answer: 'C',
          scheme: 'There is no relative motion, so the flux through the coil does not change.'
        },
        {
          text: 'The ends of a coil are not connected to anything. A magnet is pushed into the coil. Which is correct while the magnet moves?',
          optionHead: ['Emf across the ends of the coil', 'Current in the coil'],
          options: [
            ['yes', 'yes'],
            ['yes', 'no'],
            ['no', 'yes'],
            ['no', 'no']
          ],
          answer: 'B',
          scheme: 'The changing flux induces an emf; the circuit is not complete, so no current flows.'
        },
        {
          text: 'A change of flux through a coil induces an emf of magnitude \\(\\varepsilon\\). The number of turns is doubled and the same change of flux happens in half the time. What is the new magnitude of the emf?',
          options: ['\\(\\dfrac{\\varepsilon}{4}\\)', '\\(\\varepsilon\\)', '\\(2\\varepsilon\\)', '\\(4\\varepsilon\\)'],
          columns: 2,
          answer: 'D',
          scheme: '\\(|\\varepsilon| = N\\dfrac{|\\Delta\\Phi|}{\\Delta t}\\): \\(N\\) doubles and \\(\\Delta t\\) halves, a factor of 4.'
        },
        {
          text: 'The flux through each turn of a coil of 500 turns falls steadily from 2.0~mWb to 0.50~mWb in 0.30~s. What is the magnitude of the induced emf?',
          options: ['0.83~V', '2.5~V', '3.3~V', '4.2~V'],
          columns: 2,
          answer: 'B',
          scheme: '\\(N\\dfrac{|\\Delta\\Phi|}{\\Delta t} = \\dfrac{500 \\times (1.5 \\times 10^{-3})}{0.30}\\) = 2.5~V.'
        },
        'break',
        {
          text: 'Which unit is equivalent to the volt?',
          options: ['Wb~s', 'Wb~s^{-1}', 'T~m^{2}~s', 'T~m^{-2}~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Emf is a rate of change of flux linkage: Wb~s^{-1} = T~m^{2}~s^{-1} = V.'
        },
        {
          text: 'The flux through a coil rises at a steady rate for 2~s, stays constant for 2~s, then falls to its starting value at twice the rate at which it rose. Which describes the induced emf?',
          options: [
            'constant, then zero, then twice as large and of opposite sign',
            'constant, then zero, then twice as large and of the same sign',
            'increasing, then constant, then decreasing',
            'constant, then largest, then of opposite sign and the same size'
          ],
          answer: 'A',
          scheme: 'The emf is minus the gradient of the flux–time graph, section by section.'
        },
        {
          text: 'The flux linkage of a coil falls at a steady rate from 0.040~Wb to zero in 0.020~s. What is the magnitude of the induced emf?',
          options: ['\\(8.0 \\times 10^{-4}\\)~V', '0.50~V', '2.0~V', '20~V'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{|\\Delta(N\\Phi)|}{\\Delta t} = \\dfrac{0.040}{0.020}\\) = 2.0~V.'
        },
        {
          text: 'What is represented by the area between an emf–time graph for a coil and the time axis?',
          options: ['the change in flux linkage', 'the rate of change of flux linkage', 'the charge that flows', 'the energy transferred'],
          columns: 2,
          answer: 'A',
          scheme: 'Emf is the rate of change of flux linkage, so emf \\(\\times\\) time is the change in flux linkage.'
        },
        'break',
        {
          text: 'A coil of 100 turns and area 0.010~m^{2} faces a uniform field of 0.050~T. It is turned until its plane lies along the field, in 0.10~s. What is the magnitude of the average induced emf?',
          options: ['zero', '0.050~V', '0.50~V', '5.0~V'],
          columns: 2,
          answer: 'C',
          scheme: 'The flux linkage falls from \\(NBA\\) = 0.050~Wb to zero: \\(\\dfrac{0.050}{0.10}\\) = 0.50~V.'
        },
        {
          text: 'A coil of 20 turns and area 0.010~m^{2} faces a uniform field of 0.30~T. It is turned over through 180° in 0.050~s. What is the magnitude of the average induced emf?',
          options: ['zero', '1.2~V', '2.4~V', '4.8~V'],
          columns: 2,
          answer: 'C',
          scheme: 'The flux through the coil reverses, so \\(|\\Delta\\Phi| = 2BA\\): \\(\\dfrac{20 \\times 2 \\times 0.30 \\times 0.010}{0.050}\\) = 2.4~V.'
        },
        {
          text: 'A loop of flexible wire faces a uniform field of 0.25~T. The loop is squeezed so that its area falls steadily from 0.040~m^{2} to 0.010~m^{2} in 0.50~s. What is the magnitude of the induced emf?',
          options: ['5.0~mV', '7.5~mV', '15~mV', '20~mV'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{B|\\Delta A|}{\\Delta t} = \\dfrac{0.25 \\times 0.030}{0.50}\\) = 0.015~V.'
        },
        {
          text: 'A small search coil sits inside a solenoid, facing along its axis. Which current in the solenoid induces a constant emf in the search coil that is not zero?',
          options: [
            'a large constant current',
            'a current that increases at a constant rate',
            'a current that was switched off long before',
            'a current that changes direction regularly'
          ],
          answer: 'B',
          scheme: 'The field, and so the flux, then changes at a constant rate.'
        },
        {
          text: 'The normal to a coil is at 60° to a uniform magnetic field. The coil is turned so that it faces the field. What is \\(\\dfrac{\\text{new flux}}{\\text{original flux}}\\)?',
          options: ['\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{\\sqrt{3}}{2}\\)', '\\(\\sqrt{3}\\)', '2'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\dfrac{\\cos 0^{\\circ}}{\\cos 60^{\\circ}} = \\dfrac{1}{0.5}\\) = 2.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A student pushes the north pole of a bar magnet into a coil connected to a sensitive ammeter. While the magnet moves, the needle deflects to the right.',
          body: [
            {
              part: 'State what the needle shows while the magnet is held at rest inside the coil. Give a reason.',
              marks: 1, lines: 2,
              scheme: 'No deflection: the flux through the coil is not changing (1)'
            },
            {
              part: 'The magnet is then pulled out of the coil. State and explain the deflection of the needle.',
              marks: 2, lines: 2,
              scheme: ['To the left (1)', 'The flux through the coil now decreases, so the change of flux, and the emf, reverse (1)']
            },
            {
              part: 'Suggest two changes that would give a larger deflection when the magnet is pushed in.',
              marks: 2, lines: 3,
              scheme: ['Any two (1)(1): push the magnet in faster; use a stronger magnet; use a coil with more turns']
            },
            {
              part: 'The magnet is held still and the coil is moved toward it at the same speed. State and explain what the needle shows.',
              marks: 2, lines: 2,
              scheme: ['The same deflection, to the right (1)', 'Only the relative motion matters: the flux through the coil changes at the same rate (1)']
            },
            {
              part: 'The ammeter is disconnected, leaving the ends of the coil apart. Explain whether there is an emf, and whether there is a current, as the magnet is pushed in.',
              marks: 2, lines: 4,
              scheme: ['An emf: the flux through the coil is still changing (1)', 'No current: the circuit is not complete (1)']
            }
          ]
        },
        'break',
        {
          text: 'A flat rectangular coil of 120 turns measures 8.0~cm by 5.0~cm. It is in a uniform magnetic field of 0.15~T.',
          body: [
            {
              part: 'The coil faces the field squarely. Show that the flux through the coil is \\(6.0 \\times 10^{-4}\\)~Wb.',
              marks: 2, lines: 2,
              scheme: ['\\(A = 0.080 \\times 0.050 = 4.0 \\times 10^{-3}\\)~m^{2} (1)', '\\(\\Phi = BA\\cos\\theta = 0.15 \\times (4.0 \\times 10^{-3}) \\times \\cos 0^{\\circ}\\) = \\(6.0 \\times 10^{-4}\\)~Wb (1)']
            },
            {
              part: 'Calculate the flux linkage of the coil in this position.',
              marks: 1, lines: 2,
              scheme: '\\(N\\Phi = 120 \\times (6.0 \\times 10^{-4})\\) = **0.072~Wb** (1)'
            },
            { p: 'The coil is turned so that its plane makes an angle of 40° with the field, as shown edge-on below.' },
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="32mm" viewBox="0 0 80 40"><g stroke="#1b1b1b" stroke-width="0.3" fill="none"><line x1="4" y1="5" x2="72" y2="5"/><line x1="4" y1="13" x2="72" y2="13"/><line x1="4" y1="27" x2="72" y2="27"/><line x1="4" y1="35" x2="72" y2="35"/><polyline points="17.6,3.9 20,5 17.6,6.1"/><polyline points="17.6,11.9 20,13 17.6,14.1"/><polyline points="17.6,25.9 20,27 17.6,28.1"/><polyline points="17.6,33.9 20,35 17.6,36.1"/><polyline points="61.6,3.9 64,5 61.6,6.1"/><polyline points="61.6,11.9 64,13 61.6,14.1"/><polyline points="61.6,25.9 64,27 61.6,28.1"/><polyline points="61.6,33.9 64,35 61.6,36.1"/></g><line x1="40" y1="20" x2="52" y2="20" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.2 1"/><line x1="28.5" y1="29.6" x2="51.5" y2="10.4" stroke="#1b1b1b" stroke-width="1.2"/><path d="M48,20 A8,8 0 0,0 46.13,14.86" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="49" y="18.3" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">40°</text><text x="74" y="14" font-size="3.3" font-style="italic" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><text x="4" y="21" font-size="2.8" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">coil, edge-on</text><line x1="22" y1="22" x2="31" y2="26.5" stroke="#1b1b1b" stroke-width="0.2"/></svg>' },
            {
              part: 'Calculate the flux through the coil in this position.',
              marks: 2, lines: 2,
              scheme: ['The normal is at 50° to the field (1)', '\\(\\Phi = 0.15 \\times (4.0 \\times 10^{-3}) \\times \\cos 50^{\\circ}\\) = **\\(3.9 \\times 10^{-4}\\)~Wb** (1)']
            },
            {
              part: 'Starting from the position in (a), the coil is turned steadily until its plane lies along the field. This takes 0.25~s. Determine the magnitude of the average emf induced.',
              marks: 2, lines: 2,
              scheme: ['The flux linkage falls from 0.072~Wb to zero (1)', '\\(|\\varepsilon| = N\\dfrac{|\\Delta\\Phi|}{\\Delta t} = \\dfrac{0.072}{0.25}\\) = **0.29~V** (1). Allow ecf from (b).']
            },
            {
              part: 'Sketch a graph of the flux through the coil against the angle \\(\\theta\\) between the field and the normal to the coil, from \\(\\theta\\) = 0° to \\(\\theta\\) = 90°.',
              marks: 2, box: { height: 26 },
              scheme: ['Starts at \\(6.0 \\times 10^{-4}\\)~Wb at 0° and falls to zero at 90° (1)', 'A cosine curve: flat at 0°, steepest at 90°, not a straight line (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A small search coil of 400 turns and area 2.0~cm^{2} sits inside a solenoid, with its plane at right angles to the axis of the solenoid. The graph shows how the magnetic field \\(B\\) inside the solenoid varies with time \\(t\\).',
          body: [
            {
              figure: 'graph', size: [100, 30],
              x: { min: 0, max: 70, major: 10, minor: 2, label: '*t* / ms', decimals: 0 },
              y: { min: 0, max: 0.08, major: 0.02, minor: 2, label: '*B* / T', decimals: 2 },
              path: [[0, 0], [20, 0.06], [50, 0.06], [60, 0], [70, 0]]
            },
            {
              part: 'Calculate the greatest flux linkage of the search coil.',
              marks: 2, lines: 2,
              scheme: ['\\(A = 2.0 \\times 10^{-4}\\)~m^{2} (1)', '\\(NBA = 400 \\times 0.060 \\times (2.0 \\times 10^{-4})\\) = **\\(4.8 \\times 10^{-3}\\)~Wb** (1)']
            },
            {
              part: 'Determine the magnitude of the emf induced between \\(t\\) = 0 and \\(t\\) = 20~ms, and between \\(t\\) = 50~ms and \\(t\\) = 60~ms.',
              marks: 3, lines: 3,
              scheme: ['\\(|\\varepsilon| = N\\dfrac{|\\Delta\\Phi|}{\\Delta t} = \\dfrac{4.8 \\times 10^{-3}}{0.020}\\) (1); = **0.24~V** (1). Allow ecf from (a).', '\\(\\dfrac{4.8 \\times 10^{-3}}{0.010}\\) = **0.48~V** (1)']
            },
            {
              part: 'On the axes, sketch the graph of the emf \\(\\varepsilon\\) induced in the search coil from \\(t\\) = 0 to \\(t\\) = 70~ms.',
              marks: 3,
              scheme: ['A constant emf of 0.24~V from 0 to 20~ms (1)', 'Zero from 20~ms to 50~ms and after 60~ms (1)', 'A constant 0.48~V of the opposite sign from 50~ms to 60~ms (1). Either overall sign; the graph shows \\(\\varepsilon = -N\\frac{\\Delta\\Phi}{\\Delta t}\\).'],
              schemeFigure: {
                figure: 'graph', size: [100, 36],
                x: { min: 0, max: 70, major: 10, minor: 2, label: '*t* / ms', decimals: 0 },
                y: { min: -0.6, max: 0.6, major: 0.2, minor: 2, label: '*ε* / V', decimals: 1 },
                line: [[0, 0], [70, 0]],
                path: [[0, -0.24], [20, -0.24], [20, 0], [50, 0], [50, 0.48], [60, 0.48], [60, 0], [70, 0]]
              }
            },
            {
              figure: 'graph', size: [100, 38],
              x: { min: 0, max: 70, major: 10, minor: 2, label: '*t* / ms', decimals: 0 },
              y: { min: -0.6, max: 0.6, major: 0.2, minor: 2, label: '*ε* / V', decimals: 1 },
              line: [[0, 0], [70, 0]]
            },
          ]
        },
        'break',
        {
          text: 'The current in an electromagnet is switched off. The graph shows how the flux linkage \\(N\\Phi\\) of a nearby coil then varies with time \\(t\\).',
          body: [
            {
              figure: 'graph', size: [120, 56],
              x: { min: 0, max: 0.6, major: 0.1, minor: 5, label: '*t* / s', decimals: 1 },
              y: { min: 0, max: 60, major: 10, minor: 5, label: '*N*Φ / mWb', decimals: 0 },
              path: Array.from({ length: 61 }, (_, i) => [i / 100, 60 * Math.exp(-i / 20)])
            },
            {
              part: 'State how the graph shows that an emf is induced in the coil throughout this time.',
              marks: 1, lines: 2,
              scheme: 'The flux linkage is changing: the gradient is never zero (1)'
            },
            {
              part: 'State the time at which the induced emf is largest. Explain your answer.',
              marks: 2, lines: 2,
              scheme: ['At \\(t\\) = 0 (1)', 'The graph is steepest there, and the emf is the magnitude of the gradient (1)']
            },
            {
              part: 'By drawing a tangent, determine the magnitude of the emf at \\(t\\) = 0.20~s.',
              marks: 3, lines: 4,
              scheme: ['A tangent drawn at \\(t\\) = 0.20~s (1)', 'Gradient about \\(-\\dfrac{0.044}{0.40}\\)~Wb~s^{-1}, from the tangent’s intercepts (1)', '\\(|\\varepsilon|\\) = **0.11~V** (1). Accept 0.09–0.13~V.']
            },
            {
              part: 'Calculate the magnitude of the average emf between \\(t\\) = 0 and \\(t\\) = 0.60~s.',
              marks: 2, lines: 2,
              scheme: ['\\(|\\Delta(N\\Phi)| = 60 - 3\\) = 57~mWb (1)', '\\(\\dfrac{0.057}{0.60}\\) = **0.095~V** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'At a place on the Earth the magnetic field has a strength of \\(5.0 \\times 10^{-5}\\)~T and points down at 60° below the horizontal. A flat coil of 500 turns and area 0.020~m^{2} lies on a horizontal bench.',
          body: [
            {
              part: 'Show that the flux through each turn of the coil is about \\(8.7 \\times 10^{-7}\\)~Wb.',
              marks: 2, lines: 3,
              scheme: ['The normal to the coil is vertical, at 30° to the field (1)', '\\(\\Phi = BA\\cos\\theta = (5.0 \\times 10^{-5}) \\times 0.020 \\times \\cos 30^{\\circ}\\) = \\(8.7 \\times 10^{-7}\\)~Wb (1)']
            },
            {
              part: 'The coil is turned over in 0.20~s, so that it lies flat on the bench again. Determine the magnitude of the average emf induced.',
              marks: 3, lines: 5,
              scheme: ['The flux through the coil reverses, so \\(|\\Delta\\Phi| = 2\\Phi\\) (1)', '\\(N|\\Delta\\Phi| = 500 \\times 2 \\times (8.7 \\times 10^{-7}) = 8.7 \\times 10^{-4}\\)~Wb (1)', '\\(|\\varepsilon| = \\dfrac{8.7 \\times 10^{-4}}{0.20}\\) = **\\(4.3 \\times 10^{-3}\\)~V** (1). Allow ecf.']
            },
            {
              part: 'The coil is instead spun on the bench about a vertical axis, staying flat. Explain why no emf is induced.',
              marks: 2, lines: 3,
              scheme: ['The area of the coil and the angle between its normal and the field do not change (1)', 'So the flux is constant and no emf is induced (1)']
            }
          ]
        },
        'break',
        {
          text: 'When an MRI scanner is started, the magnetic field inside it rises steadily from zero to 1.5~T in 3.0~s.',
          body: [
            {
              part: 'Show that T~m^{2}~s^{-1} is equivalent to V, by expressing both in SI base units.',
              marks: 3, lines: 5,
              scheme: ['From \\(F = BIL\\), T = N~A^{-1}~m^{-1} = kg~s^{-2}~A^{-1} (1)', 'So T~m^{2}~s^{-1} = kg~m^{2}~s^{-3}~A^{-1} (1)', 'V = W~A^{-1} = J~s^{-1}~A^{-1} = kg~m^{2}~s^{-3}~A^{-1}, the same (1)']
            },
            {
              part: 'A loop of tissue in a patient’s body, of radius 0.10~m, faces the field. Calculate the emf induced around the loop.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta\\Phi = \\Delta B \\times \\pi r^{2} = 1.5 \\times \\pi \\times 0.10^{2} = 0.047\\)~Wb (1)', '\\(|\\varepsilon| = \\dfrac{0.047}{3.0}\\) = **0.016~V** (1)']
            },
            {
              part: 'A metal ring of radius 1.0~cm and resistance 2.0~mΩ faces the field. Calculate the current induced in the ring.',
              marks: 2, lines: 3,
              scheme: ['\\(|\\varepsilon| = \\dfrac{1.5 \\times \\pi \\times 0.010^{2}}{3.0} = 1.6 \\times 10^{-4}\\)~V (1)', '\\(I = \\dfrac{\\varepsilon}{R} = \\dfrac{1.6 \\times 10^{-4}}{2.0 \\times 10^{-3}}\\) = **0.079~A** (1)']
            },
            {
              part: 'In an emergency the field can be removed in 0.020~s. Suggest why patients must not wear metal rings in the scanner.',
              marks: 1, lines: 2,
              scheme: 'The flux would change 150 times faster, inducing an emf and current 150 times larger, which heats the ring (1)'
            }
          ]
        },
        'break',
        {
          text: 'A magnet is pushed into a coil connected to a data logger. The graph shows how the emf \\(\\varepsilon\\) induced in the coil varies with time \\(t\\).',
          body: [
            {
              figure: 'graph', size: [120, 60],
              x: { min: 0, max: 0.4, major: 0.05, minor: 5, label: '*t* / s', decimals: 2 },
              y: { min: 0, max: 0.8, major: 0.1, minor: 5, label: '*ε* / V', decimals: 1 },
              path: [[0, 0], [0.05, 0], [0.15, 0.30], [0.25, 0], [0.4, 0]]
            },
            {
              part: 'Determine the change in flux linkage of the coil.',
              marks: 3, lines: 4,
              scheme: ['The change in flux linkage is the area under the graph (1)', '\\(\\tfrac{1}{2} \\times 0.20 \\times 0.30\\) (1)', '= **0.030~Wb** (1)']
            },
            {
              part: 'The magnet is pushed in again, from the same start to the same end position, twice as fast. Sketch, on the same axes, the new graph of emf against time.',
              marks: 2,
              scheme: ['A peak of 0.60~V (1)', 'Lasting 0.10~s, half as long (1)']
            },
            {
              part: 'Explain why the area under your graph in (b) is equal to the area under the original graph.',
              marks: 1, lines: 2,
              scheme: 'The magnet starts and ends in the same places, so the change in flux linkage is the same (1)'
            },
            {
              part: 'A student claims that if the magnet were left inside the coil, the emf would stay at 0.30~V. Explain why the student is wrong.',
              marks: 1, lines: 2,
              scheme: 'With the magnet at rest the flux is constant, so the emf is zero (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student tests Faraday’s law with a search coil of area 1.8~cm^{2} inside a solenoid, facing along its axis. The current in the solenoid is made to rise so that the field inside increases at a constant rate \\(\\frac{\\Delta B}{\\Delta t}\\). The student measures the emf \\(\\varepsilon\\) for several rates. Each emf has an uncertainty of ±0.5~mV.',
          body: [
            { table: { head: ['\\(\\frac{\\Delta B}{\\Delta t}\\) / T~s^{-1}', '0.10', '0.20', '0.30', '0.40', '0.50'], rows: [['\\(\\varepsilon\\) / mV', '4.8', '8.7', '13.9', '17.6', '22.8']] } },
            {
              figure: 'graph', size: [120, 50],
              x: { min: 0, max: 0.6, major: 0.1, minor: 5, label: 'Δ*B* / Δ*t* / T~s^{-1}', decimals: 1 },
              y: { min: 0, max: 25, major: 5, minor: 5, label: '*ε* / mV', decimals: 0 },
              points: [[0.1, 4.8, 0.5], [0.2, 8.7, 0.5], [0.3, 13.9, 0.5]]
            },
            {
              part: 'Plot the last two data points, with their error bars.',
              marks: 2,
              scheme: ['Both points plotted to within half a small square (1)', 'Error bars of ±0.5~mV on both (1)']
            },
            {
              part: 'Draw the line of best fit.',
              marks: 1,
              scheme: 'A straight line through the origin and all the error bars (1)'
            },
            {
              part: 'Determine the gradient of the line.',
              marks: 2, lines: 2,
              scheme: ['A large triangle, such as \\(\\dfrac{22.5}{0.50}\\) (1)', '= **45~mV per T~s^{-1}**, \\(4.5 \\times 10^{-2}\\)~V~s~T^{-1} (1). Accept 43–47.']
            },
            {
              part: 'Determine the number of turns on the search coil.',
              marks: 2, lines: 2,
              scheme: ['\\(\\varepsilon = NA\\dfrac{\\Delta B}{\\Delta t}\\), so the gradient is \\(NA\\) (1)', '\\(N = \\dfrac{4.5 \\times 10^{-2}}{1.8 \\times 10^{-4}}\\) = **250** (1). Allow ecf from (c).']
            },
            {
              part: 'Explain why the line is expected to pass through the origin.',
              marks: 1, lines: 2,
              scheme: 'If the field is not changing, the flux is constant and the emf is zero (1)'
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
          text: 'A long solenoid has a radius of 2.0~cm. The field inside it is uniform and proportional to the current; the field outside it is negligible. With a current of 3.0~A the field inside is 0.015~T. A coil of 20 turns, of radius 5.0~cm, is wound around the middle of the solenoid. The current in the solenoid rises steadily from zero to 3.0~A in 0.15~s, stays at 3.0~A for 0.50~s, and is then switched off, falling to zero in 2.0~ms.',
          body: [
            {
              part: 'Determine the magnitude of the emf induced in the outer coil while the current rises.',
              marks: 3, lines: 5,
              scheme: ['Only the area inside the solenoid carries flux: \\(A = \\pi \\times 0.020^{2} = 1.26 \\times 10^{-3}\\)~m^{2} (1)', '\\(\\Delta\\Phi = 0.015 \\times (1.26 \\times 10^{-3}) = 1.9 \\times 10^{-5}\\)~Wb (1)', '\\(|\\varepsilon| = N\\dfrac{|\\Delta\\Phi|}{\\Delta t} = \\dfrac{20 \\times (1.9 \\times 10^{-5})}{0.15}\\) = **\\(2.5 \\times 10^{-3}\\)~V** (1)']
            },
            {
              part: 'The outer coil is replaced by a coil of 20 turns with twice the radius. State and explain the effect on the emf.',
              marks: 2, lines: 3,
              scheme: ['No change (1)', 'The extra area lies outside the solenoid, where the field is negligible, so the flux through the coil is the same (1)']
            },
            {
              part: 'Estimate the magnitude of the emf while the current is switched off, and compare it with your answer to (a).',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{20 \\times (1.9 \\times 10^{-5})}{2.0 \\times 10^{-3}}\\) = **0.19~V** (1)', 'About 75 times larger, and of the opposite sign (1). Allow ecf from (a).']
            },
            {
              part: 'Sketch a graph of the emf in the outer coil against time for the whole sequence. No scale is needed.',
              marks: 2, box: { height: 28 },
              scheme: ['A small constant emf for 0.15~s, then zero while the current is steady (1)', 'A tall, very narrow pulse of the opposite sign at switch-off, with the same area as the first block (1)']
            }
          ]
        },
        'break',
        {
          text: 'A flip coil measures the strength of a magnetic field. A small coil of 100 turns and area 1.0~cm^{2} is connected to a charge meter; the resistance of the whole circuit is 50~Ω. The coil is placed with its normal along the field and then turned over through 180°. The meter records the total charge that flows.',
          body: [
            {
              part: 'Show that the total charge that flows is \\(Q = \\dfrac{N\\Delta\\Phi}{R}\\), however fast the coil is turned, where \\(\\Delta\\Phi\\) is the total change of flux through each turn.',
              marks: 3, lines: 5,
              scheme: ['At each instant \\(I = \\dfrac{\\varepsilon}{R} = \\dfrac{N}{R}\\dfrac{\\Delta\\Phi}{\\Delta t}\\) (1)', 'The charge in a short time is \\(I\\Delta t = \\dfrac{N\\Delta\\Phi}{R}\\) (1)', 'Adding over the whole turn gives \\(\\dfrac{N}{R}\\) times the total change of flux; \\(\\Delta t\\) has cancelled (1)']
            },
            {
              part: 'The meter records 2.4~µC. Determine the magnetic field strength.',
              marks: 3, lines: 4,
              scheme: ['The flux reverses: \\(\\Delta\\Phi = 2BA\\) (1)', '\\(B = \\dfrac{QR}{2NA}\\) (1)', '\\(= \\dfrac{(2.4 \\times 10^{-6}) \\times 50}{2 \\times 100 \\times (1.0 \\times 10^{-4})}\\) = **\\(6.0 \\times 10^{-3}\\)~T** (1)']
            },
            {
              part: 'Suggest why this method is more reliable than measuring the peak emf while the coil is turned by hand.',
              marks: 1, lines: 2,
              scheme: 'The peak emf depends on how fast the hand turns the coil; the charge does not (1)'
            },
            {
              part: 'At the start the normal to the coil was in fact at 20° to the field. Determine the percentage error this causes in the value of \\(B\\).',
              marks: 2, lines: 3,
              scheme: ['The change of flux is \\(2BA\\cos 20^{\\circ}\\), so the charge is smaller by the factor \\(\\cos 20^{\\circ}\\) = 0.94 (1)', 'The value of \\(B\\) found is about **6% too small** (1)']
            }
          ]
        }
      ]
    }
  ]
});
