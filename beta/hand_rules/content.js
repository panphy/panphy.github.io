// Text for the hand rules sim: what each rule means, and the status line for each pose problem.

export const RULES_TEXT = {
  wire: {
    heading: 'A current makes a magnetic field that circles the wire.',
    description: 'Grip the wire with your right hand, thumb along the conventional current. Your curled fingers point the way the field lines go around the wire. The lines are circles centered on the wire, and there is no north or south pole.',
    evidence: 'Reverse the current and the field reverses too: turn your thumb around and your fingers curl the other way. The field is strongest close to the wire, so the circles are drawn closer together there.',
    deeper: 'The field at a distance \\(r\\) from a long straight wire is \\(B = \\dfrac{\\mu_0 I}{2\\pi r}\\), where \\(\\mu_0 = 4\\pi \\times 10^{-7}\\ \\mathrm{T\\,m\\,A^{-1}}\\). Double the distance and the field halves.'
  },
  solenoid: {
    heading: 'In a solenoid, the thumb finds the north pole.',
    description: 'Curl the fingers of your right hand the way the conventional current flows around the turns of the coil. Your thumb points along the field inside the coil, toward the end that acts as a north pole.',
    evidence: 'Outside, the field lines leave the north end and loop around to the south end, like the field of a bar magnet. Inside, they are close together and almost parallel, so the field there is strong and nearly uniform.',
    deeper: 'Inside a long solenoid with \\(n\\) turns per meter, \\(B = \\mu_0 n I\\). The field does not depend on the coil’s radius. An iron core makes it hundreds of times stronger, which is how an electromagnet works.'
  },
  left: {
    heading: 'The left-hand rule finds the force on a current in a field.',
    description: 'Hold the thumb, first finger and second finger of your left hand at right angles. First finger: Field (north to south). Second finger: Current (conventional, + to −). Thumb: the force, and the Motion it causes.',
    evidence: 'This is the motor effect. The force is at right angles to both the field and the current. Reverse either the field or the current and the force reverses; reverse both and it does not change.',
    deeper: 'The size of the force is \\(F = BIL\\) when the wire is at right angles to the field. At an angle \\(\\theta\\) to the field, \\(F = BIL\\sin\\theta\\): a wire along the field feels no force. In vector form, \\(\\boldsymbol{F} = I\\boldsymbol{L} \\times \\boldsymbol{B}\\).'
  },
  right: {
    heading: 'The right-hand rule finds the current a moving wire induces.',
    description: 'Hold the thumb, first finger and second finger of your right hand at right angles. Thumb: the Motion of the wire. First finger: Field (north to south). Second finger: the induced Current (conventional).',
    evidence: 'This is the generator effect. A current is induced only while the wire cuts across the field lines, so it needs a complete circuit and motion across the field. Move the wire the other way, or reverse the field, and the current reverses.',
    deeper: 'The induced emf across the moving wire is \\(\\varepsilon = BLv\\). Check the induced current with the left-hand rule: the force on it points against the motion. This is Lenz’s law, and it is why turning a generator takes work.'
  }
};

export const HAND_NAMES = { left: 'left hand', right: 'right hand' };

export const POSE_MESSAGES = {
  'straighten-index': 'Point your first finger straight',
  'straighten-thumb': 'Stick your thumb straight out',
  'straighten-middle': 'Straighten your second finger',
  'middle-angle': 'Turn your second finger to 90° from your first',
  'thumb-angle': 'Hold your thumb at 90° to your first finger',
  'thumb-middle-angle': 'Hold your thumb at 90° to your second finger',
  'curl-fingers': 'Curl your fingers into a fist',
  'thumb-out': 'Stick your thumb out along the wire'
};
