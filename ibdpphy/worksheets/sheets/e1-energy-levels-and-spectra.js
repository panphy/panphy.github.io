// E.1 deck slides 20–31 (Part 2): discrete energy levels, the ground state and ionization energy, the electronvolt,
// photons and E = hf, transitions between levels, emission and absorption spectra, why lines are evidence for discrete
// levels, and identifying elements from their spectra. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Energy levels and spectra',
  file: 'E.1 - Energy Levels and Spectra',
  footer: 'Energy Levels and Spectra, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'What is 1~eV in joules?',
          options: ['\\(1.60 \\times 10^{-19}\\)~J', '\\(6.63 \\times 10^{-34}\\)~J', '\\(9.11 \\times 10^{-31}\\)~J', '\\(6.25 \\times 10^{18}\\)~J'],
          columns: 2,
          answer: 'A',
          scheme: 'The energy gained by an electron moving through 1~V: \\(1.60 \\times 10^{-19}\\)~C \\(\\times\\) 1~V.'
        },
        {
          text: 'What is the energy of a photon of frequency \\(5.0 \\times 10^{14}\\)~Hz?',
          options: ['\\(1.3 \\times 10^{-48}\\)~J', '\\(3.3 \\times 10^{-19}\\)~J', '\\(2.1\\)~J', '\\(7.5 \\times 10^{47}\\)~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E = hf = (6.63 \\times 10^{-34}) \\times (5.0 \\times 10^{14})\\) = \\(3.3 \\times 10^{-19}\\)~J.'
        },
        {
          text: 'What is the energy of a photon of wavelength 600~nm?',
          options: ['0.48~eV', '1.2~eV', '2.1~eV', '3.3~eV'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E = \\dfrac{hc}{\\lambda} = \\dfrac{1.24 \\times 10^{-6}}{600 \\times 10^{-9}}\\) = 2.1~eV.'
        },
        {
          text: 'Photon P has a wavelength of 400~nm and photon Q a wavelength of 800~nm. What is \\(\\dfrac{\\text{energy of P}}{\\text{energy of Q}}\\)?',
          options: ['2', '4', '\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{1}{4}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E = \\dfrac{hc}{\\lambda}\\): half the wavelength, twice the energy.'
        },
        'break',
        {
          text: 'A beam of red light is made brighter without changing its color. What happens?',
          options: [
            'Each photon has more energy.',
            'The photons have a higher frequency.',
            'The photons travel faster.',
            'More photons pass each second.'
          ],
          answer: 'D',
          scheme: 'Same frequency, so the same energy per photon; a brighter beam has more of them.'
        },
        {
          text: 'Why are the energy levels of an electron in an atom given negative values?',
          options: [
            'The electron has a negative charge.',
            'The electron has less energy than a free electron at rest, which is taken as zero.',
            'The electron loses energy as it orbits.',
            'The electron is attracted by the electrons in other atoms.'
          ],
          answer: 'B',
          scheme: 'Zero is a free electron at rest; a bound electron has less energy than that.'
        },
        {
          text: 'The ground state of an atom is at −5.4~eV. What is its ionization energy?',
          options: ['−5.4~eV', '5.4~eV', '2.7~eV', '10.8~eV'],
          columns: 2,
          answer: 'B',
          scheme: 'Energy needed to raise the electron from −5.4~eV to 0.'
        },
        {
          text: 'An atom has four energy levels. What is the greatest number of different photon energies it can emit?',
          options: ['3', '4', '6', '12'],
          columns: 2,
          answer: 'C',
          scheme: 'One for each pair of levels: 3 + 2 + 1 = 6.'
        },
        {
          text: 'An electron in a hydrogen atom falls from −0.85~eV to −1.51~eV. In which region of the electromagnetic spectrum is the photon?',
          options: ['ultraviolet', 'visible', 'infrared', 'radio'],
          columns: 2,
          answer: 'C',
          scheme: '0.66~eV: \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{0.66}\\) = \\(1.9 \\times 10^{-6}\\)~m, infrared.'
        },
        'break',
        {
          text: 'An atom in its ground state has energy gaps of 1.5~eV and 2.5~eV to its next two levels. A photon of energy 2.0~eV reaches the atom. What happens?',
          options: [
            'The photon passes without being absorbed.',
            'The photon is absorbed and the atom is raised by 1.5~eV.',
            'The photon is absorbed and 0.5~eV is re-emitted.',
            'The atom is ionized.'
          ],
          answer: 'A',
          scheme: 'A photon is absorbed only if its energy matches a gap exactly.'
        },
        {
          text: 'Which source gives an emission spectrum of separate bright lines?',
          options: ['a hot, low-pressure gas', 'the filament of a lamp', 'a hot, glowing piece of iron', 'the dense interior of a star'],
          columns: 2,
          answer: 'A',
          scheme: 'The atoms of a low-pressure gas are far apart, so they barely interact and each emits its own sharp lines; a hot solid or dense gas gives a continuous spectrum.'
        },
        {
          text: 'White light passes through a cool gas and then into a spectrometer. What is seen?',
          options: [
            'bright lines on a dark background',
            'a continuous spectrum only',
            'dark lines at different wavelengths from the emission lines of the gas',
            'dark lines on a continuous spectrum'
          ],
          answer: 'D',
          scheme: 'The gas absorbs photons whose energies match its level gaps.'
        },
        {
          text: 'The atoms of a cool gas absorb photons and then re-emit the same energy. Why is the absorption line still dark?',
          options: [
            'The re-emitted photons have a lower frequency.',
            'The re-emitted photons go in all directions, so few reach the observer.',
            'The atoms never re-emit the energy.',
            'The re-emitted photons are absorbed by the source.'
          ],
          answer: 'B',
          scheme: 'Very little of the re-emitted light carries on toward the observer.'
        },
        'break',
        {
          text: 'Which observation is the evidence that atoms have discrete energy levels?',
          options: [
            'Atoms of a gas emit light only at certain wavelengths.',
            'Hot solids give continuous spectra.',
            'Light is diffracted by a grating.',
            'Brighter light carries more energy.'
          ],
          answer: 'A',
          scheme: 'Certain wavelengths mean certain photon energies, so certain gaps between levels.'
        },
        {
          text: 'In a hydrogen atom the levels are −13.6~eV, −3.40~eV, −1.51~eV and −0.85~eV. Which transition emits the photon of shortest wavelength?',
          options: ['−0.85~eV to −1.51~eV', '−0.85~eV to −3.40~eV', '−1.51~eV to −3.40~eV', '−3.40~eV to −13.6~eV'],
          columns: 2,
          answer: 'D',
          scheme: 'The largest gap, 10.2~eV, gives the largest photon energy and the shortest wavelength.'
        },
        {
          text: 'The photons of visible light have energies from about 1.8~eV to 3.1~eV. Using the hydrogen levels in the previous question, which transition emits visible light?',
          options: ['−0.85~eV to −1.51~eV', '−1.51~eV to −13.6~eV', '−3.40~eV to −13.6~eV', '−0.85~eV to −3.40~eV'],
          columns: 2,
          answer: 'D',
          scheme: '2.55~eV lies in the visible range; the others give 0.66~eV, 12.1~eV and 10.2~eV.'
        },
        {
          text: 'What is the energy, in joules, of a photon of energy 3.0~eV?',
          options: ['\\(1.9 \\times 10^{-20}\\)~J', '\\(5.3 \\times 10^{-20}\\)~J', '\\(4.8 \\times 10^{-19}\\)~J', '\\(4.8 \\times 10^{-18}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(3.0 \\times (1.60 \\times 10^{-19})\\) = \\(4.8 \\times 10^{-19}\\)~J.'
        },
        {
          text: 'A line at 588~nm in the spectrum of a star could come from helium or from sodium. How can the element be identified?',
          options: [
            'Measure the brightness of the line.',
            'Look for the other lines of each element in the spectrum.',
            'Measure the temperature of the star.',
            'Compare the width of the line with the width of the spectrum.'
          ],
          answer: 'B',
          scheme: 'Each element has its own pattern of lines; one shared line is not enough.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A red laser emits light of wavelength 650~nm with a power of 5.0~mW.',
          body: [
            {
              part: 'Calculate the frequency of the light.',
              marks: 1, lines: 2,
              scheme: '\\(c = f\\lambda\\), so \\(f = \\dfrac{3.00 \\times 10^{8}}{650 \\times 10^{-9}}\\) = **\\(4.6 \\times 10^{14}\\)~Hz** (1)'
            },
            {
              part: 'Calculate the energy of one photon in J and in eV.',
              marks: 3, lines: 4,
              scheme: ['\\(E = hf = (6.63 \\times 10^{-34}) \\times (4.62 \\times 10^{14})\\) (1)', '= **\\(3.1 \\times 10^{-19}\\)~J** (1)', '\\(\\dfrac{3.06 \\times 10^{-19}}{1.60 \\times 10^{-19}}\\) = **1.9~eV** (1). Allow ecf.']
            },
            {
              part: 'Determine the number of photons emitted by the laser each second.',
              marks: 2, lines: 3,
              scheme: ['Energy each second \\(5.0 \\times 10^{-3}\\)~J, so number \\(= \\dfrac{5.0 \\times 10^{-3}}{3.06 \\times 10^{-19}}\\) (1)', '= **\\(1.6 \\times 10^{16}\\)** (1). Allow ecf.']
            },
            {
              part: 'A green laser of the same power emits fewer photons each second. Explain why.',
              marks: 2, lines: 3,
              scheme: ['Green light has a shorter wavelength and higher frequency, so each photon has more energy (1)', 'The same energy each second is carried by fewer photons (1)']
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows some of the energy levels of the hydrogen atom.',
          body: [
            {
              figure: 'energyLevels', even: true, note: true, height: 48,
              levels: [['', 0, '0'], ['n = 4', -0.85, '−0.85 eV'], ['n = 3', -1.51, '−1.51 eV'], ['n = 2', -3.40, '−3.40 eV'], ['n = 1', -13.6, '−13.6 eV']]
            },
            {
              part: 'State what is meant by the ground state.',
              marks: 1, lines: 1,
              scheme: 'The lowest energy level of the atom, here \\(n = 1\\) (1)'
            },
            {
              part: 'State the ionization energy of hydrogen from its ground state.',
              marks: 1, lines: 1,
              scheme: '13.6~eV (1)'
            },
            {
              part: 'Atoms are excited to the \\(n = 4\\) level. Draw on the diagram all the transitions that can emit a photon as the atoms return to the ground state, and state how many spectral lines they give.',
              marks: 2, lines: 1,
              scheme: ['Arrows down from 4 to 3, 2, 1, from 3 to 2, 1 and from 2 to 1 (1)', '6 lines (1)']
            },
            {
              part: 'Calculate the wavelength of the photon emitted in the transition from \\(n = 3\\) to \\(n = 1\\), and state the region of the electromagnetic spectrum.',
              marks: 3, lines: 4,
              scheme: ['\\(E_{\\gamma} = -1.51 - (-13.6)\\) = 12.1~eV (1)', '\\(E_{\\gamma} = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{12.1}\\) = **\\(1.03 \\times 10^{-7}\\)~m** (1)', 'Ultraviolet (1)']
            },
            {
              part: 'State which of the transitions in (c) give visible light.',
              marks: 1, lines: 1,
              scheme: '4 to 2 and 3 to 2: those ending on \\(n = 2\\) (1)'
            }
          ]
        },
        'break',
        {
          text: 'White light from a lamp passes through a tube of cool sodium vapor and is then split into a spectrum. Dark lines appear in the yellow part of the spectrum.',
          body: [
            {
              part: 'Explain how the dark lines are formed.',
              marks: 3, lines: 5,
              scheme: ['Photons whose energy exactly matches a gap between levels of sodium are absorbed (1)', 'Each raises an electron to a higher level (1)', 'Photons of other energies pass straight through, so only those wavelengths are removed (1)']
            },
            {
              part: 'The vapor is then heated until it glows. Explain why its bright emission lines are at the same wavelengths as the dark lines.',
              marks: 2, lines: 4,
              scheme: ['The gaps between levels are the same whether the electron goes up or down (1)', 'So the photons emitted have the same energies, and so the same wavelengths, as those absorbed (1)']
            },
            {
              part: 'A student says the dark lines show colors that the lamp did not produce. Explain why the student is wrong.',
              marks: 2, lines: 4,
              scheme: ['The lamp produced a continuous spectrum, with those colors too (1)', 'The sodium absorbed them; it re-emits in all directions, so little reaches the spectrometer (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The table shows the wavelengths \\(\\lambda\\) of the four visible lines of hydrogen and the photon energies \\(E\\) of the lines.',
          body: [
            { table: { head: ['\\(\\lambda\\) / nm', '656', '486', '434', '410'], rows: [['\\(E\\) / \\(10^{-19}\\)~J', '3.02', '4.08', '4.58', '4.83'], ['\\(\\frac{1}{\\lambda}\\) / \\(10^{6}\\)~m^{-1}', '1.52', '', '', '2.44']] } },
            {
              part: 'Complete the table.',
              marks: 1, lines: 0,
              scheme: '2.06 and 2.30 (1)'
            },
            {
              figure: 'graph', size: [110, 60],
              x: { min: 0, max: 2.5, major: 0.5, minor: 5, label: '1 / λ / 10^{6}~m^{-1}', decimals: 1 },
              y: { min: 0, max: 5, major: 1, minor: 5, label: '*E* / 10^{-19}~J', decimals: 0 }
            },
            {
              part: 'On the grid, plot \\(E\\) against \\(\\frac{1}{\\lambda}\\) and draw the line of best fit.',
              marks: 2, lines: 0,
              scheme: ['All four points plotted correctly (1); a straight line through the origin (1)']
            },
            {
              part: 'Explain why the graph is a straight line through the origin.',
              marks: 1, lines: 2,
              scheme: '\\(E = \\dfrac{hc}{\\lambda}\\): \\(E\\) is proportional to \\(\\frac{1}{\\lambda}\\), with gradient \\(hc\\) (1)'
            },
            {
              part: 'Determine a value for the Planck constant from the graph.',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{4.83 \\times 10^{-19}}{2.44 \\times 10^{6}}\\) = \\(1.98 \\times 10^{-25}\\)~J~m (1)', 'Gradient \\(= hc\\) (1)', '\\(h = \\dfrac{1.98 \\times 10^{-25}}{3.00 \\times 10^{8}}\\) = **\\(6.6 \\times 10^{-34}\\)~J~s** (1)']
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows the lines in the visible spectra of three elements measured in a laboratory, and the absorption lines in the spectrum of a star.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="148mm" height="62mm" viewBox="0 0 148 62"><rect x="34" y="3" width="110" height="8" fill="#ffffff" stroke="#1b1b1b" stroke-width="0.3"/><text x="2" y="8.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">element X</text><line x1="37.67" y1="3" x2="37.67" y2="11" stroke="#1b1b1b" stroke-width="0.6"/><line x1="46.47" y1="3" x2="46.47" y2="11" stroke="#1b1b1b" stroke-width="0.6"/><line x1="65.53" y1="3" x2="65.53" y2="11" stroke="#1b1b1b" stroke-width="0.6"/><line x1="127.87" y1="3" x2="127.87" y2="11" stroke="#1b1b1b" stroke-width="0.6"/><rect x="34" y="15" width="110" height="8" fill="#ffffff" stroke="#1b1b1b" stroke-width="0.3"/><text x="2" y="20.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">element Y</text><line x1="103.3" y1="15" x2="103.3" y2="23" stroke="#1b1b1b" stroke-width="0.6"/><rect x="34" y="27" width="110" height="8" fill="#ffffff" stroke="#1b1b1b" stroke-width="0.3"/><text x="2" y="32.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">element Z</text><line x1="51.23" y1="27" x2="51.23" y2="35" stroke="#1b1b1b" stroke-width="0.6"/><line x1="71.4" y1="27" x2="71.4" y2="35" stroke="#1b1b1b" stroke-width="0.6"/><line x1="102.93" y1="27" x2="102.93" y2="35" stroke="#1b1b1b" stroke-width="0.6"/><line x1="132.27" y1="27" x2="132.27" y2="35" stroke="#1b1b1b" stroke-width="0.6"/><rect x="34" y="39" width="110" height="8" fill="#e6e8eb" stroke="#1b1b1b" stroke-width="0.3"/><text x="2" y="44.2" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">star</text><line x1="37.67" y1="39" x2="37.67" y2="47" stroke="#1b1b1b" stroke-width="0.6"/><line x1="46.47" y1="39" x2="46.47" y2="47" stroke="#1b1b1b" stroke-width="0.6"/><line x1="65.53" y1="39" x2="65.53" y2="47" stroke="#1b1b1b" stroke-width="0.6"/><line x1="103.3" y1="39" x2="103.3" y2="47" stroke="#1b1b1b" stroke-width="0.6"/><line x1="127.87" y1="39" x2="127.87" y2="47" stroke="#1b1b1b" stroke-width="0.6"/><line x1="34" y1="50" x2="144" y2="50" stroke="#1b1b1b" stroke-width="0.3"/><line x1="34.0" y1="50" x2="34.0" y2="51.2" stroke="#1b1b1b" stroke-width="0.25"/><text x="34.0" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">400</text><line x1="52.33" y1="50" x2="52.33" y2="51.2" stroke="#1b1b1b" stroke-width="0.25"/><text x="52.33" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">450</text><line x1="70.67" y1="50" x2="70.67" y2="51.2" stroke="#1b1b1b" stroke-width="0.25"/><text x="70.67" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">500</text><line x1="89.0" y1="50" x2="89.0" y2="51.2" stroke="#1b1b1b" stroke-width="0.25"/><text x="89.0" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">550</text><line x1="107.33" y1="50" x2="107.33" y2="51.2" stroke="#1b1b1b" stroke-width="0.25"/><text x="107.33" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">600</text><line x1="125.67" y1="50" x2="125.67" y2="51.2" stroke="#1b1b1b" stroke-width="0.25"/><text x="125.67" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">650</text><line x1="144.0" y1="50" x2="144.0" y2="51.2" stroke="#1b1b1b" stroke-width="0.25"/><text x="144.0" y="55" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">700</text><text x="89" y="60.5" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">wavelength / nm</text></svg>' },
            {
              part: 'Identify the elements in the outer layers of the star. Explain your answer.',
              marks: 2, lines: 3,
              scheme: ['X and Y (1)', 'Every line of X and of Y is in the star; Z’s lines at 447, 502 and 668~nm are missing, so the line near 589~nm is Y’s (1)']
            },
            {
              part: 'Explain how the absorption lines in the spectrum of the star are produced.',
              marks: 3, lines: 5,
              scheme: ['The hot, dense interior gives a continuous spectrum (1)', 'Cooler gas in the outer layers absorbs photons whose energies match its level gaps (1)', 'These are re-emitted in all directions, so those wavelengths are dimmer in the light reaching us (1)']
            },
            {
              part: 'Helium was first found in the spectrum of the Sun, before it was found on Earth. Suggest how the spectrum showed that a new element was present.',
              marks: 1, lines: 2,
              scheme: 'It had a line that matched no element then known on Earth (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The diagram shows the lowest energy levels of the atoms in a lamp, which contains a low-pressure gas.',
          body: [
            {
              figure: 'energyLevels', height: 36,
              levels: [['', 0, '0'], ['', -1.6, '−1.6 eV'], ['', -3.7, '−3.7 eV'], ['', -5.5, '−5.5 eV'], ['ground state', -10.4, '−10.4 eV']]
            },
            {
              part: 'Calculate the wavelength of the photon emitted when an electron falls from −5.5~eV to the ground state, and state the region of the electromagnetic spectrum.',
              marks: 3, lines: 4,
              scheme: ['\\(E_{\\gamma} = -5.5 - (-10.4)\\) = 4.9~eV (1)', '\\(E_{\\gamma} = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{4.9}\\) = **\\(2.5 \\times 10^{-7}\\)~m** (1)', 'Ultraviolet (1)']
            },
            {
              part: 'A photon of energy 4.0~eV reaches an atom in the ground state. State and explain what happens.',
              marks: 2, lines: 3,
              scheme: ['It is not absorbed: it passes straight through (1)', '4.0~eV does not match the gap from the ground state to any level (4.9, 6.7 or 8.8~eV) (1)']
            },
            {
              part: 'An atom in the ground state absorbs a photon of energy 6.7~eV. Determine all the photon energies the atom can then emit as it returns to the ground state.',
              marks: 3, lines: 3,
              scheme: ['The electron is raised to −3.7~eV (1)', 'Directly to the ground state: 6.7~eV (1)', 'Or in two steps, by way of −5.5~eV: 1.8~eV and 4.9~eV (1)']
            },
            {
              part: 'Show that one of the photons in (c) is visible.',
              marks: 1, lines: 2,
              scheme: '1.8~eV: \\(E = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{1.8}\\) = \\(6.9 \\times 10^{-7}\\)~m, red light (1)'
            }
          ]
        },
        'break',
        {
          text: 'A student looks at a hydrogen discharge tube and at a filament lamp through a spectroscope.',
          body: [
            {
              part: 'Explain why the gas in the tube must be at low pressure for a line spectrum.',
              marks: 1, lines: 2,
              scheme: 'The atoms in a gas are far apart, so they barely interact and each emits its own sharp lines (1)'
            },
            {
              part: 'Explain why a high voltage across the tube is needed for the gas to glow.',
              marks: 1, lines: 2,
              scheme: 'It supplies energy to raise electrons to higher levels, from which they fall and emit photons (1)'
            },
            {
              part: 'Explain how the spectrum of the tube provides evidence that the atoms have discrete energy levels.',
              marks: 3, lines: 5,
              scheme: ['Only certain wavelengths, and so certain frequencies, are emitted (1)', '\\(E = hf\\), so only certain photon energies are emitted (1)', 'Each photon energy equals the difference between two levels, so only certain energies are allowed in the atom: the levels are discrete (1)']
            },
            {
              part: 'Describe and explain the spectrum of the filament lamp.',
              marks: 2, lines: 3,
              scheme: ['A continuous spectrum, every color with no gaps (1)', 'The hot solid filament emits thermal (black-body) radiation, spread over a continuous range of wavelengths (1)']
            }
          ]
        },
        'break',
        {
          text: 'This question is about ionizing a hydrogen atom.',
          body: [
            {
              part: 'Define the ionization energy of an atom.',
              marks: 1, lines: 2,
              scheme: 'The least energy needed to remove an electron from the atom in its ground state (1)'
            },
            {
              part: 'The ionization energy of hydrogen is 13.6~eV. Calculate the longest wavelength of a photon that can ionize a hydrogen atom in its ground state.',
              marks: 2, lines: 3,
              scheme: ['\\(E = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{13.6}\\) (1)', '= **\\(9.1 \\times 10^{-8}\\)~m** (1)']
            },
            {
              part: 'State the region of the electromagnetic spectrum of the photon in (b).',
              marks: 1, lines: 1,
              scheme: 'Ultraviolet (1)'
            },
            {
              part: 'An electron in hydrogen is in the \\(n = 3\\) level, at −1.51~eV. Calculate the least photon energy, in J, that can ionize the atom.',
              marks: 2, lines: 3,
              scheme: ['1.51~eV is needed to raise the electron to 0 (1)', '\\(1.51 \\times (1.60 \\times 10^{-19})\\) = **\\(2.4 \\times 10^{-19}\\)~J** (1)']
            },
            {
              part: 'A photon of energy 12.0~eV reaches a hydrogen atom in its ground state. Use the energy levels in question 20 to explain whether the photon is absorbed.',
              marks: 2, lines: 3,
              scheme: ['The gaps from the ground state are 10.2, 12.1 and 12.75~eV, and 13.6~eV to ionize (1)', '12.0~eV matches none of them and is too little to ionize, so it is not absorbed (1)']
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
          text: 'A gas of an unknown element is studied. When the gas is heated strongly it emits three spectral lines, at 590~nm, 428~nm and 248~nm. When white light passes through the same gas at room temperature, only the lines at 590~nm and 248~nm appear as dark lines.',
          body: [
            {
              part: 'Calculate the photon energy, in eV, of each line.',
              marks: 2, lines: 3,
              scheme: ['\\(E = \\dfrac{hc}{\\lambda}\\): \\(\\dfrac{1.24 \\times 10^{-6}}{590 \\times 10^{-9}}\\) = 2.1~eV (1)', '428~nm: 2.9~eV; 248~nm: 5.0~eV (1)']
            },
            {
              part: 'Show that the three lines can be explained by just three energy levels. In the space below, draw the energy level diagram, with the energy of each level above the ground state, and the transitions.',
              marks: 3, box: { height: 42 },
              scheme: ['2.1~eV + 2.9~eV = 5.0~eV (1)', 'Levels at 0 (ground), 2.1~eV and 5.0~eV above it (1)', 'Arrows: 5.0 to 0 (248~nm), 2.1 to 0 (590~nm) and 5.0 to 2.1 (428~nm) (1)']
            },
            {
              part: 'Explain why the 428~nm line does not appear in the absorption spectrum of the gas at room temperature.',
              marks: 2, lines: 4,
              scheme: ['At room temperature almost all the atoms are in the ground state (1)', 'Only photons matching a gap from the ground state, 2.1~eV and 5.0~eV, are absorbed; 2.9~eV matches only the gap between the two upper levels (1)']
            },
            {
              part: 'Suggest why a dark line at 428~nm appears when the cool gas is lit by a very bright lamp.',
              marks: 2, lines: 3,
              scheme: ['Many atoms are raised to the 2.1~eV level by absorbing 590~nm photons (1)', 'These can absorb 2.9~eV photons to reach the 5.0~eV level (1)']
            }
          ]
        },
        'break',
        {
          text: 'The visible absorption lines of hydrogen in a star’s spectrum come from atoms whose electrons start in the \\(n = 2\\) level, at −3.40~eV. The ground state is at −13.6~eV. These lines are weak in the spectra of cool stars, strongest in stars of surface temperature near 10~000~K, and weak again in the hottest stars.',
          body: [
            {
              part: 'Explain why hydrogen atoms in the ground state cannot produce visible absorption lines.',
              marks: 2, lines: 4,
              scheme: ['The smallest gap from the ground state is \\(-3.40 - (-13.6)\\) = 10.2~eV (1)', 'Visible photons have only about 1.8–3.1~eV, so none can be absorbed from the ground state (1)']
            },
            {
              part: 'Suggest why the visible lines of hydrogen are weak in cool stars.',
              marks: 2, lines: 3,
              scheme: ['Collisions in a cool gas rarely supply 10.2~eV (1)', 'So almost all the atoms are in the ground state, and few are in \\(n = 2\\) to absorb visible photons (1)']
            },
            {
              part: 'Suggest why the lines are weak again in the hottest stars.',
              marks: 2, lines: 3,
              scheme: ['Most hydrogen atoms are ionized (1)', 'An atom with no electron has no levels, so it cannot absorb at these wavelengths (1)']
            },
            {
              part: 'Unlike a transition between two levels, ionization can absorb a photon of any energy above the ionization energy. A star shows strong absorption at every wavelength shorter than about 365~nm. Show that this is consistent with hydrogen atoms in the \\(n = 2\\) level being ionized.',
              marks: 2, lines: 3,
              scheme: ['Ionizing from \\(n = 2\\) needs 3.40~eV (1)', '\\(E = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{3.40}\\) = \\(3.65 \\times 10^{-7}\\)~m: any photon of shorter wavelength has enough energy (1)']
            }
          ]
        }
      ]
    }
  ]
});
