// E.3 deck slides 3–26 (Parts 1 and 2): isotopes, the strong nuclear force, mass defect and E = mc², binding energy
// and the binding energy per nucleon curve, the energy released in a decay, random and spontaneous decay, alpha,
// beta-minus, beta-plus and gamma decay, neutrinos and antineutrinos, decay equations, and penetration and ionization.
// Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Binding energy and radioactive decay',
  file: 'E.3 - Binding Energy and Radioactive Decay',
  footer: 'Binding Energy and Radioactive Decay, DP Physics: Practice',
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
          text: 'Which pair of nuclides are isotopes of the same element?',
          options: [
            '\\({}^{14}_{6}\\mathrm{C}\\) and \\({}^{14}_{7}\\mathrm{N}\\)',
            '\\({}^{12}_{6}\\mathrm{C}\\) and \\({}^{13}_{6}\\mathrm{C}\\)',
            '\\({}^{40}_{18}\\mathrm{Ar}\\) and \\({}^{40}_{20}\\mathrm{Ca}\\)',
            '\\({}^{3}_{1}\\mathrm{H}\\) and \\({}^{3}_{2}\\mathrm{He}\\)'
          ],
          columns: 2,
          answer: 'B',
          scheme: 'Same proton number, different nucleon numbers.'
        },
        {
          text: 'How many neutrons are in a nucleus of \\({}^{59}_{27}\\mathrm{Co}\\)?',
          options: ['27', '32', '59', '86'],
          columns: 2,
          answer: 'B',
          scheme: '\\(A - Z = 59 - 27\\) = 32.'
        },
        {
          text: 'A neutron has no charge. What keeps a neutron inside a nucleus?',
          options: [
            'the strong nuclear force from the nucleons next to it',
            'the electric attraction of the protons',
            'the gravitational attraction of the other nucleons',
            'the electric attraction of the electrons around the nucleus'
          ],
          answer: 'A',
          scheme: 'The strong force attracts neutrons and protons alike; gravity is far too weak.'
        },
        {
          text: 'Which statement about the mass of a stable nucleus is correct?',
          options: [
            'It equals the total mass of its separate protons and neutrons.',
            'It is less than the total mass of its separate protons and neutrons.',
            'It is greater than the total mass of its separate protons and neutrons.',
            'It equals the mass of its protons only.'
          ],
          answer: 'B',
          scheme: 'The difference is the mass defect.'
        },
        'break',
        {
          text: 'The mass defect of a nucleus is 0.0500~u. What is its binding energy?',
          options: ['0.0537~MeV', '4.66~MeV', '46.6~MeV', '18~600~MeV'],
          columns: 2,
          answer: 'C',
          scheme: '\\(0.0500 \\times 931.5\\) = 46.6~MeV.'
        },
        {
          text: 'What is the energy equivalent of a mass of 1.0~g?',
          options: ['\\(3.0 \\times 10^{5}\\)~J', '\\(9.0 \\times 10^{10}\\)~J', '\\(9.0 \\times 10^{13}\\)~J', '\\(9.0 \\times 10^{16}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E = mc^{2} = (1.0 \\times 10^{-3}) \\times (3.00 \\times 10^{8})^{2}\\) = \\(9.0 \\times 10^{13}\\)~J.'
        },
        {
          text: 'What is the binding energy of a nucleus?',
          options: [
            'the energy needed to remove one nucleon from the nucleus',
            'the energy needed to separate the nucleus completely into its nucleons',
            'the kinetic energy of the nucleons in the nucleus',
            'the energy released when the nucleus decays'
          ],
          answer: 'B',
          scheme: 'It also equals the energy released when the nucleus forms from separate nucleons.'
        },
        {
          text: 'The table gives the binding energy of four nuclides. Which nuclide is the most stable?',
          optionHead: ['Nuclide', 'Binding energy / MeV'],
          options: [
            ['\\({}^{4}_{2}\\mathrm{He}\\)', '28.3'],
            ['\\({}^{7}_{3}\\mathrm{Li}\\)', '39.2'],
            ['\\({}^{16}_{8}\\mathrm{O}\\)', '128'],
            ['\\({}^{238}_{92}\\mathrm{U}\\)', '1800']
          ],
          answer: 'C',
          scheme: 'Per nucleon: 7.1, 5.6, 8.0 and 7.6~MeV. Oxygen-16 has the most binding energy per nucleon.'
        },
        {
          text: 'A very heavy nucleus splits into two smaller nuclei. Why is energy released?',
          options: [
            'The products have more nucleons in total.',
            'The products have a greater binding energy per nucleon.',
            'The products have a smaller binding energy per nucleon.',
            'The products have a greater total mass.'
          ],
          answer: 'B',
          scheme: 'The products are higher on the binding energy curve, nearer iron, so mass is lost.'
        },
        {
          text: 'What is an alpha particle?',
          options: ['an electron', 'a helium-4 nucleus', 'a helium-4 atom', 'a high-energy photon'],
          columns: 2,
          answer: 'B',
          scheme: 'Two protons and two neutrons.'
        },
        'break',
        {
          text: 'A nucleus of \\({}^{232}_{90}\\mathrm{Th}\\) emits an alpha particle. What are the nucleon number and the proton number of the new nucleus?',
          optionHead: ['Nucleon number', 'Proton number'],
          options: [
            ['228', '88'],
            ['228', '90'],
            ['230', '88'],
            ['232', '88']
          ],
          answer: 'A',
          scheme: '\\(A\\) falls by 4 and \\(Z\\) falls by 2.'
        },
        {
          text: 'What happens inside a nucleus in beta-minus decay?',
          options: [
            'A neutron changes into a proton, an electron and an antineutrino.',
            'A proton changes into a neutron, a positron and a neutrino.',
            'An electron in the nucleus is emitted.',
            'A neutron is emitted with an antineutrino.'
          ],
          answer: 'A',
          scheme: 'The electron is created at the moment of decay; there are no electrons in a nucleus.'
        },
        {
          text: 'Carbon-11 decays by beta-plus emission. Which equation is correct?',
          options: [
            '\\({}^{11}_{6}\\mathrm{C} \\rightarrow {}^{11}_{7}\\mathrm{N} + {}^{0}_{-1}\\mathrm{e} + \\bar{\\nu}_{\\mathrm{e}}\\)',
            '\\({}^{11}_{6}\\mathrm{C} \\rightarrow {}^{11}_{5}\\mathrm{B} + {}^{0}_{+1}\\mathrm{e} + \\bar{\\nu}_{\\mathrm{e}}\\)',
            '\\({}^{11}_{6}\\mathrm{C} \\rightarrow {}^{11}_{5}\\mathrm{B} + {}^{0}_{+1}\\mathrm{e} + \\nu_{\\mathrm{e}}\\)',
            '\\({}^{11}_{6}\\mathrm{C} \\rightarrow {}^{10}_{5}\\mathrm{B} + {}^{1}_{1}\\mathrm{p}\\)'
          ],
          answer: 'C',
          scheme: '\\(Z\\) falls by 1, and the positron is emitted with a neutrino.'
        },
        {
          text: 'Which particle is emitted with the electron in beta-minus decay, and which with the positron in beta-plus decay?',
          optionHead: ['Beta-minus', 'Beta-plus'],
          options: [
            ['neutrino', 'antineutrino'],
            ['neutrino', 'neutrino'],
            ['antineutrino', 'neutrino'],
            ['antineutrino', 'antineutrino']
          ],
          answer: 'C',
          scheme: 'An electron is emitted with an antineutrino; a positron with a neutrino.'
        },
        'break',
        {
          text: 'A nucleus decays by beta-plus emission. Which quantity is the same for the parent nucleus and the new nucleus?',
          options: ['proton number', 'nucleon number', 'neutron number', 'charge'],
          columns: 2,
          answer: 'B',
          scheme: 'A proton changes into a neutron: \\(Z\\) falls by 1 and \\(N\\) rises by 1, so \\(A\\) is unchanged.'
        },
        {
          text: 'Radiation from a source passes through a sheet of paper but is stopped by 5~mm of aluminum. What is the radiation?',
          options: ['alpha', 'beta', 'gamma', 'alpha and gamma'],
          columns: 2,
          answer: 'B',
          scheme: 'Alpha would be stopped by the paper; gamma would pass through the aluminum.'
        },
        {
          text: 'A nucleus of element X emits an alpha particle and then two beta-minus particles. What is the final nucleus?',
          options: [
            'an isotope of X with a nucleon number 4 less',
            'an isotope of X with the same nucleon number',
            'an element with a proton number 2 less than X',
            'an element with a proton number 2 more than X'
          ],
          answer: 'A',
          scheme: '\\(Z\\): \\(-2 + 1 + 1 = 0\\), so the same element; \\(A\\) falls by 4.'
        },
        {
          text: 'A radioactive sample is heated strongly. What happens to the rate at which its nuclei decay?',
          options: ['It increases.', 'It decreases.', 'It stays the same.', 'It falls to zero.'],
          columns: 2,
          answer: 'C',
          scheme: 'Decay is spontaneous: temperature, pressure and chemical state have no effect.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'Natural lithium contains two isotopes, \\({}^{6}_{3}\\mathrm{Li}\\) and \\({}^{7}_{3}\\mathrm{Li}\\).',
          body: [
            {
              part: 'State the number of protons and the number of neutrons in each nucleus.',
              marks: 2, lines: 3,
              scheme: ['Both have 3 protons (1)', 'Lithium-6 has 3 neutrons and lithium-7 has 4 (1)']
            },
            {
              part: 'Explain why the two isotopes have the same chemical properties.',
              marks: 2, lines: 3,
              scheme: ['Chemical properties depend on the electrons (1)', 'Both atoms have 3 electrons, the same as their number of protons (1)']
            },
            {
              part: 'The protons in a lithium nucleus repel one another. Explain why the nucleus stays together.',
              marks: 2, lines: 4,
              scheme: ['The strong nuclear force attracts all nucleons, protons and neutrons (1)', 'At the separation of nucleons it is far stronger than the electric repulsion (1)']
            },
            {
              part: 'In a large nucleus, two nucleons on opposite sides of the nucleus exert almost no strong force on each other. Suggest why.',
              marks: 1, lines: 2,
              scheme: 'The strong force is short range: it acts only between nucleons that are near neighbors (1)'
            }
          ]
        },
        'break',
        {
          text: 'The mass of a nucleus of oxygen-16, \\({}^{16}_{8}\\mathrm{O}\\), is 15.990523~u.',
          body: [
            {
              part: 'Show that the mass defect of the nucleus is about 0.137~u.',
              marks: 2, lines: 4,
              scheme: ['Mass of the nucleons \\(8 \\times 1.007276 + 8 \\times 1.008665\\) = 16.127528~u (1)', 'Mass defect \\(16.127528 - 15.990523\\) = 0.137005~u (1)']
            },
            {
              part: 'Calculate the binding energy of the nucleus in MeV.',
              marks: 2, lines: 3,
              scheme: ['\\(E = mc^{2}\\), with 1~u equivalent to 931.5~MeV (1)', '\\(E = 0.137005 \\times 931.5\\) = **128~MeV** (1)']
            },
            {
              part: 'Calculate the binding energy per nucleon.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{127.6}{16}\\) = **7.98~MeV** (1). Allow ecf.'
            },
            {
              part: 'Calculate the binding energy in joules.',
              marks: 1, lines: 2,
              scheme: '\\((127.6 \\times 10^{6}) \\times (1.60 \\times 10^{-19})\\) = **\\(2.04 \\times 10^{-11}\\)~J** (1). Allow ecf.'
            },
            {
              part: 'Explain why the mass of the nucleus is less than the total mass of its separate nucleons.',
              marks: 2, lines: 4,
              scheme: ['Energy is released when the nucleons come together to form the nucleus (1)', 'By \\(E = mc^{2}\\), losing this energy means losing mass \\(\\frac{E}{c^{2}}\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the binding energy per nucleon varies with the nucleon number \\(A\\).',
          body: [
            {
              figure: 'graph', size: [120, 44],
              x: { min: 0, max: 250, major: 50, minor: 5, label: 'Nucleon number *A*', decimals: 0 },
              y: { min: 0, max: 10, major: 2, minor: 4, label: 'Binding energy per nucleon / MeV', decimals: 0 },
              path: [[2, 1.11], [3, 2.57], [4, 7.07], [6, 5.33], [7, 5.61], [9, 6.46], [11, 6.93], [12, 7.68], [16, 7.98], [20, 8.03], [28, 8.45], [40, 8.55], [56, 8.79], [70, 8.73], [90, 8.70], [110, 8.55], [130, 8.45], [150, 8.30], [180, 8.05], [208, 7.87], [238, 7.57]]
            },
            {
              part: 'Use the graph to estimate the total binding energy of a nucleus with \\(A\\) = 100.',
              marks: 1, lines: 1,
              scheme: '\\(100 \\times 8.6\\) = **about 860~MeV**; allow 840–880~MeV (1)'
            },
            {
              part: 'A nucleus of uranium-236 splits into two fragments. The fragments have a binding energy per nucleon of about 8.5~MeV. Use the graph to estimate the energy released.',
              marks: 3, lines: 4,
              scheme: ['From the graph, uranium-236 has about 7.6~MeV per nucleon (1)', 'Gain of about \\(8.5 - 7.6\\) = 0.9~MeV for each nucleon (1)', '\\(236 \\times 0.9\\) = **about 200~MeV**; allow 170–240~MeV (1)']
            },
            {
              part: 'Two hydrogen-2 nuclei (\\(A\\) = 2) join to form a helium-4 nucleus. Use the graph to estimate the energy released.',
              marks: 2, lines: 3,
              scheme: ['Binding energies: helium-4 \\(4 \\times 7.1\\) = 28~MeV; two hydrogen-2 \\(2 \\times 2 \\times 1.1\\) = 4.4~MeV (1)', '\\(28 - 4.4\\) = **about 24~MeV** (1)']
            },
            {
              part: 'A student says that iron-56 has a greater binding energy than any other nucleus. Comment on the statement.',
              marks: 2, lines: 3,
              scheme: ['Iron-56 has about the greatest binding energy **per nucleon** (1)', 'Its total, about \\(56 \\times 8.8\\) = 490~MeV, is far less than that of uranium-238, about \\(238 \\times 7.6\\) = 1800~MeV (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Polonium-210, \\({}^{210}_{84}\\mathrm{Po}\\), decays by alpha emission to an isotope of lead (Pb). The table gives the masses of the atoms.',
          body: [
            { table: { head: ['Atom', 'Mass / u'], rows: [['polonium-210', '209.982874'], ['lead-206', '205.974465'], ['helium-4', '4.002603']] } },
            {
              part: 'Write the equation for the decay.',
              marks: 2, lines: 2,
              scheme: ['\\({}^{210}_{84}\\mathrm{Po} \\rightarrow {}^{206}_{82}\\mathrm{Pb} + {}^{4}_{2}\\mathrm{He}\\)', 'Lead nuclide correct (1); alpha particle correct (1)']
            },
            {
              part: 'Show that the energy released in the decay is about 5.4~MeV.',
              marks: 3, lines: 5,
              scheme: ['Mass of products \\(205.974465 + 4.002603\\) = 209.977068~u (1)', 'Mass lost \\(209.982874 - 209.977068\\) = 0.005806~u (1)', '\\(E = mc^{2}\\): \\(0.005806 \\times 931.5\\) = 5.41~MeV (1)']
            },
            {
              part: 'The polonium nucleus is at rest before it decays. Explain why the alpha particle carries most of the energy released.',
              marks: 2, lines: 4,
              scheme: ['Momentum is conserved, so the alpha particle and the lead nucleus have equal and opposite momenta (1)', 'Kinetic energy \\(= \\frac{p^{2}}{2m}\\): for the same momentum the lighter alpha particle has much more (1)']
            },
            {
              part: 'Calculate the kinetic energy of the alpha particle.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{206}{210} \\times 5.41\\) = **5.31~MeV** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'Phosphorus-32, \\({}^{32}_{15}\\mathrm{P}\\), decays by beta-minus emission to sulfur (S). Nitrogen-13, \\({}^{13}_{7}\\mathrm{N}\\), decays by beta-plus emission to carbon (C).',
          body: [
            {
              part: 'Write the equation for the decay of phosphorus-32.',
              marks: 2, lines: 2,
              scheme: ['\\({}^{32}_{15}\\mathrm{P} \\rightarrow {}^{32}_{16}\\mathrm{S} + {}^{0}_{-1}\\mathrm{e} + \\bar{\\nu}_{\\mathrm{e}}\\)', 'Sulfur nuclide correct (1); electron and antineutrino (1)']
            },
            {
              part: 'Write the equation for the decay of nitrogen-13.',
              marks: 2, lines: 2,
              scheme: ['\\({}^{13}_{7}\\mathrm{N} \\rightarrow {}^{13}_{6}\\mathrm{C} + {}^{0}_{+1}\\mathrm{e} + \\nu_{\\mathrm{e}}\\)', 'Carbon nuclide correct (1); positron and neutrino (1)']
            },
            {
              part: 'Describe the change that happens inside the nitrogen-13 nucleus.',
              marks: 1, lines: 2,
              scheme: 'A proton changes into a neutron, emitting a positron and a neutrino (1)'
            },
            {
              part: 'State two properties of the neutrino.',
              marks: 2, lines: 3,
              scheme: ['Any two of: no charge (1); almost no mass (1); hardly interacts with matter (1)']
            },
            {
              part: 'The positron travels less than a millimeter before it meets an electron. The two particles annihilate, producing two gamma photons of equal energy. Assuming both particles are at rest when they meet, calculate the energy of each photon.',
              marks: 1, lines: 3,
              scheme: '\\(E = mc^{2} = (9.11 \\times 10^{-31}) \\times (3.00 \\times 10^{8})^{2}\\) = **\\(8.2 \\times 10^{-14}\\)~J** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Cesium-137, \\({}^{137}_{55}\\mathrm{Cs}\\), decays by beta-minus emission. The barium-137 nucleus formed is left in an excited state, \\({}^{137\\mathrm{m}}_{56}\\mathrm{Ba}\\). It then emits a gamma photon of energy 0.662~MeV.',
          body: [
            {
              part: 'Write the equation for the beta-minus decay.',
              marks: 2, lines: 2,
              scheme: ['\\({}^{137}_{55}\\mathrm{Cs} \\rightarrow {}^{137\\mathrm{m}}_{56}\\mathrm{Ba} + {}^{0}_{-1}\\mathrm{e} + \\bar{\\nu}_{\\mathrm{e}}\\)', 'Barium nuclide correct (1); electron and antineutrino (1)']
            },
            {
              part: 'Describe what happens to the barium nucleus when it emits the gamma photon.',
              marks: 2, lines: 4,
              scheme: ['It moves from the excited state to a lower energy state, its ground state, losing 0.662~MeV (1)', 'Its nucleon number and proton number do not change: it is still barium-137 (1)']
            },
            {
              part: 'Calculate the energy of the photon in joules.',
              marks: 1, lines: 2,
              scheme: '\\((0.662 \\times 10^{6}) \\times (1.60 \\times 10^{-19})\\) = **\\(1.06 \\times 10^{-13}\\)~J** (1)'
            },
            {
              part: 'Calculate the wavelength of the photon.',
              marks: 2, lines: 3,
              scheme: ['\\(E = hf = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{hc}{E}\\) (1)', '\\(\\lambda = \\dfrac{(6.63 \\times 10^{-34}) \\times (3.00 \\times 10^{8})}{1.06 \\times 10^{-13}}\\) = **\\(1.9 \\times 10^{-12}\\)~m** (1). Allow ecf.']
            },
            {
              part: 'Visible light has a wavelength of about 500~nm. Compare the wavelength of the gamma photon with this.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{500 \\times 10^{-9}}{1.9 \\times 10^{-12}}\\): about **260~000 times shorter** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'A student places a radioactive source 3~cm from a detector and records the count rate with different absorbers between them. The background count rate is 20 counts per minute.',
          body: [
            { table: { head: ['Absorber', 'Count rate / counts per minute'], rows: [['none', '980'], ['paper, 0.1~mm', '640'], ['aluminum, 3~mm', '230'], ['aluminum, 6~mm', '228'], ['lead, 20~mm', '70']] } },
            {
              part: 'Deduce which radiations the source emits. Explain your answer.',
              marks: 3, lines: 5,
              scheme: ['Alpha: paper causes a large fall in the count rate (1)', 'Beta: 3~mm of aluminum causes a further large fall, and 6~mm causes almost none (1)', 'Gamma: with lead the count rate is still well above background (1)']
            },
            {
              part: 'Calculate the corrected count rate with the lead in place.',
              marks: 1, lines: 2,
              scheme: '\\(70 - 20\\) = **50** counts per minute (1)'
            },
            {
              part: 'A thicker sheet of lead is used. Explain why the corrected count rate never falls exactly to zero.',
              marks: 2, lines: 3,
              scheme: ['Gamma is uncharged and ionizes weakly, so it is absorbed only when a photon happens to interact (1)', 'Absorption happens by chance, so however thick the lead, some photons always pass through (1)']
            },
            {
              part: 'Explain why the source must be placed close to the detector for this experiment.',
              marks: 1, lines: 2,
              scheme: 'Alpha particles have a range of only a few centimeters in air (1)'
            }

          ]
        },
        'break',
        {
          text: 'A smoke detector contains a small source of americium-241, which emits alpha particles that ionize the air inside the detector.',
          body: [
            {
              part: 'Explain why alpha particles are strongly ionizing.',
              marks: 2, lines: 3,
              scheme: ['They have a large charge, \\(+2e\\) (1)', 'They are heavy and slow, so they interact with very many atoms along their path (1)']
            },
            {
              part: 'Explain why the americium source is little danger in a smoke detector on a ceiling but would be very dangerous if swallowed.',
              marks: 2, lines: 4,
              scheme: ['Outside the body the alpha particles are stopped by air, the casing or the dead layer of skin (1)', 'Inside the body all their energy is delivered to a small volume of living tissue, causing much ionization damage (1)']
            },
            {
              part: 'Beams of alpha, beta-minus and gamma radiation enter a uniform magnetic field directed into the page. In the box, sketch the paths of the three radiations in the field.',
              marks: 3, box: { height: 50 },
              scheme: ['Gamma passes straight through (1)', 'Alpha and beta-minus curve in opposite directions (1)', 'Beta-minus curves much more sharply than alpha (1)']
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
          text: 'Uranium-238 decays by alpha emission to thorium-234. The table gives binding energies.',
          body: [
            { table: { head: ['Nuclide', '\\({}^{238}_{92}\\mathrm{U}\\)', '\\({}^{234}_{90}\\mathrm{Th}\\)', '\\({}^{4}_{2}\\mathrm{He}\\)', '\\({}^{237}_{91}\\mathrm{Pa}\\)'], rows: [['Binding energy / MeV', '1801.7', '1777.7', '28.3', '1794.0']] } },
            {
              part: 'Determine the energy released in the alpha decay.',
              marks: 2, lines: 3,
              scheme: ['Energy released = binding energy of products − binding energy of parent (1)', '\\(1777.7 + 28.3 - 1801.7\\) = **4.3~MeV** (1)']
            },
            {
              part: 'Uranium-238 never decays by emitting a single proton to form protactinium-237. Use the data to explain why.',
              marks: 2, lines: 3,
              scheme: ['The free proton has no binding energy, so the change is \\(1794.0 - 1801.7\\) = −7.7~MeV (1)', 'The products would have more mass than the parent: energy would have to be supplied, so it cannot happen spontaneously (1)']
            },
            {
              part: 'The alpha particle loses its kinetic energy by ionizing air molecules. Producing one ion pair needs about 34~eV. The alpha particle travels 2.8~cm in air. Estimate the number of ion pairs it produces in each millimeter of its path.',
              marks: 3, lines: 4,
              scheme: ['Alpha kinetic energy \\(\\frac{234}{238} \\times 4.3\\) = 4.2~MeV; allow 4.3~MeV (1)', 'Ion pairs \\(\\dfrac{4.2 \\times 10^{6}}{34}\\) = \\(1.2 \\times 10^{5}\\) (1)', '\\(\\dfrac{1.2 \\times 10^{5}}{28}\\) = **about 4000 per mm** (1). Allow ecf.']
            },
            {
              part: 'A beta particle of the same kinetic energy travels several meters in air. Explain the difference.',
              marks: 2, lines: 3,
              scheme: ['The beta particle has half the charge and moves much faster, so it interacts with far fewer molecules per millimeter (1)', 'It loses the same total energy over a much longer path (1)']
            }
          ]
        },
        'break',
        {
          text: 'Thorium-232, \\({}^{232}_{90}\\mathrm{Th}\\), is the start of a chain of alpha and beta-minus decays that ends at the stable nuclide lead-208, \\({}^{208}_{82}\\mathrm{Pb}\\).',
          body: [
            {
              part: 'Determine the number of alpha decays and the number of beta-minus decays in the chain.',
              marks: 3, lines: 4,
              scheme: ['Only alpha decay changes \\(A\\): \\(\\frac{232 - 208}{4}\\) = **6 alpha decays** (1)', 'Six alpha decays alone would lower \\(Z\\) by 12, to 78 (1)', '\\(82 - 78\\) = **4 beta-minus decays** (1)']
            },
            {
              part: 'The ratio \\(\\frac{N}{Z}\\) of neutron number to proton number is 1.58 for thorium-232 and 1.54 for the stable lead-208. Suggest why beta-minus decays are needed in the chain as well as alpha decays.',
              marks: 2, lines: 3,
              scheme: ['Each alpha decay removes equal numbers of protons and neutrons, so \\(\\frac{N}{Z}\\) rises: six alone would give \\(\\frac{130}{78}\\) = 1.67 (1)', 'That is too many neutrons for stability; beta-minus decay turns neutrons into protons, lowering \\(\\frac{N}{Z}\\) toward 1.54 (1)']
            },
            { p: 'A carbon-12 nucleus has the same nucleons as three alpha particles. The mass of a carbon-12 atom is 12.000000~u and the mass of a helium-4 atom is 4.002603~u.' },
            {
              part: 'Show that a carbon-12 nucleus cannot split spontaneously into three alpha particles.',
              marks: 2, lines: 3,
              scheme: ['Three helium-4 atoms: \\(3 \\times 4.002603\\) = 12.007809~u, more than 12.000000~u (1)', 'The products would have more mass, so energy must be supplied: no spontaneous split (1)']
            },
            {
              part: 'A gamma photon can split a carbon-12 nucleus into three alpha particles. Determine the longest wavelength of a photon that can do this.',
              marks: 2, lines: 4,
              scheme: ['Energy needed \\(0.007809 \\times 931.5\\) = 7.27~MeV (1)', '\\(\\lambda = \\dfrac{hc}{E} = \\dfrac{(6.63 \\times 10^{-34}) \\times (3.00 \\times 10^{8})}{(7.27 \\times 10^{6}) \\times (1.60 \\times 10^{-19})}\\) = **\\(1.7 \\times 10^{-13}\\)~m** (1)']
            }
          ]
        }
      ]
    }
  ]
});
