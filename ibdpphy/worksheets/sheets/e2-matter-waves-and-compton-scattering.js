// E.2 deck slides 17–36 (Parts 2 and 3, HL only): the de Broglie wavelength λ = h/p, electron diffraction as
// evidence for matter waves, the first minimum sin θ ≈ λ/D and the sizing of nuclei, electrons one at a time,
// wave–particle duality, Compton scattering and the shift λf − λi = h/(mₑc)(1 − cos θ), and photon momentum.
// Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Matter waves and Compton scattering',
  file: 'E.2 - Matter Waves and Compton Scattering',
  footer: 'Matter Waves and Compton Scattering, DP Physics: HL Practice',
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
          text: 'What is the de Broglie wavelength of an electron moving at \\(2.0 \\times 10^{6}\\)~m~s^{-1}?',
          options: ['\\(3.6 \\times 10^{-10}\\)~m', '\\(7.3 \\times 10^{-10}\\)~m', '\\(1.8 \\times 10^{-10}\\)~m', '\\(2.7 \\times 10^{9}\\)~m'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\lambda = \\dfrac{h}{mv} = \\dfrac{6.63 \\times 10^{-34}}{(9.11 \\times 10^{-31}) \\times (2.0 \\times 10^{6})}\\) = \\(3.6 \\times 10^{-10}\\)~m.'
        },
        {
          text: 'A proton has a de Broglie wavelength \\(\\lambda\\). Its kinetic energy is increased by a factor of 9. What is its de Broglie wavelength now?',
          options: ['\\(\\dfrac{\\lambda}{9}\\)', '\\(\\dfrac{\\lambda}{3}\\)', '\\(3\\lambda\\)', '\\(9\\lambda\\)'],
          columns: 2,
          answer: 'B',
          scheme: '\\(p = \\sqrt{2mE_{\\mathrm{k}}}\\) triples, so \\(\\lambda = \\frac{h}{p}\\) falls to a third.'
        },
        {
          text: 'An electron and a proton move at the same speed. What is \\(\\dfrac{\\text{de Broglie wavelength of the electron}}{\\text{de Broglie wavelength of the proton}}\\)?',
          options: ['\\(\\dfrac{1}{1840}\\)', '1', '43', '1840'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\lambda = \\frac{h}{mv}\\): same \\(v\\), so the ratio is \\(\\frac{m_{\\mathrm{p}}}{m_{\\mathrm{e}}}\\) = 1840.'
        },
        {
          text: 'An electron and a proton have the same kinetic energy. What is \\(\\dfrac{\\text{de Broglie wavelength of the electron}}{\\text{de Broglie wavelength of the proton}}\\)?',
          options: ['\\(\\dfrac{1}{43}\\)', '1', '43', '1840'],
          columns: 2,
          answer: 'C',
          scheme: '\\(p = \\sqrt{2mE_{\\mathrm{k}}}\\), so the ratio is \\(\\sqrt{\\frac{m_{\\mathrm{p}}}{m_{\\mathrm{e}}}} = \\sqrt{1840}\\) = 43.'
        },
        'break',
        {
          text: 'Which experiment gives evidence that electrons have a wave nature?',
          options: ['electron diffraction by a thin crystal', 'the photoelectric effect', 'Compton scattering', 'the emission of line spectra'],
          columns: 2,
          answer: 'A',
          scheme: 'Only waves diffract.'
        },
        {
          text: 'What is the unit of \\(\\dfrac{h}{\\lambda}\\)?',
          options: ['kg~m~s^{-1}', 'J~s^{-1}', 'kg~m^{2}~s^{-1}', 'J~m'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\dfrac{\\mathrm{J~s}}{\\mathrm{m}} = \\dfrac{\\mathrm{kg~m^{2}~s^{-1}}}{\\mathrm{m}}\\): a momentum.'
        },
        {
          text: 'An electron is accelerated from rest through a potential difference of 100~V. What is its de Broglie wavelength?',
          options: ['\\(4.9 \\times 10^{-20}\\)~m', '\\(3.7 \\times 10^{-11}\\)~m', '\\(1.2 \\times 10^{-10}\\)~m', '\\(1.2 \\times 10^{-9}\\)~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\lambda = \\dfrac{h}{\\sqrt{2meV}} = \\dfrac{6.63 \\times 10^{-34}}{\\sqrt{2 \\times (9.11 \\times 10^{-31}) \\times (1.60 \\times 10^{-19}) \\times 100}}\\) = \\(1.2 \\times 10^{-10}\\)~m.'
        },
        {
          text: 'In an electron diffraction tube, the accelerating potential difference is increased. What happens to the wavelength of the electrons and to the radius of the rings on the screen?',
          optionHead: ['Wavelength', 'Radius of rings'],
          options: [
            ['increases', 'increases'],
            ['increases', 'decreases'],
            ['decreases', 'increases'],
            ['decreases', 'decreases']
          ],
          answer: 'D',
          scheme: 'More momentum, so a shorter wavelength, diffracted through smaller angles.'
        },
        {
          text: 'In the Bohr model, a whole number of electron wavelengths fits round each orbit. What is the de Broglie wavelength of an electron in the \\(n\\) = 3 orbit, of radius \\(r\\)?',
          options: ['\\(\\dfrac{2\\pi r}{3}\\)', '\\(6\\pi r\\)', '\\(\\dfrac{3r}{2\\pi}\\)', '\\(\\dfrac{r}{3}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(2\\pi r = n\\lambda\\) with \\(n\\) = 3.'
        },
        'break',
        {
          text: 'Electrons are sent through two slits one at a time. Which describes what is seen on the screen?',
          options: [
            'Each electron spreads over the whole screen, and the screen slowly brightens evenly.',
            'Each electron lands at one point, and the points build up into interference fringes.',
            'Each electron lands at one point, and the points build up into two bright bands, one behind each slit.',
            'No electrons arrive, because one electron cannot interfere with itself.'
          ],
          answer: 'B',
          scheme: 'Each arrives as a particle; where they are likely to arrive follows a wave pattern.'
        },
        {
          text: 'Electrons with a de Broglie wavelength of 2.0~fm are scattered by nuclei 6.0~fm in diameter. At about what angle is the first minimum of the scattered electrons?',
          options: ['0.33°', '3.0°', '19°', '71°'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\sin\\theta \\approx \\frac{\\lambda}{D} = \\frac{2.0}{6.0}\\), so \\(\\theta\\) = 19°.'
        },
        {
          text: 'An electron, a proton, a neutron and an alpha particle all move at the same speed. Which has the longest de Broglie wavelength?',
          options: ['the electron', 'the proton', 'the neutron', 'the alpha particle'],
          columns: 2,
          answer: 'A',
          scheme: 'Smallest mass, so smallest momentum and longest \\(\\lambda = \\frac{h}{mv}\\).'
        },
        {
          text: 'An X-ray photon is scattered by a free electron. Which property of the photon decreases?',
          options: ['its speed', 'its wavelength', 'its frequency', 'its charge'],
          columns: 2,
          answer: 'C',
          scheme: 'It gives energy to the electron, so \\(E = hf\\) falls; its speed stays \\(c\\).'
        },
        {
          text: 'An X-ray photon is scattered by a free electron through 120°. What is the change in its wavelength?',
          options: ['1.2~pm', '2.4~pm', '3.6~pm', '4.9~pm'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta\\lambda = \\frac{h}{m_{\\mathrm{e}}c}(1 - \\cos 120^{\\circ}) = 2.43 \\times 1.5\\) = 3.6~pm.'
        },
        'break',
        {
          text: 'X-rays of wavelength 50~pm and gamma rays of wavelength 2.0~pm are each scattered through 90° by free electrons. Which statement is correct?',
          options: [
            'Both have the same change in wavelength.',
            'The X-rays have the larger change in wavelength.',
            'The gamma rays have the larger change in wavelength.',
            'Both have the same fractional change in wavelength.'
          ],
          answer: 'A',
          scheme: 'The shift depends only on the angle: 2.43~pm for both, a much larger fraction for the gamma rays.'
        },
        {
          text: 'What is the momentum of a photon of wavelength 500~nm?',
          options: ['\\(3.3 \\times 10^{-40}\\)~kg~m~s^{-1}', '\\(4.0 \\times 10^{-19}\\)~kg~m~s^{-1}', '\\(4.4 \\times 10^{-36}\\)~kg~m~s^{-1}', '\\(1.3 \\times 10^{-27}\\)~kg~m~s^{-1}'],
          columns: 2,
          answer: 'D',
          scheme: '\\(p = \\dfrac{h}{\\lambda} = \\dfrac{6.63 \\times 10^{-34}}{500 \\times 10^{-9}}\\) = \\(1.3 \\times 10^{-27}\\)~kg~m~s^{-1}.'
        },
        {
          text: 'A gamma-ray photon has an energy of 2.0~MeV. What is its momentum?',
          options: ['\\(6.7 \\times 10^{-3}\\)~kg~m~s^{-1}', '\\(1.1 \\times 10^{-21}\\)~kg~m~s^{-1}', '\\(9.6 \\times 10^{-5}\\)~kg~m~s^{-1}', '\\(3.6 \\times 10^{-30}\\)~kg~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(p = \\dfrac{E}{c} = \\dfrac{(2.0 \\times 10^{6}) \\times (1.60 \\times 10^{-19})}{3.00 \\times 10^{8}}\\) = \\(1.1 \\times 10^{-21}\\)~kg~m~s^{-1}.'
        },
        {
          text: 'X-rays scattered by free electrons have a wavelength 3.0~pm longer than the incident X-rays. Through what angle were they scattered?',
          options: ['39°', '76°', '104°', '180°'],
          columns: 2,
          answer: 'C',
          scheme: '\\(1 - \\cos\\theta = \\frac{3.0}{2.43}\\) = 1.23, so \\(\\cos\\theta\\) = −0.23 and \\(\\theta\\) = 104°.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The diagram shows an electron diffraction tube. Electrons are accelerated from rest through a potential difference of 3.5~kV and pass through a thin film of graphite. A pattern of rings appears on the screen.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="92mm" height="46mm" viewBox="0 0 120 60"><line x1="4" y1="21" x2="31.6" y2="21" stroke="#1b1b1b" stroke-width="0.35"/><line x1="4" y1="31" x2="31.6" y2="31" stroke="#1b1b1b" stroke-width="0.35"/><line x1="4" y1="21" x2="4" y2="31" stroke="#1b1b1b" stroke-width="0.35"/><path d="M31.6,21 A21,21 0 1,1 31.6,31" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="7,24 8,28 9,24 10,28 11,24" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="19" y1="21.5" x2="19" y2="24.5" stroke="#1b1b1b" stroke-width="0.8"/><line x1="19" y1="27.5" x2="19" y2="30.5" stroke="#1b1b1b" stroke-width="0.8"/><line x1="11" y1="26" x2="40" y2="26" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.2 1"/><line x1="40" y1="23" x2="40" y2="29" stroke="#1b1b1b" stroke-width="0.9"/><line x1="40" y1="26" x2="69.2" y2="14.0" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.2 1"/><line x1="40" y1="26" x2="69.2" y2="38.0" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.2 1"/><line x1="40" y1="26" x2="73" y2="26" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.2 1"/><line x1="9" y1="31" x2="9" y2="46" stroke="#1b1b1b" stroke-width="0.35"/><line x1="19" y1="31" x2="19" y2="46" stroke="#1b1b1b" stroke-width="0.35"/><line x1="9" y1="46" x2="12.5" y2="46" stroke="#1b1b1b" stroke-width="0.35"/><line x1="15.5" y1="46" x2="19" y2="46" stroke="#1b1b1b" stroke-width="0.35"/><line x1="12.5" y1="43" x2="12.5" y2="49" stroke="#1b1b1b" stroke-width="0.35"/><line x1="15.5" y1="44.5" x2="15.5" y2="47.5" stroke="#1b1b1b" stroke-width="0.9"/><text x="14" y="54" font-size="3.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">high voltage</text><text x="9" y="18" font-size="3.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">cathode</text><text x="21.5" y="16" font-size="3.5" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">anode</text><line x1="21" y1="16.5" x2="19.5" y2="21" stroke="#1b1b1b" stroke-width="0.25"/><text x="40" y="3.2" font-size="3.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">graphite film</text><line x1="40" y1="4.3" x2="40" y2="22.5" stroke="#1b1b1b" stroke-width="0.25"/><text x="66" y="57" font-size="3.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">fluorescent screen</text><line x1="66" y1="54.3" x2="66" y2="42.2" stroke="#1b1b1b" stroke-width="0.25"/><circle cx="104" cy="26" r="11" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="104" cy="26" r="1" fill="#1b1b1b"/><circle cx="104" cy="26" r="4.5" fill="none" stroke="#1b1b1b" stroke-width="0.7"/><circle cx="104" cy="26" r="7.8" fill="none" stroke="#1b1b1b" stroke-width="0.7"/><text x="104" y="45" font-size="3.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">pattern on screen</text></svg>' },
            {
              part: 'Explain how the pattern on the screen shows that electrons have a wave nature.',
              marks: 2, lines: 3,
              scheme: ['The rings are a diffraction pattern: bright rings where the electrons reinforce, dark gaps where they cancel (1)', 'Diffraction and interference are properties of waves only (1)']
            },
            {
              part: 'Show that the de Broglie wavelength of the electrons is about \\(2 \\times 10^{-11}\\)~m.',
              marks: 3, lines: 3,
              scheme: ['\\(E_{\\mathrm{k}} = eV = (1.60 \\times 10^{-19}) \\times 3500\\) = \\(5.6 \\times 10^{-16}\\)~J (1)', '\\(E_{\\mathrm{k}} = \\dfrac{p^{2}}{2m}\\), so \\(p = \\sqrt{2 \\times (9.11 \\times 10^{-31}) \\times (5.6 \\times 10^{-16})}\\) = \\(3.19 \\times 10^{-23}\\)~kg~m~s^{-1} (1)', '\\(\\lambda = \\dfrac{h}{p} = \\dfrac{6.63 \\times 10^{-34}}{3.19 \\times 10^{-23}}\\) = \\(2.1 \\times 10^{-11}\\)~m (1)']
            },
            {
              part: 'Determine the potential difference needed to give the electrons a wavelength of \\(1.5 \\times 10^{-11}\\)~m.',
              marks: 2, lines: 4,
              scheme: ['\\(\\lambda = \\dfrac{h}{\\sqrt{2meV}}\\), so \\(V = \\dfrac{h^{2}}{2me\\lambda^{2}}\\) (1)', '\\(V = \\dfrac{(6.63 \\times 10^{-34})^{2}}{2 \\times (9.11 \\times 10^{-31}) \\times (1.60 \\times 10^{-19}) \\times (1.5 \\times 10^{-11})^{2}}\\) = **\\(6.7 \\times 10^{3}\\)~V** (1)']
            },
            {
              part: 'State the effect of this change on the rings.',
              marks: 1, lines: 1,
              scheme: 'The rings become smaller: a shorter wavelength is diffracted through smaller angles (1)'
            }
          ]
        },
        'break',
        {
          text: 'Beams of slow neutrons from a nuclear reactor are used to study the arrangement of atoms in crystals. A typical neutron in the beam moves at 2200~m~s^{-1}.',
          body: [
            {
              part: 'Calculate the de Broglie wavelength of a neutron in the beam.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda = \\dfrac{h}{mv} = \\dfrac{6.63 \\times 10^{-34}}{(1.675 \\times 10^{-27}) \\times 2200}\\) (1); = **\\(1.8 \\times 10^{-10}\\)~m** (1)']
            },
            {
              part: 'Explain why these neutrons are diffracted by crystals.',
              marks: 1, lines: 2,
              scheme: 'Their wavelength is comparable to the spacing of atoms in a crystal, about \\(10^{-10}\\)~m (1)'
            },
            {
              part: 'Calculate the kinetic energy, in eV, of an electron that has the same de Broglie wavelength as these neutrons.',
              marks: 3, lines: 5,
              scheme: ['Same wavelength, so the same momentum: \\(p = \\dfrac{h}{\\lambda} = 3.7 \\times 10^{-24}\\)~kg~m~s^{-1} (1)', '\\(E_{\\mathrm{k}} = \\dfrac{p^{2}}{2m} = \\dfrac{(3.7 \\times 10^{-24})^{2}}{2 \\times (9.11 \\times 10^{-31})}\\) = \\(7.5 \\times 10^{-18}\\)~J (1)', '\\(\\dfrac{7.5 \\times 10^{-18}}{1.60 \\times 10^{-19}}\\) = **47~eV** (1)']
            },
            {
              part: 'A dust grain of mass \\(1.0 \\times 10^{-15}\\)~kg drifts at 1.0~mm~s^{-1}. Explain, with a calculation, why the dust grain is never seen to diffract.',
              marks: 2, lines: 4,
              scheme: ['\\(\\lambda = \\dfrac{6.63 \\times 10^{-34}}{(1.0 \\times 10^{-15}) \\times (1.0 \\times 10^{-3})}\\) = \\(6.6 \\times 10^{-16}\\)~m (1)', 'This is smaller than a nucleus, far smaller than any gap the grain could pass through, so diffraction is too small to see (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student uses an electron diffraction tube to test the de Broglie relation. The student finds the wavelength \\(\\lambda\\) of the electrons from the size of the rings, for different accelerating potential differences \\(V\\).',
          body: [
            { table: { head: ['\\(V\\) / kV', '2.0', '2.5', '3.0', '4.0', '5.0'], rows: [['\\(\\frac{1}{\\sqrt{V}}\\) / 10^{-2}~V^{-½}', '2.24', '', '', '1.58', '1.41'], ['\\(\\lambda\\) / pm', '27.6', '24.4', '22.5', '19.3', '17.4']] } },
            {
              part: 'Show that, if the de Broglie relation is correct, \\(\\lambda = \\dfrac{h}{\\sqrt{2meV}}\\).',
              marks: 2, lines: 3,
              scheme: ['\\(E_{\\mathrm{k}} = eV\\) and \\(E_{\\mathrm{k}} = \\dfrac{p^{2}}{2m}\\), so \\(p = \\sqrt{2meV}\\) (1)', '\\(\\lambda = \\dfrac{h}{p} = \\dfrac{h}{\\sqrt{2meV}}\\) (1)']
            },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '2.00 and 1.83 (1)'
            },
            {
              part: 'On the grid, plot \\(\\lambda\\) against \\(\\frac{1}{\\sqrt{V}}\\) and draw the line of best fit.',
              marks: 2,
              scheme: ['All five points plotted correctly (1)', 'A straight line through the origin (1)']
            },
            {
              figure: 'graph', size: [110, 48],
              x: { min: 0, max: 2.5, major: 0.5, minor: 5, label: '*V*^{-½} / 10^{-2}~V^{-½}', decimals: 1 },
              y: { min: 0, max: 30, major: 5, minor: 5, label: 'λ / pm', decimals: 0 }
            },
            {
              part: 'Determine a value for the Planck constant from your graph.',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{27.6 \\times 10^{-12}}{2.24 \\times 10^{-2}}\\) = \\(1.23 \\times 10^{-9}\\)~m~V^{½} (accept 1.20 to 1.26) (1)', 'Gradient \\(= \\dfrac{h}{\\sqrt{2me}}\\), so \\(h = (1.23 \\times 10^{-9}) \\times \\sqrt{2 \\times (9.11 \\times 10^{-31}) \\times (1.60 \\times 10^{-19})}\\) (1)', '= **\\(6.6 \\times 10^{-34}\\)~J~s** (1)']
            }
          ]
        },
        'break',
        {
          text: 'The size of a nucleus can be measured by scattering high-energy electrons from it. Electrons from an accelerator, each with a momentum of \\(2.2 \\times 10^{-19}\\)~kg~m~s^{-1}, are scattered by oxygen-16 nuclei. The graph shows how the number of electrons scattered varies with the scattering angle \\(\\theta\\).',
          body: [
            {
              figure: 'graph', size: [110, 40],
              x: { min: 0, max: 60, major: 10, minor: 2, label: 'θ / °', decimals: 0 },
              y: { min: 0, max: 35, major: 5, minor: 1, label: 'Number scattered / arbitrary units', decimals: 0 },
              path: Array.from({ length: 101 }, (_, i) => { const t = 10 + i * 0.5; return [t, 60 * Math.exp(-t / 15) * (1 - 0.9 * Math.exp(-(((t - 30) / 5) ** 2)))]; })
            },
            {
              part: 'Calculate the de Broglie wavelength of the electrons.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = \\dfrac{h}{p} = \\dfrac{6.63 \\times 10^{-34}}{2.2 \\times 10^{-19}}\\) = **\\(3.0 \\times 10^{-15}\\)~m** (1)'
            },
            {
              part: 'Use the graph to estimate the diameter of an oxygen-16 nucleus.',
              marks: 2, lines: 3,
              scheme: ['First minimum at \\(\\theta\\) = 30° (1)', '\\(\\sin\\theta \\approx \\dfrac{\\lambda}{D}\\), so \\(D = \\dfrac{3.0 \\times 10^{-15}}{\\sin 30^{\\circ}}\\) = **\\(6.0 \\times 10^{-15}\\)~m** (1). Allow ecf.']
            },
            {
              part: 'Explain why electrons of very high energy are needed for this experiment.',
              marks: 2, lines: 3,
              scheme: ['The wavelength must be comparable to the size of the nucleus, a few fm, to give a clear minimum (1)', 'So the momentum \\(p = \\frac{h}{\\lambda}\\) must be very large (1)']
            },
            {
              part: 'Suggest why electrons give a clearer measurement of the size of a nucleus than alpha particles do.',
              marks: 1, lines: 2,
              scheme: 'Electrons do not feel the strong nuclear force, so the pattern depends only on the size of the nucleus (1)'
            }
          ]
        },
        'break',
        {
          text: 'In an experiment, electrons are sent one at a time through two narrow slits. A detector screen records where each electron arrives.',
          body: [
            {
              part: 'Describe what the screen shows after a few electrons have arrived, and after many thousands.',
              marks: 2, lines: 3,
              scheme: ['A few: single dots at random places (1)', 'Many: the dots build up into interference fringes (1)']
            },
            {
              part: 'Explain how this experiment shows both the particle and the wave nature of electrons.',
              marks: 2, lines: 4,
              scheme: ['Each electron arrives at one point, in one lump, like a particle (1)', 'The fringes come from interference, which needs each electron to pass through both slits as a wave (1)']
            },
            {
              part: 'The electrons move at \\(1.0 \\times 10^{6}\\)~m~s^{-1}. Calculate their de Broglie wavelength.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda = \\dfrac{h}{mv} = \\dfrac{6.63 \\times 10^{-34}}{(9.11 \\times 10^{-31}) \\times (1.0 \\times 10^{6})}\\) (1); = **\\(7.3 \\times 10^{-10}\\)~m** (1)']
            },
            {
              part: 'Complete the table below by naming one phenomenon in each empty box.',
              marks: 2,
              scheme: ['Light as a particle: photoelectric effect or Compton scattering (1)', 'Electrons as a wave: electron diffraction or two-slit interference (1)']
            },
            { table: { head: ['', 'Behaves as a wave', 'Behaves as a particle'], rows: [['Light', 'interference of light', '&nbsp;'], ['Electrons', '&nbsp;', 'tracks in a cloud chamber']] } }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'X-rays of wavelength 50.0~pm are scattered by a block of graphite. A detector measures the wavelength of the X-rays scattered at different angles \\(\\theta\\). The outer electrons of the carbon atoms behave as free electrons at rest.',
          body: [
            {
              part: 'Explain why the scattered X-rays have a longer wavelength than the incident X-rays.',
              marks: 2, lines: 4,
              scheme: ['Each photon collides with one electron and gives it some energy, so the photon’s energy \\(hf\\) falls (1)', 'Its speed stays \\(c\\), so its frequency falls and its wavelength increases (1)']
            },
            {
              part: 'Calculate the wavelength of the X-rays scattered at 90° and at 180°.',
              marks: 2, lines: 4,
              scheme: ['\\(\\lambda_{\\mathrm{f}} - \\lambda_{\\mathrm{i}} = \\dfrac{h}{m_{\\mathrm{e}}c}(1 - \\cos\\theta)\\): at 90°, \\(\\lambda_{\\mathrm{f}} = 50.0 + 2.43\\) = **52.4~pm** (1)', 'At 180°, \\(\\lambda_{\\mathrm{f}} = 50.0 + 4.85\\) = **54.9~pm** (1)']
            },
            {
              part: 'Sketch a graph of the change in wavelength against \\(\\theta\\), from 0 to 180°. Label the values at 90° and 180°.',
              marks: 2, box: { height: 40 },
              scheme: ['Zero at 0°, rising, with 2.43~pm at 90° (1)', 'An S-shaped curve, leveling off at 4.85~pm at 180° (1)']
            },
            {
              part: 'Explain why no Compton shift can be measured when visible light is scattered by electrons.',
              marks: 2, lines: 3,
              scheme: ['The shift is at most 4.85~pm, whatever the wavelength (1)', 'Visible light has a wavelength of about \\(5 \\times 10^{5}\\)~pm, so the fractional change is far too small to measure (1)']
            }
          ]
        },
        'break',
        {
          text: 'A gamma-ray photon of energy 0.662~MeV, from a cesium-137 source, collides with a free electron at rest and is scattered straight back, through 180°.',
          body: [
            {
              part: 'Show that the wavelength of the incident photon is about \\(1.9 \\times 10^{-12}\\)~m.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = \\dfrac{hc}{E} = \\dfrac{1.24 \\times 10^{-6}}{0.662 \\times 10^{6}}\\) = \\(1.87 \\times 10^{-12}\\)~m (1)'
            },
            {
              part: 'Calculate the wavelength of the scattered photon.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda_{\\mathrm{f}} - \\lambda_{\\mathrm{i}} = \\dfrac{h}{m_{\\mathrm{e}}c}(1 - \\cos 180^{\\circ}) = 2 \\times 2.43\\) = 4.85~pm (1)', '\\(\\lambda_{\\mathrm{f}} = 1.87 + 4.85\\) = **6.72~pm** (1)']
            },
            {
              part: 'Determine the kinetic energy of the recoiling electron, in MeV.',
              marks: 2, lines: 4,
              scheme: ['Scattered photon \\(E = \\dfrac{1.24 \\times 10^{-6}}{6.72 \\times 10^{-12}}\\) = 0.185~MeV (1)', 'Energy is conserved: \\(0.662 - 0.185\\) = **0.477~MeV** (1). Allow ecf.']
            },
            {
              part: 'Determine the momentum of the recoiling electron.',
              marks: 3, lines: 5,
              scheme: ['\\(p = \\dfrac{h}{\\lambda}\\): incident \\(\\dfrac{6.63 \\times 10^{-34}}{1.87 \\times 10^{-12}}\\) = \\(3.54 \\times 10^{-22}\\)~kg~m~s^{-1}; scattered \\(\\dfrac{6.63 \\times 10^{-34}}{6.72 \\times 10^{-12}}\\) = \\(9.9 \\times 10^{-23}\\)~kg~m~s^{-1} (1)', 'Momentum is conserved, and the scattered photon moves backward: \\(p_{\\mathrm{e}} = (3.54 \\times 10^{-22}) + (9.9 \\times 10^{-23})\\) (1)', '= **\\(4.5 \\times 10^{-22}\\)~kg~m~s^{-1}**, in the direction of the incident photon (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Photons carry momentum as well as energy.',
          body: [
            {
              part: 'Show that the momentum of a photon of energy \\(E\\) is \\(\\dfrac{E}{c}\\).',
              marks: 1, lines: 2,
              scheme: '\\(p = \\dfrac{h}{\\lambda}\\) and \\(E = \\dfrac{hc}{\\lambda}\\), so \\(p = \\dfrac{E}{c}\\) (1)'
            },
            {
              part: 'A laser beam of power 1.0~W falls on a black surface that absorbs all of it. Determine the force of the beam on the surface.',
              marks: 2, lines: 4,
              scheme: ['Momentum delivered each second \\(= \\dfrac{\\text{energy each second}}{c} = \\dfrac{P}{c}\\) (1)', '\\(F = \\dfrac{1.0}{3.00 \\times 10^{8}}\\) = **\\(3.3 \\times 10^{-9}\\)~N** (1)']
            },
            {
              part: 'The black surface is replaced by a mirror that reflects the beam straight back. State the new force.',
              marks: 1, lines: 2,
              scheme: '\\(6.7 \\times 10^{-9}\\)~N: each photon’s momentum is reversed, so the change is twice as large (1)'
            },
            {
              part: 'Compton scattering is often described as a collision of two balls. State one way in which the collision is like a collision of two balls, and one way in which it is different.',
              marks: 2, lines: 4,
              scheme: ['Like: energy and momentum are both conserved, or the target recoils and the projectile is deflected (1)', 'Different: the photon has no mass, and it does not slow down but keeps speed \\(c\\); it loses energy, so its wavelength increases (1)']
            },
            {
              part: 'Explain why Compton scattering is stronger evidence for photons than the photoelectric effect.',
              marks: 2, lines: 4,
              scheme: ['The photoelectric effect shows only that light delivers energy in lumps (1)', 'Compton scattering shows that each photon also carries momentum \\(\\frac{h}{\\lambda}\\), conserved with energy in a collision with one electron, as for a particle (1)']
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
          text: 'A student repeats Compton’s experiment with X-rays scattered by graphite and measures the shift \\(\\Delta\\lambda\\) in the wavelength of the scattered X-rays at five angles \\(\\theta\\).',
          body: [
            { table: { head: ['\\(\\theta\\) / °', '45', '75', '90', '120', '150'], rows: [['\\(1 - \\cos\\theta\\)', '0.293', '0.741', '1.000', '1.500', '1.866'], ['\\(\\Delta\\lambda\\) / pm', '0.72', '1.78', '2.45', '3.62', '4.55']] } },
            {
              part: 'Explain how the data could be used to test the Compton equation, and use them to determine the mass of the electron.',
              marks: 4, lines: 6,
              scheme: ['A graph of \\(\\Delta\\lambda\\) against \\((1 - \\cos\\theta)\\) should be a straight line through the origin, with gradient \\(\\dfrac{h}{m_{\\mathrm{e}}c}\\) (1)', 'Each ratio \\(\\dfrac{\\Delta\\lambda}{1 - \\cos\\theta}\\) is between 2.40 and 2.46~pm, so the data fit the equation (1)', 'Gradient 2.43~pm: \\(m_{\\mathrm{e}} = \\dfrac{h}{\\text{gradient} \\times c} = \\dfrac{6.63 \\times 10^{-34}}{(2.43 \\times 10^{-12}) \\times (3.00 \\times 10^{8})}\\) (1)', '= **\\(9.1 \\times 10^{-31}\\)~kg** (1)']
            },
            {
              part: 'At every angle some scattered X-rays show no measurable shift. They were scattered by tightly bound inner electrons, so the photon recoils from the whole carbon atom, of mass \\(2.0 \\times 10^{-26}\\)~kg. Explain why there is no measurable shift, with a calculation of the greatest possible shift.',
              marks: 3, lines: 4,
              scheme: ['The whole atom, mass \\(M\\), takes the recoil, so the shift is \\(\\dfrac{h}{Mc}(1 - \\cos\\theta)\\) (1)', 'Greatest, at 180°: \\(\\dfrac{2 \\times (6.63 \\times 10^{-34})}{(2.0 \\times 10^{-26}) \\times (3.00 \\times 10^{8})}\\) = \\(2.2 \\times 10^{-16}\\)~m (1)', 'About \\(10^{-4}\\)~pm, tens of thousands of times smaller than the electron shift, far too small to measure (1)']
            },
            {
              part: 'Suggest why the unshifted X-rays make up a larger fraction of those scattered by a lead target than by graphite.',
              marks: 1, lines: 2,
              scheme: 'Lead atoms have many more tightly bound inner electrons than carbon atoms (1)'
            }
          ]
        },
        'break',
        {
          text: 'In the de Broglie model, the electron in a hydrogen atom can only be in orbits that hold a whole number \\(n\\) of its wavelengths. The radius of the smallest orbit, \\(n\\) = 1, is \\(5.29 \\times 10^{-11}\\)~m.',
          body: [
            {
              part: 'Show that this condition leads to Bohr’s rule, \\(mvr = \\dfrac{nh}{2\\pi}\\).',
              marks: 2, lines: 4,
              scheme: ['A whole number of wavelengths round the orbit: \\(2\\pi r = n\\lambda\\) (1)', 'With \\(\\lambda = \\dfrac{h}{mv}\\): \\(2\\pi r = \\dfrac{nh}{mv}\\), so \\(mvr = \\dfrac{nh}{2\\pi}\\) (1)']
            },
            {
              part: 'Determine the speed of the electron in the smallest orbit.',
              marks: 2, lines: 4,
              scheme: ['\\(\\lambda = 2\\pi r = 2\\pi \\times (5.29 \\times 10^{-11})\\) = \\(3.32 \\times 10^{-10}\\)~m (1)', '\\(v = \\dfrac{h}{m\\lambda} = \\dfrac{6.63 \\times 10^{-34}}{(9.11 \\times 10^{-31}) \\times (3.32 \\times 10^{-10})}\\) = **\\(2.2 \\times 10^{6}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Calculate the kinetic energy of the electron, in eV, and compare it with the ionization energy of hydrogen, 13.6~eV.',
              marks: 2, lines: 4,
              scheme: ['\\(E_{\\mathrm{k}} = \\tfrac{1}{2}mv^{2} = \\tfrac{1}{2} \\times (9.11 \\times 10^{-31}) \\times (2.19 \\times 10^{6})^{2}\\) = \\(2.18 \\times 10^{-18}\\)~J (1)', '= **13.6~eV**, equal to the ionization energy (1). Allow ecf.']
            },
            {
              part: 'The radius of the \\(n\\) = 2 orbit is four times that of the \\(n\\) = 1 orbit. Determine the ratio \\(\\dfrac{\\text{speed in the } n = 2 \\text{ orbit}}{\\text{speed in the } n = 1 \\text{ orbit}}\\).',
              marks: 2, lines: 4,
              scheme: ['\\(\\lambda_{2} = \\dfrac{2\\pi \\times 4r}{2} = 2\\lambda_{1}\\) (1)', '\\(v = \\dfrac{h}{m\\lambda}\\), so the ratio is **\\(\\frac{1}{2}\\)** (1)']
            }
          ]
        }
      ]
    }
  ]
});
