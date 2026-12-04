// A.1 deck slides 32–45 (Part 4): projectiles launched horizontally and at an angle, the effect of fluid resistance
// and terminal velocity. About 30 minutes.
Worksheet({
  header: 'DP Physics',
  kind: 'Classwork',
  title: 'Projectile motion',
  file: 'A.1 - Projectile Motion',
  footer: 'Projectile Motion, DP Physics: Classwork',
  endLabel: 'End of classwork',
  minutes: 30,
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use *g* = 9.8~m~s^{-2}. Ignore air resistance unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'A ball is kicked at an angle above the horizontal. Which quantity stays constant during its flight?',
          options: ['the speed', 'the vertical component of velocity', 'the horizontal component of velocity', 'the kinetic energy'],
          columns: 2,
          answer: 'C',
          scheme: 'No horizontal force acts.'
        },
        {
          text: 'Ball P is dropped from rest from the edge of a table. At the same instant, an identical ball Q rolls off the same edge horizontally at 3.0~m~s^{-1}. Which statement is correct?',
          options: ['P lands first.', 'P and Q land at the same time.', 'Q lands first.', 'Which lands first depends on the mass of the balls.'],
          answer: 'B',
          scheme: 'Same vertical motion: *u*_{y} = 0 and *a* = *g*.'
        },
        {
          text: 'A ball rolls horizontally off a table 0.80~m high and lands 1.2~m from the foot of the table. What was its speed as it left the table?',
          options: ['1.5~m~s^{-1}', '2.2~m~s^{-1}', '3.0~m~s^{-1}', '4.0~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '0.80 = ½ × 9.8*t*^{2} gives *t* = 0.40~s; *u* = \\frac{1.2}{0.40} = 3.0~m~s^{-1}.'
        },
        {
          text: 'A projectile is launched from level ground at 25~m~s^{-1} at 53° above the horizontal. What is its speed at the highest point of its path?',
          options: ['0', '15~m~s^{-1}', '20~m~s^{-1}', '25~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Horizontal component only: 25 cos 53° = 15~m~s^{-1}.'
        },
        'break',
        {
          text: 'A projectile is launched from level ground. The launch speed is doubled and the angle is unchanged. By what factor does the range increase?',
          options: ['√2', '2', '4', '8'],
          columns: 2,
          answer: 'C',
          scheme: 'Twice the time at twice the horizontal speed.'
        },
        {
          text: 'A ball falls from rest through air and reaches terminal velocity. How does its acceleration change during the fall?',
          options: [
            'It stays equal to *g*.',
            'It decreases from *g* to zero.',
            'It increases from zero to *g*.',
            'It decreases from *g* to a constant value that is not zero.'
          ],
          answer: 'B',
          scheme: 'Resultant force falls to zero as resistance grows.'
        }
      ]
    },
    {
      title: 'Structured questions',
      items: [
        {
          text: 'A skydiver jumps from a hovering helicopter and falls vertically. Air resistance on the skydiver increases with speed.',
          body: [
            {
              part: 'Explain why the skydiver reaches a terminal velocity.',
              marks: 3, lines: 5,
              scheme: ['Air resistance increases with speed (1); so the resultant force and acceleration decrease (1)', 'Air resistance equals weight: zero resultant force, constant velocity (1)']
            },
            {
              part: 'The skydiver opens a parachute. State and explain what happens to the velocity of the skydiver.',
              marks: 2, lines: 4,
              scheme: 'Air resistance exceeds weight: slows down (1) to a lower terminal velocity (1)'
            }
          ]
        },
        'break',
        {
          text: 'A tennis ball is hit horizontally at 24~m~s^{-1} from a height of 2.5~m above level ground.',
          body: [
            { figure: 'horizontalLaunch', height: '2.5~m', speed: '24~m~s^{-1}' },
            {
              part: 'Calculate the time taken for the ball to reach the ground.',
              marks: 2, lines: 3,
              scheme: ['Vertical, *u* = 0: *s* = *ut* + ½*at*^{2}, so 2.5 = ½ × 9.8*t*^{2} (1); *t* = **0.71~s** (1)']
            },
            {
              part: 'Calculate the horizontal distance traveled by the ball before it lands.',
              marks: 1, lines: 2,
              scheme: '24 × 0.714 = **17~m** (1). Allow ecf from (a).'
            },
            {
              part: 'Determine the magnitude and direction of the velocity of the ball as it lands.',
              marks: 3, lines: 5,
              scheme: ['*v* = *u* + *at* = 9.8 × 0.714 = 7.0~m~s^{-1} (1); √(24^{2} + 7.0^{2}) = **25~m~s^{-1}** (1)', 'tan *θ* = \\frac{7.0}{24}: **16° below the horizontal** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A football is kicked from level ground at 18~m~s^{-1} at 40° above the horizontal.',
          body: [
            { figure: 'angledLaunch', angle: 40, speed: '18~m~s^{-1}', label: '40°' },
            {
              part: 'Calculate the horizontal and vertical components of the initial velocity.',
              marks: 2, lines: 2,
              scheme: 'Horizontal 18 cos 40° = **13.8~m~s^{-1}** (1); vertical 18 sin 40° = **11.6~m~s^{-1}** (1)'
            },
            {
              part: 'Calculate the maximum height reached by the football.',
              marks: 2, lines: 3,
              scheme: ['*v*^{2} − *u*^{2} = 2*as* with *v* = 0: *s* = \\frac{11.6^{2}}{2 × 9.8} (1); = **6.8~m** (1)']
            },
            {
              part: 'Calculate the range of the football.',
              marks: 2, lines: 3,
              scheme: ['Flight time 2 × \\frac{11.6}{9.8} = 2.36~s (1); range 13.8 × 2.36 = **33~m** (1)']
            },
            {
              part: 'A wall 3.0~m high stands 28~m from where the ball is kicked. Determine whether the football passes over the wall.',
              marks: 3, lines: 4,
              scheme: ['Time to the wall \\frac{28}{13.8} = 2.03~s (1)', '*s* = *ut* + ½*at*^{2} = 11.6 × 2.03 − ½ × 9.8 × 2.03^{2} = 3.3~m (1); 3.3~m &gt; 3.0~m: it **passes over** (1)']
            }
          ]
        }
      ]
    }
  ]
});
