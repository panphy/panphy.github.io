// D.1 deck slides 15–33 (Parts 2 and 3): Newton’s law of gravitation, the inverse square law, point masses and
// spheres, gravitational force as the centripetal force, deducing Kepler’s third law and weighing a central body,
// gravitational field strength, the field of a point mass, field lines, the field in orbit and weightlessness, and
// the resultant field of two bodies. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Gravitation and gravitational fields',
  file: 'D.1 - Gravitation and Gravitational Fields',
  footer: 'Gravitation and Gravitational Fields, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(G\\) = \\(6.67 \\times 10^{-11}\\)~N~m^{2}~kg^{-2} and, at the surface of the Earth, \\(g\\) = 9.8~N~kg^{-1}. Mass of the Earth = \\(5.97 \\times 10^{24}\\)~kg; radius of the Earth = \\(6.37 \\times 10^{6}\\)~m.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'The gravitational force between two point masses is \\(F\\). Both masses are doubled and the distance between them is doubled. What is the new force?',
          options: ['\\(\\dfrac{F}{4}\\)', '\\(\\dfrac{F}{2}\\)', '\\(F\\)', '\\(2F\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'The product of the masses is 4 times larger and \\(r^{2}\\) is 4 times larger.'
        },
        {
          text: 'What are the SI base units of the gravitational constant \\(G\\)?',
          options: ['m^{3}~kg^{-1}~s^{-2}', 'm^{3}~kg~s^{-2}', 'm^{2}~kg^{-2}~s^{-2}', 'kg~m~s^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: 'N~m^{2}~kg^{-2} = kg~m~s^{-2} × m^{2}~kg^{-2} = m^{3}~kg^{-1}~s^{-2}.'
        },
        {
          text: 'Two cars, each of mass 1000~kg, are parked with their centers of mass 5.0~m apart. Treating them as point masses, what is the gravitational force between them?',
          options: ['\\(2.7 \\times 10^{-9}\\)~N', '\\(2.7 \\times 10^{-6}\\)~N', '\\(1.3 \\times 10^{-5}\\)~N', '\\(6.7 \\times 10^{-5}\\)~N'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F = \\frac{(6.67 \\times 10^{-11}) \\times 1000^{2}}{5.0^{2}}\\) = \\(2.7 \\times 10^{-6}\\)~N.'
        },
        {
          text: 'A student falls toward the Earth with an acceleration of 9.8~m~s^{-2}. Which statement about the Earth is correct?',
          options: [
            'The student does not pull on the Earth.',
            'The student pulls the Earth with an equal force, but the Earth’s acceleration is tiny.',
            'The student pulls the Earth with a much smaller force than the Earth pulls the student.',
            'The Earth accelerates toward the student at 9.8~m~s^{-2}.'
          ],
          answer: 'B',
          scheme: 'A Newton’s third law pair: equal forces; the Earth’s mass is enormous.'
        },
        'break',
        {
          text: 'A satellite is at a height of \\(2R\\) above the surface of a planet of radius \\(R\\). What is \\(\\dfrac{\\text{gravitational force on it there}}{\\text{gravitational force on it at the surface}}\\)?',
          options: ['\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{1}{3}\\)', '\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{9}\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'Distance from the center \\(3R\\), so \\(\\dfrac{1}{3^{2}}\\).'
        },
        {
          text: 'A planet has twice the mass of the Earth and twice its radius. What is the gravitational field strength at its surface?',
          options: ['2.5~N~kg^{-1}', '4.9~N~kg^{-1}', '9.8~N~kg^{-1}', '20~N~kg^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(g = \\dfrac{GM}{r^{2}}\\): \\(9.8 \\times \\dfrac{2}{2^{2}}\\) = 4.9~N~kg^{-1}.'
        },
        {
          text: 'Which unit is equivalent to N~kg^{-1}?',
          options: ['kg~m~s^{-2}', 'm~s^{-1}', 'm~s^{-2}', 'N~m^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '1~N = 1~kg~m~s^{-2}, so 1~N~kg^{-1} = 1~m~s^{-2}.'
        },
        {
          text: 'Gravitational field strength is defined using a small test mass. Why must the test mass be small?',
          options: [
            'So that the force on it is easy to measure.',
            'So that it does not change the field it is measuring.',
            'So that air resistance on it can be ignored.',
            'So that its weight is zero.'
          ],
          answer: 'B',
          scheme: 'A large mass would disturb the mass that produces the field.'
        },
        {
          text: 'Why is the gravitational field across a laboratory treated as uniform?',
          options: [
            'Gravity does not depend on distance over short ranges.',
            'The field lines point to the center of the Earth, which is so far away that across the room they are nearly parallel.',
            'The floor of the laboratory pushes up evenly on everything in it.',
            'The air in the laboratory has the same density everywhere.'
          ],
          answer: 'B',
          scheme: 'The distance to the center changes very little, so the size and direction of \\(g\\) hardly change.'
        },
        'break',
        {
          text: 'Astronauts in a space station in a low orbit float inside it. What is the reason?',
          options: [
            'There is no gravitational field at the height of the station.',
            'An outward force balances the gravitational force on them.',
            'The astronauts and the station fall around the Earth with the same acceleration.',
            'The station is above the atmosphere.'
          ],
          answer: 'C',
          scheme: 'Both are in free fall, so the floor exerts no force on the astronauts.'
        },
        {
          text: 'The mass of a satellite in a circular orbit is doubled, and the orbital radius is unchanged. What happens to its orbital period?',
          options: ['It halves.', 'It is unchanged.', 'It increases by a factor of \\(\\sqrt{2}\\).', 'It doubles.'],
          columns: 2,
          answer: 'B',
          scheme: 'The mass of the satellite cancels from \\(\\dfrac{GMm}{r^{2}} = \\dfrac{4\\pi^{2} m r}{T^{2}}\\).'
        },
        {
          text: 'For satellites of a planet, a graph of \\(T^{2}\\) against \\(r^{3}\\) is a straight line of gradient \\(k\\). What is the mass of the planet?',
          options: ['\\(\\dfrac{4\\pi^{2}}{Gk}\\)', '\\(\\dfrac{Gk}{4\\pi^{2}}\\)', '\\(\\dfrac{4\\pi^{2} k}{G}\\)', '\\(\\dfrac{k}{4\\pi^{2} G}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(T^{2} = \\dfrac{4\\pi^{2}}{GM} r^{3}\\), so \\(k = \\dfrac{4\\pi^{2}}{GM}\\).'
        },
        {
          text: 'The gravitational field strength at the surface of Mars is 3.7~N~kg^{-1}. The radius of Mars is \\(3.39 \\times 10^{6}\\)~m. What is the mass of Mars?',
          options: ['\\(1.9 \\times 10^{17}\\)~kg', '\\(6.4 \\times 10^{20}\\)~kg', '\\(6.4 \\times 10^{23}\\)~kg', '\\(2.2 \\times 10^{30}\\)~kg'],
          columns: 2,
          answer: 'C',
          scheme: '\\(M = \\frac{g r^{2}}{G}\\) = \\(6.4 \\times 10^{23}\\)~kg.'
        },
        'break',
        {
          text: 'Two point masses \\(M\\) and \\(4M\\) are a distance \\(d\\) apart. At what distance from \\(M\\), on the line between them, is the resultant gravitational field zero?',
          options: ['\\(\\dfrac{d}{5}\\)', '\\(\\dfrac{d}{4}\\)', '\\(\\dfrac{d}{3}\\)', '\\(\\dfrac{d}{2}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{x}{d - x} = \\sqrt{\\dfrac{1}{4}}\\), so \\(x = \\dfrac{d}{3}\\).'
        },
        {
          text: 'Point P lies between two bodies X and Y, on the line joining them. At P, body X produces a gravitational field of 7.0~N~kg^{-1} and body Y produces a field of 3.0~N~kg^{-1}. What is the magnitude of the resultant field at P?',
          options: ['3.0~N~kg^{-1}', '4.0~N~kg^{-1}', '7.6~N~kg^{-1}', '10~N~kg^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Each field points toward its own body, so between them they are opposite: \\(7.0 - 3.0\\) = 4.0~N~kg^{-1}.'
        },
        {
          text: 'Satellite Q orbits the Earth at four times the orbital radius of satellite P. Both orbits are circular. What is \\(\\dfrac{\\text{speed of Q}}{\\text{speed of P}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\dfrac{GMm}{r^{2}} = \\dfrac{mv^{2}}{r}\\) gives \\(v^{2} \\propto \\dfrac{1}{r}\\), so \\(v\\) halves.'
        },
        {
          text: 'A satellite orbits the Earth at a distance of \\(4R\\) from its center, where \\(R\\) is the radius of the Earth. What is the centripetal acceleration of the satellite?',
          options: ['0.61~m~s^{-2}', '2.5~m~s^{-2}', '4.9~m~s^{-2}', '9.8~m~s^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: 'Gravity provides it: \\(g = \\dfrac{9.8}{4^{2}}\\) = 0.61~m~s^{-2}.'
        },
        {
          text: 'Which statement about gravitational field lines is correct?',
          options: [
            'They point away from the mass that produces the field.',
            'They are further apart where the field is stronger.',
            'They show the direction of the force on a mass placed in the field.',
            'They cross where the fields of two bodies overlap.'
          ],
          answer: 'C',
          scheme: 'They point toward the mass, are closer where the field is stronger and never cross.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'In a modern torsion balance, a small lead sphere of mass 0.015~kg is attracted by a large lead sphere of mass 1.5~kg. Their centers are 0.046~m apart.',
          body: [
            {
              part: 'State Newton’s universal law of gravitation.',
              marks: 2, lines: 3,
              scheme: ['Every point mass attracts every other point mass with a force proportional to the product of their masses (1)', 'And inversely proportional to the square of their separation (1)']
            },
            {
              part: 'Explain why the spheres can be treated as point masses at their centers.',
              marks: 1, lines: 2,
              scheme: 'Outside a uniform sphere, the field is the same as if all its mass were at its center (1)'
            },
            {
              part: 'Calculate the gravitational force between the spheres.',
              marks: 2, lines: 3,
              scheme: ['\\(F = G\\dfrac{m_{1} m_{2}}{r^{2}} = \\dfrac{(6.67 \\times 10^{-11}) \\times 1.5 \\times 0.015}{0.046^{2}}\\) (1)', '= **\\(7.1 \\times 10^{-10}\\)~N** (1)']
            },
            {
              part: 'Determine \\(\\dfrac{\\text{gravitational force between the spheres}}{\\text{weight of the small sphere}}\\).',
              marks: 2, lines: 3,
              scheme: ['Weight \\(0.015 \\times 9.8\\) = 0.147~N (1)', 'Ratio \\(\\dfrac{7.1 \\times 10^{-10}}{0.147}\\) = **\\(4.8 \\times 10^{-9}\\)** (1). Allow ecf.']
            },
            {
              part: 'Suggest why the gravitational constant is hard to measure precisely.',
              marks: 2, lines: 3,
              scheme: ['The force between laboratory masses is tiny (1)', 'Air currents, vibrations or the pull of nearby objects can be as large as it (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the gravitational field strength \\(g\\) varies with distance \\(r\\) from the center of a planet of radius \\(3.0 \\times 10^{6}\\)~m, from its surface outward.',
          body: [
            {
              figure: 'graph', size: [110, 48],
              x: { min: 0, max: 12, major: 2, minor: 4, label: '*r* / 10^{6}~m', decimals: 0 },
              y: { min: 0, max: 7, major: 1, minor: 5, label: '*g* / N~kg^{-1}', decimals: 0 },
              path: [[3, 6], [3.5, 4.408], [4, 3.375], [4.5, 2.667], [5, 2.16], [5.5, 1.785], [6, 1.5], [7, 1.102], [8, 0.844], [9, 0.667], [10, 0.54], [11, 0.446], [12, 0.375]]
            },
            {
              part: 'Use two points on the graph to show that \\(g\\) obeys an inverse square law.',
              marks: 2, lines: 4,
              scheme: ['For example \\(g\\) = 6.0~N~kg^{-1} at \\(r\\) = 3.0 and 1.5~N~kg^{-1} at \\(r\\) = 6.0 (1)', 'Doubling \\(r\\) divides \\(g\\) by 4, or \\(g r^{2}\\) is constant (1)']
            },
            {
              part: 'Determine the mass of the planet.',
              marks: 2, lines: 3,
              scheme: ['\\(g = \\dfrac{GM}{r^{2}}\\), so \\(M = \\dfrac{g r^{2}}{G} = \\dfrac{6.0 \\times (3.0 \\times 10^{6})^{2}}{6.67 \\times 10^{-11}}\\) (1)', '= **\\(8.1 \\times 10^{23}\\)~kg** (1)']
            },
            {
              part: 'A space probe of mass 1200~kg is at \\(r\\) = \\(9.0 \\times 10^{6}\\)~m. Determine the gravitational force on it.',
              marks: 2, lines: 2,
              scheme: ['\\(g\\) read from the graph, 0.67~N~kg^{-1} (1)', '\\(F = mg = 1200 \\times 0.67\\) = **800~N** (1)']
            },
            {
              part: 'Explain why the curve is not drawn for \\(r\\) &lt; \\(3.0 \\times 10^{6}\\)~m.',
              marks: 1, lines: 2,
              scheme: 'Inside the planet, \\(g = \\dfrac{GM}{r^{2}}\\) no longer applies: the equation holds only at the surface and outside (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Europa, a moon of Jupiter, moves in a circular orbit of radius \\(6.71 \\times 10^{8}\\)~m with a period of 3.55 days.',
          body: [
            {
              part: 'Show that \\(T^{2} = \\dfrac{4\\pi^{2}}{GM} r^{3}\\) for a moon of mass \\(m\\) in a circular orbit of radius \\(r\\) round a planet of mass \\(M\\).',
              marks: 3, lines: 5,
              scheme: ['The gravitational force provides the centripetal force (1)', '\\(\\dfrac{GMm}{r^{2}} = \\dfrac{4\\pi^{2} m r}{T^{2}}\\), using \\(v = \\dfrac{2\\pi r}{T}\\) or \\(\\omega = \\dfrac{2\\pi}{T}\\) (1)', '\\(m\\) cancels and rearranging gives \\(T^{2} = \\dfrac{4\\pi^{2}}{GM} r^{3}\\) (1)']
            },
            {
              part: 'Determine the mass of Jupiter.',
              marks: 3, lines: 4,
              scheme: ['\\(T = 3.55 \\times 86~400\\) = \\(3.07 \\times 10^{5}\\)~s (1)', '\\(M = \\dfrac{4\\pi^{2} r^{3}}{G T^{2}} = \\dfrac{4\\pi^{2} \\times (6.71 \\times 10^{8})^{3}}{(6.67 \\times 10^{-11}) \\times (3.07 \\times 10^{5})^{2}}\\) (1)', '= **\\(1.9 \\times 10^{27}\\)~kg** (1)']
            },
            {
              part: 'State why the mass of Europa cannot be found from its orbit.',
              marks: 1, lines: 2,
              scheme: 'The mass of the orbiting body cancels, so the orbit does not depend on it (1)'
            },
            {
              part: 'The radius of Jupiter is \\(7.0 \\times 10^{7}\\)~m. Calculate the gravitational field strength at its surface.',
              marks: 2, lines: 3,
              scheme: ['\\(g = \\dfrac{GM}{r^{2}} = \\dfrac{(6.67 \\times 10^{-11}) \\times (1.9 \\times 10^{27})}{(7.0 \\times 10^{7})^{2}}\\) (1)', '= **26~N~kg^{-1}** (1). Allow ecf from (b).']
            }
          ]
        },
        'break',
        {
          text: 'This question is about gravitational fields and field lines.',
          body: [
            {
              part: 'Define gravitational field strength.',
              marks: 1, lines: 2,
              scheme: 'The force per unit mass on a small point mass placed at that point (1)'
            },
            {
              part: 'Show that the unit N~kg^{-1} is equivalent to m~s^{-2}.',
              marks: 1, lines: 2,
              scheme: '1~N = 1~kg~m~s^{-2}, so 1~N~kg^{-1} = 1~kg~m~s^{-2} per kg = 1~m~s^{-2} (1)'
            },
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="110mm" height="56mm" viewBox="0 0 110 56"><rect x="0.3" y="0.3" width="109.4" height="55.4" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><circle cx="55" cy="28" r="8" fill="#e8ecef" stroke="#1b1b1b" stroke-width="0.35"/></svg>' },
            {
              part: 'Sketch, in the frame above, the gravitational field lines around the isolated spherical planet.',
              marks: 2,
              scheme: ['Radial lines, evenly spaced, meeting the surface at right angles (1)', 'Arrows on every line pointing toward the planet (1)'],
              schemeFigure: { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="48mm" height="45mm" viewBox="0 0 64 60"><circle cx="32" cy="30" r="9" fill="#e8ecef" stroke="#1b1b1b" stroke-width="0.35"/><line x1="56.94" y1="40.33" x2="40.31" y2="33.44" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="49.30,36.33 47.71,36.51 48.71,37.75" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="42.33" y1="54.94" x2="35.44" y2="38.31" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="39.75,46.71 38.51,45.71 38.33,47.30" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="21.67" y1="54.94" x2="28.56" y2="38.31" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="25.67,47.30 25.49,45.71 24.25,46.71" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="7.06" y1="40.33" x2="23.69" y2="33.44" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="15.29,37.75 16.29,36.51 14.70,36.33" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="7.06" y1="19.67" x2="23.69" y2="26.56" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="14.70,23.67 16.29,23.49 15.29,22.25" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="21.67" y1="5.06" x2="28.56" y2="21.69" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="24.25,13.29 25.49,14.29 25.67,12.70" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="42.33" y1="5.06" x2="35.44" y2="21.69" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="38.33,12.70 38.51,14.29 39.75,13.29" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="56.94" y1="19.67" x2="40.31" y2="26.56" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="48.71,22.25 47.71,23.49 49.30,23.67" fill="none" stroke="#1b1b1b" stroke-width="0.3"/></svg>' }
            },
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="110mm" height="36mm" viewBox="0 0 110 36"><rect x="0.3" y="0.3" width="109.4" height="35.4" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><rect x="0.6" y="28" width="108.8" height="7.4" fill="#e8ecef"/><line x1="0.6" y1="28" x2="109.4" y2="28" stroke="#1b1b1b" stroke-width="0.4"/></svg>' },
            {
              part: 'The frame above shows a small region just above the surface of the Earth. Sketch the gravitational field lines in it.',
              marks: 2,
              scheme: ['Parallel lines, evenly spaced, at right angles to the surface (1)', 'Arrows pointing down, toward the surface (1)'],
              schemeFigure: { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="48mm" height="30mm" viewBox="0 0 64 40"><rect x="4" y="30" width="56" height="7" fill="#e8ecef" stroke="none"/><line x1="4" y1="30" x2="60" y2="30" stroke="#1b1b1b" stroke-width="0.4"/><line x1="10" y1="3" x2="10" y2="30" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="9.23,16.10 10.00,17.50 10.77,16.10" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="21" y1="3" x2="21" y2="30" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="20.23,16.10 21.00,17.50 21.77,16.10" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="32" y1="3" x2="32" y2="30" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="31.23,16.10 32.00,17.50 32.77,16.10" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="43" y1="3" x2="43" y2="30" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="42.23,16.10 43.00,17.50 43.77,16.10" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="54" y1="3" x2="54" y2="30" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="53.23,16.10 54.00,17.50 54.77,16.10" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="32.0" y="35.5" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">surface</text></svg>' }
            },
            {
              part: 'Explain why two gravitational field lines can never cross.',
              marks: 1, lines: 3,
              scheme: 'A line shows the direction of the force on a mass; at a crossing a mass would have two directions of force at once (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A weather satellite moves in a circular orbit 850~km above the surface of the Earth.',
          body: [
            {
              part: 'Calculate the gravitational field strength at the height of the satellite.',
              marks: 2, lines: 3,
              scheme: ['\\(r = (6.37 \\times 10^{6}) + (8.5 \\times 10^{5})\\) = \\(7.22 \\times 10^{6}\\)~m (1)', '\\(g = \\dfrac{GM}{r^{2}} = \\dfrac{(6.67 \\times 10^{-11}) \\times (5.97 \\times 10^{24})}{(7.22 \\times 10^{6})^{2}}\\) = **7.6~N~kg^{-1}** (1)']
            },
            {
              part: 'Show that the orbital speed of the satellite is about 7.4~km~s^{-1}.',
              marks: 3, lines: 4,
              scheme: ['Gravitational force = centripetal force: \\(\\dfrac{GMm}{r^{2}} = \\dfrac{mv^{2}}{r}\\) (1)', '\\(v = \\sqrt{\\dfrac{GM}{r}} = \\sqrt{\\dfrac{(6.67 \\times 10^{-11}) \\times (5.97 \\times 10^{24})}{7.22 \\times 10^{6}}}\\) (1)', '= \\(7.43 \\times 10^{3}\\)~m~s^{-1} (1)']
            },
            {
              part: 'Calculate the orbital period of the satellite, in minutes.',
              marks: 2, lines: 3,
              scheme: ['\\(T = \\dfrac{2\\pi r}{v} = \\dfrac{2\\pi \\times (7.22 \\times 10^{6})}{7.43 \\times 10^{3}}\\) = 6100~s (1)', '= **102 minutes** (1)']
            },
            {
              part: 'A student says that the satellite stays up because there is no gravity at that height. Explain why the student is wrong, and why the satellite does not fall to the ground.',
              marks: 2, lines: 4,
              scheme: ['The field there is 7.6~N~kg^{-1}, nearly 80% of its value at the surface (1)', 'Gravity provides the centripetal force: the satellite is falling, but its sideways speed carries it round the Earth so it keeps missing the ground (1)']
            }
          ]
        },
        'break',
        {
          text: 'The Earth orbits the Sun at a distance of \\(1.50 \\times 10^{11}\\)~m. The mass of the Sun is \\(1.99 \\times 10^{30}\\)~kg. P is the point on the line between the Sun and the Earth where their resultant gravitational field is zero.',
          body: [
            {
              part: 'Explain why there is a point between the Sun and the Earth where the resultant field is zero.',
              marks: 2, lines: 3,
              scheme: ['Between the bodies the two fields point in opposite directions (1)', 'The Sun’s field falls and the Earth’s grows as the Earth is approached, so at one point they are equal in size (1)']
            },
            {
              part: 'Determine the distance of P from the Earth.',
              marks: 3, lines: 5,
              scheme: ['\\(\\dfrac{GM_{\\mathrm{S}}}{x^{2}} = \\dfrac{GM_{\\mathrm{E}}}{(d - x)^{2}}\\), where \\(x\\) is the distance from the Sun (1)', '\\(\\dfrac{x}{d - x} = \\sqrt{\\dfrac{1.99 \\times 10^{30}}{5.97 \\times 10^{24}}}\\) = 577 (1)', '\\(d - x = \\dfrac{1.50 \\times 10^{11}}{578}\\) = **\\(2.6 \\times 10^{8}\\)~m** (1)']
            },
            {
              part: 'Calculate the resultant gravitational field strength halfway between the Sun and the Earth, and state its direction.',
              marks: 2, lines: 4,
              scheme: ['Sun: \\(\\dfrac{(6.67 \\times 10^{-11}) \\times (1.99 \\times 10^{30})}{(7.50 \\times 10^{10})^{2}}\\) = 0.024~N~kg^{-1}; the Earth’s field there, \\(7 \\times 10^{-8}\\)~N~kg^{-1}, is negligible (1)', '**0.024~N~kg^{-1}, toward the Sun** (1)']
            },
            {
              part: 'Suggest why P is much closer to the Earth than to the Sun.',
              marks: 1, lines: 2,
              scheme: 'The Earth’s mass is far smaller, so its field matches the Sun’s only very close to the Earth (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A space probe measures the gravitational field strength \\(g\\) at different distances \\(r\\) from the center of a planet.',
          body: [
            { table: {
              head: ['\\(r\\) / \\(10^{7}\\)~m', '\\(g\\) / N~kg^{-1}', '\\(\\dfrac{1}{r^{2}}\\) / \\(10^{-14}\\)~m^{-2}'],
              rows: [
                ['1.0', '3.25', '1.00'],
                ['1.5', '1.45', ''],
                ['2.0', '0.81', '0.25'],
                ['2.5', '0.52', ''],
                ['3.0', '0.36', '0.11']
              ]
            } },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '0.44 and 0.16 (1)'
            },
            {
              figure: 'graph', size: [110, 50],
              x: { min: 0, max: 1.0, major: 0.2, minor: 4, label: '1 / *r*^{2} / 10^{-14}~m^{-2}', decimals: 1 },
              y: { min: 0, max: 3.5, major: 0.5, minor: 5, label: '*g* / N~kg^{-1}', decimals: 1 }
            },
            {
              part: 'Plot the data on the grid and draw the line of best fit.',
              marks: 2,
              scheme: ['All points plotted correctly, to within half a small square (1)', 'A straight line through the origin (1)']
            },
            {
              part: 'Explain how the graph shows that \\(g\\) is inversely proportional to \\(r^{2}\\).',
              marks: 1, lines: 2,
              scheme: 'A straight line through the origin, so \\(g \\propto \\dfrac{1}{r^{2}}\\) (1)'
            },
            {
              part: 'Determine the mass of the planet.',
              marks: 3, lines: 4,
              scheme: ['Gradient \\(= GM\\) (1)', 'Gradient from a large triangle, \\(\\dfrac{3.25}{1.00 \\times 10^{-14}}\\) = \\(3.25 \\times 10^{14}\\)~N~m^{2}~kg^{-1} (1)', '\\(M = \\dfrac{3.25 \\times 10^{14}}{6.67 \\times 10^{-11}}\\) = **\\(4.9 \\times 10^{24}\\)~kg** (accept 4.7 to 5.1) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A rocky planet orbiting another star has 5.0 times the mass of the Earth and 1.6 times its radius.',
          body: [
            {
              part: 'Show that the gravitational field strength at the surface of the planet is about 19~N~kg^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(g = \\dfrac{GM}{r^{2}}\\), so \\(\\dfrac{g_{\\mathrm{P}}}{g_{\\mathrm{E}}} = \\dfrac{5.0}{1.6^{2}}\\) (1)', '\\(g_{\\mathrm{P}} = 9.8 \\times 1.95\\) = 19.1~N~kg^{-1} (1)']
            },
            {
              part: 'Calculate the weight of a 70~kg astronaut on the surface of the planet.',
              marks: 1, lines: 2,
              scheme: '\\(W = mg = 70 \\times 19.1\\) = **\\(1.3 \\times 10^{3}\\)~N** (1)'
            },
            {
              part: 'Determine the height above the surface of the planet at which the field strength is 9.8~N~kg^{-1}.',
              marks: 3, lines: 5,
              scheme: ['\\(\\dfrac{r^{2}}{R_{\\mathrm{P}}^{2}} = \\dfrac{19.1}{9.8}\\), so \\(r = 1.40 R_{\\mathrm{P}}\\) (1)', '\\(R_{\\mathrm{P}} = 1.6 \\times (6.37 \\times 10^{6})\\) = \\(1.02 \\times 10^{7}\\)~m (1)', 'Height \\(0.40 \\times (1.02 \\times 10^{7})\\) = **\\(4.1 \\times 10^{6}\\)~m** (1). Accept 4.0 to \\(4.1 \\times 10^{6}\\)~m.']
            },
            {
              part: 'Another planet has less mass than the Earth but a greater surface field strength. Explain how this is possible.',
              marks: 1, lines: 3,
              scheme: '\\(g\\) depends on \\(\\dfrac{M}{r^{2}}\\): a small enough radius makes up for the smaller mass (1)'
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
          text: 'At the center of our galaxy is a compact object, Sagittarius A*. The star S2 orbits it with a period of 16.0 years. The orbit is a long ellipse whose average radius is \\(1.53 \\times 10^{14}\\)~m, and the closest approach of S2 is \\(1.8 \\times 10^{13}\\)~m. Mass of the Sun = \\(1.99 \\times 10^{30}\\)~kg; 1 year = \\(3.16 \\times 10^{7}\\)~s.',
          body: [
            {
              part: 'Treating the average radius as the radius of a circular orbit, determine the mass of Sagittarius A*, in solar masses.',
              marks: 4, lines: 6,
              scheme: ['\\(T^{2} = \\dfrac{4\\pi^{2}}{GM} r^{3}\\), so \\(M = \\dfrac{4\\pi^{2} r^{3}}{G T^{2}}\\) (1)', '\\(T = 16.0 \\times (3.16 \\times 10^{7})\\) = \\(5.06 \\times 10^{8}\\)~s (1)', '\\(M = \\dfrac{4\\pi^{2} \\times (1.53 \\times 10^{14})^{3}}{(6.67 \\times 10^{-11}) \\times (5.06 \\times 10^{8})^{2}}\\) = \\(8.3 \\times 10^{36}\\)~kg (1)', '\\(\\dfrac{8.3 \\times 10^{36}}{1.99 \\times 10^{30}}\\) = **\\(4.2 \\times 10^{6}\\) solar masses** (1)']
            },
            {
              part: 'Calculate the gravitational field strength of Sagittarius A* at the closest approach of S2, and compare it with the field of the Sun at the Earth, \\(5.9 \\times 10^{-3}\\)~N~kg^{-1}.',
              marks: 2, lines: 4,
              scheme: ['\\(g = \\dfrac{GM}{r^{2}} = \\dfrac{(6.67 \\times 10^{-11}) \\times (8.3 \\times 10^{36})}{(1.8 \\times 10^{13})^{2}}\\) = 1.7~N~kg^{-1} (1)', 'About 300 times the Sun’s field at the Earth (1). Allow ecf.']
            },
            {
              part: 'Astronomers conclude that this mass is packed into a region smaller than the orbit of S2. Explain how the orbit supports this, and why the conclusion does not depend on the mass of S2.',
              marks: 2, lines: 4,
              scheme: ['Outside a spherical mass, the field is that of a point mass at its center, so the orbit measures all the mass inside it; S2 gets as close as \\(1.8 \\times 10^{13}\\)~m and still obeys the point-mass law (1)', 'The mass of S2 cancels when the gravitational force is set equal to the centripetal force (1)']
            }
          ]
        },
        'break',
        {
          text: 'A probe coasts in a straight line from the surface of the Earth to the surface of the Moon, with its engine off. The centers of the Earth and the Moon are \\(3.84 \\times 10^{8}\\)~m apart; the Moon has mass \\(7.35 \\times 10^{22}\\)~kg and radius \\(1.74 \\times 10^{6}\\)~m. The resultant gravitational field is zero at \\(3.46 \\times 10^{8}\\)~m from the center of the Earth.',
          body: [
            {
              part: 'Sketch a graph to show how the resultant gravitational field strength varies along the path, from the surface of the Earth to the surface of the Moon. Take the direction toward the Earth as positive. Mark the values at the two surfaces.',
              marks: 3, box: { height: 55 },
              scheme: ['Starts at +9.8~N~kg^{-1} at the Earth’s surface and falls steeply, as an inverse square curve (1)', 'Stays small and positive for most of the way, crossing zero at \\(3.46 \\times 10^{8}\\)~m (1)', 'Falls steeply to about −1.6~N~kg^{-1} at the Moon’s surface (1)']
            },
            {
              part: 'Calculate the resultant field strength at \\(3.00 \\times 10^{8}\\)~m from the center of the Earth, and state its direction.',
              marks: 3, lines: 5,
              scheme: ['Earth: \\(\\dfrac{(6.67 \\times 10^{-11}) \\times (5.97 \\times 10^{24})}{(3.00 \\times 10^{8})^{2}}\\) = \\(4.42 \\times 10^{-3}\\)~N~kg^{-1} (1)', 'Moon: \\(\\dfrac{(6.67 \\times 10^{-11}) \\times (7.35 \\times 10^{22})}{(8.4 \\times 10^{7})^{2}}\\) = \\(6.9 \\times 10^{-4}\\)~N~kg^{-1} (1)', 'Resultant \\(3.7 \\times 10^{-3}\\)~N~kg^{-1}, **toward the Earth** (1)']
            },
            {
              part: 'Describe and explain how the speed of the probe changes during the journey, and state where it is least.',
              marks: 2, lines: 4,
              scheme: ['Before the zero-field point the resultant force is toward the Earth, so the probe slows down; after it the force is toward the Moon and it speeds up (1)', 'The speed is least at the zero-field point, \\(3.46 \\times 10^{8}\\)~m from the Earth (1)']
            }
          ]
        }
      ]
    }
  ]
});
