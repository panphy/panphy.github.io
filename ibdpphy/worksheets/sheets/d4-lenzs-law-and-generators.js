// D.4 deck slides 13–29 (Parts 2 and 3, HL only): Lenz’s law and conservation of energy, a magnet in a copper
// tube and magnetic braking, a conductor moving across a field (ε = BvL), the rod on rails and its energy check,
// a coil moving through a field, a magnet oscillating above a coil, the rotating coil and the ac generator, flux
// and emf graphs a quarter of a cycle apart, peak emf and the effect of the frequency of rotation. Self-induction
// (slide 20, exams in 2027 only) is left out. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Lenz’s law and generators',
  file: 'D.4 - Lenz’s Law and Generators',
  footer: 'Lenz’s Law and Generators, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g = 9.8\\)~m~s^{-2}. The peak emf of a coil of \\(N\\) turns and area \\(A\\) rotating at angular speed \\(\\omega\\) in a uniform magnetic field \\(B\\) is \\(\\varepsilon_{0} = NBA\\omega\\).'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Lenz’s law is a consequence of the conservation of which quantity?',
          options: ['energy', 'charge', 'momentum', 'mass'],
          columns: 2,
          answer: 'A',
          scheme: 'If the induced current helped the change, energy would appear from nothing.'
        },
        {
          text: 'The south pole of a magnet is moved away from one end of a coil that is part of a complete circuit. What is the polarity of that end of the coil while the magnet moves?',
          options: ['north', 'south', 'no polarity', 'north and south in turn'],
          columns: 2,
          answer: 'A',
          scheme: 'The coil opposes the departure: its near end attracts the south pole, so it is a north pole.'
        },
        {
          text: 'A magnet is dropped down a vertical copper tube and takes much longer to fall than the same magnet dropped down a plastic tube of the same size. Why?',
          options: [
            'The magnet is attracted to the copper, as copper is a magnetic material.',
            'Currents induced in the copper produce a field that opposes the motion of the magnet.',
            'Friction between the magnet and the copper is greater.',
            'The copper shields the magnet from the gravitational field.'
          ],
          answer: 'B',
          scheme: 'Copper is not magnetic; induced currents oppose the change, by Lenz’s law.'
        },
        'break',
        {
          text: 'The flux through a closed loop, due to an applied field, is decreasing. What is the direction of the field of the induced current inside the loop?',
          options: [
            'the same direction as the applied field',
            'opposite to the applied field',
            'at right angles to the applied field',
            'There is no induced field.'
          ],
          answer: 'A',
          scheme: 'The induced current opposes the decrease, so its field adds to the applied field.'
        },
        {
          text: 'A rod of length 0.30~m moves at 5.0~m~s^{-1} at right angles to a uniform field of 0.080~T, and to its own length. What is the emf between its ends?',
          options: ['\\(4.8 \\times 10^{-3}\\)~V', '0.12~V', '1.3~V', '1.5~V'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\varepsilon = BvL = 0.080 \\times 5.0 \\times 0.30\\) = 0.12~V.'
        },
        {
          text: 'A metal rod moves through a uniform magnetic field in the direction of the field lines. What is the emf between the ends of the rod?',
          options: ['zero', '\\(BvL\\)', '\\(\\tfrac{1}{2}BvL\\)', 'It depends on the length of the rod.'],
          columns: 2,
          answer: 'A',
          scheme: 'The rod cuts no field lines, and the magnetic force on its electrons is zero.'
        },
        {
          text: 'An aircraft with a wingspan of 40~m flies horizontally at 250~m~s^{-1}. The vertical component of the Earth’s magnetic field is \\(4.0 \\times 10^{-5}\\)~T. What is the emf between the wingtips?',
          options: ['0.010~V', '0.40~V', '1.6~V', '10~V'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\varepsilon = BvL = (4.0 \\times 10^{-5}) \\times 250 \\times 40\\) = 0.40~V.'
        },
        {
          text: 'A rod is pulled at constant speed along two rails joined by a resistor, in a uniform field at right angles to the rails. The speed is doubled. By what factor does the power needed to keep the rod moving change?',
          options: ['1', '2', '4', '8'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\varepsilon\\) and \\(I\\) double, so \\(F = BIL\\) doubles and \\(P = Fv\\) is 4 times larger.'
        },
        'break',
        {
          text: 'A square coil moves at constant speed through a region of uniform field that is wider than the coil, entering on one side and leaving on the other. Which describes the induced emf?',
          options: [
            'a pulse while entering, zero while fully inside, a pulse of the opposite sign while leaving',
            'a pulse while entering, zero while fully inside, a pulse of the same sign while leaving',
            'zero while entering, a constant emf while fully inside, zero while leaving',
            'a constant emf from the moment it enters until it has left'
          ],
          answer: 'A',
          scheme: 'The flux rises, stays constant, then falls.'
        },
        {
          text: 'A square coil of 20 turns and side 0.050~m enters a uniform field of 0.40~T at 2.0~m~s^{-1}, moving at right angles to the field. What is the emf while it enters?',
          options: ['0.040~V', '0.080~V', '0.80~V', '1.6~V'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\varepsilon = NBvL = 20 \\times 0.40 \\times 2.0 \\times 0.050\\) = 0.80~V.'
        },
        {
          text: 'A magnet on a spring oscillates vertically above a coil. Where is the magnet when the emf induced in the coil is greatest?',
          options: ['at the top of its motion', 'at the bottom of its motion', 'passing through its equilibrium position', 'nowhere: the emf is constant'],
          columns: 2,
          answer: 'C',
          scheme: 'It moves fastest there, so the flux changes fastest.'
        },
        {
          text: 'A magnet oscillates on a spring above a coil. Its oscillation dies away faster when the coil is connected to a resistor than when the ends of the coil are apart. Why?',
          options: [
            'With the resistor, a current flows and energy is dissipated in the circuit.',
            'With the resistor, the emf induced in the coil is larger.',
            'With the ends apart, no emf is induced in the coil.',
            'With the ends apart, the coil attracts the magnet.'
          ],
          answer: 'A',
          scheme: 'The current gives an opposing force on the magnet; its energy ends up as thermal energy.'
        },
        {
          text: 'A rod slides along two rails joined by a resistor, in a uniform field at right angles to the rails. It is given a push and then released. How does it move afterward?',
          options: [
            'It moves at a constant speed.',
            'It slows down with a constant deceleration and stops.',
            'It slows down more and more gently.',
            'It stops, then moves back the other way.'
          ],
          answer: 'C',
          scheme: 'A smaller speed gives a smaller emf, current and opposing force.'
        },
        'break',
        {
          text: 'A coil rotates at a steady rate in a uniform magnetic field. At an instant when the flux linkage of the coil is greatest, what is the induced emf?',
          options: ['zero', 'greatest', 'half of its greatest value', 'It depends on the number of turns.'],
          columns: 2,
          answer: 'A',
          scheme: 'The flux–time graph is flat at its peak, so the rate of change is zero.'
        },
        {
          text: 'The frequency of rotation of a generator coil is doubled. What happens to the peak emf and to the period of the emf?',
          optionHead: ['Peak emf', 'Period'],
          options: [
            ['doubled', 'halved'],
            ['unchanged', 'halved'],
            ['doubled', 'unchanged'],
            ['halved', 'doubled']
          ],
          answer: 'A',
          scheme: '\\(\\varepsilon_{0} = NBA\\omega\\) doubles, and twice as many cycles fit in each second.'
        },
        {
          text: 'A coil of 250 turns and area \\(4.0 \\times 10^{-3}\\)~m^{2} rotates at 20 revolutions per second in a uniform field of 0.050~T. What is the peak emf?',
          options: ['0.050~V', '1.0~V', '6.3~V', '13~V'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\varepsilon_{0} = NBA\\omega = 250 \\times 0.050 \\times (4.0 \\times 10^{-3}) \\times 2\\pi \\times 20\\) = 6.3~V.'
        },
        {
          text: 'A copper plate swings as a pendulum between the poles of a magnet and quickly comes to rest. A second plate, the same but with deep slots cut in it, swings for much longer. Why?',
          options: [
            'The slots make the plate lighter.',
            'The slots break up the paths of the induced currents, so the currents are smaller.',
            'The slots stop any emf being induced in the plate.',
            'The slots let air through, so there is less air resistance.'
          ],
          answer: 'B',
          scheme: 'Smaller induced currents give a smaller opposing force.'
        },
        {
          text: 'A coil rotates at a steady rate in a uniform field. How does the graph of emf against time compare with the graph of flux linkage against time?',
          options: [
            'They are in step with each other.',
            'They are a quarter of a cycle out of step.',
            'They are half a cycle out of step.',
            'The emf has twice the frequency of the flux linkage.'
          ],
          answer: 'B',
          scheme: 'The emf is minus the gradient of a cosine curve: a sine curve, peaking where the flux is zero.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The north pole of a bar magnet is pushed toward end X of a coil. The coil is connected to a resistor.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="66mm" height="33.8mm" viewBox="0 0 82 42"><rect x="4" y="14" width="30" height="10" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="19" y1="14" x2="19" y2="24" stroke="#1b1b1b" stroke-width="0.25"/><text x="11.5" y="20.5" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">S</text><text x="26.5" y="20.5" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">N</text><line x1="12" y1="9" x2="26" y2="9" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="23.6,7.9 26,9 23.6,10.1" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="19" y="6" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">motion</text><g fill="none" stroke="#1b1b1b" stroke-width="0.35"><ellipse cx="46" cy="19" rx="2" ry="8"/><ellipse cx="50" cy="19" rx="2" ry="8"/><ellipse cx="54" cy="19" rx="2" ry="8"/><ellipse cx="58" cy="19" rx="2" ry="8"/><ellipse cx="62" cy="19" rx="2" ry="8"/><ellipse cx="66" cy="19" rx="2" ry="8"/><ellipse cx="70" cy="19" rx="2" ry="8"/><polyline points="46,27 46,36 54,36"/><rect x="54" y="34" width="10" height="4"/><polyline points="64,36 70,36 70,27"/></g><text x="41" y="11" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">X</text><text x="59" y="41.5" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">resistor</text></svg>' },
            {
              part: 'State Lenz’s law.',
              marks: 1, lines: 1,
              scheme: 'The induced current flows in the direction that opposes the change that causes it (1)'
            },
            {
              part: 'State the magnetic polarity of end X while the magnet moves toward it. Explain your answer.',
              marks: 2, lines: 2,
              scheme: ['North (1)', 'The flux through the coil is increasing; the coil opposes the change by repelling the approaching north pole (1)']
            },
            {
              part: 'The magnet is now pulled away from X. State what happens to the current in the resistor.',
              marks: 1, lines: 1,
              scheme: 'It reverses direction (X becomes a south pole) (1)'
            },
            {
              part: 'Explain, in terms of energy, why work must be done to push the magnet toward the coil.',
              marks: 2, lines: 3,
              scheme: ['The induced current produces a force on the magnet opposing its motion (1)', 'The work done against this force becomes electrical energy, and then thermal energy in the resistor (1)']
            },
            {
              part: 'The resistor is disconnected. State and explain whether a force is still needed to overcome the coil’s opposition.',
              marks: 1, lines: 2,
              scheme: 'No: there is still an emf, but no current, so the coil produces no field to oppose the magnet (1)'
            }
          ]
        },
        'break',
        {
          text: 'A metal rod rests across two horizontal rails, P and Q, that are 0.20~m apart and joined by a resistor of 0.50~Ω. A uniform magnetic field of 0.50~T points into the page. The rod is pulled to the right at a constant 2.5~m~s^{-1}. Ignore the resistance of the rod and rails, and friction.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="72mm" height="36.8mm" viewBox="0 0 90 46"><g stroke="#1b1b1b" fill="none"><line x1="10" y1="8" x2="84" y2="8" stroke-width="0.5"/><line x1="10" y1="38" x2="84" y2="38" stroke-width="0.5"/><line x1="10" y1="8" x2="10" y2="17" stroke-width="0.35"/><line x1="10" y1="29" x2="10" y2="38" stroke-width="0.35"/><rect x="8" y="17" width="4" height="12" stroke-width="0.35" fill="#fff"/><line x1="56" y1="5" x2="56" y2="41" stroke-width="1.1"/><line x1="58" y1="23" x2="70" y2="23" stroke-width="0.3"/><polyline points="67.6,21.9 70,23 67.6,24.1" stroke-width="0.3"/></g><g stroke="#1b1b1b" stroke-width="0.25"><path d="M20,13 l2,2 m0,-2 l-2,2 M32,13 l2,2 m0,-2 l-2,2 M44,13 l2,2 m0,-2 l-2,2 M66,13 l2,2 m0,-2 l-2,2 M78,13 l2,2 m0,-2 l-2,2 M20,22 l2,2 m0,-2 l-2,2 M32,22 l2,2 m0,-2 l-2,2 M44,22 l2,2 m0,-2 l-2,2 M78,22 l2,2 m0,-2 l-2,2 M20,31 l2,2 m0,-2 l-2,2 M32,31 l2,2 m0,-2 l-2,2 M44,31 l2,2 m0,-2 l-2,2 M66,31 l2,2 m0,-2 l-2,2 M78,31 l2,2 m0,-2 l-2,2"/></g><text x="72" y="21" font-size="3.3" font-style="italic" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">v</text><text x="86" y="9.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><text x="86" y="39.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Q</text><text x="5" y="24.2" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">R</text><text x="58" y="45" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">rod</text></svg>' },
            {
              part: 'Calculate the emf induced in the rod.',
              marks: 1, lines: 1,
              scheme: '\\(\\varepsilon = BvL = 0.50 \\times 2.5 \\times 0.20\\) = **0.25~V** (1)'
            },
            {
              part: 'Calculate the current in the resistor.',
              marks: 1, lines: 1,
              scheme: '\\(I = \\dfrac{\\varepsilon}{R} = \\dfrac{0.25}{0.50}\\) = **0.50~A** (1)'
            },
            {
              part: 'Determine the magnitude and direction of the magnetic force on the rod.',
              marks: 2, lines: 2,
              scheme: ['\\(F = BIL = 0.50 \\times 0.50 \\times 0.20\\) = **0.050~N** (1)', 'To the left, against the motion (1)']
            },
            {
              part: 'Show that the power of the pulling force is equal to the power dissipated in the resistor.',
              marks: 2, lines: 2,
              scheme: ['\\(P = Fv = 0.050 \\times 2.5\\) = 0.125~W (1)', '\\(P = I^{2}R = 0.50^{2} \\times 0.50\\) = 0.125~W, the same (1)']
            },
            {
              part: 'Use Lenz’s law to state the direction of the current in the rod, from P to Q or from Q to P.',
              marks: 1, lines: 1,
              scheme: 'From Q to P: the flux into the page through the circuit increases, so the induced current is counterclockwise, making a field out of the page inside the loop (1)'
            },
            {
              part: 'The pulling force is removed. Describe and explain the motion of the rod afterward.',
              marks: 2, lines: 3,
              scheme: ['The magnetic force against the motion slows the rod (1)', 'As it slows the emf, current and force fall, so it slows more and more gently, never reversing (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A metal rod of length \\(L\\) moves at speed \\(v\\) through a uniform magnetic field \\(B\\). The rod, its velocity and the field are at right angles to each other.',
          body: [
            {
              part: 'The rod slides along two rails joined to make a circuit. Use Faraday’s law to show that the emf induced in the rod is \\(\\varepsilon = BvL\\).',
              marks: 3, lines: 5,
              scheme: ['In a time \\(\\Delta t\\) the rod moves \\(v\\Delta t\\), so the area of the circuit changes by \\(\\Delta A = Lv\\Delta t\\) (1)', '\\(\\Delta\\Phi = B\\Delta A = BLv\\Delta t\\) (1)', '\\(|\\varepsilon| = \\dfrac{|\\Delta\\Phi|}{\\Delta t} = BvL\\) (1)']
            },
            {
              part: 'The rod moves on its own, with no rails. Explain, in terms of the forces on the free electrons, why a potential difference builds up between its ends and then stays constant.',
              marks: 2, lines: 4,
              scheme: ['A magnetic force \\(qvB\\) pushes the free electrons along the rod, so charge collects at one end (1)', 'This sets up an electric field in the rod; charge stops building up when \\(qE = qvB\\) (1)']
            },
            { p: 'A car with a vertical radio antenna 0.80~m long travels east at 30~m~s^{-1}. The horizontal component of the Earth’s magnetic field is \\(2.0 \\times 10^{-5}\\)~T, pointing north.' },
            {
              part: 'Calculate the emf between the ends of the antenna.',
              marks: 2, lines: 3,
              scheme: ['\\(\\varepsilon = BvL = (2.0 \\times 10^{-5}) \\times 30 \\times 0.80\\) (1)', '= **\\(4.8 \\times 10^{-4}\\)~V** (1)']
            },
            {
              part: 'The car turns and travels north at the same speed. State and explain the emf between the ends of the antenna now. Ignore the vertical component of the Earth’s field.',
              marks: 1, lines: 2,
              scheme: 'Zero: the antenna moves along the field lines and cuts none (1)'
            }
          ]
        },
        'break',
        {
          text: 'A square coil of 50 turns and side 4.0~cm moves at a constant 0.20~m~s^{-1} through a region of uniform magnetic field of 0.25~T, 10~cm wide. The field points into the page. The diagram shows the coil just before it enters the field, at time \\(t\\) = 0.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="72mm" height="32mm" viewBox="0 0 90 40"><rect x="32" y="6" width="40" height="26" fill="none" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><g stroke="#1b1b1b" stroke-width="0.25"><path d="M37,10 l2,2 m0,-2 l-2,2 M47,10 l2,2 m0,-2 l-2,2 M57,10 l2,2 m0,-2 l-2,2 M67,10 l2,2 m0,-2 l-2,2 M37,18 l2,2 m0,-2 l-2,2 M47,18 l2,2 m0,-2 l-2,2 M57,18 l2,2 m0,-2 l-2,2 M67,18 l2,2 m0,-2 l-2,2 M37,26 l2,2 m0,-2 l-2,2 M47,26 l2,2 m0,-2 l-2,2 M57,26 l2,2 m0,-2 l-2,2 M67,26 l2,2 m0,-2 l-2,2"/></g><rect x="16" y="11" width="16" height="16" fill="none" stroke="#1b1b1b" stroke-width="0.6"/><line x1="18" y1="19" x2="27" y2="19" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="24.6,17.9 27,19 24.6,20.1" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="22" y="17" font-size="3" font-style="italic" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">v</text><text x="24" y="31" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4.0 cm</text><line x1="32" y1="36" x2="72" y2="36" stroke="#1b1b1b" stroke-width="0.25"/><line x1="32" y1="34.5" x2="32" y2="37.5" stroke="#1b1b1b" stroke-width="0.25"/><line x1="72" y1="34.5" x2="72" y2="37.5" stroke="#1b1b1b" stroke-width="0.25"/><text x="52" y="39.5" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10 cm</text><text x="74" y="5" font-size="2.8" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">field region</text></svg>' },
            {
              part: 'Calculate the emf induced while the coil enters the field.',
              marks: 2, lines: 2,
              scheme: ['\\(\\varepsilon = NBvL = 50 \\times 0.25 \\times 0.20 \\times 0.040\\) (1)', '= **0.10~V** (1)']
            },
            {
              part: 'Calculate the time the coil takes to enter the field completely.',
              marks: 1, lines: 1,
              scheme: '\\(\\dfrac{0.040}{0.20}\\) = **0.20~s** (1)'
            },
            {
              part: 'On the axes, sketch the graph of the emf against time from \\(t\\) = 0 until the coil has left the field.',
              marks: 3,
              scheme: ['An emf of 0.10~V from 0 to 0.20~s (1)', 'Zero from 0.20~s to 0.50~s (1)', '0.10~V of the opposite sign from 0.50~s to 0.70~s, then zero (1). Either overall sign.'],
              schemeFigure: {
                figure: 'graph', size: [100, 34],
                x: { min: 0, max: 0.8, major: 0.1, minor: 2, label: '*t* / s', decimals: 1 },
                y: { min: -0.15, max: 0.15, major: 0.05, minor: 1, label: '*ε* / V', decimals: 2 },
                line: [[0, 0], [0.8, 0]],
                path: [[0, -0.10], [0.2, -0.10], [0.2, 0], [0.5, 0], [0.5, 0.10], [0.7, 0.10], [0.7, 0], [0.8, 0]]
              }
            },
            {
              figure: 'graph', size: [100, 32],
              x: { min: 0, max: 0.8, major: 0.1, minor: 2, label: '*t* / s', decimals: 1 },
              y: { min: -0.15, max: 0.15, major: 0.05, minor: 1, label: '*ε* / V', decimals: 2 },
              line: [[0, 0], [0.8, 0]]
            },
            {
              part: 'Explain why there is no emf while the coil is completely inside the field.',
              marks: 1, lines: 1,
              scheme: 'The flux through the coil is constant (the emfs in the front and back edges cancel) (1)'
            },
            {
              part: 'Explain why a force is needed to keep the coil at constant speed while it enters the field, but not while it is completely inside.',
              marks: 2, lines: 2,
              scheme: ['Entering, a current flows and the field exerts a force on the front edge, against the motion (1)', 'Inside, no current flows, so there is no force to balance (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A small strong magnet of mass 0.040~kg is dropped down a long vertical copper tube. It soon falls at a terminal velocity of 0.12~m~s^{-1}.',
          body: [
            {
              part: 'Copper is not a magnetic material. Explain why currents are induced in the tube.',
              marks: 2, lines: 3,
              scheme: ['As the magnet falls, the flux through each ring of the tube wall changes (1)', 'This induces an emf around each ring, and copper conducts, so a current flows (1)']
            },
            {
              part: 'Explain why the magnet reaches a terminal velocity.',
              marks: 2, lines: 4,
              scheme: ['The induced currents make a force on the magnet that opposes its motion, and it grows with speed (1)', 'At the terminal velocity this force equals the weight, so the resultant force is zero (1)']
            },
            {
              part: 'Calculate the rate at which thermal energy is produced in the tube at the terminal velocity.',
              marks: 2, lines: 3,
              scheme: ['All the gravitational potential energy lost becomes thermal energy: \\(P = mgv\\) (1)', '\\(0.040 \\times 9.8 \\times 0.12\\) = **0.047~W** (1)']
            },
            {
              part: 'A narrow slit is cut along the whole length of the tube. Predict and explain the effect on the motion of the magnet.',
              marks: 2, lines: 3,
              scheme: ['It falls faster, with a larger terminal velocity, or close to free fall (1)', 'Current can no longer flow around the tube, so the opposing force is much smaller (1)']
            },
            {
              part: 'Some trains use magnets near a metal fin or rail to brake. Suggest one advantage of this kind of brake.',
              marks: 1, lines: 2,
              scheme: 'No contact, so no wear (or: smooth braking that is strongest at high speed) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A magnet hangs from a spring above a coil connected to a resistor. The magnet oscillates vertically. The graph shows its displacement \\(x\\) from equilibrium against time \\(t\\).',
          body: [
            {
              figure: 'graph', size: [120, 32],
              x: { min: 0, max: 1.6, major: 0.2, minor: 2, label: '*t* / s', decimals: 1 },
              y: { min: -3, max: 3, major: 1, minor: 2, label: '*x* / cm', decimals: 0 },
              line: [[0, 0], [1.6, 0]],
              path: Array.from({ length: 81 }, (_, i) => [i / 50, 2.0 * Math.cos(2 * Math.PI * (i / 50) / 0.8)])
            },
            {
              part: 'State the frequency of the emf induced in the coil.',
              marks: 1, lines: 2,
              scheme: '\\(f = \\dfrac{1}{T} = \\dfrac{1}{0.80}\\) = **1.25~Hz** (1)'
            },
            {
              part: 'State two times between \\(t\\) = 0 and \\(t\\) = 0.80~s at which the emf is zero. Explain your answer.',
              marks: 2, lines: 2,
              scheme: ['Any two of 0, 0.40~s and 0.80~s (1)', 'The magnet is momentarily at rest at the top and bottom of its motion, so the flux is not changing (1)']
            },
            {
              part: 'Sketch the graph of the emf against time from \\(t\\) = 0 to \\(t\\) = 1.6~s. No scale is needed on the emf axis.',
              marks: 2, box: { height: 30 },
              scheme: ['Same period, 0.80~s, with zeros at 0, 0.40~s, 0.80~s, … (1)', 'Peaks a quarter of a cycle later, at 0.20~s, 0.60~s, …, where the magnet passes through equilibrium (1)']
            },
            {
              part: 'Explain why the amplitude of the oscillation decreases more quickly with the resistor connected than with the ends of the coil apart.',
              marks: 2, lines: 3,
              scheme: ['With the resistor a current flows; by Lenz’s law it makes a force on the magnet that opposes its motion (1)', 'Energy of the oscillation is transferred to thermal energy in the resistor and coil; with the ends apart there is no current and no opposing force (1)']
            }
          ]
        },
        'break',
        {
          text: 'A simple generator has a rectangular coil of 400 turns, 5.0~cm by 4.0~cm, that rotates at 1500 revolutions per minute in a uniform magnetic field of 0.15~T.',
          body: [
            {
              part: 'Calculate the greatest flux linkage of the coil.',
              marks: 2, lines: 3,
              scheme: ['\\(A = 0.050 \\times 0.040 = 2.0 \\times 10^{-3}\\)~m^{2} (1)', '\\(NBA = 400 \\times 0.15 \\times (2.0 \\times 10^{-3})\\) = **0.12~Wb** (1)']
            },
            {
              part: 'Show that the angular velocity of the coil is about 160~rad~s^{-1}.',
              marks: 1, lines: 2,
              scheme: '\\(\\omega = 2\\pi f = 2\\pi \\times \\dfrac{1500}{60}\\) = 157~rad~s^{-1} (1)'
            },
            {
              part: 'Determine the peak emf of the generator.',
              marks: 2, lines: 3,
              scheme: ['\\(\\varepsilon_{0} = NBA\\omega\\) (1)', '\\(= 0.12 \\times 157\\) = **19~V** (1). Allow ecf from (a).']
            },
            {
              part: 'State the position of the coil, relative to the field, when the emf is at its peak.',
              marks: 1, lines: 2,
              scheme: 'The plane of the coil lies along the field (the flux is zero) (1)'
            },
            {
              part: 'Determine the average emf over the quarter turn that starts with the coil facing the field, and explain why it is less than the peak emf.',
              marks: 2, lines: 4,
              scheme: ['A quarter turn takes \\(\\dfrac{0.040}{4} = 0.010\\)~s; average \\(\\dfrac{0.12}{0.010}\\) = **12~V** (1)', 'The emf rises from zero to the peak during the quarter turn, so its average is less than the peak (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The graph shows the emf \\(\\varepsilon\\) of a generator coil rotating at a constant rate in a uniform field.',
          body: [
            {
              figure: 'graph', size: [120, 50],
              x: { min: 0, max: 40, major: 5, minor: 5, label: '*t* / ms', decimals: 0 },
              y: { min: -8, max: 8, major: 2, minor: 2, label: '*ε* / V', decimals: 0 },
              line: [[0, 0], [40, 0]],
              path: Array.from({ length: 161 }, (_, i) => [i / 4, 6.0 * Math.sin(2 * Math.PI * (i / 4) / 20)])
            },
            {
              part: 'Determine the frequency of rotation of the coil.',
              marks: 1, lines: 2,
              scheme: 'Period 20~ms, so \\(f = \\dfrac{1}{0.020}\\) = **50~Hz** (1)'
            },
            {
              part: 'Determine the greatest flux linkage of the coil.',
              marks: 2, lines: 3,
              scheme: ['\\(\\varepsilon_{0} = NBA\\omega\\), so \\(NBA = \\dfrac{6.0}{2\\pi \\times 50}\\) (1)', '= **0.019~Wb** (1)']
            },
            {
              part: 'The coil is turned at half the frequency. Sketch, on the same axes, the graph of the new emf.',
              marks: 2,
              scheme: ['A peak emf of 3.0~V (1)', 'A period of 40~ms (1)']
            },
            {
              part: 'State the flux linkage of the coil at \\(t\\) = 5.0~ms.',
              marks: 1, lines: 2,
              scheme: 'Zero: the emf is at a peak, so the flux linkage is changing fastest (1)'
            },
            {
              part: 'Power stations keep the frequency of their generators fixed. Explain why they cannot increase their output emf by turning the generators faster.',
              marks: 2, lines: 2,
              scheme: ['Turning faster also increases the frequency of the ac (1)', 'The grid, and the equipment on it, need a fixed frequency, such as 50~Hz (1)']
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
          text: 'A metal rod of mass 0.020~kg and length 0.25~m slides without friction down two vertical rails, joined at the top by a resistor of 0.40~Ω. A uniform horizontal magnetic field of 0.80~T is at right angles to the plane of the rails. The rod stays horizontal and in contact with the rails. Ignore the resistance of the rod and rails.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="44mm" height="36.1mm" viewBox="0 0 56 46"><g stroke="#1b1b1b" fill="none"><line x1="14" y1="4" x2="14" y2="44" stroke-width="0.5"/><line x1="42" y1="4" x2="42" y2="44" stroke-width="0.5"/><line x1="14" y1="4" x2="22" y2="4" stroke-width="0.35"/><rect x="22" y="2" width="12" height="4" stroke-width="0.35"/><line x1="34" y1="4" x2="42" y2="4" stroke-width="0.35"/><line x1="11" y1="26" x2="45" y2="26" stroke-width="1.1"/><line x1="49" y1="22" x2="49" y2="32" stroke-width="0.3"/><polyline points="47.9,29.6 49,32 50.1,29.6" stroke-width="0.3"/></g><g stroke="#1b1b1b" stroke-width="0.25"><path d="M20,13.5 l2,2 m0,-2 l-2,2 M34,13.5 l2,2 m0,-2 l-2,2 M20,20 l2,2 m0,-2 l-2,2 M34,20 l2,2 m0,-2 l-2,2 M20,33 l2,2 m0,-2 l-2,2 M34,33 l2,2 m0,-2 l-2,2 M20,40 l2,2 m0,-2 l-2,2 M34,40 l2,2 m0,-2 l-2,2"/></g><text x="51" y="28" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">motion</text><text x="28" y="10" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.40 Ω</text><text x="2" y="27" font-size="2.8" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">rod</text></svg>' },
            {
              part: 'The rod is released from rest. Explain why it reaches a terminal velocity.',
              marks: 2, lines: 2,
              scheme: ['As the rod falls, an emf and a current are induced; the field exerts an upward force \\(BIL\\) on the rod, opposing its motion (1)', 'This force grows with speed until it equals the weight, when the acceleration is zero (1)']
            },
            {
              part: 'Show that the terminal velocity is \\(v = \\dfrac{mgR}{B^{2}L^{2}}\\).',
              marks: 3, lines: 3,
              scheme: ['\\(\\varepsilon = BvL\\), so \\(I = \\dfrac{BvL}{R}\\) (1)', '\\(F = BIL = \\dfrac{B^{2}L^{2}v}{R}\\) (1)', 'At the terminal velocity \\(F = mg\\), giving \\(v = \\dfrac{mgR}{B^{2}L^{2}}\\) (1)']
            },
            {
              part: 'Calculate the terminal velocity.',
              marks: 1, lines: 1,
              scheme: '\\(v = \\dfrac{0.020 \\times 9.8 \\times 0.40}{0.80^{2} \\times 0.25^{2}}\\) = **2.0~m~s^{-1}** (1)'
            },
            {
              part: 'Show that, at the terminal velocity, the rate of loss of gravitational potential energy equals the power dissipated in the resistor.',
              marks: 2, lines: 2,
              scheme: ['\\(mgv = 0.020 \\times 9.8 \\times 1.96\\) = 0.38~W (1)', '\\(I = \\dfrac{0.80 \\times 1.96 \\times 0.25}{0.40}\\) = 0.98~A, and \\(I^{2}R = 0.98^{2} \\times 0.40\\) = 0.38~W (1)']
            },
            {
              part: 'The resistor is replaced by one of 0.20~Ω. State the new terminal velocity.',
              marks: 1, lines: 1,
              scheme: '\\(v \\propto R\\): **0.98~m~s^{-1}**, half as large (1). Allow ecf from (c).'
            }
          ]
        },
        'break',
        {
          text: 'A hand-turned generator has a coil of 200 turns and area 0.012~m^{2} that rotates in a uniform magnetic field of 0.20~T. The resistance of the coil is negligible. Its output is connected to a lamp of resistance 12~Ω.',
          body: [
            {
              part: 'Determine the frequency of rotation needed for a peak emf of 12~V.',
              marks: 2, lines: 3,
              scheme: ['\\(\\varepsilon_{0} = NBA\\omega\\), so \\(\\omega = \\dfrac{12}{200 \\times 0.20 \\times 0.012}\\) = 25~rad~s^{-1} (1)', '\\(f = \\dfrac{\\omega}{2\\pi}\\) = **4.0~Hz** (1)']
            },
            {
              part: 'The generator is harder to turn when the lamp is connected than when it is not. Explain why.',
              marks: 2, lines: 4,
              scheme: ['With the lamp connected a current flows in the coil, and the field exerts forces on it that oppose the rotation (Lenz’s law) (1)', 'Work must be done against them, which becomes the energy delivered to the lamp; with no current there is no opposing force (1)']
            },
            {
              part: 'The frequency of rotation is doubled. Determine the factor by which the peak power in the lamp changes, and explain why the generator is much harder to turn.',
              marks: 2, lines: 4,
              scheme: ['The peak emf and the peak current double, so the peak power \\(\\dfrac{\\varepsilon_{0}^{2}}{R}\\) is **4 times** larger (1)', 'The opposing forces double with the current, and the work done each second must supply 4 times the power (1)']
            },
            {
              part: 'At 4.0~Hz, use Faraday’s law to determine the average emf over the quarter turn starting with the coil facing the field, and compare it with the peak emf.',
              marks: 2, lines: 4,
              scheme: ['The flux linkage falls from \\(NBA\\) = 0.48~Wb to zero in \\(\\dfrac{1}{4 \\times 4.0}\\) = 0.0625~s: average \\(\\dfrac{0.48}{0.0625}\\) = **7.7~V** (1)', 'About 0.64 of the peak, that is \\(\\frac{2}{\\pi}\\) of it, because the emf rises from zero to 12~V in that quarter turn (1)']
            }
          ]
        }
      ]
    }
  ]
});
