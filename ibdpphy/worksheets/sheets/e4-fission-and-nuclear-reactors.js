// E.4 deck slides 3–32 (Parts 1–3): induced and spontaneous fission, why a neutron, energy released from binding energy
// per nucleon and from the mass difference, energy from a mass of fuel, chain reactions and critical mass, the moderator,
// control rods, heat exchanger and shielding, energy transfers and efficiency in a power station, the products of
// fission and the storage of nuclear waste. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Fission and nuclear reactors',
  file: 'E.4 - Fission and Nuclear Reactors',
  footer: 'Fission and Nuclear Reactors, DP Physics: Practice',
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
          text: 'Which statement describes neutron-induced fission?',
          options: [
            'A heavy nucleus absorbs a neutron and splits into two lighter nuclei and a few neutrons.',
            'A heavy nucleus emits a neutron and becomes a lighter isotope of the same element.',
            'Two light nuclei absorb a neutron and join to form a heavier nucleus.',
            'A heavy nucleus splits into two lighter nuclei with no particle absorbed.'
          ],
          answer: 'A',
          scheme: 'Absorbing the neutron makes an excited nucleus, which splits. D is spontaneous fission.'
        },
        {
          text: 'A uranium-235 nucleus absorbs a neutron and splits: \\({}^{1}_{0}\\mathrm{n} + {}^{235}_{92}\\mathrm{U} \\rightarrow {}^{137}_{52}\\mathrm{Te} + \\mathrm{X} + 2\\,{}^{1}_{0}\\mathrm{n}\\). What is X?',
          options: ['\\({}^{97}_{40}\\mathrm{Zr}\\)', '\\({}^{98}_{40}\\mathrm{Zr}\\)', '\\({}^{99}_{40}\\mathrm{Zr}\\)', '\\({}^{97}_{42}\\mathrm{Mo}\\)'],
          columns: 2,
          answer: 'A',
          scheme: 'Nucleon number \\(236 - 137 - 2 = 97\\); proton number \\(92 - 52 = 40\\).'
        },
        {
          text: 'A free neutron is unstable. Into which particles does it decay?',
          options: [
            'a proton, a positron and a neutrino',
            'a proton and a gamma-ray photon',
            'a proton, an electron and an antineutrino',
            'an electron and a gamma-ray photon'
          ],
          answer: 'C',
          scheme: 'Beta-minus decay, with a half-life of about 10 minutes; charge and lepton number are conserved.'
        },
        'break',
        {
          text: 'Which quantities are the same before and after a fission reaction?',
          optionHead: ['Nucleon number', 'Charge', 'Rest mass'],
          options: [
            ['same', 'same', 'same'],
            ['same', 'same', 'not the same'],
            ['same', 'not the same', 'not the same'],
            ['not the same', 'same', 'not the same']
          ],
          answer: 'B',
          scheme: 'The products have less rest mass; the difference is released as energy.'
        },
        {
          text: 'In a fission reaction the total mass of the products is \\(3.0 \\times 10^{-28}\\)~kg less than the total mass of the reactants. What is the energy released?',
          options: ['\\(3.3 \\times 10^{-45}\\)~J', '\\(9.0 \\times 10^{-20}\\)~J', '\\(2.7 \\times 10^{-11}\\)~J', '\\(2.7 \\times 10^{-3}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E = mc^{2} = (3.0 \\times 10^{-28}) \\times (3.00 \\times 10^{8})^{2}\\) = \\(2.7 \\times 10^{-11}\\)~J.'
        },
        {
          text: 'Compared with the uranium nucleus that splits, which describes the fission fragments?',
          optionHead: ['Binding energy per nucleon', 'Total rest mass'],
          options: [
            ['greater', 'greater'],
            ['greater', 'less'],
            ['less', 'greater'],
            ['less', 'less']
          ],
          answer: 'B',
          scheme: 'The fragments are more tightly bound, and the products are lighter.'
        },
        {
          text: 'The two fragments from a fission come to rest within the fuel rod. What happens to their kinetic energy?',
          options: [
            'It becomes internal energy of the fuel rod.',
            'It is converted back into rest mass.',
            'It is carried away by the neutrons released.',
            'It becomes electrical energy in the fuel rod.'
          ],
          answer: 'A',
          scheme: 'Collisions with the atoms of the fuel share it out as thermal energy.'
        },
        {
          text: 'The operators of a reactor raise its power and then hold it at the new, higher level. How does the average number of neutrons from each fission that cause another fission change?',
          options: [
            'It stays equal to one throughout.',
            'It rises above one, then returns to one.',
            'It rises above one and stays there.',
            'It falls below one, then returns to one.'
          ],
          answer: 'B',
          scheme: 'Above one the rate of fission grows; back at one it stays constant at the new level.'
        },
        'break',
        {
          text: 'A lump of uranium-235 is smaller than the critical mass. Why does a chain reaction in it die away?',
          options: [
            'Too many neutrons escape through its surface before they cause a fission.',
            'Each fission releases fewer neutrons in a small lump.',
            'The neutrons in a small lump move too slowly to cause fission.',
            'A small lump has too few uranium nuclei to absorb any neutrons.'
          ],
          answer: 'A',
          scheme: 'A small lump has a large surface for its volume.'
        },
        {
          text: 'The radius of a sphere of fissile fuel is doubled. By what factor does \\(\\dfrac{\\text{volume}}{\\text{surface area}}\\) change?',
          options: ['\\(\\dfrac{1}{2}\\)', '2', '4', '8'],
          columns: 2,
          answer: 'B',
          scheme: 'Volume \\(\\times 8\\), surface area \\(\\times 4\\): the ratio doubles, so a smaller fraction of the neutrons escapes.'
        },
        {
          text: 'A reactor that uses slow neutrons loses its moderator. What happens to the chain reaction?',
          options: [
            'It grows, because the neutrons are no longer slowed down.',
            'It stops, because fast neutrons rarely cause fission in uranium-235.',
            'It continues unchanged, because the same number of neutrons is released.',
            'It grows, because the moderator no longer absorbs neutrons.'
          ],
          answer: 'B',
          scheme: 'The moderator slows the neutrons so that they cause fission; without it the chain dies away.'
        },
        {
          text: 'Which material is the best moderator?',
          options: ['lead', 'boron', 'cadmium', 'graphite'],
          columns: 2,
          answer: 'D',
          scheme: 'Carbon nuclei are light, so a neutron loses much of its energy in each collision, and they absorb few neutrons. Boron and cadmium are used in control rods.'
        },
        {
          text: 'Instruments show that the number of neutrons in the core of a reactor is starting to rise. What is done with the control rods, and why?',
          optionHead: ['Control rods', 'Reason'],
          options: [
            ['moved further in', 'to absorb more neutrons'],
            ['moved further in', 'to slow the neutrons'],
            ['moved further out', 'to absorb more neutrons'],
            ['moved further out', 'to slow the neutrons']
          ],
          answer: 'A',
          scheme: 'The rods absorb neutrons; moving them in brings the number of fissions back down.'
        },
        'break',
        {
          text: 'Which is the order of the main energy transfers in a nuclear power station?',
          options: [
            'nuclear → thermal → kinetic → electrical',
            'nuclear → electrical → kinetic → thermal',
            'nuclear → kinetic → electrical → thermal',
            'thermal → nuclear → kinetic → electrical'
          ],
          answer: 'A',
          scheme: 'Fission heats the fuel and coolant; steam turns the turbine; the generator gives electrical energy.'
        },
        {
          text: 'A nuclear power station has an electrical output of 1050~MW and an efficiency of 35%. What is the thermal power produced in its reactor?',
          options: ['370~MW', '680~MW', '1400~MW', '3000~MW'],
          columns: 2,
          answer: 'D',
          scheme: '\\(P_\\mathrm{in} = \\dfrac{P_\\mathrm{out}}{\\eta} = \\dfrac{1050}{0.35}\\) = 3000~MW.'
        },
        {
          text: 'After several years in a cooling pond, spent fuel can be moved to steel and concrete casks cooled only by the air around them. Why is air cooling then enough?',
          options: [
            'The chain reaction in the fuel has only just stopped.',
            'The fuel no longer emits any radiation.',
            'The fission products with short half-lives have decayed, so far less thermal energy is released.',
            'All of the uranium-235 in the fuel has decayed.'
          ],
          answer: 'C',
          scheme: 'The decay heat falls quickly at first as the short-lived fission products decay.'
        },
        {
          text: 'The fission fragment \\({}^{90}_{36}\\mathrm{Kr}\\) decays in a series of steps to the stable nucleus \\({}^{90}_{40}\\mathrm{Zr}\\). How many beta-minus decays take place?',
          options: ['2', '3', '4', '5'],
          columns: 2,
          answer: 'C',
          scheme: 'The nucleon number is unchanged and the proton number rises by \\(40 - 36 = 4\\), one for each beta-minus decay.'
        },
        {
          text: 'In 90 years the activity of a radioactive nuclide in nuclear waste falls to \\(\\frac{1}{8}\\) of its initial value. What is its half-life?',
          options: ['11 years', '30 years', '45 years', '720 years'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\dfrac{1}{8} = \\left(\\dfrac{1}{2}\\right)^{3}\\): three half-lives in 90 years, so 30 years each.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'One possible fission of uranium-235 is \\({}^{1}_{0}\\mathrm{n} + {}^{235}_{92}\\mathrm{U} \\rightarrow {}^{140}_{54}\\mathrm{Xe} + {}^{94}_{38}\\mathrm{Sr} + x\\,{}^{1}_{0}\\mathrm{n}\\). The table gives the masses of the particles.',
          body: [
            { table: { head: ['Particle', '\\({}^{235}_{92}\\mathrm{U}\\)', '\\({}^{140}_{54}\\mathrm{Xe}\\)', '\\({}^{94}_{38}\\mathrm{Sr}\\)', '\\({}^{1}_{0}\\mathrm{n}\\)'], rows: [['Mass / u', '235.043930', '139.921646', '93.915361', '1.008665']] } },
            {
              part: 'Determine \\(x\\).',
              marks: 1, lines: 2,
              scheme: '\\(1 + 235 = 140 + 94 + x\\), so \\(x\\) = **2** (1)'
            },
            {
              part: 'Show that the mass decreases by about 0.20~u in this fission.',
              marks: 2, lines: 3,
              scheme: ['Before: \\(235.043930 + 1.008665 = 236.052595\\)~u; after: \\(139.921646 + 93.915361 + 2 \\times 1.008665 = 235.854337\\)~u (1)', '\\(\\Delta m = m_\\mathrm{products} - m_\\mathrm{reactants} = -0.198258\\)~u, a decrease of about 0.20~u (1)']
            },
            {
              part: 'Calculate the energy released, in MeV and in J.',
              marks: 2, lines: 3,
              scheme: ['\\(E_\\mathrm{released} = -\\Delta m\\,c^{2} = 0.198258 \\times 931.5\\) = **185~MeV** (1)', '\\((185 \\times 10^{6}) \\times (1.60 \\times 10^{-19})\\) = **\\(2.96 \\times 10^{-11}\\)~J** (1). Allow ecf.']
            },
            {
              part: 'A student rounds each mass to two decimal places before subtracting. Explain why the energy they find is unreliable.',
              marks: 1, lines: 2,
              scheme: 'The masses before and after agree to three significant figures, so rounding each one changes their small difference by several percent (1)'
            },
            {
              part: 'Most of the energy released appears as kinetic energy of the xenon and strontium nuclei. Explain why these two nuclei fly apart.',
              marks: 2, lines: 3,
              scheme: ['Both nuclei are positively charged and start almost touching (1)', 'They repel each other electrically, and the electric potential energy becomes kinetic energy as they separate (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the binding energy per nucleon of nuclei varies with nucleon number \\(A\\).',
          body: [
            {
              figure: 'graph', size: [100, 40],
              x: { min: 0, max: 250, major: 50, minor: 5, label: 'Nucleon number *A*', decimals: 0 },
              y: { min: 0, max: 10, major: 2, minor: 4, label: 'Binding energy per nucleon / MeV', decimals: 0 },
              path: [[2, 1.1], [3, 2.6], [4, 7.07], [5, 5.5], [6, 5.33], [8, 6.0], [12, 7.68], [16, 7.98], [20, 8.03], [30, 8.45], [40, 8.55], [56, 8.79], [80, 8.71], [100, 8.6], [140, 8.38], [180, 8.05], [210, 7.85], [240, 7.55]]
            },
            {
              part: 'Use the graph to explain why energy is released when a nucleus with \\(A\\) about 240 splits into two nuclei of similar size.',
              marks: 2, lines: 3,
              scheme: ['The products, with \\(A\\) about 120, have a greater binding energy per nucleon than the heavy nucleus (1)', 'So the total binding energy increases, and the increase is the energy released (1)']
            },
            { p: 'Plutonium-239 can split as \\({}^{1}_{0}\\mathrm{n} + {}^{239}_{94}\\mathrm{Pu} \\rightarrow {}^{134}_{54}\\mathrm{Xe} + {}^{103}_{40}\\mathrm{Zr} + 3\\,{}^{1}_{0}\\mathrm{n}\\).' },
            { table: { head: ['Nucleus', '\\({}^{239}_{94}\\mathrm{Pu}\\)', '\\({}^{134}_{54}\\mathrm{Xe}\\)', '\\({}^{103}_{40}\\mathrm{Zr}\\)'], rows: [['Binding energy per nucleon / MeV', '7.56', '8.41', '8.53']] } },
            {
              part: 'Calculate the energy released in this fission.',
              marks: 3, lines: 4,
              scheme: ['Before: \\(239 \\times 7.56 = 1807\\)~MeV (1)', 'After: \\(134 \\times 8.41 + 103 \\times 8.53 = 1127 + 879 = 2006\\)~MeV (1)', 'Energy released \\(= 2006 - 1807\\) = **199~MeV** (1). Free neutrons have no binding energy.']
            },
            {
              part: 'Explain why the binding energy per nucleon decreases for nuclei with \\(A\\) greater than about 60.',
              marks: 2, lines: 3,
              scheme: ['The strong force acts only between neighboring nucleons, so its effect per nucleon stops growing (1)', 'Every proton repels every other proton across the whole nucleus, so the repulsion grows with size and the nucleons are less tightly bound (1)']
            }
          ]
        },
        'break',
        {
          text: 'The neutrons released in fission are fast, with kinetic energies of about 1~MeV. In a reactor they are slowed until they are in thermal equilibrium with a moderator at 300~K.',
          body: [
            {
              part: 'Explain why a slow neutron can enter a uranium nucleus easily, while a slow proton cannot.',
              marks: 2, lines: 4,
              scheme: ['The neutron is uncharged, so it is not repelled by the nucleus and reaches it, where the strong force acts (1)', 'The proton is repelled by the positive nucleus; it needs a large kinetic energy, about 15~MeV, to reach it (1)']
            },
            {
              part: 'Show that the mean kinetic energy of a neutron at 300~K is about 0.04~eV.',
              marks: 2, lines: 4,
              scheme: ['\\(\\bar{E}_\\mathrm{k} = \\tfrac{3}{2} k_\\mathrm{B} T = 1.5 \\times (1.38 \\times 10^{-23}) \\times 300 = 6.2 \\times 10^{-21}\\)~J (1)', '\\(\\dfrac{6.2 \\times 10^{-21}}{1.60 \\times 10^{-19}}\\) = 0.039~eV (1)']
            },
            {
              part: 'Calculate the speed of a neutron with this kinetic energy.',
              marks: 2, lines: 3,
              scheme: ['\\(E_\\mathrm{k} = \\tfrac{1}{2}mv^{2}\\), so \\(v = \\sqrt{\\dfrac{2E_\\mathrm{k}}{m}} = \\sqrt{\\dfrac{2 \\times (6.21 \\times 10^{-21})}{1.675 \\times 10^{-27}}}\\) (1); = **\\(2.7 \\times 10^{3}\\)~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'A free neutron decays with a half-life of about 10 minutes. Explain why a reactor cannot be kept running by drawing on a store of neutrons made earlier, but relies on the neutrons from fissions.',
              marks: 1, lines: 3,
              scheme: 'Stored neutrons would decay away in minutes, so the neutrons for each fission must come from the fissions just before it (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Each fission of a plutonium-239 nucleus releases two or three neutrons.',
          body: [
            {
              part: 'Outline what is meant by a chain reaction.',
              marks: 2, lines: 3,
              scheme: ['The neutrons released by one fission go on to cause further fissions (1)', 'which release more neutrons, so the reaction keeps itself going (1)']
            },
            {
              part: 'Explain, with reference to the volume and the surface area of the fuel, why there is a critical mass for a chain reaction.',
              marks: 3, lines: 6,
              scheme: ['Neutrons are released throughout the volume, which grows as \\(r^{3}\\) (1)', 'They escape through the surface, which grows only as \\(r^{2}\\) (1)', 'Above the critical mass enough neutrons stay inside for each fission to cause, on average, at least one more (1)']
            },
            {
              part: 'The critical mass of a bare sphere of plutonium-239 is about 10~kg. The density of plutonium is \\(1.98 \\times 10^{4}\\)~kg~m^{-3}. Calculate the diameter of the sphere.',
              marks: 2, lines: 4,
              scheme: ['\\(V = \\dfrac{m}{\\rho} = \\dfrac{10}{1.98 \\times 10^{4}} = 5.05 \\times 10^{-4}\\)~m^{3} (1)', '\\(V = \\tfrac{4}{3}\\pi r^{3}\\), so \\(r = \\sqrt[3]{\\dfrac{3V}{4\\pi}} = 0.049\\)~m; diameter = **0.099~m** (1)']
            },
            {
              part: 'Explain why surrounding the plutonium with a layer that reflects neutrons reduces the critical mass.',
              marks: 1, lines: 3,
              scheme: 'Neutrons that would have escaped are sent back into the fuel, so fewer are lost and a smaller mass can keep the chain going (1)'
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows a pressurized-water reactor: P are the control rods, Q is the water in the core, which is both the moderator and the coolant, R is the heat exchanger and S is the shielding.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="112mm" height="61.6mm" viewBox="0 0 150 82.5"><g font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><g transform="translate(0,6)">'
              + '<rect x="3" y="4" width="58" height="64" fill="#e4e4e4" stroke="#1b1b1b" stroke-width="0.3"/>'
              + '<rect x="11" y="14" width="34" height="48" rx="5" fill="#fff" stroke="#1b1b1b" stroke-width="0.5"/>'
              + '<line x1="16" y1="28" x2="16" y2="58" stroke="#1b1b1b" stroke-width="1.4"/><line x1="22" y1="28" x2="22" y2="58" stroke="#1b1b1b" stroke-width="1.4"/><line x1="28" y1="28" x2="28" y2="58" stroke="#1b1b1b" stroke-width="1.4"/><line x1="34" y1="28" x2="34" y2="58" stroke="#1b1b1b" stroke-width="1.4"/><line x1="40" y1="28" x2="40" y2="58" stroke="#1b1b1b" stroke-width="1.4"/>'
              + '<line x1="17" y1="7" x2="39" y2="7" stroke="#1b1b1b" stroke-width="0.6"/><line x1="19" y1="7" x2="19" y2="40" stroke="#888" stroke-width="1.2"/><line x1="25" y1="7" x2="25" y2="40" stroke="#888" stroke-width="1.2"/><line x1="31" y1="7" x2="31" y2="40" stroke="#888" stroke-width="1.2"/><line x1="37" y1="7" x2="37" y2="40" stroke="#888" stroke-width="1.2"/>'
              + '<polyline points="45,20 74,20" fill="none" stroke="#1b1b1b" stroke-width="0.8"/><polyline points="74,56 45,56" fill="none" stroke="#1b1b1b" stroke-width="0.8"/><circle cx="66" cy="56" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/>'
              + '<rect x="74" y="10" width="18" height="52" rx="3" fill="#fff" stroke="#1b1b1b" stroke-width="0.5"/>'
              + '<polyline points="74,20 88,23 78,27 88,31 78,35 88,39 78,43 88,47 78,51 88,54 74,56" fill="none" stroke="#1b1b1b" stroke-width="0.5"/>'
              + '<polyline points="83,10 83,4 106,4 106,13" fill="none" stroke="#1b1b1b" stroke-width="0.8"/>'
              + '<polygon points="100,15 116,10 116,32 100,27" fill="#fff" stroke="#1b1b1b" stroke-width="0.5"/><line x1="116" y1="21" x2="124" y2="21" stroke="#1b1b1b" stroke-width="0.8"/>'
              + '<rect x="124" y="14" width="18" height="14" rx="1.5" fill="#fff" stroke="#1b1b1b" stroke-width="0.5"/>'
              + '<polyline points="108,29.5 108,42" fill="none" stroke="#1b1b1b" stroke-width="0.8"/><rect x="100" y="42" width="18" height="14" rx="1" fill="#fff" stroke="#1b1b1b" stroke-width="0.5"/><polyline points="100,52 92,52" fill="none" stroke="#1b1b1b" stroke-width="0.8"/>'
              + '<text x="20" y="-1.5" font-size="3.6" font-weight="bold">P</text><line x1="21.5" y1="-0.5" x2="25" y2="6.5" stroke="#1b1b1b" stroke-width="0.25"/>'
              + '<text x="7" y="74.5" font-size="3.6" font-weight="bold">Q</text><line x1="8.5" y1="71" x2="13.5" y2="48" stroke="#1b1b1b" stroke-width="0.25"/>'
              + '<text x="24" y="74.5" font-size="3.1">fuel rods</text><line x1="30" y1="71" x2="34" y2="58.5" stroke="#1b1b1b" stroke-width="0.25"/>'
              + '<text x="54" y="74.5" font-size="3.6" font-weight="bold">S</text><line x1="55" y1="71" x2="57" y2="64" stroke="#1b1b1b" stroke-width="0.25"/>'
              + '<text x="82" y="70" font-size="3.6" font-weight="bold">R</text><line x1="83" y1="66.5" x2="83" y2="62" stroke="#1b1b1b" stroke-width="0.25"/>'
              + '<text x="63" y="63" font-size="3.1">pump</text><text x="88" y="2.5" font-size="3.1">steam</text>'
              + '<text x="110" y="38" font-size="3.1">turbine</text><text x="124" y="33" font-size="3.1">generator</text><text x="100" y="61" font-size="3.1">condenser</text>'
              + '</g></g></svg>' },
            {
              part: 'Outline the role of the water Q as the moderator and as the coolant.',
              marks: 2, lines: 3,
              scheme: ['Moderator: neutrons collide with the light hydrogen nuclei and slow down, so they are more likely to cause fission (1)', 'Coolant: it carries thermal energy away from the fuel rods to the heat exchanger (1)']
            },
            {
              part: 'Explain how the control rods P are used to keep the power of the reactor constant.',
              marks: 2, lines: 3,
              scheme: ['The rods absorb neutrons (1)', 'They are moved in or out so that, on average, exactly one neutron from each fission causes another fission (1)']
            },
            {
              part: 'Explain why the water from the core does not itself go to the turbine.',
              marks: 2, lines: 3,
              scheme: ['The water that flows through the core becomes radioactive (1)', 'In the heat exchanger R it heats a separate supply of water, which never touches the core, to make the steam (1)']
            },
            {
              part: 'In an emergency the control rods are dropped fully into the core. Explain why the core must still be cooled afterwards.',
              marks: 2, lines: 3,
              scheme: ['The chain reaction stops, but the fission products in the fuel go on decaying (1)', 'Their decay goes on releasing thermal energy, a few percent of full power, enough to melt the core without cooling (1)']
            }
          ]
        },
        'break',
        {
          text: 'A nuclear power station has an electrical output of 800~MW. Each year its reactor uses 25 tonnes of fuel that is 3.8% uranium-235 by mass. Assume that all of the uranium-235 undergoes fission, releasing 200~MeV per fission, and that the rest of the fuel releases no energy.',
          body: [
            {
              part: 'Outline the energy transfers from a fission in the fuel to the electrical output of the station.',
              marks: 2, lines: 3,
              scheme: ['Kinetic energy of the fragments becomes thermal energy of the fuel and then of the coolant (1)', 'Steam turns the turbine, kinetic energy, and the generator converts it to electrical energy (1)']
            },
            {
              part: 'Show that about \\(2.4 \\times 10^{27}\\) nuclei of uranium-235 undergo fission each year.',
              marks: 2, lines: 3,
              scheme: ['Mass of uranium-235 \\(= 0.038 \\times 25\\,000 = 950\\)~kg (1)', '\\(N = \\dfrac{950}{235 \\times (1.661 \\times 10^{-27})} = 2.43 \\times 10^{27}\\) (1)']
            },
            {
              part: 'Determine the mean thermal power produced in the reactor. One year is \\(3.16 \\times 10^{7}\\)~s.',
              marks: 2, lines: 3,
              scheme: ['Energy per year \\(= (2.43 \\times 10^{27}) \\times (200 \\times (1.60 \\times 10^{-13})) = 7.8 \\times 10^{16}\\)~J (1)', '\\(P = \\dfrac{E}{t} = \\dfrac{7.8 \\times 10^{16}}{3.16 \\times 10^{7}}\\) = **\\(2.5 \\times 10^{9}\\)~W** (1)']
            },
            {
              part: 'Calculate the efficiency of the power station.',
              marks: 1, lines: 2,
              scheme: '\\(\\eta = \\dfrac{P_\\mathrm{out}}{P_\\mathrm{in}} = \\dfrac{8.0 \\times 10^{8}}{2.5 \\times 10^{9}}\\) = **0.32** (1). Allow ecf.'
            },
            {
              part: 'Burning coal releases \\(3.0 \\times 10^{7}\\)~J per kilogram. Calculate the mass of coal that would release the same thermal energy each year.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{7.8 \\times 10^{16}}{3.0 \\times 10^{7}}\\) = **\\(2.6 \\times 10^{9}\\)~kg**, about \\(10^{5}\\) times the mass of the fuel (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A uranium-235 nucleus has 92 protons and 143 neutrons. One of its fission fragments is xenon-140, \\({}^{140}_{54}\\mathrm{Xe}\\). Stable nuclei of this size have about 1.4 neutrons per proton.',
          body: [
            {
              part: 'Calculate the ratio \\(\\dfrac{\\text{neutrons}}{\\text{protons}}\\) for uranium-235 and for xenon-140.',
              marks: 1, lines: 2,
              scheme: 'Uranium-235: \\(\\dfrac{143}{92} = 1.55\\); xenon-140: \\(\\dfrac{86}{54} = 1.59\\) (1)'
            },
            {
              part: 'Hence explain why fission fragments are radioactive, and state the decay they mostly undergo.',
              marks: 2, lines: 4,
              scheme: ['The fragments keep the high neutron-to-proton ratio of uranium, well above the stable value of about 1.4 for their size, so they are unstable (1)', 'They undergo beta-minus decay, which turns a neutron into a proton (1)']
            },
            {
              part: 'Xenon-140 decays to an isotope of cesium (Cs). Write the equation for this decay.',
              marks: 2, lines: 2,
              scheme: ['\\({}^{140}_{54}\\mathrm{Xe} \\rightarrow {}^{140}_{55}\\mathrm{Cs} + {}^{0}_{-1}\\mathrm{e} + \\bar{\\nu}_\\mathrm{e}\\)', 'Cesium-140 with correct nucleon and proton numbers (1); electron and antineutrino (1)']
            },
            {
              part: 'Fresh uranium fuel can be handled with gloves, but spent fuel taken from a reactor would deliver a fatal dose in minutes. Explain this difference.',
              marks: 2, lines: 4,
              scheme: ['Uranium has a very long half-life, so its activity is low (1)', 'Spent fuel is full of fission products with short half-lives, so its activity is very high, with penetrating gamma rays (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table shows the activity of the strontium-90 in a sample of nuclear waste over 100 years.',
          body: [
            { table: { head: ['Time / years', '0', '10', '20', '40', '60', '80', '100'], rows: [['Activity / TBq', '600', '472', '372', '231', '143', '89', '55']] } },
            {
              figure: 'graph', size: [110, 48],
              x: { min: 0, max: 100, major: 20, minor: 4, label: 'Time / years', decimals: 0 },
              y: { min: 0, max: 600, major: 100, minor: 5, label: 'Activity / TBq', decimals: 0 }
            },
            {
              part: 'Plot the data on the grid and draw a smooth curve through the points.',
              marks: 2,
              scheme: 'All points plotted correctly (1); smooth curve through them (1)'
            },
            {
              part: 'Use your graph to determine the half-life of strontium-90.',
              marks: 2, lines: 3,
              scheme: ['Time for the activity to fall from 600 to 300~TBq, or from any value to half of it (1)', '**29 years** (allow 27 to 31) (1)']
            },
            {
              part: 'Use your answer to (b) to calculate the activity after 145 years.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{145}{29} = 5\\) half-lives: \\(\\dfrac{600}{2^{5}}\\) = **19~TBq** (1). Allow ecf.'
            },
            {
              part: 'Spent fuel may finally be buried deep underground in stable rock. Discuss one advantage and one concern of this long-term storage.',
              marks: 2, lines: 3,
              scheme: ['Advantage: the waste is isolated from people and groundwater by rock stable for millions of years; the volume is small (1)', 'Concern: it must stay safe for tens of thousands of years, longer than any prediction can be tested or any warning understood (1)']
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
          text: 'A moderator slows neutrons by elastic collisions. In a head-on elastic collision between a neutron and a stationary nucleus of nucleon number \\(A\\), the neutron keeps a fraction \\(f = \\left(\\dfrac{A - 1}{A + 1}\\right)^{2}\\) of its kinetic energy.',
          body: [
            {
              part: 'Calculate \\(f\\) for hydrogen-1, carbon-12 and uranium-238, and use your answers to explain why a moderator is made of light nuclei.',
              marks: 3, lines: 4,
              scheme: ['Hydrogen-1: \\(f = 0\\); carbon-12: \\(f = \\left(\\dfrac{11}{13}\\right)^{2} = 0.72\\) (1)', 'Uranium-238: \\(f = \\left(\\dfrac{237}{239}\\right)^{2} = 0.98\\) (1)', 'A neutron bouncing off a heavy nucleus keeps almost all its energy; off a light nucleus, close to its own mass, it loses a large fraction in each collision (1)']
            },
            {
              part: 'A neutron is released with 2.0~MeV and must be slowed to 0.025~eV. Determine the number of head-on collisions with carbon-12 nuclei needed.',
              marks: 3, lines: 4,
              scheme: ['After \\(n\\) collisions \\(E = E_{0} f^{\\,n}\\), so \\(0.716^{\\,n} = \\dfrac{0.025}{2.0 \\times 10^{6}} = 1.25 \\times 10^{-8}\\) (1)', '\\(n = \\dfrac{\\ln(1.25 \\times 10^{-8})}{\\ln 0.716}\\) (1)', '= 54.5, so **55 collisions** (1). Allow ecf.']
            },
            {
              part: 'In real graphite a neutron needs about 115 collisions. Suggest why the model in (b) underestimates the number.',
              marks: 1, lines: 2,
              scheme: 'Most collisions are glancing, not head-on, so the neutron loses less energy in each (1)'
            },
            {
              part: 'Hydrogen would seem to be the ideal moderator, but hydrogen nuclei sometimes capture neutrons. Explain why reactors moderated by ordinary water need fuel enriched in uranium-235, while some graphite-moderated reactors can use natural uranium.',
              marks: 2, lines: 3,
              scheme: ['Neutrons captured by hydrogen are lost to the chain reaction (1)', 'More uranium-235 is needed so that, on average, one neutron per fission still causes another; carbon captures far fewer neutrons (1)']
            }
          ]
        },
        'break',
        {
          text: 'In a reactor, \\(k\\) is the average number of neutrons from one fission that go on to cause another fission. After \\(n\\) generations the rate of fission, and so the power, is multiplied by \\(k^{n}\\). Most neutrons are released at the instant of fission, and the time from one generation to the next is then \\(1.0 \\times 10^{-4}\\)~s. A small fraction of neutrons is released seconds later by the decay of fission products, which makes the average time between generations 0.085~s.',
          body: [
            {
              part: 'The operators raise \\(k\\) from 1.0000 to 1.0005. Calculate the factor by which the power would increase in 1.0~s if every generation took \\(1.0 \\times 10^{-4}\\)~s.',
              marks: 2, lines: 3,
              scheme: ['\\(n = \\dfrac{1.0}{1.0 \\times 10^{-4}} = 1.0 \\times 10^{4}\\) generations (1)', '\\(1.0005^{\\,10\\,000}\\) = **150** (1)']
            },
            {
              part: 'Calculate the factor by which the power increases in 1.0~s, and in 60~s, with the average time between generations of 0.085~s.',
              marks: 2, lines: 3,
              scheme: ['1.0~s: \\(n = 11.8\\), \\(1.0005^{\\,11.8}\\) = **1.006** (1)', '60~s: \\(n = 706\\), \\(1.0005^{\\,706}\\) = **1.42** (1)']
            },
            {
              part: 'Control rods take a few seconds to move. Use your answers to explain why the delayed neutrons make it possible to control the reactor.',
              marks: 2, lines: 3,
              scheme: ['With prompt neutrons alone the power would grow 150 times in a second, far faster than the rods can respond (1)', 'The delayed neutrons slow the growth to under 1% a second, giving time to move the rods and bring \\(k\\) back to 1 (1)']
            },
            {
              part: 'A reactor running at a thermal power of 3000~MW is shut down. The decay of its fission products still releases 6.5% of this power. Determine the mass of water that would boil away each second if the cooling pumps failed. Assume the water is already at its boiling point. The specific latent heat of vaporization of water is \\(2.26 \\times 10^{6}\\)~J~kg^{-1}.',
              marks: 2, lines: 3,
              scheme: ['Power \\(= 0.065 \\times (3.0 \\times 10^{9}) = 1.95 \\times 10^{8}\\)~W (1)', '\\(Q = mL\\), so \\(\\dfrac{m}{t} = \\dfrac{P}{L} = \\dfrac{1.95 \\times 10^{8}}{2.26 \\times 10^{6}}\\) = **86~kg~s^{-1}** (1)']
            }
          ]
        }
      ]
    }
  ]
});
