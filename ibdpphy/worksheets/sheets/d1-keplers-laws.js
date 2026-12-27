// D.1 deck slides 3–14 (Part 1): Kepler’s three laws, elliptical orbits with the Sun at one focus, equal areas in
// equal times, T² ∝ r³ for bodies orbiting the same center, ratios between orbits and T² against r³ data. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Kepler’s laws',
  file: 'D.1 - Kepler’s Laws',
  footer: 'Kepler’s Laws, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Take the average radius of the Earth’s orbit as 1.00~AU and its period as 1.00 year. For an elliptical orbit, Kepler’s third law uses the average orbital radius, half the sum of the closest and furthest distances from the central body.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'According to Kepler’s first law, where is the Sun in the orbit of a planet?',
          options: ['at the center of the ellipse', 'at one focus of the ellipse', 'on the ellipse', 'at both foci of the ellipse'],
          columns: 2,
          answer: 'B',
          scheme: 'The orbit is an ellipse with the Sun at one focus; nothing is at the other focus.'
        },
        {
          text: 'A circular orbit is a special case of an ellipse. Which statement describes it?',
          options: ['The two foci are at the same point.', 'The two foci are as far apart as possible.', 'One focus lies on the orbit.', 'The ellipse has no foci.'],
          answer: 'A',
          scheme: 'A circle is the ellipse whose two foci coincide, at its center.'
        },
        {
          text: 'The distance between a planet and its star varies between 0.80~AU and 1.20~AU. What is the average radius of the orbit?',
          options: ['0.40~AU', '0.96~AU', '1.00~AU', '2.00~AU'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{0.80 + 1.20}{2}\\) = 1.00~AU.'
        },
        {
          text: 'Which statement is Kepler’s second law?',
          options: [
            'A planet moves through equal distances in equal times.',
            'The line from the Sun to a planet turns through equal angles in equal times.',
            'The line from the Sun to a planet sweeps out equal areas in equal times.',
            'A planet moves at the same speed all the way round its orbit.'
          ],
          answer: 'C',
          scheme: 'Equal areas in equal times; the distances and angles are not equal.'
        },
        'break',
        {
          text: 'A comet moves in a long elliptical orbit round the Sun. Where in the orbit is the speed of the comet greatest?',
          options: ['at the point furthest from the Sun', 'at the point closest to the Sun', 'at the two points where its distance from the Sun equals the average radius', 'The speed is the same everywhere.'],
          answer: 'B',
          scheme: 'Near the Sun the line is short, so the comet must move further along the orbit to sweep the same area.'
        },
        {
          text: 'A moon moves in a circular orbit round a planet. Which statement follows from Kepler’s second law?',
          options: ['The speed of the moon is constant.', 'The velocity of the moon is constant.', 'The speed of the moon increases with time.', 'The moon has no acceleration.'],
          answer: 'A',
          scheme: 'The radius is constant, so equal areas mean equal lengths of arc in equal times: constant speed. The direction changes, so the velocity does not stay constant.'
        },
        {
          text: '\\(T\\) is the period and \\(r\\) the average radius of the orbit of a planet round the Sun. Which graph is a straight line through the origin?',
          options: ['\\(T\\) against \\(r\\)', '\\(T^{2}\\) against \\(r^{3}\\)', '\\(T^{3}\\) against \\(r^{2}\\)', '\\(T\\) against \\(r^{2}\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'Kepler’s third law, \\(T^{2} \\propto r^{3}\\).'
        },
        {
          text: 'What is the SI unit of \\(\\dfrac{T^{2}}{r^{3}}\\)?',
          options: ['s~m^{-1}', 's^{2}~m^{3}', 's^{2}~m^{-3}', 's^{-2}~m^{3}'],
          columns: 2,
          answer: 'C',
          scheme: 's^{2} divided by m^{3}.'
        },
        {
          text: 'A small icy body orbits the Sun with an average radius of 9.0~AU. What is its orbital period?',
          options: ['3.0 years', '9.0 years', '27 years', '81 years'],
          columns: 2,
          answer: 'C',
          scheme: '\\(T = 1.00 \\times 9.0^{\\frac{3}{2}}\\) = 27 years.'
        },
        'break',
        {
          text: 'A comet orbits the Sun with a period of 125 years. What is the average radius of its orbit?',
          options: ['5.0~AU', '11~AU', '25~AU', '125~AU'],
          columns: 2,
          answer: 'C',
          scheme: '\\(r = 1.00 \\times 125^{\\frac{2}{3}}\\) = 25~AU.'
        },
        {
          text: 'Two moons X and Y orbit the same planet. The period of Y is 8 times the period of X. What is \\(\\dfrac{\\text{orbital radius of Y}}{\\text{orbital radius of X}}\\)?',
          options: ['2', '2.8', '4', '8'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{r_{\\mathrm{Y}}}{r_{\\mathrm{X}}} = 8^{\\frac{2}{3}}\\) = 4.'
        },
        {
          text: 'Which quantity has the same value for every planet that orbits the Sun?',
          options: ['\\(\\dfrac{T}{r}\\)', '\\(\\dfrac{T^{2}}{r^{2}}\\)', '\\(\\dfrac{T^{3}}{r^{2}}\\)', '\\(\\dfrac{r^{3}}{T^{2}}\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'If \\(\\frac{T^{2}}{r^{3}}\\) is constant, so is its reciprocal \\(\\frac{r^{3}}{T^{2}}\\).'
        },
        {
          text: 'A geostationary satellite orbits the Earth with a period of 24 hours. Another satellite orbits the Earth with a radius one quarter of that of the geostationary satellite. What is its period?',
          options: ['1.5 hours', '3.0 hours', '6.0 hours', '12 hours'],
          columns: 2,
          answer: 'B',
          scheme: '\\(T = 24 \\times \\left(\\tfrac{1}{4}\\right)^{\\frac{3}{2}} = \\dfrac{24}{8}\\) = 3.0 hours.'
        },
        'break',
        {
          text: 'The moon Tethys orbits Saturn at a radius of 295~000~km with a period of 1.89 days. The moon Rhea orbits Saturn at a radius of 527~000~km. What is the period of Rhea?',
          options: ['2.8 days', '3.4 days', '4.5 days', '6.0 days'],
          columns: 2,
          answer: 'C',
          scheme: '\\(T = 1.89 \\times \\left(\\dfrac{527}{295}\\right)^{\\frac{3}{2}}\\) = 4.5 days.'
        },
        {
          text: 'The line from the Sun to a planet sweeps out an area \\(A\\) in 30 days near the closest point of the orbit. How long does the line take to sweep out an area \\(2A\\) near the furthest point of the orbit?',
          options: ['15 days', '30 days', '60 days', 'more than 60 days'],
          columns: 2,
          answer: 'C',
          scheme: 'Area swept is proportional to time, wherever the planet is.'
        },
        {
          text: 'Venus orbits the Sun with a period of 0.615 years. What is the average radius of its orbit?',
          options: ['0.48~AU', '0.62~AU', '0.72~AU', '0.78~AU'],
          columns: 2,
          answer: 'C',
          scheme: '\\(r = 1.00 \\times 0.615^{\\frac{2}{3}}\\) = 0.72~AU.'
        },
        {
          text: 'A student plots \\(T^{2}\\) against \\(r^{3}\\) for the moons of Uranus and, on the same axes, for the moons of Neptune. Both give straight lines through the origin. Which statement is correct?',
          options: [
            'The two lines have the same gradient.',
            'The gradients differ, because the moons have different masses.',
            'The gradients differ, because Uranus and Neptune have different masses.',
            'The gradients differ, because the moons are at different distances.'
          ],
          answer: 'C',
          scheme: 'The constant \\(\\frac{T^{2}}{r^{3}}\\) depends only on the body at the center.'
        },
        {
          text: 'The distance of the Earth from the Sun varies between 147 million km and 152 million km. Why can the orbit of the Earth be treated as a circle in calculations?',
          options: [
            'The Sun is at the center of the orbit.',
            'The ellipse is so nearly a circle that the difference hardly matters.',
            'The speed of the Earth is exactly constant.',
            'Kepler’s laws apply only to circular orbits.'
          ],
          answer: 'B',
          scheme: 'The distance changes by only about 3%.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The diagram shows the elliptical orbit of a planet round the Sun. P is the point of the orbit closest to the Sun and A the point furthest from it.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="41.1mm" viewBox="0 0 84 54"><ellipse cx="42" cy="26" rx="32" ry="20" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="17.0" cy="26" r="2.4" fill="#1b1b1b"/><text x="15.0" y="32.5" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Sun</text><line x1="65.8" y1="24.8" x2="68.2" y2="27.2" stroke="#1b1b1b" stroke-width="0.3"/><line x1="65.8" y1="27.2" x2="68.2" y2="24.8" stroke="#1b1b1b" stroke-width="0.3"/><text x="65.8" y="31.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">F</text><circle cx="10" cy="26" r="1.5" fill="#1b1b1b"/><text x="5.5" y="27.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><circle cx="74" cy="26" r="1.5" fill="#1b1b1b"/><text x="76.2" y="27.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><text x="83.0" y="53.0" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">Not to scale</text></svg>' },
            {
              part: 'State Kepler’s first law.',
              marks: 1, lines: 1,
              scheme: 'Each planet moves in an ellipse, with the Sun at one focus (1)'
            },
            {
              part: 'F is the other focus of the ellipse. State what is at F.',
              marks: 1, lines: 1,
              scheme: 'Nothing (1)'
            },
            {
              part: 'State Kepler’s second law.',
              marks: 1, lines: 2,
              scheme: 'The line from the Sun to the planet sweeps out equal areas in equal times (1)'
            },
            {
              part: 'Use Kepler’s second law to explain why the planet moves faster at P than at A.',
              marks: 2, lines: 3,
              scheme: ['At P the line from the Sun is shorter, so to sweep the same area in the same time the planet must cover a longer arc (1)', 'A longer distance in the same time means a greater speed (1)']
            },
            {
              part: 'Explain, in terms of energy, why the speed of the planet increases as it moves from A to P.',
              marks: 2, lines: 3,
              scheme: ['The planet moves closer to the Sun, so its gravitational potential energy decreases (1)', 'The total energy is constant, so its kinetic energy increases (1)']
            }
          ]
        },
        'break',
        {
          text: 'A comet orbits the Sun in a long ellipse. Its closest distance from the Sun is 0.59~AU and its furthest distance is 35.1~AU.',
          body: [
            {
              part: 'Calculate the average radius of the orbit of the comet.',
              marks: 1, lines: 2,
              scheme: '\\(r = \\dfrac{0.59 + 35.1}{2}\\) = **17.8~AU** (1)'
            },
            {
              part: 'Determine the orbital period of the comet, in years.',
              marks: 3, lines: 4,
              scheme: ['\\(\\dfrac{T^{2}}{r^{3}} = \\dfrac{T_{\\mathrm{E}}^{2}}{r_{\\mathrm{E}}^{3}}\\), comparing with the Earth (1)', '\\(T = T_{\\mathrm{E}} \\left(\\dfrac{r}{r_{\\mathrm{E}}}\\right)^{\\frac{3}{2}} = 1.00 \\times 17.8^{\\frac{3}{2}}\\) (1)', '= **75 years** (1). Allow ecf from (a).']
            },
            {
              part: 'The comet was last closest to the Sun in 1986. Predict the year in which it will next be closest to the Sun.',
              marks: 1, lines: 1,
              scheme: '1986 + 75 = **2061** (1). Allow ecf.'
            },
            {
              part: 'Explain why the comet spends most of its orbital period far from the Sun.',
              marks: 2, lines: 3,
              scheme: ['Far from the Sun the comet moves slowly, near the Sun quickly, by Kepler’s second law (1)', 'Most of the area of the ellipse is far from the Sun, so most of the time is spent sweeping it out there (1)']
            },
            {
              part: 'Sketch a graph to show how the speed of the comet varies with time over one orbit, starting at its closest point to the Sun. No numbers are needed.',
              marks: 2, box: { height: 42 },
              scheme: ['Speed starts at a maximum and falls to a low, nearly constant minimum for most of the orbit (1)', 'Rises sharply to the maximum again at the end of the period, a narrow peak (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A space probe measures the orbital radius \\(r\\) and the period \\(T\\) of five moons of a distant planet.',
          body: [
            { table: {
              head: ['Moon', '\\(r\\) / \\(10^{8}\\)~m', '\\(T\\) / days', '\\(r^{3}\\) / \\(10^{24}\\)~m^{3}', '\\(T^{2}\\) / days^{2}'],
              rows: [
                ['1', '2.0', '0.58', '8.0', '0.34'],
                ['2', '3.0', '1.06', '27', '1.12'],
                ['3', '4.0', '1.63', '', ''],
                ['4', '5.0', '2.29', '125', '5.24'],
                ['5', '6.0', '3.00', '', '']
              ]
            } },
            {
              part: 'Complete the table.',
              marks: 2,
              scheme: ['Moon 3: 64 and 2.66 (1)', 'Moon 5: 216 and 9.00 (1)']
            },
            {
              figure: 'graph', size: [110, 42],
              x: { min: 0, max: 250, major: 50, minor: 5, label: '*r*^{3} / 10^{24}~m^{3}', decimals: 0 },
              y: { min: 0, max: 10, major: 2, minor: 4, label: '*T*^{2} / days^{2}', decimals: 0 }
            },
            {
              part: 'Plot the data on the grid and draw the line of best fit.',
              marks: 2,
              scheme: ['All five points plotted correctly, to within half a small square (1)', 'A straight line through the origin (1)']
            },
            {
              part: 'Explain how the graph supports Kepler’s third law.',
              marks: 2, lines: 2,
              scheme: ['It is a straight line through the origin (1)', 'So \\(T^{2}\\) is proportional to \\(r^{3}\\) (1)']
            },
            {
              part: 'Determine the gradient of the line.',
              marks: 2, lines: 2,
              scheme: ['A large triangle, for example \\(\\dfrac{9.0}{216}\\) (1)', '= **0.042~days^{2}** per \\(10^{24}\\)~m^{3} (accept 0.040 to 0.044) (1)']
            },
            {
              part: 'A sixth moon has a period of 2.0 days. Determine its orbital radius.',
              marks: 2, lines: 2,
              scheme: ['\\(r^{3} = \\dfrac{T^{2}}{\\text{gradient}} = \\dfrac{2.0^{2}}{0.042}\\) = 95, so \\(r^{3}\\) = \\(9.5 \\times 10^{25}\\)~m^{3} (1)', '\\(r\\) = **\\(4.6 \\times 10^{8}\\)~m** (1). Allow ecf from (d), or a value read from the graph.']
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows the orbit of a planet round the Sun, much exaggerated. The shaded areas X and Y are equal, and each is \\(\\frac{1}{12}\\) of the area of the ellipse. The orbital period of the planet is 2.4 years.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="69mm" height="44.9mm" viewBox="0 0 86 56"><path d="M16.50,27.00 L22.61,42.55 L21.08,41.77 L19.63,40.95 L18.27,40.07 L16.99,39.15 L15.82,38.19 L14.74,37.18 L13.76,36.14 L12.89,35.07 L12.13,33.97 L11.49,32.85 L10.95,31.70 L10.54,30.54 L10.24,29.37 L10.06,28.19 L10.00,27.00 L10.06,25.81 L10.24,24.63 L10.54,23.46 L10.95,22.30 L11.49,21.15 L12.13,20.03 L12.89,18.93 L13.76,17.86 L14.74,16.82 L15.82,15.81 L16.99,14.85 L18.27,13.93 L19.63,13.05 L21.08,12.23 L22.61,11.45 Z" fill="#d9d9d9" stroke="#1b1b1b" stroke-width="0.25"/><text x="13.5" y="22.0" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">X</text><path d="M16.50,27.00 L77.64,24.11 L77.69,24.30 L77.73,24.49 L77.77,24.69 L77.81,24.88 L77.84,25.07 L77.87,25.26 L77.90,25.46 L77.92,25.65 L77.94,25.84 L77.96,26.03 L77.97,26.23 L77.99,26.42 L77.99,26.61 L78.00,26.81 L78.00,27.00 L78.00,27.19 L77.99,27.39 L77.99,27.58 L77.97,27.77 L77.96,27.97 L77.94,28.16 L77.92,28.35 L77.90,28.54 L77.87,28.74 L77.84,28.93 L77.81,29.12 L77.77,29.31 L77.73,29.51 L77.69,29.70 L77.64,29.89 Z" fill="#d9d9d9" stroke="#1b1b1b" stroke-width="0.25"/><text x="70.0" y="24.0" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Y</text><ellipse cx="44" cy="27" rx="34" ry="20" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="16.5" cy="27" r="2.2" fill="#1b1b1b"/><text x="19.5" y="32.5" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Sun</text><text x="85.0" y="55.0" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">Not to scale</text></svg>' },
            {
              part: 'Calculate the time the planet takes to move along the edge of area X.',
              marks: 2, lines: 3,
              scheme: ['Area swept is proportional to time, so the time is \\(\\frac{1}{12}\\) of the period (1)', '\\(\\dfrac{2.4}{12}\\) = 0.20 years = **73 days** (1)']
            },
            {
              part: 'State the time the planet takes to move along the edge of area Y.',
              marks: 1, lines: 1,
              scheme: 'The same, 73 days (1)'
            },
            {
              part: 'Explain, by referring to the shapes of X and Y, why the planet moves faster near X than near Y.',
              marks: 2, lines: 3,
              scheme: ['X is short and wide: its curved edge is much longer than that of Y, which is long and thin (1)', 'The planet covers the longer edge in the same time, so its speed is greater near X (1)']
            },
            {
              part: 'Near the Sun, the planet is 0.90~AU from it, and at the far side of the orbit it is 2.7~AU from it. By treating two thin sectors swept out in the same short time as triangles, show that the planet moves 3 times faster at its closest point than at its furthest point.',
              marks: 3, lines: 5,
              scheme: ['Area of a thin sector \\(\\approx \\tfrac{1}{2} r v \\Delta t\\) (1)', 'Equal areas in equal times: \\(\\tfrac{1}{2} r_{1} v_{1} \\Delta t = \\tfrac{1}{2} r_{2} v_{2} \\Delta t\\), so \\(v_{1} r_{1} = v_{2} r_{2}\\) (1)', '\\(\\dfrac{v_{1}}{v_{2}} = \\dfrac{r_{2}}{r_{1}} = \\dfrac{2.7}{0.90}\\) = 3 (1)']
            }
          ]
        },
        'break',
        {
          text: 'A small star has two known planets, b and c, in nearly circular orbits. Planet b orbits at 0.050~AU from the star with a period of 4.2 days. Planet c orbits at 0.11~AU from the star.',
          body: [
            {
              part: 'A student tries to find the period of planet c by comparing it with the orbit of the Earth. Explain why this is not valid.',
              marks: 2, lines: 3,
              scheme: ['Kepler’s third law compares only bodies orbiting the same central body (1)', 'The constant \\(\\frac{T^{2}}{r^{3}}\\) for this star is not the same as for the Sun (1)']
            },
            {
              part: 'Determine the period of planet c.',
              marks: 2, lines: 4,
              scheme: ['\\(\\dfrac{T_{\\mathrm{c}}^{2}}{r_{\\mathrm{c}}^{3}} = \\dfrac{T_{\\mathrm{b}}^{2}}{r_{\\mathrm{b}}^{3}}\\), so \\(T_{\\mathrm{c}} = 4.2 \\times \\left(\\dfrac{0.11}{0.050}\\right)^{\\frac{3}{2}}\\) (1)', '= **14 days** (1)']
            },
            {
              part: 'A third planet, d, is later found with a period of 40 days. Determine the radius of its orbit.',
              marks: 2, lines: 4,
              scheme: ['\\(r_{\\mathrm{d}} = 0.050 \\times \\left(\\dfrac{40}{4.2}\\right)^{\\frac{2}{3}}\\) (1)', '= **0.22~AU** (1)']
            },
            {
              part: 'Planet d moves in an ellipse. Its closest distance from the star is 0.18~AU. Determine its furthest distance from the star.',
              marks: 1, lines: 2,
              scheme: 'Furthest distance \\(= 2 \\times 0.22 - 0.18\\) = **0.26~AU** (1). Allow 0.27~AU; allow ecf from (c).'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Kepler’s laws apply to satellites orbiting the Earth. A geostationary satellite orbits at 42~200~km from the center of the Earth with a period of 24 hours. The radius of the Earth is 6370~km.',
          body: [
            {
              part: 'Satellites of a navigation system orbit with a period of 12 hours. Determine their height above the surface of the Earth.',
              marks: 3, lines: 5,
              scheme: ['\\(r = 42~200 \\times \\left(\\dfrac{12}{24}\\right)^{\\frac{2}{3}}\\) (1)', '= 26~600~km (1)', 'Height \\(26~600 - 6370\\) = **20~200~km** (1)']
            },
            {
              part: 'A space station orbits 400~km above the surface. Determine its period, in minutes.',
              marks: 3, lines: 5,
              scheme: ['\\(r = 6370 + 400\\) = 6770~km (1)', '\\(T = 24 \\times \\left(\\dfrac{6770}{42~200}\\right)^{\\frac{3}{2}}\\) = 1.54 hours (1)', '= **92 minutes** (1)']
            },
            {
              part: 'The Moon orbits the Earth with a period of 27.3 days. Predict the radius of its orbit.',
              marks: 2, lines: 3,
              scheme: ['\\(r = 42~200 \\times 27.3^{\\frac{2}{3}}\\), with both periods in days (1)', '= **\\(3.8 \\times 10^{5}\\)~km** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Saturn orbits the Sun with an average radius of 9.54~AU. The Earth moves round its orbit at an average speed of 29.8~km~s^{-1}. Treat both orbits as circles.',
          body: [
            {
              part: 'Calculate the orbital period of Saturn.',
              marks: 2, lines: 3,
              scheme: ['\\(T = 1.00 \\times 9.54^{\\frac{3}{2}}\\) (1); = **29.5 years** (1)']
            },
            {
              part: 'Determine the orbital speed of Saturn.',
              marks: 3, lines: 5,
              scheme: ['Saturn’s orbit is 9.54 times as long as the Earth’s, since the circumference \\(2\\pi r\\) is proportional to \\(r\\) (1)', '\\(v = 29.8 \\times \\dfrac{9.54}{29.5}\\) (1)', '= **9.6~km~s^{-1}** (1). Allow ecf from (a).']
            },
            {
              part: 'Show that Kepler’s third law gives \\(v \\propto \\dfrac{1}{\\sqrt{r}}\\) for planets in circular orbits.',
              marks: 2, lines: 4,
              scheme: ['\\(v = \\dfrac{2\\pi r}{T}\\) and \\(T \\propto r^{\\frac{3}{2}}\\) (1)', 'So \\(v \\propto \\dfrac{r}{r^{\\frac{3}{2}}} = r^{-\\frac{1}{2}}\\) (1)']
            },
            {
              part: 'Saturn’s orbit is about 10 times as long as the Earth’s, but its period is about 30 times as long. Explain this in terms of the motion of the planets.',
              marks: 1, lines: 3,
              scheme: 'Saturn also moves more slowly than the Earth, so its period is longer than the longer path alone would suggest (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student uses a telescope to follow the four largest moons of Jupiter. The table shows the radius \\(r\\) and period \\(T\\) of each orbit.',
          body: [
            { table: {
              head: ['Moon', '\\(r\\) / \\(10^{5}\\)~km', '\\(T\\) / days', '\\(\\dfrac{T^{2}}{r^{3}}\\) / days^{2}~(10^{5}~km)^{-3}'],
              rows: [
                ['Io', '4.22', '1.769', '0.0416'],
                ['Europa', '6.71', '3.551', ''],
                ['Ganymede', '10.70', '7.155', '0.0418'],
                ['Callisto', '18.83', '16.69', '']
              ]
            } },
            {
              part: 'Complete the table.',
              marks: 2,
              scheme: ['Europa 0.0417 (1)', 'Callisto 0.0417 (1)']
            },
            {
              part: 'Discuss whether the data support Kepler’s third law.',
              marks: 2, lines: 3,
              scheme: ['\\(\\frac{T^{2}}{r^{3}}\\) is the same for all four moons, to within about 0.5% (1)', 'So \\(T^{2} \\propto r^{3}\\): the data support the law (1)']
            },
            {
              part: 'The small moon Amalthea orbits Jupiter with a period of 0.498 days. Determine the radius of its orbit, in km.',
              marks: 2, lines: 4,
              scheme: ['\\(r^{3} = \\dfrac{0.498^{2}}{0.0417}\\) = 5.95 (1)', '\\(r\\) = 1.81, so **\\(1.81 \\times 10^{5}\\)~km** (1)']
            },
            {
              part: 'The Moon orbits the Earth at \\(3.84 \\times 10^{5}\\)~km with a period of 27.3 days. Calculate \\(\\frac{T^{2}}{r^{3}}\\) for the Moon in the units of the table, and explain why it is different from the value for Jupiter’s moons.',
              marks: 2, lines: 4,
              scheme: ['\\(\\dfrac{27.3^{2}}{3.84^{3}}\\) = 13.2 (1)', 'The constant depends on the central body: the Moon orbits the Earth, not Jupiter (1)']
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
          text: 'A comet moves in an ellipse round the Sun. Its closest distance from the Sun is 0.50~AU and its furthest distance is 31.5~AU. At its furthest point it moves at 0.92~km~s^{-1}.',
          body: [
            {
              part: 'Determine the orbital period of the comet.',
              marks: 2, lines: 2,
              scheme: ['\\(r = \\dfrac{0.50 + 31.5}{2}\\) = 16.0~AU (1)', '\\(T = 16.0^{\\frac{3}{2}}\\) = **64 years** (1)']
            },
            {
              part: 'At the closest and furthest points the velocity of the comet is at right angles to the line from the Sun. Use Kepler’s second law to determine the speed of the comet at its closest point.',
              marks: 3, lines: 5,
              scheme: ['In a short time \\(\\Delta t\\) the line sweeps a thin triangle of area \\(\\tfrac{1}{2} r v \\Delta t\\) (1)', 'Equal areas: \\(v_{\\mathrm{p}} r_{\\mathrm{p}} = v_{\\mathrm{a}} r_{\\mathrm{a}}\\) (1)', '\\(v_{\\mathrm{p}} = 0.92 \\times \\dfrac{31.5}{0.50}\\) = **58~km~s^{-1}** (1)']
            },
            {
              part: 'Observations show that the time between the comet’s visits near the Sun varies by several months from one orbit to the next. Suggest why Kepler’s laws do not predict this.',
              marks: 2, lines: 3,
              scheme: ['Kepler’s laws treat the comet as orbiting the Sun alone (1)', 'The pull of the planets, Jupiter especially, changes its orbit slightly each time it passes them (1)']
            }
          ]
        },
        {
          text: 'A spacecraft is sent from the Earth to Mars along a transfer orbit, half of an ellipse round the Sun. It leaves the Earth at E, the closest point of the ellipse, and meets Mars at M, the furthest point. Treat the orbits of the Earth and Mars as circles of radius 1.00~AU and 1.52~AU.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="62mm" height="43.7mm" viewBox="0 0 88 62"><circle cx="44" cy="30" r="17" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="44" cy="30" r="25.84" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><path d="M61,30 A21.42,20.96 0 0,0 18.16,30" fill="none" stroke="#1b1b1b" stroke-width="0.45"/><circle cx="44" cy="30" r="2" fill="#1b1b1b"/><text x="41.5" y="36.0" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Sun</text><circle cx="61" cy="30" r="1.3" fill="#1b1b1b"/><text x="62.5" y="34.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">E</text><circle cx="18.16" cy="30" r="1.3" fill="#1b1b1b"/><text x="13.2" y="34.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">M</text><text x="36.5" y="42.0" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Earth’s orbit</text><text x="4.0" y="57.0" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Mars’s orbit</text><text x="1.0" y="7.5" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">transfer orbit</text><line x1="13" y1="9" x2="26.5" y2="14.2" stroke="#1b1b1b" stroke-width="0.2"/><text x="87.0" y="61.0" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">Not to scale</text></svg>' },
            'break',
            {
              part: 'Determine the time the spacecraft takes to travel from E to M, in days.',
              marks: 3, lines: 4,
              scheme: ['Average radius of the transfer ellipse \\(\\dfrac{1.00 + 1.52}{2}\\) = 1.26~AU (1)', 'Period \\(1.26^{\\frac{3}{2}}\\) = 1.41 years (1)', 'Half of this: 0.707 years = **258 days** (1)']
            },
            {
              part: 'Mars must be in the right place when the spacecraft leaves. Determine the angle, measured at the Sun, by which Mars must be ahead of the Earth at launch.',
              marks: 3, lines: 5,
              scheme: ['Period of Mars \\(1.52^{\\frac{3}{2}}\\) = 1.87 years (1)', 'In 0.707 years Mars moves \\(\\dfrac{0.707}{1.87} \\times 360^{\\circ}\\) = 136° (1)', 'The spacecraft moves 180°, so Mars must be **44°** ahead (1). Allow ecf.']
            },
            {
              part: 'At the closest and furthest points of an orbit, the product of the speed and the distance from the Sun is the same. Determine the ratio \\(\\dfrac{\\text{speed of the spacecraft at E}}{\\text{speed of the spacecraft at M}}\\), and state one assumption you make.',
              marks: 2, lines: 3,
              scheme: ['\\(v r\\) is the same at E and M: ratio \\(\\dfrac{1.52}{1.00}\\) = **1.52** (1)', 'Assumes the engine is off and only the Sun’s pull acts during the transfer (1)']
            },
            {
              part: 'Explain why the launch can happen only at intervals of about two years.',
              marks: 2, lines: 4,
              scheme: ['The angle between Mars and the Earth must be the same, 44°, at each launch (1)', 'The Earth gains one lap on Mars only about every two years, as Mars has the longer period (1)']
            }
          ]
        }
      ]
    }
  ]
});
