// A.4 deck slides 17–35 (Parts 3 and 4, HL only): moment of inertia, Newton’s second law for rotation, a falling
// mass turning a wheel, angular momentum and its conservation, coupled bodies, angular impulse, rotational kinetic
// energy and rolling without slipping. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Moment of inertia and angular momentum',
  file: 'A.4 - Moment of Inertia and Angular Momentum',
  footer: 'Moment of Inertia and Angular Momentum, DP Physics: HL Practice',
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
          text: 'What is the unit of moment of inertia?',
          options: ['kg~m^{2}', 'kg~m^{-2}', 'kg~m^{2}~s^{-1}', 'N~m'],
          columns: 2,
          answer: 'A',
          scheme: '\\(I = \\Sigma mr^{2}\\): mass times distance squared.'
        },
        {
          text: 'Two small masses of 0.50~kg are fixed to a light rod, each 0.40~m from an axis through the center of the rod. What is the moment of inertia of the masses about this axis?',
          options: ['0.080~kg~m^{2}', '0.16~kg~m^{2}', '0.32~kg~m^{2}', '0.40~kg~m^{2}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(I = \\Sigma mr^{2} = 2 \\times 0.50 \\times 0.40^{2}\\) = 0.16~kg~m^{2}.'
        },
        {
          text: 'Which change does not change the moment of inertia of a rigid body?',
          options: [
            'turning it about a different axis',
            'moving some of its mass farther from the axis',
            'adding a small mass to its edge',
            'making it rotate faster'
          ],
          answer: 'D',
          scheme: '\\(I\\) depends only on the masses and their distances from the axis.'
        },
        {
          text: 'A motor exerts a torque of 6.0~N~m on a wheel of moment of inertia 0.80~kg~m^{2}. A frictional torque of 2.0~N~m opposes the motion. What is the angular acceleration of the wheel?',
          options: ['2.5~rad~s^{-2}', '5.0~rad~s^{-2}', '7.5~rad~s^{-2}', '10~rad~s^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\tau = I\\alpha\\) with the resultant torque: \\(\\alpha = \\dfrac{6.0 - 2.0}{0.80}\\) = 5.0~rad~s^{-2}.'
        },
        'break',
        {
          text: 'A solid disk of mass 2.0~kg and radius 0.20~m turns freely about its axis. Its moment of inertia is \\(\\tfrac{1}{2}MR^{2}\\). A force of 4.0~N acts along its rim, along the tangent. What is its angular acceleration?',
          options: ['5.0~rad~s^{-2}', '10~rad~s^{-2}', '20~rad~s^{-2}', '40~rad~s^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(I = \\tfrac{1}{2} \\times 2.0 \\times 0.20^{2}\\) = 0.040~kg~m^{2}; \\(\\tau = 4.0 \\times 0.20\\) = 0.80~N~m; \\(\\alpha = \\dfrac{0.80}{0.040}\\) = 20~rad~s^{-2}.'
        },
        {
          text: 'A hoop, moment of inertia \\(MR^{2}\\), and a solid disk, moment of inertia \\(\\tfrac{1}{2}MR^{2}\\), have the same mass and radius. The same torque acts on each. What is \\(\\dfrac{\\text{angular acceleration of the disk}}{\\text{angular acceleration of the hoop}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '1', '2'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\alpha = \\dfrac{\\tau}{I}\\): half the moment of inertia, twice the angular acceleration.'
        },
        {
          text: 'Which unit is equivalent to the unit of angular momentum?',
          options: ['N~m~s^{-1}', 'J~s^{-1}', 'N~m~s', 'kg~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta L = \\tau\\Delta t\\): N~m~s = kg~m^{2}~s^{-1}.'
        },
        {
          text: 'A flywheel of moment of inertia 2.5~kg~m^{2} rotates at 40~rad~s^{-1}. What is its angular momentum?',
          options: ['16~kg~m^{2}~s^{-1}', '100~kg~m^{2}~s^{-1}', '2000~kg~m^{2}~s^{-1}', '4000~kg~m^{2}~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(L = I\\omega = 2.5 \\times 40\\) = 100~kg~m^{2}~s^{-1}.'
        },
        {
          text: 'The core of a star, modeled as a uniform sphere, collapses to \\(\\frac{1}{100}\\) of its radius with no loss of mass and no external torque. By what factor does its angular velocity increase?',
          options: ['\\(10^{-4}\\)', '\\(10^{2}\\)', '\\(10^{4}\\)', '\\(10^{6}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(I \\propto R^{2}\\) falls by \\(10^{4}\\); \\(L = I\\omega\\) is conserved, so \\(\\omega\\) rises by \\(10^{4}\\).'
        },
        'break',
        {
          text: 'A merry-go-round turns freely. A child standing beside it steps straight onto its edge without pushing it round. What happens?',
          options: [
            'The angular momentum and the angular velocity both stay the same.',
            'The angular momentum increases and the angular velocity stays the same.',
            'The angular momentum decreases and the angular velocity decreases.',
            'The angular momentum stays the same and the angular velocity decreases.'
          ],
          answer: 'D',
          scheme: 'No external torque, so \\(L\\) is conserved; \\(I\\) increases, so \\(\\omega\\) decreases.'
        },
        {
          text: 'A turntable of moment of inertia 0.012~kg~m^{2} rotates freely at 3.5~rad~s^{-1}. A small lump of clay of mass 0.20~kg is dropped onto it and sticks 0.10~m from the axis. What is the new angular velocity?',
          options: ['2.6~rad~s^{-1}', '3.0~rad~s^{-1}', '3.5~rad~s^{-1}', '4.1~rad~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Clay adds \\(mr^{2} = 0.20 \\times 0.10^{2}\\) = 0.0020~kg~m^{2}; \\(\\omega = \\dfrac{0.012 \\times 3.5}{0.014}\\) = 3.0~rad~s^{-1}.'
        },
        {
          text: 'The torque on a wheel of moment of inertia 3.0~kg~m^{2} rises uniformly from zero to 6.0~N~m in 4.0~s. The wheel starts from rest. What is its angular velocity at 4.0~s?',
          options: ['2.0~rad~s^{-1}', '4.0~rad~s^{-1}', '8.0~rad~s^{-1}', '12~rad~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta L\\) = area under the torque–time graph = \\(\\tfrac{1}{2} \\times 6.0 \\times 4.0\\) = 12~kg~m^{2}~s^{-1}; \\(\\omega = \\dfrac{12}{3.0}\\) = 4.0~rad~s^{-1}.'
        },
        {
          text: 'A wheel has an angular momentum of 30~kg~m^{2}~s^{-1}. A constant braking torque of 5.0~N~m acts on it. How long does the wheel take to stop?',
          options: ['6.0~s', '12~s', '25~s', '150~s'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\Delta L = \\tau\\Delta t\\): \\(\\Delta t = \\dfrac{30}{5.0}\\) = 6.0~s.'
        },
        {
          text: 'A wheel of moment of inertia 0.40~kg~m^{2} rotates at 10~rad~s^{-1}. What is its rotational kinetic energy?',
          options: ['20~J', '40~J', '200~J', '400~J'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E_{\\mathrm{k}} = \\tfrac{1}{2}I\\omega^{2} = \\tfrac{1}{2} \\times 10^{2} \\times 0.40\\) = 20~J.'
        },
        'break',
        {
          text: 'Two wheels A and B have the same angular momentum. The moment of inertia of B is twice that of A. What is \\(\\dfrac{\\text{rotational kinetic energy of A}}{\\text{rotational kinetic energy of B}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E_{\\mathrm{k}} = \\dfrac{L^{2}}{2I}\\): half the moment of inertia, twice the energy.'
        },
        {
          text: 'A wheel rolls without slipping along level ground. Its center moves at speed \\(v\\). What are the speeds of the top of the wheel and of the point touching the ground?',
          optionHead: ['Top', 'Touching the ground'],
          options: [
            ['\\(v\\)', '\\(v\\)'],
            ['\\(2v\\)', '\\(v\\)'],
            ['\\(v\\)', '0'],
            ['\\(2v\\)', '0']
          ],
          answer: 'D',
          scheme: 'Top: \\(v + \\omega r = 2v\\); bottom: \\(v - \\omega r = 0\\).'
        },
        {
          text: 'A solid sphere, moment of inertia \\(\\tfrac{2}{5}mr^{2}\\), rolls without slipping. What fraction of its total kinetic energy is rotational?',
          options: ['\\(\\dfrac{2}{7}\\)', '\\(\\dfrac{2}{5}\\)', '\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{5}{7}\\)'],
          columns: 2,
          answer: 'A',
          scheme: 'With \\(\\omega = \\frac{v}{r}\\), rotational \\(\\tfrac{1}{5}mv^{2}\\) out of \\(\\tfrac{1}{2}mv^{2} + \\tfrac{1}{5}mv^{2} = \\tfrac{7}{10}mv^{2}\\): \\(\\dfrac{2}{7}\\).'
        },
        {
          text: 'A solid sphere, moment of inertia \\(\\tfrac{2}{5}mr^{2}\\), rolls without slipping from rest down a slope of vertical height \\(h\\). What is its speed at the bottom?',
          options: ['\\(\\sqrt{gh}\\)', '\\(\\sqrt{\\dfrac{4gh}{3}}\\)', '\\(\\sqrt{\\dfrac{10gh}{7}}\\)', '\\(\\sqrt{2gh}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(mgh = \\tfrac{1}{2}mv^{2} + \\tfrac{1}{5}mv^{2} = \\tfrac{7}{10}mv^{2}\\), so \\(v = \\sqrt{\\dfrac{10gh}{7}}\\).'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A spinner is made from a uniform rod of mass 0.40~kg and length 0.60~m, turning about a vertical axis through its center. Two small masses of 0.30~kg can slide along the rod, one on each side. The moment of inertia of the rod alone is \\(\\tfrac{1}{12}ML^{2}\\).',
          body: [
            {
              part: 'The masses are each 0.20~m from the axis. Show that the moment of inertia of the spinner is 0.036~kg~m^{2}.',
              marks: 2, lines: 3,
              scheme: ['Rod: \\(\\tfrac{1}{12} \\times 0.40 \\times 0.60^{2}\\) = 0.012~kg~m^{2} (1)', 'Masses: \\(\\Sigma mr^{2} = 2 \\times 0.30 \\times 0.20^{2}\\) = 0.024~kg~m^{2}; total 0.036~kg~m^{2} (1)']
            },
            {
              part: 'A constant resultant torque of 0.18~N~m acts on the spinner, from rest. Calculate the time it takes to reach 20~rad~s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(\\tau = I\\alpha\\): \\(\\alpha = \\dfrac{0.18}{0.036}\\) = 5.0~rad~s^{-2} (1)', '\\(\\omega_{\\mathrm{f}} = \\omega_{\\mathrm{i}} + \\alpha t\\): \\(t = \\dfrac{20}{5.0}\\) = **4.0~s** (1)']
            },
            {
              part: 'The masses are moved in to 0.10~m from the axis. Determine the new angular acceleration for the same torque.',
              marks: 2, lines: 3,
              scheme: ['\\(I = 0.012 + 2 \\times 0.30 \\times 0.10^{2}\\) = 0.018~kg~m^{2} (1)', '\\(\\alpha = \\dfrac{0.18}{0.018}\\) = **10~rad~s^{-2}** (1)']
            },
            {
              part: 'Moving the masses to half the distance makes their moment of inertia four times smaller. Explain why the distance counts twice.',
              marks: 2, lines: 4,
              scheme: ['For a given \\(\\alpha\\), a mass farther out needs a larger tangential acceleration, \\(a = \\alpha r\\), so a larger force (1)', 'And a force at that mass has its torque multiplied by \\(r\\) as well, so the torque needed grows as \\(r^{2}\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student measures the moment of inertia of a flywheel. A string is wound round its axle, of radius 0.025~m, and carries a mass of 0.200~kg. The mass is released from rest and falls 0.800~m as the string unwinds. The student times the fall five times. Friction at the axle is negligible.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="58mm" height="40mm" viewBox="0 0 58 40"><rect x="2" y="2" width="4" height="20" fill="#e9e9e9" stroke="#1b1b1b" stroke-width="0.3"/><line x1="6" y1="12" x2="22" y2="12" stroke="#1b1b1b" stroke-width="0.8"/><ellipse cx="22" cy="12" rx="3" ry="9" fill="#e9e9e9" stroke="#1b1b1b" stroke-width="0.35"/><rect x="8" y="10" width="8" height="4" fill="#fff" stroke="#1b1b1b" stroke-width="0.3"/><line x1="12" y1="14" x2="12" y2="32" stroke="#1b1b1b" stroke-width="0.3"/><rect x="9.5" y="32" width="5" height="5" fill="#1b1b1b"/><text x="28" y="13" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">flywheel</text><text x="7.2" y="9.2" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">axle</text><text x="17" y="36" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0.200 kg</text></svg>' },
            { table: { head: ['Trial', '1', '2', '3', '4', '5'], rows: [['Fall time / s', '2.21', '2.25', '2.19', '2.27', '2.23']] } },
            {
              part: 'Determine the mean fall time and its absolute uncertainty.',
              marks: 2, lines: 2,
              scheme: 'Mean **2.23~s** (1); uncertainty half the range, \\(\\dfrac{2.27 - 2.19}{2}\\) = **±0.04~s** (1)'
            },
            {
              part: 'Calculate the acceleration of the falling mass.',
              marks: 2, lines: 2,
              scheme: '\\(s = ut + \\tfrac{1}{2}at^{2}\\) with \\(u = 0\\): \\(a = \\dfrac{2 \\times 0.800}{2.23^{2}}\\) (1); = **0.322~m~s^{-2}** (1)'
            },
            {
              part: 'Determine the moment of inertia of the flywheel.',
              marks: 3, lines: 5,
              scheme: ['Mass: \\(mg - T = ma\\), so \\(T = 0.200 \\times (9.8 - 0.322)\\) = 1.90~N (1)', 'Flywheel: \\(\\tau = Tr = 1.90 \\times 0.025\\) = 0.0474~N~m and \\(\\alpha = \\dfrac{a}{r} = \\dfrac{0.322}{0.025}\\) = 12.9~rad~s^{-2} (1)', '\\(I = \\dfrac{\\tau}{\\alpha}\\) = **\\(3.7 \\times 10^{-3}\\)~kg~m^{2}** (1) Allow ecf.']
            },
            {
              part: 'Calculate the percentage uncertainty in the acceleration.',
              marks: 1, lines: 2,
              scheme: '\\(2 \\times \\dfrac{0.04}{2.23} \\times 100\\) = **3.6%** (accept 4%) (1); the uncertainty in the distance is negligible'
            }
          ]
        },
        'break',
        {
          text: 'A student applies different torques \\(\\tau\\) to a wheel and measures its angular acceleration \\(\\alpha\\) each time. A constant frictional torque \\(\\tau_{\\mathrm{f}}\\) acts in the bearings.',
          body: [
            { table: { head: ['\\(\\tau\\) / N~m', '0.10', '0.20', '0.30', '0.40', '0.50'], rows: [['\\(\\alpha\\) / rad~s^{-2}', '1.3', '3.1', '5.3', '7.1', '9.2']] } },
            {
              figure: 'graph', size: [110, 48],
              x: { min: 0, max: 0.6, major: 0.1, minor: 5, label: '*τ* / N~m', decimals: 1 },
              y: { min: 0, max: 10, major: 2, minor: 4, label: '*α* / rad~s^{-2}', decimals: 0 }
            },
            {
              part: 'Plot the data on the grid and draw the line of best fit.',
              marks: 2,
              scheme: ['Points plotted correctly (1)', 'Straight line of best fit, crossing the \\(\\tau\\) axis near 0.04~N~m (1)']
            },
            {
              part: 'Show that \\(\\alpha = \\dfrac{\\tau - \\tau_{\\mathrm{f}}}{I}\\), and explain why the line does not pass through the origin.',
              marks: 2, lines: 3,
              scheme: ['The resultant torque is \\(\\tau - \\tau_{\\mathrm{f}}\\), and \\(\\tau - \\tau_{\\mathrm{f}} = I\\alpha\\) (1)', 'The wheel does not accelerate until the applied torque exceeds the frictional torque (1)']
            },
            {
              part: 'Determine the moment of inertia of the wheel.',
              marks: 2, lines: 3,
              scheme: ['Gradient \\(= \\dfrac{1}{I}\\), about 20~rad~s^{-2}~N^{-1}~m^{-1} (1)', '\\(I\\) = **0.050~kg~m^{2}** (1)']
            },
            {
              part: 'Determine the frictional torque.',
              marks: 1, lines: 2,
              scheme: 'Intercept on the \\(\\tau\\) axis: **0.04~N~m** (accept 0.035 to 0.045) (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A diver leaves a high board turning at 2.0~rad~s^{-1} in a straight position, with a moment of inertia of 15~kg~m^{2} about the axis of rotation. In the air the diver pulls into a tuck, with a moment of inertia of 3.75~kg~m^{2}.',
          body: [
            {
              part: 'Explain why the angular momentum of the diver is constant in the air.',
              marks: 2, lines: 3,
              scheme: ['The only external force is the weight, which acts at the center of mass (1)', 'So it has no torque about the center of mass; with no resultant external torque, \\(L\\) is conserved (1)']
            },
            {
              part: 'Calculate the angular velocity of the diver in the tuck.',
              marks: 2, lines: 3,
              scheme: ['\\(L = I\\omega\\): \\(I_{1}\\omega_{1} = I_{2}\\omega_{2}\\) (1)', '\\(\\omega_{2} = \\dfrac{15 \\times 2.0}{3.75}\\) = **8.0~rad~s^{-1}** (1)']
            },
            {
              part: 'The diver stays in the tuck for 0.90~s. Determine the number of somersaults made in that time.',
              marks: 2, lines: 2,
              scheme: '\\(\\Delta\\theta = 8.0 \\times 0.90\\) = 7.2~rad (1); \\(\\dfrac{7.2}{2\\pi}\\) = **1.1 somersaults** (1) Allow ecf.'
            },
            {
              part: 'Calculate the increase in rotational kinetic energy of the diver, and state where the energy comes from.',
              marks: 3, lines: 4,
              scheme: ['\\(E_{\\mathrm{k}} = \\tfrac{1}{2}I\\omega^{2}\\): before \\(\\tfrac{1}{2} \\times 15 \\times 2.0^{2}\\) = 30~J, after \\(\\tfrac{1}{2} \\times 3.75 \\times 8.0^{2}\\) = 120~J (1)', 'Increase **90~J** (1)', 'Work done by the diver’s muscles pulling the body inward (1) Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A playground merry-go-round is a uniform disk of mass 180~kg and radius 1.5~m, with moment of inertia \\(\\tfrac{1}{2}MR^{2}\\). It is at rest. A child of mass 30~kg runs at 4.0~m~s^{-1} along a tangent to its edge and jumps on at the edge. Treat the child as a point mass.',
          body: [
            {
              part: 'Show that the angular momentum of the child about the axis, just before landing, is 180~kg~m^{2}~s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(I = mR^{2} = 30 \\times 1.5^{2}\\) = 67.5~kg~m^{2} and \\(\\omega = \\dfrac{v}{R} = \\dfrac{4.0}{1.5}\\) = 2.67~rad~s^{-1} (1)', '\\(L = I\\omega = 67.5 \\times 2.67\\) = 180~kg~m^{2}~s^{-1} (1)']
            },
            {
              part: 'Determine the angular velocity of the merry-go-round with the child on it.',
              marks: 2, lines: 3,
              scheme: ['Total \\(I = \\tfrac{1}{2} \\times 180 \\times 1.5^{2} + 67.5\\) = 270~kg~m^{2} (1)', '\\(\\omega = \\dfrac{180}{270}\\) = **0.67~rad~s^{-1}** (1)']
            },
            {
              part: 'Determine the fraction of the child’s kinetic energy that is transferred to thermal energy and sound.',
              marks: 2, lines: 3,
              scheme: ['Before \\(\\tfrac{1}{2} \\times 30 \\times 4.0^{2}\\) = 240~J; after \\(\\tfrac{1}{2} \\times 270 \\times 0.667^{2}\\) = 60~J (1)', '\\(\\dfrac{180}{240}\\) = **0.75** (1) Allow ecf.']
            },
            {
              part: 'The child then walks to the center. Calculate the new angular velocity.',
              marks: 2, lines: 2,
              scheme: ['At the center the child adds almost nothing to \\(I\\): \\(I\\) = 202.5~kg~m^{2} (1)', '\\(\\omega = \\dfrac{180}{202.5}\\) = **0.89~rad~s^{-1}** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A motor starts a grinding wheel of moment of inertia 0.040~kg~m^{2} from rest. The graph shows how the torque of the motor varies with time. Friction is negligible while the motor runs.',
          body: [
            {
              figure: 'graph', size: [110, 44],
              x: { min: 0, max: 3, major: 0.5, minor: 5, label: '*t* / s', decimals: 1 },
              y: { min: 0, max: 0.8, major: 0.2, minor: 4, label: 'Torque / N~m', decimals: 1 },
              path: [[0, 0], [0.5, 0.6], [2.0, 0.6], [2.5, 0], [3.0, 0]]
            },
            {
              part: 'State what the area under the graph represents.',
              marks: 1, lines: 1,
              scheme: 'The change in angular momentum, the angular impulse (1)'
            },
            {
              part: 'Determine the angular velocity of the wheel at 2.5~s.',
              marks: 3, lines: 4,
              scheme: ['Area \\(= \\tfrac{1}{2} \\times 0.5 \\times 0.60 + 1.5 \\times 0.60 + \\tfrac{1}{2} \\times 0.5 \\times 0.60\\) (1)', '\\(\\Delta L\\) = 1.2~kg~m^{2}~s^{-1} (1)', '\\(\\omega = \\dfrac{\\Delta L}{I} = \\dfrac{1.2}{0.040}\\) = **30~rad~s^{-1}** (1)']
            },
            {
              part: 'Explain why \\(\\tau = I\\alpha\\) with one value of \\(\\alpha\\) cannot be used for the whole 2.5~s.',
              marks: 1, lines: 2,
              scheme: 'The torque changes, so the angular acceleration is not constant (1)'
            },
            {
              part: 'The motor is switched off and a frictional torque of 0.050~N~m slows the wheel. Calculate the time it takes to stop.',
              marks: 2, lines: 2,
              scheme: '\\(\\Delta L = \\tau\\Delta t\\) (1); \\(\\Delta t = \\dfrac{1.2}{0.050}\\) = **24~s** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'A flywheel stores energy in an electric bus. It is a solid cylinder of mass 120~kg and radius 0.40~m, with moment of inertia \\(\\tfrac{1}{2}MR^{2}\\). It spins at 1200~rad~s^{-1} when fully charged.',
          body: [
            {
              part: 'Calculate the moment of inertia of the flywheel.',
              marks: 1, lines: 2,
              scheme: '\\(I = \\tfrac{1}{2} \\times 120 \\times 0.40^{2}\\) = **9.6~kg~m^{2}** (1)'
            },
            {
              part: 'Show that the energy stored is about 7~MJ.',
              marks: 2, lines: 2,
              scheme: '\\(E_{\\mathrm{k}} = \\tfrac{1}{2}I\\omega^{2} = \\tfrac{1}{2} \\times 9.6 \\times 1200^{2}\\) (1); = \\(6.9 \\times 10^{6}\\)~J (1)'
            },
            {
              part: 'The flywheel delivers a power of 50~kW to the bus for 60~s. Determine its angular velocity at the end of this time.',
              marks: 3, lines: 4,
              scheme: ['Energy delivered \\((5.0 \\times 10^{4}) \\times 60\\) = \\(3.0 \\times 10^{6}\\)~J; remaining \\(3.9 \\times 10^{6}\\)~J (1)', '\\(\\omega = \\sqrt{\\dfrac{2E_{\\mathrm{k}}}{I}} = \\sqrt{\\dfrac{2 \\times (3.9 \\times 10^{6})}{9.6}}\\) (1); = **900~rad~s^{-1}** (1) Allow ecf.']
            },
            {
              part: 'A designer replaces the cylinder with a ring of the same mass and outer radius. Explain why the ring stores more energy at the same angular velocity.',
              marks: 2, lines: 3,
              scheme: ['More of the mass is far from the axis, so \\(I\\) is larger (1)', '\\(E_{\\mathrm{k}} = \\tfrac{1}{2}I\\omega^{2}\\) is larger at the same \\(\\omega\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A solid cylinder of mass 2.0~kg and radius 0.050~m, moment of inertia \\(\\tfrac{1}{2}mr^{2}\\), rolls without slipping from rest down a ramp of vertical height 0.45~m.',
          body: [
            {
              part: 'Show that the speed of the cylinder at the bottom of the ramp is about 2.4~m~s^{-1}.',
              marks: 3, lines: 4,
              scheme: ['\\(mgh = \\tfrac{1}{2}mv^{2} + \\tfrac{1}{2}I\\omega^{2}\\) with \\(\\omega = \\frac{v}{r}\\) (1)', '\\(\\tfrac{1}{2}I\\omega^{2} = \\tfrac{1}{4}mv^{2}\\), so \\(gh = \\tfrac{3}{4}v^{2}\\) (1)', '\\(v = \\sqrt{\\dfrac{4 \\times 9.8 \\times 0.45}{3}}\\) = 2.4~m~s^{-1} (1)']
            },
            {
              part: 'Calculate the angular velocity of the cylinder at the bottom.',
              marks: 1, lines: 2,
              scheme: '\\(\\omega = \\dfrac{v}{r} = \\dfrac{2.42}{0.050}\\) = **48~rad~s^{-1}** (1)'
            },
            {
              part: 'Calculate the rotational kinetic energy of the cylinder at the bottom.',
              marks: 2, lines: 2,
              scheme: '\\(I = \\tfrac{1}{2} \\times 2.0 \\times 0.050^{2}\\) = 0.0025~kg~m^{2} (1); \\(\\tfrac{1}{2} \\times 0.0025 \\times 48.5^{2}\\) = **2.9~J** (1)'
            },
            {
              part: 'The ramp is at 30° to the horizontal. Determine the time the cylinder takes to roll down it.',
              marks: 3, lines: 4,
              scheme: ['Length of the ramp \\(\\dfrac{0.45}{\\sin 30^{\\circ}}\\) = 0.90~m (1)', '\\(v^{2} - u^{2} = 2as\\): \\(a = \\dfrac{2.42^{2}}{2 \\times 0.90}\\) = 3.3~m~s^{-2} (1)', '\\(v = u + at\\): \\(t = \\dfrac{2.42}{3.27}\\) = **0.74~s** (1). Allow ecf.']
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
          text: 'A yo-yo of mass 0.060~kg is two disks of radius 0.030~m joined by a thin axle of radius 0.0050~m. Its moment of inertia is that of a solid disk, \\(\\tfrac{1}{2}MR^{2}\\), with \\(R\\) = 0.030~m. A string wound round the axle is held fixed at its top end, and the yo-yo is released from rest. The string unwinds without slipping.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="28mm" height="23.8mm" viewBox="0 0 40 34"><line x1="4" y1="2" x2="30" y2="2" stroke="#1b1b1b" stroke-width="0.6"/><line x1="17" y1="2" x2="17" y2="20" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="20" cy="20" r="11" fill="#e9e9e9" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="20" cy="20" r="3" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="20" cy="20" r="0.6" fill="#1b1b1b"/><text x="33" y="22" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">R</text><line x1="20" y1="20" x2="30.4" y2="23.5" stroke="#666" stroke-width="0.25"/></svg>' },
            { eq: '\\(a = \\dfrac{g}{1 + \\dfrac{I}{mr^{2}}}\\)' },
            {
              part: 'Show that the acceleration of the yo-yo is given by the equation above, where \\(r\\) is the radius of the axle and \\(I\\) the moment of inertia of the yo-yo.',
              marks: 3, lines: 4,
              scheme: ['Linear: \\(mg - T = ma\\) (1)', 'Rotation about the center: \\(Tr = I\\alpha\\), with \\(a = \\alpha r\\) since the string does not slip (1)', 'So \\(T = \\dfrac{Ia}{r^{2}}\\), and \\(mg = a\\left(m + \\dfrac{I}{r^{2}}\\right)\\), which rearranges to the result (1)']
            },
            {
              part: 'Calculate the acceleration of the yo-yo and the tension in the string.',
              marks: 2, lines: 2,
              scheme: ['\\(I = \\tfrac{1}{2} \\times 0.060 \\times 0.030^{2}\\) = \\(2.7 \\times 10^{-5}\\)~kg~m^{2}; \\(\\dfrac{I}{mr^{2}}\\) = 18, so \\(a = \\dfrac{9.8}{19}\\) = **0.52~m~s^{-2}** (1)', '\\(T = m(g - a) = 0.060 \\times (9.8 - 0.52)\\) = **0.56~N** (1)']
            },
            {
              part: 'The string is 0.80~m long. Determine the angular velocity of the yo-yo when it reaches the end of the string.',
              marks: 2, lines: 2,
              scheme: ['\\(v^{2} - u^{2} = 2as\\): \\(v = \\sqrt{2 \\times 0.516 \\times 0.80}\\) = 0.91~m~s^{-1} (1)', '\\(\\omega = \\dfrac{v}{r} = \\dfrac{0.91}{0.0050}\\) = **180~rad~s^{-1}** (1) Allow ecf.']
            },
            {
              part: 'Explain why a yo-yo with a thinner axle falls more slowly, even though its mass and moment of inertia are unchanged.',
              marks: 2, lines: 2,
              scheme: ['A smaller \\(r\\) means a larger \\(\\omega = \\frac{v}{r}\\) for each speed, so more of the energy goes into rotation (1)', '\\(\\dfrac{I}{mr^{2}}\\) is larger, so \\(a\\) is smaller; here \\(\\frac{18}{19}\\) of the energy is rotational (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a clutch, two flywheels turn on the same axis. Flywheel A, of moment of inertia 0.60~kg~m^{2}, spins at 50~rad~s^{-1}. Flywheel B, of moment of inertia 0.20~kg~m^{2}, is at rest. The clutch presses friction plates on the two flywheels together. While the plates slip, the friction between them exerts a constant torque of 4.0~N~m on each flywheel, in opposite senses, until they turn together. Ignore all other torques.',
          body: [
            {
              part: 'Determine the common angular velocity.',
              marks: 2, lines: 2,
              scheme: ['No external torque: \\(I_{\\mathrm{A}}\\omega_{\\mathrm{A}} = (I_{\\mathrm{A}} + I_{\\mathrm{B}})\\omega\\) (1)', '\\(\\omega = \\dfrac{0.60 \\times 50}{0.80}\\) = **37.5~rad~s^{-1}** (1)']
            },
            {
              part: 'Determine the time for which the plates slip.',
              marks: 2, lines: 3,
              scheme: ['B gains \\(\\Delta L = 0.20 \\times 37.5\\) = 7.5~kg~m^{2}~s^{-1} (1)', '\\(\\Delta t = \\dfrac{\\Delta L}{\\tau} = \\dfrac{7.5}{4.0}\\) = **1.9~s** (1). Or from A’s loss of 7.5~kg~m^{2}~s^{-1}. Allow ecf.']
            },
            {
              part: 'Calculate the energy transferred to thermal energy in the clutch.',
              marks: 2, lines: 2,
              scheme: ['Before \\(\\tfrac{1}{2} \\times 0.60 \\times 50^{2}\\) = 750~J; after \\(\\tfrac{1}{2} \\times 0.80 \\times 37.5^{2}\\) = 560~J (1)', '**190~J** (1) Allow ecf.']
            },
            {
              part: 'Flywheel B is instead spinning at 20~rad~s^{-1} in the opposite sense to A when the clutch engages. Determine the common angular velocity and its sense.',
              marks: 2, lines: 3,
              scheme: ['\\(0.60 \\times 50 - 0.20 \\times 20\\) = 26~kg~m^{2}~s^{-1} (1)', '\\(\\omega = \\dfrac{26}{0.80}\\) = **33~rad~s^{-1}**, in the sense A was turning (1)']
            },
            {
              part: 'Suggest why a real clutch reaches a common angular velocity a little lower than the value in (a).',
              marks: 1, lines: 2,
              scheme: 'Friction in the bearings exerts an external torque, which removes angular momentum while the plates slip (1)'
            }
          ]
        }
      ]
    }
  ]
});
