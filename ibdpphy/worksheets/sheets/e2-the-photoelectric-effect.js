// E.2 deck slides 3–16 (Part 1, HL only): photons and the electronvolt, the photoelectric effect and what the
// experiments show, why the wave theory fails, Einstein’s explanation, the work function and threshold frequency,
// E_max = hf − Φ, the graph of E_max against frequency, the stopping potential and the effect of intensity.
// Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'The photoelectric effect',
  file: 'E.2 - The Photoelectric Effect',
  footer: 'The Photoelectric Effect, DP Physics: HL Practice',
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
          text: 'What is the energy of a photon of green light of wavelength 500~nm?',
          options: ['1.2~eV', '2.5~eV', '4.0~eV', '6.2~eV'],
          columns: 2,
          answer: 'B',
          scheme: '\\(E = \\dfrac{hc}{\\lambda} = \\dfrac{1.24 \\times 10^{-6}}{500 \\times 10^{-9}}\\) = 2.5~eV.'
        },
        {
          text: 'What is one electronvolt?',
          options: [
            'the charge of one electron',
            'the potential difference that stops an electron',
            'the energy of a photon of frequency 1~Hz',
            'the energy gained by an electron accelerated through a potential difference of 1~V'
          ],
          answer: 'D',
          scheme: 'The energy \\(eV\\) for \\(V\\) = 1~V: \\(1.60 \\times 10^{-19}\\)~J.'
        },
        {
          text: 'What is the work function of a metal?',
          options: [
            'the least energy needed to remove an electron from the surface of the metal',
            'the energy of each photon that falls on the metal',
            'the greatest kinetic energy of the electrons emitted from the metal',
            'the energy needed to remove an electron from deep inside the metal'
          ],
          answer: 'A',
          scheme: 'Electrons from below the surface need more than \\(\\Phi\\).'
        },
        {
          text: 'The work function of calcium is 2.9~eV. What is the threshold frequency of calcium?',
          options: ['\\(1.4 \\times 10^{-15}\\)~Hz', '\\(7.0 \\times 10^{14}\\)~Hz', '\\(1.4 \\times 10^{15}\\)~Hz', '\\(4.4 \\times 10^{33}\\)~Hz'],
          columns: 2,
          answer: 'B',
          scheme: '\\(f_{0} = \\dfrac{\\Phi}{h} = \\dfrac{2.9 \\times (1.60 \\times 10^{-19})}{6.63 \\times 10^{-34}}\\) = \\(7.0 \\times 10^{14}\\)~Hz.'
        },
        'break',
        {
          text: 'A clean zinc plate sits on top of an electroscope. Ultraviolet light makes the leaf fall when the plate is charged negatively, but not when it is charged positively. Why does the leaf not fall when the plate is positive?',
          options: [
            'Ultraviolet photons cannot reach a positive plate.',
            'A positive plate has no free electrons.',
            'Any electrons that are released are attracted back to the plate.',
            'The work function of zinc is zero when it is positive.'
          ],
          answer: 'C',
          scheme: 'Electrons are still freed, but the positive plate pulls them back, so it keeps its charge.'
        },
        {
          text: 'Which observation of the photoelectric effect can the wave theory of light **not** explain?',
          options: [
            'Brighter light gives a larger photoelectric current.',
            'The emitted electrons have a range of kinetic energies.',
            'No electrons are emitted below a certain frequency, however intense the light.',
            'The photoelectric current is larger for a larger metal surface.'
          ],
          answer: 'C',
          scheme: 'A wave delivers energy at any frequency: bright enough light of any color should free electrons.'
        },
        {
          text: 'Light of one frequency above the threshold frequency falls on a metal. The intensity of the light is doubled. What happens to the maximum kinetic energy of the emitted electrons and to the number emitted each second?',
          optionHead: ['Maximum kinetic energy', 'Number emitted each second'],
          options: [
            ['doubled', 'unchanged'],
            ['doubled', 'doubled'],
            ['unchanged', 'unchanged'],
            ['unchanged', 'doubled']
          ],
          answer: 'D',
          scheme: 'Twice as many photons each second, each with the same energy \\(hf\\).'
        },
        {
          text: 'A graph shows the maximum kinetic energy of photoelectrons, in eV, against the frequency of the light. What is the gradient of the line?',
          options: ['\\(4.1 \\times 10^{-15}\\)~eV~s', '\\(6.6 \\times 10^{-34}\\)~eV~s', '\\(1.6 \\times 10^{-19}\\)~eV~s', '\\(2.4 \\times 10^{14}\\)~eV~s'],
          columns: 2,
          answer: 'A',
          scheme: 'Gradient \\(h\\) in eV~s: \\(\\dfrac{6.63 \\times 10^{-34}}{1.60 \\times 10^{-19}}\\) = \\(4.1 \\times 10^{-15}\\)~eV~s.'
        },
        {
          text: 'Metal Q has a larger work function than metal P. The maximum kinetic energy of the photoelectrons is plotted against frequency for each metal. How do the two lines compare?',
          options: [
            'parallel, with the same intercept on the frequency axis',
            'parallel, with Q’s intercept on the frequency axis at a higher frequency',
            'through the same intercept on the frequency axis, with Q’s line steeper',
            'with different gradients and different intercepts'
          ],
          answer: 'B',
          scheme: 'Both gradients are \\(h\\); \\(f_{0} = \\frac{\\Phi}{h}\\) is larger for Q.'
        },
        'break',
        {
          text: 'Ultraviolet light of wavelength 220~nm falls on tungsten, of work function 4.5~eV. What is the maximum kinetic energy of the emitted electrons?',
          options: ['0', '0.56~eV', '1.1~eV', '10~eV'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E = \\frac{1.24 \\times 10^{-6}}{220 \\times 10^{-9}}\\) = 5.64~eV; \\(E_{\\mathrm{max}} = 5.64 - 4.5\\) = 1.1~eV.'
        },
        {
          text: 'The stopping potential for the electrons emitted from a metal is 0.75~V. What is the maximum kinetic energy of the electrons?',
          options: ['\\(1.2 \\times 10^{-19}\\)~J', '\\(2.1 \\times 10^{-19}\\)~J', '0.75~J', '\\(4.7 \\times 10^{18}\\)~J'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E_{\\mathrm{max}} = eV_{\\mathrm{s}} = (1.60 \\times 10^{-19}) \\times 0.75\\) = \\(1.2 \\times 10^{-19}\\)~J.'
        },
        {
          text: 'Light falls on the metal surface of a photocell. Which change increases the stopping potential?',
          options: [
            'moving the lamp closer to the photocell',
            'using a metal surface of larger area',
            'increasing the power of the lamp',
            'using light of a shorter wavelength'
          ],
          answer: 'D',
          scheme: 'Shorter wavelength, higher \\(f\\): more energy for each photon, so a larger \\(E_{\\mathrm{max}} = eV_{\\mathrm{s}}\\).'
        },
        {
          text: 'The work function of a metal is 2.0~eV. What is its threshold wavelength?',
          options: ['620~nm', '310~nm', '1240~nm', '2500~nm'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\lambda_{0} = \\dfrac{hc}{\\Phi} = \\dfrac{1.24 \\times 10^{-6}}{2.0}\\) = \\(6.2 \\times 10^{-7}\\)~m.'
        },
        {
          text: 'Light of frequency \\(f\\) falls on a metal of work function \\(\\Phi\\). The maximum kinetic energy of the electrons is \\(E\\). The frequency is doubled. What is the maximum kinetic energy now?',
          options: ['\\(E\\)', '\\(2E\\)', '\\(2E + \\Phi\\)', '\\(2E - \\Phi\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(2hf - \\Phi = 2(E + \\Phi) - \\Phi = 2E + \\Phi\\).'
        },
        'break',
        {
          text: 'A laser emits light of wavelength 400~nm with a power of 2.0~mW. How many photons does it emit each second?',
          options: ['\\(4.0 \\times 10^{15}\\)', '\\(8.0 \\times 10^{15}\\)', '\\(6.5 \\times 10^{-4}\\)', '\\(2.5 \\times 10^{-16}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(N = \\dfrac{P\\lambda}{hc} = \\dfrac{(2.0 \\times 10^{-3}) \\times (400 \\times 10^{-9})}{(6.63 \\times 10^{-34}) \\times (3.00 \\times 10^{8})}\\) = \\(4.0 \\times 10^{15}\\).'
        },
        {
          text: '\\(3.0 \\times 10^{15}\\) photoelectrons leave a metal surface each second and all reach the collector. What is the photoelectric current?',
          options: ['\\(1.9 \\times 10^{34}\\)~A', '\\(4.8 \\times 10^{-3}\\)~A', '\\(3.0 \\times 10^{-4}\\)~A', '\\(4.8 \\times 10^{-4}\\)~A'],
          columns: 2,
          answer: 'D',
          scheme: '\\(I = Ne = (3.0 \\times 10^{15}) \\times (1.60 \\times 10^{-19})\\) = \\(4.8 \\times 10^{-4}\\)~A.'
        },
        {
          text: 'The maximum kinetic energy of the electrons emitted from a metal is 2.0~eV. What is their greatest speed?',
          options: ['\\(5.9 \\times 10^{5}\\)~m~s^{-1}', '\\(8.4 \\times 10^{5}\\)~m~s^{-1}', '\\(7.0 \\times 10^{11}\\)~m~s^{-1}', '\\(2.1 \\times 10^{15}\\)~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(v = \\sqrt{\\dfrac{2E_{\\mathrm{max}}}{m}} = \\sqrt{\\dfrac{2 \\times 2.0 \\times (1.60 \\times 10^{-19})}{9.11 \\times 10^{-31}}}\\) = \\(8.4 \\times 10^{5}\\)~m~s^{-1}.'
        },
        {
          text: 'Which statement is **not** part of Einstein’s explanation of the photoelectric effect?',
          options: [
            'Each photon gives all its energy to one electron.',
            'An electron can collect energy from several photons before it escapes.',
            'Brighter light of one frequency means more photons each second.',
            'The energy of a photon depends only on its frequency.'
          ],
          answer: 'B',
          scheme: 'One photon, one electron: photons do not team up.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The work function of magnesium is 3.7~eV. A student shines light from three sources, one at a time, on a clean magnesium plate: a red LED of wavelength 650~nm, a blue LED of wavelength 450~nm and a mercury lamp that emits ultraviolet of wavelength 254~nm.',
          body: [
            {
              part: 'Show that the energy of a photon from the mercury lamp is about 4.9~eV.',
              marks: 2, lines: 3,
              scheme: ['\\(E = \\dfrac{hc}{\\lambda} = \\dfrac{(6.63 \\times 10^{-34}) \\times (3.00 \\times 10^{8})}{254 \\times 10^{-9}}\\) = \\(7.83 \\times 10^{-19}\\)~J (1)', '\\(\\dfrac{7.83 \\times 10^{-19}}{1.60 \\times 10^{-19}}\\) = 4.9~eV (1)']
            },
            {
              part: 'Calculate the threshold wavelength of magnesium.',
              marks: 2, lines: 3,
              scheme: ['\\(hf_{0} = \\Phi\\), so \\(\\lambda_{0} = \\dfrac{hc}{\\Phi} = \\dfrac{1.24 \\times 10^{-6}}{3.7}\\) (1); = **\\(3.4 \\times 10^{-7}\\)~m**, 340~nm (1)']
            },
            {
              part: 'State which of the sources release electrons from the plate. Explain your answer.',
              marks: 2, lines: 3,
              scheme: ['Only the mercury lamp (1)', 'Only its wavelength is shorter than 340~nm: only its photons, 4.9~eV, have more energy than 3.7~eV (1)']
            },
            {
              part: 'A student suggests that a very bright red lamp, left on for long enough, would free electrons from the plate. Explain why the student is wrong.',
              marks: 2, lines: 4,
              scheme: ['Each red photon has 1.9~eV, less than the work function, and one photon gives its energy to one electron (1)', 'An electron cannot add up the energy of several photons, so more photons or more time does not help (1)']
            }
          ]
        },
        'break',
        {
          text: 'Before Einstein, light was thought of as a wave that spreads its energy evenly over a surface. Very dim light of intensity \\(5.0 \\times 10^{-4}\\)~W~m^{-2} falls on a cesium surface, of work function 2.1~eV. In the wave model, each electron can collect only the energy falling on the area of one atom, about \\(2.0 \\times 10^{-19}\\)~m^{2}.',
          body: [
            {
              part: 'State what is meant by the threshold frequency of a metal.',
              marks: 1, lines: 2,
              scheme: 'The lowest frequency of light that releases electrons from the metal (1)'
            },
            {
              part: 'Show that, in the wave model, an electron would need about an hour to collect enough energy to escape.',
              marks: 3, lines: 5,
              scheme: ['Power on one atom: \\(P = IA = (5.0 \\times 10^{-4}) \\times (2.0 \\times 10^{-19})\\) = \\(1.0 \\times 10^{-22}\\)~W (1)', '\\(\\Phi = 2.1 \\times (1.60 \\times 10^{-19})\\) = \\(3.4 \\times 10^{-19}\\)~J (1)', '\\(t = \\dfrac{\\Phi}{P} = \\dfrac{3.4 \\times 10^{-19}}{1.0 \\times 10^{-22}}\\) = \\(3.4 \\times 10^{3}\\)~s, about an hour (1)']
            },
            {
              part: 'In the experiment, electrons are emitted less than \\(10^{-9}\\)~s after the light is switched on. Explain this using the photon model.',
              marks: 2, lines: 4,
              scheme: ['The energy arrives in packets: each photon gives all its energy \\(hf\\) to one electron at once (1)', 'Dim light means fewer photons, not smaller ones, so the first electrons leave as soon as the first photons arrive (1)']
            },
            {
              part: 'Explain why the electrons emitted by light of a single frequency leave the surface with a range of kinetic energies, up to a maximum.',
              marks: 2, lines: 4,
              scheme: ['Every electron gets the same energy \\(hf\\), but electrons from below the surface lose energy on the way out (1)', 'Only electrons at the very surface need just \\(\\Phi\\), and leave with the maximum, \\(hf - \\Phi\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student measures the stopping potential \\(V_{\\mathrm{s}}\\) for the electrons emitted from a metal, for light of different frequencies \\(f\\).',
          body: [
            { table: { head: ['\\(f\\) / 10^{14}~Hz', '6.0', '7.0', '8.0', '9.0', '10.0', '11.0'], rows: [['\\(V_{\\mathrm{s}}\\) / V', '0.25', '0.64', '1.08', '1.47', '1.90', '2.30']] } },
            {
              part: 'On the grid, plot the data and draw the line of best fit. Extend the line to the \\(V_{\\mathrm{s}}\\) axis.',
              marks: 2,
              scheme: ['All six points plotted correctly (1)', 'A straight line of best fit, extended to meet the \\(V_{\\mathrm{s}}\\) axis near −2.2~V (1)']
            },
            {
              figure: 'graph', size: [120, 45],
              x: { min: 0, max: 12, major: 2, minor: 4, label: '*f* / 10^{14}~Hz', decimals: 0 },
              y: { min: -3, max: 3, major: 1, minor: 5, label: '*V*_{s} / V', decimals: 0 },
              line: [[0, 0], [12, 0]]
            },
            {
              part: 'Determine a value for the Planck constant from your graph.',
              marks: 2, lines: 3,
              scheme: ['Gradient from a large triangle, \\(\\dfrac{h}{e}\\) = \\(4.1 \\times 10^{-15}\\)~V~s (accept 3.9 to 4.3) (1)', '\\(h = (4.1 \\times 10^{-15}) \\times (1.60 \\times 10^{-19})\\) = **\\(6.6 \\times 10^{-34}\\)~J~s** (1)']
            },
            {
              part: 'Determine the work function of the metal, in eV.',
              marks: 2, lines: 2,
              scheme: ['The intercept on the \\(V_{\\mathrm{s}}\\) axis is \\(-\\dfrac{\\Phi}{e}\\), about −2.2~V (1)', '\\(\\Phi\\) = **2.2~eV** (accept 2.1 to 2.4) (1)']
            },
            {
              part: 'State the threshold frequency of the metal.',
              marks: 1, lines: 1,
              scheme: 'The intercept on the \\(f\\) axis: **\\(5.4 \\times 10^{14}\\)~Hz** (accept 5.2 to 5.6) (1)'
            },
            {
              part: 'The experiment is repeated with a metal of larger work function. State how the line changes.',
              marks: 1, lines: 2,
              scheme: 'Same gradient, moved to the right: a parallel line, with a larger \\(f\\) intercept (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A violet laser of wavelength 405~nm and power 5.0~mW shines on the potassium cathode C of a photocell. The work function of potassium is 2.3~eV. The potential difference between C and the collector A can be varied and reversed.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="73mm" height="48.7mm" viewBox="0 0 90 60"><circle cx="40" cy="22" r="16" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><path d="M33,11 Q24,22 33,33" fill="none" stroke="#1b1b1b" stroke-width="1"/><line x1="46" y1="24" x2="46" y2="44" stroke="#1b1b1b" stroke-width="0.6"/><line x1="33" y1="33" x2="33" y2="54" stroke="#1b1b1b" stroke-width="0.35"/><line x1="33" y1="54" x2="48.5" y2="54" stroke="#1b1b1b" stroke-width="0.35"/><line x1="55.5" y1="54" x2="65" y2="54" stroke="#1b1b1b" stroke-width="0.35"/><line x1="67" y1="54" x2="78" y2="54" stroke="#1b1b1b" stroke-width="0.35"/><line x1="78" y1="54" x2="78" y2="44" stroke="#1b1b1b" stroke-width="0.35"/><line x1="78" y1="44" x2="46" y2="44" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="52" cy="54" r="3.5" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="52" y="55.2" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">μA</text><line x1="65" y1="50" x2="65" y2="58" stroke="#1b1b1b" stroke-width="0.35"/><line x1="67" y1="51.8" x2="67" y2="56.2" stroke="#1b1b1b" stroke-width="0.9"/><line x1="61" y1="59" x2="71" y2="49" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="69.9,51.6 71,49 68.4,50.1" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="80" y1="3" x2="34" y2="14" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="36.3,12.3 34,14 36.8,14.5" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="80" y1="11" x2="34" y2="21" stroke="#1b1b1b" stroke-width="0.3"/><polyline points="36.3,19.4 34,21 36.8,21.5" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="81" y="8" font-size="3.4" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">light</text><text x="19" y="23" font-size="3.6" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text><text x="48.5" y="31" font-size="3.6" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text></svg>' },
            {
              part: 'Calculate the stopping potential.',
              marks: 2, lines: 3,
              scheme: ['\\(E = \\dfrac{hc}{\\lambda} = \\dfrac{1.24 \\times 10^{-6}}{405 \\times 10^{-9}}\\) = 3.06~eV (1)', '\\(E_{\\mathrm{max}} = hf - \\Phi = 3.06 - 2.3\\) = 0.76~eV, so \\(V_{\\mathrm{s}}\\) = **0.76~V** (1)']
            },
            {
              part: 'Explain why the current is zero when A is negative relative to C by more than the stopping potential.',
              marks: 2, lines: 3,
              scheme: ['An electron crossing to A loses kinetic energy \\(eV\\) (1)', 'Above \\(V_{\\mathrm{s}}\\) even the fastest electrons, with \\(E_{\\mathrm{max}} = eV_{\\mathrm{s}}\\), are turned back before reaching A (1)']
            },
            {
              part: 'Calculate the number of photons that reach C each second.',
              marks: 2, lines: 3,
              scheme: ['Energy of a photon \\(3.06 \\times (1.60 \\times 10^{-19})\\) = \\(4.90 \\times 10^{-19}\\)~J (1)', '\\(N = \\dfrac{5.0 \\times 10^{-3}}{4.90 \\times 10^{-19}}\\) = **\\(1.0 \\times 10^{16}\\)** each second (1)']
            },
            {
              part: 'With A positive, every emitted electron reaches A and the current is 0.30~μA. Determine the fraction of the photons that release an electron.',
              marks: 2, lines: 3,
              scheme: ['Electrons each second \\(\\dfrac{I}{e} = \\dfrac{0.30 \\times 10^{-6}}{1.60 \\times 10^{-19}}\\) = \\(1.9 \\times 10^{12}\\) (1)', 'Fraction \\(\\dfrac{1.9 \\times 10^{12}}{1.0 \\times 10^{16}}\\) = **\\(1.8 \\times 10^{-4}\\)** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A photomultiplier detects very dim light. Its first stage is a photocathode with a work function of 1.9~eV.',
          body: [
            {
              part: 'Calculate the longest wavelength that the photomultiplier can detect.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda_{0} = \\dfrac{hc}{\\Phi} = \\dfrac{1.24 \\times 10^{-6}}{1.9}\\) (1); = **\\(6.5 \\times 10^{-7}\\)~m**, 650~nm (1)']
            },
            {
              part: 'Light of wavelength 450~nm falls on the photocathode. Determine the greatest speed of the emitted electrons.',
              marks: 3, lines: 5,
              scheme: ['\\(E = \\dfrac{1.24 \\times 10^{-6}}{450 \\times 10^{-9}}\\) = 2.76~eV; \\(E_{\\mathrm{max}} = 2.76 - 1.9\\) = 0.86~eV (1)', '\\(= 0.86 \\times (1.60 \\times 10^{-19})\\) = \\(1.37 \\times 10^{-19}\\)~J (1)', '\\(E_{\\mathrm{max}} = \\tfrac{1}{2}mv^{2}\\): \\(v = \\sqrt{\\dfrac{2 \\times (1.37 \\times 10^{-19})}{9.11 \\times 10^{-31}}}\\) = **\\(5.5 \\times 10^{5}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'The photomultiplier can detect light so dim that only a few photons arrive each second. Explain why a single photon can release an electron, whatever the intensity of the light.',
              marks: 2, lines: 4,
              scheme: ['The energy of a photon, \\(hf\\), depends only on the frequency, not on the intensity (1)', 'One photon gives all its energy to one electron, and \\(hf\\) is greater than \\(\\Phi\\) (1)']
            },
            {
              part: 'Suggest why the photocathode is made from a metal with a low work function.',
              marks: 1, lines: 2,
              scheme: 'So that photons of lower frequency, such as visible light, can release electrons (1)'
            }
          ]
        },
        'break',
        {
          text: 'A mercury lamp emits light at four wavelengths. The table gives the work functions of four metals.',
          body: [
            { table: { head: ['Wavelength / nm', '254', '365', '436', '546'], rows: [['Photon energy / eV', '4.88', '', '', '2.27']] } },
            { table: { head: ['Metal', 'cesium', 'potassium', 'zinc', 'platinum'], rows: [['Work function / eV', '2.1', '2.3', '4.3', '5.6']] } },
            {
              part: 'Complete the first table.',
              marks: 2, lines: 2,
              scheme: ['365~nm: \\(\\dfrac{1.24 \\times 10^{-6}}{365 \\times 10^{-9}}\\) = 3.40~eV (1)', '436~nm: 2.84~eV (1)']
            },
            {
              part: 'Light from the lamp falls on each metal in turn. State which metals emit electrons, and which wavelengths release them.',
              marks: 3, lines: 4,
              scheme: ['Cesium: all four wavelengths (1)', 'Potassium: 254, 365 and 436~nm, not 546~nm (1)', 'Zinc: 254~nm only; platinum: none (1)']
            },
            {
              part: 'Calculate the stopping potential for the electrons from potassium.',
              marks: 1, lines: 2,
              scheme: 'Set by the most energetic photons: \\(4.88 - 2.3\\) = 2.58~eV, so **2.6~V** (1)'
            },
            {
              part: 'A sheet of glass, which absorbs light of wavelengths shorter than 300~nm, is placed in front of the lamp. State and explain the effect on the emission from zinc and on the stopping potential for potassium.',
              marks: 2, lines: 4,
              scheme: ['Zinc stops emitting: no photon left has more than 4.3~eV (1)', 'Potassium still emits, but the stopping potential falls to \\(3.40 - 2.3\\) = 1.1~V (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student places a lamp with a green filter, which passes light of wavelength 530~nm, at different distances \\(d\\) from a photocell. For each distance the student measures the current \\(I\\) with the collector positive, and the stopping potential \\(V_{\\mathrm{s}}\\).',
          body: [
            { table: { head: ['\\(d\\) / cm', '10', '15', '20', '30'], rows: [['\\(I\\) / nA', '480', '213', '120', '53'], ['\\(V_{\\mathrm{s}}\\) / V', '0.62', '0.62', '0.62', '0.62']] } },
            {
              part: 'State and explain what the data show about the energy of the photons reaching the photocell.',
              marks: 2, lines: 3,
              scheme: ['\\(V_{\\mathrm{s}}\\), and so \\(E_{\\mathrm{max}}\\), is the same at every distance (1)', 'So each photon has the same energy: \\(E_{\\mathrm{max}} = hf - \\Phi\\) depends on frequency, not intensity (1)']
            },
            {
              part: 'Explain why the current falls as the lamp is moved away.',
              marks: 2, lines: 3,
              scheme: ['The intensity falls, so fewer photons reach the cathode each second (1)', 'One photon frees at most one electron, so fewer electrons each second and a smaller current (1)']
            },
            {
              part: 'The green filter is replaced by a blue filter, which passes light of wavelength 450~nm. Determine the new stopping potential.',
              marks: 2, lines: 4,
              scheme: ['Photon energies \\(\\dfrac{1.24 \\times 10^{-6}}{530 \\times 10^{-9}}\\) = 2.34~eV and \\(\\dfrac{1.24 \\times 10^{-6}}{450 \\times 10^{-9}}\\) = 2.76~eV (1)', 'The work function is unchanged, so \\(V_{\\mathrm{s}}\\) rises by 0.42~V, to **1.04~V** (1)']
            },
            {
              part: 'With the blue filter, the light reaching the photocell has the same power as the green light did. Explain whether the current is larger or smaller than with the green filter.',
              marks: 2, lines: 4,
              scheme: ['Each blue photon carries more energy, so the same power means fewer photons each second, \\(\\frac{450}{530}\\) as many (1)', 'Fewer electrons each second, so a smaller current, assuming the same fraction of photons release electrons (1)']
            }
          ]
        },
        'break',
        {
          text: 'This question is about graphs of the photoelectric effect.',
          body: [
            {
              part: 'Sketch a graph of the maximum kinetic energy \\(E_{\\mathrm{max}}\\) of the photoelectrons against the frequency \\(f\\) of the light, for a metal of threshold frequency \\(f_{0}\\). Label \\(f_{0}\\).',
              marks: 2, box: { height: 50 },
              scheme: ['Zero for \\(f\\) below \\(f_{0}\\), no line there (1)', 'A straight line rising from \\(f_{0}\\) on the \\(f\\) axis (1)']
            },
            {
              part: 'On the same axes, draw a line for a metal with a larger work function. Label it Y.',
              marks: 1,
              scheme: 'A parallel line starting at a higher frequency (1)'
            },
            {
              part: 'Explain why the lines for all metals have the same gradient.',
              marks: 2, lines: 3,
              scheme: ['From \\(E_{\\mathrm{max}} = hf - \\Phi\\) the gradient is \\(h\\) (1)', '\\(h\\) is a universal constant, the same for every metal; the metal changes only \\(\\Phi\\) (1)']
            },
            {
              part: 'Light of one frequency above \\(f_{0}\\) falls on the metal. Sketch graphs of \\(E_{\\mathrm{max}}\\) against intensity, and of the photoelectric current against intensity.',
              marks: 2, box: { height: 45 },
              scheme: ['\\(E_{\\mathrm{max}}\\): a horizontal line (1)', 'Current: a straight line through the origin (1)']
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
          text: 'A spacecraft far from Earth has a gold-coated surface of area 2.0~m^{2} facing the Sun. The work function of gold is 5.1~eV. Ultraviolet sunlight at 1 AU includes a strong line of wavelength 121.6~nm, which brings \\(6.0 \\times 10^{-3}\\)~W~m^{-2} to the surface. About 1 in 50 of these photons releases an electron.',
          body: [
            {
              part: 'Explain why the spacecraft becomes positively charged in sunlight.',
              marks: 2, lines: 3,
              scheme: ['Ultraviolet photons release photoelectrons from the gold, and they escape into space (1)', 'The spacecraft loses negative charge, so it is left positive (1)']
            },
            {
              part: 'The charge on the spacecraft stops growing when it reaches a certain potential. Explain why, and estimate this potential.',
              marks: 3, lines: 5,
              scheme: ['A positive spacecraft attracts the electrons back: an electron must do work \\(eV\\) to escape, so when even the fastest are pulled back, no further charge is lost (1)', '\\(E = \\dfrac{1.24 \\times 10^{-6}}{121.6 \\times 10^{-9}}\\) = 10.2~eV; \\(E_{\\mathrm{max}} = 10.2 - 5.1\\) = 5.1~eV (1)', 'So about **+5~V** (1)']
            },
            {
              part: 'Determine the current of photoelectrons leaving the surface while the spacecraft is still uncharged.',
              marks: 3, lines: 5,
              scheme: ['Power \\((6.0 \\times 10^{-3}) \\times 2.0\\) = 0.012~W; photons each second \\(\\dfrac{0.012}{10.2 \\times (1.60 \\times 10^{-19})}\\) = \\(7.4 \\times 10^{15}\\) (1)', 'Electrons each second \\(\\dfrac{7.4 \\times 10^{15}}{50}\\) = \\(1.5 \\times 10^{14}\\) (1)', '\\(I = Ne\\) = **\\(2.4 \\times 10^{-5}\\)~A** (1)']
            },
            {
              part: 'Visible sunlight brings far more power to the surface than this ultraviolet line. Explain why it does not release electrons from the gold.',
              marks: 1, lines: 2,
              scheme: 'Visible photons have at most about 3~eV, less than 5.1~eV: power does not matter, only the energy of each photon (1)'
            }
          ]
        },
        'break',
        {
          text: 'In a test of Einstein’s equation, a student measures the stopping potential for a metal at two wavelengths only. With light of 300~nm the stopping potential is 1.65~V, and with light of 400~nm it is 0.62~V. Each reading has an uncertainty of ±0.02~V.',
          body: [
            {
              part: 'Determine, from these two results, a value for the Planck constant and the work function of the metal in eV.',
              marks: 4, lines: 7,
              scheme: ['\\(eV_{\\mathrm{s}} = hf - \\Phi\\) for each; subtracting, \\(e(V_{1} - V_{2}) = h(f_{1} - f_{2})\\) (1)', '\\(f_{1} - f_{2} = \\dfrac{c}{\\lambda_{1}} - \\dfrac{c}{\\lambda_{2}} = (1.00 \\times 10^{15}) - (7.50 \\times 10^{14})\\) = \\(2.5 \\times 10^{14}\\)~Hz (1)', '\\(h = \\dfrac{(1.60 \\times 10^{-19}) \\times 1.03}{2.5 \\times 10^{14}}\\) = **\\(6.6 \\times 10^{-34}\\)~J~s** (1)', '\\(\\Phi = hf_{1} - eV_{1} = (6.59 \\times 10^{-19}) - (2.64 \\times 10^{-19})\\) = \\(3.95 \\times 10^{-19}\\)~J = **2.5~eV** (1)']
            },
            {
              part: 'Determine the greatest value of the Planck constant that is consistent with the uncertainties in the readings.',
              marks: 2, lines: 4,
              scheme: ['The largest difference in readings is \\(1.67 - 0.60\\) = 1.07~V (1)', '\\(h = \\dfrac{(1.60 \\times 10^{-19}) \\times 1.07}{2.5 \\times 10^{14}}\\) = **\\(6.8 \\times 10^{-34}\\)~J~s**, so \\(h\\) is uncertain by about 4% (1)']
            },
            {
              part: 'Near the stopping potential the current becomes too small to detect before it reaches zero, so each stopping potential is read about 0.05~V too low. State and explain the effect on the values of \\(h\\) and \\(\\Phi\\).',
              marks: 3, lines: 6,
              scheme: ['\\(h\\) depends only on the difference \\(V_{1} - V_{2}\\), which is unchanged, so \\(h\\) is unaffected (1)', '\\(\\Phi = hf - eV_{\\mathrm{s}}\\): a value of \\(V_{\\mathrm{s}}\\) that is too low gives a value of \\(\\Phi\\) that is too high (1)', 'By 0.05~eV: a systematic error moves the line on the graph but does not change its gradient (1)']
            }
          ]
        }
      ]
    }
  ]
});
