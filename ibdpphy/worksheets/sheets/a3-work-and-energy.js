// A.3 deck slides 3–19 (Parts 1 and 2): conservation of energy and the system, work done by a constant force,
// positive, negative and zero work, work from a force–displacement graph, kinetic energy and its momentum form,
// work and the change in kinetic energy, gravitational and elastic potential energy. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Work and energy',
  file: 'A.3 - Work and Energy',
  footer: 'Work and Energy, DP Physics: Practice',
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
          text: 'Which is equivalent to the joule?',
          options: ['kg~m^{2}~s^{-2}', 'kg~m~s^{-2}', 'kg~m^{2}~s^{-1}', 'kg~m~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '1~J = 1~N~m, and 1~N = 1~kg~m~s^{-2}.'
        },
        {
          text: 'A rope at 40° to the horizontal pulls a crate 6.0~m along a horizontal floor. The tension in the rope is 50~N. What is the work done by the tension?',
          options: ['190~J', '230~J', '300~J', '360~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(W = Fs\\cos\\theta = 50 \\times 6.0 \\times \\cos 40^{\\circ}\\) = 230~J.'
        },
        {
          text: 'A student carries a box across a level room at constant velocity. What is the work done on the box by the upward force of the student’s hands?',
          options: ['zero', 'positive', 'negative', 'the weight of the box multiplied by the distance moved'],
          columns: 2,
          answer: 'A',
          scheme: 'The force is at 90° to the displacement, and \\(\\cos 90^{\\circ} = 0\\).'
        },
        {
          text: 'A ball is thrown vertically upward. Air resistance is negligible. Which describes the work done on the ball by gravity while it rises, and the change in its kinetic energy?',
          optionHead: ['Work done by gravity', 'Kinetic energy'],
          options: [
            ['positive', 'increases'],
            ['positive', 'decreases'],
            ['negative', 'increases'],
            ['negative', 'decreases']
          ],
          answer: 'D',
          scheme: 'Gravity acts against the motion, \\(\\theta\\) = 180°, so it takes energy from the ball.'
        },
        'break',
        {
          text: 'A crate is pushed 8.0~m across a floor at constant velocity. The friction force on the crate is 60~N. What is the total work done on the crate?',
          options: ['−480~J', 'zero', '480~J', '960~J'],
          columns: 2,
          answer: 'B',
          scheme: 'The resultant force is zero, so the total work is zero: the push does +480~J and friction −480~J.'
        },
        {
          text: 'The force on a body rises steadily from zero to 40~N while the body moves 0.50~m in the direction of the force. The force then stays at 40~N while the body moves a further 0.30~m. What is the work done by the force?',
          options: ['12~J', '22~J', '32~J', '44~J'],
          columns: 2,
          answer: 'B',
          scheme: 'Area under the force–displacement graph: \\(\\tfrac{1}{2} \\times 0.50 \\times 40 + 0.30 \\times 40\\) = 10 + 12 = 22~J.'
        },
        {
          text: 'Which quantities are given by the areas under a force–time graph and under a force–displacement graph?',
          optionHead: ['Force–time graph', 'Force–displacement graph'],
          options: [
            ['work done', 'impulse'],
            ['impulse', 'work done'],
            ['impulse', 'power'],
            ['power', 'work done']
          ],
          answer: 'B',
          scheme: 'N~s is impulse; N~m is work.'
        },
        {
          text: 'A tennis ball of mass 0.060~kg moves at 25~m~s^{-1}. What is its kinetic energy?',
          options: ['0.75~J', '1.5~J', '19~J', '38~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E_{\\mathrm{k}} = \\tfrac{1}{2}mv^{2} = \\tfrac{1}{2} \\times 0.060 \\times 25^{2}\\) = 19~J.'
        },
        {
          text: 'The speed of a cyclist is tripled. By what factor does the kinetic energy of the cyclist change?',
          options: ['3', '6', '9', '27'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E_{\\mathrm{k}} \\propto v^{2}\\): \\(3^{2} = 9\\).'
        },
        'break',
        {
          text: 'Body X has mass \\(m\\) and body Y has mass \\(4m\\). They have momenta of the same magnitude. What is \\(\\dfrac{\\text{kinetic energy of X}}{\\text{kinetic energy of Y}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'D',
          scheme: '\\(E_{\\mathrm{k}} = \\dfrac{p^{2}}{2m}\\): the same \\(p\\) and a quarter of the mass give four times the energy.'
        },
        {
          text: 'A body has kinetic energy 50~J and momentum 10~kg~m~s^{-1}. What is its mass?',
          options: ['0.20~kg', '1.0~kg', '2.0~kg', '5.0~kg'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E_{\\mathrm{k}} = \\dfrac{p^{2}}{2m}\\), so \\(m = \\dfrac{p^{2}}{2E_{\\mathrm{k}}} = \\dfrac{10^{2}}{2 \\times 50}\\) = 1.0~kg.'
        },
        {
          text: 'A resultant force of 20~N acts on a body of mass 4.0~kg, initially at rest, while it moves 10~m in the direction of the force. What is the final speed of the body?',
          options: ['5.0~m~s^{-1}', '7.1~m~s^{-1}', '10~m~s^{-1}', '14~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(Fs = \\tfrac{1}{2}mv^{2}\\): \\(v = \\sqrt{\\dfrac{2 \\times 20 \\times 10}{4.0}}\\) = 10~m~s^{-1}.'
        },
        {
          text: 'A car moving at speed \\(u\\) stops in a distance \\(d\\) when a constant braking force acts. The same braking force acts when the car moves at \\(2u\\). What is the new stopping distance?',
          options: ['\\(d\\)', '\\(2d\\)', '\\(4d\\)', '\\(8d\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(Fd = \\tfrac{1}{2}mu^{2}\\): the stopping distance is proportional to \\(u^{2}\\).'
        },
        'break',
        {
          text: 'A climber of mass 60~kg climbs from an altitude of 1200~m to an altitude of 1650~m. What is the gain in gravitational potential energy of the climber?',
          options: ['\\(2.6 \\times 10^{4}\\)~J', '\\(2.6 \\times 10^{5}\\)~J', '\\(7.1 \\times 10^{5}\\)~J', '\\(9.7 \\times 10^{5}\\)~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta E_{\\mathrm{p}} = mg\\Delta h = 60 \\times 9.8 \\times 450\\) = \\(2.6 \\times 10^{5}\\)~J. Only the change in height matters.'
        },
        {
          text: 'A crate is raised to a platform at constant speed, either by lifting it vertically or by pushing it up a smooth ramp. How do the force needed and the work done when the crate is pushed up the ramp compare with lifting it vertically?',
          optionHead: ['Force needed', 'Work done'],
          options: [
            ['smaller', 'smaller'],
            ['smaller', 'the same'],
            ['the same', 'the same'],
            ['larger', 'the same']
          ],
          answer: 'B',
          scheme: 'The force \\(mg\\sin\\theta\\) is smaller, but it acts over a longer distance: the work is \\(mg\\Delta h\\) either way.'
        },
        {
          text: 'A spring with spring constant 250~N~m^{-1} is stretched 0.12~m from its natural length. What is the elastic potential energy stored in the spring?',
          options: ['1.8~J', '3.6~J', '15~J', '30~J'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E_{\\mathrm{H}} = \\tfrac{1}{2}k(\\Delta x)^{2} = \\tfrac{1}{2} \\times 250 \\times 0.12^{2}\\) = 1.8~J.'
        },
        {
          text: 'A spring stretched by \\(x\\) from its natural length stores energy \\(E\\). How much more work must be done to stretch it from \\(x\\) to \\(2x\\)?',
          options: ['\\(E\\)', '\\(2E\\)', '\\(3E\\)', '\\(4E\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'At \\(2x\\) the spring stores \\(4E\\), so the extra work is \\(4E - E = 3E\\).'
        },
        {
          text: 'A stone falls toward the ground. Air resistance is negligible. For which system is the total energy constant?',
          options: ['the stone alone', 'the Earth alone', 'the stone and the Earth together', 'no system, because energy is transferred'],
          columns: 2,
          answer: 'C',
          scheme: 'The Earth pulls on the stone, so the stone alone is not isolated; the stone and the Earth together are.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A gardener pushes a lawn mower along level ground at constant velocity. The gardener pushes with a force of 80~N along the handle, which is at 40° to the horizontal.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="45mm" viewBox="0 0 90 45"><g transform="translate(0 7)"><line x1="4" y1="35" x2="86" y2="35" stroke="#1b1b1b" stroke-width="0.4"/><rect x="52" y="23" width="22" height="9" rx="1.5" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.3"/><circle cx="56" cy="32.6" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><circle cx="70" cy="32.6" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><line x1="54" y1="25" x2="29.49" y2="4.43" stroke="#1b1b1b" stroke-width="0.6"/><line x1="18.76" y1="-4.57" x2="28.34" y2="3.47" stroke="#1b1b1b" stroke-width="0.4"/><polygon points="29.49,4.43 28.38,2.33 27.22,3.71" fill="#1b1b1b"/><text x="8.5" y="1.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">80 N</text><line x1="54" y1="25" x2="38" y2="25" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.2 1"/><path d="M45,25 A9,9 0 0 1 47.11,19.21" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="38.5" y="23.8" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">40°</text></g></svg>' },
            {
              part: 'Calculate the work done by the push as the mower moves 15~m.',
              marks: 2, lines: 2,
              scheme: ['\\(W = Fs\\cos\\theta = 80 \\times 15 \\times \\cos 40^{\\circ}\\) (1); = **920~J** (1)']
            },
            {
              part: 'Calculate the vertical component of the push, and explain why it does no work on the mower.',
              marks: 2, lines: 2,
              scheme: ['\\(80\\sin 40^{\\circ}\\) = **51~N**, downward (1)', 'It is at right angles to the displacement: the mower moves no distance vertically (1)']
            },
            {
              part: 'State the total work done on the mower over the 15~m. Explain your answer.',
              marks: 2, lines: 2,
              scheme: ['Zero (1)', 'The velocity is constant, so the resultant force is zero: friction does −920~J, cancelling the work of the push (1)']
            },
            {
              part: 'The gardener mows 12 strips, each 15~m long. Calculate the total work done by the push.',
              marks: 1, lines: 1,
              scheme: '\\(12 \\times 919\\) = **\\(1.1 \\times 10^{4}\\)~J** (1). Allow ecf from (a).'
            },
            {
              part: 'Later the gardener holds the mower at rest on a slope and soon feels tired. Explain why the gardener does no work on the mower, although they feel tired.',
              marks: 2, lines: 2,
              scheme: ['The mower does not move, so the force moves through no distance and does no work on it (1)', 'The tiredness is from energy transferred inside the gardener’s muscles, not to the mower (1)']
            }
          ]
        },
        'break',
        {
          text: 'A block of mass 4.0~kg is released from rest and slides 2.5~m down a ramp at 30° to the horizontal. A friction force of 8.0~N acts on the block as it slides.',
          body: [
            { figure: 'incline', angle: 30, label: '30°', blockAt: 0.4, motion: false },
            {
              part: 'Draw and label, on the diagram, the forces acting on the block.',
              marks: 2,
              scheme: ['Weight vertically down from the center of the block; normal force at right angles to the ramp, at the contact (1)', 'Friction up the ramp, along the contact surface (1)']
            },
            {
              part: 'Calculate the work done on the block by gravity.',
              marks: 2, lines: 3,
              scheme: ['The weight is at 60° to the displacement: \\(W = Fs\\cos\\theta = 4.0 \\times 9.8 \\times 2.5 \\times \\cos 60^{\\circ}\\) (1); = **49~J** (1)', 'Or: \\(mg\\Delta h\\) with \\(\\Delta h = 2.5\\sin 30^{\\circ}\\) = 1.25~m']
            },
            {
              part: 'State the work done on the block by the normal force.',
              marks: 1, lines: 2,
              scheme: 'Zero: it is at right angles to the displacement (1)'
            },
            {
              part: 'Calculate the work done on the block by friction.',
              marks: 1, lines: 2,
              scheme: '\\(W = 8.0 \\times 2.5 \\times \\cos 180^{\\circ}\\) = **−20~J** (1)'
            },
            {
              part: 'Determine the speed of the block after it has slid 2.5~m.',
              marks: 3, lines: 5,
              scheme: ['Total work \\(49 - 20\\) = 29~J = change in kinetic energy (1)', '\\(\\tfrac{1}{2}mv^{2} = 29\\), so \\(v = \\sqrt{\\dfrac{2 \\times 29}{4.0}}\\) (1); = **3.8~m~s^{-1}** (1). Allow ecf from (b) and (d).']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the force needed to draw back the string of a compound bow varies with the distance the string is drawn back.',
          body: [
            {
              figure: 'graph', size: [120, 48],
              x: { min: 0, max: 0.5, major: 0.1, minor: 5, label: 'Distance drawn back / m', decimals: 1 },
              y: { min: 0, max: 140, major: 20, minor: 4, label: 'Force / N', decimals: 0 },
              path: [[0, 0], [0.1, 120], [0.4, 120], [0.5, 60]]
            },
            {
              part: 'Determine the work done in drawing the string back by 0.50~m.',
              marks: 3, lines: 4,
              scheme: ['Work = area under the graph (1)', '\\(\\tfrac{1}{2} \\times 0.10 \\times 120 + 0.30 \\times 120 + \\tfrac{1}{2} \\times 0.10 \\times (120 + 60)\\) = 6 + 36 + 9 (1); = **51~J** (1)']
            },
            {
              part: 'The string is released and drives an arrow of mass 0.025~kg. Assuming that all the work done becomes kinetic energy of the arrow, calculate the speed of the arrow.',
              marks: 2, lines: 2,
              scheme: ['\\(\\tfrac{1}{2}mv^{2} = 51\\) (1); \\(v = \\sqrt{\\dfrac{2 \\times 51}{0.025}}\\) = **64~m~s^{-1}** (1). Allow ecf from (a).']
            },
            {
              part: 'Explain why the equations for uniformly accelerated motion cannot be used to find the speed of the arrow.',
              marks: 2, lines: 2,
              scheme: ['The force on the arrow changes as the string moves (1)', 'So the acceleration is not constant (1)']
            },
            {
              part: 'Suggest why the actual speed of the arrow is less than your answer to (b).',
              marks: 1, lines: 2,
              scheme: 'Some energy becomes kinetic energy of the string and the limbs of the bow, or thermal energy and sound (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Two trolleys, P of mass 0.50~kg and Q of mass 1.5~kg, are held at rest on a level track with a compressed spring between them. When released, the trolleys move apart with momenta of equal magnitude, 0.60~kg~m~s^{-1}.',
          body: [
            {
              part: 'Show that the kinetic energy of P is 0.36~J.',
              marks: 1, lines: 2,
              scheme: '\\(E_{\\mathrm{k}} = \\dfrac{p^{2}}{2m} = \\dfrac{0.60^{2}}{2 \\times 0.50}\\) = 0.36~J (1)'
            },
            {
              part: 'Calculate the kinetic energy of Q.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{0.60^{2}}{2 \\times 1.5}\\) = **0.12~J** (1)'
            },
            {
              part: 'Show that \\(\\dfrac{\\text{kinetic energy of P}}{\\text{kinetic energy of Q}}\\) is equal to \\(\\dfrac{\\text{mass of Q}}{\\text{mass of P}}\\).',
              marks: 2, lines: 4,
              scheme: ['\\(E_{\\mathrm{k}} = \\dfrac{p^{2}}{2m}\\) with the same \\(p\\) for both, so \\(E_{\\mathrm{k}} \\propto \\dfrac{1}{m}\\) (1)', '\\(\\dfrac{0.36}{0.12} = 3 = \\dfrac{1.5}{0.50}\\) (1)']
            },
            {
              part: 'Determine the elastic potential energy stored in the spring before release. Assume no energy is transferred to the surroundings.',
              marks: 1, lines: 2,
              scheme: '\\(0.36 + 0.12\\) = **0.48~J** (1). Allow ecf.'
            },
            {
              part: 'The spring was compressed by 4.0~cm. Calculate the spring constant of the spring.',
              marks: 2, lines: 3,
              scheme: ['\\(E_{\\mathrm{H}} = \\tfrac{1}{2}k(\\Delta x)^{2}\\), so \\(k = \\dfrac{2E_{\\mathrm{H}}}{(\\Delta x)^{2}} = \\dfrac{2 \\times 0.48}{0.040^{2}}\\) (1); = **600~N~m^{-1}** (1). Allow ecf from (d).']
            }
          ]
        },
        'break',
        {
          text: 'In a test, a car of mass 1200~kg brakes to rest from different initial speeds \\(u\\). The braking force is the same in every test. The table shows the braking distance \\(d\\).',
          body: [
            { table: { head: ['\\(u\\) / m~s^{-1}', '10', '15', '20', '25', '30'], rows: [['\\(u^{2}\\) / m^{2}~s^{-2}', '', '', '', '', ''], ['\\(d\\) / m', '8.3', '17.6', '32.5', '49.2', '72.6']] } },
            {
              part: 'Use the work done by the braking force \\(F\\) to show that \\(d = \\dfrac{mu^{2}}{2F}\\).',
              marks: 2, lines: 2,
              scheme: ['Work done by the brakes = change in kinetic energy: \\(-Fd = 0 - \\tfrac{1}{2}mu^{2}\\) (1)', 'Rearranged: \\(d = \\dfrac{mu^{2}}{2F}\\) (1)']
            },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '100, 225, 400, 625, 900 (1)'
            },
            {
              part: 'On the grid, plot a graph of \\(d\\) against \\(u^{2}\\) and draw the line of best fit.',
              marks: 2,
              scheme: ['All five points plotted correctly (1)', 'A straight line of best fit through the origin (1)']
            },
            {
              figure: 'graph', size: [120, 56],
              x: { min: 0, max: 1000, major: 200, minor: 4, label: '*u*^{2} / m^{2}~s^{-2}', decimals: 0 },
              y: { min: 0, max: 80, major: 20, minor: 4, label: '*d* / m', decimals: 0 }
            },
            {
              part: 'Determine the braking force from your graph.',
              marks: 3, lines: 3,
              scheme: ['Gradient from a large triangle, about 0.080~m^{-1}~s^{2} (accept 0.078 to 0.082) (1)', 'Gradient \\(= \\dfrac{m}{2F}\\), so \\(F = \\dfrac{m}{2 \\times \\text{gradient}} = \\dfrac{1200}{2 \\times 0.080}\\) (1); = **\\(7.5 \\times 10^{3}\\)~N** (1)']
            },
            {
              part: 'State where the kinetic energy of the car goes during braking.',
              marks: 1, lines: 1,
              scheme: 'To thermal energy, mainly of the brakes and their disks (1)'
            }
          ]
        },
        'break',
        {
          text: 'A cyclist and bicycle, of total mass 65~kg, ride from the bottom to the top of a hill by a road 2.4~km long. The top of the hill is 180~m higher than the bottom.',
          body: [
            {
              part: 'Calculate the gain in gravitational potential energy of the cyclist and bicycle.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta E_{\\mathrm{p}} = mg\\Delta h = 65 \\times 9.8 \\times 180\\) (1); = **\\(1.1 \\times 10^{5}\\)~J** (1)']
            },
            {
              part: 'Calculate the average force along the road needed to provide this energy.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{1.15 \\times 10^{5}}{2400}\\) = **48~N** (1). Allow ecf from (a).'
            },
            {
              part: 'A second cyclist of the same mass takes a steeper path, 0.90~km long, to the same summit. Compare the gain in gravitational potential energy and the average force needed with your answers to (a) and (b). Ignore resistive forces.',
              marks: 3, lines: 5,
              scheme: ['The gain in potential energy is the same: it depends only on the change in height (1)', 'The path is shorter, so the force is larger (1)', 'Larger by a factor of \\(\\dfrac{2.4}{0.90}\\), about 130~N (1)']
            },
            {
              part: 'A student uses \\(\\Delta E_{\\mathrm{p}} = mg\\Delta h\\) to find the gain in gravitational potential energy of a satellite raised from the ground to a height of 400~km. Explain why this gives an answer that is too large.',
              marks: 2, lines: 4,
              scheme: ['The equation assumes \\(g\\) is constant, which is only true close to the surface (1)', '\\(g\\) decreases with height, so the real gain is less than \\(mg\\Delta h\\) with the surface value (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student hangs loads from a spring and measures its extension. The graph shows the results, with a line of best fit.',
          body: [
            {
              figure: 'graph', size: [120, 50],
              x: { min: 0, max: 0.10, major: 0.02, minor: 4, label: 'Extension / m', decimals: 2 },
              y: { min: 0, max: 5, major: 1, minor: 5, label: 'Force / N', decimals: 0 },
              points: [[0.021, 1], [0.039, 2], [0.061, 3], [0.080, 4], [0.099, 5]],
              line: [[0, 0], [0.1, 5]]
            },
            {
              part: 'Determine the spring constant of the spring.',
              marks: 2, lines: 2,
              scheme: ['Gradient of the line, \\(\\dfrac{5.0}{0.100}\\) (1); \\(k\\) = **50~N~m^{-1}** (1)']
            },
            {
              part: 'Calculate the elastic potential energy stored when the force on the spring is 4.0~N.',
              marks: 2, lines: 2,
              scheme: ['Extension 0.080~m (1); \\(E_{\\mathrm{H}} = \\tfrac{1}{2}k(\\Delta x)^{2} = \\tfrac{1}{2} \\times 50 \\times 0.080^{2}\\) = **0.16~J** (1)', 'Or: the area of the triangle, \\(\\tfrac{1}{2} \\times 4.0 \\times 0.080\\)']
            },
            {
              part: 'Another student calculates the energy stored as \\(4.0 \\times 0.080\\) = 0.32~J. Explain why this is wrong.',
              marks: 2, lines: 3,
              scheme: ['The force is not 4.0~N throughout: it rises from zero to 4.0~N as the spring stretches (1)', 'The average force is half the final force; \\(4.0 \\times 0.080\\) is the rectangle, not the triangle, under the graph (1)']
            },
            {
              part: 'Calculate the work done in stretching the spring from an extension of 0.040~m to 0.080~m.',
              marks: 2, lines: 3,
              scheme: ['\\(\\tfrac{1}{2}k(0.080^{2} - 0.040^{2}) = \\tfrac{1}{2} \\times 50 \\times (0.0064 - 0.0016)\\) (1); = **0.12~J** (1). Allow ecf from (a).']
            }
          ]
        },
        'break',
        {
          text: 'A block of mass 2.0~kg slides at 3.0~m~s^{-1} along a smooth horizontal surface toward a spring of spring constant 800~N~m^{-1}. It compresses the spring and comes to rest for an instant.',
          body: [
            {
              part: 'Calculate the kinetic energy of the block before it reaches the spring.',
              marks: 1, lines: 2,
              scheme: '\\(E_{\\mathrm{k}} = \\tfrac{1}{2}mv^{2} = \\tfrac{1}{2} \\times 2.0 \\times 3.0^{2}\\) = **9.0~J** (1)'
            },
            {
              part: 'Determine the greatest compression of the spring.',
              marks: 2, lines: 3,
              scheme: ['All the kinetic energy is stored: \\(\\tfrac{1}{2}k(\\Delta x)^{2} = 9.0\\) (1)', '\\(\\Delta x = \\sqrt{\\dfrac{2 \\times 9.0}{800}}\\) = **0.15~m** (1). Allow ecf from (a).']
            },
            {
              part: 'Calculate the greatest force exerted by the spring on the block.',
              marks: 1, lines: 2,
              scheme: '\\(F = k\\Delta x = 800 \\times 0.15\\) = **120~N** (1). Allow ecf from (b).'
            },
            {
              part: 'Sketch a graph to show how the kinetic energy of the block varies with the compression of the spring, from zero to the greatest compression. Mark the values where the graph meets the axes.',
              marks: 2, box: { height: 44 },
              scheme: ['Starts at 9.0~J at zero compression and reaches zero at 0.15~m (1)', 'A curve that starts flat and gets steeper, \\(E_{\\mathrm{k}} = 9.0 - 400(\\Delta x)^{2}\\) (1)']
            },
            {
              part: 'The block approaches the spring at 6.0~m~s^{-1} instead. State and explain the greatest compression now.',
              marks: 2, lines: 3,
              scheme: ['The kinetic energy is four times as large, so \\((\\Delta x)^{2}\\) is four times as large (1)', '\\(\\Delta x\\) doubles, to **0.30~m** (1)']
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
          text: 'A rock climber of mass 70~kg falls. The climber falls freely through 6.0~m before the rope becomes taut. The rope then stretches until the climber stops for an instant. Model the rope as a spring of spring constant \\(4.0 \\times 10^{3}\\)~N~m^{-1}, and ignore air resistance.',
          body: [
            {
              part: 'Show that the greatest extension \\(x\\) of the rope satisfies \\(\\tfrac{1}{2}kx^{2} = mg(6.0 + x)\\).',
              marks: 2, lines: 3,
              scheme: ['The climber starts and ends at rest, so the gravitational potential energy lost equals the elastic energy stored (1)', 'The climber falls 6.0~m plus the extension \\(x\\) while the rope stretches, so \\(mg(6.0 + x) = \\tfrac{1}{2}kx^{2}\\) (1)']
            },
            {
              part: 'Determine the greatest extension of the rope.',
              marks: 3, lines: 5,
              scheme: ['\\(2000x^{2} - 686x - 4116 = 0\\) (1)', '\\(x = \\dfrac{686 + \\sqrt{686^{2} + 4 \\times 2000 \\times 4116}}{2 \\times 2000}\\) (1); = **1.6~m** (1)']
            },
            {
              part: 'Calculate the greatest force of the rope on the climber, as a multiple of the climber’s weight.',
              marks: 2, lines: 3,
              scheme: ['\\(F = kx = 4000 \\times 1.62\\) = 6.5~kN (1)', '\\(\\dfrac{6470}{70 \\times 9.8}\\) = **9.4** times the weight (1). Allow ecf from (b).']
            },
            {
              part: 'A rope of the same kind but twice the length has half the spring constant. A climber on such a rope falls freely through the same 6.0~m. Determine the greatest force of the rope now, and explain why a longer rope is safer.',
              marks: 3, lines: 5,
              scheme: ['\\(1000x^{2} - 686x - 4116 = 0\\), \\(x\\) = 2.4~m (1)', '\\(F = 2000 \\times 2.4\\) = **\\(4.8 \\times 10^{3}\\)~N**, about 7 times the weight (1)', 'The rope stops the climber over a longer distance, so a smaller force does the same work (1)']
            }
          ]
        },
        'break',
        {
          text: 'A block of mass 2.5~kg rests on a smooth horizontal table. A light string runs from the block over a small frictionless pulley 0.60~m above point P on the table. The block starts 0.80~m from P. A constant force of 20~N pulls on the free end of the string, and the block moves toward P.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="72mm" height="40.9mm" viewBox="0 0 88 50"><line x1="4" y1="40" x2="84" y2="40" stroke="#1b1b1b" stroke-width="0.4"/><line x1="60" y1="2" x2="60" y2="8" stroke="#1b1b1b" stroke-width="0.4"/><line x1="54" y1="2" x2="66" y2="2" stroke="#1b1b1b" stroke-width="0.5"/><circle cx="60" cy="10" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><rect x="15" y="34" width="10" height="6" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.3"/><line x1="25" y1="37" x2="58.66" y2="8.26" stroke="#1b1b1b" stroke-width="0.3"/><line x1="62.2" y1="10" x2="62.2" y2="22" stroke="#1b1b1b" stroke-width="0.3"/><line x1="62.20" y1="22.00" x2="62.20" y2="28.50" stroke="#1b1b1b" stroke-width="0.35"/><polygon points="62.20,30.00 63.10,27.80 61.30,27.80" fill="#1b1b1b"/><text x="64.5" y="28.5" font-size="4.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">20 N</text><line x1="60" y1="12.2" x2="60" y2="40" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.2 1"/><text x="58.5" y="27.0" font-size="4.2" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.60 m</text><text x="56.8" y="38.6" font-size="4.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><line x1="20" y1="43" x2="60" y2="43" stroke="#1b1b1b" stroke-width="0.25"/><line x1="20" y1="41.5" x2="20" y2="44.5" stroke="#1b1b1b" stroke-width="0.25"/><line x1="60" y1="41.5" x2="60" y2="44.5" stroke="#1b1b1b" stroke-width="0.25"/><text x="40.0" y="47.5" font-size="4.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.80 m</text></svg>' },
            {
              part: 'A student calculates the work done on the block as \\(20 \\times 0.80 \\times \\cos\\theta\\), where \\(\\theta\\) is the angle between the string and the table at the start. Explain why this is wrong.',
              marks: 2, lines: 2,
              scheme: ['\\(W = Fs\\cos\\theta\\) is for a constant force, but the direction of the string changes as the block moves (1)', 'The angle \\(\\theta\\) grows, so the component along the table falls; the work is the area under a varying force–displacement graph (1)']
            },
            {
              part: 'Show that the work done on the block by the string, as the block moves from its starting point to P, is 8.0~J.',
              marks: 2, lines: 2,
              scheme: ['The string and pulley transfer all the work done at the free end: 20~N times the length of string pulled through (1)', 'The string from pulley to block shortens from \\(\\sqrt{0.60^{2} + 0.80^{2}}\\) = 1.00~m to 0.60~m: \\(W = 20 \\times 0.40\\) = 8.0~J (1)']
            },
            {
              part: 'Determine the speed of the block when it reaches P.',
              marks: 2, lines: 2,
              scheme: ['Smooth table, so 8.0~J = \\(\\tfrac{1}{2}mv^{2}\\) (1); \\(v = \\sqrt{\\dfrac{2 \\times 8.0}{2.5}}\\) = **2.5~m~s^{-1}** (1)']
            },
            {
              part: 'Show that the block stays on the table all the way to P, and explain why the method of (c) would fail for a block of mass 1.5~kg.',
              marks: 3, lines: 3,
              scheme: ['The upward component of the tension is greatest at P, where the string is vertical: 20~N (1)', 'The weight is \\(2.5 \\times 9.8\\) = 24.5~N, more than 20~N, so the normal force never falls to zero (1)', 'The 1.5~kg block weighs 14.7~N: it would be lifted off the table before reaching P, so the model of sliding on the table fails (1)']
            }
          ]
        }
      ]
    }
  ]
});
