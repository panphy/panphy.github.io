// A.2 deck slides 31–46 (Parts 3 and 4): momentum, F = Δp/Δt, impulse and force–time graphs, thrust from a
// changing mass, conservation of momentum, elastic and inelastic collisions and explosions (no 2D collisions).
// Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Momentum and collisions',
  file: 'A.2 - Momentum and Collisions',
  footer: 'Momentum and Collisions, DP Physics: Practice',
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
          text: 'Which unit is equivalent to the unit of momentum?',
          options: ['N~s^{-1}', 'N~s', 'kg~m~s^{-2}', 'J~s'],
          columns: 2,
          answer: 'B',
          scheme: '\\(p = mv\\) has unit kg~m~s^{-1}, and \\(F\\Delta t\\) gives N~s = kg~m~s^{-2} × s.'
        },
        {
          text: 'A tennis ball of mass 0.060~kg moving at 20~m~s^{-1} is hit by a racket. It leaves along the same line in the opposite direction at 30~m~s^{-1}. What is the magnitude of the change in momentum of the ball?',
          options: ['0.60~N~s', '1.2~N~s', '1.8~N~s', '3.0~N~s'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\Delta p = 0.060 \\times (30 - (-20))\\) = 3.0~N~s: the velocities are opposite.'
        },
        {
          text: 'Sand falls vertically onto a horizontal conveyor belt at a rate of 8.0~kg~s^{-1}. The belt moves at a constant speed of 0.60~m~s^{-1}. What horizontal force is needed to keep the belt moving at constant speed?',
          options: ['1.4~N', '4.8~N', '13~N', '78~N'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F = \\dfrac{\\Delta p}{\\Delta t} = 8.0 \\times 0.60\\) = 4.8~N: each second 8.0~kg of sand gains 0.60~m~s^{-1}.'
        },
        {
          text: 'Trolley X of mass \\(2m\\) moves with speed \\(v\\) toward a stationary trolley Y of mass \\(m\\). The trolleys collide and stick together. What fraction of the initial kinetic energy is transferred to other forms?',
          options: ['0', '\\(\\dfrac{1}{3}\\)', '\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{2}{3}\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'Final speed \\(\\dfrac{2v}{3}\\). \\(E_{\\mathrm{k}}\\) falls from \\(mv^{2}\\) to \\(\\dfrac{2mv^{2}}{3}\\), so \\(\\dfrac{1}{3}\\) is transferred.'
        },
        'break',
        {
          text: 'Which statement of Newton’s second law is correct for a body whose mass may change?',
          options: [
            'The resultant force equals the momentum of the body.',
            'The resultant force equals the rate of change of momentum of the body.',
            'The resultant force equals the change in momentum of the body.',
            'The resultant force equals the momentum of the body multiplied by the time.'
          ],
          answer: 'B',
          scheme: '\\(F = \\dfrac{\\Delta p}{\\Delta t}\\).'
        },
        {
          text: 'Which statements are correct for an inelastic collision between two bodies with no external force?',
          optionHead: ['Momentum', 'Kinetic energy', 'Total energy'],
          options: [
            ['conserved', 'conserved', 'conserved'],
            ['conserved', 'not conserved', 'conserved'],
            ['not conserved', 'not conserved', 'conserved'],
            ['conserved', 'not conserved', 'not conserved']
          ],
          answer: 'B',
          scheme: 'Momentum and total energy are always conserved; kinetic energy decreases.'
        },
        {
          text: 'An object at rest explodes into two pieces, P of mass \\(m\\) and Q of mass \\(3m\\). What is \\(\\dfrac{\\text{kinetic energy of P}}{\\text{kinetic energy of Q}}\\)?',
          options: ['\\(\\dfrac{1}{3}\\)', '1', '3', '9'],
          columns: 2,
          answer: 'C',
          scheme: 'Equal and opposite momenta, so P moves 3 times as fast: \\(\\dfrac{\\tfrac{1}{2}m(3v)^{2}}{\\tfrac{1}{2}(3m)v^{2}} = 3\\).'
        },
        {
          text: 'What does the area under a graph of force against time for a body represent?',
          options: ['the work done on the body', 'the change in momentum of the body', 'the power delivered to the body', 'the change in kinetic energy of the body'],
          columns: 2,
          answer: 'B',
          scheme: 'Area = \\(F\\Delta t\\) = impulse = \\(\\Delta p\\).'
        },
        {
          text: 'A ball of mass 0.15~kg hits a wall at 12~m~s^{-1} and rebounds along the same line at 8.0~m~s^{-1}. It is in contact with the wall for 0.050~s. What is the magnitude of the average force of the wall on the ball?',
          options: ['12~N', '24~N', '36~N', '60~N'],
          columns: 2,
          answer: 'D',
          scheme: '\\(F = \\dfrac{\\Delta p}{\\Delta t} = \\dfrac{0.15 \\times 20}{0.050}\\) = 60~N.'
        },
        'break',
        {
          text: 'An airbag reduces the risk of injury to a driver in a crash because it',
          options: [
            'reduces the change in momentum of the driver.',
            'increases the time over which the momentum of the driver changes.',
            'increases the impulse on the driver.',
            'reduces the total energy transferred from the driver.'
          ],
          answer: 'B',
          scheme: 'Same \\(\\Delta p\\) over a longer time, so a smaller force.'
        },
        {
          text: 'A skater of mass 60~kg stands at rest on smooth ice and throws a ball of mass 2.0~kg horizontally at 15~m~s^{-1}. What is the speed of the skater just after the throw?',
          options: ['0.25~m~s^{-1}', '0.50~m~s^{-1}', '2.0~m~s^{-1}', '7.5~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: 'Total momentum stays zero: \\(v = \\dfrac{2.0 \\times 15}{60}\\) = 0.50~m~s^{-1}.'
        },
        {
          text: 'Two bodies collide with no external force acting. Why is the total momentum of the two bodies conserved?',
          options: [
            'The forces they exert on each other are equal and opposite and act for the same time.',
            'The total kinetic energy of the two bodies is conserved.',
            'The two bodies have the same mass.',
            'The resultant force on each body during the collision is zero.'
          ],
          answer: 'A',
          scheme: 'Equal and opposite impulses, so equal and opposite changes in momentum.'
        },
        {
          text: 'A ball moving with speed \\(v\\) hits an identical ball at rest. The collision is head-on and elastic. What happens after the collision?',
          options: [
            'Both balls move at \\(\\dfrac{v}{2}\\).',
            'The first ball stops and the second moves at \\(v\\).',
            'The first ball rebounds at \\(v\\) and the second stays at rest.',
            'Both balls stop.'
          ],
          answer: 'B',
          scheme: 'Only B conserves both momentum and kinetic energy. A conserves momentum only.'
        },
        {
          text: 'A rocket engine ejects exhaust gas at 3000~m~s^{-1} relative to the rocket. The thrust on the rocket is \\(9.0 \\times 10^{5}\\)~N. What mass of gas is ejected each second?',
          options: ['\\(3.3 \\times 10^{-3}\\)~kg', '30~kg', '300~kg', '\\(2.7 \\times 10^{9}\\)~kg'],
          columns: 2,
          answer: 'C',
          scheme: '\\(F = \\dfrac{\\Delta m}{\\Delta t}v\\): \\(\\dfrac{9.0 \\times 10^{5}}{3000}\\) = 300~kg each second.'
        },
        'break',
        {
          text: 'Three identical balls hit a wall at the same speed. Ball P sticks to the wall, ball Q rebounds at half its speed and ball R rebounds at the same speed. Which lists the impulse on the balls from largest to smallest?',
          options: ['P, Q, R', 'R, Q, P', 'Q, R, P', 'All three are equal.'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta p\\) is largest when the ball reverses at full speed: \\(2mv\\), \\(1.5mv\\), \\(mv\\).'
        },
        {
          text: 'A constant resultant force of 40~N acts on a body of mass 5.0~kg, initially at rest, for 0.50~s. What is the final speed of the body?',
          options: ['0.25~m~s^{-1}', '4.0~m~s^{-1}', '10~m~s^{-1}', '100~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F\\Delta t = \\Delta p\\): \\(40 \\times 0.50\\) = 20~N~s, so \\(v = \\dfrac{20}{5.0}\\) = 4.0~m~s^{-1}.'
        },
        {
          text: 'A body at rest explodes into two pieces. Which describes the total momentum and the total kinetic energy of the pieces just after the explosion?',
          optionHead: ['Momentum', 'Kinetic energy'],
          options: [
            ['zero', 'zero'],
            ['zero', 'greater than zero'],
            ['greater than zero', 'greater than zero'],
            ['greater than zero', 'zero']
          ],
          answer: 'B',
          scheme: 'Momentum stays zero; stored energy becomes kinetic energy.'
        },
        {
          text: 'A car of mass 1500~kg moving at 20~m~s^{-1} hits a stationary car of mass 1000~kg. The cars lock together. What is their speed just after the collision?',
          options: ['8.0~m~s^{-1}', '12~m~s^{-1}', '20~m~s^{-1}', '30~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(1500 \\times 20 = 2500v\\), so \\(v\\) = 12~m~s^{-1}.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A small rocket of total mass 640~kg is launched vertically. Its engine ejects 3.2~kg of exhaust gas each second at a speed of 2500~m~s^{-1} relative to the rocket. Air resistance is negligible.',
          body: [
            {
              part: 'Show that the thrust on the rocket is about 8000~N.',
              marks: 2, lines: 3,
              scheme: ['\\(F = \\dfrac{\\Delta p}{\\Delta t}\\) for the gas: \\(\\dfrac{3.2 \\times 2500}{1.0}\\) (1); = **\\(8.0 \\times 10^{3}\\)~N** (1)']
            },
            {
              part: 'Calculate the acceleration of the rocket just after launch.',
              marks: 2, lines: 4,
              scheme: ['Resultant force = \\(8000 - 640 \\times 9.8\\) = 1728~N upward (1); \\(a = \\dfrac{1728}{640}\\) = **2.7~m~s^{-2}** (1)']
            },
            {
              part: 'The thrust stays constant as the rocket rises. Explain why the acceleration of the rocket increases.',
              marks: 2, lines: 4,
              scheme: ['The rocket loses mass as gas is ejected, so its weight decreases and the resultant force increases (1)', 'A larger resultant force acts on a smaller mass, so \\(a = \\dfrac{F}{m}\\) increases (1)']
            }
          ]
        },
        'break',
        {
          text: 'A football of mass 0.25~kg is at rest. A player kicks the ball. The graph shows how the force on the ball varies with time during the kick.',
          body: [
            {
              figure: 'graph', size: [120, 55],
              x: { min: 0, max: 12, major: 2, minor: 4, label: 'Time / ms', decimals: 0 },
              y: { min: 0, max: 700, major: 100, minor: 5, label: 'Force / N', decimals: 0 },
              path: [[0, 0], [4, 600], [10, 0]]
            },
            {
              part: 'Determine the impulse on the ball.',
              marks: 2, lines: 3,
              scheme: ['Area under the graph: \\(\\tfrac{1}{2} \\times 600 \\times (10 \\times 10^{-3})\\) (1); = **3.0~N~s** (1)']
            },
            {
              part: 'Calculate the speed of the ball as it leaves the player’s foot.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{3.0}{0.25}\\) = **12~m~s^{-1}** (1). Allow ecf from (a).'
            },
            {
              part: 'The player kicks an identical ball with a softer boot. The ball leaves with the same speed but the time of contact is longer. Explain the effect on the maximum force on the ball.',
              marks: 2, lines: 4,
              scheme: ['Same change in momentum, so the same impulse or area under the graph (1); over a longer time, so the average and maximum force are **smaller** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Trolley A of mass 1.5~kg moves at 4.0~m~s^{-1} along a horizontal frictionless track. It collides with trolley B of mass 0.50~kg, which is at rest. After the collision, trolley A moves at 2.5~m~s^{-1} in its original direction.',
          body: [
            {
              part: 'Calculate the velocity of trolley B after the collision.',
              marks: 2, lines: 3,
              scheme: ['\\(1.5 \\times 4.0 = 1.5 \\times 2.5 + 0.50v_{\\mathrm{B}}\\) (1); \\(v_{\\mathrm{B}}\\) = **4.5~m~s^{-1}** in the original direction of A (1)']
            },
            {
              part: 'Determine whether the collision is elastic.',
              marks: 2, lines: 4,
              scheme: ['Kinetic energy before 12.0~J; after \\(4.69 + 5.06\\) = 9.75~J (1); it decreases, so the collision is **inelastic** (1). Allow ecf.']
            },
            { p: 'The trolleys are now held at rest with a compressed spring between them. When they are released, trolley A moves to the left at 0.80~m~s^{-1}.' },
            {
              part: 'Determine the velocity of trolley B.',
              marks: 2, lines: 3,
              scheme: ['Total momentum stays zero: \\(0 = 1.5 \\times (-0.80) + 0.50v_{\\mathrm{B}}\\) (1); \\(v_{\\mathrm{B}}\\) = **2.4~m~s^{-1} to the right** (1)']
            },
            {
              part: 'Calculate the energy that was stored in the spring.',
              marks: 2, lines: 3,
              scheme: ['\\(\\tfrac{1}{2} \\times 1.5 \\times 0.80^{2} + \\tfrac{1}{2} \\times 0.50 \\times 2.4^{2}\\) (1); = \\(0.48 + 1.44\\) = **1.9~J** (1). Allow ecf from (c).']
            }
          ]
        },
        'break',
        {
          text: 'A ball of mass 0.058~kg is dropped from rest from a height of 1.80~m onto a hard floor. It rebounds vertically to a height of 1.25~m. The ball is in contact with the floor for 0.020~s. Air resistance is negligible.',
          body: [
            {
              part: 'Show that the ball hits the floor at about 6~m~s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(v^{2} - u^{2} = 2as\\): \\(v^{2} = 2 \\times 9.8 \\times 1.80\\) (1); \\(v\\) = **5.94~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the speed of the ball as it leaves the floor.',
              marks: 1, lines: 2,
              scheme: '\\(v = \\sqrt{2 \\times 9.8 \\times 1.25}\\) = **4.95~m~s^{-1}** (1)'
            },
            {
              part: 'Calculate the magnitude of the change in momentum of the ball during the bounce.',
              marks: 2, lines: 3,
              scheme: ['The velocity reverses: \\(0.058 \\times (5.94 + 4.95)\\) (1); = **0.63~N~s** (1). Allow ecf.']
            },
            {
              part: 'Calculate the average resultant force on the ball while it is in contact with the floor.',
              marks: 2, lines: 2,
              scheme: ['\\(F = \\dfrac{\\Delta p}{\\Delta t} = \\dfrac{0.632}{0.020}\\) (1); = **32~N** upward (1). Allow ecf from (c).']
            },
            {
              part: 'The momentum of the ball changes during the bounce. Explain how the law of conservation of momentum still applies.',
              marks: 2, lines: 4,
              scheme: ['The ball is not an isolated system: the floor exerts a force on it (1); the Earth gains an equal and opposite momentum, so the momentum of ball and Earth is conserved (1)']
            }
          ]
        },
        'break',
        {
          text: 'The speed of a bullet is measured with a ballistic pendulum. A bullet of mass 0.012~kg is fired horizontally into a wooden block of mass 2.0~kg that hangs at rest on light strings. The bullet stays in the block, and the block swings up until it is 0.18~m above its starting position.',
          schemeBreak: true,
          body: [
            {
              part: 'Calculate the speed of the block and bullet just after the impact.',
              marks: 2, lines: 3,
              scheme: ['\\(\\tfrac{1}{2}mv^{2} = mgh\\): \\(v = \\sqrt{2 \\times 9.8 \\times 0.18}\\) (1); = **1.88~m~s^{-1}** (1)']
            },
            {
              part: 'Determine the speed of the bullet before the impact.',
              marks: 2, lines: 3,
              scheme: ['\\(0.012u = 2.012 \\times 1.88\\) (1); \\(u\\) = **\\(3.1 \\times 10^{2}\\)~m~s^{-1}** (1). Accept \\(3.2 \\times 10^{2}\\)~m~s^{-1}. Allow ecf from (a).']
            },
            {
              part: 'Calculate the kinetic energy transferred to other forms in the impact.',
              marks: 2, lines: 3,
              scheme: ['\\(\\tfrac{1}{2} \\times 0.012 \\times 315^{2}\\) = 595~J before; \\(\\tfrac{1}{2} \\times 2.012 \\times 1.88^{2}\\) = 3.5~J after (1); **590~J** transferred (1). Allow ecf.']
            },
            {
              part: 'Explain why conservation of momentum, and not conservation of kinetic energy, is used for the impact, while energy is used for the swing.',
              marks: 2, lines: 4,
              scheme: ['The impact is inelastic: kinetic energy is not conserved, but momentum is, as no external horizontal force acts (1); in the swing the tension and gravity act, so momentum changes but mechanical energy is conserved (1)']
            }
          ]
        },
        'break',
        {
          text: 'A car of mass 1200~kg traveling at 15~m~s^{-1} hits a concrete barrier and comes to rest.',
          body: [
            {
              part: 'Calculate the magnitude of the impulse on the car.',
              marks: 1, lines: 2,
              scheme: '\\(1200 \\times 15\\) = **\\(1.8 \\times 10^{4}\\)~N~s** (1)'
            },
            {
              part: 'The front of the car has a crumple zone, so the car takes 0.30~s to stop. A car with a rigid front would stop in 0.060~s. Calculate the average force on the car in each case.',
              marks: 2, lines: 4,
              scheme: ['\\(F = \\dfrac{\\Delta p}{\\Delta t}\\): crumple zone \\(\\dfrac{18\\,000}{0.30}\\) = **\\(6.0 \\times 10^{4}\\)~N** (1); rigid \\(\\dfrac{18\\,000}{0.060}\\) = **\\(3.0 \\times 10^{5}\\)~N** (1)']
            },
            {
              part: 'The driver wears a seat belt that stretches slightly in a crash. Explain how the seat belt reduces the risk of injury to the driver.',
              marks: 3, lines: 5,
              scheme: ['The driver’s change in momentum is fixed by the mass and speed (1)', 'The stretching belt makes the driver stop over a longer time (1); so the force on the driver is smaller, and it is spread across the chest (1)']
            }
          ]
        },
        'break',
        {
          text: 'An astronaut of mass 80~kg, including the spacesuit, floats at rest outside a space station. The astronaut throws a toolbox of mass 4.0~kg away at 3.0~m~s^{-1}.',
          body: [
            {
              part: 'Calculate the velocity of the astronaut just after the throw.',
              marks: 2, lines: 3,
              scheme: ['\\(0 = 4.0 \\times 3.0 + 80v\\) (1); \\(v\\) = **0.15~m~s^{-1}** opposite to the toolbox (1)']
            },
            {
              part: 'Explain, with reference to Newton’s third law, why the astronaut moves.',
              marks: 2, lines: 3,
              scheme: ['The astronaut pushes the toolbox; the toolbox pushes the astronaut with an equal and opposite force (1); this force acts for the same time, so the astronaut gains momentum in the opposite direction (1)']
            },
            {
              part: 'Calculate the total kinetic energy produced by the throw, and state where this energy came from.',
              marks: 3, lines: 3,
              scheme: ['\\(\\tfrac{1}{2} \\times 4.0 \\times 3.0^{2} + \\tfrac{1}{2} \\times 80 \\times 0.15^{2}\\) (1); = **19~J** (1); from chemical energy in the astronaut’s muscles (1)']
            }
          ]
        },
        {
          text: 'Water leaves a hose horizontally at 12~m~s^{-1} at a rate of 0.50~kg~s^{-1}. It hits a vertical wall.',
          body: [
            {
              part: 'The water stops when it hits the wall and runs down it. Calculate the force of the water on the wall.',
              marks: 2, lines: 2,
              scheme: ['\\(F = \\dfrac{\\Delta p}{\\Delta t} = 0.50 \\times 12\\) (1); = **6.0~N** (1)']
            },
            {
              part: 'The water is now aimed at a shield that makes it bounce back horizontally at 4.0~m~s^{-1}. Calculate the new force.',
              marks: 2, lines: 2,
              scheme: ['Change in velocity of each kilogram is \\(12 + 4.0\\) = 16~m~s^{-1} (1); \\(F = 0.50 \\times 16\\) = **8.0~N** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Trolley X of mass 0.80~kg moves at 0.50~m~s^{-1} toward trolley Y, also of mass 0.80~kg, which is at rest. They collide and stick together. The collision lasts 0.10~s.',
          body: [
            {
              part: 'Calculate the velocity of the trolleys after the collision.',
              marks: 1, lines: 2,
              scheme: '\\(0.80 \\times 0.50 = 1.6v\\): \\(v\\) = **0.25~m~s^{-1}** (1)'
            },
            {
              part: 'Sketch, on the same axes, how the momentum of X, the momentum of Y and the total momentum vary with time, from before the collision until after it. Label each line and the values on the momentum axis.',
              marks: 3, box: { height: 56 },
              scheme: ['X: 0.40~N~s falling to 0.20~N~s during the collision (1)', 'Y: 0 rising to 0.20~N~s over the same 0.10~s (1); total constant at 0.40~N~s throughout (1)']
            },
            {
              part: 'Calculate the average force on trolley Y during the collision, and state the average force on trolley X.',
              marks: 2, lines: 3,
              scheme: ['\\(F = \\dfrac{\\Delta p}{\\Delta t} = \\dfrac{0.20}{0.10}\\) = **2.0~N** on Y (1); **2.0~N** in the opposite direction on X (1)']
            },
            {
              part: 'Suggest why the trolleys may not have the calculated velocity in practice.',
              marks: 1, lines: 2,
              scheme: 'Friction or air resistance acts on the trolleys, so momentum is not exactly conserved (1)'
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
          text: 'A steel ball of mass 0.10~kg moves at 6.0~m~s^{-1} along a smooth horizontal groove. It collides head-on with a stationary steel ball of mass 0.30~kg, which moves off at 3.0~m~s^{-1}.',
          schemeBreak: true,
          body: [
            {
              part: 'Determine the velocity of the 0.10~kg ball, and show that the collision is elastic.',
              marks: 4, lines: 5,
              scheme: ['\\(0.10 \\times 6.0 = 0.10v + 0.30 \\times 3.0\\) (1); \\(v\\) = −3.0~m~s^{-1}, so **3.0~m~s^{-1} backward** (1)', 'Before: \\(E_{\\mathrm{k}} = \\tfrac{1}{2} \\times 0.10 \\times 6.0^{2}\\) = 1.8~J (1)', 'After: \\(\\tfrac{1}{2} \\times 0.10 \\times 3.0^{2} + \\tfrac{1}{2} \\times 0.30 \\times 3.0^{2}\\) = 0.45~J + 1.35~J = 1.8~J; kinetic energy is unchanged, so the collision is elastic (1). Allow ecf.']
            },
            {
              part: 'Explain why the magnitude of the change in momentum of the light ball is greater than its initial momentum.',
              marks: 2, lines: 2,
              scheme: ['The light ball reverses direction (1); \\(\\Delta p = 0.10 \\times (-3.0 - 6.0)\\), magnitude 0.90~N~s, more than 0.60~N~s (1)']
            }
          ]
        },
        {
          text: 'A wooden block of mass 0.10~kg rests at the edge of a smooth table, 0.80~m above the floor. A lump of clay of mass 0.020~kg moving horizontally at 15~m~s^{-1} hits the block and sticks to it. The block and clay leave the table together.',
          body: [
            {
              part: 'Determine the horizontal distance from the edge of the table to where the block lands.',
              marks: 4, lines: 5,
              scheme: ['\\(0.020 \\times 15 = 0.12v\\) (1); \\(v\\) = 2.5~m~s^{-1} (1)', 'Fall: \\(s = ut + \\tfrac{1}{2}at^{2}\\), \\(0.80 = \\tfrac{1}{2} \\times 9.8t^{2}\\), \\(t\\) = 0.40~s (1); \\(2.5 \\times 0.40\\) = **1.0~m** (1). Allow ecf.']
            },
            {
              part: 'Determine the fraction of the kinetic energy of the clay that is transferred to other forms in the collision.',
              marks: 2, lines: 2,
              scheme: ['Before \\(\\tfrac{1}{2} \\times 0.020 \\times 15^{2}\\) = 2.25~J; after \\(\\tfrac{1}{2} \\times 0.12 \\times 2.5^{2}\\) = 0.375~J (1)', '\\(\\dfrac{2.25 - 0.375}{2.25}\\) = **0.83** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A ball of mass 0.080~kg is dropped from rest from a height of 1.25~m onto a force sensor. The graph shows the force of the sensor on the ball during the bounce.',
          body: [
            {
              figure: 'graph', size: [120, 50],
              x: { min: 0, max: 12, major: 2, minor: 4, label: 'Time / ms', decimals: 0 },
              y: { min: 0, max: 140, major: 20, minor: 4, label: 'Force / N', decimals: 0 },
              path: [[0, 0.0], [0.5, 18.8], [1, 37.1], [1.5, 54.5], [2, 70.5], [2.5, 84.9], [3, 97.1], [3.5, 106.9], [4, 114.1], [4.5, 118.5], [5, 120.0], [5.5, 118.5], [6, 114.1], [6.5, 106.9], [7, 97.1], [7.5, 84.9], [8, 70.5], [8.5, 54.5], [9, 37.1], [9.5, 18.8], [10, 0.0], [12, 0]]
            },
            {
              part: 'Estimate the impulse on the ball from the sensor.',
              marks: 2, lines: 2,
              scheme: ['Area under the curve, by counting squares: about 19 large squares of \\(0.002 \\times 20\\) = 0.04~N~s (1); **0.76~N~s** (1). Allow 0.70 to 0.82.']
            },
            {
              part: 'Determine the height to which the ball rebounds. Ignore the weight of the ball during the contact.',
              marks: 4, lines: 5,
              scheme: ['\\(v^{2} - u^{2} = 2as\\): \\(v = \\sqrt{2 \\times 9.8 \\times 1.25}\\) = 4.95~m~s^{-1} (1); momentum before 0.396~N~s downward (1)', 'Momentum after \\(0.764 - 0.396\\) = 0.37~N~s upward, so \\(v = \\dfrac{0.37}{0.080}\\) = 4.6~m~s^{-1} (1); \\(h = \\dfrac{4.6^{2}}{2 \\times 9.8}\\) = **1.1~m** (1). Allow ecf from (a).']
            },
            {
              part: 'The impulse in (a) is uncertain by about 5%. Explain why the rebound height in (b) is far more uncertain.',
              marks: 2, lines: 3,
              scheme: ['The momentum after is the difference of two similar values: 0.04~N~s is about 10% of 0.37~N~s (1)', '\\(h\\) depends on \\(v^{2}\\), so its uncertainty doubles, to about 20% (1)']
            }
          ]
        }
      ]
    }
  ]
});
