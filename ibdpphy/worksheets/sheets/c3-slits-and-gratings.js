// C.3 deck slides 32–44 (Part 4, Additional HL): single-slit diffraction and where the first minimum comes from, the
// width of the central maximum, the effect of slit width, the modulated double-slit pattern, multiple slits,
// the diffraction grating and white light through a grating. HL practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Slits and gratings',
  file: 'C.3 - Slits and Gratings',
  footer: 'Slits and Gratings, DP Physics: HL Practice',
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
          text: 'Light of wavelength 520~nm passes through a single slit of width 0.080~mm. What is the angle between the center of the pattern and the first minimum?',
          options: ['\\(6.5 \\times 10^{-6}\\)~rad', '\\(6.5 \\times 10^{-3}\\)~rad', '0.65~rad', '150~rad'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\theta = \\dfrac{\\lambda}{b} = \\dfrac{520 \\times 10^{-9}}{0.080 \\times 10^{-3}}\\) = \\(6.5 \\times 10^{-3}\\)~rad'
        },
        {
          text: 'Light of wavelength 640~nm passes through a single slit of width 0.20~mm onto a screen 2.5~m away. What is the width of the central maximum on the screen?',
          options: ['3.2~mm', '8.0~mm', '16~mm', '32~mm'],
          columns: 2,
          answer: 'C',
          scheme: 'Width \\(= 2D\\theta = \\dfrac{2D\\lambda}{b} = \\dfrac{2 \\times 2.5 \\times (640 \\times 10^{-9})}{0.20 \\times 10^{-3}}\\) = 16~mm'
        },
        {
          text: 'The width of a single slit is halved. The light is unchanged. What happens to the central maximum?',
          options: ['narrower and brighter', 'narrower and fainter', 'wider and fainter', 'wider and brighter'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\theta = \\frac{\\lambda}{b}\\) doubles, so it is wider; less light passes and it is spread more widely, so it is fainter.'
        },
        {
          text: 'In the direction of the first minimum of a single slit, what is the path difference between the wave from the top edge of the slit and the wave from its middle?',
          options: ['\\(\\dfrac{\\lambda}{4}\\)', '\\(\\dfrac{\\lambda}{2}\\)', '\\(\\lambda\\)', '\\(2\\lambda\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'Each pair of points \\(\\frac{b}{2}\\) apart is half a wavelength out of step, so every pair cancels.'
        },
        'break',
        {
          text: 'Light of wavelength \\(\\lambda\\) passes through a single slit of width \\(b\\). Minima occur where \\(b\\sin\\theta = n\\lambda\\). At what small angle is the second minimum?',
          options: ['\\(\\dfrac{\\lambda}{2b}\\)', '\\(\\dfrac{\\lambda}{b}\\)', '\\(\\dfrac{3\\lambda}{2b}\\)', '\\(\\dfrac{2\\lambda}{b}\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'Minima where \\(b\\sin\\theta = n\\lambda\\); for \\(n\\) = 2 and small angles, \\(\\theta = \\frac{2\\lambda}{b}\\).'
        },
        {
          text: 'In a single-slit pattern, how does the width of the central maximum compare with the width of the next maximum?',
          options: ['twice as wide', 'half as wide', 'the same width', 'four times as wide'],
          columns: 2,
          answer: 'A',
          scheme: 'It runs from the first minimum on one side to the first minimum on the other.'
        },
        {
          text: 'Red light passing through a single slit is replaced by blue light. What happens to the diffraction pattern?',
          options: ['It becomes narrower.', 'It becomes wider.', 'It does not change.', 'The central maximum splits in two.'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\theta = \\frac{\\lambda}{b}\\): a shorter wavelength gives a smaller angle.'
        },
        {
          text: 'In a double slit, the slit separation is five times the width of each slit. How many bright fringes are inside the central maximum of the single-slit envelope?',
          options: ['4', '5', '9', '10'],
          columns: 2,
          answer: 'C',
          scheme: 'The envelope minimum at \\(\\frac{\\lambda}{b} = \\frac{5\\lambda}{d}\\) removes the fifth fringe: \\(n = 0, \\pm 1, \\dots, \\pm 4\\), so \\(2 \\times 5 - 1\\) = 9.'
        },
        {
          text: 'In a double slit, the slit separation is three times the width of each slit. Counting out from the center, which is the first bright fringe missing from the pattern?',
          options: ['the first', 'the second', 'the third', 'the sixth'],
          columns: 2,
          answer: 'C',
          scheme: 'Fringe angles \\(\\frac{n\\lambda}{d}\\); the envelope minimum is at \\(\\frac{\\lambda}{b} = \\frac{3\\lambda}{d}\\).'
        },
        'break',
        {
          text: 'A diffraction grating has 600 lines per millimeter. What is the spacing of neighboring slits?',
          options: ['\\(6.0 \\times 10^{-4}\\)~m', '\\(1.7 \\times 10^{-6}\\)~m', '\\(1.7 \\times 10^{-3}\\)~m', '\\(6.0 \\times 10^{5}\\)~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(d = \\dfrac{1.0 \\times 10^{-3}}{600}\\) = \\(1.7 \\times 10^{-6}\\)~m'
        },
        {
          text: 'Light of wavelength 550~nm falls normally on a grating with 400 lines per millimeter. What is the angle of the first-order maximum?',
          options: ['0.22°', '7.3°', '13°', '26°'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\sin\\theta = \\dfrac{n\\lambda}{d} = \\dfrac{550 \\times 10^{-9}}{2.5 \\times 10^{-6}}\\) = 0.22, so \\(\\theta\\) = 13°.'
        },
        {
          text: 'Light of wavelength 650~nm falls normally on a grating with slit spacing \\(2.5 \\times 10^{-6}\\)~m. What is the highest order that can be seen?',
          options: ['2', '3', '4', '7'],
          columns: 2,
          answer: 'B',
          scheme: '\\(n \\le \\dfrac{d}{\\lambda} = \\dfrac{2.5 \\times 10^{-6}}{650 \\times 10^{-9}}\\) = 3.8, rounded down.'
        },
        {
          text: 'Light of wavelength 480~nm falls normally on a grating with 800 lines per millimeter. How many beams leave the grating?',
          options: ['2', '3', '4', '5'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\dfrac{d}{\\lambda} = \\dfrac{1.25 \\times 10^{-6}}{480 \\times 10^{-9}}\\) = 2.6: orders 0, ±1 and ±2.'
        },
        'break',
        {
          text: 'The number of slits is increased while the slit spacing stays the same. Which describes the main maxima?',
          options: [
            'They move further apart and become brighter.',
            'They become wider and fainter, at the same angles.',
            'They move closer together and become sharper.',
            'They become narrower and brighter, at the same angles.'
          ],
          answer: 'D',
          scheme: 'The angles depend only on \\(d\\); more slits give sharper, brighter maxima.'
        },
        {
          text: 'The intensity of a wave is proportional to the square of its amplitude. At a main maximum, light from 10 identical slits arrives in phase. How many times greater is the intensity than from one slit alone?',
          options: ['10', '20', '100', '1000'],
          columns: 2,
          answer: 'C',
          scheme: 'Amplitude \\(\\times 10\\), so intensity \\(\\times 10^{2}\\).'
        },
        {
          text: 'White light falls normally on a diffraction grating. Which statement is correct?',
          options: [
            'The zero-order maximum is white, and red is deviated most in each order.',
            'The zero-order maximum is white, and violet is deviated most in each order.',
            'The zero-order maximum is a spectrum, with red deviated most.',
            'There is no zero-order maximum.'
          ],
          answer: 'A',
          scheme: '\\(\\theta\\) = 0 for \\(n\\) = 0 whatever the wavelength; \\(\\sin\\theta \\propto \\lambda\\) in each order.'
        },
        {
          text: 'Light falls normally on a grating. Red light of wavelength 690~nm in the second order leaves at the same angle as another wavelength in the third order. What is that wavelength?',
          options: ['345~nm', '460~nm', '518~nm', '1040~nm'],
          columns: 2,
          answer: 'B',
          scheme: '\\(3\\lambda = 2 \\times 690\\), so \\(\\lambda\\) = 460~nm.'
        },
        {
          text: 'Why does a diffraction grating measure a wavelength more precisely than a double slit?',
          options: [
            'It lets more light through, so the pattern is wider.',
            'Its maxima are all equally bright.',
            'Its slits are wider, so there is less diffraction.',
            'Its maxima are sharp and bright, at large angles that can be measured accurately.'
          ],
          answer: 'D',
          scheme: 'Many slits give narrow maxima, and the large angles keep the percentage uncertainty small.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'Laser light of wavelength 633~nm passes through a single slit onto a screen 1.80~m away. The central maximum on the screen is 15.2~mm wide.',
          body: [
            {
              part: 'On the axes, sketch how the intensity varies with distance from the center of the pattern. Mark the first minima.',
              marks: 3,
              scheme: ['A central maximum much higher than the others (1)', 'First minima at ±7.6~mm (1)', 'Side maxima about half as wide as the central maximum, fading with distance (1)'],
              schemeFigure: {
                figure: 'graph', size: [100, 30],
                x: { min: -20, max: 20, major: 4, minor: 2, label: 'Distance from the center / mm', decimals: 0 },
                y: { min: 0, max: 1, major: 0.2, minor: 2, label: 'Relative intensity', decimals: 1 },
                path: Array.from({ length: 401 }, (_, i) => { const x = -20 + i * 0.1; const u = Math.PI * x / 7.6; return [x, Math.abs(u) < 1e-9 ? 1 : (Math.sin(u) / u) ** 2]; })
              }
            },
            {
              figure: 'graph', size: [120, 42],
              x: { min: -20, max: 20, major: 4, minor: 2, label: 'Distance from the center / mm', decimals: 0 },
              y: { min: 0, max: 1, major: 0.2, minor: 2, label: 'Relative intensity', decimals: 1 }
            },
            {
              part: 'Determine the width of the slit.',
              marks: 3, lines: 4,
              scheme: ['First minimum \\(\\dfrac{15.2}{2}\\) = 7.6~mm from the center, so \\(\\theta = \\dfrac{7.6 \\times 10^{-3}}{1.80}\\) = \\(4.2 \\times 10^{-3}\\)~rad (1)', '\\(\\theta = \\dfrac{\\lambda}{b}\\), so \\(b = \\dfrac{\\lambda}{\\theta} = \\dfrac{633 \\times 10^{-9}}{4.2 \\times 10^{-3}}\\) (1)', '= **\\(1.5 \\times 10^{-4}\\)~m** (1)']
            },
            {
              part: 'The slit is replaced by a narrower one. Describe two changes to the central maximum.',
              marks: 2, lines: 3,
              scheme: ['It is wider (1)', 'It is fainter (1)']
            }
          ]
        },
        'break',
        {
          text: 'Sound of frequency 1000~Hz from a loudspeaker passes through an open doorway 0.90~m wide. The speed of sound is 340~m~s^{-1}.',
          body: [
            {
              part: 'Think of the doorway as a row of sources of wavelets, all in phase. Explain why there is a direction in which no sound is heard, where \\(b\\sin\\theta = \\lambda\\).',
              marks: 3, lines: 6,
              scheme: ['Pair each point in the top half of the opening with the point \\(\\frac{b}{2}\\) below it (1)', 'In this direction each pair has a path difference of \\(\\frac{b}{2}\\sin\\theta = \\frac{\\lambda}{2}\\) (1)', 'So every pair arrives in antiphase and cancels (1)']
            },
            {
              part: 'Calculate the angle of this first minimum, without making the small-angle approximation.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda = \\dfrac{340}{1000}\\) = 0.34~m; \\(\\sin\\theta = \\dfrac{0.34}{0.90}\\) = 0.38 (1)', '\\(\\theta\\) = **22°** (1)']
            },
            {
              part: 'Explain why \\(\\theta = \\frac{\\lambda}{b}\\) gives a less accurate value here than it does for light passing through a narrow slit.',
              marks: 2, lines: 3,
              scheme: ['It assumes \\(\\sin\\theta \\approx \\theta\\), true only for small angles (1)', 'Here \\(\\theta = \\frac{\\lambda}{b}\\) = 0.38~rad = 21.6°, about 0.6° short: for light the angles are a few milliradians (1)']
            },
            {
              part: 'Minima occur where \\(b\\sin\\theta = n\\lambda\\). State, with a reason, whether there is a second minimum for this sound.',
              marks: 1, lines: 2,
              scheme: 'Yes: \\(\\sin\\theta = \\dfrac{2\\lambda}{b}\\) = 0.76 is less than 1, so it exists, at 49° (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student measures the width \\(W\\) of the central maximum for slits of different width \\(b\\). The light has one wavelength, and the screen is 1.50~m from the slit.',
          body: [
            { table: { head: ['\\(b\\) / mm', '0.050', '0.080', '0.100', '0.160', '0.200'], rows: [['\\(W\\) / mm', '32.0', '19.6', '16.2', '9.8', '8.1'], ['\\(\\dfrac{1}{b}\\) / \\(10^{3}\\)~m^{-1}', '20.0', '', '10.0', '6.25', '']] } },
            {
              part: 'Complete the table.',
              marks: 1, lines: 0,
              scheme: '12.5 and 5.00 (1)'
            },
            {
              part: 'On the grid, plot a graph of \\(W\\) against \\(\\frac{1}{b}\\) and draw the line of best fit.',
              marks: 2,
              scheme: ['All five points plotted to within half a small square (1)', 'A straight line through the origin (1)']
            },
            {
              figure: 'graph', size: [110, 54],
              x: { min: 0, max: 20, major: 5, minor: 5, label: '*b*^{-1} / 10^{3}~m^{-1}', decimals: 0 },
              y: { min: 0, max: 35, major: 5, minor: 5, label: '*W* / mm', decimals: 0 }
            },
            {
              part: 'Show that the gradient of the graph is \\(2\\lambda D\\).',
              marks: 2, lines: 3,
              scheme: ['\\(W = 2D\\theta\\) and \\(\\theta = \\dfrac{\\lambda}{b}\\) (1)', 'So \\(W = 2\\lambda D \\times \\dfrac{1}{b}\\): a straight line through the origin of gradient \\(2\\lambda D\\) (1)']
            },
            {
              part: 'Determine the wavelength of the light.',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, \\(\\dfrac{32 \\times 10^{-3}}{20 \\times 10^{3}}\\) = \\(1.6 \\times 10^{-6}\\)~m^{2} (1)', '\\(\\lambda = \\dfrac{\\text{gradient}}{2D} = \\dfrac{1.6 \\times 10^{-6}}{2 \\times 1.50}\\) (1)', '= **\\(5.3 \\times 10^{-7}\\)~m** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Light of wavelength 480~nm passes through two slits onto a screen 1.50~m away. The graph shows the intensity of the pattern on the screen.',
          body: [
            {
              figure: 'graph', size: [120, 40],
              x: { min: -16, max: 16, major: 4, minor: 4, label: 'Distance from the center / mm', decimals: 0 },
              y: { min: 0, max: 1, major: 0.2, minor: 2, label: 'Relative intensity', decimals: 1 },
              path: Array.from({ length: 641 }, (_, i) => { const x = -16 + i * 0.05; const u = Math.PI * x / 12; const env = Math.abs(u) < 1e-9 ? 1 : (Math.sin(u) / u) ** 2; return [x, env * Math.cos(Math.PI * x / 4) ** 2]; })
            },
            {
              part: 'Use the graph to determine the width of each slit.',
              marks: 3, lines: 4,
              scheme: ['The envelope’s first minima are at ±12~mm, where the third bright fringe is missing (1)', '\\(\\theta = \\dfrac{12 \\times 10^{-3}}{1.50}\\) = \\(8.0 \\times 10^{-3}\\)~rad (1)', '\\(b = \\dfrac{\\lambda}{\\theta} = \\dfrac{480 \\times 10^{-9}}{8.0 \\times 10^{-3}}\\) = **\\(6.0 \\times 10^{-5}\\)~m** (1)']
            },
            {
              part: 'Use the graph to determine the separation of the slits.',
              marks: 2, lines: 3,
              scheme: ['Fringe spacing 4.0~mm (1)', '\\(d = \\dfrac{\\lambda D}{s} = \\dfrac{(480 \\times 10^{-9}) \\times 1.50}{4.0 \\times 10^{-3}}\\) = **\\(1.8 \\times 10^{-4}\\)~m** (1). Accept 1.8 to \\(1.9 \\times 10^{-4}\\)~m.']
            },
            {
              part: 'Explain why there is no bright fringe 12~mm from the center.',
              marks: 2, lines: 3,
              scheme: ['The path difference from the two slits is \\(3\\lambda\\), so a bright fringe would be there (1)', 'But each slit alone sends no light in that direction: it is the first minimum of the single-slit pattern, so there is nothing to interfere (1)']
            },
            {
              part: 'The slits are made narrower, with the same separation. State what happens to the number of fringes inside the central maximum of the envelope.',
              marks: 1, lines: 2,
              scheme: 'It increases: the envelope widens, but the fringe spacing is unchanged (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student uses a spectrometer and a diffraction grating with 450 lines per millimeter to measure the wavelength of a red line in the spectrum of hydrogen. The light falls normally on the grating. The angle between the first-order maxima on the two sides is 34.4°.',
          body: [
            {
              part: 'Calculate the spacing of the slits of the grating.',
              marks: 1, lines: 2,
              scheme: '\\(d = \\dfrac{1.0 \\times 10^{-3}}{450}\\) = **\\(2.22 \\times 10^{-6}\\)~m** (1)'
            },
            {
              part: 'Explain why the student measures the angle between the two first-order maxima.',
              marks: 1, lines: 2,
              scheme: 'Half of it is the angle from the straight-through direction, which is hard to locate exactly; measuring a larger angle also halves the percentage uncertainty (1)'
            },
            {
              part: 'Determine the wavelength of the red line.',
              marks: 2, lines: 3,
              scheme: ['\\(\\theta = \\dfrac{34.4^{\\circ}}{2}\\) = 17.2°; \\(n\\lambda = d\\sin\\theta\\) (1)', '\\(\\lambda = (2.22 \\times 10^{-6}) \\times \\sin 17.2^{\\circ}\\) = **\\(6.57 \\times 10^{-7}\\)~m** (1)']
            },
            {
              part: 'Determine the highest order in which this line can be seen.',
              marks: 2, lines: 3,
              scheme: ['\\(n \\le \\dfrac{d}{\\lambda} = \\dfrac{2.22 \\times 10^{-6}}{6.57 \\times 10^{-7}}\\) = 3.4 (1)', 'Rounded down: **3** (1)']
            },
            {
              part: 'Calculate the angle of the second-order maximum of this line.',
              marks: 1, lines: 2,
              scheme: '\\(\\sin\\theta = \\dfrac{2 \\times (6.57 \\times 10^{-7})}{2.22 \\times 10^{-6}}\\) = 0.59: **36°** (1)'
            },
            {
              part: 'Explain why the second-order angle is not double the first-order angle.',
              marks: 1, lines: 2,
              scheme: 'The grating equation makes \\(\\sin\\theta\\), not \\(\\theta\\), proportional to \\(n\\), and these angles are too large for \\(\\sin\\theta \\approx \\theta\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'White light, with wavelengths from 400~nm to 700~nm, falls normally on a grating with 600 lines per millimeter.',
          body: [
            {
              part: 'Determine the angular width of the first-order spectrum.',
              marks: 3, lines: 4,
              scheme: ['\\(d = \\dfrac{1.0 \\times 10^{-3}}{600}\\) = \\(1.67 \\times 10^{-6}\\)~m (1)', 'Violet: \\(\\sin\\theta = \\dfrac{400 \\times 10^{-9}}{1.67 \\times 10^{-6}}\\), 13.9°; red: \\(\\sin\\theta\\) = 0.42, 24.8° (1)', 'Width **10.9°** (1)']
            },
            {
              part: 'Show that the second-order and third-order spectra overlap.',
              marks: 2, lines: 4,
              scheme: ['Second-order red: \\(\\sin\\theta = \\dfrac{2 \\times (700 \\times 10^{-9})}{1.67 \\times 10^{-6}}\\) = 0.84, 57° (1)', 'Third-order violet: \\(\\sin\\theta\\) = 0.72, 46°, a smaller angle, so they overlap (1)']
            },
            {
              part: 'Explain why the center of the pattern is white.',
              marks: 1, lines: 2,
              scheme: 'For \\(n\\) = 0, \\(\\theta\\) = 0 for every wavelength, so all the colors recombine (1)'
            },
            {
              part: 'A prism also splits white light into a spectrum. State two differences between the spectrum from the prism and the spectra from the grating.',
              marks: 2, lines: 3,
              scheme: ['A prism deviates violet most; a grating deviates red most (1)', 'A prism gives one spectrum; a grating gives several orders (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A grating of 2 slits is replaced by one of 6 slits with the same slit spacing and slit width. The same light is used.',
          body: [
            {
              part: 'Explain why the main maxima stay at the same angles.',
              marks: 2, lines: 4,
              scheme: ['A main maximum needs light from neighboring slits to differ in path by a whole number of wavelengths, \\(d\\sin\\theta = n\\lambda\\) (1)', 'If that holds for one pair of neighbors it holds for every pair, so the angles depend only on \\(d\\) (1)']
            },
            {
              part: 'Determine how many times more intense a main maximum is with 6 slits than with 2.',
              marks: 2, lines: 3,
              scheme: ['Amplitudes in the ratio 6 : 2 = 3 (1)', 'Intensity ratio \\(3^{2}\\) = **9** (1)']
            },
            {
              part: 'State one other way, apart from their intensity, in which the main maxima with 6 slits differ from those with 2.',
              marks: 1, lines: 1,
              scheme: 'They are narrower, or sharper (1)'
            },
            {
              part: 'Explain why the main maxima of a grating with many slits are very narrow.',
              marks: 2, lines: 5,
              scheme: ['Slightly off a maximum, the small phase difference between neighbors builds up along the row of slits (1)', 'Soon slits half the row apart are in antiphase, and the slits cancel in pairs, so a tiny change of angle destroys the maximum (1)']
            }
          ]
        },
        'break',
        {
          text: 'A CD is a reflection grating: its tracks are \\(1.6 \\times 10^{-6}\\)~m apart. A red laser of wavelength 650~nm shines normally onto the CD, and the reflected beams make spots on a wall.',
          body: [
            {
              part: 'Calculate the angle of the first-order beams.',
              marks: 2, lines: 3,
              scheme: ['\\(\\sin\\theta = \\dfrac{n\\lambda}{d} = \\dfrac{650 \\times 10^{-9}}{1.6 \\times 10^{-6}}\\) = 0.41 (1)', '\\(\\theta\\) = **24°** (1)']
            },
            {
              part: 'Determine the number of spots on the wall.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{d}{\\lambda}\\) = 2.5, so the highest order is 2 (1)', 'Orders 0, ±1, ±2: **5** spots (1)']
            },
            {
              part: 'A DVD has tracks \\(0.74 \\times 10^{-6}\\)~m apart. Determine the number of spots the same laser makes with a DVD.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{d}{\\lambda}\\) = 1.1, so only the first order exists, at 61° (1)', '**3** spots (1)']
            },
            {
              part: 'Explain why a CD in white light shows bands of color.',
              marks: 1, lines: 2,
              scheme: 'Each wavelength is reflected strongly at its own angle, \\(\\sin\\theta \\propto \\lambda\\), so the colors are separated (1)'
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
          text: 'Sodium light contains two wavelengths very close together, 589.0~nm and 589.6~nm. It falls normally on a grating with 600 lines per millimeter. The light covers \\(N\\) slits of the grating.',
          body: [
            {
              part: 'Determine the angle between the two second-order maxima.',
              marks: 3, lines: 4,
              scheme: ['\\(d\\) = \\(1.6667 \\times 10^{-6}\\)~m; \\(\\sin\\theta = \\dfrac{2 \\times (589.0 \\times 10^{-9})}{1.6667 \\times 10^{-6}}\\), \\(\\theta\\) = 44.975° (1)', 'For 589.6~nm, \\(\\theta\\) = 45.033° (1)', 'Difference **0.06°** (1). Accept 0.05° to 0.06°.']
            },
            {
              part: 'Slightly off a main maximum, the path difference across the whole lit width of the grating, from the first slit to the last, changes. Explain, by pairing slits as for a single slit, why the maximum falls to zero when this path difference has changed by \\(\\lambda\\).',
              marks: 3, lines: 4,
              scheme: ['Split the lit width \\(Nd\\) into two halves and pair each slit with the one \\(\\frac{N}{2}\\) slits further on (1)', 'Each pair then differs by an extra \\(\\frac{\\lambda}{2}\\) (1)', 'So every pair cancels and the intensity is zero, as at a single-slit minimum (1)']
            },
            {
              part: 'Two lines can be told apart when one falls on the zero next to the other’s maximum. Show that this needs \\(N \\ge \\frac{\\lambda}{n \\Delta\\lambda}\\), where \\(\\Delta\\lambda\\) is the difference in wavelength, and evaluate it for the sodium lines in the second order.',
              marks: 2, lines: 4,
              scheme: ['From the maximum to its zero, \\(Nd\\sin\\theta\\) changes by \\(\\lambda\\); between the lines, \\(d\\sin\\theta = n\\lambda\\) changes by \\(n\\Delta\\lambda\\), so \\(Nn\\Delta\\lambda \\ge \\lambda\\) (1)', '\\(N \\ge \\dfrac{589.3}{2 \\times 0.6}\\) = **491** (1)']
            },
            {
              part: 'The beam lights a strip of the grating 2.0~mm wide. Determine whether the lines are separated in the first order.',
              marks: 2, lines: 3,
              scheme: ['First order needs \\(N \\ge \\dfrac{589.3}{0.6}\\) = 982 (1)', '\\(N = 2.0 \\times 600\\) = 1200, so **yes** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A grating has slits of width \\(1.0 \\times 10^{-6}\\)~m with a spacing of \\(3.0 \\times 10^{-6}\\)~m. Light of wavelength 500~nm falls on it normally.',
          body: [
            {
              part: 'Determine the highest order that can be observed.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{d}{\\lambda}\\) = 6, so order 6 would leave at 90°, along the grating (1)', 'It cannot be observed: the highest is **5** (1)']
            },
            {
              part: 'Explain why the third-order maximum is missing.',
              marks: 3, lines: 5,
              scheme: ['Third order: \\(\\sin\\theta = \\dfrac{3\\lambda}{d}\\) = 0.50 (1)', 'Single-slit first minimum: \\(b\\sin\\theta = \\lambda\\), \\(\\sin\\theta = \\dfrac{\\lambda}{b}\\) = 0.50, the same direction (1)', 'No slit sends light in that direction, so there is nothing to interfere (1)']
            },
            {
              part: 'Determine the number of beams that leave the grating.',
              marks: 2, lines: 3,
              scheme: ['Orders 0, ±1, ±2, ±4, ±5 (1)', '**9** beams (1)']
            },
            {
              part: 'The light is changed to a wavelength of 600~nm. State and explain whether an order is still missing.',
              marks: 2, lines: 4,
              scheme: ['Yes, the third order again (1)', 'Both conditions scale with \\(\\lambda\\): orders at \\(\\sin\\theta = \\frac{n\\lambda}{d}\\), envelope minimum at \\(\\frac{\\lambda}{b} = \\frac{3\\lambda}{d}\\), so with \\(d = 3b\\) the third order always lands on it (1)']
            }
          ]
        }
      ]
    }
  ]
});
