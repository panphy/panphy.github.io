// A.1 deck slides 20–31 (Part 3): the four equations of motion for uniform acceleration, free fall and measuring g.
// Practice for students' own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Equations of motion',
  file: 'A.1 - Equations of Motion',
  footer: 'Equations of Motion, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~m~s^{-2} and ignore air resistance.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'The equations of motion \\(v = u + at\\) and \\(v^{2} - u^{2} = 2as\\) can be used only when',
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
          scheme: '\\(s = \\tfrac{1}{2}at^{2}\\): twice the time, four times the distance.'
        },
        {
          text: 'A stone is dropped from rest from a bridge and hits the water 2.5~s later. What is the height of the bridge above the water?',
          options: ['12~m', '25~m', '31~m', '61~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(s = ut + \\tfrac{1}{2}at^{2} = \\tfrac{1}{2} \\times 9.8 \\times 2.5^{2}\\) = 31~m.'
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
          scheme: 'At rest for an instant; \\(g\\) still acts downward.'
        },
        'break',
        {
          text: 'A car brakes with the same constant deceleration from two different speeds, 20~m~s^{-1} and 30~m~s^{-1}. What is \\(\\dfrac{\\text{braking distance from 30 m s}^{-1}}{\\text{braking distance from 20 m s}^{-1}}\\)?',
          options: ['1.5', '2.25', '3.0', '4.5'],
          columns: 2,
          answer: 'B',
          scheme: '\\(v^{2} - u^{2} = 2as\\) with \\(v = 0\\), so \\(s\\) is proportional to \\(u^{2}\\): \\(\\dfrac{30^{2}}{20^{2}} = 2.25\\).'
        },
        {
          text: 'A cyclist slows uniformly from 12~m~s^{-1} to 4.0~m~s^{-1} over a distance of 32~m. What is the magnitude of the acceleration?',
          options: ['0.25~m~s^{-2}', '1.0~m~s^{-2}', '2.0~m~s^{-2}', '4.0~m~s^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(v^{2} - u^{2} = 2as\\): \\(16 - 144 = 2 \\times a \\times 32\\), so \\(a\\) = −2.0~m~s^{-2}.'
        },
        {
          text: 'A ball is thrown vertically upward with speed \\(u\\) and caught at the height from which it was thrown. What is its time of flight?',
          options: ['\\(\\dfrac{u}{2g}\\)', '\\(\\dfrac{u}{g}\\)', '\\(\\dfrac{2u}{g}\\)', '\\(\\dfrac{u^{2}}{2g}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(v = u + at\\) with \\(v = -u\\): \\(-u = u - gt\\), so \\(t = \\dfrac{2u}{g}\\).'
        },
        {
          text: 'The velocity of a trolley increases uniformly from 4.0~m~s^{-1} to 10~m~s^{-1} in 3.0~s. What is its displacement in this time?',
          options: ['12~m', '18~m', '21~m', '30~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(s = \\dfrac{u + v}{2}t = \\dfrac{4.0 + 10}{2} \\times 3.0\\) = 21~m.'
        },
        {
          text: 'A stone is dropped from rest from a high cliff. How far does it fall during the third second of its fall?',
          options: ['4.9~m', '9.8~m', '24.5~m', '44.1~m'],
          columns: 2,
          answer: 'C',
          scheme: 'Distance after 3~s minus distance after 2~s: \\(44.1 - 19.6\\) = 24.5~m.'
        },
        'break',
        {
          text: 'A car moving at 25~m~s^{-1} brakes uniformly and stops in a distance of 50~m. What is the magnitude of its deceleration?',
          options: ['0.50~m~s^{-2}', '3.1~m~s^{-2}', '6.3~m~s^{-2}', '13~m~s^{-2}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(v^{2} - u^{2} = 2as\\): \\(0 - 25^{2} = 2a \\times 50\\), so \\(a\\) = −6.3~m~s^{-2}.'
        },
        {
          text: 'A body accelerates uniformly. Its initial velocity \\(u\\), acceleration \\(a\\) and displacement \\(s\\) are known. Which equation gives the time \\(t\\) directly, without first finding the final velocity?',
          options: ['\\(v = u + at\\)', '\\(s = \\dfrac{u + v}{2}t\\)', '\\(s = ut + \\tfrac{1}{2}at^{2}\\)', '\\(v^{2} - u^{2} = 2as\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'It is the only equation that links \\(s\\), \\(u\\), \\(a\\) and \\(t\\) without \\(v\\).'
        },
        {
          text: 'A stone is thrown vertically downward at 5.0~m~s^{-1} from a bridge. It hits the water 2.0~s later. What is the height of the bridge above the water?',
          options: ['20~m', '30~m', '39~m', '49~m'],
          columns: 2,
          answer: 'B',
          scheme: 'Down positive: \\(s = ut + \\tfrac{1}{2}at^{2} = 5.0 \\times 2.0 + \\tfrac{1}{2} \\times 9.8 \\times 2.0^{2}\\) = 30~m.'
        },
        {
          text: 'A stone is dropped from rest. What is its speed after it has fallen 20~m?',
          options: ['14~m~s^{-1}', '20~m~s^{-1}', '28~m~s^{-1}', '40~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(v^{2} - u^{2} = 2as\\): \\(v^{2} = 2 \\times 9.8 \\times 20 = 392\\), so \\(v\\) = 20~m~s^{-1}.'
        },
        {
          text: 'Two identical balls are dropped from rest from the same high window, ball Y 1.0~s after ball X. What happens to the distance between them while both are falling?',
          options: ['It decreases.', 'It stays the same.', 'It increases.', 'It increases, then stays the same.'],
          columns: 2,
          answer: 'C',
          scheme: 'X is always 9.8~m~s^{-1} faster than Y, so the gap grows.'
        },
        'break',
        {
          text: 'A body starts from rest and accelerates uniformly. It travels a distance \\(d\\) in a time \\(T\\). How long does it take to travel the first \\(\\frac{d}{2}\\)?',
          options: ['\\(\\dfrac{T}{4}\\)', '\\(\\dfrac{T}{2}\\)', '\\(\\dfrac{T}{\\sqrt{2}}\\)', '\\(\\dfrac{3T}{4}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(s = \\tfrac{1}{2}at^{2}\\): half the distance needs \\(\\dfrac{1}{\\sqrt{2}}\\) of the time.'
        },
        {
          text: 'A ball is thrown vertically upward at 20~m~s^{-1}. What is its velocity 3.0~s later?',
          options: ['9.4~m~s^{-1} upward', '9.4~m~s^{-1} downward', '29~m~s^{-1} downward', '49~m~s^{-1} downward'],
          columns: 2,
          answer: 'B',
          scheme: 'Up positive: \\(v = u + at = 20 - 9.8 \\times 3.0\\) = −9.4~m~s^{-1}.'
        },
        {
          text: 'A body falls from rest. Which graph is a straight line through the origin?',
          options: ['distance fallen against time', 'distance fallen against time\\(^{2}\\)', 'velocity against distance fallen', 'velocity\\(^{2}\\) against time'],
          columns: 2,
          answer: 'B',
          scheme: '\\(s = \\tfrac{1}{2}gt^{2}\\): \\(s\\) against \\(t^{2}\\) has gradient \\(\\tfrac{1}{2}g\\).'
        },
        {
          text: 'A body falls from rest. What is the ratio of the distances it falls in the first, second and third seconds?',
          options: ['1 : 2 : 3', '1 : 3 : 5', '1 : 4 : 9', '1 : 2 : 4'],
          columns: 2,
          answer: 'B',
          scheme: 'Totals 4.9, 19.6, 44.1~m, so each second adds 4.9, 14.7, 24.5~m: 1 : 3 : 5.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A trolley is released from rest at the top of a ramp. Light gates record the distance \\(s\\) it has moved after time \\(t\\).',
          body: [
            { table: { head: ['\\(t\\) / s', '0.50', '1.00', '1.50', '2.00'], rows: [['\\(s\\) / m', '0.10', '0.40', '0.90', '1.60']] } },
            {
              part: 'Show that the data are consistent with uniform acceleration from rest.',
              marks: 2, lines: 4,
              scheme: '\\(s = \\tfrac{1}{2}at^{2}\\) from rest, so \\(\\dfrac{s}{t^{2}}\\) should be constant (1); it is 0.40~m~s^{-2} for every row (1)'
            },
            {
              part: 'Determine the acceleration of the trolley.',
              marks: 1, lines: 2,
              scheme: '\\(a = 2 \\times 0.40\\) = **0.80~m~s^{-2}** (1)'
            },
            {
              part: 'Calculate the velocity of the trolley at 2.00~s.',
              marks: 1, lines: 2,
              scheme: '\\(v = u + at = 0.80 \\times 2.00\\) = **1.6~m~s^{-1}** (1)'
            },
            {
              part: 'The ramp is 2.5~m long. Calculate the speed of the trolley at the bottom of the ramp.',
              marks: 2, lines: 4,
              scheme: '\\(v^{2} - u^{2} = 2as\\): \\(v^{2} = 2 \\times 0.80 \\times 2.5\\) (1); \\(v\\) = **2.0~m~s^{-1}** (1). Allow ecf from (b).'
            }
          ]
        },
        'break',
        {
          text: 'A train starts from rest and accelerates uniformly at 0.60~m~s^{-2} until it reaches a speed of 18~m~s^{-1}.',
          body: [
            {
              part: 'Calculate the time taken to reach 18~m~s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(v = u + at\\): \\(18 = 0 + 0.60t\\) (1); \\(t\\) = **30~s** (1)']
            },
            {
              part: 'Calculate the distance traveled in this time.',
              marks: 2, lines: 3,
              scheme: ['\\(v^{2} - u^{2} = 2as\\): \\(s = \\dfrac{18^{2}}{2 \\times 0.60}\\) (1); = **270~m** (1)']
            },
            { p: 'The train then travels at 18~m~s^{-1} before braking with a uniform deceleration of 0.90~m~s^{-2} to stop at the next station. The stations are 1500~m apart.' },
            {
              part: 'Determine the total time for the journey between the stations.',
              marks: 3, lines: 6,
              scheme: ['Braking: \\(s = \\dfrac{18^{2}}{2 \\times 0.90}\\) = 180~m, \\(t = \\dfrac{18}{0.90}\\) = 20~s (1)', 'Steady: \\(\\dfrac{1500 - 270 - 180}{18}\\) = 58~s (1); total **108~s** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A rocket sled starts from rest on a straight track. It accelerates uniformly at 15~m~s^{-2} for 4.0~s. The engine then stops and the sled slows uniformly, coming to rest after a further 300~m.',
          body: [
            {
              part: 'Show that the speed of the sled when the engine stops is 60~m~s^{-1}.',
              marks: 1, lines: 2,
              scheme: '\\(v = u + at = 0 + 15 \\times 4.0\\) = 60~m~s^{-1} (1)'
            },
            {
              part: 'Calculate the distance traveled while the engine is on.',
              marks: 2, lines: 3,
              scheme: '\\(s = ut + \\tfrac{1}{2}at^{2} = \\tfrac{1}{2} \\times 15 \\times 4.0^{2}\\) (1); = **120~m** (1)'
            },
            {
              part: 'Calculate the magnitude of the deceleration after the engine stops.',
              marks: 2, lines: 3,
              scheme: '\\(v^{2} - u^{2} = 2as\\): \\(0 - 60^{2} = 2a \\times 300\\) (1); \\(a = -6.0\\), so **6.0~m~s^{-2}** (1)'
            },
            {
              part: 'Determine the total time for which the sled moves.',
              marks: 2, lines: 3,
              scheme: '\\(v = u + at\\): slowing takes \\(\\dfrac{60}{6.0}\\) = 10~s (1); total **14~s** (1). Allow ecf from (c).'
            },
            {
              part: 'Calculate the average speed of the sled for the whole run.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{120 + 300}{14}\\) = **30~m~s^{-1}** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'A driver is traveling at 20~m~s^{-1} and sees a fallen tree across the road 50~m ahead. The driver’s reaction time is 0.70~s. The car then brakes with a uniform deceleration of 6.0~m~s^{-2}.',
          body: [
            {
              part: 'Calculate the distance the car travels during the reaction time.',
              marks: 1, lines: 2,
              scheme: '\\(20 \\times 0.70\\) = **14~m** (1)'
            },
            {
              part: 'Calculate the braking distance of the car.',
              marks: 2, lines: 3,
              scheme: '\\(v^{2} - u^{2} = 2as\\): \\(s = \\dfrac{20^{2}}{2 \\times 6.0}\\) (1); = **33~m** (1)'
            },
            {
              part: 'Determine whether the car stops before it reaches the tree.',
              marks: 1, lines: 2,
              scheme: '\\(14 + 33\\) = 47~m &lt; 50~m: it **stops** about 3~m short (1). Allow ecf.'
            },
            {
              part: 'A tired driver has a reaction time of 1.2~s. Determine the speed at which this driver’s car hits the tree, for the same initial speed and deceleration.',
              marks: 3, lines: 5,
              scheme: ['Reaction distance 24~m, so braking lasts \\(50 - 24\\) = 26~m (1)', '\\(v^{2} - u^{2} = 2as\\): \\(v^{2} = 20^{2} - 2 \\times 6.0 \\times 26 = 88\\) (1); \\(v\\) = **9.4~m~s^{-1}** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A car waits at a traffic light. When the light turns green, the car accelerates uniformly at 2.5~m~s^{-2}. At that instant a truck passes the car, moving at a constant 15~m~s^{-1} in the same direction.',
          body: [
            {
              part: 'Calculate the time taken for the car to catch up with the truck.',
              marks: 2, lines: 3,
              scheme: 'Equal displacements: \\(15t = \\tfrac{1}{2} \\times 2.5 \\times t^{2}\\) (1); \\(t\\) = **12~s** (1)'
            },
            {
              part: 'Calculate the distance from the traffic light at which the car catches the truck.',
              marks: 1, lines: 2,
              scheme: '\\(15 \\times 12\\) = **180~m** (1). Allow ecf from (a).'
            },
            {
              part: 'Calculate the speed of the car as it catches the truck.',
              marks: 1, lines: 2,
              scheme: '\\(v = u + at = 2.5 \\times 12\\) = **30~m~s^{-1}** (1). Allow ecf from (a).'
            },
            {
              part: 'On the same axes, sketch velocity–time graphs for the car and the truck from the green light until the car catches the truck.',
              marks: 2, box: { height: 42 },
              scheme: 'Truck: horizontal line at 15~m~s^{-1} (1); car: straight line from the origin to 30~m~s^{-1} at 12~s, crossing the truck’s line at 6~s (1)'
            },
            {
              part: 'Determine the greatest distance between the car and the truck before the car catches up.',
              marks: 2, lines: 3,
              scheme: 'Greatest when the velocities are equal, at 6.0~s (1); \\(15 \\times 6.0 - \\tfrac{1}{2} \\times 2.5 \\times 6.0^{2}\\) = **45~m** (1)'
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
              scheme: ['\\(v^{2} - u^{2} = 2as\\): rise = \\(\\dfrac{12^{2}}{2 \\times 9.8}\\) = 7.3~m (1); height = **22~m** (1)']
            },
            {
              part: 'Calculate the speed of the ball as it hits the ground.',
              marks: 2, lines: 3,
              scheme: ['\\(v^{2} - u^{2} = 2as\\): \\(v^{2} = 12^{2} + 2 \\times 9.8 \\times 15\\) (1); \\(v\\) = **21~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the time from the throw until the ball hits the ground.',
              marks: 2, lines: 3,
              scheme: ['\\(v = u + at\\) with up positive: \\(-20.9 = 12 - 9.8t\\) (1); \\(t\\) = **3.4~s** (1). Allow ecf from (b).']
            },
            {
              part: 'Sketch a graph to show how the velocity of the ball varies with time from the throw until it hits the ground. Take upward as positive.',
              marks: 2, box: { height: 50 },
              scheme: 'Straight line falling from +12~m~s^{-1} (1); through zero at 1.2~s to −21~m~s^{-1} at 3.4~s (1)'
            }
          ]
        },
        'break',
        {
          text: 'A hot-air balloon rises vertically at a constant 4.0~m~s^{-1}. When it is 40~m above the ground, a sandbag is released from the basket.',
          body: [
            {
              part: 'State the velocity of the sandbag at the instant it is released.',
              marks: 1, lines: 2,
              scheme: '**4.0~m~s^{-1} upward**, the velocity of the balloon (1)'
            },
            {
              part: 'Calculate the speed of the sandbag as it hits the ground.',
              marks: 2, lines: 4,
              scheme: '\\(v^{2} - u^{2} = 2as\\): \\(v^{2} = 4.0^{2} + 2 \\times 9.8 \\times 40\\) (1); \\(v\\) = **28~m~s^{-1}** (1)'
            },
            {
              part: 'Calculate the time between the release and the sandbag hitting the ground.',
              marks: 2, lines: 4,
              scheme: '\\(v = u + at\\), up positive: \\(-28.3 = 4.0 - 9.8t\\) (1); \\(t\\) = **3.3~s** (1). Allow ecf from (b).'
            },
            {
              part: 'Calculate the height of the balloon when the sandbag hits the ground.',
              marks: 1, lines: 2,
              scheme: '\\(40 + 4.0 \\times 3.3\\) = **53~m** (1). Allow ecf from (c).'
            },
            {
              part: 'Determine the total distance traveled by the sandbag.',
              marks: 2, lines: 4,
              scheme: 'Rise after release \\(\\dfrac{4.0^{2}}{2 \\times 9.8}\\) = 0.82~m (1); \\(0.82 + 0.82 + 40\\) = **42~m** (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student measures the acceleration of free fall \\(g\\). A steel ball is released from rest and its time \\(t\\) to fall through a height \\(h\\) is measured for several heights. The graph shows \\(h\\) against \\(t^{2}\\).',
          body: [
            {
              figure: 'graph', size: [120, 62],
              x: { min: 0, max: 0.25, major: 0.05, minor: 5, label: '*t*^{2} / s^{2}', decimals: 2 },
              y: { min: 0, max: 1.2, major: 0.2, minor: 4, label: '*h* / m', decimals: 1 },
              points: [[0.041, 0.20], [0.083, 0.41], [0.123, 0.59], [0.166, 0.81], [0.205, 0.99]],
              line: [[0, 0], [0.24, 1.164]]
            },
            {
              part: 'Show that the gradient of the line is \\(\\frac{g}{2}\\).',
              marks: 1, lines: 2,
              scheme: '\\(h = \\tfrac{1}{2}gt^{2}\\): \\(h\\) against \\(t^{2}\\) has gradient \\(\\tfrac{1}{2}g\\) (1)'
            },
            {
              part: 'Determine a value for \\(g\\) from the graph.',
              marks: 2, lines: 3,
              scheme: 'Gradient \\(\\dfrac{1.16}{0.24}\\) = 4.85~m~s^{-2} (1); \\(g = 2 \\times \\text{gradient}\\) = **9.7~m~s^{-2}** (1). Allow 9.5 to 9.9.'
            },
            {
              part: 'Outline why a graph of several heights gives a better value of \\(g\\) than a single drop.',
              marks: 1, lines: 3,
              scheme: 'It averages out random scatter in the times (1)'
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
          text: 'Ball X is released from rest at the top of a tower 30~m high. At the same instant, ball Y is thrown vertically upward at 20~m~s^{-1} from the ground directly below X. The balls move along the same vertical line and collide.',
          schemeBreak: true,
          body: [
            {
              part: 'Determine the time after release at which the balls collide, and their height above the ground when they do.',
              marks: 4, lines: 8,
              scheme: ['X falls \\(s = ut + \\tfrac{1}{2}at^{2} = 4.9t^{2}\\) (1); Y rises \\(s = 20t - 4.9t^{2}\\) (1)', 'They meet when the two add to 30~m: \\(20t = 30\\), so \\(t\\) = **1.5~s** (1)', 'Height \\(20 \\times 1.5 - 4.9 \\times 1.5^{2}\\) = **19~m** (1)']
            },
            {
              part: 'Determine the velocity of each ball just before they collide.',
              marks: 2, lines: 4,
              scheme: 'X: \\(v = u + at = 9.8 \\times 1.5\\) = **15~m~s^{-1} downward** (1); Y: \\(v = 20 - 9.8 \\times 1.5\\) = **5.3~m~s^{-1} upward** (1). Allow ecf from (a).'
            },
            {
              part: 'The experiment is repeated on the Moon, with the same height and launch speed. Explain why the balls collide at the same time as on the Earth.',
              marks: 2, lines: 4,
              scheme: 'Both balls have the same acceleration, so the velocity of Y relative to X stays 20~m~s^{-1} (1); the 30~m gap closes in \\(\\dfrac{30}{20}\\) = 1.5~s whatever the value of \\(g\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student drops a stone from rest down a well and hears the splash 2.5~s after letting go. The speed of sound in air is 340~m~s^{-1}.',
          body: [
            {
              part: 'Show that the well would be about 31~m deep if the sound reached the student instantly.',
              marks: 1, lines: 2,
              scheme: '\\(s = \\tfrac{1}{2}gt^{2} = \\tfrac{1}{2} \\times 9.8 \\times 2.5^{2}\\) = 30.6~m (1)'
            },
            {
              part: 'Determine the depth of the well, allowing for the time the sound takes to travel up it.',
              marks: 4, lines: 8,
              scheme: ['Fall time \\(t_{1}\\): depth \\(d = \\tfrac{1}{2}gt_{1}^{2}\\) (1); sound time \\(\\dfrac{d}{340}\\), so \\(t_{1} + \\dfrac{d}{340} = 2.5\\) (1)', '\\(4.9t_{1}^{2} + 340t_{1} - 850 = 0\\), so \\(t_{1}\\) = 2.42~s (1); \\(d = 4.9 \\times 2.42^{2}\\) = **29~m** (1). Accept a correct iteration.']
            },
            {
              part: 'Calculate the percentage by which the answer to (a) overestimates the depth.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{30.6 - 28.6}{28.6} \\times 100\\) = **7%** (1). Allow ecf from (b).'
            },
            {
              part: 'Air resistance on the stone is not negligible. State and explain whether the true depth is greater or less than your answer to (b).',
              marks: 2, lines: 4,
              scheme: 'The stone accelerates less than \\(g\\), so it takes longer to fall a given depth (1); a smaller depth fits the 2.5~s total, so the true depth is **less** (1)'
            }
          ]
        }
      ]
    }
  ]
});
