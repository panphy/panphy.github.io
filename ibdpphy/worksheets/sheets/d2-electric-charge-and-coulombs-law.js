// D.2 deck slides 3–16 (Part 1): two types of charge, conservation of charge, charging by friction, contact and
// induction, Coulomb’s law, the Coulomb constant and permittivity, Millikan’s experiment and the quantization of
// charge. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Electric charge and Coulomb’s law',
  file: 'D.2 - Electric Charge and Coulomb’s Law',
  footer: 'Electric Charge and Coulomb’s Law, DP Physics: Practice',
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
          text: 'A polythene rod is rubbed with a woolen cloth and becomes negatively charged. Which statement is correct?',
          options: [
            'The rod gained electrons from the cloth.',
            'The rod lost protons to the cloth.',
            'The cloth gained electrons from the rod.',
            'The rubbing created negative charge on the rod.'
          ],
          answer: 'A',
          scheme: 'Only electrons move between the surfaces; the cloth is left positive.'
        },
        {
          text: 'How many electrons must be removed from a neutral body to give it a charge of +1.0~C?',
          options: ['\\(1.6 \\times 10^{-19}\\)', '\\(6.3 \\times 10^{18}\\)', '\\(1.6 \\times 10^{19}\\)', '\\(9.1 \\times 10^{30}\\)'],
          columns: 2,
          answer: 'B',
          scheme: '\\(n = \\dfrac{q}{e} = \\dfrac{1.0}{1.60 \\times 10^{-19}} = 6.3 \\times 10^{18}\\).'
        },
        {
          text: 'Three identical conducting spheres X, Y and Z stand on insulating stands. X carries +9.0~nC, Y carries −3.0~nC and Z is uncharged. X touches Y and they are separated. Y then touches Z and they are separated. What is the final charge on Z?',
          options: ['+1.5~nC', '+2.0~nC', '+3.0~nC', '+6.0~nC'],
          columns: 2,
          answer: 'A',
          scheme: 'X and Y share +6.0~nC: +3.0~nC each. Y and Z then share +3.0~nC: +1.5~nC each.'
        },
        'break',
        {
          text: 'A positively charged rod is held near an uncharged metal sphere on an insulating stand. The sphere is connected to earth, the earth connection is removed, and then the rod is taken away. Which describes the flow of electrons during earthing and the final charge on the sphere?',
          optionHead: ['Electrons flow', 'Final charge on the sphere'],
          options: [
            ['from the ground to the sphere', 'negative'],
            ['from the sphere to the ground', 'negative'],
            ['from the ground to the sphere', 'positive'],
            ['from the sphere to the ground', 'positive']
          ],
          answer: 'A',
          scheme: 'The positive rod attracts electrons up from the ground; they are trapped when the earth is removed.'
        },
        {
          text: 'A negatively charged rod is held near an uncharged metal sphere on an insulating stand. A student touches the sphere with a finger, then takes the rod away, and then removes the finger. What is the final charge on the sphere?',
          options: ['positive', 'negative', 'zero', 'It depends on the charge on the rod.'],
          columns: 2,
          answer: 'C',
          scheme: 'With the rod gone and the finger still in place, the electrons flow back from the ground.'
        },
        {
          text: 'A student holds a metal rod in their hand and rubs it with a cloth. The rod does not become charged. Why?',
          options: [
            'Electrons cannot move in a metal.',
            'Any charge on the rod flows through the student to the ground.',
            'Only insulators can gain or lose electrons.',
            'Rubbing a metal creates equal amounts of positive and negative charge.'
          ],
          answer: 'B',
          scheme: 'The metal and the student are conductors, so the charge is lost to the ground at once.'
        },
        {
          text: 'The force between two point charges is \\(F\\). Both charges are doubled and the distance between them is doubled. What is the new force?',
          options: ['\\(\\dfrac{F}{4}\\)', '\\(\\dfrac{F}{2}\\)', '\\(F\\)', '\\(2F\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(F = k\\dfrac{q_{1} q_{2}}{r^{2}}\\): the product of the charges and \\(r^{2}\\) both increase by a factor of 4.'
        },
        {
          text: 'The force between two point charges is \\(F\\). One charge is tripled and the distance between the charges is halved. What is the new force?',
          options: ['\\(1.5F\\)', '\\(6F\\)', '\\(12F\\)', '\\(36F\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(3 \\times 2^{2} = 12\\).'
        },
        'break',
        {
          text: 'Point charges of +2.0~μC and +5.0~μC are 0.30~m apart in a vacuum. Which describes the force between them?',
          optionHead: ['Size of force', 'Force is'],
          options: [
            ['0.30~N', 'repulsive'],
            ['1.0~N', 'attractive'],
            ['1.0~N', 'repulsive'],
            ['0.30~N', 'attractive']
          ],
          answer: 'C',
          scheme: '\\(F = \\dfrac{(8.99 \\times 10^{9}) \\times (2.0 \\times 10^{-6}) \\times (5.0 \\times 10^{-6})}{0.30^{2}}\\) = 1.0~N; like charges repel.'
        },
        {
          text: 'A small sphere with charge \\(+2q\\) is near a small sphere with charge \\(+q\\). The force on the \\(+2q\\) sphere is \\(F_{1}\\) and the force on the \\(+q\\) sphere is \\(F_{2}\\). Which is correct?',
          options: ['\\(F_{1} = 2F_{2}\\)', '\\(F_{1} = F_{2}\\)', '\\(F_{1} = \\dfrac{F_{2}}{2}\\)', '\\(F_{1} = 4F_{2}\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'The forces are a Newton’s third law pair: equal and opposite.'
        },
        {
          text: 'What is the unit of the permittivity of free space, \\(\\varepsilon_{0}\\)?',
          options: ['C^{2}~N^{-1}~m^{-2}', 'N~m^{2}~C^{-2}', 'C^{2}~N~m^{-2}', 'C~N^{-1}~m^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\varepsilon_{0} = \\dfrac{q_{1} q_{2}}{4\\pi F r^{2}}\\): C^{2}~N^{-1}~m^{-2}.'
        },
        {
          text: 'Two point charges in a vacuum exert a force of 1.2~N on each other. The same charges, at the same separation, are placed in a liquid. The force is now 0.050~N. What is the permittivity of the liquid?',
          options: ['\\(0.042\\varepsilon_{0}\\)', '\\(4.9\\varepsilon_{0}\\)', '\\(24\\varepsilon_{0}\\)', '\\(580\\varepsilon_{0}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(F \\propto \\dfrac{1}{\\varepsilon}\\): \\(\\dfrac{1.2}{0.050} = 24\\).'
        },
        'break',
        {
          text: 'A student measures the force \\(F\\) between two small charged spheres at different separations \\(r\\). Which graph is a straight line through the origin?',
          options: ['\\(F\\) against \\(r^{2}\\)', '\\(F\\) against \\(\\dfrac{1}{r}\\)', '\\(F\\) against \\(\\dfrac{1}{r^{2}}\\)', '\\(\\dfrac{1}{F}\\) against \\(r\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(F = \\dfrac{kq_{1} q_{2}}{r^{2}}\\), so \\(F\\) is proportional to \\(\\dfrac{1}{r^{2}}\\).'
        },
        {
          text: 'Which of these could <em>not</em> be the charge on an oil drop?',
          options: ['\\(3.2 \\times 10^{-19}\\)~C', '\\(4.8 \\times 10^{-19}\\)~C', '\\(5.6 \\times 10^{-19}\\)~C', '\\(8.0 \\times 10^{-19}\\)~C'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\dfrac{5.6 \\times 10^{-19}}{1.60 \\times 10^{-19}} = 3.5\\): not a whole number of \\(e\\).'
        },
        {
          text: 'An oil drop of mass \\(m\\) and charge \\(q\\) is held at rest between two horizontal plates a distance \\(d\\) apart. What is the potential difference between the plates?',
          options: ['\\(\\dfrac{mgd}{q}\\)', '\\(\\dfrac{mg}{qd}\\)', '\\(\\dfrac{qd}{mg}\\)', '\\(\\dfrac{mgq}{d}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(qE = mg\\) with \\(E = \\dfrac{V}{d}\\), so \\(V = \\dfrac{mgd}{q}\\).'
        },
        {
          text: 'A negatively charged oil drop is held at rest between two horizontal plates. It suddenly picks up one more electron. The potential difference between the plates does not change. What happens to the drop?',
          options: ['It stays at rest.', 'It starts to move upward.', 'It starts to move downward.', 'It moves sideways.'],
          columns: 2,
          answer: 'B',
          scheme: 'The electric force \\(qE\\) increases and is now greater than the weight.'
        },
        {
          text: 'A student measures the charges on three oil drops: \\(4.8 \\times 10^{-19}\\)~C, \\(8.0 \\times 10^{-19}\\)~C and \\(11.2 \\times 10^{-19}\\)~C. What is the largest value of the basic unit of charge consistent with these results?',
          options: ['\\(0.80 \\times 10^{-19}\\)~C', '\\(1.6 \\times 10^{-19}\\)~C', '\\(3.2 \\times 10^{-19}\\)~C', '\\(4.8 \\times 10^{-19}\\)~C'],
          columns: 2,
          answer: 'B',
          scheme: 'The charges are 3, 5 and 7 times \\(1.6 \\times 10^{-19}\\)~C; \\(3.2 \\times 10^{-19}\\)~C does not divide into 4.8 or 8.0.'
        },
        {
          text: 'Point charges \\(+Q\\) and \\(+4Q\\) are fixed 3.0~m apart. A third point charge is placed on the line between them. How far from \\(+Q\\) is the resultant force on it zero?',
          options: ['0.60~m', '1.0~m', '1.5~m', '2.0~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\dfrac{Q}{x^{2}} = \\dfrac{4Q}{(3.0 - x)^{2}}\\), so \\(3.0 - x = 2x\\) and \\(x\\) = 1.0~m.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A neutral acetate strip is rubbed with a neutral cloth. Afterward the strip carries a charge of +24~nC.',
          body: [
            {
              part: 'Explain how the strip becomes positively charged.',
              marks: 2, lines: 3,
              scheme: ['Electrons are transferred from the strip to the cloth (1)', 'The strip is left with fewer electrons than protons (1). Do not accept “positive charges move”.']
            },
            {
              part: 'State the charge on the cloth, assuming no charge escapes.',
              marks: 1, lines: 1,
              scheme: '**−24~nC** (1)'
            },
            {
              part: 'Calculate the number of electrons transferred.',
              marks: 2, lines: 3,
              scheme: ['\\(n = \\dfrac{q}{e} = \\dfrac{24 \\times 10^{-9}}{1.60 \\times 10^{-19}}\\) (1); = **\\(1.5 \\times 10^{11}\\)** (1)']
            },
            {
              part: 'A student says that rubbing creates charge. Use the idea of conservation of charge to explain why the student is wrong.',
              marks: 2, lines: 4,
              scheme: ['Total charge before is zero, and after is \\(+24 + (-24) = 0\\)~nC (1)', 'Charge is only moved from one body to the other, not created (1)']
            }
          ]
        },
        'break',
        {
          text: 'A negatively charged rod is held near an uncharged metal sphere on an insulating stand. The rod does not touch the sphere.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="84mm" height="56mm" viewBox="0 0 84 56"><rect x="4" y="21" width="30" height="6" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><g font-size="3.6" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" text-anchor="middle"><text x="9" y="25.3">−</text><text x="15" y="25.3">−</text><text x="21" y="25.3">−</text><text x="27" y="25.3">−</text></g><circle cx="56" cy="24" r="12" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><line x1="56" y1="36" x2="56" y2="49" stroke="#1b1b1b" stroke-width="1.2"/><rect x="46" y="49" width="20" height="2.2" fill="#1b1b1b"/><g font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><text x="19" y="33" text-anchor="middle">charged rod</text><text x="56" y="8.5" text-anchor="middle">metal sphere</text><text x="59" y="44">insulating stand</text></g></svg>' },
            {
              part: 'Draw, on the diagram, the distribution of charge on the sphere while the rod is held near it.',
              marks: 2,
              scheme: ['Positive charge on the side near the rod, negative charge on the far side (1)', 'Equal numbers of each: the sphere is still neutral overall (1)']
            },
            {
              part: 'Describe the steps that follow to leave the sphere with a positive charge, using only the rod and an earth connection.',
              marks: 3, lines: 5,
              scheme: ['With the rod in place, connect the sphere to earth: electrons repelled by the rod flow to the ground (1)', 'Remove the earth connection while the rod is still near (1)', 'Then take the rod away; the positive charge spreads over the sphere (1)']
            },
            {
              part: 'Explain why the sphere ends uncharged if the rod is taken away before the earth connection is removed.',
              marks: 2, lines: 3,
              scheme: ['Nothing now repels the electrons (1)', 'They flow back from the ground through the earth connection until the sphere is neutral (1)']
            },
            {
              part: 'State and explain whether the rod loses any of its charge in this process.',
              marks: 1, lines: 2,
              scheme: 'No: it never touches the sphere, so no charge flows to or from it (1)'
            }
          ]
        },
        'break',
        {
          text: 'Two identical small conducting spheres, A and B, are on insulating stands with their centers 5.0~cm apart. A carries +12~nC and B carries −4.0~nC.',
          body: [
            {
              part: 'Calculate the size of the force between the spheres, and state whether it is attractive or repulsive.',
              marks: 3, lines: 4,
              scheme: ['\\(F = k\\dfrac{q_{1} q_{2}}{r^{2}} = \\dfrac{(8.99 \\times 10^{9}) \\times (12 \\times 10^{-9}) \\times (4.0 \\times 10^{-9})}{0.050^{2}}\\) (1)', '= **\\(1.7 \\times 10^{-4}\\)~N** (1)', 'Attractive: the charges are unlike (1)']
            },
            {
              part: 'The spheres are made to touch and are then returned to their original positions. State the charge on each sphere.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{12 + (-4.0)}{2}\\) = **+4.0~nC** each (1)'
            },
            {
              part: 'Calculate the new force between the spheres, and state its direction on B.',
              marks: 2, lines: 3,
              scheme: ['\\(F = \\dfrac{(8.99 \\times 10^{9}) \\times (4.0 \\times 10^{-9})^{2}}{0.050^{2}}\\) = **\\(5.8 \\times 10^{-5}\\)~N** (1)', 'Repulsive: away from A (1). Allow ecf from (b).']
            },
            {
              part: 'A third identical sphere, uncharged, is touched against A and taken far away. Calculate the force between A and B now.',
              marks: 2, lines: 3,
              scheme: ['A shares its charge: +2.0~nC on A (1)', 'The force halves: **\\(2.9 \\times 10^{-5}\\)~N**, repulsive (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Two identical small spheres carry equal charges \\(q\\). A student measures the electric force \\(F\\) between them for different separations \\(r\\) of their centers.',
          body: [
            { table: { head: ['*r* / m', '0.050', '0.060', '0.080', '0.10', '0.15', '0.20'], rows: [['*F* / mN', '8.3', '6.1', '3.5', '2.3', '1.0', '0.6'], ['*r*^{-2} / m^{-2}', '400', '', '156', '100', '', '25']] } },
            {
              part: 'Complete the table. Four of the points are plotted on the grid: plot the other two, and draw the line of best fit.',
              marks: 3,
              scheme: ['278 and 44 (1)', 'Both points plotted correctly (1)', 'A straight line through the origin, close to the points; the point at 400~m^{-2} may lie below it (1)']
            },
            {
              figure: 'graph', size: [116, 50],
              x: { min: 0, max: 400, major: 100, minor: 5, label: '*r*^{-2} / m^{-2}', decimals: 0 },
              y: { min: 0, max: 10, major: 2, minor: 4, label: '*F* / mN', decimals: 0 },
              points: [[400, 8.3], [156.25, 3.5], [100, 2.3], [25, 0.6]]
            },
            {
              part: 'Explain how the graph supports Coulomb’s law.',
              marks: 2, lines: 2,
              scheme: ['Coulomb’s law gives \\(F = \\dfrac{kq^{2}}{r^{2}}\\), with \\(kq^{2}\\) constant (1)', 'The graph is a straight line through the origin, so \\(F\\) is proportional to \\(r^{-2}\\) (1)']
            },
            {
              part: 'Determine \\(q\\).',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{9.0 \\times 10^{-3}}{400}\\) = \\(2.25 \\times 10^{-5}\\)~N~m^{2} (1)', 'Gradient \\(= kq^{2}\\), so \\(q = \\sqrt{\\dfrac{2.25 \\times 10^{-5}}{8.99 \\times 10^{9}}}\\) (1)', '= **\\(5.0 \\times 10^{-8}\\)~C** (1). Allow 4.8 to \\(5.2 \\times 10^{-8}\\)~C.']
            },
            {
              part: 'The force measured at 0.050~m is smaller than the line predicts. Suggest why.',
              marks: 2, lines: 2,
              scheme: ['At small separations the like charges on the spheres repel each other toward the far sides (1)', 'So the charges are further apart than \\(r\\): the spheres are no longer point charges (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a helium nucleus the two protons are about \\(2.0 \\times 10^{-15}\\)~m apart.',
          body: [
            {
              part: 'Calculate the electric force between the two protons.',
              marks: 2, lines: 3,
              scheme: ['\\(F = k\\dfrac{q_{1} q_{2}}{r^{2}} = \\dfrac{(8.99 \\times 10^{9}) \\times (1.60 \\times 10^{-19})^{2}}{(2.0 \\times 10^{-15})^{2}}\\) (1); = **58~N** (1)']
            },
            {
              part: 'Calculate the gravitational force between the two protons.',
              marks: 2, lines: 3,
              scheme: ['\\(F = G\\dfrac{m_{1} m_{2}}{r^{2}} = \\dfrac{(6.67 \\times 10^{-11}) \\times (1.673 \\times 10^{-27})^{2}}{(2.0 \\times 10^{-15})^{2}}\\) (1); = **\\(4.7 \\times 10^{-35}\\)~N** (1)']
            },
            {
              part: 'Suggest why the nucleus does not fly apart.',
              marks: 1, lines: 2,
              scheme: 'Another attractive force acts between the nucleons, much stronger than the electric force at this distance (1)'
            },
            {
              part: 'The electric force is much stronger than gravity, yet gravity controls the motion of the planets. Explain why.',
              marks: 2, lines: 4,
              scheme: ['Planets are almost exactly neutral, so the attractions and repulsions of their charges cancel (1)', 'Gravity always attracts, so the forces of all the masses add up (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a crystal of salt, a sodium ion (charge +\\(e\\)) and a chloride ion (charge −\\(e\\)) are \\(2.8 \\times 10^{-10}\\)~m apart.',
          body: [
            {
              part: 'Show that \\(\\dfrac{1}{4\\pi\\varepsilon_{0}}\\) is about \\(9.0 \\times 10^{9}\\)~N~m^{2}~C^{-2}.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{1}{4\\pi \\times (8.85 \\times 10^{-12})}\\) = \\(8.99 \\times 10^{9}\\)~N~m^{2}~C^{-2} (1)'
            },
            {
              part: 'Calculate the electric force between the two ions, assuming there is a vacuum between them.',
              marks: 2, lines: 3,
              scheme: ['\\(F = \\dfrac{(8.99 \\times 10^{9}) \\times (1.60 \\times 10^{-19})^{2}}{(2.8 \\times 10^{-10})^{2}}\\) (1); = **\\(2.9 \\times 10^{-9}\\)~N** (1)']
            },
            {
              part: 'The permittivity of water is \\(80\\varepsilon_{0}\\). Calculate the force between the same ions, at the same separation, in water.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{2.9 \\times 10^{-9}}{80}\\) = **\\(3.7 \\times 10^{-11}\\)~N** (1). Allow ecf.'
            },
            {
              part: 'Water molecules are polar: each has a slightly positive end and a slightly negative end. Suggest how water molecules between the ions reduce the force between them.',
              marks: 2, lines: 4,
              scheme: ['The molecules turn so their negative ends face the sodium ion and their positive ends face the chloride ion (1)', 'The charges of the molecules partly cancel the field of the ions, so the force is smaller (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'In an experiment like Millikan’s, an oil drop of mass \\(2.6 \\times 10^{-15}\\)~kg is held at rest between two horizontal plates 6.0~mm apart. The potential difference between the plates is 480~V. The drop is negatively charged.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="44mm" viewBox="0 0 100 44"><rect x="14" y="5" width="62" height="2.2" fill="#1b1b1b"/><rect x="14" y="37" width="62" height="2.2" fill="#1b1b1b"/><circle cx="45" cy="22.1" r="1.5" fill="#1b1b1b"/><line x1="8" y1="7.2" x2="8" y2="37" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="6.9,9.4 8,7.2 9.1,9.4" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="6.9,34.8 8,37 9.1,34.8" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><g font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><text x="6.5" y="23.2" text-anchor="end">6.0 mm</text><text x="79" y="7.4">top plate</text><text x="79" y="39.4">bottom plate</text><text x="48.5" y="21">oil drop</text></g></svg>' },
            {
              part: 'Draw and label, on the diagram, the forces acting on the drop.',
              marks: 2,
              scheme: ['Weight vertically down from the center of the drop (1)', 'Electric force vertically up from the drop, the same length (1)']
            },
            {
              part: 'State which plate is positive.',
              marks: 1, lines: 1,
              scheme: 'The top plate: the negative drop needs an upward electric force (1)'
            },
            {
              part: 'Calculate the electric field strength between the plates.',
              marks: 1, lines: 2,
              scheme: '\\(E = \\dfrac{V}{d} = \\dfrac{480}{6.0 \\times 10^{-3}}\\) = **\\(8.0 \\times 10^{4}\\)~V~m^{-1}** (1)'
            },
            {
              part: 'Determine the charge on the drop and the number of excess electrons on it.',
              marks: 3, lines: 4,
              scheme: ['\\(qE = mg\\), so \\(q = \\dfrac{mg}{E} = \\dfrac{(2.6 \\times 10^{-15}) \\times 9.8}{8.0 \\times 10^{4}}\\) (1)', '= **\\(3.2 \\times 10^{-19}\\)~C** (1)', '\\(n = \\dfrac{q}{e}\\) = **2** (1)']
            },
            {
              part: 'The drop picks up one more electron. Calculate the potential difference now needed to hold it at rest.',
              marks: 2, lines: 3,
              scheme: ['\\(q = 3 \\times (1.60 \\times 10^{-19}) = 4.8 \\times 10^{-19}\\)~C (1)', '\\(V = \\dfrac{mgd}{q} = \\dfrac{(2.6 \\times 10^{-15}) \\times 9.8 \\times (6.0 \\times 10^{-3})}{4.8 \\times 10^{-19}}\\) = **320~V** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student uses a Millikan-type apparatus to measure the charges on five oil drops.',
          body: [
            { table: { head: ['Drop', '1', '2', '3', '4', '5'], rows: [['Charge / \\(10^{-19}\\)~C', '6.4', '9.7', '3.1', '12.9', '8.0']] } },
            {
              part: 'State what is meant by saying that charge is quantized.',
              marks: 1, lines: 2,
              scheme: 'Every charge is a whole-number multiple of a smallest charge, \\(e\\) (1)'
            },
            {
              part: 'Show that the results fit a basic unit of charge of about \\(1.6 \\times 10^{-19}\\)~C.',
              marks: 2, lines: 3,
              scheme: ['Dividing each charge by \\(1.6 \\times 10^{-19}\\)~C (1)', 'Gives close to whole numbers: 4, 6, 2, 8 and 5 (1)']
            },
            {
              part: 'Determine a value for the basic unit of charge, using all five results.',
              marks: 2, lines: 3,
              scheme: ['Total charge \\(40.1 \\times 10^{-19}\\)~C carried by \\(4 + 6 + 2 + 8 + 5 = 25\\) units (1)', '\\(\\dfrac{40.1 \\times 10^{-19}}{25}\\) = **\\(1.60 \\times 10^{-19}\\)~C** (1). Or: the mean of the five values of \\(\\dfrac{q}{n}\\).']
            },
            {
              part: 'Another student says that \\(0.80 \\times 10^{-19}\\)~C fits the data equally well. Explain why the larger value is accepted.',
              marks: 1, lines: 2,
              scheme: 'Every charge would then be an even multiple of \\(0.80 \\times 10^{-19}\\)~C; no drop ever has an odd multiple, so the smallest step is \\(1.6 \\times 10^{-19}\\)~C (1)'
            },
            {
              part: 'With the plates switched off, each drop falls at a steady speed. Outline how this speed is used to find the mass of the drop.',
              marks: 2, lines: 4,
              scheme: ['At terminal velocity the weight is balanced by the drag of the air (1)', 'The drag depends on the radius, so the speed gives the radius, and the radius and density give the mass (1)']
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
          text: 'Two identical small conducting balls X and Y, each of mass 2.0~g, hang from the same point on insulating threads 0.50~m long. They are given equal charges and come to rest with each thread at 10° to the vertical.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="56mm" height="47.25mm" viewBox="0 0 64 54"><rect x="20" y="3" width="24" height="1.6" fill="#1b1b1b"/><line x1="32" y1="4.6" x2="32" y2="48" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="32" y1="4.6" x2="25.06" y2="44" stroke="#1b1b1b" stroke-width="0.35"/><line x1="32" y1="4.6" x2="38.94" y2="44" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="25.06" cy="44" r="2" fill="#1b1b1b"/><circle cx="38.94" cy="44" r="2" fill="#1b1b1b"/><path d="M32,18.6 A14,14 0 0,1 29.57,18.39" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><path d="M32,18.6 A14,14 0 0,0 34.43,18.39" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><g font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><text x="28.3" y="23" text-anchor="end">10°</text><text x="35.7" y="23">10°</text><text x="25" y="33" text-anchor="end">0.50 m</text><text x="20.5" y="45.2" text-anchor="end">X</text><text x="43.5" y="45.2">Y</text></g></svg>' },
            {
              part: 'Determine the charge on each ball.',
              marks: 5, lines: 6,
              scheme: ['Forces on X: weight, tension and the electric force, horizontally away from Y (1)', 'Equilibrium: \\(\\tan 10^{\\circ} = \\dfrac{F}{mg}\\), so \\(F = (2.0 \\times 10^{-3}) \\times 9.8 \\times \\tan 10^{\\circ} = 3.5 \\times 10^{-3}\\)~N (1)', 'Separation \\(r = 2 \\times 0.50 \\times \\sin 10^{\\circ} = 0.174\\)~m (1)', '\\(F = \\dfrac{kq^{2}}{r^{2}}\\), so \\(q = r\\sqrt{\\dfrac{F}{k}} = 0.174 \\times \\sqrt{\\dfrac{3.46 \\times 10^{-3}}{8.99 \\times 10^{9}}}\\) (1)', '= **\\(1.1 \\times 10^{-7}\\)~C** (1)']
            },
            {
              part: 'Over the next hour, charge leaks from the balls into the air, and the angle falls to 8.0°. Determine the percentage of the charge on each ball that has leaked away. Assume the balls always carry equal charges.',
              marks: 3, lines: 4,
              scheme: ['\\(F = mg\\tan 8.0^{\\circ} = 2.75 \\times 10^{-3}\\)~N and \\(r = 2 \\times 0.50 \\times \\sin 8.0^{\\circ} = 0.139\\)~m (1)', '\\(q = 0.139 \\times \\sqrt{\\dfrac{2.75 \\times 10^{-3}}{8.99 \\times 10^{9}}} = 7.7 \\times 10^{-8}\\)~C (1)', '\\(\\dfrac{7.7}{10.8}\\) = 0.72, so about **28%** has leaked away (1). Allow ecf from (a).']
            },
            {
              part: 'State one assumption made in (a), and discuss whether it is reasonable.',
              marks: 2, lines: 2,
              scheme: ['The balls act as point charges at their centers (1)', 'Reasonable: the balls are small compared with their separation of 17~cm, so the charge on each is hardly pushed to one side (1). Or: the threads carry no charge; reasonable because they are insulators.']
            }
          ]
        },
        'break',
        {
          text: 'In a reconstruction of Coulomb’s experiment, two small charged balls repel each other. The force between them is found from the twist of a fine thread, which is proportional to the force. The table shows three readings, taken one after another.',
          body: [
            { table: { head: ['Separation of the balls / cm', 'Twist of the thread / degrees'], rows: [['6.0', '36'], ['3.0', '144'], ['1.4', '575']] } },
            {
              part: 'Show that the first two readings agree with an inverse square law.',
              marks: 2, lines: 2,
              scheme: ['The separation halves and the twist, and so the force, increases by a factor of \\(\\dfrac{144}{36} = 4\\) (1)', '\\(2^{2} = 4\\), as an inverse square law predicts (1)']
            },
            {
              part: 'Suppose the force is proportional to \\(r^{-n}\\). Determine \\(n\\) from the second and third readings.',
              marks: 3, lines: 3,
              scheme: ['\\(\\dfrac{575}{144} = \\left(\\dfrac{3.0}{1.4}\\right)^{n}\\) (1)', '\\(n = \\dfrac{\\ln(3.99)}{\\ln(2.14)}\\) (1)', '= **1.8** (1)']
            },
            {
              part: 'Each ball has a diameter of 0.80~cm. Suggest two reasons why the value of \\(n\\) found in (b) is less than 2, even if Coulomb’s law is exact.',
              marks: 2, lines: 3,
              scheme: ['At 1.4~cm the balls are not point charges: their charges repel each other toward the far sides, so the force is smaller than \\(r^{-2}\\) predicts (1)', 'Charge leaks away between readings, and the smallest separation was measured last, so its force is too small (1)']
            },
            {
              part: 'Coulomb’s law was accepted on evidence like this. Comment on the strength of this evidence.',
              marks: 1, lines: 2,
              scheme: 'Weak: three readings that do not fit exactly could not rule out other powers close to 2; the law is justified by later, far more precise tests (1)'
            }
          ]
        }
      ]
    }
  ]
});
