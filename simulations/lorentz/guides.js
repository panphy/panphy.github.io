// Lorentz Transform scenario guides: one per scenario, keyed like LorentzScenarios.SCENARIOS.
// Each step lights up parts of the page (spotlight) and lists points; a point with a target
// gets a numbered arrow to it. Places on the diagram are given in S coordinates (c = 1).
//   spotlight: [{ el: selector | [selectors] }, { box: [x1, t1, x2, t2] }, { pill: prefix }]
//   target:    { el: selector }, { pt: [x, t] } or { pill: prefix } (a canvas label's text start)
//   try:       { text, done, isDone(app) } turns Next on once the student has done it
//   prepare(app) runs when the step opens (app is window.LorentzApp)
// Text may hold LaTeX between \( and \). Order a step's points so their targets run in the same
// direction as the list (top to bottom, for a card beside them), so the arrows never cross.
(function (root) {
  const inS = app => app.setViewFrame('S');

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
        {
          title: 'See it from the clock',
          spotlight: [{ el: '.view-bar .segmented' }],
          points: [
            { text: 'Draw the diagram as S′ sees it.', target: { el: '#viewSpBtn' } }
          ],
          try: {
            text: 'Press Frame S′.',
            done: 'The clock now stands still, and B is straight above A at \\(t\' = 3\\).',
            isDone: app => app.viewFrame() === 'Sp'
          }
        }
      ]
    }
  };

  const api = { GUIDES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorentzGuides = api;
})(typeof window !== 'undefined' ? window : globalThis);
