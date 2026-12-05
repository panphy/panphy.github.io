// E.1 deck slides 32–45 (Part 3, HL only): the distance of closest approach in alpha scattering, deviations from
// Rutherford scattering at high energy, nuclear radius and density, Bohr’s energy levels for hydrogen, quantized
// angular momentum and the limits of the Bohr model. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Nuclear size and the Bohr model',
  file: 'E.1 - Nuclear Size and the Bohr Model',
  footer: 'Nuclear Size and the Bohr Model, DP Physics: HL Practice',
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
          text: 'An alpha particle is fired head-on at a nucleus. Its kinetic energy is doubled. What happens to the distance of closest approach?',
          options: ['It is quartered.', 'It is halved.', 'It is unchanged.', 'It is doubled.'],
          columns: 2,
          answer: 'B',
          scheme: '\\(r = \\dfrac{2kZe^{2}}{E_{\\mathrm{k}}}\\): \\(r\\) is inversely proportional to \\(E_{\\mathrm{k}}\\).'
        },
        {
          text: 'An alpha particle of kinetic energy 7.7~MeV approaches a gold nucleus \\((Z = 79)\\) head-on. What is the distance of closest approach?',
          options: ['\\(1.5 \\times 10^{-14}\\)~m', '\\(6.0 \\times 10^{-14}\\)~m', '\\(3.0 \\times 10^{-14}\\)~m', '\\(3.0 \\times 10^{-8}\\)~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(r = \\dfrac{2kZe^{2}}{E_{\\mathrm{k}}}\\), with \\(E_{\\mathrm{k}} = 1.23 \\times 10^{-12}\\)~J, = \\(3.0 \\times 10^{-14}\\)~m.'
        },
        {
          text: 'An alpha particle moving head-on toward a nucleus reaches its distance of closest approach. Which quantity is zero there?',
          options: ['its kinetic energy', 'the electric potential energy', 'the force on it', 'its acceleration'],
          columns: 2,
          answer: 'A',
          scheme: 'It stops: all its kinetic energy has become electric potential energy.'
        },
        {
          text: 'Which is **not** an assumption made in calculating the distance of closest approach?',
          options: [
            'The alpha particle moves directly toward the nucleus.',
            'The nucleus does not recoil.',
            'Only the electric force acts.',
            'The alpha particle feels the strong nuclear force.'
          ],
          answer: 'D',
          scheme: 'The calculation uses only electric repulsion, true while the alpha particle stays outside the nucleus.'
        },
        'break',
        {
          text: 'At high energies, fewer alpha particles are scattered through large angles than Rutherford’s model predicts. Why?',
          options: [
            'The alpha particles move too fast to be deflected.',
            'The alpha particles reach the nucleus and feel the strong nuclear force.',
            'The electrons in the atom absorb the alpha particles.',
            'The electric force is weaker at high energies.'
          ],
          answer: 'B',
          scheme: 'Close enough to touch, the strong force pulls on the alpha particle and may absorb it.'
        },
        {
          text: 'Why do electrons give a clearer measurement of the size of a nucleus than alpha particles?',
          options: [
            'Electrons are attracted to the nucleus, not repelled.',
            'Electrons are much lighter.',
            'Electrons do not feel the strong nuclear force.',
            'Electrons can be given more energy.'
          ],
          answer: 'C',
          scheme: 'Their scattering maps the charge in the nucleus by the electric force alone.'
        },
        {
          text: 'What is the radius of a nucleus of \\({}^{27}_{13}\\mathrm{Al}\\)?',
          options: ['\\(2.8 \\times 10^{-15}\\)~m', '\\(3.6 \\times 10^{-15}\\)~m', '\\(1.1 \\times 10^{-14}\\)~m', '\\(3.2 \\times 10^{-14}\\)~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(R = R_{0}A^{\\frac{1}{3}} = (1.20 \\times 10^{-15}) \\times 27^{\\frac{1}{3}}\\) = \\(3.6 \\times 10^{-15}\\)~m.'
        },
        {
          text: 'Nucleus X has nucleon number 216 and nucleus Y has nucleon number 8. What is \\(\\dfrac{\\text{radius of X}}{\\text{radius of Y}}\\)?',
          options: ['3', '9', '27', '208'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\left(\\dfrac{216}{8}\\right)^{\\frac{1}{3}} = 27^{\\frac{1}{3}}\\) = 3.'
        },
        {
          text: 'Nucleus P has twice the radius of nucleus Q. What is \\(\\dfrac{\\text{nucleon number of P}}{\\text{nucleon number of Q}}\\)?',
          options: ['\\(\\sqrt{2}\\)', '2', '4', '8'],
          columns: 2,
          answer: 'D',
          scheme: '\\(A \\propto R^{3}\\), so \\(2^{3}\\) = 8.'
        },
        'break',
        {
          text: 'Nucleus J has nucleon number 64 and nucleus K has nucleon number 8. What is \\(\\dfrac{\\text{density of J}}{\\text{density of K}}\\)?',
          options: ['\\(\\dfrac{1}{8}\\)', '1', '2', '8'],
          columns: 2,
          answer: 'B',
          scheme: 'Mass and volume are both proportional to \\(A\\): every nucleus has the same density.'
        },
        {
          text: 'What is the order of magnitude of the density of nuclear matter?',
          options: ['\\(10^{4}\\)~kg~m^{-3}', '\\(10^{10}\\)~kg~m^{-3}', '\\(10^{17}\\)~kg~m^{-3}', '\\(10^{27}\\)~kg~m^{-3}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\rho = \\dfrac{3\\,\\mathrm{u}}{4\\pi R_{0}^{3}}\\) = \\(2.3 \\times 10^{17}\\)~kg~m^{-3}.'
        },
        {
          text: 'According to the Bohr model, what is the energy of the \\(n = 3\\) level of hydrogen?',
          options: ['−4.53~eV', '−0.38~eV', '−40.8~eV', '−1.51~eV'],
          columns: 2,
          answer: 'D',
          scheme: '\\(E = -\\dfrac{13.6}{n^{2}} = -\\dfrac{13.6}{9}\\) = −1.51~eV.'
        },
        {
          text: 'What is the least energy needed to ionize a hydrogen atom whose electron is in the \\(n = 4\\) level?',
          options: ['0.85~eV', '3.40~eV', '12.75~eV', '13.6~eV'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E_{4} = -\\dfrac{13.6}{16}\\) = −0.85~eV, so 0.85~eV raises it to 0.'
        },
        'break',
        {
          text: 'What is the energy of the photon emitted when the electron in a hydrogen atom falls from \\(n = 3\\) to \\(n = 1\\)?',
          options: ['1.51~eV', '4.53~eV', '10.2~eV', '12.1~eV'],
          columns: 2,
          answer: 'D',
          scheme: '\\(-1.51 - (-13.6)\\) = 12.1~eV.'
        },
        {
          text: 'According to the Bohr model, what is the angular momentum of the electron in the \\(n = 2\\) orbit of hydrogen?',
          options: ['\\(\\dfrac{h}{4\\pi}\\)', '\\(\\dfrac{h}{2\\pi}\\)', '\\(\\dfrac{h}{\\pi}\\)', '\\(2h\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(mvr = \\dfrac{nh}{2\\pi} = \\dfrac{2h}{2\\pi} = \\dfrac{h}{\\pi}\\).'
        },
        {
          text: 'In the Bohr model the radius of an orbit is proportional to \\(n^{2}\\). What is \\(\\dfrac{\\text{radius of the } n = 3 \\text{ orbit}}{\\text{radius of the } n = 1 \\text{ orbit}}\\)?',
          options: ['3', '6', '9', '27'],
          columns: 2,
          answer: 'C',
          scheme: '\\(3^{2}\\) = 9.'
        },
        {
          text: 'What could the Bohr model **not** do?',
          options: [
            'give the energy levels of helium',
            'give the wavelengths of the lines of hydrogen',
            'give the ionization energy of hydrogen',
            'give the size of the hydrogen atom'
          ],
          answer: 'A',
          scheme: 'It has no way to include the repulsion between two or more electrons.'
        },
        {
          text: 'Which quantity did Bohr assume to be quantized?',
          options: ['the speed of the electron', 'the angular momentum of the electron', 'the charge of the nucleus', 'the mass of the electron'],
          columns: 2,
          answer: 'B',
          scheme: '\\(mvr = \\dfrac{nh}{2\\pi}\\): the quantized orbits and energies follow from it.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'An alpha particle of kinetic energy 4.0~MeV moves directly toward a silver nucleus, \\({}^{107}_{47}\\mathrm{Ag}\\), from far away.',
          body: [
            {
              part: 'Explain how the alpha particle comes to rest for an instant, and state how the distance of closest approach can be found from energy.',
              marks: 2, lines: 4,
              scheme: ['The electric repulsion does negative work on it, slowing it down until it stops (1)', 'At the turning point all its kinetic energy has become electric potential energy, \\(E_{\\mathrm{k}} = \\dfrac{k(2e)(Ze)}{r}\\) (1)']
            },
            {
              part: 'Convert the kinetic energy of the alpha particle to joules.',
              marks: 1, lines: 2,
              scheme: '\\((4.0 \\times 10^{6}) \\times (1.60 \\times 10^{-19})\\) = **\\(6.4 \\times 10^{-13}\\)~J** (1)'
            },
            {
              part: 'Calculate the distance of closest approach.',
              marks: 2, lines: 4,
              scheme: ['\\(E_{\\mathrm{k}} = \\dfrac{k(2e)(Ze)}{r}\\), so \\(r = \\dfrac{2kZe^{2}}{E_{\\mathrm{k}}}\\) (1)', '\\(r = \\dfrac{2 \\times (8.99 \\times 10^{9}) \\times 47 \\times (1.60 \\times 10^{-19})^{2}}{6.4 \\times 10^{-13}}\\) = **\\(3.4 \\times 10^{-14}\\)~m** (1). Allow ecf.']
            },
            {
              part: 'Calculate the radius of the silver nucleus.',
              marks: 1, lines: 2,
              scheme: '\\(R = R_{0}A^{\\frac{1}{3}} = (1.20 \\times 10^{-15}) \\times 107^{\\frac{1}{3}}\\) = **\\(5.7 \\times 10^{-15}\\)~m** (1)'
            },
            {
              part: 'Explain why the distance of closest approach gives only an upper limit for the radius of the nucleus.',
              marks: 2, lines: 3,
              scheme: ['The alpha particle is turned back while still outside the nucleus, about six nuclear radii away (1)', 'So the experiment shows only that the nucleus is no larger than this distance (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student uses a simulation to find the distance of closest approach \\(r\\) of alpha particles of kinetic energy \\(E_{\\mathrm{k}}\\) fired head-on at nuclei of an unknown element.',
          body: [
            { table: { head: ['\\(E_{\\mathrm{k}}\\) / MeV', '3.0', '4.0', '5.0', '6.0', '8.0'], rows: [['\\(r\\) / fm', '48.0', '36.0', '28.8', '24.0', '18.0'], ['\\(\\frac{1}{E_{\\mathrm{k}}}\\) / MeV^{-1}', '0.333', '', '0.200', '', '0.125']] } },
            {
              part: 'Complete the table.',
              marks: 1, lines: 0,
              scheme: '0.250 and 0.167 (1)'
            },
            {
              figure: 'graph', size: [110, 54],
              x: { min: 0, max: 0.4, major: 0.1, minor: 5, label: '1 / *E*_{k} / MeV^{-1}', decimals: 1 },
              y: { min: 0, max: 60, major: 10, minor: 5, label: '*r* / fm', decimals: 0 }
            },
            {
              part: 'On the grid, plot \\(r\\) against \\(\\frac{1}{E_{\\mathrm{k}}}\\) and draw the line of best fit.',
              marks: 2, lines: 0,
              scheme: ['All five points plotted correctly (1); a straight line through the origin (1)']
            },
            {
              part: 'Determine the gradient of the line, in fm~MeV.',
              marks: 1, lines: 2,
              scheme: 'From a large triangle, \\(\\dfrac{48.0}{0.333}\\) = **144~fm~MeV** (1)'
            },
            {
              part: 'Determine the proton number of the element.',
              marks: 3, lines: 5,
              scheme: ['\\(r = \\dfrac{2kZe^{2}}{E_{\\mathrm{k}}}\\), so gradient \\(= 2kZe^{2}\\) (1)', 'Gradient in SI units: \\((144 \\times 10^{-15}) \\times (1.60 \\times 10^{-13})\\) = \\(2.30 \\times 10^{-26}\\)~J~m (1)', '\\(Z = \\dfrac{2.30 \\times 10^{-26}}{2 \\times (8.99 \\times 10^{9}) \\times (1.60 \\times 10^{-19})^{2}}\\) = **50** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Alpha particles are scattered by calcium-40 nuclei, \\({}^{40}_{20}\\mathrm{Ca}\\). The graph shows how the number scattered through a large angle, divided by the number Rutherford’s model predicts, varies with the kinetic energy \\(E_{\\mathrm{k}}\\) of the alpha particles.',
          body: [
            {
              figure: 'graph', size: [100, 38],
              x: { min: 0, max: 16, major: 2, minor: 4, label: '*E*_{k} / MeV', decimals: 0 },
              y: { min: 0, max: 1.2, major: 0.2, minor: 4, label: 'measured / predicted', decimals: 1 },
              path: [[1, 1], [3, 1], [5, 1], [7, 1], [9.6, 1], [10.5, 0.92], [11.5, 0.7], [12.5, 0.47], [14, 0.24], [16, 0.1]]
            },
            {
              part: 'Explain why the ratio is 1 at low energies.',
              marks: 2, lines: 2,
              scheme: ['The alpha particles are turned back far from the nucleus (1)', 'Only the electric force acts on them, which is what Rutherford’s model assumes (1)']
            },
            {
              part: 'Explain why the ratio falls above about 10~MeV.',
              marks: 2, lines: 3,
              scheme: ['The alpha particles get close enough to touch the nucleus (1)', 'The strong nuclear force then acts too, attracting or absorbing them (1)']
            },
            {
              part: 'The ratio first falls below 1 at 9.6~MeV. At this energy, the distance of closest approach equals the radius of the calcium nucleus plus the radius of the alpha particle, 1.9~fm. Estimate the radius of the calcium nucleus.',
              marks: 3, lines: 4,
              scheme: ['\\(E_{\\mathrm{k}} = \\dfrac{k(2e)(Ze)}{r}\\), so \\(r = \\dfrac{2 \\times (8.99 \\times 10^{9}) \\times 20 \\times (1.60 \\times 10^{-19})^{2}}{(9.6 \\times 10^{6}) \\times (1.60 \\times 10^{-19})}\\) (1)', '= \\(6.0 \\times 10^{-15}\\)~m (1)', '\\(R = 6.0 - 1.9\\) = **4.1~fm** (1)']
            },
            {
              part: 'Compare your answer to (c) with the value given by \\(R = R_{0}A^{\\frac{1}{3}}\\).',
              marks: 1, lines: 2,
              scheme: '\\((1.20 \\times 10^{-15}) \\times 40^{\\frac{1}{3}}\\) = 4.1~fm: they agree (1)'
            }
          ]
        },
        'break',
        {
          text: 'This question is about the size and density of nuclei.',
          body: [
            {
              part: 'Nucleons pack together so that each takes up about the same volume. Explain why this leads to \\(R \\propto A^{\\frac{1}{3}}\\).',
              marks: 2, lines: 3,
              scheme: ['The volume of a nucleus is proportional to \\(A\\) (1)', 'Volume is proportional to \\(R^{3}\\), so \\(R^{3} \\propto A\\) and \\(R \\propto A^{\\frac{1}{3}}\\) (1)']
            },
            {
              part: 'Calculate the radius of a nucleus of uranium-238.',
              marks: 1, lines: 2,
              scheme: '\\(R = (1.20 \\times 10^{-15}) \\times 238^{\\frac{1}{3}}\\) = **\\(7.4 \\times 10^{-15}\\)~m** (1)'
            },
            {
              part: 'Determine the density of the uranium-238 nucleus. Take its mass as 238~u.',
              marks: 3, lines: 4,
              scheme: ['\\(m = 238 \\times (1.661 \\times 10^{-27})\\) = \\(3.95 \\times 10^{-25}\\)~kg (1)', '\\(V = \\tfrac{4}{3}\\pi R^{3} = \\tfrac{4}{3}\\pi \\times (7.44 \\times 10^{-15})^{3}\\) = \\(1.72 \\times 10^{-42}\\)~m^{3} (1)', '\\(\\rho = \\dfrac{m}{V}\\) = **\\(2.3 \\times 10^{17}\\)~kg~m^{-3}** (1). Allow ecf.']
            },
            {
              part: 'Show that the density of a nucleus does not depend on its nucleon number.',
              marks: 2, lines: 4,
              scheme: ['\\(\\rho = \\dfrac{A\\,\\mathrm{u}}{\\tfrac{4}{3}\\pi (R_{0}A^{\\frac{1}{3}})^{3}}\\) (1)', '\\(= \\dfrac{3\\,\\mathrm{u}}{4\\pi R_{0}^{3}}\\): \\(A\\) cancels (1)']
            },
            {
              part: 'Estimate the mass of a grain of nuclear matter of volume 1.0~mm^{3}.',
              marks: 1, lines: 2,
              scheme: '\\((2.3 \\times 10^{17}) \\times (1.0 \\times 10^{-9})\\) = **\\(2.3 \\times 10^{8}\\)~kg** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The Bohr model gives the energy levels of hydrogen.',
          body: [
            {
              part: 'Calculate the energy of the \\(n = 6\\) level.',
              marks: 1, lines: 2,
              scheme: '\\(E = -\\dfrac{13.6}{n^{2}} = -\\dfrac{13.6}{36}\\) = **−0.378~eV** (1)'
            },
            {
              part: 'Calculate the wavelength of the photon emitted when the electron falls from \\(n = 6\\) to \\(n = 2\\), and state its region of the spectrum.',
              marks: 3, lines: 4,
              scheme: ['\\(E_{2} = -3.40\\)~eV, so \\(E_{\\gamma} = -0.378 - (-3.40)\\) = 3.02~eV (1)', '\\(E_{\\gamma} = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{3.02}\\) = **\\(4.10 \\times 10^{-7}\\)~m** (1)', 'Visible, violet (1)']
            },
            { p: 'The lines produced by transitions that end on \\(n = 3\\) form a series.' },
            {
              part: 'Show that every line in this series is in the infrared.',
              marks: 3, lines: 5,
              scheme: ['Longest wavelength, 4 to 3: \\(E_{\\gamma} = -0.85 - (-1.51)\\) = 0.66~eV, and \\(E_{\\gamma} = \\dfrac{hc}{\\lambda}\\) gives \\(\\lambda = 1.9 \\times 10^{-6}\\)~m (1)', 'Shortest, from \\(n \\to \\infty\\): \\(E_{\\gamma}\\) = 1.51~eV, \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{1.51}\\) = \\(8.2 \\times 10^{-7}\\)~m (1)', 'Both, and all between, are longer than about 700~nm (1)']
            },
            {
              part: 'Explain why the lines of a series crowd together toward their shortest wavelength.',
              marks: 2, lines: 3,
              scheme: ['The gaps between levels shrink as \\(n\\) increases, because \\(E \\propto -\\frac{1}{n^{2}}\\) (1)', 'So the photon energies, and wavelengths, of successive lines get closer and closer to a limit (1)']
            }
          ]
        },
        'break',
        {
          text: 'Bohr assumed that the angular momentum of the electron in hydrogen is quantized: \\(mvr = \\dfrac{nh}{2\\pi}\\).',
          body: [
            {
              part: 'Calculate the angular momentum of the electron in the \\(n = 3\\) orbit.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{3 \\times (6.63 \\times 10^{-34})}{2\\pi}\\) = **\\(3.17 \\times 10^{-34}\\)~J~s** (1)'
            },
            {
              part: 'The radius of the \\(n = 1\\) orbit is \\(5.3 \\times 10^{-11}\\)~m. Calculate the speed of the electron in this orbit.',
              marks: 2, lines: 3,
              scheme: ['\\(mvr = \\dfrac{nh}{2\\pi}\\), so \\(v = \\dfrac{nh}{2\\pi m r}\\) (1)', '\\(v = \\dfrac{6.63 \\times 10^{-34}}{2\\pi \\times (9.110 \\times 10^{-31}) \\times (5.3 \\times 10^{-11})}\\) = **\\(2.2 \\times 10^{6}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'The radius of the \\(n\\)th orbit is \\(n^{2}\\) times the radius of the \\(n = 1\\) orbit. Show that the speed of the electron in the \\(n\\)th orbit is \\(\\frac{1}{n}\\) times its speed in the \\(n = 1\\) orbit, and calculate the speed in the \\(n = 3\\) orbit.',
              marks: 3, lines: 5,
              scheme: ['\\(v_{n} = \\dfrac{nh}{2\\pi m (n^{2} r_{1})}\\) (1)', '\\(= \\dfrac{1}{n} \\times \\dfrac{h}{2\\pi m r_{1}} = \\dfrac{v_{1}}{n}\\) (1)', '\\(v_{3} = \\dfrac{2.2 \\times 10^{6}}{3}\\) = **\\(7.3 \\times 10^{5}\\)~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'Comment on the size of the hydrogen atom given by the \\(n = 1\\) orbit.',
              marks: 1, lines: 2,
              scheme: 'Diameter about \\(1 \\times 10^{-10}\\)~m, the measured size of an atom (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'In 1885 Balmer found a formula that fitted the wavelengths of the four visible lines of hydrogen. Nobody could explain it until 1913, when Bohr’s model produced it exactly.',
          body: [
            {
              part: 'Suggest why a formula that fits known data is not, on its own, a scientific explanation.',
              marks: 2, lines: 3,
              scheme: ['It describes a pattern with no physical cause behind it (1)', 'It may fit by coincidence; it must also make predictions that are then confirmed (1)']
            },
            {
              part: 'Outline why Bohr’s reproduction of Balmer’s formula was strong evidence for the model.',
              marks: 1, lines: 2,
              scheme: 'It came from physical assumptions with no adjustable numbers, yet matched the measured lines (1)'
            },
            {
              part: 'Outline two limitations of the Bohr model.',
              marks: 2, lines: 4,
              scheme: ['One limitation, such as: it fails for atoms with two or more electrons; or it cannot predict how bright each line is (1)', 'A second, such as: it assumes the quantization rule without a reason; or it gives the electron an exact orbit, which quantum mechanics rules out (1)']
            },
            {
              part: 'Suggest why the Bohr model is still taught.',
              marks: 1, lines: 2,
              scheme: 'It gives discrete levels from a calculation, and its energies for hydrogen agree with quantum mechanics (1)'
            }
          ]
        },
        'break',
        {
          text: 'A proton of kinetic energy 2.0~MeV moves directly toward a gold nucleus \\((Z = 79)\\).',
          body: [
            {
              part: 'Calculate the distance of closest approach of the proton.',
              marks: 2, lines: 4,
              scheme: ['\\(E_{\\mathrm{k}} = \\dfrac{k(e)(Ze)}{r}\\), so \\(r = \\dfrac{kZe^{2}}{E_{\\mathrm{k}}}\\) (1)', '\\(r = \\dfrac{(8.99 \\times 10^{9}) \\times 79 \\times (1.60 \\times 10^{-19})^{2}}{(2.0 \\times 10^{6}) \\times (1.60 \\times 10^{-19})}\\) = **\\(5.7 \\times 10^{-14}\\)~m** (1)']
            },
            {
              part: 'An alpha particle with the same kinetic energy moves toward the same nucleus. State and explain how its distance of closest approach compares.',
              marks: 2, lines: 3,
              scheme: ['Twice as far, \\(1.1 \\times 10^{-13}\\)~m (1)', 'Its charge is \\(2e\\), so the potential energy at each distance is doubled (1)']
            },
            {
              part: 'The calculation assumes that the gold nucleus does not recoil. Explain why this assumption is reasonable here but poor for an alpha particle fired at a helium nucleus.',
              marks: 2, lines: 4,
              scheme: ['Gold is about 200 times as massive as the proton, so it gains very little kinetic energy (1)', 'A helium nucleus has the same mass as the alpha particle: it recoils and takes much of the energy, so the alpha particle does not stop (1)']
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
          text: 'A neutron star has a mass of \\(2.8 \\times 10^{30}\\)~kg, about 1.4 times the mass of the Sun. It is made almost entirely of neutrons packed as closely as nucleons in a nucleus.',
          body: [
            {
              part: 'Treat the star as one enormous nucleus. Determine its radius.',
              marks: 3, lines: 5,
              scheme: ['Number of nucleons \\(A = \\dfrac{2.8 \\times 10^{30}}{1.661 \\times 10^{-27}}\\) = \\(1.7 \\times 10^{57}\\) (1)', '\\(R = R_{0}A^{\\frac{1}{3}} = (1.20 \\times 10^{-15}) \\times (1.7 \\times 10^{57})^{\\frac{1}{3}}\\) (1)', '= **\\(1.4 \\times 10^{4}\\)~m**, about 14~km (1)']
            },
            {
              part: 'An ordinary nucleus with a very large number of protons would fly apart. Explain why a neutron star does not, and why the strong nuclear force alone could not hold it together.',
              marks: 2, lines: 4,
              scheme: ['Neutrons are uncharged, so there is almost no electric repulsion (1)', 'The strong force acts only between neighboring nucleons, a few fm apart; gravity, acting over the whole star, holds it together (1)']
            },
            {
              part: 'Estimate the radius the Earth, of mass \\(6.0 \\times 10^{24}\\)~kg, would have if it were compressed to nuclear density.',
              marks: 2, lines: 4,
              scheme: ['\\(\\rho = \\dfrac{m}{V}\\), so \\(V = \\dfrac{m}{\\rho} = \\dfrac{6.0 \\times 10^{24}}{2.3 \\times 10^{17}}\\) = \\(2.6 \\times 10^{7}\\)~m^{3} (1)', '\\(R = \\left(\\dfrac{3V}{4\\pi}\\right)^{\\frac{1}{3}}\\) = **180~m** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A muon is a particle with charge \\(-e\\) and mass 207 times that of an electron. It can replace the electron in an atom. For a particle of mass \\(m\\) orbiting a nucleus of charge \\(Ze\\), the Bohr model gives the orbit radius \\(r = \\dfrac{n^{2}h^{2}}{4\\pi^{2}kZme^{2}}\\) and the energy \\(E = -\\dfrac{kZe^{2}}{2r}\\). Assume the nucleus does not move.',
          body: [
            {
              part: 'Show that the radius of the \\(n = 1\\) orbit of a muon round a proton is about \\(2.6 \\times 10^{-13}\\)~m.',
              marks: 2, lines: 3,
              scheme: ['\\(m = 207 \\times (9.110 \\times 10^{-31})\\) = \\(1.89 \\times 10^{-28}\\)~kg (1)', '\\(r = \\dfrac{(6.63 \\times 10^{-34})^{2}}{4\\pi^{2} \\times (8.99 \\times 10^{9}) \\times (1.89 \\times 10^{-28}) \\times (1.60 \\times 10^{-19})^{2}}\\) = \\(2.6 \\times 10^{-13}\\)~m (1)']
            },
            {
              part: 'Determine the wavelength of the photon emitted when the muon falls from \\(n = 2\\) to \\(n = 1\\), and state the region of the spectrum.',
              marks: 3, lines: 4,
              scheme: ['\\(E_{1} = -\\dfrac{(8.99 \\times 10^{9}) \\times (1.60 \\times 10^{-19})^{2}}{2 \\times (2.6 \\times 10^{-13})}\\) = \\(-4.4 \\times 10^{-16}\\)~J, −2.8~keV (1)', '\\(E \\propto \\frac{1}{n^{2}}\\), so \\(E_{\\gamma} = \\tfrac{3}{4} \\times 2.8\\) = 2.1~keV (1)', '\\(E_{\\gamma} = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{1.24 \\times 10^{-6}}{2.1 \\times 10^{3}}\\) = **\\(5.9 \\times 10^{-10}\\)~m**, X-rays (1). Allow ecf.']
            },
            {
              part: 'A muon is captured by a lead nucleus, \\({}^{208}_{82}\\mathrm{Pb}\\). Determine the radius of its \\(n = 1\\) orbit and compare it with the radius of the lead nucleus.',
              marks: 3, lines: 4,
              scheme: ['\\(r \\propto \\frac{1}{Z}\\): \\(r = \\dfrac{2.6 \\times 10^{-13}}{82}\\) = \\(3.1 \\times 10^{-15}\\)~m (1)', '\\(R = (1.20 \\times 10^{-15}) \\times 208^{\\frac{1}{3}}\\) = \\(7.1 \\times 10^{-15}\\)~m (1)', 'The orbit would lie inside the nucleus (1)']
            },
            {
              part: 'Explain what your answer to (c) shows about using the Bohr model for muonic lead.',
              marks: 2, lines: 3,
              scheme: ['The model treats the nucleus as a point charge, but inside the nucleus only part of its charge is closer to the center than the muon (1)', 'So the model fails; the energies actually measured depend on the size of the nucleus and can be used to find it (1)']
            }
          ]
        }
      ]
    }
  ]
});
