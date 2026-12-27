// E.5 deck slides 3–22 (Parts 1 and 2): fusion reactions and the energy released, why fusion releases energy up to
// iron, the conditions for fusion, the Sun’s fuel, a star in equilibrium between radiation pressure and gravity, how
// mass decides a star’s life, red giants, planetary nebulae and white dwarfs, red supergiants, supernovae, neutron stars
// and black holes, and the Chandrasekhar and Oppenheimer–Volkoff limits. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Fusion and the life of a star',
  file: 'E.5 - Fusion and the Life of a Star',
  footer: 'Fusion and the Life of a Star, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Take the mass of the Sun as \\(M_{\\odot}\\) = \\(2.0 \\times 10^{30}\\)~kg.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which is a fusion reaction?',
          options: [
            '\\({}^{2}_{1}\\mathrm{H} + {}^{2}_{1}\\mathrm{H} \\rightarrow {}^{3}_{2}\\mathrm{He} + {}^{1}_{0}\\mathrm{n}\\)',
            '\\({}^{235}_{92}\\mathrm{U} + {}^{1}_{0}\\mathrm{n} \\rightarrow {}^{141}_{56}\\mathrm{Ba} + {}^{92}_{36}\\mathrm{Kr} + 3\\,{}^{1}_{0}\\mathrm{n}\\)',
            '\\({}^{226}_{88}\\mathrm{Ra} \\rightarrow {}^{222}_{86}\\mathrm{Rn} + {}^{4}_{2}\\mathrm{He}\\)',
            '\\({}^{14}_{6}\\mathrm{C} \\rightarrow {}^{14}_{7}\\mathrm{N} + {}^{0}_{-1}\\mathrm{e} + \\bar{\\nu}_{e}\\)'
          ],
          answer: 'A',
          scheme: 'Two light nuclei join to make a heavier one. B is fission, C alpha decay and D beta-minus decay.'
        },
        {
          text: 'Why does the fusion of two light nuclei release energy?',
          options: [
            'The product has a greater binding energy per nucleon.',
            'The product has a greater total mass.',
            'The electric force between the nuclei is attractive.',
            'The product has fewer nucleons than the two nuclei.'
          ],
          answer: 'A',
          scheme: 'The product is more tightly bound, so mass is lost and energy released.'
        },
        {
          text: 'Which process releases energy?',
          options: [
            'joining two iron-56 nuclei',
            'joining two uranium-235 nuclei',
            'splitting a helium-4 nucleus into two deuterium nuclei',
            'joining hydrogen nuclei to make a helium nucleus'
          ],
          columns: 2,
          answer: 'D',
          scheme: 'Only D ends higher on the binding energy per nucleon curve.'
        },
        {
          text: 'In the reaction \\({}^{2}_{1}\\mathrm{H} + {}^{2}_{1}\\mathrm{H} \\rightarrow {}^{3}_{1}\\mathrm{H} + {}^{1}_{1}\\mathrm{H}\\) the masses are: \\({}^{2}\\mathrm{H}\\) 2.014102~u, \\({}^{3}\\mathrm{H}\\) 3.016049~u, \\({}^{1}\\mathrm{H}\\) 1.007825~u. What is the energy released?',
          options: ['0.0043~MeV', '1.0~MeV', '4.0~MeV', '3750~MeV'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\Delta m = 4.023874 - 4.028204 = -0.004330\\)~u; \\(E_{\\mathrm{released}} = 0.004330 \\times 931.5\\) = 4.0~MeV.'
        },
        'break',
        {
          text: 'A fusion reaction releases 4.0~MeV. What is this energy in joules?',
          options: ['\\(2.5 \\times 10^{-20}\\)~J', '\\(6.4 \\times 10^{-19}\\)~J', '\\(6.4 \\times 10^{-13}\\)~J', '\\(2.5 \\times 10^{13}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(4.0 \\times (1.60 \\times 10^{-13})\\) = \\(6.4 \\times 10^{-13}\\)~J.'
        },
        {
          text: 'The last step of the chain that fuses hydrogen in the Sun is \\({}^{3}_{2}\\mathrm{He} + {}^{3}_{2}\\mathrm{He} \\rightarrow {}^{4}_{2}\\mathrm{He} + 2\\mathrm{X}\\). What is X?',
          options: ['a neutron', 'a proton', 'a positron', 'a deuterium nucleus'],
          columns: 2,
          answer: 'B',
          scheme: 'Nucleons: \\(6 = 4 + 2\\), so each X has one nucleon; charge: \\(4 = 2 + 2\\), so each X has charge \\(+1\\): a proton.'
        },
        {
          text: 'The temperature of the core of a star rises. What is the main reason that the rate of fusion increases?',
          options: [
            'The strong nuclear force between the nuclei becomes stronger.',
            'The electric repulsion between the nuclei becomes weaker.',
            'More nuclei have enough kinetic energy to get close enough to fuse.',
            'The density of the core decreases.'
          ],
          answer: 'C',
          scheme: 'Faster nuclei can get within range of the strong force before the repulsion turns them back.'
        },
        {
          text: 'About how close must two protons come for the strong nuclear force to make them fuse?',
          options: ['\\(10^{-6}\\)~m', '\\(10^{-10}\\)~m', '\\(10^{-15}\\)~m', '\\(10^{-20}\\)~m'],
          columns: 2,
          answer: 'C',
          scheme: 'The strong force acts only over about the diameter of a nucleon.'
        },
        {
          text: 'The core of a star is at \\(1.5 \\times 10^{7}\\)~K. What is the average kinetic energy of a proton in the core?',
          options: ['\\(2.1 \\times 10^{-16}\\)~J', '\\(3.1 \\times 10^{-16}\\)~J', '\\(2.1 \\times 10^{-9}\\)~J', '\\(1.9 \\times 10^{3}\\)~J'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\bar{E}_{\\mathrm{k}} = \\tfrac{3}{2}k_{\\mathrm{B}}T = 1.5 \\times (1.38 \\times 10^{-23}) \\times (1.5 \\times 10^{7})\\) = \\(3.1 \\times 10^{-16}\\)~J.'
        },
        'break',
        {
          text: 'Fusion in a star reduces its mass at a rate of \\(2.0 \\times 10^{10}\\)~kg~s^{-1}. What is the luminosity of the star?',
          options: ['\\(6.0 \\times 10^{18}\\)~W', '\\(1.8 \\times 10^{27}\\)~W', '\\(2.2 \\times 10^{-7}\\)~W', '\\(4.5 \\times 10^{-6}\\)~W'],
          columns: 2,
          answer: 'B',
          scheme: '\\(L = \\dfrac{\\Delta m}{\\Delta t}c^{2} = (2.0 \\times 10^{10}) \\times (3.00 \\times 10^{8})^{2}\\) = \\(1.8 \\times 10^{27}\\)~W.'
        },
        {
          text: 'The rate of fusion in the core of a main sequence star increases slightly. What happens next?',
          options: [
            'The core contracts and heats up, so the rate of fusion increases further.',
            'The core expands and cools, so the rate of fusion falls back.',
            'The core collapses to a white dwarf.',
            'Gravity decreases, so the star expands without limit.'
          ],
          answer: 'B',
          scheme: 'The higher pressure pushes the star outward; expanding cools the core, and the fusion slows again.'
        },
        {
          text: 'The main sequence lifetime of a star is proportional to \\(\\frac{M}{L}\\). The Sun spends about \\(1 \\times 10^{10}\\) years on the main sequence. A star of 4 solar masses has a luminosity 100 times the Sun’s. What is its main sequence lifetime?',
          options: ['\\(4 \\times 10^{8}\\) years', '\\(2.5 \\times 10^{9}\\) years', '\\(4 \\times 10^{10}\\) years', '\\(2.5 \\times 10^{11}\\) years'],
          columns: 2,
          answer: 'A',
          scheme: 'Lifetime \\(\\propto \\dfrac{M}{L}\\): \\(10^{10} \\times \\dfrac{4}{100}\\) = \\(4 \\times 10^{8}\\) years.'
        },
        {
          text: 'A star of 10 solar masses has about ten times as much fuel as the Sun, but its main sequence life is far shorter. Why?',
          options: [
            'Its luminosity is far more than ten times the Sun’s.',
            'Only a small part of its hydrogen can fuse.',
            'Its core is cooler, so fusion is less efficient.',
            'It loses most of its hydrogen into space.'
          ],
          answer: 'A',
          scheme: 'Its hotter, denser core fuses about three thousand times as fast.'
        },
        'break',
        {
          text: 'Which is the order of the stages in the life of a star like the Sun, after the main sequence?',
          options: [
            'red giant, planetary nebula, white dwarf',
            'red giant, supernova, white dwarf',
            'planetary nebula, red giant, white dwarf',
            'red supergiant, supernova, neutron star'
          ],
          answer: 'A',
          scheme: 'The Sun swells to a red giant, loses its outer layers as a planetary nebula, and leaves its core as a white dwarf.'
        },
        {
          text: 'What prevents a white dwarf from collapsing under its own gravity?',
          options: ['radiation pressure from fusion', 'electron degeneracy pressure', 'neutron degeneracy pressure', 'the pressure of the hot gas in its core'],
          columns: 2,
          answer: 'B',
          scheme: 'No fusion happens in a white dwarf; electrons resisting being squeezed into the same state hold it up.'
        },
        {
          text: 'What is the Chandrasekhar limit?',
          options: [
            'the greatest starting mass of a star that ends as a white dwarf',
            'the greatest mass of a white dwarf',
            'the least mass of a star in which hydrogen fuses',
            'the greatest mass of a neutron star'
          ],
          answer: 'B',
          scheme: 'About \\(1.4\\,M_{\\odot}\\): a limit on the core left at the end, not on the starting mass.'
        },
        {
          text: 'Where were most of the atoms heavier than iron in the Earth made?',
          options: ['in the core of the Sun', 'in the cores of red giants', 'in supernovae and colliding neutron stars', 'in white dwarfs'],
          columns: 2,
          answer: 'C',
          scheme: 'Fusion beyond iron absorbs energy, which is available only in these violent events.'
        },
        {
          text: 'A neutron star has a mass of 1.6 solar masses and a radius of 10~km. What is its mean density?',
          options: ['\\(7.6 \\times 10^{8}\\)~kg~m^{-3}', '\\(3.2 \\times 10^{18}\\)~kg~m^{-3}', '\\(7.6 \\times 10^{17}\\)~kg~m^{-3}', '\\(7.6 \\times 10^{26}\\)~kg~m^{-3}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\rho = \\dfrac{M}{\\tfrac{4}{3}\\pi R^{3}} = \\dfrac{3.2 \\times 10^{30}}{\\tfrac{4}{3}\\pi \\times (1.0 \\times 10^{4})^{3}}\\) = \\(7.6 \\times 10^{17}\\)~kg~m^{-3}, about the density of a nucleus.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'Some designs for fusion reactors use deuterium and helium-3 as fuel:',
          body: [
            { eq: '\\({}^{2}_{1}\\mathrm{H} + {}^{3}_{2}\\mathrm{He} \\rightarrow {}^{4}_{2}\\mathrm{He} + {}^{1}_{1}\\mathrm{H}\\)' },
            { table: { head: ['Atom', '\\({}^{2}\\mathrm{H}\\)', '\\({}^{3}\\mathrm{He}\\)', '\\({}^{4}\\mathrm{He}\\)', '\\({}^{1}\\mathrm{H}\\)'], rows: [['Mass / u', '2.014102', '3.016029', '4.002603', '1.007825']] } },
            {
              part: 'Show that the energy released in one reaction is about 18~MeV.',
              marks: 3, lines: 5,
              scheme: ['\\(\\Delta m = m_{\\mathrm{final}} - m_{\\mathrm{initial}} = (4.002603 + 1.007825) - (2.014102 + 3.016029)\\) (1)', '\\(\\Delta m = 5.010428 - 5.030131 = -0.019703\\)~u (1)', '\\(E_{\\mathrm{released}} = -\\Delta m c^{2}\\): \\(0.019703 \\times 931.5\\) = 18.4~MeV (1)']
            },
            {
              part: 'Calculate the energy released per kilogram of fuel.',
              marks: 3, lines: 5,
              scheme: ['Energy \\(18.35 \\times (1.60 \\times 10^{-13})\\) = \\(2.94 \\times 10^{-12}\\)~J (1)', 'Mass of fuel \\(5.030131 \\times (1.661 \\times 10^{-27})\\) = \\(8.355 \\times 10^{-27}\\)~kg (1)', '\\(\\dfrac{2.94 \\times 10^{-12}}{8.355 \\times 10^{-27}}\\) = **\\(3.5 \\times 10^{14}\\)~J~kg^{-1}** (1). Allow ecf.']
            },
            {
              part: 'Fusing deuterium with tritium, \\({}^{3}_{1}\\mathrm{H}\\), needs a lower temperature than this reaction. Explain why.',
              marks: 2, lines: 4,
              scheme: ['Helium-3 has charge \\(+2e\\) and tritium \\(+e\\), so the electric repulsion with deuterium is greater for helium-3 (1)', 'The nuclei need more kinetic energy to get close enough for the strong force to act, so a higher temperature (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the binding energy per nucleon varies with nucleon number \\(A\\).',
          body: [
            {
              figure: 'graph', size: [120, 50],
              x: { min: 0, max: 240, major: 40, minor: 4, label: 'Nucleon number *A*', decimals: 0 },
              y: { min: 0, max: 10, major: 2, minor: 4, label: 'Binding energy per nucleon / MeV', decimals: 0 },
              points: [[2, 1.11], [4, 7.07], [56, 8.79], [238, 7.57]],
              path: [[2, 1.11], [3, 2.83], [4, 7.07], [6, 5.33], [7, 5.61], [9, 6.46], [12, 7.68], [16, 7.98], [20, 8.03], [28, 8.45], [40, 8.55], [56, 8.79], [80, 8.71], [100, 8.6], [120, 8.51], [150, 8.3], [180, 8.05], [208, 7.87], [238, 7.57]]
            },
            {
              part: 'The binding energy per nucleon is 1.11~MeV for \\({}^{2}_{1}\\mathrm{H}\\) and 7.07~MeV for \\({}^{4}_{2}\\mathrm{He}\\). Determine the energy released when two deuterium nuclei fuse to form a helium-4 nucleus.',
              marks: 3, lines: 3,
              scheme: ['Binding energy of \\({}^{4}\\mathrm{He}\\): \\(4 \\times 7.07\\) = 28.3~MeV (1)', 'Of two \\({}^{2}\\mathrm{H}\\): \\(2 \\times 2 \\times 1.11\\) = 4.4~MeV (1)', 'Energy released \\(28.3 - 4.4\\) = **23.8~MeV** (1)']
            },
            {
              part: 'Explain, with reference to the graph, why fusion releases more energy per kilogram of fuel than fission.',
              marks: 2, lines: 3,
              scheme: ['The curve is much steeper for light nuclei, so fusion gives a large rise in binding energy per nucleon (1)', 'Fission of heavy nuclei gives a rise of under 1~MeV per nucleon, so less energy per nucleon, and per kilogram (1)']
            },
            {
              part: 'Explain why the core of a star cannot gain energy by fusing nuclei heavier than iron.',
              marks: 2, lines: 3,
              scheme: ['Beyond iron the binding energy per nucleon decreases with \\(A\\) (1)', 'The products would be less tightly bound, so fusion would absorb energy instead of releasing it (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Two protons in the core of a star approach each other head-on. To fuse, they must come to within about \\(2.0 \\times 10^{-15}\\)~m of each other.',
          body: [
            {
              part: 'Explain why the protons must have a large kinetic energy to fuse.',
              marks: 2, lines: 3,
              scheme: ['Both are positive, so they repel; kinetic energy becomes electric potential energy as they approach (1)', 'They must get within range of the strong force, about \\(10^{-15}\\)~m, before they are stopped (1)']
            },
            {
              part: 'The electric potential energy of two point charges is \\(E_{\\mathrm{p}} = \\frac{kq_{1}q_{2}}{r}\\). Show that the electric potential energy of the two protons at a separation of \\(2.0 \\times 10^{-15}\\)~m is about \\(1.2 \\times 10^{-13}\\)~J.',
              marks: 2, lines: 3,
              scheme: ['\\(E_{\\mathrm{p}} = \\dfrac{kq_{1}q_{2}}{r} = \\dfrac{(8.99 \\times 10^{9}) \\times (1.60 \\times 10^{-19})^{2}}{2.0 \\times 10^{-15}}\\) (1)', '= \\(1.15 \\times 10^{-13}\\)~J (1)']
            },
            {
              part: 'Each proton supplies half of this energy. Determine the temperature at which the average kinetic energy of a proton would be enough.',
              marks: 3, lines: 4,
              scheme: ['Each proton needs \\(5.8 \\times 10^{-14}\\)~J (1)', '\\(\\bar{E}_{\\mathrm{k}} = \\tfrac{3}{2}k_{\\mathrm{B}}T\\), so \\(T = \\dfrac{2\\bar{E}_{\\mathrm{k}}}{3k_{\\mathrm{B}}} = \\dfrac{2 \\times (5.75 \\times 10^{-14})}{3 \\times (1.38 \\times 10^{-23})}\\) (1)', '= **\\(2.8 \\times 10^{9}\\)~K** (1)']
            },
            {
              part: 'The core of the Sun is at about \\(1.5 \\times 10^{7}\\)~K. Suggest why fusion still happens there.',
              marks: 2, lines: 4,
              scheme: ['Any two of: the protons have a spread of speeds, so a small fraction are far faster than average (1); there are enormous numbers of protons, so even a tiny fraction fusing gives a large rate (1); the core is very dense, so collisions are very frequent (1); protons can cross the barrier without enough energy, by quantum tunneling (1)']
            },
            {
              part: 'Explain why a high density is also needed in the core.',
              marks: 1, lines: 2,
              scheme: 'Only a tiny fraction of collisions lead to fusion, so a very large number of collisions each second is needed (1)'
            }
          ]
        },
        'break',
        {
          text: 'The Sun has a luminosity of \\(3.85 \\times 10^{26}\\)~W. In its core four hydrogen nuclei become one helium-4 nucleus, through a chain of steps that releases 26.7~MeV for each helium nucleus made.',
          body: [
            {
              part: 'Calculate the number of helium-4 nuclei made in the Sun each second.',
              marks: 2, lines: 3,
              scheme: ['26.7~MeV \\(= 26.7 \\times (1.60 \\times 10^{-13})\\) = \\(4.27 \\times 10^{-12}\\)~J (1)', '\\(\\dfrac{3.85 \\times 10^{26}}{4.27 \\times 10^{-12}}\\) = **\\(9.0 \\times 10^{37}\\)~s^{-1}** (1)']
            },
            {
              part: 'The mass of a hydrogen atom is 1.007825~u. Calculate the mass of hydrogen fused each second.',
              marks: 2, lines: 3,
              scheme: ['Mass of one atom \\(1.007825 \\times (1.661 \\times 10^{-27})\\) = \\(1.674 \\times 10^{-27}\\)~kg (1)', '\\(4 \\times (9.0 \\times 10^{37}) \\times (1.674 \\times 10^{-27})\\) = **\\(6.0 \\times 10^{11}\\)~kg** (1). Allow ecf.']
            },
            {
              part: 'The mass of the Sun decreases by only about \\(4.3 \\times 10^{9}\\)~kg each second. Explain why this is much less than your answer to (b).',
              marks: 2, lines: 4,
              scheme: ['Most of the fused hydrogen stays in the Sun, as helium (1)', 'Only the mass difference, about 0.7% of it, leaves as energy (1)']
            },
            {
              part: 'Calculate, in years, the time for the Sun to lose 1% of its mass at \\(4.3 \\times 10^{9}\\)~kg~s^{-1}. One year is \\(3.16 \\times 10^{7}\\)~s.',
              marks: 1, lines: 3,
              scheme: '\\(t = \\dfrac{0.01 \\times (2.0 \\times 10^{30})}{4.3 \\times 10^{9}}\\) = \\(4.7 \\times 10^{18}\\)~s = **\\(1.5 \\times 10^{11}\\) years** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The diagram shows a main sequence star. P is a small parcel of gas in a layer of the star outside the core.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="56mm" viewBox="0 0 60 56"><circle cx="28" cy="28" r="25" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><circle cx="28" cy="28" r="8" fill="#d9d9d9" stroke="#1b1b1b" stroke-width="0.3"/><text x="28" y="29.2" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">core</text><rect x="40.5" y="12.5" width="3.4" height="3.4" fill="#1b1b1b" transform="rotate(-40 42.2 14.2)"/><text x="37" y="13" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text></svg>' },
            {
              part: 'Draw and label, on the diagram, the two forces on the parcel of gas at P.',
              marks: 2,
              scheme: 'Gravitational force from P toward the center of the star (1); force from the pressure of the gas and radiation, from P outward, of equal length (1)'
            },
            {
              part: 'Outline how the radiation from the core produces a pressure on the outer layers.',
              marks: 2, lines: 3,
              scheme: ['The radiation is absorbed by the gas and pushes it outward, transferring momentum to it; allow: photons carry momentum (1)', 'It is absorbed and re-emitted many times on its way out, each time giving the gas an outward push (1)']
            },
            {
              part: 'The rate of fusion in the core falls slightly. Explain how the star returns to equilibrium.',
              marks: 3, lines: 5,
              scheme: ['The pressure falls, so gravity compresses the core (1)', 'Compression heats the core and increases its density (1)', 'So the rate of fusion rises again until the pressure balances gravity (1)']
            },
            {
              part: 'Explain why the core contracts when the hydrogen in it runs out.',
              marks: 2, lines: 3,
              scheme: ['Fusion in the core stops, so no energy is supplied to keep the pressure up (1)', 'Gravity is then greater than the outward force, so the core is squeezed (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table gives the mass \\(M\\) and the luminosity \\(L\\) of five main sequence stars, each in units of the Sun’s. The relationship is modeled as \\(L \\propto M^{n}\\). Some of the values are plotted on the graph.',
          body: [
            { table: { head: ['\\(M\\)', '0.5', '1.0', '2.0', '5.0', '10'], rows: [['\\(L\\)', '0.09', '1.0', '11', '280', '3200'], ['\\(\\lg M\\)', '−0.30', '0', '0.30', '0.70', '1.00'], ['\\(\\lg L\\)', '−1.05', '0', '1.04', '2.45', '3.51']] } },
            {
              figure: 'graph', size: [100, 50],
              x: { min: -0.4, max: 1.2, major: 0.2, minor: 2, label: 'lg *M*', decimals: 1 },
              y: { min: -2, max: 4, major: 1, minor: 5, label: 'lg *L*', decimals: 0 },
              points: [[-0.30, -1.05], [0, 0], [0.30, 1.04]]
            },
            {
              part: 'Plot the two remaining points and draw the line of best fit.',
              marks: 2,
              scheme: ['Points at (0.70, 2.45) and (1.00, 3.51), within half a small square (1)', 'A single straight line through all the points (1)']
            },
            {
              part: 'Determine \\(n\\).',
              marks: 2, lines: 2,
              scheme: ['\\(\\lg L = n \\lg M + \\text{constant}\\), so \\(n\\) is the gradient (1)', '\\(\\dfrac{3.51 - (-1.05)}{1.00 - (-0.30)}\\) = **3.5** (1)']
            },
            {
              part: 'The lifetime of a star on the main sequence is proportional to \\(\\frac{M}{L}\\). The Sun’s is about \\(1 \\times 10^{10}\\) years. Estimate the main sequence lifetime of the star of 5.0 solar masses.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{M}{L} = \\dfrac{5.0}{280}\\) = 0.018 (1)', '\\(0.018 \\times 10^{10}\\) = **\\(2 \\times 10^{8}\\) years** (1)']
            },
            {
              part: 'Explain why a more massive star is much more luminous.',
              marks: 2, lines: 2,
              scheme: ['Its greater weight squeezes the core harder, so the core is hotter and denser (1)', 'The rate of fusion rises steeply with temperature (1)']
            }
          ]
        },
        'break',
        {
          text: 'When the Sun leaves the main sequence it will become a red giant, then a white dwarf.',
          body: [
            {
              part: 'Describe how the Sun will change from a red giant to a white dwarf.',
              marks: 2, lines: 4,
              scheme: ['The outer layers drift away into space as a planetary nebula (1)', 'The hot core is left behind as a white dwarf (1)']
            },
            {
              part: 'A red giant is cool but very luminous. Explain how this is possible.',
              marks: 2, lines: 3,
              scheme: ['Each square meter of the cool surface radiates little power (1)', 'The surface area is enormous, so the total power is large (1)']
            },
            {
              part: 'The white dwarf will have a mass of 0.60 solar masses and a radius of 7000~km. Calculate its mean density.',
              marks: 2, lines: 3,
              scheme: ['\\(V = \\tfrac{4}{3}\\pi \\times (7.0 \\times 10^{6})^{3}\\) = \\(1.44 \\times 10^{21}\\)~m^{3} (1)', '\\(\\rho = \\dfrac{1.2 \\times 10^{30}}{1.44 \\times 10^{21}}\\) = **\\(8.4 \\times 10^{8}\\)~kg~m^{-3}** (1)']
            },
            {
              part: 'No fusion happens in the white dwarf. Explain why it still shines, and why it does not collapse.',
              marks: 2, lines: 4,
              scheme: ['It is very hot, so it radiates as it cools (1)', 'Electron degeneracy pressure holds it up, which needs no fusion; its mass is below the Chandrasekhar limit (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A star begins its life with a mass of 20 solar masses.',
          body: [
            {
              part: 'Late in its life the star is a red supergiant. Its core fuses heavier and heavier elements. Explain why each stage of fusion is shorter than the one before.',
              marks: 2, lines: 4,
              scheme: ['Each new fuel releases less energy per kilogram, as the binding energy curve flattens toward iron (1)', 'The core is hotter at each stage, so the fuel is used at a far greater rate (1)']
            },
            {
              part: 'Explain why the core of the star collapses once it has turned to iron.',
              marks: 2, lines: 4,
              scheme: ['Fusing iron releases no energy, so nothing keeps the pressure up (1)', 'The iron core is above the Chandrasekhar limit, so electron degeneracy pressure cannot hold it up against gravity (1)']
            },
            {
              part: 'After the supernova a core of 2.1 solar masses remains. State what it becomes, and justify your answer.',
              marks: 2, lines: 3,
              scheme: ['A neutron star (1)', 'Its mass is above the Chandrasekhar limit, \\(1.4\\,M_{\\odot}\\), and below the Oppenheimer–Volkoff limit, about \\(3\\,M_{\\odot}\\) (1)']
            },
            {
              part: 'The remnant has a radius of 11~km. A nucleus has a density of about \\(2.3 \\times 10^{17}\\)~kg~m^{-3}. Compare the density of the remnant with the density of a nucleus.',
              marks: 2, lines: 4,
              scheme: ['\\(\\rho = \\dfrac{4.2 \\times 10^{30}}{\\tfrac{4}{3}\\pi \\times (1.1 \\times 10^{4})^{3}}\\) = \\(7.5 \\times 10^{17}\\)~kg~m^{-3} (1)', 'About three times as dense: the same order of magnitude as a nucleus (1)']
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
          text: 'Before fusion was known, the Sun was thought to shine by shrinking slowly under gravity. The energy it could release in this way is about \\(\\frac{GM^{2}}{R}\\), where \\(M\\) = \\(2.0 \\times 10^{30}\\)~kg is its mass and \\(R\\) = \\(7.0 \\times 10^{8}\\)~m its radius. Its luminosity is \\(3.85 \\times 10^{26}\\)~W. Rocks on the Earth and Moon show that the Sun is at least \\(4.6 \\times 10^{9}\\) years old. One year is \\(3.16 \\times 10^{7}\\)~s.',
          body: [
            {
              part: 'Estimate how long the Sun could shine at its present luminosity by shrinking.',
              marks: 2, lines: 3,
              scheme: ['\\(E = \\dfrac{(6.67 \\times 10^{-11}) \\times (2.0 \\times 10^{30})^{2}}{7.0 \\times 10^{8}}\\) = \\(3.8 \\times 10^{41}\\)~J (1)', '\\(t = \\dfrac{E}{L} = \\dfrac{3.8 \\times 10^{41}}{3.85 \\times 10^{26}}\\) = \\(9.9 \\times 10^{14}\\)~s = **\\(3 \\times 10^{7}\\) years**, far too short (1)']
            },
            {
              part: 'When hydrogen fuses to helium, 0.71% of its mass is converted to energy. Determine the fraction of the Sun’s mass that must have been fused so far, assuming the luminosity has been constant.',
              marks: 4, lines: 5,
              scheme: ['Energy radiated \\(E = Lt = (3.85 \\times 10^{26}) \\times (4.6 \\times 10^{9}) \\times (3.16 \\times 10^{7})\\) = \\(5.6 \\times 10^{43}\\)~J (1)', 'Mass converted \\(\\dfrac{E}{c^{2}} = \\dfrac{5.6 \\times 10^{43}}{(3.00 \\times 10^{8})^{2}}\\) = \\(6.2 \\times 10^{26}\\)~kg (1)', 'Hydrogen fused \\(\\dfrac{6.2 \\times 10^{26}}{0.0071}\\) = \\(8.8 \\times 10^{28}\\)~kg (1)', 'Fraction \\(\\dfrac{8.8 \\times 10^{28}}{2.0 \\times 10^{30}}\\) = **0.044**, about 4% (1)']
            },
            {
              part: 'Only about 10% of the Sun’s hydrogen can ever fuse. Comment on what your answer to (b) suggests about the Sun’s future.',
              marks: 1, lines: 2,
              scheme: 'About 4% of the 10% is used, roughly half, so the Sun is about half way through its main sequence life (1). Allow ecf.'
            },
            {
              part: 'Suggest why the assumption of constant luminosity is reasonable for most of the Sun’s past, and why it may not be exact.',
              marks: 2, lines: 3,
              scheme: ['The star is in a self-correcting equilibrium, so its output stays steady (1)', 'As helium builds up the core contracts and heats slowly, so the luminosity creeps up: the young Sun was somewhat fainter (1)']
            }
          ]
        },
        'break',
        {
          text: 'The iron core of a massive star, of mass 1.4 solar masses and radius about 6000~km, collapses in less than a second to a neutron star of radius 12~km. The energy released by the collapse is about \\(\\frac{GM^{2}}{R_{\\mathrm{f}}}\\), where \\(R_{\\mathrm{f}}\\) is the final radius.',
          body: [
            {
              part: 'Show that the energy released is about \\(4 \\times 10^{46}\\)~J, and explain why the initial radius of the core can be left out.',
              marks: 3, lines: 4,
              scheme: ['\\(E = \\dfrac{(6.67 \\times 10^{-11}) \\times (2.8 \\times 10^{30})^{2}}{1.2 \\times 10^{4}}\\) (1); = \\(4.4 \\times 10^{46}\\)~J (1)', 'The energy at the start is \\(\\frac{GM^{2}}{R_{\\mathrm{i}}}\\), 500 times smaller, as \\(R_{\\mathrm{i}}\\) is 500 times larger (1)']
            },
            {
              part: 'The Sun radiates \\(3.85 \\times 10^{26}\\)~W for about \\(1 \\times 10^{10}\\) years. Compare the energy of the collapse with the Sun’s total output.',
              marks: 2, lines: 3,
              scheme: ['Sun: \\((3.85 \\times 10^{26}) \\times (1 \\times 10^{10}) \\times (3.16 \\times 10^{7})\\) = \\(1.2 \\times 10^{44}\\)~J (1)', 'The collapse releases about **360 times** as much, in under a second (1). Accept 330 to 360.']
            },
            {
              part: 'In the collapse, electrons are forced into protons to make neutrons. Use the limits on the mass of a core to explain why this happens in this core but not in the core left by a star like the Sun.',
              marks: 2, lines: 3,
              scheme: ['This core has reached the Chandrasekhar limit, about \\(1.4\\,M_{\\odot}\\), so electron degeneracy pressure cannot stop the collapse (1)', 'The Sun leaves a core of about \\(0.6\\,M_{\\odot}\\), below the limit, which electron degeneracy pressure holds up as a white dwarf (1)']
            },
            {
              part: 'Estimates of the Oppenheimer–Volkoff limit range from about 2 to \\(3\\,M_{\\odot}\\). Discuss what can be concluded about the remnant of a core of \\(2.5\\,M_{\\odot}\\).',
              marks: 2, lines: 3,
              scheme: ['It could be a neutron star or a black hole: it lies inside the range of uncertainty (1)', 'The limit is uncertain because the behavior of matter at nuclear density is not fully known, so no firm conclusion can be drawn (1)']
            }
          ]
        }
      ]
    }
  ]
});
