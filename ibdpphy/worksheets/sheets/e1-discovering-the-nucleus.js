// E.1 deck slides 3–19 (Part 1): changing models of the atom, the plum pudding model, the Geiger–Marsden–Rutherford
// experiment and what its results show, the nuclear model, neutrons and the strong force, the particles in an atom,
// nucleon and proton numbers, nuclide notation, isotopes and ions, the sizes of the atom and the nucleus, and why
// models change. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Discovering the nucleus',
  file: 'E.1 - Discovering the Nucleus',
  footer: 'Discovering the Nucleus, DP Physics: Practice',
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
          text: 'Which describes the plum pudding model of the atom?',
          options: [
            'A tiny positive nucleus with electrons orbiting it',
            'Negative electrons embedded in a sphere of positive charge',
            'Positive protons embedded in a sphere of negative charge',
            'A solid sphere that cannot be divided'
          ],
          answer: 'B',
          scheme: 'Thomson spread the positive charge through the whole atom, with the electrons in it.'
        },
        {
          text: 'In the Geiger–Marsden–Rutherford experiment, most alpha particles passed straight through the gold foil. What did this show?',
          options: [
            'The atom is mostly empty space.',
            'The nucleus is positively charged.',
            'The alpha particles have no charge.',
            'The gold atoms are spread far apart in the foil.'
          ],
          answer: 'A',
          scheme: 'Nothing in most of the atom pushes an alpha particle off course.'
        },
        {
          text: 'A very small number of alpha particles were scattered back toward the source. What did this show?',
          options: [
            'Electrons are much lighter than alpha particles.',
            'Gold atoms contain neutrons.',
            'The positive charge and most of the mass are concentrated in a tiny volume.',
            'The alpha particles collided with each other.'
          ],
          answer: 'C',
          scheme: 'Turning a fast, heavy alpha particle round needs a large force from a small, massive, positive center.'
        },
        'break',
        {
          text: 'Why was the scattering experiment carried out in an evacuated chamber?',
          options: [
            'So that the gold foil did not oxidize',
            'So that the alpha particles were not stopped by air',
            'So that the alpha particles moved in straight lines under gravity',
            'So that the detector could see the flashes in the dark'
          ],
          answer: 'B',
          scheme: 'Alpha particles are stopped by a few centimeters of air.'
        },
        {
          text: 'Why was the gold foil made extremely thin?',
          options: [
            'So that the alpha particles were not absorbed by the electrons',
            'So that the foil was not heated by the alpha particles',
            'So that each alpha particle was unlikely to be deflected more than once',
            'So that the foil had no overall charge'
          ],
          answer: 'C',
          scheme: 'A thin foil means few nuclei in the path, so a large deflection comes from a single encounter.'
        },
        {
          text: 'Which statement compares the plum pudding model with the nuclear model correctly?',
          options: [
            'Both models contain electrons and are neutral overall.',
            'Both models have the mass concentrated at the center.',
            'Only the plum pudding model contains positive charge.',
            'Only the nuclear model is neutral overall.'
          ],
          answer: 'A',
          scheme: 'The models differ in where the positive charge and the mass are, not in the electrons or overall charge.'
        },
        {
          text: 'Which row gives the charge and the approximate mass of a neutron?',
          optionHead: ['Charge', 'Mass'],
          options: [['\\(+e\\)', '1~u'], ['0', '0.0005~u'], ['\\(-e\\)', '1~u'], ['0', '1~u']],
          answer: 'D',
          scheme: 'The neutron is neutral with a mass of about 1~u, slightly more than the proton.'
        },
        {
          text: 'How many neutrons are there in a nucleus of \\({}^{238}_{92}\\mathrm{U}\\)?',
          options: ['92', '146', '238', '330'],
          columns: 2,
          answer: 'B',
          scheme: '\\(N = A - Z = 238 - 92\\) = 146.'
        },
        'break',
        {
          text: 'A nucleus contains 17 protons and 18 neutrons. Which is the correct nuclide notation? (X is the chemical symbol.)',
          options: ['\\({}^{17}_{18}\\mathrm{X}\\)', '\\({}^{35}_{18}\\mathrm{X}\\)', '\\({}^{18}_{17}\\mathrm{X}\\)', '\\({}^{35}_{17}\\mathrm{X}\\)'],
          columns: 2,
          answer: 'D',
          scheme: '\\(A = 17 + 18\\) = 35 on top, \\(Z\\) = 17 below.'
        },
        {
          text: 'Which pair are isotopes of the same element?',
          options: [
            '\\({}^{14}_{6}\\mathrm{C}\\) and \\({}^{14}_{7}\\mathrm{N}\\)',
            '\\({}^{40}_{18}\\mathrm{Ar}\\) and \\({}^{40}_{20}\\mathrm{Ca}\\)',
            '\\({}^{16}_{8}\\mathrm{O}\\) and \\({}^{18}_{8}\\mathrm{O}\\)',
            '\\({}^{3}_{1}\\mathrm{H}\\) and \\({}^{3}_{2}\\mathrm{He}\\)'
          ],
          columns: 2,
          answer: 'C',
          scheme: 'Same proton number, different nucleon numbers.'
        },
        {
          text: 'How many electrons does the ion \\({}^{27}_{13}\\mathrm{Al}^{3+}\\) have?',
          options: ['10', '13', '14', '16'],
          columns: 2,
          answer: 'A',
          scheme: 'The neutral atom has 13 electrons; the 3+ ion has lost 3, leaving 10.'
        },
        {
          text: 'Two nuclides, \\({}^{40}_{19}\\mathrm{K}\\) and \\({}^{40}_{20}\\mathrm{Ca}\\), have the same',
          options: ['number of protons.', 'number of neutrons.', 'number of nucleons.', 'chemical properties.'],
          columns: 2,
          answer: 'C',
          scheme: 'Both have \\(A\\) = 40; they are different elements.'
        },
        {
          text: 'How is an alpha particle written in nuclide notation?',
          options: ['\\({}^{2}_{4}\\mathrm{He}\\)', '\\({}^{4}_{2}\\mathrm{He}\\)', '\\({}^{4}_{4}\\mathrm{He}\\)', '\\({}^{0}_{2}\\mathrm{He}\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'A helium-4 nucleus: 2 protons and 2 neutrons, so \\(A\\) = 4 and \\(Z\\) = 2.'
        },
        'break',
        {
          text: 'What is the approximate ratio \\(\\dfrac{\\text{diameter of an atom}}{\\text{diameter of its nucleus}}\\)?',
          options: ['\\(10^{5}\\)', '\\(10^{2}\\)', '\\(10^{10}\\)', '\\(10^{15}\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\dfrac{10^{-10}}{10^{-15}} = 10^{5}\\).'
        },
        {
          text: 'About what fraction of the volume of an atom does its nucleus fill?',
          options: ['\\(10^{-5}\\)', '\\(10^{-10}\\)', '\\(10^{-15}\\)', '\\(10^{-25}\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'Volume goes as radius cubed: \\((10^{-5})^{3} = 10^{-15}\\).'
        },
        {
          text: 'What is the approximate mass of a nucleus of \\({}^{40}_{20}\\mathrm{Ca}\\)?',
          options: ['\\(3.3 \\times 10^{-26}\\)~kg', '\\(4.0 \\times 10^{-26}\\)~kg', '\\(6.6 \\times 10^{-27}\\)~kg', '\\(6.6 \\times 10^{-26}\\)~kg'],
          columns: 2,
          answer: 'D',
          scheme: '\\(m \\approx 40 \\times (1.661 \\times 10^{-27})\\) = \\(6.6 \\times 10^{-26}\\)~kg.'
        },
        {
          text: 'Two protons in a nucleus repel each other. What holds the nucleus together?',
          options: [
            'the gravitational attraction between the nucleons',
            'the electric attraction between the protons and the electrons',
            'the electric attraction between the protons and the neutrons',
            'the strong nuclear force between the nucleons'
          ],
          answer: 'D',
          scheme: 'An attraction much stronger than the electric force over very short distances.'
        },
        {
          text: 'The neutron was discovered about twenty years after the nucleus. What made it hard to detect?',
          options: [
            'It has no charge, so it leaves no trail of ions.',
            'It is much lighter than a proton.',
            'It decays as soon as it leaves the nucleus.',
            'It is found only in heavy nuclei.'
          ],
          answer: 'A',
          scheme: 'Detectors of the time relied on the ions a charged particle leaves behind.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'In 1904 J. J. Thomson proposed the plum pudding model of the atom.',
          body: [
            {
              part: 'Describe the plum pudding model.',
              marks: 2, lines: 3,
              scheme: ['A sphere of positive charge, with the mass spread through it (1)', 'Negative electrons embedded in the sphere; no nucleus (1)']
            },
            {
              part: 'Thomson had shown that every atom contains electrons. Explain why the model also needed positive charge.',
              marks: 2, lines: 3,
              scheme: ['Atoms are neutral overall (1)', 'So positive charge equal to that of the electrons must be present (1)']
            },
            {
              part: 'Alpha particles are fired at a thin gold foil. Outline what the plum pudding model predicts for their paths, and why.',
              marks: 2, lines: 4,
              scheme: ['All pass through with only very small deflections (1)', 'The charge and mass are spread thinly, so nothing is concentrated enough to exert a large force on a fast, heavy alpha particle (1)']
            },
            {
              part: 'About 1 in 8000 alpha particles were scattered through more than 90°. Explain why so small a number was enough to reject the plum pudding model.',
              marks: 2, lines: 4,
              scheme: ['The model does not just make large deflections rare: it makes them impossible (1)', 'A model is refuted when a result it forbids is observed, however rarely (1)']
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows the apparatus for the Geiger–Marsden–Rutherford experiment, seen from above.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="122mm" height="64.5mm" viewBox="0 0 140 74"><circle cx="70" cy="37" r="32" fill="none" stroke="#1b1b1b" stroke-width="0.45"/><circle cx="70" cy="37" r="25" fill="none" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><rect x="42" y="31" width="12" height="12" fill="#c9ced3" stroke="#1b1b1b" stroke-width="0.3"/><rect x="44" y="36" width="10" height="2" fill="#ffffff"/><circle cx="45.2" cy="37" r="1" fill="#1b1b1b"/><line x1="54" y1="37" x2="69.4" y2="37" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="61.6,35.6 64,37 61.6,38.4" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><line x1="70" y1="30" x2="70" y2="44" stroke="#1b1b1b" stroke-width="0.9"/><line x1="70" y1="37" x2="95" y2="37" stroke="#1b1b1b" stroke-width="0.2" stroke-dasharray="1 1"/><line x1="70" y1="37" x2="89.2" y2="21" stroke="#1b1b1b" stroke-width="0.2" stroke-dasharray="1 1"/><g transform="translate(89.2 21) rotate(-39.8)"><rect x="0" y="-3" width="2" height="6" fill="#1b1b1b"/><rect x="2" y="-1.6" width="9" height="3.2" fill="#ffffff" stroke="#1b1b1b" stroke-width="0.3"/></g><path d="M82,37 A12,12 0 0,0 79.2,29.3" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="83.5" y="33.5" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">θ</text><line x1="48" y1="31" x2="32" y2="18" stroke="#1b1b1b" stroke-width="0.2"/><text x="2" y="16" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">alpha source in</text><text x="2" y="20" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">a lead block</text><text x="72" y="48" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">gold foil</text><line x1="97" y1="15" x2="108" y2="9" stroke="#1b1b1b" stroke-width="0.2"/><text x="109" y="7" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">screen and</text><text x="109" y="11" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">microscope</text><line x1="97" y1="51" x2="108" y2="58" stroke="#1b1b1b" stroke-width="0.2"/><text x="109" y="60" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">vacuum</text><text x="109" y="64" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">chamber</text></svg>' },
            {
              part: 'State one reason why alpha particles were a suitable choice for probing the inside of an atom.',
              marks: 1, lines: 1,
              scheme: 'They are positive, so positive charge in the atom pushes on them; or they are fast and heavy, so only a large force deflects them (1)'
            },
            {
              part: 'The screen and microscope can be moved round the foil to any angle \\(\\theta\\). Explain why it was important to look at large angles, even close to 180°.',
              marks: 2, lines: 3,
              scheme: ['The plum pudding model predicted none there, so any found there would test it (1)', 'The few found there were the evidence for a nucleus (1)']
            },
            {
              part: 'In the space below, N is a gold nucleus. Sketch the paths of three alpha particles approaching from the left: one passing far from N, one passing close to N and one heading straight at N.',
              marks: 3, lines: 0,
              scheme: ['Far: straight through, or almost undeflected (1)', 'Close: a smooth curve bending away from N (1)', 'Head-on: slows, stops and returns along its path (1)']
            },
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="150mm" height="30mm" viewBox="0 0 150 30"><rect x="0.3" y="0.3" width="149.4" height="29.4" fill="none" stroke="#9aa1a8" stroke-width="0.3"/><circle cx="90" cy="15" r="2.2" fill="#1b1b1b"/><text x="94" y="13" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">N</text></svg>' },
            {
              part: 'Explain why only a very small fraction of the alpha particles were turned back.',
              marks: 2, lines: 2,
              scheme: ['Only an alpha particle that comes very close to a nucleus is turned back (1)', 'The nucleus is tiny compared with the atom, so few come that close (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table shows the number of alpha particles counted each minute at different scattering angles \\(\\theta\\) in an alpha scattering experiment.',
          body: [
            { table: { head: ['\\(\\theta\\) / °', '10', '20', '45', '90', '150'], rows: [['Count per minute', '30~000', '1900', '81', '7', '2']] } },
            {
              part: 'Describe how the count varies with the scattering angle.',
              marks: 1, lines: 2,
              scheme: 'The count falls steeply as the angle increases, but is not zero even at 150° (1)'
            },
            {
              part: 'Explain what the large counts at small angles show about the atom.',
              marks: 2, lines: 3,
              scheme: ['Most alpha particles pass through with little or no deflection (1)', 'So most of the atom is empty space, with nothing to push them off course (1)']
            },
            {
              part: 'Explain what the small but non-zero count at 150° shows about the nucleus.',
              marks: 3, lines: 5,
              scheme: ['A large deflection needs a large repulsive force, so the nucleus is positive (1)', 'Turning back a heavy, fast alpha particle needs a center much more massive than it: the mass is concentrated (1)', 'The count is tiny, so the target is very small (1)']
            },
            {
              part: 'Suggest why the counts at large angles had to be taken over a much longer time than those at small angles.',
              marks: 2, lines: 3,
              scheme: ['The counts are very small, and they vary randomly from minute to minute (1)', 'Counting for longer gives more counts and a smaller fractional uncertainty (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'This question is about nuclide notation.',
          body: [
            {
              part: 'State what is meant by the nucleon number \\(A\\) and the proton number \\(Z\\) of a nucleus.',
              marks: 2, lines: 3,
              scheme: ['\\(A\\): the number of protons plus neutrons in the nucleus (1)', '\\(Z\\): the number of protons in the nucleus (1)']
            },
            {
              part: 'Complete the table.',
              marks: 4, lines: 0,
              scheme: ['Be: 4, 5, 4 (1)', 'Ca: 20, 20, 18 (1)', 'I: 53, 74, 54 (1)', '\\({}^{37}_{17}\\mathrm{Cl}\\) (1)']
            },
            { table: { head: ['Atom or ion', 'Protons', 'Neutrons', 'Electrons'], rows: [['\\({}^{9}_{4}\\mathrm{Be}\\)', '', '', ''], ['\\({}^{40}_{20}\\mathrm{Ca}^{2+}\\)', '', '', ''], ['\\({}^{127}_{53}\\mathrm{I}^{-}\\)', '', '', ''], ['', '17', '20', '17']] } },
            { p: 'Chlorine, Cl, also has a nuclide with 18 neutrons.' },
            {
              part: 'Explain why the two chlorine nuclides are called isotopes, and why they have the same chemical properties.',
              marks: 2, lines: 4,
              scheme: ['Same proton number, different numbers of neutrons (and so different nucleon numbers) (1)', 'Same number of electrons in the neutral atom, which decides how it reacts (1)']
            },
            {
              part: 'Explain why the proton number, and not the nucleon number, decides which element an atom is.',
              marks: 2, lines: 3,
              scheme: ['\\(Z\\) sets the charge of the nucleus (1)', 'So it sets how many electrons the neutral atom holds, and so its chemistry (1)']
            }
          ]
        },
        'break',
        {
          text: 'An atom of copper has the nuclide \\({}^{63}_{29}\\mathrm{Cu}\\).',
          body: [
            {
              part: 'Calculate the charge on the copper nucleus.',
              marks: 2, lines: 3,
              scheme: ['\\(Q = Ze\\) (1); \\(Q = 29 \\times (1.60 \\times 10^{-19})\\) = **\\(4.6 \\times 10^{-18}\\)~C** (1)']
            },
            {
              part: 'Estimate the mass of the copper nucleus in kg.',
              marks: 2, lines: 3,
              scheme: ['Each nucleon has a mass of about 1~u, so \\(m \\approx 63\\)~u (1)', '\\(m = 63 \\times (1.661 \\times 10^{-27})\\) = **\\(1.0 \\times 10^{-25}\\)~kg** (1)']
            },
            {
              part: 'Calculate the total mass of the electrons in a neutral copper atom, and express it as a percentage of the mass of the nucleus.',
              marks: 3, lines: 4,
              scheme: ['29 electrons: \\(29 \\times (9.110 \\times 10^{-31})\\) = \\(2.6 \\times 10^{-29}\\)~kg (1)', '\\(\\dfrac{2.6 \\times 10^{-29}}{1.05 \\times 10^{-25}} \\times 100\\) (1); = **0.025%** (1). Allow ecf.']
            },
            {
              part: 'Use your answer to (c) to explain why the nuclear model places almost all the mass of an atom in the nucleus.',
              marks: 1, lines: 2,
              scheme: 'The electrons carry only about 0.03% of the mass, so the rest, over 99.9%, is in the nucleus (1)'
            }
          ]
        },
        'break',
        {
          text: 'A museum display models an atom at a larger scale. The nucleus is a bead of diameter 2.0~mm. Take the radius of an atom as \\(10^{-10}\\)~m and the radius of a nucleus as \\(10^{-15}\\)~m.',
          body: [
            {
              part: 'Determine the diameter of the model atom.',
              marks: 2, lines: 3,
              scheme: ['Ratio of radii \\(\\dfrac{10^{-10}}{10^{-15}} = 10^{5}\\) (1)', '\\(2.0 \\times 10^{5}\\)~mm = **200~m** (1)']
            },
            {
              part: 'Suggest why a model at this scale is not practical for showing the electrons.',
              marks: 1, lines: 2,
              scheme: 'The electrons would be about 100~m from the bead, too far away to see together with it (1)'
            },
            {
              part: 'Show that the nucleus fills about \\(10^{-15}\\) of the volume of the atom.',
              marks: 2, lines: 3,
              scheme: ['Volume is proportional to radius cubed (1)', '\\(\\left(\\dfrac{10^{-15}}{10^{-10}}\\right)^{3} = (10^{-5})^{3} = 10^{-15}\\) (1)']
            },
            {
              part: 'Explain why the matter in a nucleus is far denser than ordinary matter such as a block of metal.',
              marks: 2, lines: 4,
              scheme: ['Almost all the mass of each atom is in its nucleus (1)', 'That mass fills only about \\(10^{-15}\\) of the volume, so the density of the nucleus is about \\(10^{15}\\) times that of the atom (1)']
            },
            {
              part: 'You press on a table but your hand does not pass through it, even though both are mostly empty space. Suggest why.',
              marks: 1, lines: 2,
              scheme: 'The electrons on the outside of the atoms in your hand repel those of the atoms in the table (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'After Rutherford proposed the nuclear model, two problems remained. One was the mass: a helium nucleus has a charge of \\(+2e\\) but a mass of about 4~u.',
          body: [
            {
              part: 'Explain why the mass of the helium nucleus showed that it must contain particles other than protons.',
              marks: 2, lines: 3,
              scheme: ['A charge of \\(+2e\\) means 2 protons, with a mass of only about 2~u (1)', 'The other 2~u must come from neutral particles, neutrons (1)']
            },
            {
              part: 'The other problem was the charge. State and explain why the protons in a nucleus would be expected to fly apart.',
              marks: 2, lines: 3,
              scheme: ['Protons are all positive, so they repel each other electrically (1)', 'They are very close together, so the repulsion is very large (1)']
            },
            {
              part: 'Outline why gravity cannot hold the nucleus together, and state what does.',
              marks: 2, lines: 3,
              scheme: ['Gravity between nucleons is far weaker than the electric repulsion, by a factor of about \\(10^{36}\\) (1)', 'The strong nuclear force: an attraction between nucleons, stronger than the electric force over very short distances (1)']
            }
          ]
        },
        'break',
        {
          text: 'Models of the atom have changed several times since 1897.',
          body: [
            {
              part: 'The table lists three models. Complete it with the evidence that led to each model.',
              marks: 2, lines: 0,
              scheme: ['Plum pudding: the discovery of the electron, a particle found in every atom (1)', 'Nuclear: alpha particles scattered through large angles by thin gold foil (1)']
            },
            { table: { head: ['Model', 'Year', 'Evidence that led to it'], rows: [['Indivisible solid spheres', 'before 1897', 'elements combine in fixed proportions'], ['Plum pudding', '1904', ''], ['Nuclear', '1911', '']] } },
            {
              part: 'Explain how the nuclear model kept what still worked in the plum pudding model and changed only what the evidence demanded.',
              marks: 2, lines: 4,
              scheme: ['It kept the electrons and a neutral atom (1)', 'It moved the positive charge and the mass into a tiny nucleus at the center (1)']
            },
            {
              part: 'A student says that the scattering experiment proved the nuclear model is correct. Discuss this statement.',
              marks: 2, lines: 4,
              scheme: ['The experiment disproved the plum pudding model and supports the nuclear model (1)', 'No model is proved: it is accepted while it explains all the evidence, and may be changed by new evidence (the Bohr model, the electron cloud) (1)']
            },
            {
              part: 'State one reason why results such as those of Geiger and Marsden are published and peer reviewed.',
              marks: 1, lines: 2,
              scheme: 'So that other scientists can check the method and results, and repeat the experiment (1)'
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
          text: 'In a scattering experiment, alpha particles are fired at a gold foil of thickness \\(4.0 \\times 10^{-7}\\)~m. The gold atoms touch each other, and each takes up a cube of side \\(2.6 \\times 10^{-10}\\)~m. Assume that an alpha particle is turned back if, and only if, its path passes within \\(4.0 \\times 10^{-14}\\)~m of the center of a gold nucleus.',
          body: [
            {
              part: 'Show that the foil is about 1500 atoms thick.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{4.0 \\times 10^{-7}}{2.6 \\times 10^{-10}}\\) = 1540, about 1500 (1)'
            },
            {
              part: 'An alpha particle crosses one layer of atoms. Show that the chance that it passes within \\(4.0 \\times 10^{-14}\\)~m of a nucleus in that layer is about \\(7 \\times 10^{-8}\\).',
              marks: 2, lines: 3,
              scheme: ['Each atom presents a face of area \\((2.6 \\times 10^{-10})^{2}\\) = \\(6.8 \\times 10^{-20}\\)~m^{2}, with a target of area \\(\\pi (4.0 \\times 10^{-14})^{2}\\) = \\(5.0 \\times 10^{-27}\\)~m^{2} (1)', 'Chance \\(= \\dfrac{5.0 \\times 10^{-27}}{6.8 \\times 10^{-20}}\\) = \\(7.4 \\times 10^{-8}\\) (1)']
            },
            {
              part: 'Estimate the fraction of the alpha particles that are turned back by the foil, and compare it with the 1 in 8000 observed by Geiger and Marsden.',
              marks: 3, lines: 3,
              scheme: ['The chances for each layer add, as long as they are small: \\(1540 \\times (7.4 \\times 10^{-8})\\) (1)', '= \\(1.1 \\times 10^{-4}\\), about 1 in 9000 (1)', 'Close to the observed 1 in 8000: the model of a tiny target in each atom fits (1). Allow ecf.']
            },
            {
              part: 'The target radius of \\(4.0 \\times 10^{-14}\\)~m is larger than the radius of a gold nucleus. Explain how an alpha particle can be turned back without reaching the nucleus.',
              marks: 2, lines: 2,
              scheme: ['The repulsion acts at a distance: it grows steadily as the alpha particle approaches (1)', 'It can stop and reverse an alpha particle while it is still outside the nucleus (1)']
            },
            {
              part: 'Explain why the estimate in (c) would fail for a foil 100 times thicker.',
              marks: 2, lines: 3,
              scheme: ['The fraction would approach 1 and the chances could no longer simply be added (1)', 'Alpha particles would be deflected many times on the way through, and many would be stopped in the foil, so large deflections no longer come from single encounters (1)']
            }
          ]
        },
        'break',
        {
          text: 'Naturally occurring chlorine is a mixture of two isotopes, \\({}^{35}_{17}\\mathrm{Cl}\\) and \\({}^{37}_{17}\\mathrm{Cl}\\). A large sample of chlorine atoms has an average mass of 35.5~u. Take the mass of each atom as equal to its nucleon number in u.',
          body: [
            {
              part: 'Determine the percentage of the atoms that are chlorine-35.',
              marks: 3, lines: 5,
              scheme: ['Let a fraction \\(x\\) be chlorine-35: \\(35x + 37(1 - x) = 35.5\\) (1)', '\\(37 - 2x = 35.5\\), so \\(x = 0.75\\) (1)', '**75%** (1)']
            },
            {
              part: 'Suggest why the average mass of chlorine atoms could not be found from the charge on their nuclei.',
              marks: 1, lines: 2,
              scheme: 'Both isotopes have the same charge, \\(17e\\): the charge does not depend on the number of neutrons (1)'
            },
            {
              part: 'A gold atom has a radius of \\(1.44 \\times 10^{-10}\\)~m and its nucleus a radius of \\(7.0 \\times 10^{-15}\\)~m. Estimate how many times greater the density of the gold nucleus is than the density of gold metal. State the assumptions you make.',
              marks: 3, lines: 6,
              scheme: ['Assume all the mass of each atom is in its nucleus, and the atoms fill all of the metal (1)', 'Ratio of volumes \\(\\left(\\dfrac{1.44 \\times 10^{-10}}{7.0 \\times 10^{-15}}\\right)^{3}\\) = \\(8.7 \\times 10^{12}\\) (1)', 'The same mass in a volume \\(8.7 \\times 10^{12}\\) times smaller, so the nucleus is about **\\(10^{13}\\) times** as dense (1)']
            }
          ]
        }
      ]
    }
  ]
});
