// A.1 deck slides 3–19 (Parts 1 and 2): distance and displacement, speed and velocity, average and instantaneous,
// acceleration, displacement–time and velocity–time graphs. About 30 minutes.
Worksheet({
  header: 'DP Physics',
  kind: 'Classwork',
  title: 'Describing motion and motion graphs',
  file: 'A.1 - Describing Motion and Motion Graphs',
  footer: 'Describing Motion and Motion Graphs, DP Physics: Classwork',
  endLabel: 'End of classwork',
  minutes: 30,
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
          scheme: 'Displacement √(5.0^{2} + 12^{2}) = 13~km, so \\frac{13}{3.0} = 4.3~km~h^{-1}. C is the average speed.'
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
          scheme: 'Area = acceleration × time = Δ*v*: a change, not the velocity itself.'
        },
        'break',
        {
          text: 'The speed of a car increases uniformly from 6.0~m~s^{-1} to 18~m~s^{-1} in 8.0~s. What distance does the car travel in this time?',
          options: ['48~m', '96~m', '144~m', '192~m'],
          columns: 2,
          answer: 'B',
          scheme: 'Area under the velocity–time graph, a trapezium: \\frac{6.0 + 18}{2} × 8.0 = 96~m.'
        },
        {
          text: 'A ball is thrown vertically upward and is caught at the height from which it was thrown. Which quantity is zero for the whole flight?',
          options: ['average speed', 'average velocity', 'acceleration', 'distance traveled'],
          columns: 2,
          answer: 'B',
          scheme: 'Zero displacement, so zero average velocity.'
        }
      ]
    },
    {
      title: 'Structured questions',
      items: [
        {
          text: 'A delivery drone flies 120~m due east and then 50~m due north. The flight takes 26~s.',
          body: [
            {
              part: 'Calculate the magnitude and direction of the drone’s displacement.',
              marks: 3, lines: 4,
              scheme: '√(120^{2} + 50^{2}) (1); = **130~m** (1); tan *θ* = \\frac{50}{120}: **23° north of east** (1)'
            },
            {
              part: 'Calculate the average speed and the magnitude of the average velocity of the drone.',
              marks: 2, lines: 3,
              scheme: 'Speed \\frac{170}{26} = **6.5~m~s^{-1}** (1); velocity \\frac{130}{26} = **5.0~m~s^{-1}** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'A train starts from rest at a station and stops at the next station. The graph shows how its velocity varies with time.',
          body: [
            {
              figure: 'graph', size: [128, 42],
              x: { min: 0, max: 100, major: 10, minor: 2, label: 'Time / s', decimals: 0 },
              y: { min: 0, max: 20, major: 4, minor: 4, label: 'Velocity / m~s^{-1}', decimals: 0 },
              path: [[0, 0], [20, 16], [60, 16], [90, 0]]
            },
            {
              part: 'Calculate the acceleration of the train in the first 20~s.',
              marks: 2, lines: 2,
              scheme: ['*a* = \\frac{Δ*v*}{Δ*t*} = \\frac{16}{20} (1); = **0.80~m~s^{-2}** (1)']
            },
            {
              part: 'Determine the distance between the two stations.',
              marks: 2, lines: 2,
              scheme: ['Area under the graph: 160 + 640 + 240 (1); = **1040~m** (1)']
            },
            {
              part: 'Calculate the average speed of the train between the stations.',
              marks: 1, lines: 2,
              scheme: '\\frac{1040}{90} = **12~m~s^{-1}** (1). Allow ecf from (b).'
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
              scheme: '\\frac{32}{8.0} = **4.0~m~s^{-1}** (1)'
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
        }
      ]
    }
  ]
});
