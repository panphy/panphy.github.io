// Every published worksheet, by deck. Each topic page (worksheets/<deck>/index.html) lists its deck's
// sheets from here; the hub's Worksheets pill under a deck card links to that page.
// A sheet's `file` is its PDF name in pdf/ (the sheet file's `file`); keep marks in step with it.
window.DP_WORKSHEETS = {
  'a1-kinematics': {
    code: 'A.1',
    title: 'Kinematics',
    sheets: [
      {
        title: 'Describing motion and motion graphs',
        file: 'A.1 - Describing Motion and Motion Graphs',
        parts: 'Parts 1 and 2', slides: '3–19', marks: 87,
        topics: 'Distance and displacement, speed and velocity, acceleration, and reading displacement–time and velocity–time graphs.'
      },
      {
        title: 'Equations of motion',
        file: 'A.1 - Equations of Motion',
        parts: 'Part 3', slides: '20–31', marks: 90,
        topics: 'The four equations for uniform acceleration, free fall and measuring g.'
      },
      {
        title: 'Projectile motion',
        file: 'A.1 - Projectile Motion',
        parts: 'Part 4', slides: '32–45', marks: 92,
        topics: 'Launches horizontally and at an angle, fluid resistance and terminal velocity.'
      }
    ]
  },
  'a2-forces-and-momentum': {
    code: 'A.2',
    title: 'Forces and momentum',
    sheets: [
      {
        title: 'Newton’s laws and forces',
        file: 'A.2 - Newton’s Laws and Forces',
        parts: 'Parts 1 and 2', slides: '3–30', marks: 104,
        topics: 'Free-body diagrams, Newton’s three laws, elevators, slopes and friction, tension and pulleys, Hooke’s law, buoyancy, viscous drag and terminal velocity.'
      },
      {
        title: 'Momentum and collisions',
        file: 'A.2 - Momentum and Collisions',
        parts: 'Parts 3 and 4', slides: '31–46', marks: 98,
        topics: 'Momentum, impulse and force, rocket thrust, collisions and explosions.'
      },
      {
        title: 'Circular motion',
        file: 'A.2 - Circular Motion',
        parts: 'Part 5', slides: '51–64', marks: 100,
        topics: 'Angular velocity and period, centripetal acceleration and force, what provides it, a car on a level bend, the conical pendulum and vertical circles.'
      }
    ]
  }
};
