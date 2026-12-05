// A.1 deck slides 3–19 (Parts 1 and 2): distance and displacement, speed and velocity, average and instantaneous,
// acceleration, displacement–time, velocity–time and acceleration–time graphs, non-uniform acceleration.
// Practice for students' own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Describing motion and motion graphs',
  file: 'A.1 - Describing Motion and Motion Graphs',
  footer: 'Describing Motion and Motion Graphs, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which pair contains two vector quantities?',
          options: ['speed and acceleration', 'displacement and velocity', 'distance and velocity', 'speed and displacement'],
          columns: 2,
          answer: 'B',
          scheme: 'Speed and distance are scalars.'
        },
        {
          text: 'A hiker walks 5.0~km south and then 12~km east. The walk takes 3.0~hours. What is the magnitude of the hiker’s average velocity?',
          options: ['2.3~km~h^{-1}', '4.3~km~h^{-1}', '5.7~km~h^{-1}', '13~km~h^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Displacement \\(\\sqrt{5.0^{2} + 12^{2}}\\) = 13~km, in 3.0~h.'
        },
        {
          text: 'At one instant a body has a velocity of −4.0~m~s^{-1} and an acceleration of +2.0~m~s^{-2}. Which describes the motion at that instant?',
          options: [
            'moving in the negative direction and speeding up',
            'moving in the negative direction and slowing down',
            'moving in the positive direction and slowing down',
            'moving in the positive direction and speeding up'
          ],
          answer: 'B',
          scheme: 'Acceleration opposite to velocity: slowing down.'
        },
        {
          text: 'What does the area under an acceleration–time graph represent?',
          options: ['displacement', 'velocity', 'change in velocity', 'change in displacement'],
          columns: 2,
          answer: 'C',
          scheme: 'Area = acceleration × time = \\(\\Delta v\\).'
        },
        'break',
        {
          text: 'The speed of a car increases uniformly from 6.0~m~s^{-1} to 18~m~s^{-1} in 8.0~s. What distance does the car travel in this time?',
          options: ['48~m', '96~m', '144~m', '192~m'],
          columns: 2,
          answer: 'B',
          scheme: 'Area of the trapezium: \\(12 \\times 8.0\\) = 96~m.'
        },
        {
          text: 'A ball is thrown vertically upward and is caught at the height from which it was thrown. Which quantity is zero for the whole flight?',
          options: ['average speed', 'average velocity', 'acceleration', 'distance traveled'],
          columns: 2,
          answer: 'B',
          scheme: 'Zero displacement, so zero average velocity.'
        },
        {
          text: 'A runner completes one and a half laps of a circular track. One lap is 400~m. What are the distance traveled and the magnitude of the displacement?',
          optionHead: ['Distance', 'Displacement'],
          options: [
            ['600~m', '127~m'],
            ['600~m', '0'],
            ['400~m', '127~m'],
            ['600~m', '600~m']
          ],
          answer: 'A',
          scheme: 'Half a lap from the start: the diameter, \\(\\frac{400}{\\pi}\\) = 127~m.'
        },
        {
          text: 'The displacement–time graph of a body is a straight line sloping downward. What does the graph show?',
          options: [
            'The body is slowing down.',
            'The body moves at constant velocity in the negative direction.',
            'The body accelerates in the negative direction.',
            'The body is at rest.'
          ],
          answer: 'B',
          scheme: 'Constant negative gradient: constant negative velocity.'
        },
        'break',
        {
          text: 'The velocity–time graph of a body is a horizontal line above the time axis. What does the graph show?',
          options: [
            'The body is at rest.',
            'The body moves with a constant velocity that is not zero.',
            'The body has a constant acceleration that is not zero.',
            'The body slows down uniformly.'
          ],
          answer: 'B',
          scheme: 'Zero gradient: zero acceleration.'
        },
        {
          text: 'A ball moving at 15~m~s^{-1} hits a wall at right angles and rebounds along the same line at 5.0~m~s^{-1}. It is in contact with the wall for 0.040~s. What is the magnitude of its average acceleration during the contact?',
          options: ['125~m~s^{-2}', '250~m~s^{-2}', '375~m~s^{-2}', '500~m~s^{-2}'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\Delta v = -5.0 - 15\\) = −20~m~s^{-1} in 0.040~s.'
        },
        {
          text: 'A body moving at 4.0~m~s^{-1} has a constant acceleration of 2.0~m~s^{-2} in the direction of motion for 5.0~s. What is its velocity at the end of this time?',
          options: ['6.0~m~s^{-1}', '10~m~s^{-1}', '14~m~s^{-1}', '24~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta v = 2.0 \\times 5.0\\) = 10~m~s^{-1}, so \\(4.0 + 10\\) = 14~m~s^{-1}.'
        },
        {
          text: 'What do the gradient of a velocity–time graph and the area under it represent?',
          optionHead: ['Gradient', 'Area'],
          options: [
            ['displacement', 'acceleration'],
            ['acceleration', 'displacement'],
            ['velocity', 'acceleration'],
            ['acceleration', 'velocity']
          ],
          answer: 'B',
          scheme: 'Gradient \\(\\frac{\\Delta v}{\\Delta t}\\); area \\(v \\times t\\).'
        },
        'break',
        {
          text: 'A driver travels 60~km to a town at an average speed of 30~km~h^{-1} and returns along the same road at an average speed of 60~km~h^{-1}. What is the average speed for the whole journey?',
          options: ['0', '40~km~h^{-1}', '45~km~h^{-1}', '50~km~h^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '120~km in \\(2.0 + 1.0\\) = 3.0~h. Zero is the average velocity.'
        },
        {
          text: 'The velocity–time graph of a body encloses an area of 12~m above the time axis, followed by an area of 4.0~m below the time axis. What are the distance traveled and the displacement of the body?',
          optionHead: ['Distance', 'Displacement'],
          options: [
            ['16~m', '8.0~m'],
            ['8.0~m', '16~m'],
            ['16~m', '16~m'],
            ['8.0~m', '8.0~m']
          ],
          answer: 'A',
          scheme: 'Distance \\(12 + 4.0\\); displacement \\(12 - 4.0\\).'
        },
        'break',
        {
          text: 'The velocity–time graph of a car is a curve. On the grid, one square is 4.0~m~s^{-1} high and 0.50~s wide. There are about 38 squares under the curve. What is the displacement of the car?',
          options: ['19~m', '38~m', '76~m', '152~m'],
          columns: 2,
          answer: 'C',
          scheme: '38 squares, each worth 2.0~m: \\(38 \\times 2.0\\) = 76~m.'
        },
        {
          text: 'A ball is thrown vertically upward. What is the gradient of its displacement–time graph at the highest point of its path?',
          options: ['zero', 'equal to 9.8~m~s^{-2}', 'a maximum', 'equal to the launch speed'],
          columns: 2,
          answer: 'A',
          scheme: 'The gradient is the velocity: zero at the top.'
        },
        {
          text: 'A boat sails 3.0~km north, then 3.0~km east, then 7.0~km south. What is the magnitude of its displacement?',
          options: ['4.0~km', '5.0~km', '7.0~km', '13~km'],
          columns: 2,
          answer: 'B',
          scheme: '4.0~km south and 3.0~km east: \\(\\sqrt{4.0^{2} + 3.0^{2}}\\) = 5.0~km.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          text: 'A delivery drone flies 120~m due east and then 50~m due north. The flight takes 26~s.',
          body: [
            {
              part: 'Calculate the magnitude and direction of the drone’s displacement.',
              marks: 3, lines: 3,
              scheme: '\\(\\sqrt{120^{2} + 50^{2}}\\) (1) = **130~m** (1); \\(\\tan\\theta = \\frac{50}{120}\\): **23° north of east** (1)'
            },
            {
              part: 'Calculate the average speed and the magnitude of the average velocity of the drone.',
              marks: 2, lines: 2,
              scheme: '170~m in 26~s: **6.5~m~s^{-1}** (1); 130~m in 26~s: **5.0~m~s^{-1}** (1). Allow ecf.'
            }
          ]
        },
        {
          text: 'This question is about describing motion in words.',
          schemeBreak: true,
          body: [
            {
              part: 'Distinguish between distance and displacement.',
              marks: 2, lines: 3,
              scheme: 'Distance is the length of the path, a scalar (1); displacement is the change in position, with a direction: a vector (1)'
            },
            {
              part: 'A car travels around a bend at a constant speed of 15~m~s^{-1}. Explain why the car is accelerating.',
              marks: 2, lines: 3,
              scheme: 'Its direction changes, so its velocity changes (1); acceleration is the rate of change of velocity (1)'
            },
            {
              part: 'A racing car completes one lap of a circuit at an average speed of 60~m~s^{-1}. Explain why its average velocity for the lap is zero.',
              marks: 2, lines: 3,
              scheme: 'It ends where it started, so its displacement is zero (1); \\(\\text{average velocity} = \\dfrac{\\text{displacement}}{\\text{time}} = 0\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student walks away from a lamp post along a straight path, stops, then walks back to the lamp post. The graph shows how the student’s displacement from the lamp post varies with time.',
          body: [
            {
              figure: 'graph', size: [120, 38],
              x: { min: 0, max: 60, major: 10, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 40, major: 10, minor: 5, label: 'Displacement / m', decimals: 0 },
              path: [[0, 0], [20, 30], [40, 30], [55, 0], [60, 0]]
            },
            {
              part: 'Calculate the student’s velocity in the first 20~s.',
              marks: 1, lines: 1,
              scheme: '\\(\\dfrac{30}{20}\\) = **1.5~m~s^{-1}** (1)'
            },
            {
              part: 'Determine the student’s velocity between 40~s and 55~s.',
              marks: 2, lines: 2,
              scheme: 'Gradient \\(\\dfrac{0 - 30}{55 - 40}\\) (1); = **−2.0~m~s^{-1}**: toward the lamp post (1)'
            },
            {
              part: 'State the total distance walked and the displacement at 60~s.',
              marks: 2, lines: 1,
              scheme: 'Distance **60~m** (1); displacement **zero** (1)'
            },
            {
              part: 'Calculate the average speed of the student from 0 to 55~s.',
              marks: 1, lines: 1,
              scheme: '\\(\\dfrac{60}{55}\\) = **1.1~m~s^{-1}** (1). Allow ecf from (c).'
            },
            {
              part: 'Sketch a velocity–time graph of the motion from 0 to 60~s. Label the values on the velocity axis.',
              marks: 3, box: { height: 28 },
              scheme: '+1.5~m~s^{-1} from 0 to 20~s (1); zero from 20 to 40~s and 55 to 60~s (1); −2.0~m~s^{-1} from 40 to 55~s, below the axis (1)'
            }
          ]
        },
        'break',
        {
          text: 'A train starts from rest at a station and stops at the next station. The graph shows how its velocity varies with time.',
          schemeBreak: true,
          body: [
            {
              figure: 'graph', size: [128, 43],
              x: { min: 0, max: 100, major: 10, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 20, major: 4, minor: 4, label: 'Velocity / m~s^{-1}', decimals: 0 },
              path: [[0, 0], [20, 16], [60, 16], [90, 0]]
            },
            {
              part: 'Calculate the acceleration of the train in the first 20~s.',
              marks: 2, lines: 2,
              scheme: ['\\(a = \\dfrac{\\Delta v}{\\Delta t} = \\dfrac{16}{20}\\) (1); = **0.80~m~s^{-2}** (1)']
            },
            {
              part: 'Determine the distance between the two stations.',
              marks: 2, lines: 2,
              scheme: ['Area under the graph: \\(160 + 640 + 240\\) (1); = **1040~m** (1)']
            },
            {
              part: 'Calculate the average speed of the train between the stations.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{1040}{90}\\) = **12~m~s^{-1}** (1). Allow ecf from (b).'
            },
            {
              part: 'Sketch a graph to show how the acceleration of the train varies with time from 0 to 90~s. Label the values on the acceleration axis.',
              marks: 3, box: { height: 30 },
              scheme: '0.80~m~s^{-2} from 0 to 20~s (1); zero from 20 to 60~s (1); −0.53~m~s^{-2} from 60 to 90~s (1)'
            }
          ]
        },
        'break',
        {
          text: 'A cyclist starts from rest. The graph shows how the displacement of the cyclist varies with time.',
          body: [
            {
              figure: 'graph', size: [120, 62],
              x: { min: 0, max: 8, major: 1, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 35, major: 5, minor: 5, label: 'Displacement / m', decimals: 0 },
              path: Array.from({ length: 17 }, (_, i) => [i / 2, 0.5 * (i / 2) ** 2])
            },
            {
              part: 'Determine the average velocity of the cyclist over the 8.0~s.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{32}{8.0}\\) = **4.0~m~s^{-1}** (1)'
            },
            {
              part: 'Determine the instantaneous velocity of the cyclist at 6.0~s.',
              marks: 2, lines: 4,
              scheme: 'Gradient of a tangent at 6.0~s (1); **6.0~m~s^{-1}** (1). Allow 5.4 to 6.6.'
            },
            {
              part: 'State and explain what the shape of the graph shows about the velocity of the cyclist.',
              marks: 2, lines: 3,
              scheme: 'The gradient increases (1), so the velocity increases: the cyclist accelerates (1)'
            }
          ]
        },
        'break',
        {
          text: 'Car A passes a stationary car B at a constant velocity of 20~m~s^{-1}. At that instant, \\(t = 0\\), car B starts to accelerate uniformly from rest in the same direction. The graph shows the velocity of each car: the horizontal line is car A.',
          body: [
            {
              figure: 'graph', size: [120, 62],
              x: { min: 0, max: 20, major: 2, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 50, major: 10, minor: 5, label: 'Velocity / m~s^{-1}', decimals: 0 },
              line: [[0, 20], [20, 20]],
              path: [[0, 0], [20, 50]]
            },
            {
              part: 'State the time at which the two cars have the same velocity.',
              marks: 1, lines: 1,
              scheme: '**8.0~s** (1)'
            },
            {
              part: 'Explain why car B has not caught up with car A at this time.',
              marks: 2, lines: 3,
              scheme: 'The area under A’s line is greater than under B’s (1), so A has the greater displacement: it is still ahead (1)'
            },
            {
              part: 'Determine the time at which car B overtakes car A.',
              marks: 3, lines: 5,
              scheme: ['Equal areas: \\(20t = \\tfrac{1}{2} \\times t \\times 2.5t\\), using \\(a\\) = 2.5~m~s^{-2} from the gradient (1)(1)', '\\(t\\) = **16~s** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A data logger records the velocity of a toy car as it moves along a straight track.',
          schemeBreak: true,
          body: [
            { table: { head: ['Time / s', '0', '1.0', '2.0', '3.0', '4.0', '5.0'], rows: [['Velocity / m~s^{-1}', '0', '1.5', '3.0', '4.5', '5.2', '5.4']] } },
            {
              part: 'On the grid, plot a velocity–time graph of the data and join the points.',
              marks: 3,
              scheme: 'Axes used as given (1); points plotted correctly (1); straight line to 3.0~s, then a curve flattening off (1)'
            },
            {
              figure: 'graph', size: [110, 60],
              x: { min: 0, max: 5, major: 1, minor: 5, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 6, major: 1, minor: 5, label: 'Velocity / m~s^{-1}', decimals: 0 }
            },
            {
              part: 'Determine the acceleration of the toy car in the first 3.0~s.',
              marks: 2, lines: 2,
              scheme: '\\(a = \\dfrac{4.5 - 0}{3.0}\\) (1); = **1.5~m~s^{-2}** (1)'
            },
            {
              part: 'Estimate the distance the toy car travels in the 5.0~s.',
              marks: 2, lines: 3,
              scheme: 'Area: \\(6.75 + 4.85 + 5.3\\) (1); about **17~m** (1). Allow 16 to 18.'
            },
            {
              part: 'Describe how the acceleration of the toy car changes after 3.0~s.',
              marks: 1, lines: 2,
              scheme: 'It decreases toward zero: the gradient falls (1)'
            }
          ]
        },
        'break',
        {
          text: 'A car accelerates from rest along a straight road. The graph shows how its velocity varies with time.',
          body: [
            {
              figure: 'graph', size: [120, 56],
              x: { min: 0, max: 12, major: 2, minor: 4, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 20, major: 4, minor: 4, label: 'Velocity / m~s^{-1}', decimals: 0 },
              path: Array.from({ length: 49 }, (_, i) => [i / 4, 20 * (1 - Math.exp(-i / 16))])
            },
            {
              part: 'Determine the acceleration of the car at 4.0~s.',
              marks: 2, lines: 3,
              scheme: 'Gradient of a tangent at 4.0~s (1); **1.8~m~s^{-2}** (1). Allow 1.6 to 2.1.'
            },
            {
              part: 'Estimate the displacement of the car in the first 8.0~s.',
              marks: 2, lines: 3,
              scheme: 'Area under the curve, by counting squares or trapezia (1); about **91~m** (1). Allow 85 to 97.'
            },
            {
              part: 'State and explain how the acceleration of the car changes during the 12~s.',
              marks: 2, lines: 3,
              scheme: 'The gradient decreases (1), so the acceleration decreases toward zero (1)'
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
          text: 'An elevator starts from rest at the ground floor and rises vertically. A data logger in the elevator records its acceleration. The graph shows how the acceleration of the elevator varies with time until the elevator stops. Upward is positive.',
          schemeBreak: true,
          body: [
            {
              figure: 'graph', size: [120, 50],
              x: { min: 0, max: 15, major: 1, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: -1.5, max: 1.5, major: 0.5, minor: 5, label: 'Acceleration / m~s^{-2}', decimals: 1 },
              line: [[0, 0], [15, 0]],
              path: [[0, 1.2], [2.5, 1.2], [2.5, 0], [10.5, 0], [10.5, -1.0], [13.5, -1.0], [13.5, 0], [15, 0]]
            },
            {
              part: 'Determine the maximum speed of the elevator.',
              marks: 2, lines: 2,
              scheme: 'Area under the acceleration–time graph is the change in velocity (1); \\(1.2 \\times 2.5\\) = **3.0~m~s^{-1}** (1)'
            },
            {
              part: 'Explain how the graph shows that the elevator is at rest at 13.5~s.',
              marks: 2, lines: 3,
              scheme: 'Area below the axis \\(1.0 \\times 3.0 = 3.0\\)~m~s^{-1} equals the area above it (1); so the total change in velocity from rest is zero (1)'
            },
            {
              part: 'Determine the height through which the elevator rises.',
              marks: 3, lines: 5,
              scheme: ['Velocity–time graph used: up to 3.0~m~s^{-1} in 2.5~s, steady for 8.0~s, to rest in 3.0~s (1)', 'Area: \\(\\tfrac{1}{2} \\times 2.5 \\times 3.0 + 3.0 \\times 8.0 + \\tfrac{1}{2} \\times 3.0 \\times 3.0\\) (1); = 3.75 + 24 + 4.5 = **32~m** (1). Allow ecf from (a).']
            }
          ]
        },
        'break',
        {
          text: 'A radio-controlled boat moving along a straight canal passes a marker post at \\(t = 0\\). The graph shows how its velocity varies with time, taking velocity away from the post as positive.',
          body: [
            {
              figure: 'graph', size: [120, 34],
              x: { min: 0, max: 10, major: 1, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: -3, max: 5, major: 1, minor: 2, label: 'Velocity / m~s^{-1}', decimals: 0 },
              line: [[0, 0], [10, 0]],
              path: [[0, 4], [6, -2], [10, -2]]
            },
            {
              part: 'Determine the greatest distance of the boat from the post during the 10~s.',
              marks: 2, lines: 2,
              scheme: 'The boat turns round when \\(v = 0\\), at 4.0~s (1); area \\(\\tfrac{1}{2} \\times 4.0 \\times 4.0\\) = **8.0~m** (1)'
            },
            {
              part: 'Determine the displacement of the boat from the post at 10~s, and the distance it travels in the 10~s.',
              marks: 3, lines: 3,
              scheme: ['Area below the axis: \\(\\tfrac{1}{2} \\times 2.0 \\times 2.0 + 2.0 \\times 4.0 = 10\\)~m (1)', 'Displacement \\(8.0 - 10\\) = **2.0~m on the other side of the post** (1); distance \\(8.0 + 10\\) = **18~m** (1). Allow ecf from (a).']
            },
            {
              part: 'Determine the time at which the boat passes the post again.',
              marks: 2, lines: 2,
              scheme: 'At 6.0~s it is 6.0~m from the post (1); \\(\\dfrac{6.0}{2.0}\\) = 3.0~s later, at **9.0~s** (1). Allow ecf from (b).'
            },
            {
              part: 'Sketch the displacement–time graph for the 10~s, labeling the values at 4.0~s, 6.0~s and 10~s.',
              marks: 3, box: { height: 20 },
              scheme: ['Curve from the origin rising with decreasing gradient to a maximum of 8.0~m at 4.0~s, with zero gradient there (1)', 'Curve falling with increasing steepness to 6.0~m at 6.0~s (1)', 'Straight line from 6.0~m at 6.0~s down to −2.0~m at 10~s (1)']
            }
          ]
        }
      ]
    }
  ]
});
