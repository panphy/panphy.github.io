// A.4 deck slides 3–16 (Parts 1 and 2, HL only): torque, rotational equilibrium and the loaded plank, describing
// rotation in radians, the equations of rotational motion and graphs of rotational motion. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Torque and rotational motion',
  file: 'A.4 - Torque and Rotational Motion',
  footer: 'Torque and Rotational Motion, DP Physics: HL Practice',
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
          text: 'Which is a unit of torque?',
          options: ['N~m', 'N~m^{-1}', 'N~s', 'kg~m~s^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: 'Force times distance. It is never written in joules.'
        },
        {
          text: 'A force of 40~N acts on the end of a wrench 0.25~m from the center of a nut. The force is at 60° to the handle. What is the torque on the nut?',
          options: ['5.0~N~m', '8.7~N~m', '10~N~m', '160~N~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\tau = Fr\\sin\\theta = 40 \\times 0.25 \\times \\sin 60^{\\circ}\\) = 8.7~N~m.'
        },
        {
          text: 'A student pushes on a door with a force of fixed size. Where, and in which direction, should the force act to give the largest torque about the hinges?',
          options: [
            'near the hinges, at right angles to the door',
            'at the handle, along the door toward the hinges',
            'at the handle, at right angles to the door',
            'at the handle, at 45° to the door'
          ],
          answer: 'C',
          scheme: 'Largest \\(r\\), and \\(\\sin 90^{\\circ} = 1\\).'
        },
        'break',
        {
          text: 'A child of weight 300~N sits 2.0~m from the pivot of a seesaw. An adult of weight 750~N sits on the other side so that the seesaw balances. The seesaw is uniform and pivoted at its center. How far from the pivot does the adult sit?',
          options: ['0.80~m', '1.3~m', '2.0~m', '5.0~m'],
          columns: 2,
          answer: 'A',
          scheme: '\\(W_{1} d_{1} = W_{2} d_{2}\\): \\(d = \\dfrac{300 \\times 2.0}{750}\\) = 0.80~m.'
        },
        {
          text: 'A uniform meter stick of weight 1.5~N is pivoted at its 30~cm mark. What weight hung at the 0~cm mark makes it balance?',
          options: ['0.60~N', '1.0~N', '1.5~N', '2.3~N'],
          columns: 2,
          answer: 'B',
          scheme: 'The weight of the stick acts at the 50~cm mark, 0.20~m from the pivot: \\(W \\times 0.30 = 1.5 \\times 0.20\\), \\(W\\) = 1.0~N.'
        },
        {
          text: 'A uniform beam of length 4.0~m and weight 200~N rests on supports at its two ends. A load of 400~N sits 1.0~m from the left end. What are the forces from the supports?',
          optionHead: ['Left support', 'Right support'],
          options: [
            ['200~N', '400~N'],
            ['300~N', '300~N'],
            ['400~N', '200~N'],
            ['500~N', '100~N']
          ],
          answer: 'C',
          scheme: 'Torques about the left end: \\(F_{\\mathrm{R}} \\times 4.0 = 200 \\times 2.0 + 400 \\times 1.0\\), so \\(F_{\\mathrm{R}}\\) = 200~N; the forces add to 600~N, so \\(F_{\\mathrm{L}}\\) = 400~N.'
        },
        {
          text: 'A force \\(F\\) acts at a point a distance \\(r\\) from an axis, at an angle \\(\\theta\\) to the line from the axis to that point. What is the perpendicular distance from the axis to the line of action of the force?',
          options: ['\\(r\\)', '\\(r\\cos\\theta\\)', '\\(r\\tan\\theta\\)', '\\(r\\sin\\theta\\)'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\tau = F \\times (r\\sin\\theta)\\).'
        },
        {
          text: 'A wheel of radius 0.30~m turns through 2.5 revolutions. How far does a point on its rim travel?',
          options: ['0.75~m', '2.4~m', '4.7~m', '16~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta\\theta = 2.5 \\times 2\\pi\\) = 15.7~rad; \\(s = r\\Delta\\theta = 0.30 \\times 15.7\\) = 4.7~m.'
        },
        'break',
        {
          text: 'An electric drill turns at 1500 revolutions per minute. What is its angular velocity?',
          options: ['25~rad~s^{-1}', '160~rad~s^{-1}', '1500~rad~s^{-1}', '9400~rad~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(1500 \\times \\dfrac{2\\pi}{60}\\) = 160~rad~s^{-1}.'
        },
        {
          text: 'Point P is 0.10~m from the axis of a turning wheel and point Q is 0.20~m from the axis. How do the angular velocity and the speed of Q compare with those of P?',
          optionHead: ['Angular velocity of Q', 'Speed of Q'],
          options: [
            ['the same', 'the same'],
            ['twice as large', 'the same'],
            ['twice as large', 'twice as large'],
            ['the same', 'twice as large']
          ],
          answer: 'D',
          scheme: 'Every point turns through the same angle; \\(v = \\omega r\\).'
        },
        {
          text: 'The angular velocity of a wheel increases uniformly from 20~rad~s^{-1} to 50~rad~s^{-1} in 6.0~s. What is its angular acceleration?',
          options: ['3.3~rad~s^{-2}', '5.0~rad~s^{-2}', '8.3~rad~s^{-2}', '180~rad~s^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\alpha = \\dfrac{\\Delta\\omega}{\\Delta t} = \\dfrac{50 - 20}{6.0}\\) = 5.0~rad~s^{-2}.'
        },
        {
          text: 'A turntable starts from rest with a constant angular acceleration of 4.0~rad~s^{-2}. Through what angle does it turn in the first 3.0~s?',
          options: ['6.0~rad', '12~rad', '18~rad', '36~rad'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta\\theta = \\omega_{\\mathrm{i}} t + \\tfrac{1}{2}\\alpha t^{2} = \\tfrac{1}{2} \\times 4.0 \\times 3.0^{2}\\) = 18~rad.'
        },
        {
          text: 'A spinning wheel at 12~rad~s^{-1} slows with a constant angular acceleration of −1.5~rad~s^{-2}. How many revolutions does it make before it stops?',
          options: ['3.8', '7.6', '15', '48'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\omega_{\\mathrm{f}}^{2} - \\omega_{\\mathrm{i}}^{2} = 2\\alpha\\Delta\\theta\\): \\(\\Delta\\theta = \\dfrac{0 - 12^{2}}{2 \\times (-1.5)}\\) = 48~rad = 7.6 revolutions.'
        },
        'break',
        {
          text: 'A wheel of radius 0.50~m turns at 4.0~rad~s^{-1} and has an angular acceleration of 2.0~rad~s^{-2}. What are the two accelerations of a point on its rim?',
          optionHead: ['Tangential', 'Centripetal'],
          options: [
            ['1.0~m~s^{-2}', '8.0~m~s^{-2}'],
            ['1.0~m~s^{-2}', '2.0~m~s^{-2}'],
            ['8.0~m~s^{-2}', '1.0~m~s^{-2}'],
            ['2.0~m~s^{-2}', '8.0~m~s^{-2}']
          ],
          answer: 'A',
          scheme: '\\(a = \\alpha r = 2.0 \\times 0.50\\) = 1.0~m~s^{-2}; \\(\\omega^{2} r = 4.0^{2} \\times 0.50\\) = 8.0~m~s^{-2}.'
        },
        {
          text: 'What does the area under a graph of angular velocity against time represent?',
          options: ['the angular acceleration', 'the torque', 'the speed of a point on the rim', 'the angular displacement'],
          columns: 2,
          answer: 'D',
          scheme: 'The gradient is the angular acceleration; the area is the angle turned.'
        },
        {
          text: 'A motor speeds up uniformly from rest to 12~rad~s^{-1} in 4.0~s, then turns at 12~rad~s^{-1} for a further 2.0~s. Through what total angle does it turn?',
          options: ['24~rad', '36~rad', '48~rad', '72~rad'],
          columns: 2,
          answer: 'C',
          scheme: 'Area: \\(\\tfrac{1}{2} \\times 12 \\times 4.0 + 12 \\times 2.0\\) = 48~rad.'
        },
        {
          text: 'A wheel speeds up from rest to an angular velocity \\(\\omega\\) with a constant angular acceleration. The angular acceleration is doubled. What happens to the angle turned while it reaches \\(\\omega\\)?',
          options: ['It is halved.', 'It is unchanged.', 'It is doubled.', 'It is quartered.'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\omega^{2} - 0 = 2\\alpha\\Delta\\theta\\), so \\(\\Delta\\theta = \\dfrac{\\omega^{2}}{2\\alpha}\\).'
        },
        {
          text: 'A driver turns a steering wheel by pushing up on one side and pulling down on the other, with forces of the same size. Which describes the resultant force and the resultant torque on the wheel?',
          optionHead: ['Force', 'Torque'],
          options: [
            ['zero', 'zero'],
            ['not zero', 'zero'],
            ['not zero', 'not zero'],
            ['zero', 'not zero']
          ],
          answer: 'D',
          scheme: 'The forces cancel, but both turn the wheel the same way.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A cyclist pushes vertically downward on a pedal with a force of 600~N. The crank, from the axle to the pedal, is 0.17~m long and makes an angle \\(\\theta\\) with the horizontal.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="32mm" viewBox="0 0 64 32"><circle cx="24" cy="27" r="2" fill="#1b1b1b"/><text x="14" y="31" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">axle</text><line x1="24" y1="27" x2="31" y2="14.88" stroke="#1b1b1b" stroke-width="1.2" stroke-linecap="round"/><rect x="27.5" y="13.4" width="7" height="3" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="31" y1="1.5" x2="31" y2="12.4" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="29.5,9.9 31,12.4 32.5,9.9" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><text x="34" y="6" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">600 N</text><line x1="24" y1="27" x2="50" y2="27" stroke="#888" stroke-width="0.25" stroke-dasharray="1 0.8"/><path d="M31,27 A7,7 0 0,0 27.5,20.94" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="31.5" y="25" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">θ</text><text x="25.5" y="19" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.17 m</text></svg>' },
            {
              part: 'Calculate the torque about the axle when the crank is horizontal.',
              marks: 1, lines: 2,
              scheme: '\\(\\tau = Fr = 600 \\times 0.17\\) = **100~N~m** (1)'
            },
            {
              part: 'Calculate the torque about the axle when \\(\\theta\\) = 60°, as shown.',
              marks: 2, lines: 3,
              scheme: ['The angle between the force and the crank is 30° (1)', '\\(\\tau = Fr\\sin 30^{\\circ} = 600 \\times 0.17 \\times \\sin 30^{\\circ}\\) = **51~N~m** (1)']
            },
            {
              part: 'Explain why the cyclist cannot turn the crank by pushing down when the pedal is at the top of its circle.',
              marks: 2, lines: 2,
              scheme: ['The force acts along the crank, through the axle (1)', 'The angle between the force and the crank is 0, so the torque \\(Fr\\sin 0\\) is zero (1)']
            },
            {
              part: 'Sketch a graph of how the torque varies with the angle \\(\\theta\\) as the crank turns from \\(\\theta\\) = 90° (top) to \\(\\theta\\) = −90° (bottom).',
              marks: 2, box: { height: 34 },
              scheme: ['Starts and ends at zero (1)', 'A single hump with its maximum, about 100~N~m, at \\(\\theta\\) = 0 (1)']
            }
          ]
        },
        'break',
        {
          text: 'A uniform diving board AC is 4.0~m long and has a weight of 300~N. It is held by a bolt at end A, which can pull down on the board, and rests on a support at B, 1.0~m from A. A diver of weight 600~N stands at the free end C.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="120mm" height="40mm" viewBox="0 0 120 40"><rect x="10" y="18" width="100" height="2.4" fill="#e9e9e9" stroke="#1b1b1b" stroke-width="0.35"/><rect x="2" y="12" width="8" height="22" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="2" y1="14" x2="10" y2="14" stroke="#1b1b1b" stroke-width="0.2"/><line x1="11.5" y1="15.5" x2="11.5" y2="22.5" stroke="#1b1b1b" stroke-width="0.8"/><polygon points="35,20.4 31.5,27 38.5,27" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><rect x="30" y="27" width="10" height="7" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="0" y1="34" x2="48" y2="34" stroke="#1b1b1b" stroke-width="0.4"/><text x="12" y="11" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><text x="34" y="16.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><text x="109" y="16.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text><line x1="11.5" y1="5" x2="35" y2="5" stroke="#666" stroke-width="0.25"/><line x1="11.5" y1="3.8" x2="11.5" y2="6.2" stroke="#666" stroke-width="0.25"/><line x1="35" y1="3.8" x2="35" y2="6.2" stroke="#666" stroke-width="0.25"/><text x="23.2" y="3.6" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1.0 m</text><line x1="10" y1="37" x2="110" y2="37" stroke="#666" stroke-width="0.25"/><line x1="10" y1="35.8" x2="10" y2="38.2" stroke="#666" stroke-width="0.25"/><line x1="110" y1="35.8" x2="110" y2="38.2" stroke="#666" stroke-width="0.25"/><text x="80" y="36" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">board 4.0 m long</text></svg>' },
            {
              part: 'Draw and label, on the diagram, the four forces acting on the board, each where it acts.',
              marks: 2,
              scheme: ['Force of the bolt down at A; force of the support up at B (1)', 'Weight of the board down at its midpoint, 2.0~m from A; force of the diver down at C (1)']
            },
            {
              part: 'By taking torques about B, determine the force of the bolt on the board.',
              marks: 3, lines: 3,
              scheme: ['Clockwise = counterclockwise about B: \\(F_{\\mathrm{A}} \\times 1.0 = 300 \\times 1.0 + 600 \\times 3.0\\) (1)', 'Board weight acts 1.0~m beyond B (1); \\(F_{\\mathrm{A}}\\) = **2100~N**, downward (1)']
            },
            {
              part: 'Determine the force of the support at B on the board.',
              marks: 2, lines: 2,
              scheme: ['Resultant force zero: \\(F_{\\mathrm{B}} = F_{\\mathrm{A}} + 300 + 600\\) (1); = **3000~N** upward (1). Allow ecf.']
            },
            {
              part: 'Explain why the force at B is much greater than the total weight of the board and the diver.',
              marks: 2, lines: 3,
              scheme: ['The bolt must pull down at A to stop the board turning about B (1)', 'B must balance the bolt’s force as well as both weights (1)']
            }
          ]
        },
        'break',
        {
          text: 'A uniform horizontal beam of length 1.2~m and weight 40~N is hinged to a wall at H. A sign of weight 80~N hangs from its far end E. A cable from E to the wall holds the beam up, at 30° to the beam.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="61mm" viewBox="0 -3 90 61"><rect x="4" y="-2" width="6" height="58" fill="#e9e9e9" stroke="#1b1b1b" stroke-width="0.35"/><rect x="10" y="38" width="66" height="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="11.2" cy="39.2" r="1" fill="#1b1b1b"/><text x="12" y="45" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">H</text><line x1="10" y1="0.5" x2="75" y2="38" stroke="#1b1b1b" stroke-width="0.4"/><text x="34" y="10" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">cable</text><path d="M64,38 A11,11 0 0,0 65.5,32.5" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="58" y="36.6" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">30°</text><text x="76.5" y="37" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">E</text><line x1="75" y1="40.4" x2="75" y2="45" stroke="#1b1b1b" stroke-width="0.3"/><rect x="67" y="45" width="16" height="8" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="75" y="50.3" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">sign</text><line x1="11.2" y1="56" x2="75" y2="56" stroke="#666" stroke-width="0.25"/><line x1="75" y1="54.8" x2="75" y2="57.2" stroke="#666" stroke-width="0.25"/><text x="40" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1.2 m</text></svg>' },
            {
              part: 'Explain why taking torques about H is the simplest way to find the tension in the cable.',
              marks: 1, lines: 2,
              scheme: 'The unknown force of the hinge acts at H, so it has no torque about H (1)'
            },
            {
              part: 'Show that the tension in the cable is 200~N.',
              marks: 3, lines: 3,
              scheme: ['Counterclockwise torque of the cable \\(\\tau = Fr\\sin\\theta = T \\times 1.2 \\times \\sin 30^{\\circ}\\) (1)', 'Clockwise: \\(40 \\times 0.60 + 80 \\times 1.2\\) = 120~N~m (1)', '\\(T = \\dfrac{120}{1.2 \\times \\sin 30^{\\circ}}\\) = 200~N (1)']
            },
            {
              part: 'Determine the horizontal and vertical components of the force of the hinge on the beam.',
              marks: 3, lines: 3,
              scheme: ['Horizontal: balances \\(T\\cos 30^{\\circ}\\): **170~N**, away from the wall (1)', 'Vertical: \\(120 - T\\sin 30^{\\circ}\\) (1); = **20~N** upward (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student finds the mass \\(M\\) of a small rock with a uniform meter stick pivoted at its center. The rock hangs 10.0~cm from the pivot on one side. A known mass \\(m\\) hangs on the other side, and the student moves it until the stick balances, at a distance \\(d\\) from the pivot.',
          body: [
            { table: { head: ['\\(m\\) / kg', '0.050', '0.060', '0.075', '0.100', '0.150'], rows: [['\\(d\\) / cm', '30.4', '24.8', '20.1', '14.9', '10.0'], ['\\(\\dfrac{1}{m}\\) / kg^{-1}', '20.0', '', '', '10.0', '']] } },
            {
              part: 'Explain why the weight of the meter stick does not appear in the balance condition.',
              marks: 1, lines: 2,
              scheme: 'The stick is uniform, so its weight acts at its center, the pivot, and has no torque about it (1)'
            },
            {
              part: 'Show that \\(d = 0.100M \\times \\dfrac{1}{m}\\), with \\(d\\) in meters.',
              marks: 1, lines: 2,
              scheme: 'Torques balance: \\(mgd = Mg \\times 0.100\\), so \\(d = \\dfrac{0.100M}{m}\\) (1)'
            },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '16.7, 13.3, 6.67 (1)'
            },
            {
              figure: 'graph', size: [110, 40],
              x: { min: 0, max: 25, major: 5, minor: 5, label: '*m*^{-1} / kg^{-1}', decimals: 0 },
              y: { min: 0, max: 35, major: 5, minor: 5, label: '*d* / cm', decimals: 0 }
            },
            {
              part: 'Plot the data on the grid and draw the line of best fit.',
              marks: 2,
              scheme: ['Points plotted correctly (1)', 'Straight line of best fit through the origin (1)']
            },
            {
              part: 'Determine \\(M\\) from the graph.',
              marks: 3, lines: 3,
              scheme: ['Gradient from a large triangle: about 1.5~cm~kg, 0.015~m~kg (1)', 'Gradient \\(= 0.100M\\) (1); \\(M = \\dfrac{0.015}{0.100}\\) = **0.15~kg** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A ceiling fan starts from rest and speeds up with a constant angular acceleration. After 4.0~s it turns at 180 revolutions per minute. The tip of each blade is 0.65~m from the axis.',
          body: [
            {
              part: 'Show that the final angular velocity of the fan is about 19~rad~s^{-1}.',
              marks: 2, lines: 2,
              scheme: ['\\(\\dfrac{180}{60}\\) = 3.0 revolutions per second (1)', '\\(\\omega = 2\\pi \\times 3.0\\) = 18.8~rad~s^{-1} (1)']
            },
            {
              part: 'Calculate the angular acceleration of the fan.',
              marks: 1, lines: 2,
              scheme: '\\(\\omega_{\\mathrm{f}} = \\omega_{\\mathrm{i}} + \\alpha t\\): \\(\\alpha = \\dfrac{18.8 - 0}{4.0}\\) = **4.7~rad~s^{-2}** (1)'
            },
            {
              part: 'Determine the number of revolutions the fan makes in the 4.0~s.',
              marks: 2, lines: 2,
              scheme: ['\\(\\Delta\\theta = \\dfrac{\\omega_{\\mathrm{f}} + \\omega_{\\mathrm{i}}}{2} t = \\dfrac{18.8 + 0}{2} \\times 4.0\\) = 37.7~rad (1)', '\\(\\dfrac{37.7}{2\\pi}\\) = **6.0 revolutions** (1)']
            },
            {
              part: 'Calculate the speed of the tip of a blade at 180 revolutions per minute.',
              marks: 1, lines: 2,
              scheme: '\\(v = \\omega r = 18.8 \\times 0.65\\) = **12~m~s^{-1}** (1)'
            },
            {
              part: 'Calculate the acceleration of the tip along its path while the fan speeds up.',
              marks: 1, lines: 2,
              scheme: '\\(a = \\alpha r = 4.71 \\times 0.65\\) = **3.1~m~s^{-2}** (1) Allow ecf.'
            },
            {
              part: 'Calculate the acceleration of the tip toward the axis at 180 revolutions per minute.',
              marks: 1, lines: 2,
              scheme: '\\(\\omega^{2} r = 18.8^{2} \\times 0.65\\) = **230~m~s^{-2}** (1)'
            },
            {
              part: 'Once the fan turns at a steady 180 revolutions per minute, state which of the accelerations in (e) and (f) is still present, and explain why.',
              marks: 2, lines: 2,
              scheme: ['Only the acceleration toward the axis (1)', 'The angular velocity is constant, so \\(\\alpha = 0\\), but the direction of motion of the tip keeps changing (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A laboratory centrifuge spins at 4800 revolutions per minute. It is switched off and slows with a constant angular acceleration. It makes 1200 revolutions before it stops.',
          body: [
            {
              part: 'Calculate the initial angular velocity of the centrifuge.',
              marks: 1, lines: 2,
              scheme: '\\(4800 \\times \\dfrac{2\\pi}{60}\\) = **503~rad~s^{-1}** (1)'
            },
            {
              part: 'Determine the angular acceleration of the centrifuge.',
              marks: 3, lines: 4,
              scheme: ['\\(\\Delta\\theta = 1200 \\times 2\\pi\\) = 7540~rad (1)', '\\(\\omega_{\\mathrm{f}}^{2} - \\omega_{\\mathrm{i}}^{2} = 2\\alpha\\Delta\\theta\\), so \\(\\alpha = \\dfrac{0 - 503^{2}}{2 \\times 7540}\\) (1)', '= **−17~rad~s^{-2}** (1) Allow ecf.']
            },
            {
              part: 'Calculate the time the centrifuge takes to stop.',
              marks: 2, lines: 3,
              scheme: ['\\(\\omega_{\\mathrm{f}} = \\omega_{\\mathrm{i}} + \\alpha t\\), so \\(t = \\dfrac{0 - 503}{-16.8}\\) (1); = **30~s** (1). Allow ecf.']
            },
            {
              part: 'Determine the number of revolutions it makes in the first half of this time.',
              marks: 2, lines: 4,
              scheme: ['\\(\\Delta\\theta = \\omega_{\\mathrm{i}} t + \\tfrac{1}{2}\\alpha t^{2} = 503 \\times 15 - \\tfrac{1}{2} \\times 16.8 \\times 15^{2}\\) = 5650~rad (1)', '\\(\\dfrac{5650}{2\\pi}\\) = **900 revolutions** (1) Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A potter’s wheel is switched on, runs for a while, and is then braked. The graph shows how its angular velocity \\(\\omega\\) varies with time \\(t\\).',
          body: [
            {
              figure: 'graph', size: [120, 42],
              x: { min: 0, max: 14, major: 2, minor: 4, label: '*t* / s', decimals: 0 },
              y: { min: 0, max: 8, major: 2, minor: 4, label: '*ω* / rad~s^{-1}', decimals: 0 },
              path: [[0, 0], [3, 6], [8, 6], [12, 0], [14, 0]]
            },
            {
              part: 'Determine the angular acceleration of the wheel at \\(t\\) = 2.0~s.',
              marks: 1, lines: 2,
              scheme: 'Gradient \\(\\dfrac{6.0}{3.0}\\) = **2.0~rad~s^{-2}** (1)'
            },
            {
              part: 'Determine the angular acceleration of the wheel while it is braked.',
              marks: 1, lines: 2,
              scheme: 'Gradient \\(\\dfrac{0 - 6.0}{12 - 8.0}\\) = **−1.5~rad~s^{-2}** (1)'
            },
            {
              part: 'Determine the total number of revolutions the wheel makes.',
              marks: 3, lines: 3,
              scheme: ['Angle = area under the graph (1)', '\\(\\tfrac{1}{2} \\times 3.0 \\times 6.0 + 5.0 \\times 6.0 + \\tfrac{1}{2} \\times 4.0 \\times 6.0\\) = 51~rad (1)', '\\(\\dfrac{51}{2\\pi}\\) = **8.1 revolutions** (1)']
            },
            {
              part: 'Sketch a graph of the angular displacement of the wheel against time from 0 to 14~s.',
              marks: 3, box: { height: 36 },
              scheme: ['Curve from the origin with increasing gradient to 3~s (1)', 'Straight line from 3~s to 8~s (1)', 'Gradient decreasing to zero at 12~s, then horizontal at 51~rad (1)']
            }
          ]
        },
        'break',
        {
          text: 'An electric motor drives a drum with a belt that runs round a pulley on the motor and round the rim of the drum. The belt does not slip. The pulley has a radius of 0.040~m and the drum a radius of 0.16~m.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="96mm" height="50mm" viewBox="0 0 106 55"><circle cx="22" cy="24" r="5" fill="#e9e9e9" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="22" cy="24" r="0.8" fill="#1b1b1b"/><circle cx="78" cy="24" r="17" fill="#e9e9e9" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="78" cy="24" r="0.8" fill="#1b1b1b"/><line x1="20.93" y1="19.12" x2="74.36" y2="7.39" stroke="#1b1b1b" stroke-width="0.5"/><line x1="20.93" y1="28.88" x2="74.36" y2="40.61" stroke="#1b1b1b" stroke-width="0.5"/><path d="M20.93,19.12 A5,5 0 0,0 20.93,28.88" fill="none" stroke="#1b1b1b" stroke-width="0.5"/><path d="M74.36,7.39 A17,17 0 1,1 74.36,40.61" fill="none" stroke="#1b1b1b" stroke-width="0.5"/><text x="22" y="37" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">pulley</text><text x="22" y="41" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">radius 0.040 m</text><text x="78" y="49" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">drum</text><text x="78" y="53" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">radius 0.16 m</text><text x="46" y="10" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">belt</text></svg>' },
            {
              part: 'The motor turns at 120~rad~s^{-1}. Calculate the speed of the belt.',
              marks: 1, lines: 2,
              scheme: '\\(v = \\omega r = 120 \\times 0.040\\) = **4.8~m~s^{-1}** (1)'
            },
            {
              part: 'Calculate the angular velocity of the drum.',
              marks: 2, lines: 3,
              scheme: ['The rim of the drum moves at the speed of the belt (1)', '\\(\\omega = \\dfrac{v}{r} = \\dfrac{4.8}{0.16}\\) = **30~rad~s^{-1}** (1) Allow ecf.']
            },
            {
              part: 'The motor starts from rest with an angular acceleration of 60~rad~s^{-2}. Show that the angular acceleration of the drum is 15~rad~s^{-2}.',
              marks: 2, lines: 3,
              scheme: ['The belt’s acceleration is \\(a = \\alpha r = 60 \\times 0.040\\) = 2.4~m~s^{-2} (1)', 'Drum: \\(\\alpha = \\dfrac{a}{r} = \\dfrac{2.4}{0.16}\\) = 15~rad~s^{-2} (1)']
            },
            {
              part: 'Determine the number of revolutions the drum makes while the motor reaches 120~rad~s^{-1}.',
              marks: 3, lines: 4,
              scheme: ['Time \\(t = \\dfrac{120}{60}\\) = 2.0~s (1)', 'Drum: \\(\\Delta\\theta = \\omega_{\\mathrm{i}} t + \\tfrac{1}{2}\\alpha t^{2} = \\tfrac{1}{2} \\times 15 \\times 2.0^{2}\\) = 30~rad (1)', '\\(\\dfrac{30}{2\\pi}\\) = **4.8 revolutions** (1)']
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
          text: 'A uniform ladder of length 5.0~m and weight 200~N leans against a smooth vertical wall, at an angle \\(\\theta\\) to the horizontal ground. The wall exerts no friction on the ladder. The coefficient of static friction between the ladder and the ground is 0.40.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="52mm" height="46mm" viewBox="0 0 52 46"><line x1="2" y1="42" x2="44" y2="42" stroke="#1b1b1b" stroke-width="0.5"/><line x1="40" y1="2" x2="40" y2="42" stroke="#1b1b1b" stroke-width="0.5"/><rect x="40" y="2" width="5" height="40" fill="#e9e9e9" stroke="none"/><line x1="40" y1="2" x2="40" y2="42" stroke="#1b1b1b" stroke-width="0.5"/><line x1="20" y1="42" x2="40" y2="7.4" stroke="#1b1b1b" stroke-width="1"/><path d="M28,42 A8,8 0 0,0 24,35.1" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="25.5" y="40.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">θ</text><text x="22" y="22" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">5.0 m</text></svg>' },
            {
              part: 'Show that the ladder is on the point of slipping when \\(\\theta\\) is about 51°.',
              marks: 4, lines: 5,
              scheme: ['Vertically: the normal force of the ground is 200~N; horizontally: friction at the ground equals the normal force \\(N_{\\mathrm{w}}\\) of the wall (1)', 'Torques about the foot of the ladder: \\(N_{\\mathrm{w}} \\times 5.0\\sin\\theta = 200 \\times 2.5\\cos\\theta\\) (1)', 'On the point of slipping, friction \\(= 0.40 \\times 200\\) = 80~N, so \\(N_{\\mathrm{w}}\\) = 80~N (1)', '\\(\\tan\\theta = \\dfrac{500}{80 \\times 5.0}\\) = 1.25, \\(\\theta\\) = 51° (1)']
            },
            {
              part: 'The ladder is set at 60° to the ground. A person of weight 700~N climbs it. Determine how far up the ladder the person can climb before it slips.',
              marks: 4, lines: 5,
              scheme: ['Normal force of the ground now 900~N, so the greatest friction is \\(0.40 \\times 900\\) = 360~N, and \\(N_{\\mathrm{w}}\\) = 360~N (1)', 'Torques about the foot: \\(360 \\times 5.0\\sin 60^{\\circ} = 200 \\times 2.5\\cos 60^{\\circ} + 700x\\cos 60^{\\circ}\\) (1)', '\\(1560 = 250 + 350x\\) (1); \\(x\\) = **3.7~m** along the ladder (1)']
            },
            {
              part: 'Real walls are not smooth. Suggest how friction at the wall would affect the answer to (b).',
              marks: 1, lines: 2,
              scheme: 'Upward friction at the wall takes some of the weight and adds a torque against slipping, so the person could climb higher (1)'
            }
          ]
        },
        'break',
        {
          text: 'The Earth turns once on its axis in 86~400~s. Tidal friction slows its spin: measurements show that the length of the day is increasing by about 2.0~ms per century. One century is \\(3.16 \\times 10^{9}\\)~s.',
          body: [
            {
              part: 'Show that the angular acceleration of the Earth is about \\(-5 \\times 10^{-22}\\)~rad~s^{-2}.',
              marks: 3, lines: 5,
              scheme: ['\\(\\omega = \\dfrac{2\\pi}{T} = \\dfrac{2\\pi}{86~400}\\) = \\(7.27 \\times 10^{-5}\\)~rad~s^{-1} (1)', 'After a century \\(\\omega = \\dfrac{2\\pi}{86~400.002}\\): \\(\\Delta\\omega = -1.7 \\times 10^{-12}\\)~rad~s^{-1} (1)', '\\(\\alpha = \\dfrac{\\Delta\\omega}{\\Delta t} = \\dfrac{-1.68 \\times 10^{-12}}{3.16 \\times 10^{9}}\\) = \\(-5.3 \\times 10^{-22}\\)~rad~s^{-2} (1)']
            },
            {
              part: 'Astronomers can calculate where an eclipse 2000 years ago should have been seen if the Earth had always turned at today’s angular velocity. Because the Earth turned faster then, the eclipse was really seen further round the Earth, as if the clock were out by a time \\(\\Delta t\\). Assume the angular acceleration has been constant. Determine \\(\\Delta t\\) in hours. 2000 years is \\(6.31 \\times 10^{10}\\)~s.',
              marks: 3, lines: 6,
              scheme: ['Extra angle turned, compared with a steady spin at today’s rate: \\(\\tfrac{1}{2}|\\alpha| t^{2}\\) (1)', '\\(\\tfrac{1}{2} \\times (5.3 \\times 10^{-22}) \\times (6.31 \\times 10^{10})^{2}\\) = 1.06~rad (1)', '\\(\\Delta t = \\dfrac{1.06}{7.27 \\times 10^{-5}}\\) = \\(1.5 \\times 10^{4}\\)~s = **4.1~h** (1)']
            },
            {
              part: 'Eclipse records show that \\(\\Delta t\\) is about 3~h. Suggest what this shows about the model in (b).',
              marks: 2, lines: 4,
              scheme: ['The angular acceleration has not been constant (1)', 'On average the Earth has slowed less than today’s rate suggests, so something else, such as changes in the Earth’s shape since the ice ages, has partly sped it up (1)']
            }
          ]
        }
      ]
    }
  ]
});
