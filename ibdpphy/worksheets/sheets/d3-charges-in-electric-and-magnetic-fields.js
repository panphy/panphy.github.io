// D.3 deck slides 3–22 (Parts 1 and 2): charges accelerated and deflected in uniform electric fields, energy qV,
// the force qvB on a moving charge and its direction, circular paths in a magnetic field, radius and period, the
// charge-to-mass ratio, velocity at an angle to the field, and crossed fields. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Charges in electric and magnetic fields',
  file: 'D.3 - Charges in Electric and Magnetic Fields',
  footer: 'Charges in Electric and Magnetic Fields, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~m~s^{-2}. Ignore gravity unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which combination of units is equivalent to the tesla?',
          options: ['N~C^{-1}', 'N~m~C^{-1}~s^{-1}', 'N~s~C^{-1}~m^{-1}', 'N~C~m^{-1}~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(B = \\frac{F}{qv}\\): N divided by C~m~s^{-1}.'
        },
        {
          text: 'A proton and an alpha particle are each accelerated from rest through the same potential difference. What is \\(\\dfrac{\\text{kinetic energy gained by the proton}}{\\text{kinetic energy gained by the alpha particle}}\\)?',
          options: ['\\(\\dfrac{1}{2}\\)', '1', '2', '4'],
          columns: 2,
          answer: 'A',
          scheme: 'The energy gained is \\(qV\\), and the alpha particle has twice the charge.'
        },
        {
          text: 'An electron is accelerated from rest through a potential difference of 600~V. What is its final speed?',
          options: ['\\(1.0 \\times 10^{7}\\)~m~s^{-1}', '\\(1.5 \\times 10^{7}\\)~m~s^{-1}', '\\(2.1 \\times 10^{7}\\)~m~s^{-1}', '\\(2.1 \\times 10^{14}\\)~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(eV = \\tfrac{1}{2}mv^{2}\\), so \\(v = \\sqrt{\\frac{2eV}{m}}\\) = \\(1.5 \\times 10^{7}\\)~m~s^{-1}.'
        },
        {
          text: 'Two parallel plates 4.0~mm apart have a potential difference of 200~V between them. What is the acceleration of a proton between the plates?',
          options: ['\\(4.8 \\times 10^{9}\\)~m~s^{-2}', '\\(1.9 \\times 10^{10}\\)~m~s^{-2}', '\\(4.8 \\times 10^{12}\\)~m~s^{-2}', '\\(8.8 \\times 10^{15}\\)~m~s^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E = \\frac{V}{d}\\) = \\(5.0 \\times 10^{4}\\)~V~m^{-1}; \\(a = \\frac{eE}{m_{\\mathrm{p}}}\\) = \\(4.8 \\times 10^{12}\\)~m~s^{-2}.'
        },
        'break',
        {
          text: 'An electron enters the uniform electric field between two parallel plates, moving at right angles to the field. How does its kinetic energy change while it is between the plates?',
          options: ['It increases.', 'It decreases.', 'It stays constant.', 'It decreases and then increases.'],
          columns: 2,
          answer: 'A',
          scheme: 'The force has a component along the motion as the path bends toward the positive plate, so the field does positive work.'
        },
        {
          text: 'A proton and an electron are each accelerated from rest through the same potential difference. Which statement is correct?',
          options: [
            'They gain the same kinetic energy and reach the same speed.',
            'They gain the same kinetic energy, and the electron reaches the greater speed.',
            'The electron gains more kinetic energy and reaches the greater speed.',
            'The proton gains more kinetic energy and reaches the greater speed.'
          ],
          answer: 'B',
          scheme: 'Same \\(qV\\) for charges of the same size; \\(v = \\sqrt{\\frac{2qV}{m}}\\), so the lighter electron is faster.'
        },
        {
          text: 'An electron is accelerated from rest through a potential difference of 5.0~kV. What is the kinetic energy it gains?',
          options: ['\\(8.0 \\times 10^{-19}\\)~J', '\\(8.0 \\times 10^{-16}\\)~J', '\\(8.0 \\times 10^{-13}\\)~J', '\\(3.1 \\times 10^{22}\\)~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(qV = (1.60 \\times 10^{-19}) \\times 5000\\) = \\(8.0 \\times 10^{-16}\\)~J.'
        },
        {
          text: 'An electron beam passes between two parallel deflecting plates and is deflected toward one of them. Which change increases the deflection?',
          options: [
            'using shorter plates',
            'increasing the accelerating voltage of the electron gun',
            'moving the plates further apart at the same potential difference',
            'increasing the potential difference between the plates'
          ],
          answer: 'D',
          scheme: 'A larger \\(E = \\frac{V}{d}\\) gives a larger acceleration across the plates for the same time between them.'
        },
        {
          text: 'An electron moves at \\(3.0 \\times 10^{6}\\)~m~s^{-1} at 30° to a uniform magnetic field of strength 0.20~T. What is the magnetic force on the electron?',
          options: ['\\(4.8 \\times 10^{-14}\\)~N', '\\(8.3 \\times 10^{-14}\\)~N', '\\(9.6 \\times 10^{-14}\\)~N', '\\(6.0 \\times 10^{5}\\)~N'],
          columns: 2,
          answer: 'A',
          scheme: '\\(F = qvB\\sin\\theta = (1.60 \\times 10^{-19}) \\times (3.0 \\times 10^{6}) \\times 0.20 \\times \\sin 30^{\\circ}\\) = \\(4.8 \\times 10^{-14}\\)~N.'
        },
        'break',
        {
          text: 'Which particle experiences no force?',
          options: [
            'a proton at rest in an electric field',
            'an electron moving at right angles to a magnetic field',
            'a neutron moving at right angles to a magnetic field',
            'an electron at rest in an electric field'
          ],
          columns: 2,
          answer: 'C',
          scheme: 'The neutron has no charge. An electric field pushes any charge, moving or not.'
        },
        {
          text: 'An electron moves due east, horizontally, through a magnetic field that points vertically downward. What is the direction of the magnetic force on the electron?',
          options: ['north', 'south', 'vertically upward', 'vertically downward'],
          columns: 2,
          answer: 'B',
          scheme: 'For a positive charge the force would be north; the electron is negative, so the force is south.'
        },
        {
          text: 'A proton moves in a circle at right angles to a uniform magnetic field. Which statement about its motion is correct?',
          options: [
            'Its speed and its velocity are both constant.',
            'Its speed and its velocity both change.',
            'Its speed changes and its velocity is constant.',
            'Its speed is constant and its velocity changes.'
          ],
          answer: 'D',
          scheme: 'The force is always at right angles to the velocity: it changes the direction only.'
        },
        {
          text: 'A proton and an alpha particle have the same kinetic energy. Each moves at right angles to the same uniform magnetic field. What is \\(\\dfrac{\\text{radius of the path of the alpha particle}}{\\text{radius of the path of the proton}}\\)?',
          options: ['\\(\\dfrac{1}{2}\\)', '1', '\\(\\sqrt{2}\\)', '2'],
          columns: 2,
          answer: 'B',
          scheme: '\\(r = \\frac{mv}{qB} = \\frac{\\sqrt{2mE_{\\mathrm{k}}}}{qB}\\): twice the momentum and twice the charge.'
        },
        {
          text: 'A charged particle moves in a circle in a uniform magnetic field, taking time \\(T\\) for one orbit. The magnetic field strength is doubled. What is the new time for one orbit?',
          options: ['\\(2T\\)', '\\(T\\)', '\\(\\dfrac{T}{2}\\)', '\\(\\dfrac{T}{4}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(T = \\frac{2\\pi m}{qB}\\), inversely proportional to \\(B\\).'
        },
        'break',
        {
          text: 'An electron moves at \\(4.0 \\times 10^{6}\\)~m~s^{-1} at right angles to a uniform magnetic field of strength 0.50~mT. What is the radius of its path?',
          options: ['\\(4.6 \\times 10^{-5}\\)~m', '0.023~m', '0.046~m', '84~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(r = \\frac{mv}{qB}\\), with \\(B\\) = \\(0.50 \\times 10^{-3}\\)~T: 0.046~m.'
        },
        {
          text: 'In a velocity selector, a potential difference of 600~V is applied across plates 2.0~cm apart. A magnetic field of 0.060~T acts at right angles to the electric field. What speed passes through undeflected?',
          options: ['\\(2.0 \\times 10^{-6}\\)~m~s^{-1}', '\\(5.0 \\times 10^{3}\\)~m~s^{-1}', '\\(1.0 \\times 10^{4}\\)~m~s^{-1}', '\\(5.0 \\times 10^{5}\\)~m~s^{-1}'],
          columns: 2,
          answer: 'D',
          scheme: '\\(E = \\frac{600}{0.020}\\) = \\(3.0 \\times 10^{4}\\)~V~m^{-1}; \\(v = \\frac{E}{B}\\) = \\(5.0 \\times 10^{5}\\)~m~s^{-1}.'
        },
        {
          text: 'Protons of speed \\(v\\) pass undeflected through a region of crossed electric and magnetic fields. Which of these also pass through undeflected?',
          options: [
            'protons of speed \\(2v\\)',
            'alpha particles of speed \\(\\dfrac{v}{2}\\)',
            'electrons of speed \\(2v\\)',
            'electrons of speed \\(v\\)'
          ],
          columns: 2,
          answer: 'D',
          scheme: '\\(qE = qvB\\) gives \\(v = \\frac{E}{B}\\) whatever the charge or its sign; both forces reverse for an electron.'
        },
        {
          text: 'Ions of charge \\(q\\) and mass \\(m\\) are accelerated from rest through a potential difference \\(V\\). They then move in a circle of radius \\(r\\) at right angles to a uniform magnetic field \\(B\\). Which expression gives \\(\\dfrac{q}{m}\\)?',
          options: ['\\(\\dfrac{2V}{B^{2} r^{2}}\\)', '\\(\\dfrac{V}{2B^{2} r^{2}}\\)', '\\(\\dfrac{2V}{Br}\\)', '\\(\\dfrac{B^{2} r^{2}}{2V}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(qV = \\tfrac{1}{2}mv^{2}\\) and \\(v = \\dfrac{qBr}{m}\\) give \\(qV = \\dfrac{q^{2}B^{2}r^{2}}{2m}\\).'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'In an electron gun, electrons leave a hot cathode with negligible speed and are accelerated toward an anode 2.0~cm away. The potential difference between the cathode and the anode is 1.5~kV.',
          body: [
            {
              part: 'State the kinetic energy gained by an electron, in electronvolts and in joules.',
              marks: 2, lines: 2,
              scheme: ['1500~eV (1)', '\\((1.60 \\times 10^{-19}) \\times 1500\\) = **\\(2.4 \\times 10^{-16}\\)~J** (1)']
            },
            {
              part: 'Show that the speed of an electron at the anode is about \\(2 \\times 10^{7}\\)~m~s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(eV = \\tfrac{1}{2}mv^{2}\\), so \\(v = \\sqrt{\\dfrac{2eV}{m}}\\) (1)', '\\(v = \\sqrt{\\dfrac{2 \\times (2.4 \\times 10^{-16})}{9.11 \\times 10^{-31}}}\\) = \\(2.3 \\times 10^{7}\\)~m~s^{-1} (1)']
            },
            {
              part: 'Assume the field between the cathode and the anode is uniform. Calculate the electric field strength.',
              marks: 1, lines: 2,
              scheme: '\\(E = \\dfrac{V}{d} = \\dfrac{1500}{0.020}\\) = **\\(7.5 \\times 10^{4}\\)~V~m^{-1}** (1)'
            },
            {
              part: 'Compare the electric force on an electron with its weight, and comment on your answer.',
              marks: 2, lines: 3,
              scheme: ['\\(F = eE = (1.60 \\times 10^{-19}) \\times (7.5 \\times 10^{4})\\) = \\(1.2 \\times 10^{-14}\\)~N, and the weight is \\((9.11 \\times 10^{-31}) \\times 9.8\\) = \\(8.9 \\times 10^{-30}\\)~N (1)', 'The electric force is about \\(10^{15}\\) times the weight, so gravity can be ignored (1)']
            },
            {
              part: 'The anode is moved to 1.0~cm from the cathode and the potential difference is unchanged. State and explain the effect on the speed of the electrons at the anode.',
              marks: 2, lines: 3,
              scheme: ['No change (1)', 'The work done on each electron is \\(eV\\), which depends only on the potential difference: the force doubles but acts over half the distance (1)']
            }
          ]
        },
        'break',
        {
          text: 'Electrons moving at \\(3.0 \\times 10^{7}\\)~m~s^{-1} enter the space midway between two parallel plates, at right angles to the field. The plates are 6.0~cm long and 3.0~cm apart, with a potential difference of 450~V between them. The field between the plates is uniform, and there is no field outside them.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="104mm" height="44mm" viewBox="0 0 130 55"><rect x="30" y="8" width="60" height="2" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><rect x="30" y="40" width="60" height="2" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><text x="92" y="11" font-size="4" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">+</text><text x="92" y="43" font-size="4" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−</text><line x1="38" y1="10" x2="38" y2="40" stroke="#777" stroke-width="0.25"/><polyline points="37.155,29.7 38,31 38.845,29.7" fill="none" stroke="#777" stroke-width="0.25"/><line x1="50" y1="10" x2="50" y2="40" stroke="#777" stroke-width="0.25"/><polyline points="49.155,29.7 50,31 50.845,29.7" fill="none" stroke="#777" stroke-width="0.25"/><line x1="62" y1="10" x2="62" y2="40" stroke="#777" stroke-width="0.25"/><polyline points="61.155,29.7 62,31 62.845,29.7" fill="none" stroke="#777" stroke-width="0.25"/><line x1="74" y1="10" x2="74" y2="40" stroke="#777" stroke-width="0.25"/><polyline points="73.155,29.7 74,31 74.845,29.7" fill="none" stroke="#777" stroke-width="0.25"/><line x1="86" y1="10" x2="86" y2="40" stroke="#777" stroke-width="0.25"/><polyline points="85.155,29.7 86,31 86.845,29.7" fill="none" stroke="#777" stroke-width="0.25"/><line x1="4" y1="25" x2="26" y2="25" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="24.4,23.96 26,25 24.4,26.04" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="4" cy="25" r="1.2" fill="#1b1b1b"/><text x="3" y="21" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">electron</text><line x1="122" y1="4" x2="122" y2="48" stroke="#1b1b1b" stroke-width="0.6"/><text x="122" y="52" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">screen</text><line x1="30" y1="4" x2="90" y2="4" stroke="#666" stroke-width="0.25"/><line x1="30" y1="2.8" x2="30" y2="5.2" stroke="#666" stroke-width="0.25"/><line x1="90" y1="2.8" x2="90" y2="5.2" stroke="#666" stroke-width="0.25"/><text x="60" y="3" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">6.0 cm</text><line x1="100" y1="10" x2="100" y2="40" stroke="#666" stroke-width="0.25"/><line x1="98.8" y1="10" x2="101.2" y2="10" stroke="#666" stroke-width="0.25"/><line x1="98.8" y1="40" x2="101.2" y2="40" stroke="#666" stroke-width="0.25"/><text x="102" y="26" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3.0 cm</text></svg>' },
            {
              part: 'Calculate the electric field strength between the plates.',
              marks: 1, lines: 2,
              scheme: '\\(E = \\dfrac{V}{d} = \\dfrac{450}{0.030}\\) = **\\(1.5 \\times 10^{4}\\)~V~m^{-1}** (1)'
            },
            {
              part: 'Draw, on the diagram, the path of the electrons between the plates and from the plates to the screen.',
              marks: 2,
              scheme: ['A curve (parabola) bending toward the positive plate between the plates (1)', 'A straight line from the end of the plates to the screen, along the direction at exit (1)']
            },
            {
              part: 'Calculate the time an electron spends between the plates.',
              marks: 1, lines: 2,
              scheme: '\\(t = \\dfrac{L}{v} = \\dfrac{0.060}{3.0 \\times 10^{7}}\\) = **\\(2.0 \\times 10^{-9}\\)~s** (1)'
            },
            {
              part: 'Show that the deflection of an electron as it leaves the plates is about 5~mm.',
              marks: 3, lines: 4,
              scheme: ['\\(a = \\dfrac{eE}{m} = \\dfrac{(1.60 \\times 10^{-19}) \\times (1.5 \\times 10^{4})}{9.11 \\times 10^{-31}}\\) = \\(2.6 \\times 10^{15}\\)~m~s^{-2} (1)', '\\(y = \\tfrac{1}{2}at^{2}\\) (1)', '\\(y = \\tfrac{1}{2} \\times (2.6 \\times 10^{15}) \\times (2.0 \\times 10^{-9})^{2}\\) = \\(5.3 \\times 10^{-3}\\)~m (1)']
            },
            {
              part: 'Determine the angle between the direction of the electrons as they leave the plates and their original direction.',
              marks: 2, lines: 3,
              scheme: ['Velocity across the plates \\(at = (2.6 \\times 10^{15}) \\times (2.0 \\times 10^{-9})\\) = \\(5.3 \\times 10^{6}\\)~m~s^{-1} (1)', '\\(\\tan\\theta = \\dfrac{5.3 \\times 10^{6}}{3.0 \\times 10^{7}}\\), so \\(\\theta\\) = **10°** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'An alpha particle of mass \\(6.64 \\times 10^{-27}\\)~kg and charge \\(+2e\\) moves at \\(1.5 \\times 10^{7}\\)~m~s^{-1}. At P it enters a region of uniform magnetic field of strength 0.80~T, directed into the page, moving at right angles to the field.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="46.5mm" viewBox="0 0 120 62"><rect x="40" y="4" width="76" height="52" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="44.0" y1="8.0" x2="46.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="10.0" x2="46.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="8.0" x2="52.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="10.0" x2="52.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="8.0" x2="58.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="10.0" x2="58.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="8.0" x2="64.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="10.0" x2="64.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="8.0" x2="70.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="10.0" x2="70.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="8.0" x2="76.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="10.0" x2="76.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="8.0" x2="82.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="10.0" x2="82.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="8.0" x2="88.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="10.0" x2="88.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="8.0" x2="94.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="10.0" x2="94.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="8.0" x2="100.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="10.0" x2="100.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="8.0" x2="106.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="10.0" x2="106.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="8.0" x2="112.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="10.0" x2="112.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="14.0" x2="46.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="16.0" x2="46.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="14.0" x2="52.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="16.0" x2="52.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="14.0" x2="58.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="16.0" x2="58.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="14.0" x2="64.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="16.0" x2="64.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="14.0" x2="70.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="16.0" x2="70.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="14.0" x2="76.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="16.0" x2="76.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="14.0" x2="82.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="16.0" x2="82.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="14.0" x2="88.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="16.0" x2="88.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="14.0" x2="94.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="16.0" x2="94.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="14.0" x2="100.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="16.0" x2="100.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="14.0" x2="106.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="16.0" x2="106.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="14.0" x2="112.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="16.0" x2="112.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="20.0" x2="46.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="22.0" x2="46.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="20.0" x2="52.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="22.0" x2="52.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="20.0" x2="58.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="22.0" x2="58.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="20.0" x2="64.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="22.0" x2="64.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="20.0" x2="70.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="22.0" x2="70.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="20.0" x2="76.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="22.0" x2="76.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="20.0" x2="82.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="22.0" x2="82.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="20.0" x2="88.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="22.0" x2="88.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="20.0" x2="94.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="22.0" x2="94.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="20.0" x2="100.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="22.0" x2="100.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="20.0" x2="106.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="22.0" x2="106.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="20.0" x2="112.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="22.0" x2="112.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="26.0" x2="46.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="28.0" x2="46.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="26.0" x2="52.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="28.0" x2="52.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="26.0" x2="58.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="28.0" x2="58.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="26.0" x2="64.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="28.0" x2="64.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="26.0" x2="70.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="28.0" x2="70.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="26.0" x2="76.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="28.0" x2="76.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="26.0" x2="82.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="28.0" x2="82.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="26.0" x2="88.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="28.0" x2="88.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="26.0" x2="94.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="28.0" x2="94.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="26.0" x2="100.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="28.0" x2="100.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="26.0" x2="106.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="28.0" x2="106.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="26.0" x2="112.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="28.0" x2="112.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="32.0" x2="46.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="34.0" x2="46.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="32.0" x2="52.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="34.0" x2="52.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="32.0" x2="58.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="34.0" x2="58.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="32.0" x2="64.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="34.0" x2="64.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="32.0" x2="70.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="34.0" x2="70.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="32.0" x2="76.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="34.0" x2="76.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="32.0" x2="82.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="34.0" x2="82.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="32.0" x2="88.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="34.0" x2="88.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="32.0" x2="94.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="34.0" x2="94.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="32.0" x2="100.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="34.0" x2="100.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="32.0" x2="106.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="34.0" x2="106.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="32.0" x2="112.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="34.0" x2="112.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="38.0" x2="46.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="40.0" x2="46.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="38.0" x2="52.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="40.0" x2="52.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="38.0" x2="58.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="40.0" x2="58.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="38.0" x2="64.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="40.0" x2="64.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="38.0" x2="70.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="40.0" x2="70.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="38.0" x2="76.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="40.0" x2="76.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="38.0" x2="82.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="40.0" x2="82.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="38.0" x2="88.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="40.0" x2="88.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="38.0" x2="94.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="40.0" x2="94.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="38.0" x2="100.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="40.0" x2="100.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="38.0" x2="106.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="40.0" x2="106.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="38.0" x2="112.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="40.0" x2="112.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="44.0" x2="46.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="46.0" x2="46.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="44.0" x2="52.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="46.0" x2="52.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="44.0" x2="58.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="46.0" x2="58.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="44.0" x2="64.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="46.0" x2="64.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="44.0" x2="70.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="46.0" x2="70.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="44.0" x2="76.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="46.0" x2="76.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="44.0" x2="82.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="46.0" x2="82.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="44.0" x2="88.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="46.0" x2="88.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="44.0" x2="94.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="46.0" x2="94.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="44.0" x2="100.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="46.0" x2="100.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="44.0" x2="106.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="46.0" x2="106.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="44.0" x2="112.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="46.0" x2="112.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="50.0" x2="46.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="44.0" y1="52.0" x2="46.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="50.0" x2="52.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="50.0" y1="52.0" x2="52.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="50.0" x2="58.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="56.0" y1="52.0" x2="58.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="50.0" x2="64.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="62.0" y1="52.0" x2="64.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="50.0" x2="70.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="68.0" y1="52.0" x2="70.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="50.0" x2="76.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="74.0" y1="52.0" x2="76.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="50.0" x2="82.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="80.0" y1="52.0" x2="82.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="50.0" x2="88.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="86.0" y1="52.0" x2="88.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="50.0" x2="94.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="92.0" y1="52.0" x2="94.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="50.0" x2="100.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="98.0" y1="52.0" x2="100.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="50.0" x2="106.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="104.0" y1="52.0" x2="106.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="50.0" x2="112.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="110.0" y1="52.0" x2="112.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="8" y1="39" x2="38" y2="39" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="36.4,37.96 38,39 36.4,40.04" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="8" cy="39" r="1.4" fill="#1b1b1b"/><text x="6" y="35" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">alpha particle</text><circle cx="40" cy="39" r="0.8" fill="#1b1b1b"/><text x="37" y="44" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><text x="118" y="58.5" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">Field into the page</text></svg>' },
            {
              part: 'Outline two differences between the force on a charge in a magnetic field and the force on a charge in an electric field.',
              marks: 2, lines: 4,
              scheme: ['The magnetic force acts only on a moving charge; the electric force acts on a charge at rest too (1)', 'The magnetic force is at right angles to the field and the velocity; the electric force is along the field (1)']
            },
            {
              part: 'Calculate the magnetic force on the alpha particle at P.',
              marks: 2, lines: 3,
              scheme: ['\\(F = qvB\\sin\\theta\\), with \\(q = 2 \\times (1.60 \\times 10^{-19})\\) and \\(\\theta = 90^{\\circ}\\) (1)', '\\(F = (3.2 \\times 10^{-19}) \\times (1.5 \\times 10^{7}) \\times 0.80\\) = **\\(3.8 \\times 10^{-12}\\)~N** (1)']
            },
            {
              part: 'Draw, on the diagram, an arrow at P to show the direction of the magnetic force.',
              marks: 1,
              scheme: 'Up the page, at right angles to the velocity (1)'
            },
            {
              part: 'Explain why the alpha particle moves in a circle in the field.',
              marks: 2, lines: 4,
              scheme: ['The force is always at right angles to the velocity, so it does no work and the speed stays constant (1)', 'A force of constant size always at right angles to the motion gives uniform circular motion (1)']
            }
          ]
        },
        'break',
        {
          text: 'A proton moves at \\(3.0 \\times 10^{6}\\)~m~s^{-1} at right angles to a uniform magnetic field of strength 0.15~T.',
          body: [
            {
              part: 'Show that the radius of the path of a particle of mass \\(m\\), charge \\(q\\) and speed \\(v\\) moving at right angles to a field \\(B\\) is \\(r = \\frac{mv}{qB}\\).',
              marks: 1, lines: 3,
              scheme: 'The magnetic force is the centripetal force: \\(qvB = \\dfrac{mv^{2}}{r}\\), so \\(r = \\dfrac{mv}{qB}\\) (1)'
            },
            {
              part: 'Calculate the radius of the path of the proton.',
              marks: 2, lines: 3,
              scheme: ['\\(r = \\dfrac{(1.673 \\times 10^{-27}) \\times (3.0 \\times 10^{6})}{(1.60 \\times 10^{-19}) \\times 0.15}\\) (1)', '= **0.21~m** (1)']
            },
            {
              part: 'Determine the time the proton takes to complete one circle.',
              marks: 2, lines: 3,
              scheme: ['\\(T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi \\times 0.209}{3.0 \\times 10^{6}}\\) (1)', '= **\\(4.4 \\times 10^{-7}\\)~s** (1). Allow ecf.']
            },
            {
              part: 'An alpha particle, with four times the mass and twice the charge of the proton, moves at the same speed in the same field. Determine the radius of its path and the time it takes to complete one circle.',
              marks: 3, lines: 5,
              scheme: ['\\(\\dfrac{m}{q}\\) is twice as large (1)', 'Radius \\(2 \\times 0.209\\) = **0.42~m** (1)', 'Time \\(\\dfrac{2\\pi r}{v}\\) doubles, with twice the radius at the same speed: **\\(8.8 \\times 10^{-7}\\)~s** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student measures the charge-to-mass ratio \\(\\frac{e}{m}\\) of the electron with a fine beam tube. Electrons are accelerated from rest through a potential difference \\(V\\) and then move in a circle at right angles to a uniform magnetic field of strength 0.80~mT. The student measures the diameter \\(d\\) of the glowing circle for different values of \\(V\\).',
          body: [
            { table: { head: ['\\(V\\) / V', '150', '200', '250', '300', '350'], rows: [['\\(d\\) / cm', '10.4', '12.0', '13.4', '14.6', '15.8'], ['\\(r^{2}\\) / \\(10^{-3}\\)~m^{2}', '2.70', '3.60', '4.49', '', '']] } },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '5.33 and 6.24 (1)'
            },
            {
              figure: 'graph', size: [100, 56],
              x: { min: 0, max: 400, major: 50, minor: 5, label: '*V* / V', decimals: 0 },
              y: { min: 0, max: 7, major: 1, minor: 5, label: '*r*^{2} / 10^{-3}~m^{2}', decimals: 0 },
              points: [[150, 2.70], [200, 3.60], [250, 4.49]]
            },
            {
              part: 'Plot the two remaining points and draw the line of best fit.',
              marks: 2,
              scheme: ['Both points plotted to within half a small square (1)', 'A straight line through the points that passes close to the origin (1)']
            },
            {
              part: 'The gradient of the graph is \\(\\frac{2m}{eB^{2}}\\). Determine \\(\\frac{e}{m}\\).',
              marks: 3, lines: 3,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{6.2 \\times 10^{-3}}{350}\\) = \\(1.77 \\times 10^{-5}\\)~m^{2}~V^{-1} (1)', '\\(\\dfrac{e}{m} = \\dfrac{2}{\\text{gradient} \\times B^{2}} = \\dfrac{2}{(1.77 \\times 10^{-5}) \\times (0.80 \\times 10^{-3})^{2}}\\) (1)', '= **\\(1.8 \\times 10^{11}\\)~C~kg^{-1}** (1). Accept 1.7 to \\(1.8 \\times 10^{11}\\).']
            },
            {
              part: 'Each diameter is measured to \\(\\pm 0.2\\)~cm. Calculate the percentage uncertainty in \\(r^{2}\\) for the reading at 150~V.',
              marks: 2, lines: 3,
              scheme: ['Percentage uncertainty in \\(d\\), and so in \\(r\\): \\(\\dfrac{0.2}{10.4} \\times 100\\) = 1.9% (1)', 'Doubled for the square: **4%** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Positive neon ions, each of charge \\(+e\\), pass through a velocity selector in which a uniform electric field of strength \\(4.0 \\times 10^{4}\\)~V~m^{-1} is at right angles to a uniform magnetic field of strength 0.10~T, directed into the page. Ions that pass straight through leave by the slit S into a uniform magnetic field of 0.10~T, also into the page, where they move in a semicircle onto the detector.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="76mm" height="45.5mm" viewBox="0 0 126 76"><rect x="14" y="40" width="40" height="1.6" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><rect x="14" y="54" width="40" height="1.6" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><line x1="17.0" y1="44.0" x2="19.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="17.0" y1="46.0" x2="19.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="23.0" y1="44.0" x2="25.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="23.0" y1="46.0" x2="25.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="29.0" y1="44.0" x2="31.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="29.0" y1="46.0" x2="31.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="35.0" y1="44.0" x2="37.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="35.0" y1="46.0" x2="37.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="41.0" y1="44.0" x2="43.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="41.0" y1="46.0" x2="43.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="47.0" y1="44.0" x2="49.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="47.0" y1="46.0" x2="49.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="17.0" y1="50.0" x2="19.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="17.0" y1="52.0" x2="19.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="23.0" y1="50.0" x2="25.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="23.0" y1="52.0" x2="25.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="29.0" y1="50.0" x2="31.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="29.0" y1="52.0" x2="31.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="35.0" y1="50.0" x2="37.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="35.0" y1="52.0" x2="37.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="41.0" y1="50.0" x2="43.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="41.0" y1="52.0" x2="43.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="47.0" y1="50.0" x2="49.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="47.0" y1="52.0" x2="49.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="2" y1="48.5" x2="12" y2="48.5" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="10.4,47.46 12,48.5 10.4,49.54" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="2" y="45.5" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">ions</text><text x="34" y="62" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">velocity selector</text><line x1="62" y1="4" x2="62" y2="46" stroke="#1b1b1b" stroke-width="0.9"/><line x1="62" y1="51" x2="62" y2="70" stroke="#1b1b1b" stroke-width="0.6"/><text x="60" y="20" font-size="3.0" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">detector</text><text x="60" y="54" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">S</text><rect x="62.6" y="4" width="62" height="66" fill="none" stroke="#999" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="67.0" y1="8.0" x2="69.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="10.0" x2="69.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="8.0" x2="75.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="10.0" x2="75.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="8.0" x2="81.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="10.0" x2="81.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="8.0" x2="87.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="10.0" x2="87.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="8.0" x2="93.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="10.0" x2="93.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="8.0" x2="99.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="10.0" x2="99.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="8.0" x2="105.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="10.0" x2="105.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="8.0" x2="111.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="10.0" x2="111.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="8.0" x2="117.0" y2="10.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="10.0" x2="117.0" y2="8.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="14.0" x2="69.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="16.0" x2="69.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="14.0" x2="75.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="16.0" x2="75.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="14.0" x2="81.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="16.0" x2="81.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="14.0" x2="87.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="16.0" x2="87.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="14.0" x2="93.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="16.0" x2="93.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="14.0" x2="99.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="16.0" x2="99.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="14.0" x2="105.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="16.0" x2="105.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="14.0" x2="111.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="16.0" x2="111.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="14.0" x2="117.0" y2="16.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="16.0" x2="117.0" y2="14.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="20.0" x2="69.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="22.0" x2="69.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="20.0" x2="75.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="22.0" x2="75.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="20.0" x2="81.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="22.0" x2="81.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="20.0" x2="87.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="22.0" x2="87.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="20.0" x2="93.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="22.0" x2="93.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="20.0" x2="99.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="22.0" x2="99.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="20.0" x2="105.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="22.0" x2="105.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="20.0" x2="111.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="22.0" x2="111.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="20.0" x2="117.0" y2="22.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="22.0" x2="117.0" y2="20.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="26.0" x2="69.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="28.0" x2="69.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="26.0" x2="75.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="28.0" x2="75.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="26.0" x2="81.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="28.0" x2="81.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="26.0" x2="87.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="28.0" x2="87.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="26.0" x2="93.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="28.0" x2="93.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="26.0" x2="99.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="28.0" x2="99.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="26.0" x2="105.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="28.0" x2="105.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="26.0" x2="111.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="28.0" x2="111.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="26.0" x2="117.0" y2="28.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="28.0" x2="117.0" y2="26.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="32.0" x2="69.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="34.0" x2="69.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="32.0" x2="75.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="34.0" x2="75.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="32.0" x2="81.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="34.0" x2="81.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="32.0" x2="87.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="34.0" x2="87.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="32.0" x2="93.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="34.0" x2="93.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="32.0" x2="99.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="34.0" x2="99.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="32.0" x2="105.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="34.0" x2="105.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="32.0" x2="111.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="34.0" x2="111.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="32.0" x2="117.0" y2="34.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="34.0" x2="117.0" y2="32.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="38.0" x2="69.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="40.0" x2="69.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="38.0" x2="75.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="40.0" x2="75.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="38.0" x2="81.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="40.0" x2="81.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="38.0" x2="87.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="40.0" x2="87.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="38.0" x2="93.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="40.0" x2="93.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="38.0" x2="99.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="40.0" x2="99.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="38.0" x2="105.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="40.0" x2="105.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="38.0" x2="111.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="40.0" x2="111.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="38.0" x2="117.0" y2="40.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="40.0" x2="117.0" y2="38.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="44.0" x2="69.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="46.0" x2="69.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="44.0" x2="75.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="46.0" x2="75.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="44.0" x2="81.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="46.0" x2="81.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="44.0" x2="87.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="46.0" x2="87.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="44.0" x2="93.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="46.0" x2="93.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="44.0" x2="99.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="46.0" x2="99.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="44.0" x2="105.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="46.0" x2="105.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="44.0" x2="111.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="46.0" x2="111.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="44.0" x2="117.0" y2="46.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="46.0" x2="117.0" y2="44.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="50.0" x2="69.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="52.0" x2="69.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="50.0" x2="75.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="52.0" x2="75.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="50.0" x2="81.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="52.0" x2="81.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="50.0" x2="87.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="52.0" x2="87.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="50.0" x2="93.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="52.0" x2="93.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="50.0" x2="99.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="52.0" x2="99.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="50.0" x2="105.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="52.0" x2="105.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="50.0" x2="111.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="52.0" x2="111.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="50.0" x2="117.0" y2="52.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="52.0" x2="117.0" y2="50.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="56.0" x2="69.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="58.0" x2="69.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="56.0" x2="75.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="58.0" x2="75.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="56.0" x2="81.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="58.0" x2="81.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="56.0" x2="87.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="58.0" x2="87.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="56.0" x2="93.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="58.0" x2="93.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="56.0" x2="99.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="58.0" x2="99.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="56.0" x2="105.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="58.0" x2="105.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="56.0" x2="111.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="58.0" x2="111.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="56.0" x2="117.0" y2="58.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="58.0" x2="117.0" y2="56.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="62.0" x2="69.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="67.0" y1="64.0" x2="69.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="62.0" x2="75.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="73.0" y1="64.0" x2="75.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="62.0" x2="81.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="79.0" y1="64.0" x2="81.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="62.0" x2="87.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="85.0" y1="64.0" x2="87.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="62.0" x2="93.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="91.0" y1="64.0" x2="93.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="62.0" x2="99.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="97.0" y1="64.0" x2="99.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="62.0" x2="105.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="103.0" y1="64.0" x2="105.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="62.0" x2="111.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="109.0" y1="64.0" x2="111.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="62.0" x2="117.0" y2="64.0" stroke="#555" stroke-width="0.25"/><line x1="115.0" y1="64.0" x2="117.0" y2="62.0" stroke="#555" stroke-width="0.25"/><line x1="55" y1="48.5" x2="66" y2="48.5" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="64.4,47.46 66,48.5 64.4,49.54" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="124" y="74" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">Fields into the page; diagram not to scale</text></svg>' },
            {
              part: 'Explain why ions of only one speed leave through the slit S.',
              marks: 2, lines: 3,
              scheme: ['The electric force \\(qE\\) is the same at every speed, but the magnetic force \\(qvB\\) increases with speed (1)', 'Only when \\(qE = qvB\\) is the resultant force zero, so faster and slower ions are deflected and miss the slit (1)']
            },
            {
              part: 'Calculate the speed of the ions that leave through S.',
              marks: 1, lines: 2,
              scheme: '\\(v = \\dfrac{E}{B} = \\dfrac{4.0 \\times 10^{4}}{0.10}\\) = **\\(4.0 \\times 10^{5}\\)~m~s^{-1}** (1)'
            },
            { p: 'The beam contains neon-20 ions, of mass 20~u, and neon-22 ions, of mass 22~u.' },
            {
              part: 'Calculate the radius of the semicircle of a neon-20 ion.',
              marks: 2, lines: 3,
              scheme: ['\\(qvB = \\dfrac{mv^{2}}{r}\\), so \\(r = \\dfrac{mv}{qB} = \\dfrac{20 \\times (1.661 \\times 10^{-27}) \\times (4.0 \\times 10^{5})}{(1.60 \\times 10^{-19}) \\times 0.10}\\) (1)', '= **0.83~m** (1). Allow ecf.']
            },
            {
              part: 'Determine the distance between the points where the two kinds of ion land on the detector.',
              marks: 2, lines: 3,
              scheme: ['Radius for neon-22: \\(\\dfrac{22}{20} \\times 0.83\\) = 0.91~m (1)', 'The ions land a diameter from S: \\(2 \\times (0.914 - 0.831)\\) = **0.17~m** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'An electron from the Sun moves at \\(6.0 \\times 10^{6}\\)~m~s^{-1} high above the Earth’s polar regions, where the Earth’s magnetic field has a strength of \\(5.0 \\times 10^{-5}\\)~T. The velocity of the electron is at 30° to the field.',
          body: [
            {
              part: 'Explain why the path of the electron is a helix about the field lines.',
              marks: 2, lines: 4,
              scheme: ['The velocity component along the field gives no force, so the electron moves along the field at constant velocity (1)', 'The component at right angles to the field gives circular motion; the two together make a helix (1)']
            },
            {
              part: 'Calculate the components of the velocity of the electron along the field and at right angles to the field.',
              marks: 2, lines: 3,
              scheme: ['Along: \\((6.0 \\times 10^{6}) \\cos 30^{\\circ}\\) = **\\(5.2 \\times 10^{6}\\)~m~s^{-1}** (1)', 'Across: \\((6.0 \\times 10^{6}) \\sin 30^{\\circ}\\) = **\\(3.0 \\times 10^{6}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the radius of the helix.',
              marks: 2, lines: 3,
              scheme: ['\\(e(v\\sin\\theta)B = \\dfrac{m(v\\sin\\theta)^{2}}{r}\\), so \\(r = \\dfrac{mv\\sin\\theta}{eB} = \\dfrac{(9.11 \\times 10^{-31}) \\times (3.0 \\times 10^{6})}{(1.60 \\times 10^{-19}) \\times (5.0 \\times 10^{-5})}\\) (1)', '= **0.34~m** (1)']
            },
            {
              part: 'Determine the distance the electron moves along the field during one turn of the helix.',
              marks: 2, lines: 4,
              scheme: ['Time for one turn \\(T = \\dfrac{2\\pi r}{v\\sin\\theta} = \\dfrac{2\\pi \\times 0.342}{3.0 \\times 10^{6}}\\) = \\(7.2 \\times 10^{-7}\\)~s (1)', 'Distance \\((5.2 \\times 10^{6}) \\times (7.2 \\times 10^{-7})\\) = **3.7~m** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'An electron passes through a small hole in plate P at \\(4.0 \\times 10^{6}\\)~m~s^{-1}, moving at right angles to the plate toward plate Q, 2.5~cm away. Plate Q is at a lower potential than plate P, and the field between the plates is uniform.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="72mm" height="44mm" viewBox="0 0 100 58"><rect x="40" y="4" width="2" height="15" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><rect x="40" y="25" width="2" height="15" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><rect x="80" y="4" width="2" height="36" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.35"/><text x="41" y="46" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><text x="81" y="46" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Q</text><line x1="10" y1="22" x2="34" y2="22" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="32.4,20.96 34,22 32.4,23.04" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="10" cy="22" r="1.2" fill="#1b1b1b"/><text x="8" y="18" font-size="3.0" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">electron</text><line x1="42" y1="50" x2="80" y2="50" stroke="#666" stroke-width="0.25"/><line x1="42" y1="48.8" x2="42" y2="51.2" stroke="#666" stroke-width="0.25"/><line x1="80" y1="48.8" x2="80" y2="51.2" stroke="#666" stroke-width="0.25"/><text x="61" y="54.5" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2.5 cm</text></svg>' },
            {
              part: 'Calculate the kinetic energy of the electron at P, in joules and in electronvolts.',
              marks: 2, lines: 3,
              scheme: ['\\(E_{\\mathrm{k}} = \\tfrac{1}{2}mv^{2} = \\tfrac{1}{2} \\times (9.11 \\times 10^{-31}) \\times (4.0 \\times 10^{6})^{2}\\) = **\\(7.3 \\times 10^{-18}\\)~J** (1)', '\\(\\dfrac{7.29 \\times 10^{-18}}{1.60 \\times 10^{-19}}\\) = **46~eV** (1)']
            },
            {
              part: 'State the least potential difference between the plates that stops the electron before it reaches Q.',
              marks: 1, lines: 2,
              scheme: '**46~V** (1). Allow ecf.'
            },
            {
              part: 'The potential difference between the plates is 60~V. Determine how far from P the electron comes to rest.',
              marks: 3, lines: 4,
              scheme: ['\\(a = \\dfrac{eE}{m}\\), with \\(E = \\dfrac{60}{0.025}\\) = 2400~V~m^{-1}, so \\(a\\) = \\(4.2 \\times 10^{14}\\)~m~s^{-2} (1)', '\\(v^{2} - u^{2} = 2as\\) with \\(v = 0\\): \\(s = \\dfrac{u^{2}}{2a} = \\dfrac{(4.0 \\times 10^{6})^{2}}{2 \\times (4.2 \\times 10^{14})}\\) (1)', '= **0.019~m** (1). Or: \\(\\dfrac{46}{60} \\times 2.5\\)~cm = 1.9~cm, for all three marks.']
            },
            {
              part: 'Describe the motion of the electron after it comes to rest.',
              marks: 1, lines: 2,
              scheme: 'It accelerates back toward P and passes through the hole at \\(4.0 \\times 10^{6}\\)~m~s^{-1} (1)'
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
          text: 'In a cyclotron, protons move in a uniform magnetic field of strength 1.2~T inside two hollow D-shaped electrodes, the dees, of radius 0.40~m. Each time a proton crosses the narrow gap between the dees it is accelerated by a potential difference of 20~kV, which reverses direction at a fixed frequency so that it is always in step with the protons.',
          body: [
            {
              part: 'Show that the time a proton takes for each half-turn does not depend on its speed, and determine the frequency of the alternating potential difference.',
              marks: 3, lines: 5,
              scheme: ['\\(qvB = \\dfrac{mv^{2}}{r}\\) gives \\(r = \\dfrac{mv}{qB}\\), so \\(T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi m}{qB}\\), with no \\(v\\) (1)', 'The potential difference completes one cycle per orbit: \\(f = \\dfrac{qB}{2\\pi m}\\) (1)', '\\(f = \\dfrac{(1.60 \\times 10^{-19}) \\times 1.2}{2\\pi \\times (1.673 \\times 10^{-27})}\\) = **\\(1.8 \\times 10^{7}\\)~Hz** (1)']
            },
            {
              part: 'Determine the kinetic energy, in MeV, of the protons as they leave the cyclotron at the edge of the dees.',
              marks: 3, lines: 5,
              scheme: ['\\(v = \\dfrac{qBr}{m} = \\dfrac{(1.60 \\times 10^{-19}) \\times 1.2 \\times 0.40}{1.673 \\times 10^{-27}}\\) = \\(4.6 \\times 10^{7}\\)~m~s^{-1} (1)', '\\(E_{\\mathrm{k}} = \\tfrac{1}{2}mv^{2}\\) = \\(1.76 \\times 10^{-12}\\)~J (1)', '\\(\\dfrac{1.76 \\times 10^{-12}}{1.60 \\times 10^{-13}}\\) = **11~MeV** (1)']
            },
            {
              part: 'Estimate the number of complete turns a proton makes in the cyclotron.',
              marks: 2, lines: 3,
              scheme: ['Two crossings per turn: 40~keV per turn (1)', '\\(\\dfrac{11 \\times 10^{6}}{40 \\times 10^{3}}\\) ≈ **280** turns (1). Allow ecf.']
            },
            {
              part: 'Suggest why the energy calculated in (b) may be an overestimate.',
              marks: 1, lines: 3,
              scheme: 'The exit speed is about 15% of the speed of light; above about 10% the Newtonian equation \\(\\tfrac{1}{2}mv^{2}\\) no longer holds, so the model is unreliable: the momentum \\(qBr\\) is fixed, and the true kinetic energy for that momentum is less than \\(\\dfrac{p^{2}}{2m}\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A beam of electrons moves from left to right across the page between two horizontal parallel plates 5.0~cm long, entering at right angles to the uniform electric field of strength \\(1.2 \\times 10^{4}\\)~V~m^{-1} between them. The upper plate is positive. A uniform magnetic field, at right angles to the page, is then applied over the same region. When its strength is \\(6.0 \\times 10^{-4}\\)~T the beam passes through undeflected. With the magnetic field switched off, the beam is deflected by 6.6~mm by the time it leaves the plates.',
          body: [
            {
              part: 'State and explain whether the magnetic field is directed into or out of the page.',
              marks: 1, lines: 2,
              scheme: 'Into the page: the electric force on the electrons is up the page, so the magnetic force must be down the page (1)'
            },
            {
              part: 'Determine the speed of the electrons.',
              marks: 1, lines: 2,
              scheme: '\\(eE = evB\\), so \\(v = \\dfrac{E}{B} = \\dfrac{1.2 \\times 10^{4}}{6.0 \\times 10^{-4}}\\) = **\\(2.0 \\times 10^{7}\\)~m~s^{-1}** (1)'
            },
            {
              part: 'Show that \\(\\frac{e}{m} = \\frac{2yv^{2}}{EL^{2}}\\), where \\(y\\) is the deflection and \\(L\\) the length of the plates, and determine \\(\\frac{e}{m}\\).',
              marks: 4, lines: 5,
              scheme: ['\\(y = \\tfrac{1}{2}at^{2}\\) with \\(a = \\dfrac{eE}{m}\\) and \\(t = \\dfrac{L}{v}\\) (1)', '\\(y = \\dfrac{eEL^{2}}{2mv^{2}}\\), which rearranges to the expression (1)', '\\(\\dfrac{e}{m} = \\dfrac{2 \\times (6.6 \\times 10^{-3}) \\times (2.0 \\times 10^{7})^{2}}{(1.2 \\times 10^{4}) \\times 0.050^{2}}\\) (1)', '= **\\(1.8 \\times 10^{11}\\)~C~kg^{-1}** (1). Allow ecf.']
            },
            {
              part: 'The deflection is measured to \\(\\pm 0.2\\)~mm and the magnetic field strength to \\(\\pm 2\\)%. The other quantities have negligible uncertainty. Determine the absolute uncertainty in \\(\\frac{e}{m}\\), and state whether the result agrees with the accepted value of \\(1.76 \\times 10^{11}\\)~C~kg^{-1}.',
              marks: 3, lines: 4,
              scheme: ['\\(v = \\frac{E}{B}\\) carries 2%, so \\(v^{2}\\) carries 4%; \\(y\\) carries \\(\\dfrac{0.2}{6.6}\\) = 3% (1)', 'Total 7%, so \\(\\dfrac{e}{m}\\) = \\((1.76 \\pm 0.12) \\times 10^{11}\\)~C~kg^{-1} (1)', 'The accepted value lies within the range, so the result agrees (1)']
            }
          ]
        }
      ]
    }
  ]
});
