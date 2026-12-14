// Lorentz Transform scenarios: each sets up the diagram for one idea.
// v and clock (u) are fractions of c; rod is the proper length L0; tau places the now lines;
// events are [x, t] in S, labeled A, B, C, … in order; select lists the selected events by
// index; show turns display switches on or off (DEFAULT_SHOW lists them). prompt is the
// scenario's question, shown as the menu's tooltip.
(function (root) {
  const DEFAULT_SHOW = {
    restAxes: true, grid: true, hyperbola: false, events: true,
    movingAxes: true, movingGrid: false, simultaneity: false, projections: true
  };
  const SCENARIOS = {
    free: {
      prompt: 'Add events, drag them and change v to see how their coordinates change.',
      v: 0.6,
      events: [[1, 2], [-2, 2]]
    },
    'time-dilation': {
      prompt: 'The clock moves with S′, and A and B are two of its ticks. Compare Δt in S with Δt′, the time the clock itself shows.',
      v: 0.6,
      clock: 0.6,
      show: { hyperbola: true },
      events: [[0, 0], [2.25, 3.75]],
      select: [0, 1]
    },
    'length-contraction': {
      prompt: 'The rod is at rest in S′. Each frame measures it along its own now line: compare L with L₀.',
      v: 0.6,
      rod: 2,
      tau: 1,
      show: { simultaneity: true },
      events: []
    },
    simultaneity: {
      prompt: 'A and B happen at the same time in S. Do they in S′? Drag or play the now lines.',
      v: 0.6,
      tau: 3,
      show: { simultaneity: true },
      events: [[-2, 3], [2, 3]],
      select: [0, 1]
    },
    'velocity-addition': {
      prompt: 'The clock moves at u = 0.80c in S. Predict its velocity u′ in S′, then draw the diagram in Frame S′ to check.',
      v: 0.6,
      clock: 0.8,
      events: []
    },
    causality: {
      prompt: 'Measure each pair of events. Which pairs could be cause and effect, and for which do the frames disagree about the order?',
      v: 0.6,
      show: { hyperbola: true },
      events: [[0, 1], [3, 2], [1, 4]],
      select: [0, 1]
    }
  };

  const api = { DEFAULT_SHOW, SCENARIOS };

  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LorentzScenarios = api;
})(typeof window !== 'undefined' ? window : globalThis);
