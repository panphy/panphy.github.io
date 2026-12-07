// C.3 deck slides 15–31 (Parts 2 and 3): diffraction through a gap and round an obstacle, the principle of
// superposition, constructive and destructive interference, intensity and amplitude, coherence, path
// difference, Young’s double slit and the double-slit pattern. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Diffraction and interference',
  file: 'C.3 - Diffraction and Interference',
  footer: 'Diffraction and Interference, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet.',
    'The intensity of a wave is proportional to the square of its amplitude.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Plane water waves of wavelength 2.0~cm pass through a gap in a barrier. For which width of gap do the waves spread out the most?',
          options: ['1.0~cm', '4.0~cm', '10~cm', '20~cm'],
          columns: 2,
          answer: 'A',
          scheme: 'Diffraction is greatest when the gap is about the wavelength or narrower.'
        },
        {
          text: 'Waves diffract as they pass through a gap. Which of these changes?',
          options: ['the wavelength', 'the frequency', 'the speed', 'the shape of the wavefronts'],
          columns: 2,
          answer: 'D',
          scheme: 'The medium is unchanged, so the speed, frequency and wavelength are too.'
        },
        {
          text: 'A boat is moored behind a harbor wall, out of the direct line of the gap in the wall. Which waves are most likely to reach the boat?',
          options: [
            'short-wavelength waves passing through a wide gap',
            'long-wavelength waves passing through a wide gap',
            'short-wavelength waves passing through a narrow gap',
            'long-wavelength waves passing through a narrow gap'
          ],
          answer: 'D',
          scheme: 'The larger the ratio of wavelength to gap, the more the waves spread.'
        },
        'break',
        {
          text: 'Two pulses of the same shape travel toward each other along a string. One is upward and one is downward. At the instant they overlap exactly, which describes the string?',
          optionHead: ['Displacement', 'Energy of the string'],
          options: [
            ['zero everywhere', 'zero'],
            ['zero everywhere', 'all kinetic'],
            ['twice the pulse height', 'all potential'],
            ['twice the pulse height', 'zero']
          ],
          answer: 'B',
          scheme: 'The displacements cancel, but the string is moving: the energy has not vanished.'
        },
        {
          text: 'Two waves of amplitudes 3.0~mm and 5.0~mm meet at a point in antiphase. What is the amplitude of the resultant?',
          options: ['2.0~mm', '4.0~mm', '8.0~mm', '15~mm'],
          columns: 2,
          answer: 'A',
          scheme: 'Crest meets trough: \\(5.0 - 3.0\\) = 2.0~mm.'
        },
        {
          text: 'The intensity of a wave is proportional to the square of its amplitude. The amplitude of a wave is tripled. By what factor does its intensity change?',
          options: ['3', '6', '9', '27'],
          columns: 2,
          answer: 'C',
          scheme: '\\(I \\propto A^{2}\\): \\(3^{2}\\) = 9.'
        },
        {
          text: 'Two waves overlap at a point. Which quantities add, according to the principle of superposition?',
          options: ['their intensities', 'their energies', 'their displacements', 'their speeds'],
          columns: 2,
          answer: 'C',
          scheme: 'The resultant displacement is the sum of the separate displacements.'
        },
        {
          text: 'Two coherent waves of intensities \\(I\\) and \\(9I\\) meet in antiphase. What is the resultant intensity?',
          options: ['\\(I\\)', '\\(4I\\)', '\\(8I\\)', '\\(16I\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'Amplitudes \\(A\\) and \\(3A\\): \\(3A - A = 2A\\), so the intensity is \\(2^{2} I = 4I\\).'
        },
        {
          text: 'Which pair of sources is coherent?',
          options: [
            'two lamps that emit light of the same color',
            'two candles of the same size',
            'two loudspeakers connected to the same signal generator',
            'two separate lasers of the same color'
          ],
          answer: 'C',
          scheme: 'One signal drives both, so their phase difference stays constant.'
        },
        'break',
        {
          text: 'Two sources in phase emit waves of wavelength 0.20~m. Which path difference gives destructive interference?',
          options: ['0.40~m', '0.50~m', '0.60~m', '0.80~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(0.50 = 2.5\\lambda\\), a whole number and a half of wavelengths.'
        },
        {
          text: 'Two coherent sources emit waves exactly in antiphase. Point M is the same distance from both sources. Which describes M?',
          options: [
            'a maximum, because the path difference is zero',
            'a maximum, because the sources are coherent',
            'neither, because the pattern is not steady',
            'a minimum, because the waves arrive in antiphase'
          ],
          answer: 'D',
          scheme: 'Zero path difference, so the waves arrive with the phase difference they started with: crest on trough.'
        },
        {
          text: 'Light of wavelength 450~nm passes through two slits 0.30~mm apart. The screen is 1.5~m away. What is the fringe spacing?',
          options: ['0.23~mm', '2.3~mm', '23~mm', '0.23~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(s = \\dfrac{\\lambda D}{d} = \\dfrac{(450 \\times 10^{-9}) \\times 1.5}{0.30 \\times 10^{-3}}\\) = \\(2.3 \\times 10^{-3}\\)~m'
        },
        {
          text: 'In a double-slit experiment the slit separation is halved and the distance to the screen is doubled. By what factor does the fringe spacing change?',
          options: ['\\(\\dfrac{1}{4}\\)', '1', '2', '4'],
          columns: 2,
          answer: 'D',
          scheme: '\\(s = \\dfrac{\\lambda D}{d}\\): \\(\\dfrac{2}{0.5}\\) = 4.'
        },
        'break',
        {
          text: 'Which change increases the fringe spacing in a double-slit experiment?',
          options: [
            'using slits that are closer together',
            'using blue light instead of red light',
            'moving the screen closer to the slits',
            'using a brighter source of the same color'
          ],
          answer: 'A',
          scheme: '\\(s = \\frac{\\lambda D}{d}\\): a smaller \\(d\\) gives a larger \\(s\\).'
        },
        {
          text: 'In a double-slit experiment, ten fringe spacings measure 18~mm. The slit separation is 0.40~mm and the screen is 1.2~m from the slits. What is the wavelength?',
          options: ['60~nm', '540~nm', '600~nm', '6000~nm'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\lambda = \\dfrac{sd}{D} = \\dfrac{(1.8 \\times 10^{-3}) \\times (0.40 \\times 10^{-3})}{1.2}\\) = \\(6.0 \\times 10^{-7}\\)~m'
        },
        {
          text: 'Light from one narrow slit gives an intensity \\(I\\) at the center of a screen. A second identical slit is opened nearby. Which gives the intensities of the bright and dark fringes?',
          optionHead: ['Bright fringes', 'Dark fringes'],
          options: [
            ['\\(2I\\)', '0'],
            ['\\(2I\\)', '\\(I\\)'],
            ['\\(4I\\)', '0'],
            ['\\(4I\\)', '\\(I\\)']
          ],
          answer: 'C',
          scheme: 'Twice the amplitude at a maximum, so four times the intensity; zero at a minimum.'
        },
        {
          text: 'White light is used in a double-slit experiment. Which describes the fringes?',
          options: [
            'All the fringes are white.',
            'The central fringe is white; the others are colored, with blue on the side nearer the center.',
            'The central fringe is white; the others are colored, with red on the side nearer the center.',
            'The central fringe is dark; the others are colored.'
          ],
          answer: 'B',
          scheme: 'All colors are bright at the center; blue has the smallest fringe spacing.'
        },
        {
          text: 'Two coherent microwave sources in phase emit waves of wavelength 3.0~cm. A detector is 62~cm from one source and 71~cm from the other. Which describes the signal at the detector?',
          options: [
            'a maximum, because the path difference is \\(3\\lambda\\)',
            'a minimum, because the path difference is \\(3\\lambda\\)',
            'a maximum, because the path difference is \\(1.5\\lambda\\)',
            'a minimum, because the path difference is \\(1.5\\lambda\\)'
          ],
          answer: 'A',
          scheme: '\\(\\dfrac{71 - 62}{3.0}\\) = 3: a whole number of wavelengths.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'Plane water waves of frequency 10~Hz approach two gaps in a ripple tank, P and Q, as shown. The wavelength is 1.5~cm. Gap P is about one wavelength wide and gap Q about four wavelengths wide.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="57.4mm" viewBox="0 0 108 62"><line x1="4.00" y1="30.00" x2="48.00" y2="30.00" stroke="#1b1b1b" stroke-width="0.35"/><line x1="4.00" y1="36.00" x2="48.00" y2="36.00" stroke="#1b1b1b" stroke-width="0.35"/><line x1="4.00" y1="42.00" x2="48.00" y2="42.00" stroke="#1b1b1b" stroke-width="0.35"/><line x1="4.00" y1="48.00" x2="48.00" y2="48.00" stroke="#1b1b1b" stroke-width="0.35"/><rect x="4" y="22.5" width="19.0" height="2" fill="#1b1b1b"/><rect x="29.0" y="22.5" width="19.0" height="2" fill="#1b1b1b"/><line x1="44.00" y1="52.00" x2="44.00" y2="46.00" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="42.68,48.40 44.00,46.00 45.32,48.40" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="26.0" y="60.0" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><line x1="60.00" y1="30.00" x2="104.00" y2="30.00" stroke="#1b1b1b" stroke-width="0.35"/><line x1="60.00" y1="36.00" x2="104.00" y2="36.00" stroke="#1b1b1b" stroke-width="0.35"/><line x1="60.00" y1="42.00" x2="104.00" y2="42.00" stroke="#1b1b1b" stroke-width="0.35"/><line x1="60.00" y1="48.00" x2="104.00" y2="48.00" stroke="#1b1b1b" stroke-width="0.35"/><rect x="60" y="22.5" width="10.0" height="2" fill="#1b1b1b"/><rect x="94.0" y="22.5" width="10.0" height="2" fill="#1b1b1b"/><line x1="100.00" y1="52.00" x2="100.00" y2="46.00" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="98.68,48.40 100.00,46.00 101.32,48.40" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="82.0" y="60.0" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Q</text></svg>' },
            {
              part: 'Draw, on the diagram, three wavefronts beyond each gap.',
              marks: 3,
              scheme: ['Beyond P: wavefronts spread into near semicircles (1)', 'Beyond Q: mostly straight, curving only at the edges (1)', 'The same spacing as the incoming waves in both (1)']
            },
            {
              part: 'Calculate the speed of the waves.',
              marks: 1, lines: 2,
              scheme: '\\(v = f\\lambda = 10 \\times 1.5\\) = **15~cm~s^{-1}** (1)'
            },
            {
              part: 'State and explain whether the wavelength beyond the gaps is different from the wavelength before them.',
              marks: 2, lines: 3,
              scheme: ['The same (1)', 'The waves stay in the same medium, so the speed and frequency, and so \\(\\lambda\\), are unchanged (1)']
            },
            {
              part: 'Explain why the waves beyond gap P have a smaller amplitude than those beyond gap Q.',
              marks: 2, lines: 3,
              scheme: ['Less of the incoming wavefront passes through the narrow gap, so less energy gets through (1)', 'And that energy is spread over a wider arc (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows two pulses on a long string at time \\(t\\) = 0. Pulse P, on the left, moves to the right and pulse Q, on the right, moves to the left. Each moves at 2.0~cm~s^{-1}.',
          body: [
            {
              figure: 'graph', size: [120, 30],
              x: { min: 0, max: 20, major: 2, minor: 2, label: 'Position along the string / cm', decimals: 0 },
              y: { min: -2, max: 3, major: 1, minor: 2, label: 'Displacement / cm', decimals: 0 },
              path: [[0, 0], [2, 0], [4, 2], [6, 0], [12, 0], [12, -1], [16, -1], [16, 0], [20, 0]]
            },
            {
              part: 'State the principle of superposition.',
              marks: 1, lines: 1,
              scheme: 'Where waves overlap, the resultant displacement is the sum of their separate displacements (1)'
            },
            {
              part: 'On the grid below, draw the shape of the string at \\(t\\) = 2.0~s.',
              marks: 3,
              scheme: ['Both pulses moved 4.0~cm: P from 6 to 10~cm, Q from 8 to 12~cm (1)', 'From 6 to 8~cm a rise to +2~cm, then a drop to +1~cm at 8~cm (1)', 'A straight line from +1~cm at 8~cm to −1~cm at 10~cm, then −1~cm to 12~cm (1)'],
              schemeFigure: {
                figure: 'graph', size: [100, 30],
                x: { min: 0, max: 20, major: 2, minor: 2, label: 'Position along the string / cm', decimals: 0 },
                y: { min: -2, max: 3, major: 1, minor: 2, label: 'Displacement / cm', decimals: 0 },
                path: [[0, 0], [6, 0], [8, 2], [8, 1], [10, -1], [12, -1], [12, 0], [20, 0]]
              }
            },
            {
              figure: 'graph', size: [120, 30],
              x: { min: 0, max: 20, major: 2, minor: 2, label: 'Position along the string / cm', decimals: 0 },
              y: { min: -2, max: 3, major: 1, minor: 2, label: 'Displacement / cm', decimals: 0 },
              line: [[0, 0], [20, 0]]
            },
            {
              part: 'Determine the displacement of the string at the 9.0~cm mark at \\(t\\) = 2.5~s.',
              marks: 2, lines: 2,
              scheme: ['Both pulses have moved 5.0~cm: the peak of P is at 9.0~cm, giving +2~cm, and Q covers 7 to 11~cm, giving −1~cm (1)', 'Resultant **+1~cm** (1)']
            },
            {
              part: 'Calculate the time at which the pulses first meet.',
              marks: 1, lines: 1,
              scheme: 'The gap of 6.0~cm closes at 4.0~cm~s^{-1}: \\(t = \\dfrac{6.0}{4.0}\\) = **1.5~s** (1)'
            },
            {
              part: 'Describe the two pulses at \\(t\\) = 6.0~s.',
              marks: 1, lines: 1,
              scheme: 'They have passed through each other and are separate again, each with its original shape (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Two loudspeakers emit coherent sound of the same frequency. At point P, the intensity of the sound from loudspeaker A alone is \\(1.8 \\times 10^{-6}\\)~W~m^{-2}, and from loudspeaker B alone it is \\(0.80 \\times 10^{-6}\\)~W~m^{-2}.',
          body: [
            {
              part: 'Show that the amplitude of the sound from A at P is 1.5 times the amplitude of the sound from B.',
              marks: 2, lines: 3,
              scheme: ['\\(I \\propto A^{2}\\), so \\(\\dfrac{A_{\\mathrm{A}}}{A_{\\mathrm{B}}} = \\sqrt{\\dfrac{I_{\\mathrm{A}}}{I_{\\mathrm{B}}}}\\) (1)', '\\(\\sqrt{\\dfrac{1.8}{0.80}} = \\sqrt{2.25}\\) = 1.5 (1)']
            },
            {
              part: 'The waves arrive at P in phase. Determine the intensity at P.',
              marks: 2, lines: 3,
              scheme: ['Resultant amplitude \\(1.5A + A = 2.5A\\), so the intensity is \\(2.5^{2}\\) times that from B (1)', '\\(6.25 \\times (0.80 \\times 10^{-6})\\) = **\\(5.0 \\times 10^{-6}\\)~W~m^{-2}** (1)']
            },
            {
              part: 'Determine the intensity at a point where the waves arrive in antiphase with the same amplitudes as at P.',
              marks: 1, lines: 2,
              scheme: '\\(1.5A - A = 0.5A\\): \\(0.5^{2} \\times (0.80 \\times 10^{-6})\\) = **\\(2.0 \\times 10^{-7}\\)~W~m^{-2}** (1)'
            },
            {
              part: 'The two loudspeakers together deliver \\(2.6 \\times 10^{-6}\\)~W~m^{-2} on average. Explain why an intensity of \\(5.0 \\times 10^{-6}\\)~W~m^{-2} at P does not break the conservation of energy.',
              marks: 2, lines: 3,
              scheme: ['Interference moves energy from the minima to the maxima (1)', 'Averaged across the pattern the intensity is still \\(2.6 \\times 10^{-6}\\)~W~m^{-2} (1)']
            },
            {
              part: 'Noise-canceling headphones emit sound in antiphase with the noise, with an amplitude 90% of that of the noise. Calculate the fraction of the intensity of the noise that remains.',
              marks: 1, lines: 2,
              scheme: 'Resultant amplitude 0.10 of the noise, so \\(0.10^{2}\\) = **0.01**, or 1% (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Two loudspeakers 1.5~m apart are connected to the same signal generator and emit sound of frequency 680~Hz in phase. The speed of sound is 340~m~s^{-1}. A listener at point X is 4.00~m from one loudspeaker and 5.25~m from the other.',
          body: [
            {
              part: 'Calculate the wavelength of the sound.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = \\dfrac{v}{f} = \\dfrac{340}{680}\\) = **0.50~m** (1)'
            },
            {
              part: 'Determine whether the listener at X hears a loud or a quiet sound.',
              marks: 2, lines: 3,
              scheme: ['Path difference \\(5.25 - 4.00\\) = 1.25~m = \\(2.5\\lambda\\) (1)', 'A whole number and a half of wavelengths: destructive, **quiet** (1)']
            },
            {
              part: 'The frequency is slowly increased from 680~Hz. Determine the lowest frequency at which the sound at X is loud.',
              marks: 2, lines: 3,
              scheme: ['Loud when \\(1.25 = n\\lambda\\); the next case is \\(n\\) = 3, \\(\\lambda\\) = 0.417~m (1)', '\\(f = \\dfrac{340}{0.417}\\) = **816~Hz** (1)']
            },
            {
              part: 'At 680~Hz, the wires to one loudspeaker are swapped so that the loudspeakers emit in antiphase. State and explain what the listener at X now hears.',
              marks: 2, lines: 3,
              scheme: ['A loud sound (1)', 'The extra half cycle from the sources adds to the half wavelength of path difference, so the waves now arrive in phase (1)']
            },
            {
              part: 'Suggest why the sound at a quiet point in a real room is not completely silent.',
              marks: 1, lines: 2,
              scheme: 'The amplitudes at X differ, since one loudspeaker is further away; or sound reflected from the walls also arrives (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student uses a laser and a double slit to measure the wavelength of the laser light. The slit separation is (0.30 ± 0.01)~mm and the screen is (2.40 ± 0.01)~m from the slits. The student measures the distance across 8 fringe spacings as (41.6 ± 1.0)~mm.',
          body: [
            {
              part: 'Explain why the light leaving the two slits is coherent.',
              marks: 2, lines: 3,
              scheme: ['Both slits are lit by the same wavefront from one laser (1)', 'Whatever the source does, both slits do together, so the phase difference stays constant (1)']
            },
            {
              part: 'Explain why the student measures across 8 fringe spacings rather than one.',
              marks: 1, lines: 2,
              scheme: 'The same absolute uncertainty is a smaller fraction of a larger distance (1)'
            },
            {
              part: 'Determine the wavelength of the light.',
              marks: 3, lines: 4,
              scheme: ['\\(s = \\dfrac{41.6}{8}\\) = 5.2~mm (1)', '\\(s = \\dfrac{\\lambda D}{d}\\), so \\(\\lambda = \\dfrac{sd}{D} = \\dfrac{(5.2 \\times 10^{-3}) \\times (0.30 \\times 10^{-3})}{2.40}\\) (1)', '= **\\(6.5 \\times 10^{-7}\\)~m** (1)']
            },
            {
              part: 'Determine the absolute uncertainty in the wavelength.',
              marks: 3, lines: 4,
              scheme: ['Fractional uncertainties: \\(\\dfrac{1.0}{41.6}\\) = 2.4%, \\(\\dfrac{0.01}{0.30}\\) = 3.3%, \\(\\dfrac{0.01}{2.40}\\) = 0.4% (1)', 'Total 6.1% (1)', '\\(\\lambda\\) = **(6.5 ± 0.4) \\(\\times 10^{-7}\\)~m** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A student shines a green laser of wavelength 532~nm through a double slit and measures the fringe spacing \\(s\\) for different distances \\(D\\) between the slits and the screen.',
          body: [
            { table: { head: ['\\(D\\) / m', '0.80', '1.20', '1.60', '2.00', '2.40'], rows: [['\\(s\\) / mm', '2.1', '3.3', '4.2', '5.4', '6.3']] } },
            {
              part: 'On the grid, plot a graph of \\(s\\) against \\(D\\) and draw the line of best fit.',
              marks: 3,
              scheme: ['At least four points plotted correctly (1)', 'All five points correct to within half a small square (1)', 'A straight line through the origin (1)']
            },
            {
              figure: 'graph', size: [110, 58],
              x: { min: 0, max: 2.5, major: 0.5, minor: 5, label: '*D* / m', decimals: 1 },
              y: { min: 0, max: 7, major: 1, minor: 5, label: '*s* / mm', decimals: 0 }
            },
            {
              part: 'State why the line is expected to pass through the origin.',
              marks: 1, lines: 2,
              scheme: '\\(s = \\dfrac{\\lambda}{d} D\\), with \\(\\lambda\\) and \\(d\\) constant: \\(s\\) is proportional to \\(D\\) (1)'
            },
            {
              part: 'Determine the gradient of the line.',
              marks: 2, lines: 3,
              scheme: ['A large triangle (1)', 'Gradient = **\\(2.7 \\times 10^{-3}\\)** (accept 2.5 to \\(2.8 \\times 10^{-3}\\)), no unit (1)']
            },
            {
              part: 'Determine the slit separation.',
              marks: 2, lines: 3,
              scheme: ['Gradient \\(= \\dfrac{\\lambda}{d}\\), so \\(d = \\dfrac{532 \\times 10^{-9}}{2.7 \\times 10^{-3}}\\) (1)', '= **\\(2.0 \\times 10^{-4}\\)~m** (1). Allow ecf from (c).']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Light of one wavelength passes through two very narrow slits. A screen shows a pattern of bright and dark fringes with a fringe spacing of 3.0~mm. With one slit covered, the intensity at the center of the screen is \\(I_{0}\\).',
          body: [
            {
              part: 'Explain, in terms of path difference, how the bright and dark fringes form.',
              marks: 2, lines: 4,
              scheme: ['Bright where the path difference is a whole number of wavelengths, so the waves arrive in phase (1)', 'Dark where it is a whole number and a half, so they arrive in antiphase and cancel (1)']
            },
            {
              part: 'On the axes, sketch how the intensity varies with distance from the center of the pattern, with both slits open.',
              marks: 3,
              scheme: ['Maxima of \\(4I_{0}\\) (1)', 'At 0, ±3.0, ±6.0 and ±9.0~mm (1)', 'Smooth curves falling to zero halfway between (1)'],
              schemeFigure: {
                figure: 'graph', size: [100, 32],
                x: { min: -9, max: 9, major: 3, minor: 3, label: 'Distance from the center / mm', decimals: 0 },
                y: { min: 0, max: 5, major: 1, minor: 2, label: 'Intensity / *I*_{0}', decimals: 0 },
                path: Array.from({ length: 181 }, (_, i) => { const x = -9 + i * 0.1; return [x, 4 * Math.cos(Math.PI * x / 3) ** 2]; })
              }
            },
            {
              figure: 'graph', size: [120, 44],
              x: { min: -9, max: 9, major: 3, minor: 3, label: 'Distance from the center / mm', decimals: 0 },
              y: { min: 0, max: 5, major: 1, minor: 2, label: 'Intensity / *I*_{0}', decimals: 0 }
            },
            {
              part: 'Opening the second slit makes some points on the screen darker than with one slit alone. Explain why this is evidence that light is a wave.',
              marks: 2, lines: 3,
              scheme: ['Adding a second stream of particles could only add light (1)', 'Waves superpose, and waves in antiphase cancel (1)']
            }
          ]
        },
        'break',
        {
          text: 'Two dippers fixed to the same bar make circular waves in a ripple tank. They are 6.0~cm apart and vibrate at 15~Hz. Point P is 18.0~cm from one dipper and 22.5~cm from the other. P is on the second line of still water out from the central line.',
          body: [
            {
              part: 'Explain why the dippers are coherent sources.',
              marks: 1, lines: 2,
              scheme: 'They are fixed to the same bar, so they vibrate at the same frequency with a constant phase difference (1)'
            },
            {
              part: 'Describe the motion of the water at P.',
              marks: 1, lines: 2,
              scheme: 'It stays still: the waves always arrive in antiphase (1)'
            },
            {
              part: 'Determine the wavelength of the waves.',
              marks: 2, lines: 3,
              scheme: ['The second line of still water has a path difference of \\(1.5\\lambda\\) (1)', '\\(1.5\\lambda = 22.5 - 18.0\\), so \\(\\lambda\\) = **3.0~cm** (1)']
            },
            {
              part: 'Calculate the speed of the waves.',
              marks: 1, lines: 2,
              scheme: '\\(v = f\\lambda = 15 \\times 0.030\\) = **0.45~m~s^{-1}** (1). Allow ecf.'
            },
            {
              part: 'The frequency of the dippers is increased. State and explain the change in the pattern.',
              marks: 2, lines: 3,
              scheme: ['The wavelength is shorter (1)', 'So the lines of still water are closer together, and there are more of them (1)']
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
          schemeBreak: true,
          text: 'Two radio transmitters A and B, 600~m apart, broadcast the same signal in phase at a frequency of 100~MHz. A straight road runs parallel to the line through them, 5.0~km away. The speed of radio waves is \\(3.00 \\times 10^{8}\\)~m~s^{-1}.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="34.4mm" viewBox="0 0 110 42"><circle cx="24" cy="8" r="1.4" fill="#1b1b1b"/><circle cx="24" cy="28" r="1.4" fill="#1b1b1b"/><text x="20.0" y="9.2" font-size="3.4" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><text x="20.0" y="29.2" font-size="3.4" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><line x1="14.00" y1="8.00" x2="14.00" y2="28.00" stroke="#1b1b1b" stroke-width="0.25"/><line x1="12.80" y1="8.00" x2="15.20" y2="8.00" stroke="#1b1b1b" stroke-width="0.25"/><line x1="12.80" y1="28.00" x2="15.20" y2="28.00" stroke="#1b1b1b" stroke-width="0.25"/><text x="11.5" y="19.2" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">600 m</text><line x1="26.00" y1="18.00" x2="96.00" y2="18.00" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><rect x="96" y="2" width="8" height="32" fill="#e2e5e9" stroke="#1b1b1b" stroke-width="0.3"/><text x="100.0" y="38.0" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">road</text><line x1="24.00" y1="36.00" x2="96.00" y2="36.00" stroke="#1b1b1b" stroke-width="0.25"/><line x1="24.00" y1="34.80" x2="24.00" y2="37.20" stroke="#1b1b1b" stroke-width="0.25"/><line x1="96.00" y1="34.80" x2="96.00" y2="37.20" stroke="#1b1b1b" stroke-width="0.25"/><text x="60.0" y="40.5" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">5.0 km</text><line x1="100.00" y1="28.00" x2="100.00" y2="10.00" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="98.68,12.40 100.00,10.00 101.32,12.40" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="60.0" y="15.5" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">not to scale</text></svg>' },
            {
              part: 'A driver on the road notices that the radio signal fades and returns again and again. Explain why.',
              marks: 2, lines: 2,
              scheme: ['The waves from the two transmitters interfere (1)', 'Along the road the path difference changes, so the car passes alternately through points of constructive and destructive interference (1)']
            },
            {
              part: 'The car travels at 20~m~s^{-1}. Determine the time between one fade and the next.',
              marks: 3, lines: 3,
              scheme: ['\\(\\lambda = \\dfrac{c}{f} = \\dfrac{3.00 \\times 10^{8}}{100 \\times 10^{6}}\\) = 3.0~m (1)', '\\(s = \\dfrac{\\lambda D}{d} = \\dfrac{3.0 \\times 5000}{600}\\) = 25~m (1)', '\\(t = \\dfrac{25}{20}\\) = **1.25~s** (1)']
            },
            {
              part: 'State one assumption made in using \\(s = \\frac{\\lambda D}{d}\\) here, and comment on whether it is justified.',
              marks: 2, lines: 2,
              scheme: ['The distance to the road is much greater than the separation of the transmitters, so the angles are small (1)', '5.0~km against 0.60~km, so it holds near the center line, but not far along the road (1)']
            },
            {
              part: 'Suggest why the signal does not fade to zero.',
              marks: 1, lines: 2,
              scheme: 'The waves arrive with different amplitudes, as the car is at different distances from the transmitters; or reflected waves also arrive (1)'
            }
          ]
        },
        'break',
        {
          text: 'A lamp emits light of two wavelengths only, 480~nm (blue) and 640~nm (red). The light passes through two narrow slits 0.40~mm apart onto a screen 1.60~m away.',
          body: [
            {
              part: 'Calculate the fringe spacing for each color.',
              marks: 2, lines: 3,
              scheme: ['Blue: \\(s = \\dfrac{\\lambda D}{d} = \\dfrac{(480 \\times 10^{-9}) \\times 1.60}{0.40 \\times 10^{-3}}\\) = 1.92~mm (1)', 'Red: 2.56~mm (1)']
            },
            {
              part: 'The center of the pattern is a mix of red and blue. Determine the least distance from the center at which a bright fringe of the same mixed color appears.',
              marks: 3, lines: 4,
              scheme: ['Both colors are bright there: a whole number of each spacing (1)', '\\(4 \\times 1.92 = 3 \\times 2.56\\) (1)', '= **7.68~mm** (1)']
            },
            {
              part: 'Determine the least distance from the center at which a bright blue fringe appears with no red light.',
              marks: 2, lines: 4,
              scheme: ['Blue bright at \\(1.92n\\); red dark at \\((m + \\tfrac{1}{2}) \\times 2.56\\) (1)', 'They first agree at **3.84~mm**: blue \\(n = 2\\), red \\(m = 1\\) (1)']
            },
            {
              part: 'One slit is now partly covered, so the amplitude of the light from it at the screen is 0.60 of the amplitude from the other slit. Determine the ratio of the intensity of a bright fringe to the intensity of a dark fringe.',
              marks: 2, lines: 4,
              scheme: ['Maximum amplitude 1.60, minimum 0.40 (1)', '\\(\\dfrac{1.60^{2}}{0.40^{2}}\\) = **16** (1)']
            }
          ]
        }
      ]
    }
  ]
});
