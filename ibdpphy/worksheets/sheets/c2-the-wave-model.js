// C.2 deck slides 3–25 (Parts 1–3): traveling waves, transverse and longitudinal waves, wavelength, frequency,
// period and amplitude, the wave equation, displacement–position and displacement–time graphs, the direction
// a particle moves, graphs of a longitudinal wave, sound waves, electromagnetic waves and the spectrum.
// Practice for students in their own time.

// A wave profile on the graph figure, with labeled points marked on it: [x, y, label, dx, dy].
const waveGraph = (o, marks = []) => {
  const [pw, ph] = o.size;
  const X = (v) => 20 + (v - o.x.min) / (o.x.max - o.x.min) * pw;
  const Y = (v) => 4 + ph - (v - o.y.min) / (o.y.max - o.y.min) * ph;
  const extra = marks.map(([x, y, lab, dx = 1.2, dy = -1.8]) =>
    `<circle cx="${X(x).toFixed(2)}" cy="${Y(y).toFixed(2)}" r="0.9" fill="#1b1b1b"/>` + TestFigures.text(X(x) + dx, Y(y) + dy, lab)).join('');
  return TestFigures.graph(o).replace('</svg>', `${extra}</svg>`);
};
const sine = (amp, period, end, n = 160) =>
  Array.from({ length: n + 1 }, (_, i) => [end * i / n, amp * Math.sin(2 * Math.PI * (end * i / n) / period)]);

Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'The wave model',
  file: 'C.2 - The Wave Model',
  footer: 'The Wave Model, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Take the speed of sound in air as 340~m~s^{-1} unless a question gives another value.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Ripples spread across a pond and pass a floating cork. Which describes the motion of the cork?',
          options: ['It moves along with the ripples.', 'It oscillates about a fixed position.', 'It stays at rest.', 'It moves toward the source of the ripples.'],
          answer: 'B',
          scheme: 'The wave transfers energy, not matter: the cork oscillates about its own place.'
        },
        {
          text: 'Which wave is longitudinal?',
          options: ['a radio wave', 'a ripple on water', 'a sound wave in air', 'a wave on a stretched string'],
          columns: 2,
          answer: 'C',
          scheme: 'In a sound wave the air oscillates along the direction of travel; the others are transverse.'
        },
        {
          text: 'What is the wavelength of a wave?',
          options: [
            'the distance from a crest to the next trough',
            'the distance a particle moves in one period',
            'the greatest displacement of a particle',
            'the distance between neighboring points that are in step'
          ],
          answer: 'D',
          scheme: 'Neighboring points in step: crest to crest, or compression to compression.'
        },
        'break',
        {
          text: 'On a rope carrying a transverse wave, the vertical distance from a crest to a trough is 18~cm. The horizontal distance from a crest to the neighboring trough is 1.2~m. What are the amplitude and the wavelength of the wave?',
          optionHead: ['Amplitude', 'Wavelength'],
          options: [
            ['9~cm', '2.4~m'],
            ['18~cm', '1.2~m'],
            ['9~cm', '1.2~m'],
            ['18~cm', '2.4~m']
          ],
          answer: 'A',
          scheme: 'Amplitude is half the crest-to-trough height, 9~cm; crest to trough is half a wavelength, so \\(\\lambda\\) = 2.4~m.'
        },
        {
          text: 'A buoy rises and falls 8 times in 4.0~s as water waves pass it. The crests are 1.5~m apart. What is the speed of the waves?',
          options: ['0.75~m~s^{-1}', '3.0~m~s^{-1}', '6.0~m~s^{-1}', '12~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(f = \\dfrac{8}{4.0}\\) = 2.0~Hz; \\(v = f\\lambda = 2.0 \\times 1.5\\) = 3.0~m~s^{-1}.'
        },
        {
          text: 'A sound wave in air has a period of 0.025~s. What is its wavelength?',
          options: ['\\(7.4 \\times 10^{-5}\\)~m', '0.12~m', '0.34~m', '8.5~m'],
          columns: 2,
          answer: 'D',
          scheme: '\\(v = \\dfrac{\\lambda}{T}\\), so \\(\\lambda = vT = 340 \\times 0.025\\) = 8.5~m.'
        },
        {
          text: 'A loudspeaker in air plays a note. The frequency of the note is doubled. What happens to the speed and the wavelength of the sound?',
          optionHead: ['Speed', 'Wavelength'],
          options: [
            ['doubled', 'unchanged'],
            ['unchanged', 'doubled'],
            ['unchanged', 'halved'],
            ['halved', 'halved']
          ],
          answer: 'C',
          scheme: 'The medium sets the speed; \\(\\lambda = \\dfrac{v}{f}\\) is halved.'
        },
        {
          text: 'Water waves pass from deep water into shallow water, where they travel more slowly. What happens to the frequency and the wavelength of the waves?',
          optionHead: ['Frequency', 'Wavelength'],
          options: [
            ['unchanged', 'decreases'],
            ['decreases', 'unchanged'],
            ['decreases', 'decreases'],
            ['unchanged', 'increases']
          ],
          answer: 'A',
          scheme: 'The source sets the frequency; \\(\\lambda = \\dfrac{v}{f}\\) falls with \\(v\\).'
        },
        'break',
        {
          text: 'Which can be determined from a graph of displacement against position for a wave, on its own?',
          options: ['amplitude and wavelength', 'amplitude and period', 'wavelength and period', 'wavelength and wave speed'],
          columns: 2,
          answer: 'A',
          scheme: 'A snapshot shows the amplitude and the repeat distance, the wavelength; it says nothing about time.'
        },
        {
          text: [
            'The graph shows the displacement of one particle of a medium against time as a wave passes.',
            waveGraph({
              size: [100, 23],
              x: { min: 0, max: 10, major: 1, minor: 5, label: 'time / ms', decimals: 0 },
              y: { min: -2, max: 2, major: 1, minor: 5, label: 'displacement / mm', decimals: 0 },
              line: [[0, 0], [10, 0]],
              path: sine(1.5, 4, 10)
            }),
            'What is the frequency of the wave?'
          ],
          options: ['0.25~Hz', '125~Hz', '250~Hz', '500~Hz'],
          columns: 2,
          answer: 'C',
          scheme: 'The repeat time is the period, 4.0~ms: \\(f = \\dfrac{1}{T} = \\dfrac{1}{4.0 \\times 10^{-3}}\\) = 250~Hz.'
        },
        {
          text: [
            'The graph shows the displacement of a rope against position at one instant. The wave travels to the **left**. P is at a crest and Q has zero displacement.',
            waveGraph({
              size: [100, 22],
              x: { min: 0, max: 2.0, major: 0.5, minor: 5, label: 'position / m', decimals: 1 },
              y: { min: -4, max: 4, major: 2, minor: 4, label: 'displacement / cm', decimals: 0 },
              line: [[0, 0], [2.0, 0]],
              path: sine(3, 0.8, 2.0)
            }, [[1.0, 3, 'P', -1.1, -2.2], [1.2, 0, 'Q', 1.0, -1.6]]),
            'Which describes the motion of P and of Q at this instant?'
          ],
          optionHead: ['P', 'Q'],
          options: [
            ['at rest', 'moving upward'],
            ['at rest', 'moving downward'],
            ['moving downward', 'moving upward'],
            ['moving upward', 'at rest']
          ],
          answer: 'B',
          scheme: 'Shift the curve a little left: P, at a crest, is at rest; Q drops toward the arriving trough.'
        },
        {
          text: 'A particle of a transverse wave is at a crest. Which describes its speed and the size of its acceleration?',
          options: ['speed maximum, acceleration maximum', 'speed maximum, acceleration zero', 'speed zero, acceleration zero', 'speed zero, acceleration maximum'],
          columns: 2,
          answer: 'D',
          scheme: 'Simple harmonic motion: at rest, with the greatest acceleration, at the greatest displacement.'
        },
        'break',
        {
          text: 'Two particles on a long string carrying a wave are 1.5 wavelengths apart. How do their motions compare?',
          options: [
            'They have the same displacement at every instant.',
            'They have equal and opposite displacements at every instant.',
            'One is a quarter of a period behind the other.',
            'They oscillate with different amplitudes.'
          ],
          answer: 'B',
          scheme: 'One wavelength puts them in step; the extra half wavelength makes them exactly opposite.'
        },
        {
          text: 'A longitudinal wave travels to the right. A displacement to the right is positive. Where on a graph of displacement against position is the center of a compression?',
          options: [
            'where the displacement is a positive maximum',
            'where the displacement is a negative maximum',
            'where the displacement is zero and the particles on each side are displaced toward it',
            'where the displacement is zero and the particles on each side are displaced away from it'
          ],
          answer: 'C',
          scheme: 'Particles on both sides have moved toward the point, crowding together there.'
        },
        {
          text: 'Which lists electromagnetic waves in order of increasing wavelength?',
          options: [
            'radio, infrared, ultraviolet, gamma',
            'ultraviolet, gamma, infrared, radio',
            'gamma, infrared, ultraviolet, radio',
            'gamma, ultraviolet, infrared, radio'
          ],
          answer: 'D',
          scheme: 'Gamma rays have the shortest wavelengths and radio waves the longest.'
        },
        {
          text: 'A sound of frequency 1.0~kHz passes from air into water. The speed of sound is 340~m~s^{-1} in air and 1500~m~s^{-1} in water. What is the wavelength of the sound in water?',
          options: ['0.23~m', '0.34~m', '1.5~m', '4.4~m'],
          columns: 2,
          answer: 'C',
          scheme: 'The frequency is unchanged: \\(\\lambda = \\dfrac{v}{f} = \\dfrac{1500}{1000}\\) = 1.5~m.'
        },
        {
          text: 'Which statement is true of all electromagnetic waves in a vacuum?',
          options: ['They travel at the same speed.', 'They have the same frequency.', 'They have the same wavelength.', 'They are longitudinal.'],
          columns: 2,
          answer: 'A',
          scheme: 'All travel at \\(c\\); they are transverse, and frequency and wavelength vary across the spectrum.'
        },
        {
          text: 'A wireless router emits electromagnetic waves of frequency 5.0~GHz. What is their wavelength?',
          options: ['0.060~m', '0.60~m', '17~m', '\\(1.5 \\times 10^{18}\\)~m'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\lambda = \\dfrac{c}{f} = \\dfrac{3.00 \\times 10^{8}}{5.0 \\times 10^{9}}\\) = 0.060~m.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A student makes straight water waves in a ripple tank with a bar that dips into the water 12 times per second. In a photograph taken from above, the distance from the first crest to the ninth crest is 0.16~m.',
          body: [
            {
              part: 'Water waves are approximately transverse. Distinguish between a transverse wave and a longitudinal wave.',
              marks: 2, lines: 3,
              scheme: ['Transverse: the particles oscillate at right angles to the direction the wave travels (1)', 'Longitudinal: the particles oscillate along the direction the wave travels (1)']
            },
            {
              part: 'Determine the wavelength of the waves.',
              marks: 2, lines: 2,
              scheme: ['From the first crest to the ninth is 8 wavelengths (1); \\(\\lambda = \\dfrac{0.16}{8}\\) = **0.020~m** (1)']
            },
            {
              part: 'Calculate the speed of the waves.',
              marks: 1, lines: 2,
              scheme: '\\(v = f\\lambda = 12 \\times 0.020\\) = **0.24~m~s^{-1}** (1). Allow ecf.'
            },
            {
              part: 'The bar now dips 24 times per second. The depth of the water is unchanged. State the new wavelength.',
              marks: 1, lines: 2,
              scheme: '**0.010~m**: the speed is unchanged, so doubling \\(f\\) halves \\(\\lambda\\) (1). Allow ecf.'
            },
            {
              part: 'A small piece of cork floats on the water. Describe the motion of the cork as the waves pass, and state what this shows about a traveling wave.',
              marks: 2, lines: 4,
              scheme: ['The cork oscillates up and down about a fixed position; it is not carried along (1)', 'The wave transfers energy without a net transfer of matter (1)']
            }
          ]
        },
        'break',
        {
          text: 'A transverse wave travels to the **right** along a long rope. The graph shows the displacement of the rope against position at one instant. The frequency of the wave is 2.5~Hz.',
          body: [
            {
              svg: waveGraph({
                size: [120, 40],
                x: { min: 0, max: 3.0, major: 0.5, minor: 5, label: 'position / m', decimals: 1 },
                y: { min: -4, max: 4, major: 1, minor: 5, label: 'displacement / cm', decimals: 0 },
                line: [[0, 0], [3.0, 0]],
                path: sine(3, 1.2, 3.0)
              }, [[1.5, 3, 'P', -1.1, -2.2], [1.8, 0, 'Q', 1.0, -1.6], [1.2, 0, 'R', -3.4, -1.6]])
            },
            {
              part: 'State the amplitude and the wavelength of the wave.',
              marks: 2, lines: 2,
              scheme: ['Amplitude **3.0~cm** (1)', 'Wavelength **1.2~m** (1)']
            },
            {
              part: 'Calculate the speed of the wave.',
              marks: 1, lines: 2,
              scheme: '\\(v = f\\lambda = 2.5 \\times 1.2\\) = **3.0~m~s^{-1}** (1). Allow ecf.'
            },
            {
              part: 'State the direction in which particle Q is moving at this instant, and the direction of particle R.',
              marks: 2, lines: 2,
              scheme: ['Q is moving **upward** (1)', 'R is moving **downward** (1)']
            },
            {
              part: 'State which of P, Q and R is momentarily at rest.',
              marks: 1, lines: 1,
              scheme: '**P**, at a crest (1)'
            },
            {
              part: 'On the graph, draw the rope 0.10~s later.',
              marks: 2,
              scheme: ['The period is 0.40~s, so 0.10~s is a quarter period: the curve moves 0.30~m to the right, with a crest at 1.8~m (1)', 'Same amplitude and wavelength (1)']
            },
            {
              part: 'Calculate the total distance that particle P moves in 1.0~s.',
              marks: 1, lines: 2,
              scheme: '1.0~s is 2.5 periods; each period the particle moves \\(4 \\times 3.0\\) cm, so the distance is **30~cm** (1)'
            }
          ]
        },
        'break',
        {
          text: 'Ocean waves pass a buoy. The graph shows the vertical displacement of the buoy against time. Neighboring crests of the waves are 96~m apart.',
          body: [
            {
              svg: waveGraph({
                size: [128, 44],
                x: { min: 0, max: 24, major: 4, minor: 4, label: 'time / s', decimals: 0 },
                y: { min: -2, max: 2, major: 1, minor: 5, label: 'displacement / m', decimals: 0 },
                line: [[0, 0], [24, 0]],
                path: sine(1.5, 8, 24)
              })
            },
            {
              part: 'State the period of the waves.',
              marks: 1, lines: 1,
              scheme: '**8.0~s** (1)'
            },
            {
              part: 'Calculate the frequency of the waves.',
              marks: 1, lines: 2,
              scheme: '\\(f = \\dfrac{1}{T} = \\dfrac{1}{8.0}\\) = **0.13~Hz** (1). Allow ecf.'
            },
            {
              part: 'Calculate the speed of the waves.',
              marks: 2, lines: 2,
              scheme: ['\\(v = \\dfrac{\\lambda}{T}\\) (1); \\(\\dfrac{96}{8.0}\\) = **12~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'A student says that the graph shows the shape of the sea surface. Explain why the student is wrong.',
              marks: 2, lines: 3,
              scheme: ['The horizontal axis is time: the graph follows one point, the buoy, through time (1)', 'Its repeat length is the period, not the wavelength; the shape of the surface is a graph against position (1)']
            },
            {
              part: 'A second buoy is 48~m farther along in the direction the waves travel. On the graph, sketch the displacement of the second buoy against time.',
              marks: 2,
              scheme: ['48~m is half a wavelength: the same period and amplitude (1)', 'Upside down compared with the first buoy: a trough where the first has a crest (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A loudspeaker sends a sound wave of speed 340~m~s^{-1} along a tube of air. The graph shows the displacement of the air particles against their undisturbed position at one instant. A displacement to the right, the direction the wave travels, is positive.',
          body: [
            {
              svg: waveGraph({
                size: [128, 44],
                x: { min: 0, max: 1.6, major: 0.2, minor: 4, label: 'undisturbed position / m', decimals: 1 },
                y: { min: -6, max: 6, major: 2, minor: 4, label: 'displacement / μm', decimals: 0 },
                line: [[0, 0], [1.6, 0]],
                path: sine(5, 0.8, 1.6)
              })
            },
            {
              part: 'Sound is a longitudinal wave. State what this means for the motion of the air particles.',
              marks: 1, lines: 2,
              scheme: 'They oscillate along the direction the wave travels, here left and right (1)'
            },
            {
              part: 'On the graph, label with C the center of one compression and with R the center of one rarefaction.',
              marks: 2,
              scheme: ['C at 0.40~m or 1.20~m, where the graph crosses the axis going down (1)', 'R at 0, 0.80~m or 1.60~m, where it crosses going up (1)']
            },
            {
              part: 'State the displacement of the particle at the center of a compression.',
              marks: 1, lines: 1,
              scheme: '**Zero** (1)'
            },
            {
              part: 'Determine the frequency of the sound.',
              marks: 2, lines: 2,
              scheme: ['\\(\\lambda\\) = 0.80~m (1); \\(f = \\dfrac{v}{\\lambda} = \\dfrac{340}{0.80}\\) = **430~Hz** (1)']
            },
            {
              part: 'Describe the motion of the particle whose undisturbed position is 0.20~m during the next period of the wave.',
              marks: 2, lines: 4,
              scheme: ['It is now 5.0~μm to the right of its undisturbed position, at rest for an instant (1)', 'It moves left through its undisturbed position to 5.0~μm on the left, then back again, along the direction of travel (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student stands 85~m in front of a tall wall and claps. The student adjusts the rate of clapping until each clap coincides with the echo of the one before. The student starts a stopwatch on one clap and stops it on the 20th clap after it. The stopwatch reads 10.4~s.',
          body: [
            {
              part: 'Explain why sound cannot travel through a vacuum.',
              marks: 2, lines: 3,
              scheme: ['Sound is an oscillation of the particles of a medium, each passing its motion to the next (1)', 'A vacuum has no particles to oscillate (1)']
            },
            {
              part: 'Determine the speed of sound from these results.',
              marks: 3, lines: 4,
              scheme: ['Time between claps \\(\\dfrac{10.4}{20}\\) = 0.52~s (1)', 'In that time the sound travels to the wall and back, \\(2 \\times 85\\) = 170~m (1)', '\\(v = \\dfrac{170}{0.52}\\) = **330~m~s^{-1}** (1)']
            },
            {
              part: 'Suggest why the student times 20 intervals rather than one.',
              marks: 1, lines: 2,
              scheme: 'The reaction time at the start and the end is shared over 20 intervals, so the percentage uncertainty is smaller (1)'
            },
            { p: 'The table gives the speed of sound in two materials.' },
            { table: { head: ['Material', 'Speed of sound / m~s^{-1}'], rows: [['air', '340'], ['steel', '5900']] } },
            {
              part: 'A worker strikes one end of a straight steel rail 1.2~km long. A person with an ear near the other end hears two sounds, one through the rail and one through the air. Calculate the time between them.',
              marks: 3, lines: 4,
              scheme: ['Through the air \\(t = \\dfrac{1200}{340}\\) = 3.53~s (1)', 'Through the steel \\(t = \\dfrac{1200}{5900}\\) = 0.20~s (1)', 'Time between them **3.3~s** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Electromagnetic waves cover a wide range of wavelengths.',
          body: [
            {
              part: 'Outline the nature of an electromagnetic wave.',
              marks: 2, lines: 3,
              scheme: ['Oscillating electric and magnetic fields (1)', 'At right angles to each other and to the direction of travel: a transverse wave (1)']
            },
            {
              part: 'Complete the table for three sources of electromagnetic waves in a vacuum.',
              marks: 3,
              scheme: ['Traffic radar: \\(\\lambda = \\dfrac{c}{f} = \\dfrac{3.00 \\times 10^{8}}{24 \\times 10^{9}}\\) = **0.013~m** (1)', 'FM radio: \\(f = \\dfrac{3.00 \\times 10^{8}}{3.2}\\) = **\\(9.4 \\times 10^{7}\\)~Hz** (1)', 'X-ray: \\(f = \\dfrac{3.00 \\times 10^{8}}{2.0 \\times 10^{-11}}\\) = **\\(1.5 \\times 10^{19}\\)~Hz** (1)']
            },
            {
              table: {
                head: ['Source', 'Wavelength / m', 'Frequency / Hz'],
                rows: [
                  ['traffic radar', '', '\\(2.4 \\times 10^{10}\\)'],
                  ['FM radio station', '3.2', ''],
                  ['medical X-ray tube', '\\(2.0 \\times 10^{-11}\\)', '']
                ]
              }
            },
            {
              part: 'A laser emits light of frequency \\(5.0 \\times 10^{14}\\)~Hz. Determine its wavelength, and identify the region of the spectrum.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda = \\dfrac{3.00 \\times 10^{8}}{5.0 \\times 10^{14}}\\) = **\\(6.0 \\times 10^{-7}\\)~m** (1)', '600~nm: visible light (1)']
            },
            {
              part: 'State two differences between a sound wave in air and an electromagnetic wave.',
              marks: 2, lines: 3,
              scheme: ['Two of: sound is longitudinal, electromagnetic waves are transverse (1); sound needs a medium, electromagnetic waves do not (1); particles oscillate in sound, fields in an electromagnetic wave; sound is far slower, 340~m~s^{-1} against \\(3.00 \\times 10^{8}\\)~m~s^{-1}']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'An earthquake sends out P-waves, which are longitudinal, and S-waves, which are transverse. In the rock near the surface the P-waves travel at 6.0~km~s^{-1} and the S-waves at 3.5~km~s^{-1}. A seismometer records the first S-waves 40~s after the first P-waves.',
          body: [
            {
              part: 'State the difference between the motion of the rock in a P-wave and in an S-wave.',
              marks: 1, lines: 2,
              scheme: 'P-wave: along the direction of travel; S-wave: at right angles to it (1)'
            },
            {
              part: 'A liquid cannot carry transverse waves. Seismometers on the far side of the Earth from an earthquake record P-waves but no S-waves. Explain what this suggests about the inside of the Earth.',
              marks: 2, lines: 4,
              scheme: ['S-waves are transverse, so they cannot pass through a liquid; P-waves are longitudinal and can (1)', 'Part of the inside of the Earth, on the path through its center, is liquid (1)']
            },
            {
              part: 'Show that the seismometer is about 340~km from the earthquake.',
              marks: 3, lines: 5,
              scheme: ['Times \\(t_{\\mathrm{P}} = \\dfrac{d}{6.0}\\) and \\(t_{\\mathrm{S}} = \\dfrac{d}{3.5}\\) (1)', '\\(\\dfrac{d}{3.5} - \\dfrac{d}{6.0} = 40\\) (1)', '\\(d = \\dfrac{40}{0.1190}\\) = 336~km (1)']
            },
            {
              part: 'The S-waves recorded have a period of 0.50~s. Calculate their wavelength.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = vT = 3.5 \\times 0.50\\) = **1.8~km** (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student measures the wavelength \\(\\lambda\\) of sound in air for different frequencies \\(f\\), using two microphones and an oscilloscope. The results are in the table.',
          body: [
            {
              table: {
                head: ['\\(f\\) / Hz', '250', '320', '400', '500', '640', '800'],
                rows: [
                  ['\\(\\lambda\\) / m', '1.38', '1.06', '0.87', '0.68', '0.54', '0.43'],
                  ['\\(T\\) / ms', '4.00', '3.13', '', '', '', '']
                ]
              }
            },
            {
              part: 'Complete the table with the period \\(T\\) of each sound.',
              marks: 1,
              scheme: '2.50, 2.00, 1.56, 1.25 (1)'
            },
            {
              part: 'Plot a graph of \\(\\lambda\\) against \\(T\\) on the grid and draw the line of best fit.',
              marks: 2,
              scheme: ['All six points plotted correctly (1)', 'A straight line of best fit through the origin (1)']
            },
            {
              figure: 'graph', size: [120, 54],
              x: { min: 0, max: 4.5, major: 0.5, minor: 5, label: '*T* / ms', decimals: 1 },
              y: { min: 0, max: 1.6, major: 0.2, minor: 4, label: '*λ* / m', decimals: 1 }
            },
            {
              part: 'Explain how the graph shows that the speed of sound does not depend on its frequency.',
              marks: 2, lines: 3,
              scheme: ['The graph is a straight line through the origin, so \\(\\lambda\\) is proportional to \\(T\\) (1)', '\\(\\dfrac{\\lambda}{T} = v\\) is the gradient, the same for every frequency (1)']
            },
            {
              part: 'Determine the speed of sound from the graph.',
              marks: 2, lines: 2,
              scheme: ['Gradient from a large triangle, such as \\(\\dfrac{1.37}{4.0 \\times 10^{-3}}\\) (1); \\(v\\) = **340~m~s^{-1}**, allow 330 to 355 (1)']
            },
            {
              part: 'Sound travels faster in warmer air. State the effect of warmer air on the gradient.',
              marks: 1, lines: 1,
              scheme: 'Greater: the gradient is the speed of sound, which is greater in warmer air (1)'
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
          text: 'A transverse wave travels to the right at speed \\(v\\) along a long rope. At one point the rope has a gradient \\(s\\), the slope of the rope at that point.',
          body: [
            {
              part: 'By considering the rope a short time \\(\\Delta t\\) later, show that the particle of rope at that point moves with speed \\(sv\\).',
              marks: 3, lines: 4,
              scheme: ['In \\(\\Delta t\\) the curve moves \\(v\\Delta t\\) to the right, keeping its shape; the particle moves only up or down, onto the new curve (1)', 'The new curve at the particle has the value the old curve had a distance \\(v\\Delta t\\) behind it, so the displacement changes by \\(s \\times v\\Delta t\\) (1)', 'Speed \\(= \\dfrac{s v\\Delta t}{\\Delta t} = sv\\) (1)']
            },
            {
              p: 'The graph shows the rope at one instant. The frequency of the wave is 5.0~Hz.'
            },
            {
              svg: waveGraph({
                size: [110, 38],
                x: { min: 0, max: 0.9, major: 0.1, minor: 5, label: 'position / m', decimals: 1 },
                y: { min: -0.06, max: 0.06, major: 0.02, minor: 4, label: 'displacement / m', decimals: 2 },
                line: [[0, 0], [0.9, 0]],
                path: sine(0.04, 0.6, 0.9)
              })
            },
            {
              part: 'By drawing a tangent to the graph, determine the greatest speed of a particle of the rope.',
              marks: 3, lines: 3,
              scheme: ['Steepest gradient, at zero displacement, about 0.42 (allow 0.38 to 0.46) (1)', '\\(v = f\\lambda = 5.0 \\times 0.60\\) = 3.0~m~s^{-1} (1)', 'Greatest particle speed \\(sv = 0.42 \\times 3.0\\) = **1.3~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the average speed of a particle over one period, and explain why it is less than your answer to (b).',
              marks: 2, lines: 3,
              scheme: ['Distance \\(4 \\times 0.040\\) m in \\(T\\) = 0.20~s: average speed **0.80~m~s^{-1}** (1)', 'The particle slows to rest at each crest and trough; it moves fastest only at zero displacement (1)']
            },
            'break',
            {
              part: 'Wave speed on a rope increases with tension. The amplitude is increased to 0.15~m at the same frequency and wavelength. Evaluate whether this simple model still applies.',
              marks: 2, lines: 3,
              scheme: ['Steepest gradient about \\(0.42 \\times \\dfrac{0.15}{0.040}\\) = 1.6, a slope of nearly 60°: the fastest particles now move faster than the wave itself (1)', 'The rope is stretched much longer than its straight length, so the tension, and so the wave speed, would change; the model of small displacements fails (1)']
            }
          ]
        },
        {
          text: 'A concert is broadcast live by radio. Listener X sits in the hall, 34~m from the stage. Listener Y is at home 4000~km away and sits 2.0~m from the loudspeaker of a radio. The radio waves travel along the surface of the Earth at \\(3.00 \\times 10^{8}\\)~m~s^{-1}.',
          body: [
            {
              part: 'Determine which listener hears a note first, and by how long.',
              marks: 3, lines: 4,
              scheme: ['X: \\(t = \\dfrac{34}{340}\\) = 0.10~s (1)', 'Y: \\(t = \\dfrac{4.0 \\times 10^{6}}{3.00 \\times 10^{8}} + \\dfrac{2.0}{340}\\) = 0.013 + 0.006 = 0.019~s (1)', '**Y**, the listener 4000~km away, hears it first, by **0.081~s** (1)']
            },
            {
              part: 'On another day the broadcast reaches listener Y through a satellite. The signal travels \\(3.6 \\times 10^{7}\\)~m up to the satellite and the same distance back down. Determine how far from the stage listener X must sit to hear a note at the same moment as listener Y.',
              marks: 3, lines: 4,
              scheme: ['Radio time \\(\\dfrac{7.2 \\times 10^{7}}{3.00 \\times 10^{8}}\\) = 0.24~s (1)', 'Total for Y \\(0.24 + 0.0059\\) = 0.246~s (1)', '\\(d = vt = 340 \\times 0.246\\) = **84~m** (1)']
            },
            {
              part: 'Explain why the radio signal can cross the near-vacuum between the Earth and the satellite but the sound of the concert cannot.',
              marks: 2, lines: 3,
              scheme: ['The radio wave is electromagnetic: changing electric and magnetic fields regenerate each other and need no medium (1)', 'Sound is an oscillation of the particles of a medium; with almost no particles it cannot pass (1)']
            }
          ]
        }
      ]
    }
  ]
});
