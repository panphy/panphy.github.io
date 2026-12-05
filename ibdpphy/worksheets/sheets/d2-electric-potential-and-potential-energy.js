// D.2 deck slides 35–45 (Part 4, HL only): electric potential energy, electric potential and the potential of
// several charges, work done in moving a charge and the electronvolt, field strength as the potential gradient,
// equipotential surfaces and the field and potential of a charged conducting sphere. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Electric potential and potential energy',
  file: 'D.2 - Electric Potential and Potential Energy',
  footer: 'Electric Potential and Potential Energy, DP Physics: HL Practice',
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
          text: 'Two protons are moved from a separation of \\(2r\\) to a separation of \\(r\\). What happens to the electric potential energy of the system?',
          options: ['It halves.', 'It doubles.', 'It is multiplied by 4.', 'It changes sign.'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E_{\\mathrm{p}} = k\\dfrac{q_{1} q_{2}}{r}\\): positive, and inversely proportional to \\(r\\).'
        },
        {
          text: 'Point charges of +2.0~μC and −3.0~μC are 0.30~m apart. What is the electric potential energy of the system?',
          options: ['−0.60~J', '−0.18~J', '+0.18~J', '+0.60~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E_{\\mathrm{p}} = \\dfrac{(8.99 \\times 10^{9}) \\times (2.0 \\times 10^{-6}) \\times (-3.0 \\times 10^{-6})}{0.30}\\) = −0.18~J.'
        },
        {
          text: 'What is the electric potential 0.40~m from a point charge of −8.0~nC?',
          options: ['+180~V', '−180~V', '−450~V', '+450~V'],
          columns: 2,
          answer: 'B',
          scheme: '\\(V_{\\mathrm{e}} = \\dfrac{kQ}{r} = \\dfrac{(8.99 \\times 10^{9}) \\times (-8.0 \\times 10^{-9})}{0.40}\\) = −180~V.'
        },
        {
          text: 'What is an energy of 5.0~MeV in joules?',
          options: ['\\(8.0 \\times 10^{-19}\\)~J', '\\(8.0 \\times 10^{-16}\\)~J', '\\(8.0 \\times 10^{-13}\\)~J', '\\(3.1 \\times 10^{25}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\((5.0 \\times 10^{6}) \\times (1.60 \\times 10^{-19})\\) = \\(8.0 \\times 10^{-13}\\)~J.'
        },
        'break',
        {
          text: 'Point charges \\(+Q\\) and \\(-Q\\) are fixed a distance apart. Which describes the electric potential and the electric field strength at the midpoint between them?',
          optionHead: ['Potential', 'Field strength'],
          options: [['zero', 'not zero'], ['zero', 'zero'], ['not zero', 'zero'], ['not zero', 'not zero']],
          answer: 'A',
          scheme: 'The potentials cancel as scalars; the fields both point toward \\(-Q\\) and add.'
        },
        {
          text: 'Two equal positive point charges are fixed a distance apart. Which describes the electric potential and the electric field strength at the midpoint between them?',
          optionHead: ['Potential', 'Field strength'],
          options: [['zero', 'not zero'], ['zero', 'zero'], ['not zero', 'zero'], ['not zero', 'not zero']],
          answer: 'C',
          scheme: 'The two positive potentials add; the fields are equal and opposite.'
        },
        {
          text: 'A charge of +3.0~μC is moved from a point where the potential is 20~V to a point where it is 120~V. What work must be done?',
          options: ['\\(6.0 \\times 10^{-5}\\)~J', '\\(3.0 \\times 10^{-4}\\)~J', '\\(3.6 \\times 10^{-4}\\)~J', '\\(4.2 \\times 10^{-4}\\)~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(W = q\\Delta V_{\\mathrm{e}} = (3.0 \\times 10^{-6}) \\times 100\\) = \\(3.0 \\times 10^{-4}\\)~J.'
        },
        {
          text: 'An alpha particle, of charge +2\\(e\\), is accelerated from rest through a potential difference of 2.0~kV. What kinetic energy does it gain?',
          options: ['1.0~keV', '2.0~keV', '4.0~keV', '8.0~keV'],
          columns: 2,
          answer: 'C',
          scheme: 'Each \\(e\\) gains 2.0~keV, so \\(2e\\) gains 4.0~keV.'
        },
        {
          text: 'A charge is moved along an equipotential surface. Which statement is correct?',
          options: ['No work is done on the charge by the field.', 'There is no electric force on the charge.', 'The electric field strength there is zero.', 'The kinetic energy of the charge must increase.'],
          answer: 'A',
          scheme: '\\(\\Delta V_{\\mathrm{e}} = 0\\), so \\(W = q\\Delta V_{\\mathrm{e}} = 0\\); the force is at right angles to the surface.'
        },
        'break',
        {
          text: 'Along the \\(x\\)-axis, the electric potential falls steadily from 300~V at \\(x\\) = 0 to 0~V at \\(x\\) = 6.0~cm. Which describes the electric field in this region?',
          optionHead: ['Field strength', 'Direction'],
          options: [['\\(5.0 \\times 10^{3}\\)~V~m^{-1}', 'toward \\(+x\\)'], ['\\(5.0 \\times 10^{3}\\)~V~m^{-1}', 'toward \\(-x\\)'], ['50~V~m^{-1}', 'toward \\(+x\\)'], ['50~V~m^{-1}', 'toward \\(-x\\)']],
          answer: 'A',
          scheme: '\\(E = -\\dfrac{\\Delta V_{\\mathrm{e}}}{\\Delta r} = -\\dfrac{0 - 300}{0.060}\\) = \\(5.0 \\times 10^{3}\\)~V~m^{-1}, from high to low potential.'
        },
        {
          text: 'Equipotential surfaces are drawn around an isolated point charge at equal steps of potential. Which statement is correct?',
          options: ['The surfaces are evenly spaced.', 'The spacing of the surfaces increases with distance from the charge.', 'The spacing of the surfaces decreases with distance from the charge.', 'The surfaces are flat planes.'],
          answer: 'B',
          scheme: '\\(V_{\\mathrm{e}} \\propto \\dfrac{1}{r}\\), so each equal step needs a bigger change of \\(r\\) further out.'
        },
        {
          text: 'An isolated metal sphere of radius 0.10~m is at a potential of +500~V. What is the charge on the sphere?',
          options: ['0.56~nC', '5.6~nC', '56~nC', '560~nC'],
          columns: 2,
          answer: 'B',
          scheme: '\\(V_{\\mathrm{e}} = \\dfrac{kQ}{R}\\), so \\(Q = \\dfrac{500 \\times 0.10}{8.99 \\times 10^{9}}\\) = 5.6~nC.'
        },
        {
          text: 'A metal sphere of radius \\(R\\) carries a positive charge. How does the electric potential vary with the distance \\(r\\) from its center?',
          options: [
            'It is zero inside and decreases as \\(\\dfrac{1}{r}\\) outside.',
            'It is constant inside and decreases as \\(\\dfrac{1}{r}\\) outside.',
            'It increases from zero at the center to the surface, then decreases as \\(\\dfrac{1}{r}\\).',
            'It is constant inside and decreases as \\(\\dfrac{1}{r^{2}}\\) outside.'
          ],
          answer: 'B',
          scheme: 'The field inside is zero, so the potential does not change there.'
        },
        'break',
        {
          text: 'Which statement about electric field lines and potential is correct?',
          options: [
            'Field lines point from high potential to low potential.',
            'Field lines point from low potential to high potential.',
            'Field lines are parallel to equipotential surfaces.',
            'The field strength is zero wherever the potential is zero.'
          ],
          answer: 'A',
          scheme: 'A positive charge is pushed toward lower potential.'
        },
        {
          text: 'An electron moves from a point at a potential of +100~V to a point at −50~V. What happens to its electric potential energy?',
          options: ['It increases by 150~eV.', 'It decreases by 150~eV.', 'It increases by 50~eV.', 'It decreases by 50~eV.'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\Delta E_{\\mathrm{p}} = q\\Delta V_{\\mathrm{e}} = (-e) \\times (-150~\\mathrm{V})\\) = +150~eV.'
        },
        {
          text: 'The 30~V and 10~V equipotential surfaces in a field are 5.0~mm apart. What is the average electric field strength between them?',
          options: ['4.0~V~m^{-1}', '\\(4.0 \\times 10^{3}\\)~V~m^{-1}', '\\(8.0 \\times 10^{3}\\)~V~m^{-1}', '\\(1.0 \\times 10^{-4}\\)~V~m^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E = \\dfrac{20}{5.0 \\times 10^{-3}}\\) = \\(4.0 \\times 10^{3}\\)~V~m^{-1}.'
        },
        {
          text: 'Three point charges, each \\(+q\\), are at the corners of an equilateral triangle of side \\(a\\). What is the electric potential energy of the system?',
          options: ['\\(\\dfrac{kq^{2}}{a}\\)', '\\(\\dfrac{2kq^{2}}{a}\\)', '\\(\\dfrac{3kq^{2}}{a}\\)', '\\(\\dfrac{3kq^{2}}{a^{2}}\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'Three pairs, each with \\(E_{\\mathrm{p}} = \\dfrac{kq^{2}}{a}\\).'
        },
        {
          text: 'A small positive charge is released from rest near a fixed positive charge. It moves away. What happens to the electric potential energy of the system and the kinetic energy of the moving charge?',
          optionHead: ['Electric potential energy', 'Kinetic energy'],
          options: [['decreases', 'increases'], ['increases', 'decreases'], ['decreases', 'decreases'], ['increases', 'increases']],
          answer: 'A',
          scheme: 'Like charges: \\(E_{\\mathrm{p}}\\) is positive and falls as \\(r\\) grows; the total energy is constant.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'An alpha particle (charge +2\\(e\\)) with a kinetic energy of 5.0~MeV moves directly toward a gold nucleus (charge +79\\(e\\)). It stops momentarily and comes back.',
          body: [
            {
              part: 'Explain why the electric potential energy of the alpha particle and the gold nucleus is positive.',
              marks: 1, lines: 2,
              scheme: 'Like charges repel: work must be done to push them together from infinity, so \\(E_{\\mathrm{p}} = k\\frac{q_{1} q_{2}}{r} \\gt 0\\) (1)'
            },
            {
              part: 'Describe the energy changes as the alpha particle approaches the nucleus.',
              marks: 2, lines: 3,
              scheme: ['Kinetic energy is transferred to electric potential energy (1)', 'At the closest point all 5.0~MeV of kinetic energy has become potential energy (1)']
            },
            {
              part: 'Determine the distance of closest approach.',
              marks: 3, lines: 5,
              scheme: ['\\(E_{\\mathrm{k}} = (5.0 \\times 10^{6}) \\times (1.60 \\times 10^{-19}) = 8.0 \\times 10^{-13}\\)~J (1)', '\\(E_{\\mathrm{p}} = k\\dfrac{q_{1} q_{2}}{r}\\), so \\(r = \\dfrac{(8.99 \\times 10^{9}) \\times (3.20 \\times 10^{-19}) \\times (1.264 \\times 10^{-17})}{8.0 \\times 10^{-13}}\\) (1)', '= **\\(4.5 \\times 10^{-14}\\)~m** (1)']
            },
            {
              part: 'State one assumption made in (c).',
              marks: 1, lines: 2,
              scheme: 'The gold nucleus does not recoil. Or: only the electric force acts; both behave as point charges (1)'
            }
          ]
        },
        'break',
        {
          text: 'Point charges of +6.0~nC and −2.0~nC are fixed at A and B, 0.40~m apart. M is the midpoint of AB.',
          body: [
            {
              part: 'Calculate the electric potential at M.',
              marks: 2, lines: 3,
              scheme: ['\\(V_{\\mathrm{e}} = \\dfrac{kQ_{1}}{r_{1}} + \\dfrac{kQ_{2}}{r_{2}} = \\dfrac{(8.99 \\times 10^{9}) \\times ((6.0 - 2.0) \\times 10^{-9})}{0.20}\\) (1)', '= **180~V** (1)']
            },
            {
              part: 'Determine the distance from A of the point on AB, between the charges, where the electric potential is zero.',
              marks: 3, lines: 5,
              scheme: ['\\(\\dfrac{k \\times 6.0}{x} = \\dfrac{k \\times 2.0}{0.40 - x}\\) (1)', '\\(6.0(0.40 - x) = 2.0x\\), so \\(8.0x = 2.4\\) (1)', '\\(x\\) = **0.30~m** from A (1)']
            },
            {
              part: 'Explain why the electric field strength at the point in (b) is not zero.',
              marks: 2, lines: 3,
              scheme: ['Between the charges both fields point the same way, from A toward B, so they add (1)', 'Zero potential only means no net work is needed to bring a charge there from infinity (1)']
            },
            {
              part: 'Calculate the work needed to bring a charge of +1.0~nC from infinity to M.',
              marks: 2, lines: 3,
              scheme: ['\\(W = q\\Delta V_{\\mathrm{e}} = (1.0 \\times 10^{-9}) \\times (180 - 0)\\) (1)', '= **\\(1.8 \\times 10^{-7}\\)~J** (1). Allow ecf from (a).']
            }
          ]
        },
        'break',
        {
          text: 'In an electron gun, electrons leave a hot cathode with negligible speed and are accelerated toward an anode through a potential difference of 2.5~kV.',
          body: [
            {
              part: 'Define the electronvolt.',
              marks: 1, lines: 2,
              scheme: 'The work done when a charge \\(e\\) moves through a potential difference of 1~V (1)'
            },
            {
              part: 'State the kinetic energy of an electron at the anode in eV, and calculate it in joules.',
              marks: 2, lines: 3,
              scheme: ['**2500~eV** (1)', '\\(2500 \\times (1.60 \\times 10^{-19})\\) = **\\(4.0 \\times 10^{-16}\\)~J** (1)']
            },
            {
              part: 'Calculate the speed of an electron at the anode.',
              marks: 2, lines: 3,
              scheme: ['\\(E_{\\mathrm{k}} = \\tfrac{1}{2}mv^{2}\\), so \\(v = \\sqrt{\\dfrac{2 \\times (4.0 \\times 10^{-16})}{9.11 \\times 10^{-31}}}\\) (1)', '= **\\(3.0 \\times 10^{7}\\)~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'The electrons follow curved paths between the cathode and the anode. Explain why their kinetic energy at the anode does not depend on the path.',
              marks: 2, lines: 3,
              scheme: ['The work done by the field is \\(q\\Delta V_{\\mathrm{e}}\\), which depends only on the potentials at the start and the end (1)', 'The field does no net work around a closed path, so every route gives the same work (1)']
            },
            {
              part: 'A proton is accelerated from rest through the same potential difference. Calculate its final speed.',
              marks: 1, lines: 2,
              scheme: 'Same energy, \\(4.0 \\times 10^{-16}\\)~J: \\(v = \\sqrt{\\dfrac{2 \\times (4.0 \\times 10^{-16})}{1.673 \\times 10^{-27}}}\\) = **\\(6.9 \\times 10^{5}\\)~m~s^{-1}** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The graph shows how the electric potential \\(V_{\\mathrm{e}}\\) varies with the distance \\(r\\) from a positive point charge \\(Q\\).',
          body: [
            {
              figure: 'graph', size: [110, 48],
              x: { min: 0, max: 0.30, major: 0.05, minor: 5, label: '*r* / m', decimals: 2 },
              y: { min: 0, max: 400, major: 100, minor: 5, label: '*V*_{e} / V', decimals: 0 },
              path: Array.from({ length: 52 }, (_, i) => { const r = 0.045 + i * 0.005; return [r, 17.98 / r]; })
            },
            {
              part: 'Use the graph to show that \\(V_{\\mathrm{e}}\\) is inversely proportional to \\(r\\).',
              marks: 2, lines: 2,
              scheme: ['Two readings, such as 180~V at 0.10~m and 90~V at 0.20~m (1)', '\\(V_{\\mathrm{e}} r\\) is the same, 18~V~m, for each: doubling \\(r\\) halves \\(V_{\\mathrm{e}}\\) (1)']
            },
            {
              part: 'Determine \\(Q\\).',
              marks: 2, lines: 3,
              scheme: ['\\(V_{\\mathrm{e}} = \\dfrac{kQ}{r}\\), so \\(Q = \\dfrac{180 \\times 0.10}{8.99 \\times 10^{9}}\\) (1)', '= **\\(2.0 \\times 10^{-9}\\)~C** (1)']
            },
            {
              part: 'By drawing a tangent, determine the electric field strength at \\(r\\) = 0.15~m.',
              marks: 3, lines: 3,
              scheme: ['Tangent drawn at 0.15~m (1)', 'Gradient about −800~V~m^{-1} (1)', '\\(E = -\\dfrac{\\Delta V_{\\mathrm{e}}}{\\Delta r}\\) = **\\(8.0 \\times 10^{2}\\)~V~m^{-1}**, away from the charge (1). Allow 700 to 900.']
            },
            {
              part: 'Calculate the work needed to move a charge of +1.0~μC from \\(r\\) = 0.30~m to \\(r\\) = 0.10~m.',
              marks: 2, lines: 3,
              scheme: ['\\(W = q\\Delta V_{\\mathrm{e}} = (1.0 \\times 10^{-6}) \\times (180 - 60)\\) (1)', '= **\\(1.2 \\times 10^{-4}\\)~J** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Two large parallel plates are 6.0~cm apart. The upper plate is at a potential of 300~V and the lower plate is at 0~V.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="112mm" height="44mm" viewBox="0 0 112 44"><rect x="22" y="5" width="64" height="2" fill="#1b1b1b"/><rect x="22" y="37" width="64" height="2" fill="#1b1b1b"/><line x1="14" y1="7" x2="14" y2="37" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="12.9,9.2 14,7 15.1,9.2" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="12.9,34.8 14,37 15.1,34.8" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="12.5" y="23.2" font-size="3.2" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">6.0 cm</text><text x="89" y="7.3" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">300 V</text><text x="89" y="39.3" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0 V</text></svg>' },
            {
              part: 'Draw, on the diagram, the 100~V and 200~V equipotentials between the plates, and label them.',
              marks: 2,
              scheme: ['Straight lines parallel to the plates (1)', '100~V at 2.0~cm and 200~V at 4.0~cm above the lower plate (1)']
            },
            {
              part: 'Calculate the electric field strength between the plates.',
              marks: 1, lines: 2,
              scheme: '\\(E = \\dfrac{\\Delta V_{\\mathrm{e}}}{\\Delta r} = \\dfrac{300}{0.060}\\) = **\\(5.0 \\times 10^{3}\\)~V~m^{-1}** (1)'
            },
            {
              part: 'Calculate the work needed to move a charge of +2.0~μC from the 100~V equipotential to a point at 250~V.',
              marks: 2, lines: 3,
              scheme: ['\\(W = q\\Delta V_{\\mathrm{e}} = (2.0 \\times 10^{-6}) \\times (250 - 100)\\) (1)', '= **\\(3.0 \\times 10^{-4}\\)~J** (1)']
            },
            {
              part: 'Explain why no work is done when a charge moves along an equipotential, and use this to explain why equipotentials are at right angles to field lines.',
              marks: 2, lines: 4,
              scheme: ['Along an equipotential \\(\\Delta V_{\\mathrm{e}} = 0\\), so \\(W = q\\Delta V_{\\mathrm{e}} = 0\\) (1)', 'A force does no work only if it is at right angles to the motion, so the field must be at right angles to the surface (1)']
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows equipotentials around an isolated positive point charge, at 400~V, 300~V, 200~V and 100~V. The 100~V equipotential is 0.20~m from the charge.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="90mm" viewBox="0 0 92 92"><circle cx="46" cy="46" r="10" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="46" cy="46" r="13.33" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="46" cy="46" r="20" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="46" cy="46" r="40" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><rect x="41.80" y="34.50" width="8.4" height="3" fill="#fff"/><text x="46.00" y="37.00" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">400 V</text><rect x="48.46" y="32.96" width="8.4" height="3" fill="#fff"/><text x="52.66" y="35.46" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">300 V</text><rect x="59.12" y="34.50" width="8.4" height="3" fill="#fff"/><text x="63.32" y="37.00" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">200 V</text><rect x="80.44" y="34.15" width="8.4" height="3" fill="#fff"/><text x="84.64" y="36.65" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">100 V</text><circle cx="46" cy="46" r="2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="46" y="47.1" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">+</text></svg>' },
            {
              part: 'Draw, on the diagram, four electric field lines.',
              marks: 2,
              scheme: ['Straight radial lines from the charge, crossing every equipotential at right angles (1)', 'Arrows pointing away from the charge (1)']
            },
            {
              part: 'Explain why the equipotentials get further apart with distance from the charge.',
              marks: 2, lines: 2,
              scheme: ['\\(V_{\\mathrm{e}} = \\dfrac{kQ}{r}\\), so a fall of 100~V needs a larger change in \\(r\\) further out (1)', 'The field, the potential gradient, is weaker further out (1)']
            },
            {
              part: 'Determine the charge.',
              marks: 2, lines: 2,
              scheme: ['\\(Q = \\dfrac{V_{\\mathrm{e}} r}{k} = \\dfrac{100 \\times 0.20}{8.99 \\times 10^{9}}\\) (1)', '= **\\(2.2 \\times 10^{-9}\\)~C** (1)']
            },
            {
              part: 'Estimate the average field strength between the 300~V and 200~V equipotentials.',
              marks: 2, lines: 2,
              scheme: ['Radii \\(\\frac{20}{300}\\) = 0.067~m and \\(\\frac{20}{200}\\) = 0.10~m (1)', '\\(E = \\dfrac{100}{0.033}\\) = **\\(3.0 \\times 10^{3}\\)~V~m^{-1}** (1)']
            },
            {
              part: 'State the work needed to move a proton from the 100~V equipotential to the 400~V equipotential, in eV.',
              marks: 1, lines: 1,
              scheme: '**300~eV** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'An isolated metal sphere of radius 0.12~m is charged to a potential of +3.6~kV.',
          body: [
            {
              part: 'Calculate the charge on the sphere.',
              marks: 2, lines: 3,
              scheme: ['\\(V_{\\mathrm{e}} = \\dfrac{kQ}{R}\\), so \\(Q = \\dfrac{3600 \\times 0.12}{8.99 \\times 10^{9}}\\) (1)', '= **\\(4.8 \\times 10^{-8}\\)~C** (1)']
            },
            {
              part: 'State the electric potential at the center of the sphere.',
              marks: 1, lines: 1,
              scheme: '**3.6~kV** (1)'
            },
            {
              part: 'Calculate the electric field strength just outside the surface.',
              marks: 2, lines: 3,
              scheme: ['\\(E = \\dfrac{kQ}{R^{2}} = \\dfrac{(8.99 \\times 10^{9}) \\times (4.8 \\times 10^{-8})}{0.12^{2}}\\) (1)', '= **\\(3.0 \\times 10^{4}\\)~V~m^{-1}** (1)']
            },
            {
              part: 'Explain why the potential is the same at every point inside the sphere.',
              marks: 2, lines: 3,
              scheme: ['The field inside the metal is zero (1)', '\\(E = -\\dfrac{\\Delta V_{\\mathrm{e}}}{\\Delta r}\\), so the potential gradient is zero and the potential cannot change (1)']
            },
            {
              part: 'Sketch a graph of the electric potential against the distance from the center of the sphere, from the center to 0.48~m. Show the values at 0.12~m and 0.48~m.',
              marks: 2, box: { height: 44 },
              scheme: ['Constant at 3.6~kV from the center to 0.12~m (1)', 'Then a curve falling as \\(\\dfrac{1}{r}\\), to 0.90~kV at 0.48~m (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a helium ion He^{+}, a single electron is about \\(2.65 \\times 10^{-11}\\)~m from a nucleus of charge +2\\(e\\).',
          body: [
            {
              part: 'Calculate the electric potential energy of the electron and the nucleus, in joules.',
              marks: 2, lines: 3,
              scheme: ['\\(E_{\\mathrm{p}} = k\\dfrac{q_{1} q_{2}}{r} = \\dfrac{(8.99 \\times 10^{9}) \\times (3.20 \\times 10^{-19}) \\times (-1.60 \\times 10^{-19})}{2.65 \\times 10^{-11}}\\) (1)', '= **\\(-1.7 \\times 10^{-17}\\)~J** (1)']
            },
            {
              part: 'Convert this energy to electronvolts.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{-1.74 \\times 10^{-17}}{1.60 \\times 10^{-19}}\\) = **−109~eV** (1)'
            },
            {
              part: 'Explain why the potential energy is negative.',
              marks: 1, lines: 2,
              scheme: 'The charges attract: work must be done on them to separate them to infinity, where \\(E_{\\mathrm{p}}\\) = 0 (1)'
            },
            {
              part: 'The kinetic energy of the electron is +54~eV. Determine the least energy needed to remove the electron from the ion.',
              marks: 2, lines: 3,
              scheme: ['Total energy \\(-109 + 54\\) = −55~eV (1)', 'About **55~eV** must be supplied to bring the total to zero (1). Allow ecf.']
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
          text: 'Four point charges are fixed at the corners of a square of side 0.10~m: +2.0~nC at the two upper corners and −2.0~nC at the two lower corners. O is the center of the square.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="74mm" height="48.2mm" viewBox="-8 0 86 56"><rect x="15" y="8" width="40" height="40" fill="none" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><circle cx="35" cy="28" r="0.8" fill="#1b1b1b"/><circle cx="15" cy="8" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="15" y="9.1" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">+</text><circle cx="55" cy="8" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="55" y="9.1" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">+</text><circle cx="55" cy="48" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="55" y="49.1" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−</text><circle cx="15" cy="48" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="15" y="49.1" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−</text><g font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><text x="37" y="31">O</text><text x="35" y="5.2" text-anchor="middle">0.10 m</text><text x="11" y="9.2" text-anchor="end">+2.0 nC</text><text x="59" y="9.2">+2.0 nC</text><text x="59" y="49.2">−2.0 nC</text><text x="11" y="49.2" text-anchor="end">−2.0 nC</text></g></svg>' },
            {
              part: 'Show that the electric potential at O is zero.',
              marks: 1, lines: 1,
              scheme: 'All four charges are the same distance from O and the charges add to zero, so \\(\\sum \\frac{kQ}{r} = 0\\) (1)'
            },
            {
              part: 'Determine the size and direction of the electric field strength at O.',
              marks: 3, lines: 4,
              scheme: ['Each charge is \\(\\frac{0.10}{\\sqrt{2}}\\) = 0.071~m from O: \\(E = \\dfrac{(8.99 \\times 10^{9}) \\times (2.0 \\times 10^{-9})}{0.071^{2}} = 3.6 \\times 10^{3}\\)~V~m^{-1} (1)', 'The horizontal components cancel; the vertical components all point down: \\(4 \\times (3.6 \\times 10^{3}) \\times \\cos 45^{\\circ}\\) (1)', '= **\\(1.0 \\times 10^{4}\\)~V~m^{-1}**, downward, from the positive to the negative charges (1)']
            },
            {
              part: 'Determine the electric potential energy of the system of four charges.',
              marks: 3, lines: 4,
              scheme: ['Six pairs: the two like pairs along the top and bottom sides give \\(+\\frac{kq^{2}}{a}\\) each; the two unlike side pairs give \\(-\\frac{kq^{2}}{a}\\) each (1)', 'The two unlike diagonal pairs give \\(-\\frac{kq^{2}}{\\sqrt{2}a}\\) each, so \\(E_{\\mathrm{p}} = -\\dfrac{\\sqrt{2}kq^{2}}{a}\\) (1)', '\\(= -\\dfrac{\\sqrt{2} \\times (8.99 \\times 10^{9}) \\times (2.0 \\times 10^{-9})^{2}}{0.10}\\) = **\\(-5.1 \\times 10^{-7}\\)~J** (1)']
            },
            {
              part: 'A fifth charge of +1.0~nC is brought from infinity to O. State the work needed, and explain whether the charge stays at rest at O.',
              marks: 2, lines: 2,
              scheme: ['Zero work: the potential at O is zero (1)', 'It does not stay at rest: the field at O is not zero, so it is pushed downward (1)']
            }
          ]
        },
        'break',
        {
          text: 'Air breaks down, and a spark passes, when the electric field strength reaches about \\(3.0 \\times 10^{6}\\)~V~m^{-1}. The dome of a Van de Graaff generator is an isolated metal sphere of radius 0.20~m.',
          body: [
            {
              part: 'Show that the greatest potential the dome can reach is about \\(6 \\times 10^{5}\\)~V, and calculate the charge on it then.',
              marks: 3, lines: 6,
              scheme: ['At the surface \\(E = \\dfrac{kQ}{R^{2}}\\) and \\(V_{\\mathrm{e}} = \\dfrac{kQ}{R}\\), so \\(V_{\\mathrm{e}} = ER\\) (1)', '\\(V_{\\mathrm{e}} = (3.0 \\times 10^{6}) \\times 0.20 = 6.0 \\times 10^{5}\\)~V (1)', '\\(Q = \\dfrac{V_{\\mathrm{e}} R}{k} = \\dfrac{(6.0 \\times 10^{5}) \\times 0.20}{8.99 \\times 10^{9}}\\) = **\\(1.3 \\times 10^{-5}\\)~C** (1)']
            },
            {
              part: 'A small metal sphere of radius 1.0~cm is joined to the dome by a long wire. Explain why sparks now start from the small sphere, and determine the potential at which they start.',
              marks: 3, lines: 6,
              scheme: ['Joined conductors are at the same potential (1)', 'At the surface of a sphere \\(E = \\dfrac{V_{\\mathrm{e}}}{R}\\), so for the same potential the small sphere has a field 20 times stronger (1)', 'Sparks start when \\(V_{\\mathrm{e}} = (3.0 \\times 10^{6}) \\times 0.010\\) = **\\(3.0 \\times 10^{4}\\)~V** (1)']
            },
            {
              part: 'With the small sphere removed, the dome is at its greatest potential. A singly charged positive ion is released from rest at its surface. Determine the kinetic energy of the ion when it is far from the dome.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta V_{\\mathrm{e}} = -6.0 \\times 10^{5}\\)~V, so \\(\\Delta E_{\\mathrm{k}} = -q\\Delta V_{\\mathrm{e}}\\) = \\(6.0 \\times 10^{5}\\)~eV (1)', '= **\\(9.6 \\times 10^{-14}\\)~J** (1). Allow ecf from (a).']
            }
          ]
        }
      ]
    }
  ]
});
