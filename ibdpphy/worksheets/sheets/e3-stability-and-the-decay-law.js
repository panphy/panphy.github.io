// E.3 deck slides 37–50 (Part 4, Additional HL): evidence for the strong nuclear force, neutrons and stability, discrete
// nuclear energy levels, the beta spectrum and the neutrino, the decay constant and the decay law, activity and
// half-life, the decay law at any time, activity from the number of nuclei and the straight-line graph of ln A against t.
// HL practice for students in their own time.
const nzGrid = (() => {
  const x0 = 14, y0 = 4, s = 6, n = 9;
  let g = '';
  for (let i = 0; i <= n; i++) {
    g += `<line x1="${x0 + i * s}" y1="${y0}" x2="${x0 + i * s}" y2="${y0 + n * s}" stroke="#c4c9ce" stroke-width="0.2"/>`;
    g += `<line x1="${x0}" y1="${y0 + i * s}" x2="${x0 + n * s}" y2="${y0 + i * s}" stroke="#c4c9ce" stroke-width="0.2"/>`;
  }
  const bx = x0 + n * s, by = y0 + n * s;
  g += `<line x1="${x0}" y1="${by}" x2="${bx + 4}" y2="${by}" stroke="#1b1b1b" stroke-width="0.35"/>`;
  g += `<polyline points="${bx + 2},${by - 1.2} ${bx + 4},${by} ${bx + 2},${by + 1.2}" fill="none" stroke="#1b1b1b" stroke-width="0.35"/>`;
  g += `<line x1="${x0}" y1="${by}" x2="${x0}" y2="${y0 - 3}" stroke="#1b1b1b" stroke-width="0.35"/>`;
  g += `<polyline points="${x0 - 1.2},${y0 - 1} ${x0},${y0 - 3} ${x0 + 1.2},${y0 - 1}" fill="none" stroke="#1b1b1b" stroke-width="0.35"/>`;
  const px = x0 + 4 * s, py = y0 + 5 * s;
  g += `<circle cx="${px}" cy="${py}" r="1.1" fill="#1b1b1b"/>`;
  g += `<text x="${px + 1.5}" y="${py - 1.5}" font-size="3.3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text>`;
  g += `<text x="${x0 + n * s / 2}" y="${by + 6}" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Proton number Z</text>`;
  g += `<text x="0" y="0" font-size="3.3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b" transform="translate(${x0 - 4} ${y0 + n * s / 2}) rotate(-90)">Neutron number N</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="76mm" height="66mm" viewBox="0 0 76 66">${g}</svg>`;
})();

const silverRate = (t) => 600 * Math.pow(2, -t / 25) + 150 * Math.pow(2, -t / 150);

Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Stability and the decay law',
  file: 'E.3 - Stability and the Decay Law',
  footer: 'Stability and the Decay Law, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Take one year as \\(3.16 \\times 10^{7}\\)~s.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'For nuclei with nucleon numbers above about 60, the binding energy per nucleon is roughly constant. What does this suggest about the strong nuclear force?',
          options: [
            'It is repulsive at short range.',
            'It acts only between neighboring nucleons.',
            'It acts only between protons.',
            'It is weaker than the electric force.'
          ],
          answer: 'B',
          scheme: 'Each nucleon is bound only to its neighbors, so adding nucleons does not raise the binding energy per nucleon.'
        },
        {
          text: 'What is the approximate ratio \\(\\dfrac{N}{Z}\\) for light stable nuclei and for the heaviest stable nuclei?',
          optionHead: ['Light stable nuclei', 'Heaviest stable nuclei'],
          options: [
            ['1', '1'],
            ['1', '1.5'],
            ['1.5', '1'],
            ['0.7', '1.5']
          ],
          answer: 'B',
          scheme: 'Heavy nuclei need extra neutrons to hold their protons in.'
        },
        {
          text: 'A nuclide lies above the band of stability on a chart of neutron number \\(N\\) against proton number \\(Z\\). How is it most likely to decay?',
          options: ['alpha', 'beta-minus', 'beta-plus', 'gamma'],
          columns: 2,
          answer: 'B',
          scheme: 'It has too many neutrons: beta-minus turns a neutron into a proton.'
        },
        'break',
        {
          text: 'Oxygen-15, \\({}^{15}_{8}\\mathrm{O}\\), is unstable. Which statement is correct?',
          options: [
            'It has too many neutrons and decays by beta-minus emission.',
            'It has too few neutrons and decays by beta-plus emission.',
            'It has too few neutrons and decays by alpha emission.',
            'It has too many protons and decays by gamma emission.'
          ],
          answer: 'B',
          scheme: '\\(N = 7\\), \\(Z = 8\\): too few neutrons, so a proton becomes a neutron.'
        },
        {
          text: 'An alpha decay leaves the daughter nucleus in an excited state. What is emitted when the daughter falls to its ground state?',
          options: [
            'a gamma photon with one definite energy',
            'a gamma photon with any energy up to a maximum',
            'an electron and an antineutrino',
            'a second alpha particle'
          ],
          answer: 'A',
          scheme: 'The photon energy equals the difference between two discrete nuclear levels.'
        },
        {
          text: 'A nuclide emits alpha particles of two energies, 6.05~MeV and 5.77~MeV. Ignoring recoil, what energy of gamma photon is expected?',
          options: ['0.28~MeV', '5.77~MeV', '6.05~MeV', '11.8~MeV'],
          columns: 2,
          answer: 'A',
          scheme: 'The difference, \\(6.05 - 5.77\\) = 0.28~MeV, is the energy of the excited state.'
        },
        {
          text: 'Why do beta particles from one nuclide have a continuous range of energies?',
          options: [
            'The parent nucleus has a continuous range of energy levels.',
            'The energy released is shared with an antineutrino or a neutrino.',
            'The beta particles lose energy in the source.',
            'The daughter nucleus emits a gamma photon.'
          ],
          answer: 'B',
          scheme: 'Three bodies can share the energy and momentum in endless ways.'
        },
        {
          text: 'In a beta-minus decay the maximum kinetic energy of the electron is 1.71~MeV. One electron has 0.50~MeV. What is the energy of the antineutrino emitted with it? Ignore the recoil of the nucleus.',
          options: ['0.50~MeV', '1.21~MeV', '1.71~MeV', '2.21~MeV'],
          columns: 2,
          answer: 'B',
          scheme: 'The two share 1.71~MeV: \\(1.71 - 0.50\\) = 1.21~MeV.'
        },
        'break',
        {
          text: 'What is the decay constant \\(\\lambda\\)?',
          options: [
            'the time for half of the nuclei to decay',
            'the number of decays per second',
            'the probability that a nucleus decays in unit time',
            'the fraction of the nuclei left after one half-life'
          ],
          answer: 'C',
          scheme: 'Its unit is s^{-1} (or any inverse time).'
        },
        {
          text: 'A nuclide has a half-life of 10~s. What is its decay constant?',
          options: ['0.069~s^{-1}', '0.10~s^{-1}', '6.9~s^{-1}', '14~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\lambda = \\dfrac{\\ln 2}{T_{\\frac{1}{2}}} = \\dfrac{0.693}{10}\\) = 0.069~s^{-1}.'
        },
        {
          text: 'A sample contains \\(5.0 \\times 10^{10}\\) undecayed nuclei with a decay constant of \\(2.0 \\times 10^{-3}\\)~s^{-1}. What is its activity?',
          options: ['\\(4.0 \\times 10^{-14}\\)~Bq', '\\(2.5 \\times 10^{7}\\)~Bq', '\\(1.0 \\times 10^{8}\\)~Bq', '\\(2.5 \\times 10^{13}\\)~Bq'],
          columns: 2,
          answer: 'C',
          scheme: '\\(A = \\lambda N = (2.0 \\times 10^{-3}) \\times (5.0 \\times 10^{10})\\) = \\(1.0 \\times 10^{8}\\)~Bq.'
        },
        {
          text: 'What fraction of the original nuclei remains undecayed after a time \\(t = \\frac{1}{\\lambda}\\)?',
          options: ['0.37', '0.50', '0.63', '0.69'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\frac{N}{N_{0}} = e^{-\\lambda t} = e^{-1}\\) = 0.37.'
        },
        {
          text: 'Samples X and Y contain equal numbers of undecayed nuclei. The half-life of X is twice the half-life of Y. What is \\(\\dfrac{\\text{activity of X}}{\\text{activity of Y}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'B',
          scheme: '\\(A = \\lambda N\\) and \\(\\lambda\\) is inversely proportional to the half-life.'
        },
        'break',
        {
          text: 'A graph of \\(\\ln A\\) against time is a straight line for sample X. Sample Y is the same nuclide with twice the initial activity. How does the line for Y compare with the line for X?',
          optionHead: ['Gradient', 'Intercept on the \\(\\ln A\\) axis'],
          options: [
            ['the same', 'greater by \\(\\ln 2\\)'],
            ['the same', 'twice as large'],
            ['twice as steep', 'the same'],
            ['twice as steep', 'greater by \\(\\ln 2\\)']
          ],
          answer: 'A',
          scheme: '\\(\\ln A = \\ln A_{0} - \\lambda t\\): same \\(\\lambda\\), and \\(\\ln (2A_{0}) = \\ln A_{0} + \\ln 2\\).'
        },
        {
          text: 'On a graph of \\(\\ln A\\) against time, \\(\\ln A\\) falls from 8.0 to 5.0 in 30~minutes. What is the half-life?',
          options: ['0.10~minutes', '4.3~minutes', '6.9~minutes', '10~minutes'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\lambda = \\dfrac{3.0}{30}\\) = 0.10~min^{-1}; \\(T_{\\frac{1}{2}} = \\dfrac{0.693}{0.10}\\) = 6.9~minutes.'
        },
        {
          text: 'A nuclide has a decay constant of 0.10~day^{-1}. What fraction of a sample decays in 20~days?',
          options: ['0.14', '0.50', '0.86', '2.0'],
          columns: 2,
          answer: 'C',
          scheme: '\\(1 - e^{-0.10 \\times 20} = 1 - e^{-2.0}\\) = 0.86. \\(\\lambda t\\) is not a probability when it is not small.'
        },
        {
          text: 'Which change makes the activity of a sample of a nuclide twice as large at the same moment?',
          options: [
            'doubling the time since the sample was made',
            'doubling the number of undecayed nuclei',
            'doubling the temperature of the sample',
            'doubling the half-life of the nuclide'
          ],
          answer: 'B',
          scheme: '\\(A = \\lambda N\\), and \\(\\lambda\\) is fixed for a nuclide.'
        },
        {
          text: 'Uranium-238 is only weakly radioactive. Why?',
          options: [
            'It emits only alpha particles.',
            'Its half-life is very long, so its decay constant is very small.',
            'It has too few nuclei in a typical sample.',
            'Its nuclei have a small binding energy per nucleon.'
          ],
          answer: 'B',
          scheme: 'For the same \\(N\\), a small \\(\\lambda\\) gives a small activity.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'Several pieces of evidence point to a strong nuclear force that is attractive and short range.',
          body: [
            {
              part: 'Calculate the electric force between two protons 3.0~fm apart.',
              marks: 2, lines: 3,
              scheme: ['\\(F = k\\dfrac{q_{1}q_{2}}{r^{2}}\\) (1)', '\\(F = \\dfrac{(8.99 \\times 10^{9}) \\times (1.60 \\times 10^{-19})^{2}}{(3.0 \\times 10^{-15})^{2}}\\) = **26~N** (1)']
            },
            {
              part: 'Outline why the existence of stable nuclei is evidence for the strong nuclear force.',
              marks: 1, lines: 2,
              scheme: 'Protons in a nucleus repel with large forces, so an attraction stronger than this must hold them together (1)'
            },
            {
              part: 'For nuclei with \\(A\\) greater than about 60, the binding energy per nucleon stays close to 8~MeV. Explain how this shows that the strong force is short range.',
              marks: 3, lines: 5,
              scheme: ['If every nucleon attracted every other, the number of bonds would grow as about \\(A^{2}\\) (1)', 'The binding energy per nucleon would then grow in proportion to \\(A\\) (1)', 'It is constant, so each nucleon is bound only to the few nucleons next to it: the force saturates (1)']
            },
            {
              part: 'Explain why the binding energy per nucleon falls slowly for the heaviest nuclei.',
              marks: 2, lines: 4,
              scheme: ['The electric repulsion is long range: every proton repels every other proton (1)', 'The repulsion grows faster than the number of nucleons, so it reduces the binding energy per nucleon (1)']
            }
          ]
        },
        'break',
        {
          text: 'Stable light nuclei have about equal numbers of neutrons and protons. Stable heavy nuclei have more neutrons than protons.',
          body: [
            {
              part: 'There are no stable nuclides with \\(Z\\) greater than 82, however many neutrons they have. Explain why.',
              marks: 2, lines: 3,
              scheme: ['Every proton repels every other proton, so the total repulsion grows faster than \\(Z\\); each nucleon is attracted only by its neighbors (1)', 'Beyond \\(Z\\) = 82 extra neutrons can no longer make up for the repulsion, so emitting charge, by alpha decay, releases energy (1)']
            },
            {
              part: 'Sodium-24, \\({}^{24}_{11}\\mathrm{Na}\\), lies above the band of stability. State its decay mode and write the equation for the decay. Magnesium is element 12.',
              marks: 2, lines: 3,
              scheme: ['Beta-minus: too many neutrons (1)', '\\({}^{24}_{11}\\mathrm{Na} \\rightarrow {}^{24}_{12}\\mathrm{Mg} + {}^{0}_{-1}\\mathrm{e} + \\bar{\\nu}_{\\mathrm{e}}\\) (1)']
            },
            {
              part: 'Oxygen-15, \\({}^{15}_{8}\\mathrm{O}\\), lies below the band of stability. State its decay mode and write the equation for the decay. Nitrogen is element 7.',
              marks: 2, lines: 3,
              scheme: ['Beta-plus: too few neutrons (1)', '\\({}^{15}_{8}\\mathrm{O} \\rightarrow {}^{15}_{7}\\mathrm{N} + {}^{0}_{+1}\\mathrm{e} + \\nu_{\\mathrm{e}}\\) (1)']
            },
            { svg: nzGrid },
            {
              part: 'The grid shows a small part of a chart of neutron number against proton number, with one square for each unit. A heavy nuclide is at P. Draw an arrow from P to show the daughter after a beta-minus decay, and another to show the daughter after an alpha decay. Label each arrow.',
              marks: 2,
              scheme: ['Beta-minus: one square right and one square down (1)', 'Alpha: two squares left and two squares down (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Thorium-228 decays by alpha emission to radium-224. The alpha particles have one of two kinetic energies, 5.423~MeV or 5.340~MeV. After the lower-energy alpha emission, the radium nucleus emits a gamma photon.',
          body: [
            {
              part: 'Explain how the alpha energies show that the radium-224 nucleus has discrete energy levels.',
              marks: 2, lines: 4,
              scheme: ['The parent has a fixed energy; if the daughter could be left with any energy, the alpha energies would be continuous (1)', 'Only two values occur, so the daughter is left in its ground state or one excited state of definite energy (1)']
            },
            {
              figure: 'energyLevels', even: true, height: 34,
              levels: [['', 3, 'thorium-228'], ['', 1, 'radium-224, excited state'], ['', 0, 'radium-224, ground state']]
            },
            {
              part: 'On the diagram, which is not to scale, draw arrows to show the two alpha decays and the gamma emission. Label each arrow.',
              marks: 2,
              scheme: ['Two alpha arrows from thorium-228, one to each radium-224 level (1)', 'Gamma arrow from the excited state to the ground state (1)']
            },
            {
              part: 'Estimate the energy of the gamma photon.',
              marks: 1, lines: 2,
              scheme: '\\(5.423 - 5.340\\) = **0.083~MeV** (1)'
            },
            {
              part: 'The measured gamma energy is 0.084~MeV, slightly more than your answer. Suggest why.',
              marks: 1, lines: 2,
              scheme: 'The radium nucleus recoils, so the alpha energies are a little less than the energy released; the difference between the levels is slightly larger (1)'
            },
            {
              part: 'Calculate the wavelength of a gamma photon of energy 0.084~MeV.',
              marks: 2, lines: 3,
              scheme: ['\\(E = \\dfrac{hc}{\\lambda}\\), so \\(\\lambda = \\dfrac{hc}{E}\\) (1)', '\\(\\lambda = \\dfrac{(6.63 \\times 10^{-34}) \\times (3.00 \\times 10^{8})}{(0.084 \\times 10^{6}) \\times (1.60 \\times 10^{-19})}\\) = **\\(1.5 \\times 10^{-11}\\)~m** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Phosphorus-32 decays by beta-minus emission. The maximum kinetic energy of the beta particles is 1.71~MeV.',
          body: [
            {
              part: 'In the box, sketch a graph to show how the number of beta particles varies with their kinetic energy. Mark 1.71~MeV on the energy axis.',
              marks: 2, box: { height: 38 },
              scheme: ['A continuous curve from low energy up to 1.71~MeV (1)', 'A peak well below 1.71~MeV, with the curve meeting the axis at 1.71~MeV (1)']
            },
            {
              part: 'Explain why the shape of this spectrum led to the proposal that a third particle is emitted in beta decay.',
              marks: 2, lines: 4,
              scheme: ['The nucleus changes between two fixed energy levels, so the same energy is released in every decay (1)', 'With only two products, momentum and energy conservation would give every electron the same energy; a spread means a third particle takes a varying share (1)']
            },
            {
              part: 'A beta particle is detected with a kinetic energy of 0.65~MeV. Determine the energy of the antineutrino emitted with it. Ignore the recoil of the nucleus.',
              marks: 1, lines: 2,
              scheme: '\\(1.71 - 0.65\\) = **1.06~MeV** (1)'
            },
            {
              part: 'The antineutrino was proposed in 1930 but not detected until 1956. Suggest why it is so hard to detect.',
              marks: 1, lines: 2,
              scheme: 'It has no charge and almost no mass, so it hardly ever interacts with matter (1)'
            },
            {
              part: 'State how the energy spectrum of alpha particles from one nuclide differs from the beta spectrum.',
              marks: 1, lines: 2,
              scheme: 'The alpha spectrum is discrete: one or a few sharp energies (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A sealed jar contains a sample of radon-222, which has a half-life of 3.82~days. The initial activity of the sample is 2400~Bq.',
          body: [
            {
              part: 'Show that the decay constant of radon-222 is about \\(2.1 \\times 10^{-6}\\)~s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(T_{\\frac{1}{2}} = \\dfrac{\\ln 2}{\\lambda}\\), so \\(\\lambda = \\dfrac{\\ln 2}{T_{\\frac{1}{2}}}\\) (1)', '\\(\\lambda = \\dfrac{0.693}{3.82 \\times 86~400}\\) = \\(2.10 \\times 10^{-6}\\)~s^{-1} (1)']
            },
            {
              part: 'Calculate the initial number of radon-222 nuclei in the jar.',
              marks: 1, lines: 2,
              scheme: '\\(N = \\dfrac{A}{\\lambda} = \\dfrac{2400}{2.10 \\times 10^{-6}}\\) = **\\(1.1 \\times 10^{9}\\)** (1)'
            },
            {
              part: 'Calculate the activity after 10.0~days.',
              marks: 2, lines: 3,
              scheme: ['\\(A = A_{0} e^{-\\lambda t}\\), with \\(\\lambda = \\dfrac{0.693}{3.82}\\) = 0.181~day^{-1} (1)', '\\(A = 2400 \\times e^{-0.181 \\times 10.0}\\) = **390~Bq** (1)']
            },
            {
              part: 'Determine the time for the activity to fall to 5.0% of its initial value.',
              marks: 2, lines: 3,
              scheme: ['\\(e^{-\\lambda t} = 0.050\\), so \\(\\lambda t = \\ln 20\\) = 3.00 (1)', '\\(t = \\dfrac{3.00}{0.181}\\) = **16.5~days** (1)']
            },
            {
              part: 'A student says that the probability that a radon nucleus decays within 10.0~days is \\(\\lambda t = 1.8\\). Explain the error, and give the correct probability.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda t\\) is the probability of decay only when \\(\\lambda t\\) is much less than 1; a probability cannot exceed 1 (1)', 'Probability \\(1 - e^{-1.81}\\) = **0.84** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Radium-226 has a half-life of 1600 years. The molar mass of radium-226 is 226~g~mol^{-1}.',
          body: [
            {
              part: 'Calculate the number of nuclei in 1.00~g of radium-226.',
              marks: 2, lines: 3,
              scheme: ['\\(N = \\dfrac{m}{M} N_{\\mathrm{A}}\\) (1)', '\\(N = \\dfrac{1.00}{226} \\times (6.02 \\times 10^{23})\\) = \\(2.66 \\times 10^{21}\\) (1)']
            },
            {
              part: 'Determine the decay constant of radium-226 in s^{-1}.',
              marks: 2, lines: 3,
              scheme: ['\\(T_{\\frac{1}{2}} = 1600 \\times (3.16 \\times 10^{7})\\) = \\(5.06 \\times 10^{10}\\)~s (1)', '\\(\\lambda = \\dfrac{\\ln 2}{T_{\\frac{1}{2}}} = \\dfrac{0.693}{5.06 \\times 10^{10}}\\) = **\\(1.37 \\times 10^{-11}\\)~s^{-1}** (1)']
            },
            {
              part: 'Calculate the activity of 1.00~g of radium-226.',
              marks: 1, lines: 2,
              scheme: '\\(A = \\lambda N = (1.37 \\times 10^{-11}) \\times (2.66 \\times 10^{21})\\) = **\\(3.6 \\times 10^{10}\\)~Bq** (1). Allow 3.6 to \\(3.7 \\times 10^{10}\\)~Bq, and ecf.'
            },
            {
              part: 'A sample of 1.0~mg of uranium-238 has an activity of 12.4~Bq. Determine the half-life of uranium-238 in years.',
              marks: 3, lines: 5,
              scheme: ['\\(N = \\dfrac{1.0 \\times 10^{-3}}{238} \\times (6.02 \\times 10^{23})\\) = \\(2.53 \\times 10^{18}\\) (1)', '\\(\\lambda = \\dfrac{A}{N} = \\dfrac{12.4}{2.53 \\times 10^{18}}\\) = \\(4.9 \\times 10^{-18}\\)~s^{-1} (1)', '\\(T_{\\frac{1}{2}} = \\dfrac{0.693}{4.9 \\times 10^{-18}}\\) = \\(1.4 \\times 10^{17}\\)~s = **\\(4.5 \\times 10^{9}\\) years** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student measures the corrected count rate \\(C\\) from a source every 10~minutes.',
          body: [
            { table: { head: ['Time / min', '0', '10', '20', '30', '40', '50'], rows: [['\\(C\\) / counts per minute', '905', '708', '572', '446', '360', '281'], ['\\(\\ln C\\)', '6.81', '6.56', '', '6.10', '', '5.64']] } },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '6.35 and 5.89 (1)'
            },
            {
              figure: 'graph', size: [120, 46],
              x: { min: 0, max: 50, major: 10, minor: 5, label: 'Time / min', decimals: 0 },
              y: { min: 5.5, max: 7.0, major: 0.5, minor: 5, label: 'ln *C*', decimals: 1 }
            },
            {
              part: 'On the grid, plot \\(\\ln C\\) against time and draw the line of best fit.',
              marks: 2,
              scheme: ['All points plotted correctly (1)', 'A straight line of best fit (1)']
            },
            {
              part: 'Determine the decay constant from your graph.',
              marks: 2, lines: 3,
              scheme: ['Gradient from a large triangle, for example \\(\\dfrac{5.65 - 6.81}{50}\\) = −0.023~min^{-1} (1)', 'Gradient \\(= -\\lambda\\), so \\(\\lambda\\) = **0.023~min^{-1}**; allow 0.022–0.024 (1)']
            },
            {
              part: 'Determine the half-life of the source.',
              marks: 1, lines: 2,
              scheme: '\\(T_{\\frac{1}{2}} = \\dfrac{0.693}{0.023}\\) = **30~minutes** (1). Allow ecf.'
            },
            {
              part: 'The student forgot to subtract the background count rate. Describe and explain the effect on the graph.',
              marks: 2, lines: 3,
              scheme: ['The points would curve, flattening at later times, not lie on a straight line (1)', 'The background is a larger fraction of the later readings, so they fall too slowly: the gradient there is too small and the half-life too long (1)']
            }
          ]
        },
        'break',
        {
          text: 'Radioactive decay is used to find the age of materials.',
          body: [
            { p: 'A rock contains uranium-238 and lead-206, the stable end of its decay chain. There are 0.25 lead-206 atoms for every uranium-238 atom. The half-life of uranium-238 is \\(4.47 \\times 10^{9}\\) years.' },
            {
              part: 'Assume that all the lead-206 came from the decay of uranium-238. Show that the fraction of the original uranium-238 nuclei that remains is 0.80.',
              marks: 1, lines: 2,
              scheme: 'For every 1.25 original nuclei, 1 remains: \\(\\dfrac{1}{1.25}\\) = 0.80 (1)'
            },
            {
              part: 'Determine the age of the rock.',
              marks: 3, lines: 4,
              scheme: ['\\(\\lambda = \\dfrac{0.693}{4.47 \\times 10^{9}}\\) = \\(1.55 \\times 10^{-10}\\)~year^{-1} (1)', '\\(N = N_{0} e^{-\\lambda t}\\), so \\(t = \\dfrac{\\ln \\left(\\frac{1}{0.80}\\right)}{\\lambda}\\) (1)', '\\(t = \\dfrac{0.223}{1.55 \\times 10^{-10}}\\) = **\\(1.4 \\times 10^{9}\\) years** (1)']
            },
            {
              part: 'Some lead-206 was in the rock when it formed. State and explain the effect on the age you calculated.',
              marks: 2, lines: 3,
              scheme: ['The calculated age is too large (1)', 'Less lead came from decay, so less uranium has decayed than assumed (1)']
            },
            {
              part: 'A wooden post has 62% of the carbon-14 activity of each gram of carbon in living wood. The half-life of carbon-14 is 5730 years. Determine the age of the post.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda = \\dfrac{0.693}{5730}\\) = \\(1.21 \\times 10^{-4}\\)~year^{-1} (1)', '\\(t = \\dfrac{\\ln \\left(\\frac{1}{0.62}\\right)}{1.21 \\times 10^{-4}}\\) = **4000 years** (1)']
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
          text: 'Potassium-40 makes up 0.0117% of the potassium atoms in natural potassium. A student places 1.00~g of potassium chloride, KCl (molar mass 74.6~g~mol^{-1}), next to a detector. The detector records 12% of the decays in the sample, and the corrected count rate is 2.0 counts per second.',
          body: [
            {
              part: 'Determine the number of potassium-40 nuclei in the sample.',
              marks: 2, lines: 3,
              scheme: ['Potassium atoms \\(\\dfrac{1.00}{74.6} \\times (6.02 \\times 10^{23})\\) = \\(8.07 \\times 10^{21}\\) (1)', '\\((8.07 \\times 10^{21}) \\times (1.17 \\times 10^{-4})\\) = **\\(9.4 \\times 10^{17}\\)** (1)']
            },
            {
              part: 'Determine the half-life of potassium-40 in years.',
              marks: 3, lines: 5,
              scheme: ['Activity \\(\\dfrac{2.0}{0.12}\\) = 17~Bq (1)', '\\(\\lambda = \\dfrac{A}{N} = \\dfrac{16.7}{9.44 \\times 10^{17}}\\) = \\(1.8 \\times 10^{-17}\\)~s^{-1} (1)', '\\(T_{\\frac{1}{2}} = \\dfrac{0.693}{1.77 \\times 10^{-17}}\\) = \\(3.9 \\times 10^{16}\\)~s = **\\(1.2 \\times 10^{9}\\) years** (1). Allow ecf.']
            },
            {
              part: 'Explain why the half-life cannot be found by measuring how the count rate changes over time.',
              marks: 2, lines: 3,
              scheme: ['In a year the fraction that decays is about \\(\\lambda t = (1.8 \\times 10^{-17}) \\times (3.16 \\times 10^{7}) \\approx 6 \\times 10^{-10}\\) (1)', 'This change is far smaller than the random fluctuations in the count rate, so no fall can be detected (1)']
            },
            {
              part: 'The student counts for one hour. Estimate the percentage uncertainty in the half-life that comes from the randomness of decay, and suggest which other quantity is likely to limit the accuracy more.',
              marks: 2, lines: 4,
              scheme: ['About 7200 counts: \\(\\dfrac{\\sqrt{7200}}{7200}\\), about 1.2%, and the half-life has the same percentage uncertainty (1)', 'The fraction of decays recorded by the detector (12%) is hard to know accurately (1)']
            }
          ]
        },
        'break',
        {
          text: 'A silver sample made radioactive by neutrons contains two nuclides with different half-lives. The graph shows \\(\\ln C\\) against time, where \\(C\\) is the corrected count rate in counts per minute.',
          body: [
            {
              figure: 'graph', size: [120, 44],
              x: { min: 0, max: 600, major: 100, minor: 4, label: 'Time / s', decimals: 0 },
              y: { min: 2, max: 7, major: 1, minor: 5, label: 'ln *C*', decimals: 0 },
              points: [0, 25, 50, 75, 100, 150, 200, 300, 400, 500, 600].map((t) => [t, Math.log(silverRate(t))])
            },
            {
              part: 'Explain why the points lie on a curve at first and on a straight line later.',
              marks: 2, lines: 2,
              scheme: ['Each nuclide alone gives a straight line; the short-lived nuclide makes the early points fall steeply (1)', 'Once it has decayed away, only the long-lived nuclide is left, giving a straight line (1)']
            },
            {
              part: 'Determine the half-life of the longer-lived nuclide.',
              marks: 3, lines: 3,
              scheme: ['Gradient of the straight part, for example \\(\\dfrac{2.24 - 3.63}{600 - 300}\\) = \\(-4.6 \\times 10^{-3}\\)~s^{-1} (1)', '\\(\\lambda = 4.6 \\times 10^{-3}\\)~s^{-1} (1)', '\\(T_{\\frac{1}{2}} = \\dfrac{0.693}{4.6 \\times 10^{-3}}\\) = **150~s**; allow 130–170~s (1)']
            },
            {
              part: 'By extending the straight line, determine the count rate due to the longer-lived nuclide at time zero.',
              marks: 1, lines: 1,
              scheme: 'Intercept \\(\\ln C\\) = 5.0, so \\(C = e^{5.0}\\) = **150 counts per minute**; allow 130–170 (1)'
            },
            {
              part: 'Hence determine the half-life of the shorter-lived nuclide.',
              marks: 2, lines: 3,
              scheme: ['At 0: total \\(e^{6.62}\\) = 750, so short-lived 600; at 50~s: total \\(e^{5.59}\\) = 270, long-lived from the line about 120, short-lived 150 (1)', '600 to 150 is two half-lives in 50~s: **25~s**; allow 20–30~s (1)']
            }
          ]
        }
      ]
    }
  ]
});
