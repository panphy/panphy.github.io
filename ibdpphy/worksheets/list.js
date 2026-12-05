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
  },
  'a3-work-energy-and-power': {
    code: 'A.3',
    title: 'Work, energy and power',
    sheets: [
      {
        title: 'Work and energy',
        file: 'A.3 - Work and Energy',
        parts: 'Parts 1 and 2', slides: '3–19', marks: 103,
        topics: 'Work done by a force, positive, negative and zero work, force–displacement graphs, kinetic energy, the work–energy principle, gravitational and elastic potential energy, springs and braking distances.'
      },
      {
        title: 'Energy conservation, power and efficiency',
        file: 'A.3 - Energy Conservation, Power and Efficiency',
        parts: 'Parts 3 and 4', slides: '20–35', marks: 99,
        topics: 'Conservation of mechanical energy, energy graphs of a fall, resistive forces, power and P = Fv, efficiency and Sankey diagrams, energy density and pumped storage.'
      }
    ]
  },
  'a4-rigid-body-mechanics': {
    code: 'A.4',
    title: 'Rigid body mechanics',
    sheets: [
      {
        title: 'Torque and rotational motion',
        file: 'A.4 - Torque and Rotational Motion',
        parts: 'Parts 1 and 2', slides: '3–16', marks: 100, level: 'HL',
        topics: 'Torque, rotational equilibrium, beams, levers and ladders, angular velocity, the equations of rotational motion and angular velocity–time graphs.'
      },
      {
        title: 'Moment of inertia and angular momentum',
        file: 'A.4 - Moment of Inertia and Angular Momentum',
        parts: 'Parts 3 and 4', slides: '17–35', marks: 100, level: 'HL',
        topics: 'Moment of inertia, Newton’s second law for rotation, conservation of angular momentum, angular impulse, rotational kinetic energy and rolling.'
      }
    ]
  },
  'a5-galilean-and-special-relativity': {
    code: 'A.5',
    title: 'Galilean and special relativity',
    sheets: [
      {
        title: 'Galilean relativity and Einstein’s postulates',
        file: 'A.5 - Galilean Relativity and Einstein’s Postulates',
        parts: 'Parts 1 and 2', slides: '3–20', marks: 102, level: 'HL',
        topics: 'Inertial frames, Galilean transformations and velocity addition, Einstein’s postulates, the Lorentz factor, Lorentz transformations and relativistic velocity addition.'
      },
      {
        title: 'Time, length and space–time',
        file: 'A.5 - Time, Length and Space–Time',
        parts: 'Parts 3 and 4', slides: '21–39', marks: 101, level: 'HL',
        topics: 'Simultaneity, time dilation and proper time, length contraction and proper length, muon decay, the space–time interval and space–time diagrams.'
      }
    ]
  },
  'b1-thermal-energy-transfers': {
    code: 'B.1',
    title: 'Thermal energy transfers',
    sheets: [
      {
        title: 'Temperature, heating and changes of phase',
        file: 'B.1 - Temperature, Heating and Changes of Phase',
        parts: 'Parts 1 and 2', slides: '3–25', marks: 101,
        topics: 'Particles and density, kelvin and average kinetic energy, internal energy and thermal equilibrium, specific heat capacity, mixing, specific latent heat, heating curves and evaporation.'
      },
      {
        title: 'Conduction, convection and radiation',
        file: 'B.1 - Conduction, Convection and Radiation',
        parts: 'Parts 3 and 4', slides: '26–43', marks: 95,
        topics: 'Conduction and thermal conductivity, convection currents, black bodies, the Stefan–Boltzmann law, luminosity and apparent brightness, and Wien’s law.'
      }
    ]
  },
  'b2-greenhouse-effect': {
    code: 'B.2',
    title: 'Greenhouse effect',
    sheets: [
      {
        title: 'The greenhouse effect',
        file: 'B.2 - The Greenhouse Effect',
        parts: 'Parts 1–3', slides: '3–33', marks: 99,
        topics: 'Emissivity, albedo, the solar constant and the inverse square law, mean intensity, planets with no atmosphere, Wien peaks and photon energies, greenhouse gases and resonance, one-layer and partly absorbing models, the enhanced greenhouse effect.'
      }
    ]
  },
  'b3-gas-laws': {
    code: 'B.3',
    title: 'Gas laws',
    sheets: [
      {
        title: 'Pressure and the gas laws',
        file: 'B.3 - Pressure and the Gas Laws',
        parts: 'Parts 1 and 2', slides: '3–23', marks: 99,
        topics: 'Pressure, amount of substance and the Avogadro constant, Boyle’s law, the pressure law, Charles’s law and absolute zero, the ideal gas equation and pressure–volume diagrams.'
      },
      {
        title: 'The kinetic theory of gases',
        file: 'B.3 - The Kinetic Theory of Gases',
        parts: 'Part 3', slides: '24–35', marks: 97,
        topics: 'The ideal gas model, pressure from molecular collisions, root-mean-square speed, mean kinetic energy and temperature, internal energy and real gases.'
      }
    ]
  },
  'b4-thermodynamics': {
    code: 'B.4',
    title: 'Thermodynamics',
    sheets: [
      {
        title: 'The first law and gas processes',
        file: 'B.4 - The First Law and Gas Processes',
        parts: 'Parts 1 and 2', slides: '3–21', marks: 103, level: 'HL',
        topics: 'Internal energy of an ideal gas, work done by a gas and pressure–volume areas, the first law, isovolumetric, isobaric, isothermal and adiabatic changes, and cycles.'
      },
      {
        title: 'Entropy and heat engines',
        file: 'B.4 - Entropy and Heat Engines',
        parts: 'Parts 3 and 4', slides: '22–40', marks: 99, level: 'HL',
        topics: 'Microstates and entropy, entropy changes, the second law, heat engines and efficiency, the Carnot cycle and refrigerators.'
      }
    ]
  },
  'b5-current-and-circuits': {
    code: 'B.5',
    title: 'Current and circuits',
    sheets: [
      {
        title: 'Current, resistance and power',
        file: 'B.5 - Current, Resistance and Power',
        parts: 'Parts 1 and 2', slides: '3–19', marks: 100,
        topics: 'Charge and current, potential difference and emf, resistance and Ohm’s law, I–V characteristics, resistivity, electrical power and energy.'
      },
      {
        title: 'Circuits, cells and sensors',
        file: 'B.5 - Circuits, Cells and Sensors',
        parts: 'Parts 3 and 4', slides: '20–36', marks: 98,
        topics: 'Series and parallel combinations, junctions and loops, potential dividers, meters, emf and internal resistance, thermistor and LDR sensors.'
      }
    ]
  },
  'c1-simple-harmonic-motion': {
    code: 'C.1',
    title: 'Simple harmonic motion',
    sheets: [
      {
        title: 'Simple harmonic motion',
        file: 'C.1 - Simple Harmonic Motion',
        parts: 'Parts 1–3', slides: '3–27', marks: 98,
        topics: 'Conditions for simple harmonic motion, acceleration and displacement, period and angular frequency, graphs of displacement, velocity and acceleration, the mass on a spring, the simple pendulum and energy.'
      },
      {
        title: 'SHM equations and energy',
        file: 'C.1 - SHM Equations and Energy',
        parts: 'Part 4', slides: '28–36', marks: 102, level: 'HL',
        topics: 'The equations of simple harmonic motion, greatest speed and acceleration, phase, velocity at any displacement, and kinetic, potential and total energy.'
      }
    ]
  },
  'c2-wave-model': {
    code: 'C.2',
    title: 'Wave model',
    sheets: [
      {
        title: 'The wave model',
        file: 'C.2 - The Wave Model',
        parts: 'Parts 1–3', slides: '3–25', marks: 102,
        topics: 'Transverse and longitudinal waves, wavelength, frequency, period and amplitude, wave speed, displacement–distance and displacement–time graphs, sound, electromagnetic waves and seismic waves.'
      }
    ]
  },
  'c3-wave-phenomena': {
    code: 'C.3',
    title: 'Wave phenomena',
    sheets: [
      {
        title: 'Waves at a boundary',
        file: 'C.3 - Waves at a Boundary',
        parts: 'Part 1', slides: '3–14', marks: 100,
        topics: 'Wavefronts and rays, reflection and refraction, Snell’s law and refractive index, critical angle and total internal reflection, prisms and optical fibers.'
      },
      {
        title: 'Diffraction and interference',
        file: 'C.3 - Diffraction and Interference',
        parts: 'Parts 2 and 3', slides: '15–31', marks: 98,
        topics: 'Diffraction, superposition, coherence and path difference, two-source interference, Young’s double slit and the double-slit pattern.'
      },
      {
        title: 'Slits and gratings',
        file: 'C.3 - Slits and Gratings',
        parts: 'Part 4', slides: '32–44', marks: 99, level: 'HL',
        topics: 'Single-slit diffraction, the modulated double-slit pattern, multiple slits, diffraction gratings and spectra, and resolving close wavelengths.'
      }
    ]
  },
  'c4-standing-waves-and-resonance': {
    code: 'C.4',
    title: 'Standing waves and resonance',
    sheets: [
      {
        title: 'Standing waves and resonance',
        file: 'C.4 - Standing Waves and Resonance',
        parts: 'Parts 1–3', slides: '3–28', marks: 99,
        topics: 'Standing waves, nodes and antinodes, harmonics on strings and in pipes, the resonance tube, natural frequency, resonance and damping.'
      }
    ]
  },
  'c5-doppler-effect': {
    code: 'C.5',
    title: 'Doppler effect',
    sheets: [
      {
        title: 'The Doppler effect',
        file: 'C.5 - The Doppler Effect',
        parts: 'Parts 1 and 2', slides: '3–17', marks: 94,
        topics: 'The Doppler effect for sound, wavefront diagrams for moving sources and observers, red and blue shift, spectral lines of stars and galaxies, rotating galaxies, radar and Doppler ultrasound.'
      },
      {
        title: 'Doppler equations for sound',
        file: 'C.5 - Doppler Equations for Sound',
        parts: 'Part 3', slides: '18–24', marks: 91, level: 'HL',
        topics: 'Moving-source and moving-observer equations, choosing the signs, finding a speed from a shift, approaching the speed of sound, and echoes from moving sources.'
      }
    ]
  },
  'd1-gravitational-fields': {
    code: 'D.1',
    title: 'Gravitational fields',
    sheets: [
      {
        title: 'Kepler’s laws',
        file: 'D.1 - Kepler’s Laws',
        parts: 'Part 1', slides: '3–14', marks: 100,
        topics: 'Elliptical orbits, equal areas in equal times, Kepler’s third law as ratios, comets, exoplanets and satellites, and plotting period against radius.'
      },
      {
        title: 'Gravitation and gravitational fields',
        file: 'D.1 - Gravitation and Gravitational Fields',
        parts: 'Parts 2 and 3', slides: '15–33', marks: 97,
        topics: 'Newton’s law of gravitation, the inverse square law, weighing planets, gravitational field strength and field lines, satellites, and the field of two bodies.'
      },
      {
        title: 'Energy and orbits',
        file: 'D.1 - Energy and Orbits',
        parts: 'Part 4', slides: '34–50', marks: 99, level: 'HL',
        topics: 'Gravitational potential energy and potential, potential gradient and equipotentials, orbital speed and satellite energy, changing orbit, escape speed and drag.'
      }
    ]
  },
  'd2-electric-and-magnetic-fields': {
    code: 'D.2',
    title: 'Electric and magnetic fields',
    sheets: [
      {
        title: 'Electric charge and Coulomb’s law',
        file: 'D.2 - Electric Charge and Coulomb’s Law',
        parts: 'Part 1', slides: '3–16', marks: 99,
        topics: 'Two kinds of charge, conservation of charge, charging by friction, contact and induction, Coulomb’s law, permittivity and Millikan’s experiment.'
      },
      {
        title: 'Electric and magnetic fields',
        file: 'D.2 - Electric and Magnetic Fields',
        parts: 'Parts 2 and 3', slides: '17–34', marks: 97,
        topics: 'Electric field strength, field lines, charged spheres, the uniform field between parallel plates, and the magnetic fields of magnets, wires, coils and solenoids.'
      },
      {
        title: 'Electric potential and potential energy',
        file: 'D.2 - Electric Potential and Potential Energy',
        parts: 'Part 4', slides: '35–45', marks: 99, level: 'HL',
        topics: 'Electric potential energy and potential, work done and the electronvolt, the potential gradient, equipotentials and charged conducting spheres.'
      }
    ]
  },
  'd3-motion-in-electromagnetic-fields': {
    code: 'D.3',
    title: 'Motion in electromagnetic fields',
    sheets: [
      {
        title: 'Charges in electric and magnetic fields',
        file: 'D.3 - Charges in Electric and Magnetic Fields',
        parts: 'Parts 1 and 2', slides: '3–22', marks: 99,
        topics: 'Charges accelerated and deflected in uniform electric fields, the magnetic force on a moving charge and its direction, circular paths, the charge-to-mass ratio, helical paths and crossed fields.'
      },
      {
        title: 'Forces on currents',
        file: 'D.3 - Forces on Currents',
        parts: 'Part 3', slides: '23–33', marks: 96,
        topics: 'The force on a current-carrying conductor and its direction, the current balance, the field of a long straight wire, and the force between parallel wires.'
      }
    ]
  },
  'd4-induction': {
    code: 'D.4',
    title: 'Induction',
    sheets: [
      {
        title: 'Magnetic flux and Faraday’s law',
        file: 'D.4 - Magnetic Flux and Faraday’s Law',
        parts: 'Part 1', slides: '3–12', marks: 100, level: 'HL',
        topics: 'Inducing an emf, magnetic flux and flux linkage, Faraday’s law, changing field, area or angle, search coils, and flux–time and emf–time graphs.'
      },
      {
        title: 'Lenz’s law and generators',
        file: 'D.4 - Lenz’s Law and Generators',
        parts: 'Parts 2 and 3', slides: '13–29', marks: 100, level: 'HL',
        topics: 'Lenz’s law and energy, magnetic braking, emf in a moving conductor, rods on rails, the rotating coil, peak emf and frequency, and ac generators.'
      }
    ]
  },
  'e1-structure-of-the-atom': {
    code: 'E.1',
    title: 'Structure of the atom',
    sheets: [
      {
        title: 'Discovering the nucleus',
        file: 'E.1 - Discovering the Nucleus',
        parts: 'Part 1', slides: '3–19', marks: 98,
        topics: 'The Geiger–Marsden–Rutherford experiment, the nuclear model, nucleon and proton numbers, nuclide notation, isotopes, and the sizes of the atom and the nucleus.'
      },
      {
        title: 'Energy levels and spectra',
        file: 'E.1 - Energy Levels and Spectra',
        parts: 'Part 2', slides: '20–31', marks: 95,
        topics: 'Photons and the electronvolt, discrete energy levels, ionization energy, transitions, emission and absorption spectra, and identifying elements in stars.'
      },
      {
        title: 'Nuclear size and the Bohr model',
        file: 'E.1 - Nuclear Size and the Bohr Model',
        parts: 'Part 3', slides: '32–45', marks: 95, level: 'HL',
        topics: 'Distance of closest approach, nuclear radius and density, the Bohr model of hydrogen, quantized angular momentum and the limits of the Bohr model.'
      }
    ]
  },
  'e2-quantum-physics': {
    code: 'E.2',
    title: 'Quantum physics',
    sheets: [
      {
        title: 'The photoelectric effect',
        file: 'E.2 - The Photoelectric Effect',
        parts: 'Part 1', slides: '3–16', marks: 99, level: 'HL',
        topics: 'Photon energies, the observations the wave model cannot explain, work function and threshold frequency, Einstein’s equation, stopping potential and finding the Planck constant.'
      },
      {
        title: 'Matter waves and Compton scattering',
        file: 'E.2 - Matter Waves and Compton Scattering',
        parts: 'Parts 2 and 3', slides: '17–36', marks: 96, level: 'HL',
        topics: 'The de Broglie wavelength, electron and neutron diffraction, wave–particle duality, the Compton shift and photon momentum.'
      }
    ]
  },
  'e3-radioactive-decay': {
    code: 'E.3',
    title: 'Radioactive decay',
    sheets: [
      {
        title: 'Binding energy and radioactive decay',
        file: 'E.3 - Binding Energy and Radioactive Decay',
        parts: 'Parts 1 and 2', slides: '3–26', marks: 97,
        topics: 'Isotopes, the strong nuclear force, mass defect and binding energy, binding energy per nucleon, alpha, beta and gamma decay equations, neutrinos, penetration and ionization.'
      },
      {
        title: 'Half-life',
        file: 'E.3 - Half-Life',
        parts: 'Part 3', slides: '27–36', marks: 94,
        topics: 'Activity and count rate, random decay, half-life from data and graphs, background correction, carbon dating and choosing a source.'
      },
      {
        title: 'Stability and the decay law',
        file: 'E.3 - Stability and the Decay Law',
        parts: 'Part 4', slides: '37–50', marks: 99, level: 'HL',
        topics: 'Nuclear stability and the strong force, nuclear energy levels, the beta spectrum and the neutrino, the decay constant and the decay law, activity, logarithmic graphs and radioactive dating.'
      }
    ]
  },
  'e4-fission': {
    code: 'E.4',
    title: 'Fission',
    sheets: [
      {
        title: 'Fission and nuclear reactors',
        file: 'E.4 - Fission and Nuclear Reactors',
        parts: 'Parts 1–3', slides: '3–32', marks: 95,
        topics: 'Induced fission and fission equations, energy from masses and binding energy, chain reactions and critical mass, reactor design, power station efficiency, fission products and nuclear waste.'
      }
    ]
  },
  'e5-fusion-and-stars': {
    code: 'E.5',
    title: 'Fusion and stars',
    sheets: [
      {
        title: 'Fusion and the life of a star',
        file: 'E.5 - Fusion and the Life of a Star',
        parts: 'Parts 1 and 2', slides: '3–22', marks: 101,
        topics: 'Fusion reactions and the energy released, binding energy per nucleon, conditions for fusion, stellar equilibrium, how mass decides a star’s life, red giants, white dwarfs, supernovae and neutron stars.'
      },
      {
        title: 'The HR diagram and measuring stars',
        file: 'E.5 - The HR Diagram and Measuring Stars',
        parts: 'Parts 3 and 4', slides: '23–42', marks: 101,
        topics: 'The HR diagram and its regions, Wien’s law and the Stefan–Boltzmann law for stars, luminosity and apparent brightness, stellar parallax, the parsec, light-year and astronomical unit.'
      }
    ]
  }
};
