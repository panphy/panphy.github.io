// A.1 deck slides 32–45 (Part 4): two independent motions, projectiles launched horizontally, at an angle upward and
// downward, from level ground and from a height, the effect of fluid resistance on the path, terminal velocity and the
// limits of the model. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Projectile motion',
  file: 'A.1 - Projectile Motion',
  footer: 'Projectile Motion, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g = 9.8\\)~m~s^{-2}. Ignore air resistance unless a question says otherwise.'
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
          scheme: 'Same vertical motion: \\(u_{y} = 0\\) and \\(a = g\\).'
        },
        {
          text: 'A ball rolls horizontally off a table 0.80~m high and lands 1.2~m from the foot of the table. What was its speed as it left the table?',
          options: ['1.5~m~s^{-1}', '2.2~m~s^{-1}', '3.0~m~s^{-1}', '4.0~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(0.80 = \\tfrac{1}{2} \\times 9.8t^{2}\\) gives \\(t = 0.40\\)~s; \\(u = \\dfrac{1.2}{0.40} = 3.0\\)~m~s^{-1}.'
        },
        {
          text: 'A projectile is launched from level ground at 25~m~s^{-1} at 53° above the horizontal. What is its speed at the highest point of its path?',
          options: ['0', '15~m~s^{-1}', '20~m~s^{-1}', '25~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Horizontal component only: \\(25\\cos 53^{\\circ} = 15\\)~m~s^{-1}.'
        },
        'break',
        {
          text: 'A projectile is launched from level ground. The launch speed is doubled and the angle is unchanged. By what factor does the range increase?',
          options: ['\\(\\sqrt{2}\\)', '2', '4', '8'],
          columns: 2,
          answer: 'C',
          scheme: 'Twice the time at twice the horizontal speed.'
        },
        {
          text: 'A ball falls from rest through air and reaches terminal velocity. How does its acceleration change during the fall?',
          options: [
            'It stays equal to \\(g\\).',
            'It decreases from \\(g\\) to zero.',
            'It increases from zero to \\(g\\).',
            'It decreases from \\(g\\) to a constant value that is not zero.'
          ],
          answer: 'B',
          scheme: 'Resultant force falls to zero as resistance grows.'
        },
        {
          text: 'A ball is thrown at an angle above the horizontal. What is the direction of its acceleration at the highest point of its path?',
          options: ['There is no acceleration.', 'vertically downward', 'horizontal, in the direction of motion', 'along the path'],
          columns: 2,
          answer: 'B',
          scheme: 'Gravity is the only force at every point: \\(g\\) downward.'
        },
        {
          text: 'Two balls are launched from level ground at the same speed, P at 30° and Q at 60° above the horizontal. Which statement about their times of flight is correct?',
          options: ['P is in the air longer.', 'Q is in the air longer.', 'Both are in the air for the same time.', 'It depends on the masses of the balls.'],
          answer: 'B',
          scheme: 'Q has the larger vertical component, \\(u\\sin\\theta\\).'
        },
        {
          text: 'A stone is thrown horizontally at 8.0~m~s^{-1} from the top of a cliff 20~m high. How far from the foot of the cliff does it land?',
          options: ['8.0~m', '16~m', '20~m', '33~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(20 = \\tfrac{1}{2} \\times 9.8t^{2}\\) gives \\(t = 2.02\\)~s; \\(8.0 \\times 2.02 = 16\\)~m.'
        },
        'break',
        {
          text: 'A stone is thrown horizontally at 6.0~m~s^{-1} from a bridge and lands in the water 2.0~s later. What is its speed as it reaches the water?',
          options: ['6.0~m~s^{-1}', '19.6~m~s^{-1}', '20.5~m~s^{-1}', '25.6~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(v_{y} = 9.8 \\times 2.0 = 19.6\\)~m~s^{-1}; \\(\\sqrt{6.0^{2} + 19.6^{2}} = 20.5\\)~m~s^{-1}.'
        },
        {
          text: 'A ball is thrown at an angle above the horizontal and lands at the height it was thrown from. Upward is positive. Which describes the graph of its vertical component of velocity against time?',
          options: [
            'a straight line with a negative gradient, crossing zero halfway through the flight',
            'a horizontal line',
            'a straight line with a positive gradient',
            'a curve that becomes flat at the highest point'
          ],
          answer: 'A',
          scheme: 'The vertical velocity changes by −9.8~m~s^{-1} every second, through zero at the top.'
        },
        {
          text: 'A ball is thrown at an angle above the horizontal through air. Air resistance is not negligible. What happens to the horizontal component of its velocity during the flight?',
          options: ['It stays constant.', 'It decreases.', 'It increases.', 'It decreases, then increases.'],
          columns: 2,
          answer: 'B',
          scheme: 'Air resistance has a horizontal part against the motion throughout.'
        },
        {
          text: 'A ball is launched twice in the same way, once with negligible air resistance and once with significant air resistance. How does air resistance change the path?',
          optionHead: ['Maximum height', 'Range'],
          options: [
            ['greater', 'smaller'],
            ['smaller', 'greater'],
            ['smaller', 'smaller'],
            ['unchanged', 'smaller']
          ],
          answer: 'C',
          scheme: 'Air resistance opposes the motion in both directions: lower and shorter.'
        },
        'break',
        {
          text: 'A ball is thrown at 20~m~s^{-1} at 30° to the vertical. What is the horizontal component of its initial velocity?',
          options: ['10~m~s^{-1}', '12~m~s^{-1}', '17~m~s^{-1}', '20~m~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: 'The angle is to the vertical, so the horizontal component is \\(20\\sin 30^{\\circ} = 10\\)~m~s^{-1}.'
        },
        {
          text: 'On Mars the acceleration of free fall is 3.7~m~s^{-2}. A ball is launched from level ground on Mars with the same velocity as a ball on the Earth. What is \\(\\dfrac{\\text{time of flight on Mars}}{\\text{time of flight on the Earth}}\\)?',
          options: ['0.38', '1.6', '2.6', '7.0'],
          columns: 2,
          answer: 'C',
          scheme: 'Time of flight \\(2 \\times \\dfrac{u\\sin\\theta}{g}\\): \\(\\dfrac{9.8}{3.7} = 2.6\\).'
        },
        {
          text: 'Two balls of the same size and shape fall through air. One has mass \\(m\\) and the other \\(4m\\). Which statement about their terminal velocities is correct?',
          options: ['The ball of mass \\(m\\) has the greater terminal velocity.', 'The ball of mass \\(4m\\) has the greater terminal velocity.', 'Their terminal velocities are equal.', 'Neither ball reaches a terminal velocity.'],
          answer: 'B',
          scheme: 'The heavier ball needs a larger air resistance, so a higher speed, to balance its weight.'
        },
        {
          text: 'For which of these would the equations of projectile motion, with no air resistance, give the worst prediction of the range?',
          options: ['a steel ball rolling off a table', 'a shuttlecock hit across a badminton court', 'a stone thrown into a pond', 'a marble flicked off a desk'],
          columns: 2,
          answer: 'B',
          scheme: 'A shuttlecock is light and fast, so air resistance is large compared with its weight.'
        },
        {
          text: 'A ball is thrown horizontally at 15~m~s^{-1} from a high wall. What is the magnitude of its displacement from the point of release after 1.0~s?',
          options: ['4.9~m', '15~m', '16~m', '20~m'],
          columns: 2,
          answer: 'C',
          scheme: '15~m across and \\(\\tfrac{1}{2} \\times 9.8 \\times 1.0^{2} = 4.9\\)~m down: \\(\\sqrt{15^{2} + 4.9^{2}} = 16\\)~m.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A tennis ball is hit horizontally at 24~m~s^{-1} from a height of 2.5~m above level ground.',
          body: [
            { figure: 'horizontalLaunch', height: '2.5~m', speed: '24~m~s^{-1}' },
            {
              part: 'Calculate the time taken for the ball to reach the ground.',
              marks: 2, lines: 3,
              scheme: ['Vertical, \\(u = 0\\): \\(s = ut + \\tfrac{1}{2}at^{2}\\), so \\(2.5 = \\tfrac{1}{2} \\times 9.8t^{2}\\) (1); \\(t =\\) **0.71~s** (1)']
            },
            {
              part: 'Calculate the horizontal distance traveled by the ball before it lands.',
              marks: 1, lines: 2,
              scheme: '\\(24 \\times 0.714 =\\) **17~m** (1). Allow ecf from (a).'
            },
            {
              part: 'Determine the magnitude and direction of the velocity of the ball as it lands.',
              marks: 3, lines: 4,
              scheme: ['\\(v = u + at = 9.8 \\times 0.714 = 7.0\\)~m~s^{-1} (1); \\(\\sqrt{24^{2} + 7.0^{2}} =\\) **25~m~s^{-1}** (1)', '\\(\\tan\\theta = \\dfrac{7.0}{24}\\): **16° below the horizontal** (1)']
            },
            {
              part: 'The ball is now hit horizontally from the same height at a greater speed. State and explain the effect on the time taken to reach the ground.',
              marks: 2, lines: 2,
              scheme: 'Time **unchanged** (1): the vertical motion (\\(u_{y} = 0\\), \\(a = g\\), same height) does not depend on the horizontal speed (1)'
            }
          ]
        },
        'break',
        {
          text: 'A stone is thrown from the top of a vertical cliff 30~m high. It leaves the hand at 10~m~s^{-1} at 20° below the horizontal and lands on level ground below.',
          body: [
            {
              part: 'Calculate the horizontal and vertical components of the initial velocity.',
              marks: 2, lines: 2,
              scheme: 'Horizontal \\(10\\cos 20^{\\circ} =\\) **9.4~m~s^{-1}** (1); vertical \\(10\\sin 20^{\\circ} =\\) **3.4~m~s^{-1}** downward (1)'
            },
            {
              part: 'Calculate the vertical component of velocity of the stone as it lands.',
              marks: 2, lines: 4,
              scheme: ['\\(v^{2} - u^{2} = 2as\\), down positive: \\(v^{2} = 3.42^{2} + 2 \\times 9.8 \\times 30\\) (1); \\(v =\\) **24~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the time of flight of the stone.',
              marks: 2, lines: 3,
              scheme: '\\(v = u + at\\): \\(24.5 = 3.42 + 9.8t\\) (1); \\(t =\\) **2.1~s** (1). Accept 2.2~s. Allow ecf from (b).'
            },
            {
              part: 'Calculate how far from the foot of the cliff the stone lands.',
              marks: 1, lines: 2,
              scheme: '\\(9.40 \\times 2.15 =\\) **20~m** (1). Allow ecf from (c).'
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
              scheme: 'Horizontal \\(18\\cos 40^{\\circ} =\\) **13.8~m~s^{-1}** (1); vertical \\(18\\sin 40^{\\circ} =\\) **11.6~m~s^{-1}** (1)'
            },
            {
              part: 'Calculate the maximum height reached by the football.',
              marks: 2, lines: 2,
              scheme: ['\\(v^{2} - u^{2} = 2as\\) with \\(v = 0\\): \\(s = \\dfrac{11.6^{2}}{2 \\times 9.8}\\) (1); = **6.8~m** (1)']
            },
            {
              part: 'Calculate the range of the football.',
              marks: 2, lines: 2,
              scheme: ['Flight time \\(2 \\times \\dfrac{11.6}{9.8} = 2.36\\)~s (1); range \\(13.8 \\times 2.36 =\\) **33~m** (1)']
            },
            {
              part: 'A wall 3.0~m high stands 28~m from where the ball is kicked. Determine whether the football passes over the wall.',
              marks: 3, lines: 4,
              scheme: ['Time to the wall \\(\\dfrac{28}{13.8} = 2.03\\)~s (1)', '\\(s = ut + \\tfrac{1}{2}at^{2} = 11.6 \\times 2.03 - \\tfrac{1}{2} \\times 9.8 \\times 2.03^{2} = 3.3\\)~m (1); 3.3~m &gt; 3.0~m: it **passes over** (1)']
            },
            {
              part: 'Calculate the speed of the football as it passes over the wall.',
              marks: 2, lines: 2,
              scheme: '\\(v = u + at\\): \\(v_{y} = 11.6 - 9.8 \\times 2.03 = -8.3\\)~m~s^{-1} (1); \\(\\sqrt{13.8^{2} + 8.3^{2}} =\\) **16~m~s^{-1}** (1)'
            }
          ]
        },
        'break',
        {
          text: 'A ball is thrown from the top of a cliff 12~m above level ground. It leaves the hand at 15~m~s^{-1} at 35° above the horizontal.',
          body: [
            { figure: 'horizontalLaunch', angle: 35, height: '12~m', speed: '15~m~s^{-1}', label: '35°' },
            {
              part: 'Calculate the time taken for the ball to reach its highest point.',
              marks: 2, lines: 2,
              scheme: '\\(u_{y} = 15\\sin 35^{\\circ} = 8.60\\)~m~s^{-1}; \\(v = u + at\\): \\(0 = 8.60 - 9.8t\\) (1); \\(t =\\) **0.88~s** (1)'
            },
            {
              part: 'Calculate the maximum height of the ball above the ground.',
              marks: 2, lines: 2,
              scheme: '\\(v^{2} - u^{2} = 2as\\): rise \\(\\dfrac{8.60^{2}}{2 \\times 9.8} = 3.8\\)~m (1); \\(12 + 3.8 =\\) **16~m** (1)'
            },
            {
              part: 'Show that the ball is in the air for about 2.7~s.',
              marks: 2, lines: 3,
              scheme: '\\(s = ut + \\tfrac{1}{2}at^{2}\\), up positive: \\(-12 = 8.60t - 4.9t^{2}\\) (1); solving gives \\(t = 2.67\\)~s (1)'
            },
            {
              part: 'Calculate how far from the foot of the cliff the ball lands.',
              marks: 1, lines: 2,
              scheme: '\\(15\\cos 35^{\\circ} \\times 2.67 = 12.3 \\times 2.67 =\\) **33~m** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student films a ball launched from level ground and plots its path. The graph shows the height of the ball against its horizontal distance from the launch point. Air resistance is negligible.',
          body: [
            {
              figure: 'graph', size: [120, 50],
              x: { min: 0, max: 22, major: 2, minor: 2, label: 'Horizontal distance / m', decimals: 0 },
              y: { min: 0, max: 7, major: 1, minor: 2, label: 'Height / m', decimals: 0 },
              path: Array.from({ length: 41 }, (_, i) => [i / 2, i / 2 - 0.05 * (i / 2) ** 2])
            },
            {
              part: 'Determine the time the ball takes to reach its highest point.',
              marks: 2, lines: 3,
              scheme: 'Maximum height 5.0~m: \\(v^{2} - u^{2} = 2as\\) gives \\(u_{y} = \\sqrt{2 \\times 9.8 \\times 5.0} = 9.9\\)~m~s^{-1} (1); \\(t = \\dfrac{9.9}{9.8} =\\) **1.0~s** (1)'
            },
            {
              part: 'Determine the horizontal component of the velocity of the ball.',
              marks: 1, lines: 2,
              scheme: '10~m to the highest point in 1.0~s: **9.9~m~s^{-1}** (1). Allow ecf from (a).'
            },
            {
              part: 'Determine the launch speed and the angle of launch.',
              marks: 2, lines: 3,
              scheme: '\\(\\sqrt{9.9^{2} + 9.9^{2}} =\\) **14~m~s^{-1}** (1); \\(\\tan\\theta = \\dfrac{9.9}{9.9}\\): **45°** (1)'
            },
            {
              part: 'The ball is launched in the same way through air, where air resistance is significant. On the graph, sketch the path of the ball.',
              marks: 2,
              scheme: 'Lower maximum height and shorter range (1); not symmetrical, steeper on the way down (1)'
            }
          ]
        },
        'break',
        {
          text: 'An astronaut on Mars throws a rock from level ground at 12~m~s^{-1} at 50° above the horizontal. The acceleration of free fall on Mars is 3.7~m~s^{-2}.',
          body: [
            {
              part: 'Show that the rock is in the air for about 5~s.',
              marks: 2, lines: 3,
              scheme: '\\(u_{y} = 12\\sin 50^{\\circ} = 9.19\\)~m~s^{-1} (1); time of flight \\(2 \\times \\dfrac{9.19}{3.7} = 4.97\\)~s (1)'
            },
            {
              part: 'Calculate the range of the rock.',
              marks: 1, lines: 2,
              scheme: '\\(12\\cos 50^{\\circ} \\times 4.97 = 7.71 \\times 4.97 =\\) **38~m** (1)'
            },
            {
              part: 'The astronaut throws the rock in the same way on the Earth. Calculate its range on the Earth.',
              marks: 2, lines: 3,
              scheme: 'Time of flight \\(2 \\times \\dfrac{9.19}{9.8} = 1.88\\)~s (1); range \\(7.71 \\times 1.88 =\\) **14~m** (1)'
            },
            {
              part: 'Explain why the range on Mars is greater even though the horizontal component of velocity is the same.',
              marks: 1, lines: 3,
              scheme: 'Smaller \\(g\\) only slows the change in vertical velocity, so the rock stays in the air longer at the same horizontal speed (1)'
            }
          ]
        },
        'break',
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
            },
            {
              part: 'Sketch a graph to show how the velocity of the skydiver varies with time, from leaving the helicopter until just before landing. Mark the moment the parachute opens.',
              marks: 3, box: { height: 55 },
              scheme: ['Curve from the origin, gradient decreasing to a constant terminal velocity (1)', 'Sharp fall in velocity when the parachute opens (1); levels off at a lower terminal velocity (1)']
            }
          ]
        },
        'break',
        {
          text: 'Projectile motion is often modeled by treating the horizontal and vertical motions separately.',
          body: [
            {
              part: 'A bullet is fired horizontally from a rifle. At the same instant a second bullet is dropped from the same height. Air resistance is negligible. Explain why both bullets reach the ground at the same time.',
              marks: 2, lines: 4,
              scheme: 'Both start with zero vertical velocity and have the same vertical acceleration \\(g\\) (1); gravity has no horizontal part, so the horizontal motion does not affect the vertical motion (1)'
            },
            {
              part: 'The model assumes that there is no air resistance. State one other assumption of the model and suggest a situation in which it fails.',
              marks: 2, lines: 4,
              scheme: '\\(g\\) is constant (1): fails for a large height, such as a satellite (1). Or: the body is a point (1): fails when its spin matters, such as a curving football (1)'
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
          text: 'A ball rolls off the top step of a flight of stairs with a horizontal velocity of 2.5~m~s^{-1}. Each step is 0.20~m high and 0.30~m deep. Ignore air resistance.',
          schemeBreak: true,
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="110mm" height="56mm" viewBox="0 0 130 66"><polyline points="6,12 20,12 20,21 40,21 40,30 60,30 60,39 80,39 80,48 100,48 100,57 126,57" fill="none" stroke="#1b1b1b" stroke-width="0.5"/><circle cx="18.4" cy="10.4" r="1.6" fill="#1b1b1b"/><line x1="21" y1="10.4" x2="33" y2="10.4" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="30.6,8.8 33,10.4 30.6,12" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="35" y="11.6" font-size="3.3" font-family="Arial, Helvetica, sans-serif">2.5 m s<tspan dy="-1.2" font-size="2.4">−1</tspan></text><text x="18" y="16.5" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif">top step</text><line x1="40" y1="28" x2="60" y2="28" stroke="#666" stroke-width="0.25"/><line x1="40" y1="26.8" x2="40" y2="29.2" stroke="#666" stroke-width="0.25"/><line x1="60" y1="26.8" x2="60" y2="29.2" stroke="#666" stroke-width="0.25"/><text x="50.0" y="26.4" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">0.30 m</text><line x1="62.5" y1="30" x2="62.5" y2="39" stroke="#666" stroke-width="0.25"/><line x1="61.3" y1="30" x2="63.7" y2="30" stroke="#666" stroke-width="0.25"/><text x="64.5" y="35.7" font-size="3.3" font-family="Arial, Helvetica, sans-serif">0.20 m</text><text x="128" y="64" font-size="2.7" text-anchor="end" fill="#444" font-family="Arial, Helvetica, sans-serif">Diagram not to scale</text></svg>' },
            {
              part: 'Determine which step the ball lands on first, numbering the steps below the top step 1, 2, 3, …',
              marks: 4, lines: 5,
              scheme: ['Drop after a horizontal distance \\(x\\): \\(y = \\tfrac{1}{2}g\\left(\\dfrac{x}{2.5}\\right)^{2}\\) (1)', 'The ball clears the edge of step \\(n\\) only if \\(y \\lt 0.20n\\) at \\(x = 0.30n\\): at \\(x = 0.60\\) m, \\(y\\) = 0.28~m, less than 0.40~m, so it clears step 2 (1)', 'At \\(x = 0.90\\) m, \\(y\\) = 0.64~m, more than 0.60~m, so it does not clear step 3 (1); it lands on **step 3** (1)']
            },
            {
              part: 'Calculate how far the ball lands from the back of that step.',
              marks: 2, lines: 3,
              scheme: '\\(0.60 = \\tfrac{1}{2} \\times 9.8t^{2}\\), \\(t\\) = 0.35~s, \\(x = 2.5 \\times 0.35\\) = 0.87~m (1); \\(0.87 - 0.60\\) = **0.27~m** from the back of step 3 (1). Allow ecf.'
            },
            {
              part: 'Determine the minimum speed with which the ball must leave the top step to clear step 3.',
              marks: 2, lines: 4,
              scheme: 'It must fall less than 0.60~m in a horizontal distance of 0.90~m: \\(0.60 = \\tfrac{1}{2} \\times 9.8\\left(\\dfrac{0.90}{u}\\right)^{2}\\) (1); \\(u\\) = **2.6~m~s^{-1}** (1)'
            }
          ]
        },
        'break',
        {
          text: 'A dart gun 2.5~m above the ground is aimed straight at a small target hanging 4.0~m above the ground, 6.0~m away horizontally. The target is released at the instant the dart is fired, at 8.0~m~s^{-1}.',
          body: [
            {
              part: 'Show that, with no air resistance, the dart hits the target whatever its launch speed, provided the target has not reached the ground.',
              marks: 2, lines: 5,
              scheme: ['Without gravity the dart would travel along the line of aim and reach the target’s starting point at some time \\(t\\) (1)', 'In that time both dart and target fall \\(\\tfrac{1}{2}gt^{2}\\) below where they would otherwise be, whatever \\(t\\), so they meet (1)']
            },
            {
              part: 'Determine the height of the target above the ground when it is hit.',
              marks: 3, lines: 6,
              scheme: ['Angle of aim \\(\\tan\\theta = \\dfrac{1.5}{6.0}\\), \\(\\theta\\) = 14° (1)', '\\(t = \\dfrac{6.0}{8.0\\cos 14^{\\circ}}\\) = 0.77~s; fall \\(\\tfrac{1}{2} \\times 9.8 \\times 0.77^{2}\\) = 2.9~m (1)', '\\(4.0 - 2.9\\) = **1.1~m** above the ground (1)']
            },
            {
              part: 'Determine the minimum launch speed for the dart to hit the target before the target reaches the ground.',
              marks: 3, lines: 6,
              scheme: ['Target falls 4.0~m: \\(4.0 = \\tfrac{1}{2} \\times 9.8t^{2}\\), \\(t\\) = 0.90~s (1)', 'The dart must cover 6.0~m horizontally in this time: \\(u\\cos 14^{\\circ} = \\dfrac{6.0}{0.90}\\) (1); \\(u\\) = **6.8~m~s^{-1}** (1). Accept 6.9~m~s^{-1}.']
            }
          ]
        }
      ]
    }
  ]
});
