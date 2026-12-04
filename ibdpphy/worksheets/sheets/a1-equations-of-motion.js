// A.1 deck slides 20–31 (Part 3): the four equations of motion for uniform acceleration, free fall and measuring g.
// About 30 minutes.
Worksheet({
  header: 'DP Physics',
  kind: 'Classwork',
  title: 'Equations of motion',
  file: 'A.1 - Equations of Motion',
  footer: 'Equations of Motion, DP Physics: Classwork',
  endLabel: 'End of classwork',
  minutes: 30,
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use *g* = 9.8~m~s^{-2} and ignore air resistance.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'The equations of motion *v* = *u* + *at* and *v*^{2} − *u*^{2} = 2*as* can be used only when',
          options: ['the velocity is constant.', 'the acceleration is constant.', 'the body starts from rest.', 'the resultant force is zero.'],
          columns: 2,
          answer: 'B',
          scheme: 'They assume uniform acceleration.'
        },
        {
          text: 'A car accelerates uniformly from rest. It travels 20~m in the first 2.0~s. How far does it travel in the first 4.0~s?',
          options: ['40~m', '60~m', '80~m', '160~m'],
          columns: 2,
          answer: 'C',
          scheme: '*s* = ½*at*^{2}: twice the time, four times the distance.'
        },
        {
          text: 'A stone is dropped from rest from a bridge and hits the water 2.5~s later. What is the height of the bridge above the water?',
          options: ['12~m', '25~m', '31~m', '61~m'],
          columns: 2,
          answer: 'C',
          scheme: '*s* = *ut* + ½*at*^{2} = ½ × 9.8 × 2.5^{2} = 31~m.'
        },
        {
          text: 'A ball is thrown vertically upward. Which gives the velocity and the acceleration of the ball at its highest point?',
          optionHead: ['Velocity', 'Acceleration'],
          options: [
            ['zero', 'zero'],
            ['zero', '9.8~m~s^{-2} downward'],
            ['maximum', 'zero'],
            ['zero', '9.8~m~s^{-2} upward']
          ],
          answer: 'B',
          scheme: 'At rest for an instant; *g* still acts downward.'
        },
        'break',
        {
          text: 'A car brakes with the same constant deceleration from two different speeds, 20~m~s^{-1} and 30~m~s^{-1}. What is \\frac{braking distance from 30~m~s^{-1}}{braking distance from 20~m~s^{-1}}?',
          options: ['1.5', '2.25', '3.0', '4.5'],
          columns: 2,
          answer: 'B',
          scheme: '*v*^{2} − *u*^{2} = 2*as* with *v* = 0, so *s* is proportional to *u*^{2}: \\frac{30^{2}}{20^{2}} = 2.25.'
        },
        {
          text: 'A cyclist slows uniformly from 12~m~s^{-1} to 4.0~m~s^{-1} over a distance of 32~m. What is the magnitude of the acceleration?',
          options: ['0.25~m~s^{-2}', '1.0~m~s^{-2}', '2.0~m~s^{-2}', '4.0~m~s^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '*v*^{2} − *u*^{2} = 2*as*: 16 − 144 = 2 × *a* × 32, so *a* = −2.0~m~s^{-2}.'
        }
      ]
    },
    {
      title: 'Structured questions',
      items: [
        {
          text: 'A train starts from rest and accelerates uniformly at 0.60~m~s^{-2} until it reaches a speed of 18~m~s^{-1}.',
          body: [
            {
              part: 'Calculate the time taken to reach 18~m~s^{-1}.',
              marks: 2, lines: 2,
              scheme: ['*v* = *u* + *at*: 18 = 0 + 0.60*t* (1); *t* = **30~s** (1)']
            },
            {
              part: 'Calculate the distance traveled in this time.',
              marks: 2, lines: 2,
              scheme: ['*v*^{2} − *u*^{2} = 2*as*: *s* = \\frac{18^{2}}{2 × 0.60} (1); = **270~m** (1)']
            },
            { p: 'The train then travels at 18~m~s^{-1} before braking with a uniform deceleration of 0.90~m~s^{-2} to stop at the next station. The stations are 1500~m apart.' },
            {
              part: 'Determine the total time for the journey between the stations.',
              marks: 3, lines: 4,
              scheme: ['Braking: *s* = \\frac{18^{2}}{2 × 0.90} = 180~m, *t* = \\frac{18}{0.90} = 20~s (1)', 'Steady: \\frac{1500 − 270 − 180}{18} = 58~s (1); total **108~s** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A ball is thrown vertically upward at 12~m~s^{-1} from a balcony 15~m above the ground. It misses the balcony on the way down and lands on the ground.',
          body: [
            {
              part: 'Calculate the maximum height of the ball above the ground.',
              marks: 2, lines: 3,
              scheme: ['*v*^{2} − *u*^{2} = 2*as*: rise = \\frac{12^{2}}{2 × 9.8} = 7.3~m (1); height = **22~m** (1)']
            },
            {
              part: 'Calculate the speed of the ball as it hits the ground.',
              marks: 2, lines: 3,
              scheme: ['*v*^{2} − *u*^{2} = 2*as*: *v*^{2} = 12^{2} + 2 × 9.8 × 15 (1); *v* = **21~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the time from the throw until the ball hits the ground.',
              marks: 2, lines: 3,
              scheme: ['*v* = *u* + *at* with up positive: −20.9 = 12 − 9.8*t* (1); *t* = **3.4~s** (1). Allow ecf from (b).']
            },
            {
              part: 'Sketch a graph to show how the velocity of the ball varies with time from the throw until it hits the ground. Take upward as positive.',
              marks: 2, box: { height: 42 },
              scheme: 'Straight line falling from +12~m~s^{-1} (1); through zero at 1.2~s to −21~m~s^{-1} at 3.4~s (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student measures the acceleration of free fall *g*. A steel ball is released from rest and its time *t* to fall through a height *h* is measured for several heights. The graph shows *h* against *t*^{2}.',
          body: [
            {
              figure: 'graph', size: [120, 68],
              x: { min: 0, max: 0.25, major: 0.05, minor: 5, label: '*t*^{2} / s^{2}', decimals: 2 },
              y: { min: 0, max: 1.2, major: 0.2, minor: 4, label: '*h* / m', decimals: 1 },
              points: [[0.041, 0.20], [0.083, 0.41], [0.123, 0.59], [0.166, 0.81], [0.205, 0.99]],
              line: [[0, 0], [0.24, 1.164]]
            },
            {
              part: 'Show that the gradient of the line is \\frac{*g*}{2}.',
              marks: 1, lines: 2,
              scheme: '*h* = ½*gt*^{2}: *h* against *t*^{2} has gradient ½*g* (1)'
            },
            {
              part: 'Determine a value for *g* from the graph.',
              marks: 2, lines: 3,
              scheme: 'Gradient \\frac{1.16}{0.24} = 4.85~m~s^{-2} (1); *g* = 2 × gradient = **9.7~m~s^{-2}** (1). Allow 9.5 to 9.9.'
            },
            {
              part: 'Outline why a graph of several heights gives a better value of *g* than a single drop.',
              marks: 1, lines: 2,
              scheme: 'It averages out random scatter in the times (1)'
            }
          ]
        }
      ]
    }
  ]
});
