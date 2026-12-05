// A.5 deck slides 21–39 (Parts 3 and 4, HL only): the relativity of simultaneity, time dilation and proper time,
// length contraction and proper length, a journey in two frames, muon decay as evidence, the space–time interval,
// space–time diagrams and world lines, the axes of a moving frame, simultaneity on a diagram and the scales of the
// axes. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Time, length and space–time',
  file: 'A.5 - Time, Length and Space–Time',
  footer: 'Time, Length and Space–Time, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. On space–time diagrams, \\(x\\) runs across and \\(ct\\) runs up. Use \\(c = 3.00 \\times 10^{8}\\)~m~s^{-1}.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'What is a proper time interval?',
          options: [
            'the time measured by a clock at rest on the Earth',
            'the longest time between two events measured by any observer',
            'the time between two events in the frame in which they happen at the same place',
            'the time between two events in the frame in which they happen at the same time'
          ],
          answer: 'C',
          scheme: 'One clock, present at both events, measures it.'
        },
        {
          text: 'A spacecraft passes the Earth and later passes Mars. Which observer measures the proper time between these two events?',
          options: ['an astronaut on the spacecraft', 'an observer on the Earth', 'an observer on Mars', 'an observer at rest relative to the Sun'],
          columns: 2,
          answer: 'A',
          scheme: 'Both events happen at the spacecraft, in its own frame.'
        },
        {
          text: 'A clock moves at \\(0.96c\\) relative to a laboratory, so \\(\\gamma\\) = 3.57. The clock records 2.0~s. What time passes in the laboratory?',
          options: ['0.56~s', '1.9~s', '2.1~s', '7.1~s'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\Delta t = \\gamma \\Delta t_{0} = 3.57 \\times 2.0\\) = 7.1~s.'
        },
        {
          text: 'A rod of proper length 3.0~m moves along its length at a speed for which \\(\\gamma\\) = 2.0. What length does an observer at rest measure for the rod?',
          options: ['1.5~m', '2.6~m', '3.0~m', '6.0~m'],
          columns: 2,
          answer: 'A',
          scheme: '\\(L = \\frac{L_{0}}{\\gamma} = \\frac{3.0}{2.0}\\) = 1.5~m.'
        },
        'break',
        {
          text: 'A square sheet moves at high speed parallel to one of its sides. What shape does an observer at rest measure for the sheet?',
          options: [
            'a smaller square',
            'a rectangle, shorter along the direction of motion',
            'a rectangle, shorter at right angles to the motion',
            'a square of the same size'
          ],
          answer: 'B',
          scheme: 'Only lengths along the motion are contracted.'
        },
        {
          text: 'Of all the values measured by different inertial observers, which describes the proper time between two events and the proper length of a body?',
          optionHead: ['Proper time', 'Proper length'],
          options: [
            ['the longest', 'the shortest'],
            ['the shortest', 'the shortest'],
            ['the shortest', 'the longest'],
            ['the longest', 'the longest']
          ],
          answer: 'C',
          scheme: '\\(\\Delta t = \\gamma \\Delta t_{0}\\) and \\(L = \\frac{L_{0}}{\\gamma}\\), with \\(\\gamma \\ge 1\\).'
        },
        {
          text: 'Observer X finds that two events, P and Q, at different places, are simultaneous. Observer Y moves relative to X along the line joining P and Q. Which statement is correct?',
          options: [
            'Y also finds that P and Q are simultaneous.',
            'Y finds them simultaneous only if Y is halfway between them.',
            'One of the two observers must be mistaken.',
            'Y finds that P and Q happen at different times.'
          ],
          answer: 'D',
          scheme: 'Simultaneity is relative for events at different places along the motion; both are correct.'
        },
        {
          text: 'On a space–time diagram of frame S, the mark for one unit of time on the \\(ct\'\\) axis of a moving frame lies on which curve?',
          options: ['\\(x^{2} + (ct)^{2} = 1\\)', '\\((ct)^{2} - x^{2} = 1\\)', '\\(ct = x\\)', '\\(x^{2} - (ct)^{2} = 1\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'The event has \\(x\' = 0\\) and \\(ct\' = 1\\), so its interval from the origin is 1 in every frame.'
        },
        {
          text: 'Two events are separated by 2.0~s and \\(3.6 \\times 10^{8}\\)~m in frame S. What is the square of the space–time interval between them?',
          options: ['\\(4.9 \\times 10^{17}\\)~m^{2}', '\\(2.4 \\times 10^{8}\\)~m', '\\(2.3 \\times 10^{17}\\)~m^{2}', '\\(4.8 \\times 10^{8}\\)~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\((6.0 \\times 10^{8})^{2} - (3.6 \\times 10^{8})^{2}\\) = \\(2.3 \\times 10^{17}\\)~m^{2}.'
        },
        'break',
        {
          text: 'For the two events in the previous question, what is the proper time between them?',
          options: ['1.2~s', '1.6~s', '2.0~s', '2.5~s'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta s = 4.8 \\times 10^{8}\\)~m, so \\(\\Delta t_{0} = \\frac{\\Delta s}{c}\\) = 1.6~s.'
        },
        {
          text: 'Far more muons made high in the atmosphere reach sea level than their mean lifetime at rest would allow. How is this explained in the Earth frame?',
          options: [
            'The muons travel faster than light.',
            'In the muon frame, the muons live longer than 2.2~μs.',
            'The atmosphere slows the decay of the muons.',
            'The mean lifetime of the moving muons is longer than at rest.'
          ],
          answer: 'D',
          scheme: 'Time dilation in the Earth frame: \\(\\Delta t = \\gamma \\Delta t_{0}\\).'
        },
        {
          text: 'How is the survival of the muons explained in the frame of the muons?',
          options: [
            'The height of the atmosphere is contracted.',
            'The muon lifetime is longer than at rest.',
            'The clocks on the Earth run fast.',
            'The muons move faster than in the Earth frame.'
          ],
          answer: 'A',
          scheme: 'The muons live 2.2~μs as usual, but the distance is \\(\\frac{L_{0}}{\\gamma}\\).'
        },
        {
          text: 'Which could be the world line of an object moving at constant velocity, slower than light?',
          options: ['a vertical line', 'a straight line at 30° to the \\(ct\\) axis', 'a straight line at 60° to the \\(ct\\) axis', 'a horizontal line'],
          columns: 2,
          answer: 'B',
          scheme: 'Less than 45° from the \\(ct\\) axis; vertical is at rest.'
        },
        'break',
        {
          text: 'A world line makes an angle of 25° with the \\(ct\\) axis. What is the speed of the object?',
          options: ['\\(0.42c\\)', '\\(0.91c\\)', '\\(0.47c\\)', '\\(2.1c\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\tan \\theta = \\frac{v}{c}\\): \\(v = c \\tan 25^{\\circ}\\) = \\(0.47c\\).'
        },
        {
          text: 'An object moves at \\(0.75c\\). What angle does its world line make with the \\(ct\\) axis?',
          options: ['37°', '41°', '49°', '53°'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\theta = \\tan^{-1} 0.75\\) = 37°.'
        },
        {
          text: 'Frame S′ moves relative to frame S. On a space–time diagram of S, what does the \\(x\'\\) axis show?',
          options: ['the world line of the origin of S′', 'the events at \\(t\' = 0\\)', 'the world line of a light pulse', 'the events at \\(x\' = 0\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'The space axis of a frame is the set of events at its time zero.'
        },
        {
          text: 'Two events lie on a line parallel to the \\(ct\'\\) axis. What do they have in common?',
          options: [
            'They happen at the same time in S.',
            'They happen at the same time in S′.',
            'They happen at the same place in S.',
            'They happen at the same place in S′.'
          ],
          answer: 'D',
          scheme: 'The \\(ct\'\\) axis and lines parallel to it have constant \\(x\'\\).'
        },
        {
          text: 'In frame S, events A and B are \\(9.0 \\times 10^{8}\\)~m apart, and B happens 2.0~s after A. Which statement is correct?',
          options: [
            'A could have caused B.',
            'Every observer agrees that A happened first.',
            'In some inertial frames B happens before A.',
            'A and B are simultaneous in every frame.'
          ],
          answer: 'C',
          scheme: 'Light covers only \\(6.0 \\times 10^{8}\\)~m in 2.0~s, so neither can cause the other and their order depends on the frame.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A lamp at the center of a spacecraft flashes once. Detectors R and F at the rear and front of the spacecraft record the arrival of the light. The spacecraft moves at speed \\(v\\) relative to a space station.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="108.0mm" height="30.6mm" viewBox="0 0 120 34"><rect x="15" y="12" width="80" height="14" rx="3" fill="#e7eaee" stroke="#1b1b1b" stroke-width="0.4"/><rect x="17" y="15" width="3" height="8" fill="#1b1b1b"/><text x="18.50" y="31.00" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">R</text><rect x="90" y="15" width="3" height="8" fill="#1b1b1b"/><text x="91.50" y="31.00" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">F</text><circle cx="55" cy="19" r="2" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><text x="55.00" y="31.00" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">lamp</text><line x1="100.00" y1="19.00" x2="114.00" y2="19.00" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="112.09,20.10 114.00,19.00 112.09,17.90" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="107.00" y="15.50" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" font-style="italic">v</text></svg>' },
            {
              part: 'State and explain which detector records the light first, for an astronaut in the spacecraft.',
              marks: 1, lines: 2,
              scheme: 'Both at the same time: the light travels equal distances at \\(c\\) in both directions (1)'
            },
            {
              part: 'Explain which detector records the light first, for an observer on the space station.',
              marks: 3, lines: 4,
              scheme: ['The light travels at \\(c\\) in both directions in the station frame too: the second postulate (1)', 'While the light travels, R moves toward the point where the flash happened and F moves away from it (1)', 'So the light has less distance to go to R: R records it first (1)']
            },
            {
              part: 'Explain why the astronaut and the observer on the station are both correct.',
              marks: 1, lines: 2,
              scheme: 'Simultaneity is relative: events at different places that are simultaneous in one frame are not in another, and neither frame is special (1)'
            },
            {
              part: 'The detectors are 90~m apart in the spacecraft frame and the spacecraft moves at \\(0.50c\\) relative to the station. Use the Lorentz transformation to determine the time between the two detections in the station frame.',
              marks: 3, lines: 3,
              scheme: ['In the spacecraft frame, \\(\\Delta t = 0\\) and \\(\\Delta x = 90\\)~m; the station moves at \\(-0.50c\\) relative to it, and \\(\\gamma\\) = 1.15 (1)', '\\(\\Delta t\' = \\gamma \\left(\\Delta t - \\dfrac{v \\Delta x}{c^{2}}\\right) = 1.15 \\times \\dfrac{0.50 \\times 90}{3.00 \\times 10^{8}}\\) (1)', '= **\\(1.7 \\times 10^{-7}\\)~s**, with R first (1)']
            }
          ]
        },
        'break',
        {
          text: 'Charged pions are unstable particles with a mean lifetime of 26~ns at rest. In an accelerator a beam of pions moves at \\(0.98c\\) relative to the laboratory.',
          body: [
            {
              part: 'State in which frame the 26~ns lifetime is a proper time, and why.',
              marks: 1, lines: 2,
              scheme: 'The pion’s own frame: its creation and its decay happen at the same place there (1)'
            },
            {
              part: 'Calculate the mean lifetime of the pions in the laboratory frame.',
              marks: 3, lines: 4,
              scheme: ['\\(\\gamma = \\dfrac{1}{\\sqrt{1 - 0.98^{2}}}\\) = 5.03 (1)', '\\(\\Delta t = \\gamma \\Delta t_{0} = 5.03 \\times 26\\) (1); = **130~ns** (1)']
            },
            {
              part: 'Calculate the mean distance a pion travels in the laboratory before it decays.',
              marks: 2, lines: 3,
              scheme: ['distance \\(= v \\Delta t = 0.98 \\times (3.00 \\times 10^{8}) \\times (1.31 \\times 10^{-7})\\) (1)', '= **38~m** (1). Allow ecf from (b).']
            },
            {
              part: 'Calculate the length of this 38~m stretch of the beam line in the frame of a pion, and show that a pion lives long enough to cross it in that frame.',
              marks: 2, lines: 4,
              scheme: ['\\(L = \\dfrac{L_{0}}{\\gamma} = \\dfrac{38}{5.03}\\) = **7.6~m** (1)', 'Time \\(\\dfrac{7.6}{0.98 \\times (3.00 \\times 10^{8})}\\) = 26~ns, one mean lifetime at rest (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A spacecraft travels from the Earth to a star 12 light years away, as measured from the Earth, at a constant \\(0.96c\\), for which \\(\\gamma\\) = 3.57.',
          body: [
            {
              part: 'Calculate the time the journey takes in the Earth frame.',
              marks: 1, lines: 2,
              scheme: '\\(\\Delta t = \\dfrac{12~\\mathrm{ly}}{0.96c}\\) = **12.5 years** (1)'
            },
            {
              part: 'Calculate the time recorded on the spacecraft’s clock.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta t = \\gamma \\Delta t_{0}\\), so \\(\\Delta t_{0} = \\dfrac{12.5}{3.57}\\) (1); = **3.5 years** (1)']
            },
            {
              part: 'Calculate the distance from the Earth to the star in the spacecraft frame.',
              marks: 2, lines: 3,
              scheme: ['\\(L = \\dfrac{L_{0}}{\\gamma} = \\dfrac{12}{3.57}\\) (1); = **3.4 ly** (1)']
            },
            {
              part: 'Use your answer to (c) to confirm your answer to (b).',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{3.36~\\mathrm{ly}}{0.96c}\\) = 3.5 years (1)'
            },
            {
              part: 'Explain why the time in (b) is a proper time and the time in (a) is not.',
              marks: 2, lines: 4,
              scheme: ['Departure and arrival both happen at the spacecraft, so in its frame they happen at the same place (1)', 'In the Earth frame they happen at different places, the Earth and the star, and need two clocks (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a storage ring, muons circle at different speeds, and their mean lifetime \\(\\tau\\) is measured in the laboratory for each Lorentz factor \\(\\gamma\\). The table gives the results, with their absolute uncertainties \\(\\Delta \\tau\\).',
          body: [
            {
              table: {
                head: ['\\(\\gamma\\)', '2.0', '4.0', '6.0', '8.0', '10.0', '12.0'],
                rows: [['\\(\\tau\\) / μs', '4.5', '8.7', '13.4', '17.4', '22.3', '26.2'], ['\\(\\Delta \\tau\\) / μs', '0.3', '0.4', '0.5', '0.6', '0.8', '1.0']]
              }
            },
            {
              figure: 'graph', size: [118, 44],
              x: { min: 0, max: 14, major: 2, minor: 4, label: '*γ*', decimals: 0 },
              y: { min: 0, max: 30, major: 5, minor: 5, label: '*τ* / μs', decimals: 0 },
              points: [[2, 4.5, 0.3], [4, 8.7, 0.4], [6, 13.4, 0.5], [8, 17.4, 0.6]]
            },
            {
              part: 'Explain why time dilation predicts a straight line through the origin.',
              marks: 2, lines: 2,
              scheme: ['\\(\\tau = \\gamma \\tau_{0}\\), where \\(\\tau_{0}\\), the lifetime at rest, is constant (1)', 'So \\(\\tau\\) is proportional to \\(\\gamma\\), with gradient \\(\\tau_{0}\\) (1)']
            },
            {
              part: 'Plot the last two data points, with their error bars.',
              marks: 2,
              scheme: ['Both points correct to within half a small square (1)', 'Both error bars correct (1)']
            },
            {
              part: 'Draw a line of best fit through the origin and determine its gradient.',
              marks: 2, lines: 2,
              scheme: ['A straight line through the origin, passing through all the error bars (1)', 'Gradient from a large triangle, **2.2~μs**; accept 2.1 to 2.3 (1)']
            },
            {
              part: 'State what the gradient represents.',
              marks: 1, lines: 1,
              scheme: 'The mean lifetime of a muon at rest, a proper time (1)'
            },
            {
              part: 'Calculate the speed of the muons for which \\(\\gamma\\) = 8.0.',
              marks: 2, lines: 2,
              scheme: ['\\(\\gamma = \\dfrac{1}{\\sqrt{1 - \\frac{v^{2}}{c^{2}}}}\\), so \\(\\dfrac{v}{c} = \\sqrt{1 - \\dfrac{1}{\\gamma^{2}}} = \\sqrt{1 - \\dfrac{1}{64}}\\) (1)', '\\(v\\) = **\\(0.992c\\)** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Muons are made 4.5~km above a detector on the ground and move straight down at \\(0.98c\\), for which \\(\\gamma\\) = 5.03. Their mean lifetime at rest is 2.2~μs. The fraction of muons that survive a time \\(t\\) is \\(\\exp\\left(-\\dfrac{t}{\\tau}\\right)\\), where \\(\\tau\\) is the mean lifetime in the frame in which \\(t\\) is measured.',
          body: [
            {
              part: 'Show that the time the muons take to reach the detector, in the Earth frame, is about 15~μs.',
              marks: 1, lines: 2,
              scheme: '\\(t = \\dfrac{4500}{0.98 \\times (3.00 \\times 10^{8})}\\) = \\(1.53 \\times 10^{-5}\\)~s (1)'
            },
            {
              part: 'In the Earth frame, determine how many mean lifetimes this time is.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta t = \\gamma \\Delta t_{0} = 5.03 \\times 2.2\\) = 11.1~μs (1)', '\\(\\dfrac{15.3}{11.1}\\) = **1.4** lifetimes (1)']
            },
            {
              part: 'In the muon frame, determine how many mean lifetimes the journey takes.',
              marks: 3, lines: 4,
              scheme: ['\\(L = \\dfrac{L_{0}}{\\gamma} = \\dfrac{4500}{5.03}\\) = 895~m (1)', 'Time \\(\\dfrac{895}{0.98 \\times (3.00 \\times 10^{8})}\\) = 3.0~μs (1)', '\\(\\dfrac{3.04}{2.2}\\) = **1.4** lifetimes, as in (b) (1)']
            },
            {
              part: 'Calculate the fraction of muons that reach the detector, and the fraction that would reach it without relativity.',
              marks: 2, lines: 4,
              scheme: ['\\(e^{-1.38}\\) = **0.25** (1)', 'Without relativity, \\(\\dfrac{15.3}{2.2}\\) = 7.0 lifetimes, and \\(e^{-6.96}\\) = **\\(9.5 \\times 10^{-4}\\)** (1)']
            }
          ]
        },
        'break',
        {
          text: 'In frame S, event A happens at the origin and event B happens at \\(x = 6.0 \\times 10^{8}\\)~m and \\(t = 2.5\\)~s.',
          body: [
            {
              part: 'Calculate the square of the space–time interval between A and B.',
              marks: 2, lines: 3,
              scheme: ['\\((\\Delta s)^{2} = (c \\Delta t)^{2} - (\\Delta x)^{2} = (7.5 \\times 10^{8})^{2} - (6.0 \\times 10^{8})^{2}\\) (1)', '= **\\(2.0 \\times 10^{17}\\)~m^{2}** (1)']
            },
            {
              part: 'An observer moves from A to B at constant velocity, present at both events. Calculate the speed of the observer.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{6.0 \\times 10^{8}}{2.5}\\) = \\(2.4 \\times 10^{8}\\)~m~s^{-1} = **\\(0.80c\\)** (1)'
            },
            {
              part: 'Use your answer to (a) to determine the time between A and B measured by this observer.',
              marks: 2, lines: 3,
              scheme: ['In the observer’s frame \\(\\Delta x\' = 0\\), so \\(\\Delta s = c \\Delta t_{0}\\) (1)', '\\(\\Delta t_{0} = \\dfrac{4.5 \\times 10^{8}}{3.00 \\times 10^{8}}\\) = **1.5~s** (1)']
            },
            {
              part: 'Check your answer to (c) using time dilation.',
              marks: 1, lines: 2,
              scheme: '\\(\\gamma = \\dfrac{1}{\\sqrt{1 - 0.80^{2}}}\\) = 1.67; \\(\\dfrac{2.5}{1.67}\\) = 1.5~s (1)'
            },
            {
              part: 'Event C happens at \\(x = 9.0 \\times 10^{8}\\)~m and \\(t = 2.0\\)~s. Explain why no observer can be present at both A and C, and what this means for the order of A and C.',
              marks: 2, lines: 4,
              scheme: ['\\((\\Delta s)^{2} = (6.0 \\times 10^{8})^{2} - (9.0 \\times 10^{8})^{2}\\) is negative: even light could not travel from A to C (1)', 'Neither event can cause the other, and the order of A and C depends on the frame (1)']
            }
          ]
        },
        'break',
        {
          text: 'The space–time diagram shows the world lines A, L and R of three objects in frame S, and two events, E and Q.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="71.2mm" height="69.6mm" viewBox="0 0 71.2 69.6"><line x1="16.00" y1="55.60" x2="16.00" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="22.20" y1="55.60" x2="22.20" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="28.40" y1="55.60" x2="28.40" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="34.60" y1="55.60" x2="34.60" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="40.80" y1="55.60" x2="40.80" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="47.00" y1="55.60" x2="47.00" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="53.20" y1="55.60" x2="53.20" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="55.60" x2="53.20" y2="55.60" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="49.40" x2="53.20" y2="49.40" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="43.20" x2="53.20" y2="43.20" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="37.00" x2="53.20" y2="37.00" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="30.80" x2="53.20" y2="30.80" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="24.60" x2="53.20" y2="24.60" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="18.40" x2="53.20" y2="18.40" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="12.20" x2="53.20" y2="12.20" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="6.00" x2="53.20" y2="6.00" stroke="#bbb" stroke-width="0.15"/><line x1="16.00" y1="55.60" x2="56.92" y2="55.60" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="55.01,56.70 56.92,55.60 55.01,54.50" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="16.00" y1="55.60" x2="16.00" y2="2.28" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="17.10,4.19 16.00,2.28 14.90,4.19" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="16.00" y="59.80" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0</text><text x="22.20" y="59.80" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1</text><text x="28.40" y="59.80" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2</text><text x="34.60" y="59.80" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3</text><text x="40.80" y="59.80" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4</text><text x="47.00" y="59.80" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">5</text><text x="53.20" y="59.80" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">6</text><text x="14.50" y="50.50" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1</text><text x="14.50" y="44.30" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2</text><text x="14.50" y="38.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3</text><text x="14.50" y="31.90" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4</text><text x="14.50" y="25.70" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">5</text><text x="14.50" y="19.50" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">6</text><text x="14.50" y="13.30" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">7</text><text x="14.50" y="7.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">8</text><text x="34.60" y="65.10" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">x / ly</text><text transform="translate(9.00 30.80) rotate(-90)" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">ct / ly</text><line x1="22.20" y1="55.60" x2="22.20" y2="6.00" stroke="#1b1b1b" stroke-width="0.5"/><text x="23.20" y="5.00" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><line x1="16.00" y1="55.60" x2="53.20" y2="18.40" stroke="#1b1b1b" stroke-width="0.5" stroke-dasharray="1.5 1"/><text x="54.20" y="19.40" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">L</text><line x1="16.00" y1="55.60" x2="53.20" y2="6.00" stroke="#1b1b1b" stroke-width="0.5"/><text x="54.40" y="7.00" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">R</text><circle cx="34.60" cy="30.80" r="1" fill="#1b1b1b"/><text x="33.00" y="29.60" font-size="3.3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">E</text><circle cx="47.00" cy="43.20" r="1" fill="#1b1b1b"/><text x="48.60" y="44.40" font-size="3.3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Q</text></svg>' },
            {
              part: 'State which world line belongs to an object at rest in S, and which to a pulse of light.',
              marks: 1, lines: 1,
              scheme: 'A is at rest; L is light (1)'
            },
            {
              part: 'Determine the speed of R.',
              marks: 2, lines: 2,
              scheme: ['\\(\\dfrac{v}{c} = \\dfrac{\\Delta x}{\\Delta (ct)} = \\dfrac{3.0}{4.0}\\) (1)', '\\(v\\) = **\\(0.75c\\)** (1)']
            },
            {
              part: 'Calculate the angle between R and the \\(ct\\) axis.',
              marks: 1, lines: 2,
              scheme: '\\(\\tan \\theta = 0.75\\), \\(\\theta\\) = **37°** (1). Allow ecf.'
            },
            {
              part: 'At event E, R sends a light signal back toward A. Draw the world line of the signal on the diagram, and determine the time in S at which A receives it.',
              marks: 2, lines: 2,
              scheme: ['A line at 45° from E, up and to the left, meeting A at \\(ct\\) = 6 ly (1)', '\\(t\\) = **6 years** (1)']
            },
            {
              part: 'Explain whether anything sent from the origin could be present at event Q.',
              marks: 2, lines: 2,
              scheme: ['Q is 5 ly away but only 2 years later; to reach it from the origin would need a speed of \\(2.5c\\) (1)', 'No: nothing travels faster than light; Q lies outside the light line, so the origin cannot affect it (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The diagram shows the axes of frame S and of frame S′, which moves at \\(0.50c\\) relative to S, with the world line of a pulse of light. Events A and B are marked.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="82.0mm" height="79.0mm" viewBox="0 0 82.0 79.0"><line x1="14.00" y1="66.00" x2="72.05" y2="66.00" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="70.14,67.10 72.05,66.00 70.14,64.90" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="14.00" y1="66.00" x2="14.00" y2="7.95" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="15.10,9.86 14.00,7.95 12.90,9.86" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="27.50" y1="66.00" x2="27.50" y2="67.20" stroke="#1b1b1b" stroke-width="0.3"/><text x="27.50" y="70.50" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1</text><line x1="12.80" y1="52.50" x2="14.00" y2="52.50" stroke="#1b1b1b" stroke-width="0.3"/><text x="12.00" y="53.60" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1</text><line x1="41.00" y1="66.00" x2="41.00" y2="67.20" stroke="#1b1b1b" stroke-width="0.3"/><text x="41.00" y="70.50" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2</text><line x1="12.80" y1="39.00" x2="14.00" y2="39.00" stroke="#1b1b1b" stroke-width="0.3"/><text x="12.00" y="40.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2</text><line x1="54.50" y1="66.00" x2="54.50" y2="67.20" stroke="#1b1b1b" stroke-width="0.3"/><text x="54.50" y="70.50" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3</text><line x1="12.80" y1="25.50" x2="14.00" y2="25.50" stroke="#1b1b1b" stroke-width="0.3"/><text x="12.00" y="26.60" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3</text><line x1="68.00" y1="66.00" x2="68.00" y2="67.20" stroke="#1b1b1b" stroke-width="0.3"/><text x="68.00" y="70.50" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4</text><line x1="12.80" y1="12.00" x2="14.00" y2="12.00" stroke="#1b1b1b" stroke-width="0.3"/><text x="12.00" y="13.10" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">4</text><text x="12.00" y="70.50" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">0</text><text x="73.05" y="67.20" font-size="3.5" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" font-style="italic">x</text><text x="14.00" y="5.95" font-size="3.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" font-style="italic">ct</text><line x1="14.00" y1="66.00" x2="39.36" y2="15.29" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="39.49,17.48 39.36,15.29 37.52,16.50" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="40.36" y="14.29" font-size="3.5" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" font-style="italic">ct′</text><line x1="14.00" y1="66.00" x2="64.71" y2="40.64" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="63.50,42.48 64.71,40.64 62.52,40.51" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="65.91" y="41.84" font-size="3.5" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" font-style="italic">x′</text><line x1="14.00" y1="66.00" x2="68.00" y2="12.00" stroke="#555" stroke-width="0.35" stroke-dasharray="1.5 1"/><text x="69.00" y="13.00" font-size="3" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">light</text><circle cx="18.05" cy="39.00" r="1.1" fill="#1b1b1b"/><text x="19.65" y="37.60" font-size="3.5" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><circle cx="54.50" cy="39.00" r="1.1" fill="#1b1b1b"/><text x="56.10" y="37.60" font-size="3.5" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text></svg>' },
            {
              part: 'State what the \\(ct\'\\) axis represents.',
              marks: 1, lines: 1,
              scheme: 'The world line of the origin of S′ (1)'
            },
            {
              part: 'Show that the \\(ct\'\\) axis makes an angle of about 27° with the \\(ct\\) axis.',
              marks: 1, lines: 1,
              scheme: '\\(\\tan \\theta = \\dfrac{v}{c} = 0.50\\), so \\(\\theta\\) = 26.6° (1)'
            },
            {
              part: 'A and B are simultaneous in S. By drawing lines on the diagram, determine which event happens first in S′.',
              marks: 2, lines: 1,
              scheme: ['Lines through A and B parallel to the \\(x\'\\) axis, to the \\(ct\'\\) axis (1)', 'B’s line meets the \\(ct\'\\) axis lower, so **B happens first** (1)']
            },
            {
              part: 'The event one unit of time along the \\(ct\'\\) axis has \\(ct\' = 1\\). Calculate its \\(ct\\) coordinate in S.',
              marks: 2, lines: 2,
              scheme: ['It has \\(x\' = 0\\), so \\(\\Delta t = \\gamma \\Delta t_{0}\\), with \\(\\gamma = \\dfrac{1}{\\sqrt{1 - 0.50^{2}}}\\) = 1.15 (1)', '\\(ct\\) = **1.15** units: the mark is further out than 1 on the \\(ct\\) axis (1)']
            },
            {
              part: 'Explain how the diagram shows that light has the same speed in both frames.',
              marks: 2, lines: 2,
              scheme: ['The light line is at 45°, halfway between the \\(ct\\) and \\(x\\) axes, and also halfway between the \\(ct\'\\) and \\(x\'\\) axes (1)', 'So in each frame light covers equal amounts of distance and of \\(ct\\): speed \\(c\\) (1)']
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
          text: 'A beacon is at rest 2.4 light hours from the Earth, in the Earth frame, and its clock is synchronized with clocks on the Earth. A spacecraft passes the Earth at \\(0.80c\\), when its clock and the Earth clocks all read zero, and flies straight to the beacon. When the spacecraft passes the beacon, the beacon sends a radio signal to the Earth.',
          body: [
            {
              part: 'Determine the reading of the Earth clocks when the signal arrives at the Earth.',
              marks: 2, lines: 3,
              scheme: ['Journey \\(\\dfrac{2.4}{0.80}\\) = 3.0 h, so the beacon clock reads 3.0 h at arrival (1)', 'The signal takes 2.4 h more: **5.4 h** (1)']
            },
            {
              part: 'Use the space–time interval to show that the spacecraft clock reads 1.8 h as it passes the beacon.',
              marks: 2, lines: 4,
              scheme: ['\\((c \\Delta t)^{2} - (\\Delta x)^{2} = 3.0^{2} - 2.4^{2}\\) = 3.24 (light hours)^{2} (1)', 'The spacecraft is present at both events, so \\(c \\Delta t_{0} = \\sqrt{3.24}\\) = 1.8 light hours: 1.8 h (1)']
            },
            {
              part: 'In the spacecraft frame, the beacon clock moves and runs slow. The crew therefore say it advances by only 1.08 h during their 1.8 h journey, yet everyone agrees it reads 3.0 h when the spacecraft passes it. Explain how the crew account for this, with a calculation.',
              marks: 5, lines: 9,
              scheme: ['The beacon clock advances \\(\\dfrac{1.8}{\\gamma} = \\dfrac{1.8}{1.67}\\) = 1.08 h in the spacecraft frame (1)', 'So, in the spacecraft frame, it already read \\(3.0 - 1.08\\) = 1.92 h at the moment the spacecraft passed the Earth (1)', 'The Earth and beacon clocks are synchronized in the Earth frame, but not in the spacecraft frame: simultaneity is relative (1)', 'The beacon clock is ahead by \\(\\dfrac{v L_{0}}{c^{2}} = 0.80 \\times 2.4\\) = 1.92 h, from the Lorentz transformation for \\(t\'\\) (1)', 'Both frames agree on the readings at any single event; they disagree about which distant events are simultaneous (1)']
            }
          ]
        },
        'break',
        {
          text: 'A pole of proper length 10~m moves along its length at a speed for which \\(\\gamma\\) = 2.0, through a barn of proper length 6.0~m that has a door at each end. In the barn frame, both doors are closed for an instant, at the same time, and then opened again.',
          body: [
            {
              part: 'Show that, in the barn frame, the whole pole can be inside the barn when the doors close, while in the pole frame the barn is far too short to hold the pole.',
              marks: 2, lines: 3,
              scheme: ['Barn frame: \\(L = \\dfrac{10}{2.0}\\) = 5.0~m, less than 6.0~m (1)', 'Pole frame: the barn is \\(\\dfrac{6.0}{2.0}\\) = 3.0~m, less than 10~m (1)']
            },
            {
              part: 'Calculate the time between the two door closings in the pole frame, and state which door closes first.',
              marks: 3, lines: 5,
              scheme: ['\\(v = c \\sqrt{1 - \\dfrac{1}{\\gamma^{2}}}\\) = \\(0.87c\\) (1)', '\\(\\Delta t\' = -\\dfrac{\\gamma v \\Delta x}{c^{2}} = -2.0 \\times 0.87 \\times \\dfrac{6.0}{3.00 \\times 10^{8}}\\) = **\\(-3.5 \\times 10^{-8}\\)~s** (1)', 'The far door, the one the pole is moving toward, closes first (1)']
            },
            {
              part: 'Explain how the pole frame accounts for the pole passing through the barn without hitting a door.',
              marks: 2, lines: 4,
              scheme: ['The far door closes and opens again before the front of the pole reaches it (1)', 'The near door closes only later, after the back of the pole has passed it; the pole is never held between two closed doors (1)']
            },
            {
              part: 'Calculate the space–time interval between the two door closings and state what it shows.',
              marks: 2, lines: 3,
              scheme: ['\\((\\Delta s)^{2} = 0 - 6.0^{2}\\) = −36~m^{2} in the barn frame (1)', 'Negative: neither closing can cause the other, so frames may disagree about their order (1)']
            }
          ]
        }
      ]
    }
  ]
});
