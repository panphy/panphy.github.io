// D.1 deck slides 34–50 (Part 4, additional higher level): gravitational potential energy and potential, work done
// moving a mass, field strength as the potential gradient, equipotential surfaces, orbital speed, the energy of a
// satellite, changing orbit, escape speed, launching into orbit and atmospheric drag. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Energy and orbits',
  file: 'D.1 - Energy and Orbits',
  footer: 'Energy and Orbits, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~N~kg^{-1} at the surface of the Earth. Mass of the Earth = \\(5.97 \\times 10^{24}\\)~kg; radius of the Earth = \\(6.37 \\times 10^{6}\\)~m; \\(GM\\) for the Earth = \\(3.98 \\times 10^{14}\\)~N~m^{2}~kg^{-1}.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'What is the gravitational potential at a point?',
          options: [
            'the force per unit mass on a small mass at the point',
            'the work done per unit mass in bringing a small mass from infinity to the point',
            'the work done in bringing 1~kg from the surface of the planet to the point',
            'the potential energy of any mass at the point'
          ],
          answer: 'B',
          scheme: 'Potential is work per unit mass, with zero at infinity.'
        },
        {
          text: 'What is the unit of gravitational potential?',
          options: ['J', 'J~kg^{-1}', 'N~kg^{-1}', 'J~m^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Energy per unit mass.'
        },
        {
          text: 'Why is the gravitational potential energy of two masses negative at any finite separation?',
          options: [
            'Gravity is a weak force.',
            'It is zero at infinity, and the field does work on the masses as they come together.',
            'Work must be done on the masses to bring them together.',
            'Mass can be negative.'
          ],
          answer: 'B',
          scheme: 'Gravity attracts, so the system loses potential energy from zero as the masses approach.'
        },
        {
          text: 'The gravitational potential at the surface of a planet of radius \\(R\\) is \\(V\\). What is the potential at a distance \\(2R\\) from the center of the planet?',
          options: ['\\(\\dfrac{V}{4}\\)', '\\(\\dfrac{V}{2}\\)', '\\(2V\\)', '\\(4V\\)'],
          columns: 2,
          answer: 'B',
          scheme: '\\(V_{\\mathrm{g}} = -\\frac{GM}{r}\\): twice the distance, half the potential (less negative).'
        },
        'break',
        {
          text: 'A 4.0~kg mass is moved from a point where the gravitational potential is −60~MJ~kg^{-1} to a point where it is −20~MJ~kg^{-1}. What is the work done on the mass?',
          options: ['80~MJ', '160~MJ', '240~MJ', '320~MJ'],
          columns: 2,
          answer: 'B',
          scheme: '\\(W = m\\Delta V_{\\mathrm{g}} = 4.0 \\times (-20 + 60)\\) = 160~MJ.'
        },
        {
          text: 'What is the angle between a gravitational field line and an equipotential surface where they meet?',
          options: ['0°', '45°', '90°', '180°'],
          columns: 2,
          answer: 'C',
          scheme: 'The field has no component along an equipotential.'
        },
        {
          text: 'Equipotential surfaces are drawn round a planet at equal steps of potential. How does their spacing change with distance from the planet?',
          options: ['It decreases.', 'It stays the same.', 'It increases.', 'It increases and then decreases.'],
          columns: 2,
          answer: 'C',
          scheme: 'The field is weaker further out, so it takes a larger distance for the same change in potential.'
        },
        {
          text: 'Above the surface of a planet, the gravitational potential rises from −50.0~MJ~kg^{-1} to −49.0~MJ~kg^{-1} over a height of 200~km. What is the average gravitational field strength in this region?',
          options: ['0.20~N~kg^{-1}', '5.0~N~kg^{-1}', '50~N~kg^{-1}', '250~N~kg^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(g = -\\frac{\\Delta V_{\\mathrm{g}}}{\\Delta r}\\): size \\(\\frac{1.0 \\times 10^{6}}{2.0 \\times 10^{5}}\\) = 5.0~N~kg^{-1}.'
        },
        {
          text: 'A graph shows how the gravitational field strength \\(g\\) of a planet varies with the distance \\(r\\) from its center. What does the area under the graph between two values of \\(r\\) represent?',
          options: ['the change in gravitational potential', 'the change in gravitational force', 'the average field strength', 'the work done on any mass'],
          columns: 2,
          answer: 'A',
          scheme: 'Field strength is the potential gradient, so the area under \\(g\\) against \\(r\\) is the change in potential.'
        },
        'break',
        {
          text: 'The escape speed from a point above a planet is 11~km~s^{-1}. What is the speed of a satellite in a circular orbit through that point?',
          options: ['5.5~km~s^{-1}', '7.8~km~s^{-1}', '11~km~s^{-1}', '16~km~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(v_{\\mathrm{esc}} = \\sqrt{2} \\, v_{\\mathrm{orbital}}\\), so \\(v_{\\mathrm{orbital}} = \\frac{11}{\\sqrt{2}}\\) = 7.8~km~s^{-1}.'
        },
        {
          text: 'A satellite in a circular orbit has kinetic energy \\(E_{\\mathrm{k}}\\). What is its total energy?',
          options: ['\\(E_{\\mathrm{k}}\\)', '\\(-E_{\\mathrm{k}}\\)', '\\(-2E_{\\mathrm{k}}\\)', '\\(-\\dfrac{E_{\\mathrm{k}}}{2}\\)'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E_{\\mathrm{k}} : E_{\\mathrm{p}} : E = 1 : -2 : -1\\).'
        },
        {
          text: 'A satellite is moved from a circular orbit to a higher circular orbit. Which row describes the changes in its kinetic energy, its potential energy and its total energy?',
          optionHead: ['Kinetic energy', 'Potential energy', 'Total energy'],
          options: [
            ['increases', 'increases', 'increases'],
            ['decreases', 'increases', 'increases'],
            ['decreases', 'increases', 'stays the same'],
            ['increases', 'decreases', 'decreases']
          ],
          answer: 'B',
          scheme: 'The potential energy rises by twice as much as the kinetic energy falls.'
        },
        {
          text: 'A satellite in a low circular orbit is slowed slightly by air resistance. Which row describes the changes in its orbital radius and its speed?',
          optionHead: ['Orbital radius', 'Speed'],
          options: [
            ['decreases', 'decreases'],
            ['decreases', 'increases'],
            ['increases', 'decreases'],
            ['stays the same', 'decreases']
          ],
          answer: 'B',
          scheme: 'The total energy \\(-\\frac{GMm}{2r}\\) falls, so \\(r\\) falls and \\(v = \\sqrt{\\frac{GM}{r}}\\) rises.'
        },
        'break',
        {
          text: 'Which quantity affects the escape speed from the surface of a planet?',
          options: ['the mass of the escaping body', 'the direction of launch, if it misses the planet', 'the radius of the planet', 'the speed at which the planet spins'],
          answer: 'C',
          scheme: '\\(v_{\\mathrm{esc}} = \\sqrt{\\frac{2GM}{r}}\\): it depends on the mass and radius of the planet only. The spin of the planet is ignored in this model.'
        },
        {
          text: 'A planet has twice the mass and twice the radius of the Earth. The escape speed from the Earth is \\(v\\). What is the escape speed from the planet?',
          options: ['\\(\\dfrac{v}{2}\\)', '\\(\\dfrac{v}{\\sqrt{2}}\\)', '\\(v\\)', '\\(\\sqrt{2} \\, v\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\frac{M}{r}\\) is unchanged.'
        },
        {
          text: 'Mercury has a mass of \\(3.30 \\times 10^{23}\\)~kg and a radius of \\(2.44 \\times 10^{6}\\)~m. What is the escape speed from its surface?',
          options: ['3.0~km~s^{-1}', '4.2~km~s^{-1}', '6.0~km~s^{-1}', '18~km~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(v_{\\mathrm{esc}} = \\sqrt{\\frac{2GM}{r}}\\) = 4.2~km~s^{-1}.'
        },
        {
          text: 'A satellite of mass \\(m\\) is moved from a circular orbit of radius \\(r\\) round a planet of mass \\(M\\) to a circular orbit of radius \\(2r\\). How much energy must be supplied?',
          options: ['\\(\\dfrac{GMm}{4r}\\)', '\\(\\dfrac{GMm}{2r}\\)', '\\(\\dfrac{GMm}{r}\\)', '\\(\\dfrac{3GMm}{4r}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(-\\frac{GMm}{4r} - \\left(-\\frac{GMm}{2r}\\right) = \\frac{GMm}{4r}\\).'
        },
        {
          text: 'P is the point between the Earth and the Moon where the resultant gravitational field is zero. Which statement about the gravitational potential at P is correct?',
          options: ['It is zero.', 'It is positive.', 'It is negative.', 'It cannot be found.'],
          columns: 2,
          answer: 'C',
          scheme: 'Potentials are scalars and add: the sum of two negative values.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'Mars has a mass of \\(6.42 \\times 10^{23}\\)~kg and a radius of \\(3.39 \\times 10^{6}\\)~m. The graph shows how the gravitational potential \\(V_{\\mathrm{g}}\\) of Mars varies with the distance \\(r\\) from its center, from its surface outward.',
          body: [
            {
              figure: 'graph', size: [110, 46],
              x: { min: 0, max: 18, major: 2, minor: 4, label: '*r* / 10^{6}~m', decimals: 0 },
              y: { min: -14, max: 0, major: 2, minor: 4, label: '*V*_{g} / MJ~kg^{-1}', decimals: 0 },
              path: [[3.39, -12.63], [3.7, -11.57], [4, -10.71], [4.5, -9.52], [5, -8.56], [5.5, -7.79], [6, -7.14], [7, -6.12], [8, -5.35], [9, -4.76], [10, -4.28], [12, -3.57], [14, -3.06], [16, -2.68], [18, -2.38]]
            },
            {
              part: 'Define gravitational potential at a point.',
              marks: 1, lines: 1,
              scheme: 'The work done per unit mass in bringing a small mass from infinity to the point (1)'
            },
            {
              part: 'Show that the potential at the surface of Mars is about −13~MJ~kg^{-1}.',
              marks: 1, lines: 2,
              scheme: '\\(V_{\\mathrm{g}} = -\\dfrac{GM}{r} = -\\dfrac{(6.67 \\times 10^{-11}) \\times (6.42 \\times 10^{23})}{3.39 \\times 10^{6}}\\) = \\(-1.26 \\times 10^{7}\\)~J~kg^{-1} (1)'
            },
            {
              part: 'Use the graph to determine the gravitational field strength at \\(r\\) = \\(6.8 \\times 10^{6}\\)~m.',
              marks: 3, lines: 3,
              scheme: ['Tangent drawn at \\(r\\) = 6.8 (1)', 'Gradient about 0.9~MJ~kg^{-1} per \\(10^{6}\\)~m = 0.9~J~kg^{-1}~m^{-1} (1)', '\\(g = -\\dfrac{\\Delta V_{\\mathrm{g}}}{\\Delta r}\\): **0.9~N~kg^{-1}** toward Mars (accept 0.8 to 1.1) (1)']
            },
            {
              part: 'Explain why the potential is negative everywhere outside Mars, and why it rises toward zero as \\(r\\) increases.',
              marks: 2, lines: 3,
              scheme: ['Zero at infinity, and gravity attracts: a mass brought in loses energy (1)', 'Further out, less energy has been lost, so the potential is less negative (1)']
            }
          ]
        },
        'break',
        {
          text: 'A 2000~kg satellite is lifted from the surface of the Earth to a height of 300~km. Ignore the rotation of the Earth.',
          body: [
            {
              part: 'Determine the work done against gravity, using \\(W = m\\Delta V_{\\mathrm{g}}\\).',
              marks: 3, lines: 5,
              scheme: ['\\(V_{\\mathrm{g}} = -\\dfrac{GM}{r}\\), so \\(W = GMm\\left(\\dfrac{1}{R} - \\dfrac{1}{R + h}\\right)\\) (1)', '\\(W = (3.98 \\times 10^{14}) \\times 2000 \\times \\left(\\dfrac{1}{6.37 \\times 10^{6}} - \\dfrac{1}{6.67 \\times 10^{6}}\\right)\\) (1)', '= **\\(5.6 \\times 10^{9}\\)~J** (1)']
            },
            {
              part: 'Calculate the work done using \\(mg\\Delta h\\), and explain why this answer is larger than the answer to (a).',
              marks: 2, lines: 4,
              scheme: ['\\(2000 \\times 9.8 \\times (3.0 \\times 10^{5})\\) = \\(5.9 \\times 10^{9}\\)~J (1)', '\\(g\\) decreases with height, so the average force on the way up is less than the weight at the surface (1)']
            },
            {
              part: 'The satellite is later moved to a geostationary orbit, 35~800~km above the surface. Explain why \\(mg\\Delta h\\) cannot be used to find the work done to raise it to that height.',
              marks: 2, lines: 3,
              scheme: ['The height is several times the radius of the Earth (1)', '\\(g\\) falls to a small fraction of 9.8~N~kg^{-1}, so \\(mg\\Delta h\\) is far too large (1)']
            },
            {
              part: 'State why the work done does not depend on the path the satellite takes.',
              marks: 1, lines: 2,
              scheme: 'It depends only on the potential at the start and the end, \\(W = m\\Delta V_{\\mathrm{g}}\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows a planet and three equipotential surfaces round it, drawn as dashed lines. The gravitational potential at the surface of the planet is −60~MJ~kg^{-1}.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="84mm" height="68mm" viewBox="0 0 84 68"><circle cx="42" cy="34" r="10" fill="#e8ecef" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="42" cy="34" r="15" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><text x="42" y="18.2" text-anchor="middle" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−40 MJ kg⁻¹</text><circle cx="42" cy="34" r="20" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><text x="42" y="13.2" text-anchor="middle" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−30 MJ kg⁻¹</text><circle cx="42" cy="34" r="30" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><text x="42" y="3.2" text-anchor="middle" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−20 MJ kg⁻¹</text></svg>' },
            {
              part: 'Draw, on the diagram, four gravitational field lines.',
              marks: 2,
              scheme: ['Radial lines, at right angles to every equipotential, unbroken and ending on the surface (1)', 'Arrows toward the planet, part-way along each line (1)']
            },
            {
              part: 'Explain why the equipotentials are further apart further from the planet, although they are drawn at equal steps of potential.',
              marks: 2, lines: 3,
              scheme: ['The field strength is the potential gradient, \\(g = -\\dfrac{\\Delta V_{\\mathrm{g}}}{\\Delta r}\\) (1)', 'The field is weaker further out, so a larger \\(\\Delta r\\) gives the same \\(\\Delta V_{\\mathrm{g}}\\) (1)']
            },
            {
              part: 'Calculate the work needed to move a 50~kg probe from the −40~MJ~kg^{-1} surface to the −20~MJ~kg^{-1} surface.',
              marks: 2, lines: 2,
              scheme: ['\\(W = m\\Delta V_{\\mathrm{g}} = 50 \\times (20 \\times 10^{6})\\) (1)', '= **\\(1.0 \\times 10^{9}\\)~J** (1)']
            },
            {
              part: 'A satellite moves in a circular orbit round the planet. Explain why its speed stays constant.',
              marks: 2, lines: 3,
              scheme: ['It stays on one equipotential, so its potential energy is constant (1)', 'Gravity, at right angles to the motion, does no work, so its kinetic energy is constant (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A navigation satellite of mass 1500~kg moves in a circular orbit of radius \\(2.66 \\times 10^{7}\\)~m round the Earth.',
          body: [
            {
              part: 'Show that the kinetic energy of a satellite of mass \\(m\\) in a circular orbit of radius \\(r\\) is \\(\\dfrac{GMm}{2r}\\).',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{GMm}{r^{2}} = \\dfrac{mv^{2}}{r}\\), so \\(v^{2} = \\dfrac{GM}{r}\\) (1)', '\\(E_{\\mathrm{k}} = \\tfrac{1}{2} m v^{2} = \\dfrac{GMm}{2r}\\) (1)']
            },
            {
              part: 'Calculate the orbital speed of the satellite.',
              marks: 2, lines: 3,
              scheme: ['\\(v_{\\mathrm{orbital}} = \\sqrt{\\dfrac{GM}{r}} = \\sqrt{\\dfrac{3.98 \\times 10^{14}}{2.66 \\times 10^{7}}}\\) (1)', '= **\\(3.87 \\times 10^{3}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Determine the kinetic energy, the gravitational potential energy and the total energy of the satellite.',
              marks: 3, lines: 5,
              scheme: ['\\(E_{\\mathrm{k}} = \\tfrac{1}{2} \\times 1500 \\times (3.87 \\times 10^{3})^{2}\\) = **\\(1.12 \\times 10^{10}\\)~J** (1)', '\\(E_{\\mathrm{p}} = -\\dfrac{GMm}{r} = -\\dfrac{(3.98 \\times 10^{14}) \\times 1500}{2.66 \\times 10^{7}}\\) = **\\(-2.24 \\times 10^{10}\\)~J** (1)', 'Total \\(E_{\\mathrm{k}} + E_{\\mathrm{p}}\\) = **\\(-1.12 \\times 10^{10}\\)~J** (1). Allow ecf.']
            },
            {
              part: 'State what the sign of the total energy tells you about the satellite.',
              marks: 1, lines: 2,
              scheme: 'Negative: the satellite is bound to the Earth; it cannot reach infinity without more energy (1)'
            }
          ]
        },
        'break',
        {
          text: 'A 900~kg satellite is moved from a circular orbit of radius \\(7.20 \\times 10^{6}\\)~m to a circular orbit of radius \\(1.44 \\times 10^{7}\\)~m. The table shows some of its energies, in GJ.',
          body: [
            { table: {
              head: ['', 'Lower orbit', 'Higher orbit'],
              rows: [
                ['Kinetic energy / GJ', '24.9', ''],
                ['Potential energy / GJ', '−49.8', ''],
                ['Total energy / GJ', '−24.9', '']
              ]
            } },
            {
              part: 'Complete the table for the higher orbit.',
              marks: 2,
              scheme: ['Radius doubled, so every energy is halved (1)', '12.4, −24.9, −12.4 (1)']
            },
            {
              part: 'Determine the energy that the rocket engine must supply to move the satellite.',
              marks: 1, lines: 2,
              scheme: 'Change in total energy \\(-12.4 - (-24.9)\\) = **12.4~GJ** (1). Accept 12.4 or 12.5~GJ, and ecf.'
            },
            {
              part: 'The engine pushes the satellite forward, yet the satellite ends up moving more slowly. Explain this, using the changes in kinetic and potential energy.',
              marks: 3, lines: 5,
              scheme: ['The potential energy rises by 24.9~GJ (1)', 'The kinetic energy falls by 12.4~GJ, as the satellite slows while it climbs (1)', 'The engine supplies the difference, 12.4~GJ: the rise in potential energy is twice the fall in kinetic energy (1)']
            },
            {
              part: 'Calculate the energy needed to make the satellite escape from the Earth, starting from the higher orbit.',
              marks: 2, lines: 3,
              scheme: ['Enough to bring the total energy up to zero (1)', '= **12.4~GJ** (1). Accept 12.4 or 12.5~GJ, and ecf from (a).']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'This question is about escape speed.',
          body: [
            {
              part: 'Show, using energy, that the escape speed from the surface of a planet of mass \\(M\\) and radius \\(R\\) is \\(\\sqrt{\\dfrac{2GM}{R}}\\).',
              marks: 2, lines: 3,
              scheme: ['A body that just escapes has zero total energy: it reaches infinity with no kinetic energy (1)', '\\(\\tfrac{1}{2} m v^{2} - \\dfrac{GMm}{R} = 0\\), so \\(v = \\sqrt{\\dfrac{2GM}{R}}\\) (1)']
            },
            {
              part: 'Calculate the escape speed from the surface of Mars. Mass of Mars = \\(6.42 \\times 10^{23}\\)~kg; radius of Mars = \\(3.39 \\times 10^{6}\\)~m.',
              marks: 2, lines: 3,
              scheme: ['\\(v_{\\mathrm{esc}} = \\sqrt{\\dfrac{2 \\times (6.67 \\times 10^{-11}) \\times (6.42 \\times 10^{23})}{3.39 \\times 10^{6}}}\\) (1)', '= **\\(5.0 \\times 10^{3}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Explain why the escape speed is the same for a spacecraft and for a gas molecule, and in any direction that misses the planet.',
              marks: 2, lines: 3,
              scheme: ['The mass of the escaping body cancels from the energy equation (1)', 'Energy is a scalar, so only the speed matters, not its direction (1)']
            },
            {
              part: 'A spacecraft leaves the Earth at much less than the escape speed and still reaches Mars. Explain how.',
              marks: 1, lines: 2,
              scheme: 'Its engine keeps firing and does work on it: escape speed applies only to a body that coasts (1)'
            },
            {
              part: 'Some of the gas molecules in the upper atmosphere of Mars move at speeds close to its escape speed. Suggest why Mars has lost much of its atmosphere, while the Earth has not.',
              marks: 2, lines: 3,
              scheme: ['The escape speed from Mars is less than half that from the Earth, 11.2~km~s^{-1} (1)', 'A larger fraction of molecules move faster than the escape speed, so they leave and are not replaced (1)']
            }
          ]
        },
        'break',
        {
          text: 'A lunar module of mass 4800~kg is launched from the surface of the Moon into a circular orbit 100~km above it. The mass of the Moon is \\(7.35 \\times 10^{22}\\)~kg and its radius is \\(1.74 \\times 10^{6}\\)~m. Ignore the rotation of the Moon.',
          body: [
            {
              part: 'Calculate the orbital speed of the module.',
              marks: 2, lines: 3,
              scheme: ['\\(r = 1.84 \\times 10^{6}\\)~m; \\(v_{\\mathrm{orbital}} = \\sqrt{\\dfrac{GM}{r}} = \\sqrt{\\dfrac{(6.67 \\times 10^{-11}) \\times (7.35 \\times 10^{22})}{1.84 \\times 10^{6}}}\\) (1)', '= **\\(1.6 \\times 10^{3}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Determine the total energy needed to put the module into the orbit.',
              marks: 3, lines: 5,
              scheme: ['\\(E_{\\mathrm{surface}} = -\\dfrac{GMm}{R}\\) and \\(E_{\\mathrm{orbit}} = -\\dfrac{GMm}{2r}\\) (1)', '\\(\\Delta E = GMm\\left(\\dfrac{1}{R} - \\dfrac{1}{2r}\\right) = (4.90 \\times 10^{12}) \\times 4800 \\times \\left(\\dfrac{1}{1.74 \\times 10^{6}} - \\dfrac{1}{3.68 \\times 10^{6}}\\right)\\) (1)', '= **\\(7.1 \\times 10^{9}\\)~J** (1)']
            },
            {
              part: 'Determine the fraction of this energy that goes into increasing the gravitational potential energy of the module.',
              marks: 2, lines: 4,
              scheme: ['\\(\\Delta E_{\\mathrm{p}} = GMm\\left(\\dfrac{1}{R} - \\dfrac{1}{r}\\right)\\) = \\(7.4 \\times 10^{8}\\)~J (1)', '\\(\\dfrac{7.4 \\times 10^{8}}{7.1 \\times 10^{9}}\\) = **0.10** (1). Allow ecf.']
            },
            {
              part: 'Rockets on the Earth are usually launched eastward from sites near the equator. Suggest why.',
              marks: 1, lines: 2,
              scheme: 'The ground there already moves east fastest, so the rocket starts with some of the kinetic energy it needs (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A satellite of mass 420~kg orbits the Earth in the thin upper atmosphere. Over one week, a small drag force reduces its orbital radius from \\(6.78 \\times 10^{6}\\)~m to \\(6.76 \\times 10^{6}\\)~m. Each orbit stays very nearly circular.',
          body: [
            {
              part: 'Explain why the speed of the satellite increases.',
              marks: 3, lines: 5,
              scheme: ['Drag does negative work, so the total energy \\(-\\dfrac{GMm}{2r}\\) decreases (1)', 'The total energy becomes more negative, so \\(r\\) decreases (1)', '\\(v = \\sqrt{\\dfrac{GM}{r}}\\), so the speed increases (1)']
            },
            {
              part: 'Determine the change in the total energy of the satellite during the week.',
              marks: 2, lines: 4,
              scheme: ['\\(\\Delta E = -\\dfrac{GMm}{2}\\left(\\dfrac{1}{6.76 \\times 10^{6}} - \\dfrac{1}{6.78 \\times 10^{6}}\\right)\\) (1)', '= **\\(-3.6 \\times 10^{7}\\)~J** (1)']
            },
            {
              part: 'State the change in the kinetic energy of the satellite, and the energy transferred to thermal energy by the drag.',
              marks: 2, lines: 3,
              scheme: ['Kinetic energy rises by \\(3.6 \\times 10^{7}\\)~J (1)', 'Thermal energy \\(3.6 \\times 10^{7}\\)~J: the potential energy falls by \\(7.3 \\times 10^{7}\\)~J, half to each (1)']
            },
            {
              part: 'Explain why the orbit decays more and more quickly.',
              marks: 2, lines: 3,
              scheme: ['Lower down the air is denser (1)', 'And the satellite moves faster, so the drag and the rate of energy loss increase (1)']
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
          text: 'A probe is to leave the Solar System. The Earth orbits the Sun at \\(1.50 \\times 10^{11}\\)~m, and the mass of the Sun is \\(1.99 \\times 10^{30}\\)~kg. Ignore the rotation of the Earth and the other planets.',
          body: [
            {
              part: 'Calculate the total gravitational potential at the surface of the Earth due to the Earth and the Sun, and comment on the result.',
              marks: 2, lines: 4,
              scheme: ['\\(-\\dfrac{3.98 \\times 10^{14}}{6.37 \\times 10^{6}} - \\dfrac{(6.67 \\times 10^{-11}) \\times (1.99 \\times 10^{30})}{1.50 \\times 10^{11}}\\) = \\(-(6.2 \\times 10^{7}) - (8.8 \\times 10^{8})\\) (1)', '= **\\(-9.5 \\times 10^{8}\\)~J~kg^{-1}**: the Sun’s potential is far deeper than the Earth’s, so escaping the Sun is the harder part (1)']
            },
            {
              part: 'Determine the escape speed from the Sun at the distance of the Earth, and the orbital speed of the Earth.',
              marks: 2, lines: 4,
              scheme: ['\\(v_{\\mathrm{esc}} = \\sqrt{\\dfrac{2 \\times (6.67 \\times 10^{-11}) \\times (1.99 \\times 10^{30})}{1.50 \\times 10^{11}}}\\) = 42.1~km~s^{-1} (1)', '\\(v_{\\mathrm{orbital}} = \\dfrac{42.1}{\\sqrt{2}}\\) = 29.7~km~s^{-1} (1)']
            },
            {
              part: 'Once clear of the Earth, the probe moves in the same direction as the Earth. Hence determine the least speed at which the probe must be launched from the surface of the Earth.',
              marks: 3, lines: 6,
              scheme: ['Speed needed relative to the Earth, far from it: \\(42.07 - 29.75\\) = 12.3~km~s^{-1} (1)', 'Energy per kg: \\(\\tfrac{1}{2} v^{2} = \\dfrac{GM}{R} + \\tfrac{1}{2} \\times 12.3^{2}\\), with \\(\\dfrac{2GM}{R} = 11.2^{2}\\) (1)', '\\(v = \\sqrt{11.2^{2} + 12.3^{2}}\\) = **16.6~km~s^{-1}** (1)']
            },
            {
              part: 'Suggest one reason why real probes are launched at less than this speed.',
              marks: 1, lines: 2,
              scheme: 'They gain energy from close flybys of other planets, or their engines fire again later (1)'
            }
          ]
        },
        'break',
        {
          text: 'A probe coasts from the surface of the Earth toward the Moon. The centers of the Earth and the Moon are \\(3.84 \\times 10^{8}\\)~m apart and the mass of the Moon is \\(7.35 \\times 10^{22}\\)~kg. The resultant gravitational field is zero at P, \\(3.46 \\times 10^{8}\\)~m from the center of the Earth. Ignore the motion of the Moon.',
          body: [
            {
              part: 'Sketch a graph to show how the total gravitational potential varies along the line from the surface of the Earth to the surface of the Moon. Mark P.',
              marks: 2, box: { height: 48 },
              scheme: ['Negative everywhere, rising steeply from the Earth’s surface, and falling again near the Moon (1)', 'A maximum, with zero gradient, at P, since \\(g = -\\dfrac{\\Delta V_{\\mathrm{g}}}{\\Delta r}\\) is zero there (1)']
            },
            {
              part: 'Determine the least speed at which the probe must leave the surface of the Earth to reach the Moon.',
              marks: 4, lines: 7,
              scheme: ['The probe must just reach P, the highest point of potential; beyond it, it is pulled toward the Moon (1)', '\\(V_{\\mathrm{P}} = -\\dfrac{3.98 \\times 10^{14}}{3.46 \\times 10^{8}} - \\dfrac{(6.67 \\times 10^{-11}) \\times (7.35 \\times 10^{22})}{3.8 \\times 10^{7}}\\) = \\(-1.28 \\times 10^{6}\\)~J~kg^{-1} (1)', 'At the surface \\(V \\approx -6.25 \\times 10^{7}\\)~J~kg^{-1}; \\(\\tfrac{1}{2} v^{2} = V_{\\mathrm{P}} - V_{\\mathrm{surface}}\\) = \\(6.12 \\times 10^{7}\\)~J~kg^{-1} (1)', '\\(v\\) = **11.1~km~s^{-1}** (1)']
            },
            {
              part: 'Compare your answer with the escape speed from the Earth, 11.2~km~s^{-1}, and explain the difference.',
              marks: 2, lines: 3,
              scheme: ['Only slightly less than the escape speed (1)', 'The probe need not reach infinity: the Moon’s pull takes over at P, and P is far from the Earth, where its potential is already close to zero (1)']
            }
          ]
        }
      ]
    }
  ]
});
