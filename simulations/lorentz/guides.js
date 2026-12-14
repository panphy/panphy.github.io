// Lorentz Transform scenario guides: one per scenario, keyed like LorentzScenarios.SCENARIOS.
// Each step lights up parts of the page (spotlight) and lists points; a point with a target
// gets a numbered arrow to it. Places on the diagram are given in S coordinates (c = 1).
//   spotlight: [{ el: selector | [selectors] }, { box: [x1, t1, x2, t2] }, { pill: prefix }]
//   target:    { el: selector }, { pt: [x, t] } or { pill: prefix } (a canvas label's text start)
//   try:       { text, done, isDone(app) } turns Next on once the student has done it
//   prepare(app) runs when the step opens (app is window.LorentzApp)
//   input(id) reads a number field, for isDone checks
// Text may hold LaTeX between \( and \). Order a step's points so their targets run in the same
// direction as the list (top to bottom, for a card beside them), so the arrows never cross.
(function (root) {
  const inS = app => app.setViewFrame('S');
  const input = id => parseFloat(document.getElementById(id).value);
  const seen = { low: false, high: false };
  const nowMoved = from => () => Math.abs(input('nowInput') - from) > 0.05;
  const seeFromSp = (done, title = 'See it from S′') => ({
    title,
    spotlight: [{ el: '.view-bar .segmented' }],
    points: [{ text: 'Draw the diagram as S′ sees it.', target: { el: '#viewSpBtn' } }],
    try: { text: 'Press Frame S′.', done, isDone: app => app.viewFrame() === 'Sp' }
  });

  const GUIDES = {
    'time-dilation': {
      title: 'Time dilation',
      steps: [
        {
          title: 'A clock that rides with S′',
          prepare: inS,
          spotlight: [{ el: '#velocitySection' }, { el: ['label.toggle-row:has(#velocityToggle)', '#clockControls'] }],
          points: [
            { text: 'Frame S′ moves at \\(v = 0.6c\\) relative to S.', target: { el: '#speedInput' } },
            { text: '\\(\\gamma = 1.25\\) sets how big the effect will be.', target: { el: '#gammaValue' } },
            { text: 'The clock moves at \\(u = 0.6c\\) too, so in S′ it stands still: \\(u\' = 0\\).', target: { el: '#uPrimeValue' } }
          ]
        },
        {
          title: 'The clock’s worldline',
          prepare: inS,
          spotlight: [{ box: [-1.3, -0.5, 3.9, 5.8] }],
          points: [
            { text: 'The orange line is the clock’s worldline: where it is at each moment in S.', target: { pt: [2.7, 4.5] } },
            { text: 'Each tick is one second on the clock itself, its proper time \\(\\tau\\).', target: { pt: [1.5, 2.5] } },
            { text: 'The ticks match the \\(t\'\\) axis numbers: the clock keeps S′ time.', target: { pt: [0.75, 1.25] } }
          ]
        },
        {
          title: 'Two ticks, two events',
          prepare: inS,
          spotlight: [{ box: [-1.3, -0.6, 2.8, 4.5] }],
          points: [
            { text: 'Event A: the clock reads 0.', target: { pt: [0, 0] } },
            { text: 'Event B: the clock reads 3.', target: { pt: [2.25, 3.75] } },
            { text: 'Both events happen at the clock, so it times them directly: \\(\\Delta\\tau = 3\\) s.' }
          ]
        },
        {
          title: 'Timed from S',
          prepare: inS,
          spotlight: [{ box: [-1.3, -0.5, 2.8, 4.5] }, { pill: 't=' }, { pill: 'x=' }],
          points: [
            { text: 'In S, B happens at \\(t = 3.75\\) s…', target: { pill: 't=' } },
            { text: '…and \\(2.25\\) light-seconds from A, so S needs two clocks, one at each place.', target: { pill: 'x=' } },
            { text: 'The moving clock shows less time: \\(\\Delta t = \\gamma\\,\\Delta\\tau = 1.25 \\times 3\\) s.' }
          ]
        },
        {
          title: 'Compare the frames',
          prepare: inS,
          spotlight: [{ el: '#pairPanel' }],
          points: [
            { text: 'In S, where the clock moves, \\(\\Delta t = 3.75\\) s. In S′, where it is at rest, \\(\\Delta t\' = 3.00\\) s.', target: { el: 'tr:has(#pairDt)' } },
            { text: 'Proper time is the time on a clock present at both events: the shortest time any frame measures.', target: { el: 'tr:has(#pairProper)' } }
          ]
        },
        seeFromSp('The clock now stands still, and B is straight above A at \\(t\' = 3\\).', 'See it from the clock')
      ]
    },

    'length-contraction': {
      title: 'Length contraction',
      steps: [
        {
          title: 'A rod that rides with S′',
          prepare: inS,
          spotlight: [{ el: '#velocitySection' }, { el: ['label.toggle-row:has(#rodToggle)', '#rodControls'] }],
          points: [
            { text: 'Frame S′ moves at \\(v = 0.6c\\) relative to S.', target: { el: '#speedInput' } },
            { text: 'The rod is at rest in S′, where it is \\(L_0 = 2\\) light-seconds long: its proper length.', target: { el: '#rodInput' } }
          ]
        },
        {
          title: 'The rod through time',
          prepare: inS,
          spotlight: [{ box: [-0.4, -0.5, 5, 6.3] }],
          points: [
            { text: 'The shaded band is the rod’s history: its edges are the worldlines of its two ends.', target: { pt: [2.85, 4.75] } },
            { text: 'Both ends move at \\(v\\), so the band leans like the \\(t\'\\) axis.' }
          ]
        },
        {
          title: 'Measuring a moving rod',
          prepare: inS,
          spotlight: [{ box: [-1.3, 0.4, 5, 3.9] }],
          points: [
            { text: 'To measure a length, find both ends at the same moment.' },
            { text: 'The blue now line is one moment in S′: \\(t\' = 1\\) s.', target: { pill: 't′ = ' } },
            { text: 'The green now line is one moment in S: \\(t = 1\\) s.', target: { pill: 't = ' } }
          ]
        },
        {
          title: 'Two lengths',
          prepare: inS,
          spotlight: [{ box: [-0.2, 0.4, 3.6, 3.2] }, { pill: 'L₀' }, { pill: 'L = ' }],
          points: [
            { text: 'Along its now line, S′ finds the rod at rest: \\(L_0 = 2.00\\).', target: { pill: 'L₀' } },
            { text: 'Along its now line, S finds \\(L = 1.60\\): shorter.', target: { pill: 'L = ' } },
            { text: '\\(L = \\dfrac{L_0}{\\gamma} = \\dfrac{2}{1.25}\\): only the length along the motion contracts.' }
          ]
        },
        {
          title: 'At every moment',
          prepare: inS,
          spotlight: [{ el: '#nowRow' }],
          points: [
            { text: 'Move the now lines through time.', target: { el: '#nowSlider' } }
          ],
          try: {
            text: 'Drag the slider, or press ▶.',
            done: 'The now lines move, but S always measures 1.60: the rod is shorter in S at every moment.',
            isDone: nowMoved(1)
          }
        },
        seeFromSp('Now the rod stands still and the now line of S′ is flat. The now line of S is tilted: S marks the two ends at different moments.')
      ]
    },

    simultaneity: {
      title: 'Relativity of simultaneity',
      steps: [
        {
          title: 'At the same time in S',
          prepare: inS,
          spotlight: [{ box: [-2.6, 2.5, 5, 3.6] }],
          points: [
            { text: 'A and B both happen at \\(t = 3\\) s, 4 light-seconds apart.' },
            { text: 'The green now line joins every event at that moment in S.', target: { pill: 't = ' } }
          ]
        },
        {
          title: 'A moment in S′',
          prepare: inS,
          spotlight: [{ box: [-2.6, 2.2, 5, 5.6] }],
          points: [
            { text: 'The blue now line is one moment in S′, \\(t\' = 3\\) s. It is tilted, like the \\(x\'\\) axis.', target: { pill: 't′ = ' } },
            { text: 'A and B are not on it, so in S′ they do not happen together.' }
          ]
        },
        {
          title: 'Timed from S′',
          prepare: inS,
          spotlight: [{ box: [-0.6, 1.6, 2.6, 3.6] }, { pill: 't′=' }],
          points: [
            { text: 'Read B’s time in S′ along the \\(x\'\\) direction: \\(t\' = 2.25\\) s.', target: { pill: 't′=' } },
            { text: 'A happens at \\(t\' = 5.25\\) s, so in S′ B comes first.' }
          ]
        },
        {
          title: 'Compare the frames',
          prepare: inS,
          spotlight: [{ el: '#pairPanel' }],
          points: [
            { text: 'Spacelike: not even light gets from A to B in time, so neither can cause the other.', target: { el: '#pairClass' } },
            { text: '\\(\\Delta t = 0\\) in S, but \\(\\Delta t\' = -3\\) s: in S′, B happens 3 s before A.', target: { el: 'tr:has(#pairDt)' } }
          ]
        },
        {
          title: 'Sweep through time',
          prepare: inS,
          spotlight: [{ el: '#nowRow' }],
          points: [
            { text: 'Each now line sweeps up its frame’s moments.', target: { el: '#nowPlayBtn' } }
          ],
          try: {
            text: 'Press ▶, or drag the slider.',
            done: 'The green line reaches A and B together. The blue line reaches B first.',
            isDone: nowMoved(3)
          }
        },
        seeFromSp('Now the now line of S′ is flat, and B sits below A: in S′, B happens first.')
      ]
    },

    'velocity-addition': {
      title: 'Velocity addition',
      steps: [
        {
          title: 'Two velocities',
          prepare: inS,
          spotlight: [{ el: '#velocitySection' }, { el: ['label.toggle-row:has(#velocityToggle)', '#clockControls'] }],
          points: [
            { text: 'Frame S′ moves at \\(v = 0.6c\\) relative to S.', target: { el: '#speedInput' } },
            { text: 'The clock moves at \\(u = 0.8c\\) in S.', target: { el: '#velocityInput' } }
          ]
        },
        {
          title: 'The clock’s worldline',
          prepare: inS,
          spotlight: [{ box: [-0.4, -0.5, 5, 6.3] }],
          points: [
            { text: 'The orange line is the clock’s worldline: 0.8 light-seconds for each second of \\(t\\).', target: { pt: [4, 5] } },
            { text: 'The \\(t\'\\) axis is the worldline of S′, moving at 0.6c.', target: { pt: [1.8, 3] } }
          ]
        },
        {
          title: 'Predict',
          prepare: inS,
          spotlight: [{ box: [-0.4, -0.5, 5, 6.3] }],
          points: [
            { text: 'Everyday sense says S′ sees the clock at \\(u\' = u - v = 0.2c\\).' },
            { text: 'Relativity says \\(u\' = \\dfrac{u - v}{1 - uv/c^2}\\).' },
            { text: 'Work out \\(u\'\\) before you go on.' }
          ]
        },
        {
          title: 'Check',
          prepare: inS,
          spotlight: [{ el: ['label.toggle-row:has(#velocityToggle)', '#clockControls'] }],
          points: [
            { text: '\\(u\' = \\dfrac{0.8 - 0.6}{1 - 0.48}\\,c = 0.38c\\), almost twice \\(0.2c\\).', target: { el: '#uPrimeValue' } }
          ]
        },
        seeFromSp('In S′ the clock’s worldline leans less: it covers 0.38 light-seconds for each second of \\(t\'\\).'),
        {
          title: 'No faster than light',
          spotlight: [{ el: '#velocitySection' }, { el: ['label.toggle-row:has(#velocityToggle)', '#clockControls'] }],
          points: [
            { text: 'Send S′ the other way, so the speeds should add up.', target: { el: '#speedSlider' } },
            { text: 'Watch \\(u\'\\).', target: { el: '#uPrimeValue' } }
          ],
          try: {
            text: 'Set \\(v\\) to −0.95c.',
            done: '\\(0.8c + 0.95c\\) would be \\(1.75c\\), but \\(u\' = 0.99c\\): no frame sees the clock reach the speed of light.',
            isDone: () => input('speedInput') <= -0.945
          }
        }
      ]
    },

    causality: {
      title: 'Causality and order',
      steps: [
        {
          title: 'Three events',
          prepare: inS,
          spotlight: [{ box: [-0.7, 0.3, 3.6, 4.6] }],
          points: [
            { text: 'C lies inside A’s future light cone: a signal slower than light can get from A to C.', target: { pt: [1, 4] } },
            { text: 'B lies outside it: only a signal faster than light could get from A to B.', target: { pt: [3, 2] } }
          ]
        },
        {
          title: 'A and B',
          prepare: inS,
          spotlight: [{ el: '#pairPanel' }],
          points: [
            { text: 'The frames disagree: A comes first in S, B in S′.', target: { el: '#pairOrder' } },
            { text: '\\(s^2 < 0\\): the pair is spacelike, so neither event can cause the other.', target: { el: 'tr:has(#pairS2)' } }
          ]
        },
        {
          title: 'A and C',
          prepare: inS,
          spotlight: [{ box: [-0.7, 0.3, 3.6, 4.6] }],
          points: [
            { text: 'Now measure A and C instead.' }
          ],
          try: {
            text: 'Click B to clear it, then click C.',
            done: 'A and C are selected.',
            isDone: app => app.selectedLabels().slice().sort().join() === 'A,C'
          }
        },
        {
          title: 'Cause and effect',
          prepare: inS,
          spotlight: [{ el: '#pairPanel' }],
          points: [
            { text: 'Timelike: a signal slower than light can get from A to C.', target: { el: '#pairClass' } },
            { text: '\\(\\Delta t\\) and \\(\\Delta t\'\\) are both positive: A comes first in both frames.', target: { el: 'tr:has(#pairDt)' } },
            { text: '\\(s^2 > 0\\), the same in every frame.', target: { el: 'tr:has(#pairS2)' } }
          ]
        },
        {
          title: 'Try to flip it',
          prepare: app => { inS(app); seen.low = seen.high = false; },
          spotlight: [{ el: '#velocitySection' }],
          points: [
            { text: 'For \\(v > c/3\\), A and B swap order. Can any \\(v\\) swap A and C?', target: { el: '#speedSlider' } }
          ],
          try: {
            text: 'Drag \\(v\\) to each end of its range.',
            done: '\\(\\Delta t\'\\) stays positive: A always comes before C. Only a pair that could be cause and effect has an order every frame agrees on.',
            isDone: () => {
              const v = input('speedInput');
              seen.low = seen.low || v <= -0.9;
              seen.high = seen.high || v >= 0.9;
              return seen.low && seen.high;
            }
          }
        }
      ]
    }
  };

  const api = { GUIDES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorentzGuides = api;
})(typeof window !== 'undefined' ? window : globalThis);
