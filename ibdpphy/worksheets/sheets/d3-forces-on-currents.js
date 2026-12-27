// D.3 deck slides 23–33 (Part 3): the force BIL sin θ on a current-carrying conductor and its direction, measuring a
// field with a current balance, the field of a long straight wire, the force between two parallel wires, why parallel
// currents attract, and the old definition of the ampere. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Forces on currents',
  file: 'D.3 - Forces on Currents',
  footer: 'Forces on Currents, DP Physics: Practice',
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
          text: 'Which combination of units is equivalent to the tesla?',
          options: ['N~A~m', 'N~A^{-1}~m^{-1}', 'N~A^{-1}~m', 'N~A~m^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(B = \\frac{F}{IL}\\): N divided by A~m.'
        },
        {
          text: 'A wire carries a current of 4.0~A at right angles to a uniform magnetic field of strength 0.30~T. The length of wire in the field is 0.15~m. What is the force on the wire?',
          options: ['0.018~N', '0.090~N', '0.18~N', '1.8~N'],
          columns: 2,
          answer: 'C',
          scheme: '\\(F = BIL\\sin\\theta = 0.30 \\times 4.0 \\times 0.15\\) = 0.18~N.'
        },
        {
          text: 'A straight wire at right angles to a uniform magnetic field feels a force \\(F\\). The wire is turned so that it makes an angle of 60° with the field, with the same current and the same length in the field. What is the force now?',
          options: ['\\(0.50F\\)', '\\(0.87F\\)', '\\(F\\)', '\\(1.2F\\)'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F \\propto \\sin\\theta\\): \\(\\sin 60^{\\circ}\\) = 0.87.'
        },
        {
          text: 'A wire carrying a current lies at right angles to a uniform magnetic field. Which change doubles the force on the wire?',
          options: [
            'turning the wire until it makes 45° with the field',
            'doubling the length of wire outside the field',
            'halving the current and doubling the length of wire in the field',
            'doubling the current'
          ],
          answer: 'D',
          scheme: '\\(F = BIL\\sin\\theta\\): only the length inside the field counts.'
        },
        'break',
        {
          text: 'A horizontal wire carries a current due west through a magnetic field that points vertically upward. What is the direction of the force on the wire?',
          options: ['north', 'south', 'vertically upward', 'vertically downward'],
          columns: 2,
          answer: 'A',
          scheme: 'Left-hand rule: index finger up, middle finger west, thumb north.'
        },
        {
          text: 'A wire, seen end on, carries a current into the page. It lies between a north pole on the left and a south pole on the right. What is the direction of the force on the wire?',
          options: ['up the page', 'down the page', 'toward the north pole', 'toward the south pole'],
          columns: 2,
          answer: 'B',
          scheme: 'Field to the right, current into the page: the left-hand rule gives a force down the page.'
        },
        {
          text: 'A magnet stands on a top-pan balance with a horizontal wire clamped between its poles, at right angles to the field. A length of 0.050~m of the wire is in the field. When the current in the wire is 3.0~A, the balance reading increases by 2.4~g. What is the magnetic field strength?',
          options: ['0.016~T', '0.16~T', '1.6~T', '160~T'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F = (2.4 \\times 10^{-3}) \\times 9.8\\) = 0.024~N; \\(B = \\frac{F}{IL} = \\frac{0.024}{3.0 \\times 0.050}\\) = 0.16~T.'
        },
        {
          text: 'A long straight wire carries a current of 5.0~A. What is the magnetic field strength 2.0~cm from the wire?',
          options: ['\\(5.0 \\times 10^{-7}\\)~T', '\\(1.0 \\times 10^{-6}\\)~T', '\\(2.5 \\times 10^{-5}\\)~T', '\\(5.0 \\times 10^{-5}\\)~T'],
          columns: 2,
          answer: 'D',
          scheme: '\\(B = \\frac{\\mu_{0} I}{2\\pi r} = \\frac{(4\\pi \\times 10^{-7}) \\times 5.0}{2\\pi \\times 0.020}\\) = \\(5.0 \\times 10^{-5}\\)~T.'
        },
        {
          text: 'The magnetic field strength 4.0~cm from a long straight wire carrying a current \\(I\\) is \\(3.0 \\times 10^{-5}\\)~T. What is the field strength 6.0~cm from a long straight wire carrying a current \\(3I\\)?',
          options: ['\\(2.0 \\times 10^{-5}\\)~T', '\\(4.0 \\times 10^{-5}\\)~T', '\\(6.0 \\times 10^{-5}\\)~T', '\\(1.4 \\times 10^{-4}\\)~T'],
          columns: 2,
          answer: 'C',
          scheme: '\\(B \\propto \\frac{I}{r}\\): \\((3.0 \\times 10^{-5}) \\times 3 \\times \\frac{4.0}{6.0}\\) = \\(6.0 \\times 10^{-5}\\)~T.'
        },
        'break',
        {
          text: 'A long vertical wire carries a current upward. What is the shape and direction of the magnetic field lines, as seen from above?',
          options: [
            'straight lines outward from the wire',
            'straight lines toward the wire',
            'clockwise circles around the wire',
            'counterclockwise circles around the wire'
          ],
          columns: 2,
          answer: 'D',
          scheme: 'Right-hand grip rule: thumb up, toward the viewer, and the fingers curl counterclockwise.'
        },
        {
          text: 'Two long parallel wires carry currents of different sizes in opposite directions. Which statement is correct?',
          options: [
            'They attract, with forces of equal size.',
            'They attract, with a larger force on the wire with the smaller current.',
            'They repel, with forces of equal size.',
            'They repel, with a larger force on the wire with the larger current.'
          ],
          answer: 'C',
          scheme: 'Opposite currents repel, and the forces are a Newton’s third law pair.'
        },
        {
          text: 'Two long parallel wires 5.0~cm apart carry currents of 10~A and 15~A. What is the force on each meter of either wire?',
          options: ['\\(6.0 \\times 10^{-4}\\)~N', '\\(1.9 \\times 10^{-3}\\)~N', '\\(3.8 \\times 10^{-3}\\)~N', '\\(1.2 \\times 10^{-2}\\)~N'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\frac{F}{L} = \\mu_{0}\\frac{I_{1} I_{2}}{2\\pi r} = \\frac{(4\\pi \\times 10^{-7}) \\times 10 \\times 15}{2\\pi \\times 0.050}\\) = \\(6.0 \\times 10^{-4}\\)~N.'
        },
        {
          text: 'The currents in two long parallel wires are both doubled, and the separation of the wires is also doubled. By what factor does the force per unit length change?',
          options: ['\\(\\dfrac{1}{2}\\)', '1', '2', '4'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\frac{F}{L} \\propto \\frac{I_{1} I_{2}}{r}\\): \\(\\frac{2 \\times 2}{2}\\) = 2.'
        },
        {
          text: 'Which unit is equivalent to the unit of \\(\\mu_{0}\\), T~m~A^{-1}?',
          options: ['N~A^{-2}', 'N~A^{-1}~m^{-1}', 'N~m~A^{-2}', 'T~A~m^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: 'T = N~A^{-1}~m^{-1}, so T~m~A^{-1} = N~A^{-2}.'
        },
        'break',
        {
          text: 'Two long parallel wires are a distance \\(2d\\) apart. Each carries a current \\(I\\), in opposite directions. What is the magnetic field strength at the point midway between them?',
          options: ['zero', '\\(\\dfrac{\\mu_{0} I}{4\\pi d}\\)', '\\(\\dfrac{\\mu_{0} I}{\\pi d}\\)', '\\(\\dfrac{\\mu_{0} I}{2\\pi d}\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'Each wire gives \\(\\frac{\\mu_{0} I}{2\\pi d}\\) and, with opposite currents, the two fields point the same way between the wires.'
        },
        {
          text: 'A rectangular coil carrying a current lies in a uniform magnetic field, with the plane of the coil parallel to the field. Which statement is correct?',
          options: [
            'The resultant force on the coil is zero, and the coil turns.',
            'The resultant force on the coil is zero, and the coil does not turn.',
            'There is a resultant force on the coil, and the coil turns.',
            'There is a resultant force on the coil, and the coil does not turn.'
          ],
          answer: 'A',
          scheme: 'The two sides across the field feel equal and opposite forces that do not act along the same line.'
        },
        {
          text: 'A horizontal rod with a mass of 0.020~kg per meter of length lies at right angles to a horizontal uniform magnetic field of strength 0.25~T. What current in the rod makes the magnetic force balance its weight?',
          options: ['0.080~A', '0.78~A', '1.3~A', '7.8~A'],
          columns: 2,
          answer: 'B',
          scheme: 'For 1~m of rod, \\(BIL = mg\\), so \\(I = \\frac{mg}{BL} = \\frac{0.020 \\times 9.8}{0.25 \\times 1.0}\\) = 0.78~A.'
        },
        {
          text: 'A current-carrying wire lies across a magnetic field. On which does the magnetic field act to produce the force on the wire?',
          options: [
            'the fixed positive ions in the wire',
            'the magnetic field of the wire itself',
            'the electric field along the wire',
            'the moving charge carriers in the wire'
          ],
          answer: 'D',
          scheme: 'Each moving charge feels \\(qvB\\); together these make \\(BIL\\).'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A straight wire, seen end on in the diagram, lies at right angles to the uniform field between the poles of a magnet. The wire carries a current of 2.5~A into the page. The field strength is 0.12~T, and 4.0~cm of the wire lies in the field.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="38mm" viewBox="0 0 120 50"><rect x="8" y="10" width="26" height="30" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><text x="21" y="27" font-size="4.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">N</text><rect x="86" y="10" width="26" height="30" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><text x="99" y="27" font-size="4.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">S</text><line x1="34" y1="14" x2="86" y2="14" stroke="#777" stroke-width="0.25"/><polyline points="46.7,13.155 48,14 46.7,14.845" fill="none" stroke="#777" stroke-width="0.25"/><line x1="34" y1="20" x2="86" y2="20" stroke="#777" stroke-width="0.25"/><polyline points="44.7,19.155 46,20 44.7,20.845" fill="none" stroke="#777" stroke-width="0.25"/><line x1="34" y1="30" x2="86" y2="30" stroke="#777" stroke-width="0.25"/><polyline points="44.7,29.155 46,30 44.7,30.845" fill="none" stroke="#777" stroke-width="0.25"/><line x1="34" y1="36" x2="86" y2="36" stroke="#777" stroke-width="0.25"/><polyline points="46.7,35.155 48,36 46.7,36.845" fill="none" stroke="#777" stroke-width="0.25"/><line x1="34" y1="25" x2="86" y2="25" stroke="#777" stroke-width="0.25"/><polyline points="74.7,24.155 76,25 74.7,25.845" fill="none" stroke="#777" stroke-width="0.25"/><circle cx="60" cy="25" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><line x1="58.388" y1="23.387999999999998" x2="61.612" y2="26.612000000000002" stroke="#1b1b1b" stroke-width="0.4"/><line x1="58.388" y1="26.612000000000002" x2="61.612" y2="23.387999999999998" stroke="#1b1b1b" stroke-width="0.4"/><text x="60" y="47" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">wire, current into the page</text></svg>' },
            {
              part: 'Draw, on the diagram, an arrow to show the direction of the force on the wire.',
              marks: 1,
              scheme: 'Down the page (1)'
            },
            {
              part: 'Calculate the size of the force on the wire.',
              marks: 2, lines: 3,
              scheme: ['\\(F = BIL\\sin\\theta = 0.12 \\times 2.5 \\times 0.040 \\times \\sin 90^{\\circ}\\) (1)', '= **0.012~N** (1)']
            },
            {
              part: 'State two separate changes that would reverse the direction of the force.',
              marks: 2, lines: 3,
              scheme: ['Reverse the current (1)', 'Reverse the field, by swapping the poles (1)']
            },
            {
              part: 'The wire is turned, staying in the same horizontal plane, until it makes an angle of 40° with the field. Calculate the new force.',
              marks: 1, lines: 2,
              scheme: '\\(0.012 \\times \\sin 40^{\\circ}\\) = **\\(7.7 \\times 10^{-3}\\)~N** (1)'
            },
            {
              part: 'Explain, in terms of the charges in the wire, why there is a force on the wire.',
              marks: 2, lines: 3,
              scheme: ['The current is a flow of charge carriers moving along the wire, and each feels a force \\(qvB\\) in the field (1)', 'The carriers cannot leave the wire, so they push it: the force on the wire is the sum of these forces (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student measures the field between the poles of a magnet with a current balance. The magnet stands on a top-pan balance, and a horizontal wire is clamped between its poles at right angles to the field, with 5.0~cm of wire in the field. The student records the increase \\(\\Delta m\\) in the balance reading for different currents \\(I\\).',
          body: [
            { table: { head: ['\\(I\\) / A', '1.0', '2.0', '3.0', '4.0', '5.0'], rows: [['\\(\\Delta m\\) / g', '0.60', '1.24', '1.82', '2.47', '3.05'], ['\\(F\\) / mN', '5.9', '12.2', '17.8', '', '']] } },
            {
              part: 'Explain why the balance reading increases when there is a current in the wire.',
              marks: 2, lines: 3,
              scheme: ['The magnet pushes the wire upward (1)', 'By Newton’s third law the wire pushes the magnet down with an equal force (1)']
            },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '24.2 and 29.9 (1)'
            },
            {
              figure: 'graph', size: [100, 56],
              x: { min: 0, max: 6, major: 1, minor: 5, label: '*I* / A', decimals: 0 },
              y: { min: 0, max: 35, major: 5, minor: 5, label: '*F* / mN', decimals: 0 },
              points: [[1.0, 5.9], [2.0, 12.2], [3.0, 17.8]]
            },
            {
              part: 'Plot the two remaining points and draw the line of best fit.',
              marks: 2,
              scheme: ['Both points plotted to within half a small square (1)', 'A straight line through the origin (1)']
            },
            {
              part: 'Determine the magnetic field strength from the graph.',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{30 \\times 10^{-3}}{5.0}\\) = \\(6.0 \\times 10^{-3}\\)~N~A^{-1} (1)', 'Gradient \\(= BL\\) (1)', '\\(B = \\dfrac{6.0 \\times 10^{-3}}{0.050}\\) = **0.12~T** (1). Accept 0.11 to 0.13~T.']
            }
          ]
        },
        'break',
        {
          text: 'A long vertical cable carries a steady current of 15~A upward.',
          body: [
            {
              part: 'Sketch the magnetic field around the cable in a horizontal plane, as seen from above. Mark the cable as a dot.',
              marks: 2, box: { height: 50, dot: false },
              scheme: ['Concentric circles around the cable, with spacing that increases outward (1)', 'Arrows counterclockwise, as seen from above (1)']
            },
            {
              part: 'Calculate the magnetic field strength of the cable 4.0~cm from it.',
              marks: 2, lines: 3,
              scheme: ['\\(B = \\dfrac{\\mu_{0} I}{2\\pi r} = \\dfrac{(4\\pi \\times 10^{-7}) \\times 15}{2\\pi \\times 0.040}\\) (1)', '= **\\(7.5 \\times 10^{-5}\\)~T** (1)']
            },
            { p: 'A compass is placed 4.0~cm due north of the cable. The horizontal component of the Earth’s magnetic field there is \\(2.0 \\times 10^{-5}\\)~T, toward the north.' },
            {
              part: 'Determine the angle between the compass needle and north.',
              marks: 3, lines: 5,
              scheme: ['North of the cable, the field of the cable points due west (1)', '\\(\\tan\\theta = \\dfrac{7.5 \\times 10^{-5}}{2.0 \\times 10^{-5}}\\) (1)', '\\(\\theta\\) = **75°**, west of north (1). Allow ecf.']
            },
            {
              part: 'The current in the cable is doubled. Calculate the new angle.',
              marks: 1, lines: 2,
              scheme: '\\(\\tan\\theta = \\dfrac{15 \\times 10^{-5}}{2.0 \\times 10^{-5}}\\), \\(\\theta\\) = **82°** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student uses a magnetic field probe to measure the field strength \\(B\\) at distances \\(r\\) from the center of a long straight wire carrying a current of 20~A. The graph shows \\(B\\) against \\(\\frac{1}{r}\\).',
          body: [
            {
              figure: 'graph', size: [100, 54],
              x: { min: 0, max: 60, major: 10, minor: 5, label: '*r*^{-1} / m^{-1}', decimals: 0 },
              y: { min: 0, max: 2.5, major: 0.5, minor: 5, label: '*B* / 10^{-4}~T', decimals: 1 },
              points: [[12.5, 0.71], [20, 0.99], [25, 1.21], [40, 1.78], [50, 2.21]]
            },
            {
              part: 'Explain why a graph of \\(B\\) against \\(\\frac{1}{r}\\) is expected to be a straight line.',
              marks: 1, lines: 2,
              scheme: '\\(B = \\dfrac{\\mu_{0} I}{2\\pi} \\times \\dfrac{1}{r}\\), and \\(\\dfrac{\\mu_{0} I}{2\\pi}\\) is constant (1)'
            },
            {
              part: 'Draw the line of best fit.',
              marks: 1,
              scheme: 'A straight line through the points, crossing the \\(B\\) axis at about \\(0.2 \\times 10^{-4}\\)~T (1)'
            },
            {
              part: 'Use the gradient of the graph to determine a value for \\(\\mu_{0}\\).',
              marks: 3, lines: 4,
              scheme: ['Gradient, about \\(\\dfrac{(2.2 - 0.7) \\times 10^{-4}}{50 - 12.5}\\) = \\(4.0 \\times 10^{-6}\\)~T~m (1)', 'Gradient \\(= \\dfrac{\\mu_{0} I}{2\\pi}\\), so \\(\\mu_{0} = \\dfrac{2\\pi \\times (4.0 \\times 10^{-6})}{20}\\) (1)', '= **\\(1.3 \\times 10^{-6}\\)~T~m~A^{-1}** (1). Accept 1.2 to \\(1.3 \\times 10^{-6}\\).']
            },
            {
              part: 'The line does not pass through the origin. Suggest a reason, and state its effect on the value of \\(\\mu_{0}\\) found in (c).',
              marks: 2, lines: 3,
              scheme: ['The probe also measures a constant background field, such as the Earth’s field (1)', 'It shifts every reading by the same amount, so the gradient and \\(\\mu_{0}\\) are unaffected (1)']
            }
          ]
        },
        'break',
        {
          text: 'Two long straight parallel wires, seen end on in the diagram, are 3.0~cm apart. Wire 1 carries 25~A out of the page and wire 2 carries 40~A into the page.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="81mm" height="33mm" viewBox="0 0 108 44"><circle cx="30" cy="22" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><circle cx="30" cy="22" r="0.7" fill="#1b1b1b"/><circle cx="78" cy="22" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><line x1="76.388" y1="20.387999999999998" x2="79.612" y2="23.612000000000002" stroke="#1b1b1b" stroke-width="0.4"/><line x1="76.388" y1="23.612000000000002" x2="79.612" y2="20.387999999999998" stroke="#1b1b1b" stroke-width="0.4"/><text x="30" y="32" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">wire 1</text><text x="30" y="36" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">25 A</text><text x="78" y="32" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">wire 2</text><text x="78" y="36" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">40 A</text><line x1="30" y1="10" x2="78" y2="10" stroke="#666" stroke-width="0.25"/><line x1="30" y1="8.8" x2="30" y2="11.2" stroke="#666" stroke-width="0.25"/><line x1="78" y1="8.8" x2="78" y2="11.2" stroke="#666" stroke-width="0.25"/><text x="54" y="8.5" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3.0 cm</text></svg>' },
            {
              part: 'Draw, on the diagram, an arrow at wire 2 to show the direction of the magnetic field of wire 1 there.',
              marks: 1,
              scheme: 'Up the page (1)'
            },
            {
              part: 'Calculate the magnetic field strength of wire 1 at wire 2.',
              marks: 1, lines: 2,
              scheme: '\\(B_{1} = \\dfrac{\\mu_{0} I_{1}}{2\\pi r} = \\dfrac{(4\\pi \\times 10^{-7}) \\times 25}{2\\pi \\times 0.030}\\) = **\\(1.7 \\times 10^{-4}\\)~T** (1)'
            },
            {
              part: 'Hence calculate the force on each meter of wire 2.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{F}{L} = B_{1} I_{2} = (1.67 \\times 10^{-4}) \\times 40\\) (1)', '= **\\(6.7 \\times 10^{-3}\\)~N~m^{-1}** (1). Allow ecf.']
            },
            {
              part: 'State whether the wires attract or repel.',
              marks: 1, lines: 1,
              scheme: 'Repel (1)'
            },
            {
              part: 'State and explain the size of the force on each meter of wire 1.',
              marks: 2, lines: 3,
              scheme: ['\\(6.7 \\times 10^{-3}\\)~N~m^{-1}, the same as on wire 2 (1)', 'The forces are a Newton’s third law pair; \\(\\mu_{0}\\frac{I_{1} I_{2}}{2\\pi r}\\) is unchanged when \\(I_{1}\\) and \\(I_{2}\\) are swapped (1)']
            },
            {
              part: 'The wires move apart until they are 6.0~cm apart. State the new force per meter.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{6.7 \\times 10^{-3}}{2}\\) = **\\(3.3 \\times 10^{-3}\\)~N~m^{-1}** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'Until 2019, the ampere was defined as the constant current that, flowing in two straight parallel wires of infinite length and negligible cross-section, 1~m apart in a vacuum, produces a force of \\(2 \\times 10^{-7}\\)~N on each meter of either wire.',
          body: [
            {
              part: 'Starting from the magnetic field of a long straight wire, show that the force per unit length between two long parallel wires a distance \\(r\\) apart is \\(\\frac{F}{L} = \\mu_{0}\\frac{I_{1} I_{2}}{2\\pi r}\\).',
              marks: 2, lines: 4,
              scheme: ['Wire 1 makes a field \\(B_{1} = \\dfrac{\\mu_{0} I_{1}}{2\\pi r}\\) at wire 2 (1)', 'Wire 2 is at right angles to this field: \\(F = B_{1} I_{2} L\\), so \\(\\dfrac{F}{L} = \\mu_{0}\\dfrac{I_{1} I_{2}}{2\\pi r}\\) (1)']
            },
            {
              part: 'Use the definition to show that \\(\\mu_{0} = 4\\pi \\times 10^{-7}\\)~T~m~A^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(2 \\times 10^{-7} = \\mu_{0}\\dfrac{1 \\times 1}{2\\pi \\times 1}\\) (1)', '\\(\\mu_{0} = 2\\pi \\times (2 \\times 10^{-7}) = 4\\pi \\times 10^{-7}\\)~T~m~A^{-1} (1)']
            },
            {
              part: 'Two long parallel wires 1.0~m apart carry equal currents. The force on each meter of wire is \\(8.0 \\times 10^{-7}\\)~N. Calculate the current.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{F}{L} = \\mu_{0}\\dfrac{I^{2}}{2\\pi r}\\), so \\(I^{2} = \\dfrac{2\\pi r}{\\mu_{0}} \\times \\dfrac{F}{L} = \\dfrac{2\\pi \\times 1.0 \\times (8.0 \\times 10^{-7})}{4\\pi \\times 10^{-7}}\\) = 4.0~A^{2} (1)', '\\(I\\) = **2.0~A** (1)']
            },
            {
              part: 'Suggest why the ampere could only be realized approximately with this definition.',
              marks: 1, lines: 3,
              scheme: 'Wires of infinite length and negligible cross-section cannot be built (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'In a substation, two parallel copper bars, each 2.5~m long and 6.0~cm apart, carry the current to and from a transformer. The current is normally 800~A. During a short circuit the current rises to 30~kA for a fraction of a second.',
          body: [
            {
              part: 'Calculate the force per meter between the bars during the short circuit.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{F}{L} = \\mu_{0}\\dfrac{I_{1} I_{2}}{2\\pi r} = \\dfrac{(4\\pi \\times 10^{-7}) \\times (3.0 \\times 10^{4})^{2}}{2\\pi \\times 0.060}\\) (1)', '= **\\(3.0 \\times 10^{3}\\)~N~m^{-1}** (1)']
            },
            {
              part: 'Calculate the total force on one bar.',
              marks: 1, lines: 2,
              scheme: '\\((3.0 \\times 10^{3}) \\times 2.5\\) = **\\(7.5 \\times 10^{3}\\)~N** (1). Allow ecf.'
            },
            {
              part: 'Determine how many times larger the force is during the short circuit than in normal use.',
              marks: 2, lines: 3,
              scheme: ['The force is proportional to the product of the currents, here \\(I^{2}\\) (1)', '\\(\\left(\\dfrac{30 \\times 10^{3}}{800}\\right)^{2}\\) ≈ **1400** (1)']
            },
            {
              part: 'State and explain whether the supports of the bars must stop them moving together or moving apart.',
              marks: 2, lines: 3,
              scheme: ['The currents to and from the transformer are in opposite directions (1)', 'So the bars repel: the supports must stop them moving apart (1)']
            }
          ]
        },
        'break',
        {
          text: 'A metal rod of mass 0.030~kg rests across two horizontal rails 0.12~m apart, at right angles to them. A cell drives a constant current of 5.0~A through the rails and the rod. A uniform magnetic field of strength 0.40~T acts vertically upward, out of the page in the diagram. Friction is negligible.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="86mm" height="43mm" viewBox="0 0 120 60"><line x1="10" y1="12" x2="112" y2="12" stroke="#1b1b1b" stroke-width="0.8"/><line x1="10" y1="42" x2="112" y2="42" stroke="#1b1b1b" stroke-width="0.8"/><line x1="10" y1="12" x2="10" y2="22" stroke="#1b1b1b" stroke-width="0.4"/><line x1="10" y1="32" x2="10" y2="42" stroke="#1b1b1b" stroke-width="0.4"/><line x1="10" y1="22" x2="10" y2="25" stroke="#1b1b1b" stroke-width="0.4"/><line x1="8" y1="25" x2="12" y2="25" stroke="#1b1b1b" stroke-width="0.9"/><line x1="6" y1="28" x2="14" y2="28" stroke="#1b1b1b" stroke-width="0.5"/><line x1="10" y1="28" x2="10" y2="32" stroke="#1b1b1b" stroke-width="0.4"/><rect x="38" y="10" width="3" height="34" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><text x="39.5" y="50" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">rod</text><circle cx="50" cy="18" r="0.55" fill="#555"/><circle cx="57" cy="18" r="0.55" fill="#555"/><circle cx="64" cy="18" r="0.55" fill="#555"/><circle cx="71" cy="18" r="0.55" fill="#555"/><circle cx="78" cy="18" r="0.55" fill="#555"/><circle cx="85" cy="18" r="0.55" fill="#555"/><circle cx="92" cy="18" r="0.55" fill="#555"/><circle cx="99" cy="18" r="0.55" fill="#555"/><circle cx="106" cy="18" r="0.55" fill="#555"/><circle cx="50" cy="25" r="0.55" fill="#555"/><circle cx="57" cy="25" r="0.55" fill="#555"/><circle cx="64" cy="25" r="0.55" fill="#555"/><circle cx="71" cy="25" r="0.55" fill="#555"/><circle cx="78" cy="25" r="0.55" fill="#555"/><circle cx="85" cy="25" r="0.55" fill="#555"/><circle cx="92" cy="25" r="0.55" fill="#555"/><circle cx="99" cy="25" r="0.55" fill="#555"/><circle cx="106" cy="25" r="0.55" fill="#555"/><circle cx="50" cy="32" r="0.55" fill="#555"/><circle cx="57" cy="32" r="0.55" fill="#555"/><circle cx="64" cy="32" r="0.55" fill="#555"/><circle cx="71" cy="32" r="0.55" fill="#555"/><circle cx="78" cy="32" r="0.55" fill="#555"/><circle cx="85" cy="32" r="0.55" fill="#555"/><circle cx="92" cy="32" r="0.55" fill="#555"/><circle cx="99" cy="32" r="0.55" fill="#555"/><circle cx="106" cy="32" r="0.55" fill="#555"/><circle cx="22" cy="18" r="0.55" fill="#555"/><circle cx="29" cy="18" r="0.55" fill="#555"/><circle cx="22" cy="25" r="0.55" fill="#555"/><circle cx="29" cy="25" r="0.55" fill="#555"/><circle cx="22" cy="32" r="0.55" fill="#555"/><circle cx="29" cy="32" r="0.55" fill="#555"/><text x="112" y="8" font-size="3.0" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">rails</text><text x="112" y="56" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">View from above; field out of the page</text></svg>' },
            {
              part: 'The current in the rod flows up the page in the diagram. Draw, on the diagram, an arrow to show the direction of the force on the rod.',
              marks: 1,
              scheme: 'To the right, along the rails, away from the cell (1)'
            },
            {
              part: 'Calculate the force on the rod and its acceleration.',
              marks: 2, lines: 3,
              scheme: ['\\(F = BIL = 0.40 \\times 5.0 \\times 0.12\\) = **0.24~N** (1)', '\\(a = \\dfrac{F}{m} = \\dfrac{0.24}{0.030}\\) = **8.0~m~s^{-2}** (1)']
            },
            {
              part: 'The rod starts from rest. Calculate its speed after it has moved 0.50~m.',
              marks: 2, lines: 3,
              scheme: ['\\(v^{2} - u^{2} = 2as\\) with \\(u = 0\\) (1)', '\\(v = \\sqrt{2 \\times 8.0 \\times 0.50}\\) = **2.8~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'The field is tilted to 30° from the vertical, staying at right angles to the rod. Determine the component of the force along the rails.',
              marks: 2, lines: 3,
              scheme: ['The force is still \\(BIL\\) = 0.24~N, at right angles to the field, so now at 30° to the horizontal (1)', 'Along the rails: \\(0.24 \\cos 30^{\\circ}\\) = **0.21~N** (1). Allow ecf.']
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
          text: 'A horizontal copper wire of mass 6.0~g hangs from two light vertical threads, so that it can swing sideways like a swing. A length of 0.25~m of the wire lies in a uniform magnetic field of strength 0.050~T that acts vertically upward. When a current of 4.0~A flows in the wire, it swings sideways and comes to rest with the threads at an angle \\(\\theta\\) to the vertical.',
          body: [
            {
              part: 'Explain why the wire comes to rest at an angle to the vertical.',
              marks: 2, lines: 4,
              scheme: ['The magnetic force \\(BIL\\) on the wire is horizontal, at right angles to the field and the wire (1)', 'The wire swings until the tension, the weight and the magnetic force are in equilibrium, with the threads along the resultant of the weight and the magnetic force (1)']
            },
            {
              part: 'Determine \\(\\theta\\).',
              marks: 3, lines: 5,
              scheme: ['Horizontally \\(T\\sin\\theta = BIL\\) and vertically \\(T\\cos\\theta = mg\\), so \\(\\tan\\theta = \\dfrac{BIL}{mg}\\) (1)', '\\(\\tan\\theta = \\dfrac{0.050 \\times 4.0 \\times 0.25}{(6.0 \\times 10^{-3}) \\times 9.8}\\) = 0.85 (1)', '\\(\\theta\\) = **40°** (1)']
            },
            {
              part: 'Determine the current needed for the threads to hang at 60° to the vertical.',
              marks: 2, lines: 3,
              scheme: ['\\(I = \\dfrac{mg\\tan 60^{\\circ}}{BL} = \\dfrac{(6.0 \\times 10^{-3}) \\times 9.8 \\times \\tan 60^{\\circ}}{0.050 \\times 0.25}\\) (1)', '= **8.1~A** (1)']
            },
            {
              part: 'A student suggests using this swing to measure the Earth’s magnetic field, about \\(5 \\times 10^{-5}\\)~T, with a current of 4.0~A. Evaluate the suggestion.',
              marks: 2, lines: 4,
              scheme: ['\\(\\tan\\theta = \\dfrac{(5 \\times 10^{-5}) \\times 4.0 \\times 0.25}{0.0588}\\) ≈ \\(9 \\times 10^{-4}\\), an angle of about 0.05° (1)', 'This is far too small to measure, so the method is unsuitable without a much larger current or a lighter, longer wire (1)']
            }
          ]
        },
        'break',
        {
          text: 'Three long straight parallel wires A, B and C, seen end on in the diagram, lie in one plane. A carries 10~A and B carries 20~A, both out of the page. C carries 15~A into the page.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="30mm" viewBox="0 0 120 40"><line x1="6" y1="22" x2="114" y2="22" stroke="#999" stroke-width="0.2" stroke-dasharray="1.2 1.2"/><circle cx="20" cy="22" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><circle cx="20" cy="22" r="0.7" fill="#1b1b1b"/><circle cx="52" cy="22" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><circle cx="52" cy="22" r="0.7" fill="#1b1b1b"/><circle cx="100" cy="22" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><line x1="98.388" y1="20.387999999999998" x2="101.612" y2="23.612000000000002" stroke="#1b1b1b" stroke-width="0.4"/><line x1="98.388" y1="23.612000000000002" x2="101.612" y2="20.387999999999998" stroke="#1b1b1b" stroke-width="0.4"/><text x="20" y="32" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><text x="20" y="36.5" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10 A</text><text x="52" y="32" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><text x="52" y="36.5" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">20 A</text><text x="100" y="32" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text><text x="100" y="36.5" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">15 A</text><line x1="20" y1="11" x2="52" y2="11" stroke="#666" stroke-width="0.25"/><line x1="20" y1="9.8" x2="20" y2="12.2" stroke="#666" stroke-width="0.25"/><line x1="52" y1="9.8" x2="52" y2="12.2" stroke="#666" stroke-width="0.25"/><text x="36" y="9.5" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4.0 cm</text><line x1="52" y1="11" x2="100" y2="11" stroke="#666" stroke-width="0.25"/><line x1="100" y1="9.8" x2="100" y2="12.2" stroke="#666" stroke-width="0.25"/><text x="76" y="9.5" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">6.0 cm</text></svg>' },
            {
              part: 'Determine the size and direction of the resultant force on each meter of wire B.',
              marks: 4, lines: 6,
              scheme: ['Force from A: \\(\\dfrac{F}{L} = \\mu_{0}\\dfrac{I_{1} I_{2}}{2\\pi r} = \\dfrac{(4\\pi \\times 10^{-7}) \\times 10 \\times 20}{2\\pi \\times 0.040}\\) = \\(1.0 \\times 10^{-3}\\)~N~m^{-1} (1)', 'Same direction, so attraction toward A; C has the opposite current, so B is repelled from C, also toward A (1)', 'Force from C: \\(\\dfrac{(4\\pi \\times 10^{-7}) \\times 20 \\times 15}{2\\pi \\times 0.060}\\) = \\(1.0 \\times 10^{-3}\\)~N~m^{-1} (1)', 'Resultant **\\(2.0 \\times 10^{-3}\\)~N~m^{-1} toward A** (1)']
            },
            {
              part: 'Wire C is removed. Determine the distance from A of the point on the line between A and B where the magnetic field is zero.',
              marks: 3, lines: 5,
              scheme: ['Between two currents in the same direction, the fields are opposite, and cancel where \\(\\dfrac{\\mu_{0} I_{\\mathrm{A}}}{2\\pi x} = \\dfrac{\\mu_{0} I_{\\mathrm{B}}}{2\\pi (0.040 - x)}\\) (1)', '\\(10(0.040 - x) = 20x\\) (1)', '\\(x\\) = **1.3~cm** from A (1)']
            },
            {
              part: 'Wire C is replaced with its current reversed, out of the page. Determine the resultant force on wire B now.',
              marks: 2, lines: 3,
              scheme: ['C now attracts B, toward C, with the same \\(1.0 \\times 10^{-3}\\)~N~m^{-1} (1)', 'This balances the force from A: the resultant is **zero** (1)']
            }
          ]
        }
      ]
    }
  ]
});
