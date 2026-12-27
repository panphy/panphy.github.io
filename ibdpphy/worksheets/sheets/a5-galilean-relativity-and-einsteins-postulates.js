// A.5 deck slides 3–20 (Parts 1 and 2, HL only): events and inertial reference frames, Galilean relativity, the
// Galilean transformations and velocity addition, the problem with light, Einstein’s two postulates, the Lorentz
// factor, the Lorentz transformations of events and intervals, and relativistic velocity addition. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Galilean relativity and Einstein’s postulates',
  file: 'A.5 - Galilean Relativity and Einstein’s Postulates',
  footer: 'Galilean Relativity and Einstein’s Postulates, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. In every question, frame S′ moves at velocity \\(v\\) along the \\(x\\) axis of frame S, and the origins of the two frames coincide at \\(t = t\' = 0\\). Use \\(c = 3.00 \\times 10^{8}\\)~m~s^{-1}.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which of these is an inertial reference frame?',
          options: [
            'a car braking at a junction',
            'a spacecraft drifting far from any star, with its engines off',
            'a carousel turning at a constant rate',
            'an elevator speeding up as it rises'
          ],
          answer: 'B',
          scheme: 'Only the drifting spacecraft is not accelerating.'
        },
        {
          text: 'In the Lorentz transformation \\(t\' = \\gamma \\left(t - \\dfrac{vx}{c^{2}}\\right)\\), what is the unit of \\(\\dfrac{vx}{c^{2}}\\)?',
          options: ['s', 'm', 'm~s^{-1}', 'no unit'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\frac{\\mathrm{m~s^{-1}} \\times \\mathrm{m}}{\\mathrm{m^{2}~s^{-2}}}\\) = s; it is subtracted from a time.'
        },
        {
          text: 'Frame S′ moves at 12~m~s^{-1} relative to frame S. An event happens at \\(x = 200\\)~m and \\(t = 8.0\\)~s in S. What is \\(x\'\\) for the event, according to Galilean relativity?',
          options: ['96~m', '104~m', '200~m', '296~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(x\' = x - vt = 200 - 12 \\times 8.0\\) = 104~m.'
        },
        {
          text: 'According to Galilean relativity, which quantity has the same value in every inertial frame?',
          options: ['the position of a body', 'the velocity of a body', 'the momentum of a body', 'the acceleration of a body'],
          columns: 2,
          answer: 'D',
          scheme: 'The frames differ by a constant velocity.'
        },
        'break',
        {
          text: 'Two cyclists ride along a straight road. P rides east at 8.0~m~s^{-1} and Q rides west at 6.0~m~s^{-1}. Taking east as positive, what is the velocity of Q in the frame of P?',
          options: ['−14~m~s^{-1}', '−2.0~m~s^{-1}', '+2.0~m~s^{-1}', '+14~m~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(u\' = u - v = -6.0 - 8.0\\) = −14~m~s^{-1}.'
        },
        {
          text: 'A passenger in a train moving at constant velocity drops a ball. Inside the carriage it falls straight down. What is the path of the ball seen by an observer on the platform?',
          options: ['a vertical straight line', 'a sloping straight line', 'a parabola', 'a horizontal straight line'],
          columns: 2,
          answer: 'C',
          scheme: 'It keeps the train’s horizontal velocity as it falls.'
        },
        {
          text: 'A spacecraft moves at \\(0.20c\\) toward a star and sends a pulse of light ahead of it, toward the star. What speed of the pulse, relative to the star, does each theory predict?',
          optionHead: ['Galilean', 'Relativistic'],
          options: [
            ['\\(0.80c\\)', '\\(c\\)'],
            ['\\(1.2c\\)', '\\(c\\)'],
            ['\\(1.2c\\)', '\\(1.2c\\)'],
            ['\\(c\\)', '\\(0.80c\\)']
          ],
          answer: 'B',
          scheme: 'Galileo: \\(c + 0.20c\\); special relativity: \\(c\\) in every frame.'
        },
        {
          text: 'The speed of light measured on the Earth is the same in all directions and from every source, although the Earth moves round the Sun. What does this suggest?',
          options: [
            'The Earth is at rest in the medium that carries light.',
            'The speed of light depends on the speed of its source.',
            'No frame of reference is special for light.',
            'Galilean velocity addition applies to light.'
          ],
          answer: 'C',
          scheme: 'There is no ether frame in which light alone has speed \\(c\\).'
        },
        {
          text: 'Which statement is the first postulate of special relativity?',
          options: [
            'The laws of mechanics are the same in all inertial frames.',
            'The speed of light in a vacuum is the same in all inertial frames.',
            'The laws of physics are the same in all frames, including accelerating ones.',
            'The laws of physics are the same in all inertial frames.'
          ],
          answer: 'D',
          scheme: 'All the laws, in inertial frames only.'
        },
        'break',
        {
          text: 'What is the Lorentz factor \\(\\gamma\\) for a speed of \\(0.28c\\)?',
          options: ['0.72', '0.96', '1.04', '1.28'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\gamma = \\frac{1}{\\sqrt{1 - 0.28^{2}}} = \\frac{1}{0.96}\\) = 1.04.'
        },
        {
          text: 'At what speed is the Lorentz factor equal to 2.0?',
          options: ['\\(0.50c\\)', '\\(0.71c\\)', '\\(0.87c\\)', '\\(0.97c\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(1 - \\frac{v^{2}}{c^{2}} = \\frac{1}{4}\\), so \\(\\frac{v}{c} = \\sqrt{0.75}\\) = 0.87.'
        },
        {
          text: 'Which statement describes how the Lorentz factor \\(\\gamma\\) changes as the speed \\(v\\) increases from zero toward \\(c\\)?',
          options: [
            'It starts at 1 and increases without limit as \\(v\\) approaches \\(c\\).',
            'It starts at 0 and increases in proportion to \\(v\\).',
            'It starts at 1 and reaches 2 when \\(v = c\\).',
            'It starts at 1 and decreases to 0 as \\(v\\) approaches \\(c\\).'
          ],
          answer: 'A',
          scheme: 'The square root in the denominator falls to zero as \\(v\\) approaches \\(c\\).'
        },
        {
          text: 'An aircraft flies at 300~m~s^{-1}. What is the value of \\(\\dfrac{v^{2}}{c^{2}}\\) for the aircraft?',
          options: ['\\(1.0 \\times 10^{-12}\\)', '\\(1.0 \\times 10^{-6}\\)', '\\(2.0 \\times 10^{-6}\\)', '\\(1.0 \\times 10^{-3}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\left(\\frac{300}{3.00 \\times 10^{8}}\\right)^{2}\\) = \\(1.0 \\times 10^{-12}\\).'
        },
        {
          text: 'Two events happen at the same time in frame S, at different positions along the \\(x\\) axis. According to the Lorentz transformations, which is correct in frame S′?',
          options: [
            'They happen at the same time and the same place.',
            'They happen at different times.',
            'They happen at the same time, at different places.',
            'They happen at the same time only if \\(v\\) is small.'
          ],
          answer: 'B',
          scheme: '\\(\\Delta t\' = \\gamma \\left(0 - \\frac{v \\Delta x}{c^{2}}\\right)\\), which is not zero when \\(\\Delta x\\) is not zero.'
        },
        'break',
        {
          text: 'Frame S′ moves at \\(0.80c\\) relative to S, so \\(\\gamma = \\dfrac{5}{3}\\). An event happens at \\(x = 6.0 \\times 10^{8}\\)~m and \\(t = 3.0\\)~s in S. What is \\(x\'\\)?',
          options: ['\\(2.2 \\times 10^{9}\\)~m', '\\(2.0 \\times 10^{8}\\)~m', '\\(-1.2 \\times 10^{8}\\)~m', '\\(-2.0 \\times 10^{8}\\)~m'],
          columns: 2,
          answer: 'D',
          scheme: '\\(x\' = \\gamma (x - vt) = \\frac{5}{3} \\times ((6.0 \\times 10^{8}) - (7.2 \\times 10^{8}))\\) = \\(-2.0 \\times 10^{8}\\)~m.'
        },
        {
          text: 'Frame S′ moves at \\(0.80c\\) relative to S, so \\(\\gamma = \\dfrac{5}{3}\\). An event happens at \\(x = 9.0 \\times 10^{8}\\)~m and \\(t = 4.0\\)~s in S. What is \\(t\'\\)?',
          options: ['1.6~s', '2.7~s', '4.0~s', '11~s'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\frac{vx}{c^{2}} = 0.80 \\times \\frac{9.0 \\times 10^{8}}{3.00 \\times 10^{8}}\\) = 2.4~s; \\(t\' = \\frac{5}{3} \\times (4.0 - 2.4)\\) = 2.7~s.'
        },
        {
          text: 'A spacecraft moves away from the Earth at \\(0.70c\\). It fires a probe forward at \\(0.40c\\) relative to the spacecraft. What is the speed of the probe relative to the Earth?',
          options: ['\\(0.30c\\)', '\\(0.42c\\)', '\\(0.86c\\)', '\\(1.1c\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(u = \\frac{u\' + v}{1 + \\frac{u\'v}{c^{2}}} = \\frac{0.40c + 0.70c}{1 + 0.40 \\times 0.70}\\) = \\(\\frac{1.10c}{1.28}\\) = \\(0.86c\\).'
        },
        {
          text: 'An observer moves directly away from a lamp at \\(0.50c\\). What speed does the observer measure for the light from the lamp?',
          options: ['\\(0.50c\\)', '\\(0.67c\\)', '\\(1.5c\\)', '\\(c\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'The second postulate: \\(c\\) for every inertial observer.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A moving walkway in an airport carries people at a constant 0.75~m~s^{-1} relative to the ground. Frame S is fixed to the ground and frame S′ to the walkway, both with the \\(x\\) axis along the direction of the walkway. A traveler starts at the common origin at \\(t = 0\\) and walks forward along the walkway at 1.25~m~s^{-1} relative to the walkway.',
          body: [
            {
              part: 'State what is meant by an inertial reference frame.',
              marks: 1, lines: 2,
              scheme: 'A frame that is not accelerating, in which Newton’s first law holds (1)'
            },
            {
              part: 'Calculate the velocity of the traveler relative to the ground.',
              marks: 1, lines: 2,
              scheme: '\\(u = u\' + v = 1.25 + 0.75\\) = **2.0~m~s^{-1}** (1)'
            },
            {
              part: 'At \\(t = 12\\)~s the traveler drops a ticket, at \\(x = 24\\)~m. Calculate the position \\(x\'\\) of this event in frame S′, and state its time \\(t\'\\).',
              marks: 3, lines: 3,
              scheme: ['\\(x\' = x - vt = 24 - 0.75 \\times 12\\) (1); = **15~m** (1)', '\\(t\' = t\\) = **12~s** (1)']
            },
            {
              part: 'Another person walks beside the walkway, on the ground, in the opposite direction at 1.25~m~s^{-1}. Determine the velocity of this person relative to the walkway.',
              marks: 2, lines: 3,
              scheme: ['\\(u = -1.25\\)~m~s^{-1} (1)', '\\(u\' = u - v = -1.25 - 0.75\\) = **−2.0~m~s^{-1}**, against the direction of the walkway (1)']
            },
            {
              part: 'The traveler speeds up. Explain why the acceleration of the traveler is the same in both frames.',
              marks: 2, lines: 3,
              scheme: ['\\(u\' = u - v\\) with \\(v\\) constant, so any change in \\(u\\) is the same change in \\(u\'\\) (1)', 'The time taken is the same in both frames, \\(t\' = t\\), so \\(\\dfrac{\\Delta u\'}{\\Delta t\'} = \\dfrac{\\Delta u}{\\Delta t}\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A spacecraft moves directly away from the Earth at \\(0.25c\\). It sends a pulse of light back toward the Earth.',
          body: [
            {
              part: 'State the speed of the pulse relative to the Earth predicted by Galilean velocity addition.',
              marks: 1, lines: 2,
              scheme: '\\(c - 0.25c\\) = **\\(0.75c\\)** (1)'
            },
            {
              part: 'State the speed of the pulse measured on the Earth.',
              marks: 1, lines: 1,
              scheme: '**\\(c\\)** (1)'
            },
            {
              part: 'State the two postulates of special relativity.',
              marks: 2, lines: 4,
              scheme: ['The laws of physics are the same in all inertial frames (1)', 'The speed of light in a vacuum is the same in all inertial frames, whatever the motion of the source or observer (1)']
            },
            {
              part: 'Maxwell’s theory of electromagnetism gives a value for the speed of light. Explain why, if Maxwell’s theory is a law of physics, the second postulate follows from the first.',
              marks: 2, lines: 4,
              scheme: ['By the first postulate, Maxwell’s theory holds in every inertial frame (1)', 'So it gives the same speed of light, \\(c\\), in every inertial frame (1)']
            },
            {
              part: 'Explain why an observer on the Earth and an observer on the spacecraft must disagree about distances or times.',
              marks: 2, lines: 4,
              scheme: ['Speed is distance divided by time, and both measure the same speed \\(c\\) for the same pulse (1)', 'But they are moving relative to each other, so the pulse travels different distances, or takes different times, between the same two events for each of them; times or distances, or both, cannot be absolute (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The table gives the Lorentz factor \\(\\gamma\\) for some speeds \\(v\\). The first four points are plotted on the graph.',
          body: [
            {
              table: {
                head: ['\\(\\dfrac{v}{c}\\)', '0', '0.20', '0.40', '0.60', '0.80', '0.90', '0.95'],
                rows: [['\\(\\gamma\\)', '1.00', '1.02', '1.09', '1.25', '1.67', '2.29', '3.20']]
              }
            },
            {
              figure: 'graph', size: [118, 52],
              x: { min: 0, max: 1, major: 0.1, minor: 5, label: '*v* / *c*', decimals: 1 },
              y: { min: 1, max: 3.5, major: 0.5, minor: 5, label: '*γ*', decimals: 1 },
              points: [[0, 1.0], [0.2, 1.02], [0.4, 1.09], [0.6, 1.25]]
            },
            {
              part: 'Plot the remaining points and draw a smooth curve through all of them.',
              marks: 2,
              scheme: ['The three points correct to within half a small square (1)', 'A smooth curve through all the points, rising ever more steeply (1)']
            },
            {
              part: 'Use the graph to estimate the speed at which \\(\\gamma\\) = 2.0, and check your answer by calculation.',
              marks: 2, lines: 2,
              scheme: ['From the graph, about \\(0.87c\\) (1)', '\\(\\dfrac{v}{c} = \\sqrt{1 - \\dfrac{1}{\\gamma^{2}}} = \\sqrt{1 - 0.25}\\) = **0.87** (1)']
            },
            {
              part: 'Explain, with reference to the equation for \\(\\gamma\\), why no material body can be made to reach the speed of light.',
              marks: 2, lines: 3,
              scheme: ['As \\(v\\) approaches \\(c\\), \\(1 - \\dfrac{v^{2}}{c^{2}}\\) approaches zero and \\(\\gamma\\) grows without limit (1)', 'At \\(v = c\\), \\(\\gamma\\) is undefined, and for \\(v \\gt c\\) the square root is of a negative number: \\(c\\) is a limit that cannot be reached or passed (1)']
            }
          ]
        },
        'break',
        {
          text: 'A spacecraft passes a space station at \\(0.96c\\). Frame S is the station and frame S′ is the spacecraft. In frame S, a beacon flashes at \\(x = 3.6 \\times 10^{9}\\)~m and \\(t = 15\\)~s.',
          body: [
            {
              part: 'Show that the Lorentz factor for the spacecraft is about 3.6.',
              marks: 2, lines: 3,
              scheme: ['\\(1 - \\dfrac{v^{2}}{c^{2}} = 1 - 0.96^{2} = 0.0784\\), \\(\\sqrt{0.0784} = 0.28\\) (1)', '\\(\\gamma = \\dfrac{1}{0.28}\\) = 3.57 (1)']
            },
            {
              part: 'Calculate the position \\(x\'\\) of the flash in the spacecraft frame.',
              marks: 2, lines: 4,
              scheme: ['\\(x\' = \\gamma (x - vt)\\); \\(vt = 0.96 \\times (3.00 \\times 10^{8}) \\times 15 = 4.32 \\times 10^{9}\\)~m (1)', '\\(x\' = 3.57 \\times ((3.6 \\times 10^{9}) - (4.32 \\times 10^{9}))\\) = **\\(-2.6 \\times 10^{9}\\)~m** (1)']
            },
            {
              part: 'State what the sign of your answer to (b) shows about the flash, in the spacecraft frame.',
              marks: 1, lines: 2,
              scheme: 'The flash happens behind the spacecraft, on the negative side of its origin (1)'
            },
            {
              part: 'Calculate the time \\(t\'\\) of the flash in the spacecraft frame.',
              marks: 2, lines: 4,
              scheme: ['\\(t\' = \\gamma \\left(t - \\dfrac{vx}{c^{2}}\\right)\\); \\(\\dfrac{vx}{c^{2}} = 0.96 \\times \\dfrac{3.6 \\times 10^{9}}{3.00 \\times 10^{8}}\\) = 11.5~s (1)', '\\(t\' = 3.57 \\times (15 - 11.5)\\) = **12~s** (1)']
            },
            {
              part: 'Galilean relativity gives \\(x\' = -7.2 \\times 10^{8}\\)~m and \\(t\'\\) = 15~s. Comment on the differences between these values and your answers.',
              marks: 2, lines: 4,
              scheme: ['The Lorentz position is larger by the factor \\(\\gamma\\), because \\(v\\) is close to \\(c\\) (1)', 'The times differ: the observers do not agree on when the flash happened, although their clocks agreed at the origin (1)']
            }
          ]
        },
        'break',
        {
          text: 'Two lamps, P and Q, are at rest in frame S, \\(6.0 \\times 10^{8}\\)~m apart along the \\(x\\) axis, with Q at the larger value of \\(x\\). In frame S the lamps flash at the same time. Frame S′ moves at \\(0.80c\\) along the \\(x\\) axis.',
          body: [
            {
              part: 'Show that the time between the flashes in frame S′ is given by \\(\\Delta t\' = -\\dfrac{\\gamma v \\Delta x}{c^{2}}\\), where \\(\\Delta x\\) is the separation of the lamps in S.',
              marks: 2, lines: 4,
              scheme: ['\\(\\Delta t\' = \\gamma \\left(\\Delta t - \\dfrac{v \\Delta x}{c^{2}}\\right)\\) (1)', 'The flashes are simultaneous in S, \\(\\Delta t = 0\\), which gives the result (1)']
            },
            {
              part: 'Calculate \\(\\Delta t\'\\), the time of the flash at Q minus the time of the flash at P, in frame S′.',
              marks: 2, lines: 3,
              scheme: ['\\(\\gamma = \\dfrac{1}{\\sqrt{1 - 0.80^{2}}} = 1.67\\) (1)', '\\(\\Delta t\' = -1.67 \\times 0.80 \\times \\dfrac{6.0 \\times 10^{8}}{3.00 \\times 10^{8}}\\) = **−2.7~s** (1)']
            },
            {
              part: 'State which lamp flashes first in frame S′.',
              marks: 1, lines: 1,
              scheme: 'Q, the lamp further along the direction in which S′ moves (1). Allow ecf from (b).'
            },
            {
              part: 'Calculate the distance between the two flashes in frame S′.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta x\' = \\gamma (\\Delta x - v \\Delta t)\\), with \\(\\Delta t = 0\\) (1)', '\\(\\Delta x\' = 1.67 \\times (6.0 \\times 10^{8})\\) = **\\(1.0 \\times 10^{9}\\)~m** (1)']
            },
            {
              part: 'Two more lamps, side by side at the same value of \\(x\\), flash at the same time in S. State and explain whether they flash at the same time in S′.',
              marks: 1, lines: 2,
              scheme: 'Yes: \\(\\Delta x = 0\\) and \\(\\Delta t = 0\\), so \\(\\Delta t\' = 0\\) (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'In a particle accelerator, an electron moves along the beam line at \\(+0.90c\\) relative to the laboratory. A proton moves along the same line in the opposite direction at \\(-0.40c\\).',
          body: [
            {
              part: 'State the velocity of the electron relative to the proton predicted by Galilean relativity.',
              marks: 1, lines: 2,
              scheme: '\\(u\' = u - v = 0.90c - (-0.40c)\\) = **\\(1.30c\\)** (1)'
            },
            {
              part: 'Explain why this prediction cannot be correct.',
              marks: 1, lines: 2,
              scheme: 'It is faster than \\(c\\); no material body moves faster than \\(c\\) relative to an inertial observer (1)'
            },
            {
              part: 'Calculate the velocity of the electron relative to the proton.',
              marks: 3, lines: 5,
              scheme: ['S′ is the proton’s frame, \\(v = -0.40c\\), and \\(u = 0.90c\\) (1)', '\\(u\' = \\dfrac{u - v}{1 - \\frac{uv}{c^{2}}} = \\dfrac{0.90c + 0.40c}{1 + 0.90 \\times 0.40}\\) (1)', '\\(= \\dfrac{1.30c}{1.36}\\) = **\\(0.96c\\)** (1)']
            },
            {
              part: 'The electron emits a photon forward. Show that the speed of the photon in the frame of the proton is \\(c\\).',
              marks: 2, lines: 4,
              scheme: ['\\(u = c\\): \\(u\' = \\dfrac{c - v}{1 - \\frac{v}{c}}\\) (1)', '\\(= \\dfrac{c (c - v)}{c - v} = c\\), for any \\(v\\); here \\(\\dfrac{1.40c}{1.40} = c\\) (1)']
            },
            {
              part: 'In the frame of the proton, a second electron moves at \\(+0.60c\\). Determine its velocity in the laboratory.',
              marks: 2, lines: 4,
              scheme: ['Rearranging, \\(u = \\dfrac{u\' + v}{1 + \\frac{u\'v}{c^{2}}}\\), with \\(u\' = 0.60c\\) and \\(v = -0.40c\\) (1)', '\\(u = \\dfrac{0.20c}{1 - 0.24}\\) = **\\(0.26c\\)** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student does experiments inside a train carriage. A ball rests on a smooth horizontal table in the carriage.',
          body: [
            {
              part: 'The train moves along a straight track at constant velocity. State and explain what the ball does, as seen in the carriage.',
              marks: 2, lines: 3,
              scheme: ['It stays at rest on the table (1)', 'No resultant force acts, and the carriage is an inertial frame, so Newton’s first law holds in it (1)']
            },
            {
              part: 'The train brakes. The ball rolls forward along the table, although no horizontal force acts on it. Explain why the carriage is not an inertial frame while the train brakes.',
              marks: 2, lines: 3,
              scheme: ['The carriage is accelerating (1)', 'The ball accelerates relative to it with no resultant force, so Newton’s first law fails in the carriage frame (1)']
            },
            {
              part: 'A laboratory on the equator moves round the Earth’s axis once every 24 hours, in a circle of radius \\(6.4 \\times 10^{6}\\)~m. Calculate its centripetal acceleration.',
              marks: 2, lines: 3,
              scheme: ['\\(a = \\dfrac{4\\pi^{2} r}{T^{2}} = \\dfrac{4\\pi^{2} \\times (6.4 \\times 10^{6})}{(24 \\times 3600)^{2}}\\) (1)', '= **0.034~m~s^{-2}** (1)']
            },
            {
              part: 'Explain why a laboratory on the Earth can usually be treated as an inertial frame.',
              marks: 1, lines: 2,
              scheme: 'Its acceleration is tiny, about 0.3% of \\(g\\), so its effects are negligible in most experiments (1)'
            },
            {
              part: 'While the train moves at constant velocity, the student says that the ball at rest on the table shows that the train is not moving. Explain why the student is wrong.',
              marks: 2, lines: 4,
              scheme: ['The laws of mechanics are the same in every inertial frame, so the ball behaves the same whether the train moves or not (1)', 'No experiment inside the carriage can detect uniform motion; only motion relative to something else, such as the platform, has meaning (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A spacecraft moves away from the Earth at \\(0.60c\\). It launches probes forward at different speeds \\(u\'\\) relative to itself. The graph shows the speed \\(u\\) of a probe relative to the Earth against \\(u\'\\), from the relativistic velocity addition equation.',
          body: [
            {
              figure: 'graph', size: [110, 56],
              x: { min: 0, max: 1, major: 0.1, minor: 5, label: '*u′* / *c*', decimals: 1 },
              y: { min: 0.4, max: 1.6, major: 0.2, minor: 5, label: '*u* / *c*', decimals: 1 },
              path: [[0, 0.6], [0.1, 0.660], [0.2, 0.714], [0.3, 0.763], [0.4, 0.806], [0.5, 0.846], [0.6, 0.882], [0.7, 0.914], [0.8, 0.946], [0.9, 0.974], [1, 1]]
            },
            {
              part: 'Use the graph to state the speed of a probe launched at \\(0.40c\\) relative to the spacecraft.',
              marks: 1, lines: 1,
              scheme: 'About **\\(0.81c\\)** (1); accept \\(0.80c\\) to \\(0.82c\\)'
            },
            {
              part: 'Check your answer to (a) by calculation.',
              marks: 2, lines: 3,
              scheme: ['\\(u = \\dfrac{u\' + v}{1 + \\frac{u\'v}{c^{2}}} = \\dfrac{0.40c + 0.60c}{1 + 0.40 \\times 0.60}\\) (1)', '\\(= \\dfrac{1.00c}{1.24}\\) = **\\(0.81c\\)** (1)']
            },
            {
              part: 'Galilean relativity predicts \\(u = u\' + 0.60c\\). Draw this prediction on the graph.',
              marks: 2,
              scheme: ['A straight line of gradient 1 (1)', 'Through (0, 0.60) and (1.0, 1.60), meeting the curve at \\(u\' = 0\\) (1)']
            },
            {
              part: 'State the range of \\(u\'\\) for which the Galilean prediction is faster than light.',
              marks: 1, lines: 2,
              scheme: '\\(u\' \\gt 0.40c\\) (1)'
            },
            {
              part: 'State the value of \\(u\\) when \\(u\'\\) = \\(c\\), and explain its significance.',
              marks: 2, lines: 2,
              scheme: ['\\(u = c\\) (1)', 'A light pulse sent from the spacecraft has speed \\(c\\) relative to the Earth too: the second postulate (1)']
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
          text: 'At \\(t = t\' = 0\\) a pulse of light leaves the common origin of frames S and S′ and travels along the positive \\(x\\) axis. In frame S its position is \\(x = ct\\).',
          body: [
            {
              part: 'Use the Galilean transformations to show that the speed of the pulse in S′ would be \\(c - v\\).',
              marks: 2, lines: 3,
              scheme: ['\\(x\' = ct - vt\\) and \\(t\' = t\\) (1)', '\\(\\dfrac{x\'}{t\'} = \\dfrac{(c - v)t}{t} = c - v\\) (1)']
            },
            {
              part: 'Use the Lorentz transformations to show that the speed of the pulse in S′ is \\(c\\).',
              marks: 3, lines: 6,
              scheme: ['\\(x\' = \\gamma (ct - vt) = \\gamma t (c - v)\\) (1)', '\\(t\' = \\gamma \\left(t - \\dfrac{vct}{c^{2}}\\right) = \\gamma t \\left(1 - \\dfrac{v}{c}\\right) = \\dfrac{\\gamma t (c - v)}{c}\\) (1)', '\\(\\dfrac{x\'}{t\'} = \\gamma t (c - v) \\times \\dfrac{c}{\\gamma t (c - v)} = c\\) (1)']
            },
            {
              part: 'A detector at rest in S at \\(x = 9.0 \\times 10^{8}\\)~m receives the pulse. Frame S′ moves at \\(0.50c\\). Determine the coordinates \\(x\'\\) and \\(t\'\\) of the detection in S′, and show that they agree with your answer to (b).',
              marks: 4, lines: 7,
              scheme: ['\\(t = \\dfrac{x}{c}\\) = 3.0~s and \\(\\gamma = \\dfrac{1}{\\sqrt{1 - 0.50^{2}}}\\) = 1.155 (1)', '\\(x\' = 1.155 \\times ((9.0 \\times 10^{8}) - 0.50 \\times (3.00 \\times 10^{8}) \\times 3.0)\\) = **\\(5.2 \\times 10^{8}\\)~m** (1)', '\\(t\' = 1.155 \\times (3.0 - 0.50 \\times 3.0)\\) = **1.7~s** (1)', '\\(\\dfrac{x\'}{t\'} = \\dfrac{5.2 \\times 10^{8}}{1.73}\\) = \\(3.0 \\times 10^{8}\\)~m~s^{-1} = \\(c\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A three-stage spacecraft is designed to reach a high speed relative to the Earth. Stage 1 moves away from the Earth at \\(0.60c\\). It launches stage 2 forward at \\(0.60c\\) relative to stage 1, and stage 2 then launches stage 3 forward at \\(0.60c\\) relative to stage 2.',
          body: [
            {
              part: 'Determine the speed of stage 3 relative to the Earth, and compare it with the Galilean prediction.',
              marks: 4, lines: 6,
              scheme: ['Stage 2: \\(\\dfrac{0.60c + 0.60c}{1 + 0.60 \\times 0.60} = \\dfrac{1.20c}{1.36}\\) = \\(0.88c\\) (1)', 'Stage 3: \\(\\dfrac{0.882c + 0.60c}{1 + 0.882 \\times 0.60}\\) (1); = **\\(0.97c\\)** (1)', 'Galilean: \\(3 \\times 0.60c = 1.8c\\), faster than light (1)']
            },
            {
              part: 'Stage 3 must reach \\(0.99c\\) relative to the Earth. Determine the speed at which stage 2 must launch it.',
              marks: 2, lines: 3,
              scheme: ['In the frame of stage 2: \\(u\' = \\dfrac{u - v}{1 - \\frac{uv}{c^{2}}} = \\dfrac{0.99c - 0.882c}{1 - 0.99 \\times 0.882}\\) (1)', '= **\\(0.85c\\)** (1). Allow ecf from (a).']
            },
            {
              part: 'Each launch combines two speeds as \\(u = \\dfrac{u\' + v}{1 + \\frac{u\'v}{c^{2}}}\\), where \\(u\'\\) and \\(v\\) are both less than \\(c\\). By considering \\(c - u\\), show that \\(u\\) is also less than \\(c\\), however many stages are used.',
              marks: 3, lines: 7,
              scheme: ['\\(c - u = \\dfrac{c + \\frac{u\'v}{c} - u\' - v}{1 + \\frac{u\'v}{c^{2}}}\\) (1)', 'The top is \\(\\dfrac{(c - u\')(c - v)}{c}\\), which is positive, and so is the bottom (1)', 'So \\(u \\lt c\\) after every stage, and each stage starts below \\(c\\): no number of stages reaches \\(c\\) (1)']
            }
          ]
        }
      ]
    }
  ]
});
