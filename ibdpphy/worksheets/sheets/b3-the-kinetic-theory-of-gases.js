// B.3 deck slides 24–35 (Part 3): the assumptions of the ideal gas model, pressure from molecular collisions and
// P = ⅓ρv_rms², the root-mean-square speed, mean kinetic energy and temperature, the gas laws explained in terms
// of molecules, the internal energy of an ideal monatomic gas and real gases. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'The kinetic theory of gases',
  file: 'B.3 - The Kinetic Theory of Gases',
  footer: 'The Kinetic Theory of Gases, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Treat every gas as ideal unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which is **not** an assumption of the kinetic model of an ideal gas?',
          options: [
            'All collisions are elastic.',
            'The volume of the molecules is negligible.',
            'All the molecules move with the same speed.',
            'There are no forces between molecules except during collisions.'
          ],
          answer: 'C',
          scheme: 'The molecules have a range of speeds; only their motion is random.'
        },
        {
          text: 'A molecule of mass \\(m\\) strikes a wall at speed \\(v\\), at 60° to the normal to the wall, and rebounds elastically. What is the magnitude of the change in its momentum?',
          options: ['0', '\\(mv\\)', '\\(\\sqrt{3}\\,mv\\)', '\\(2mv\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'Only the normal component \\(v\\cos 60^{\\circ}\\) reverses: \\(2mv\\cos 60^{\\circ} = mv\\).'
        },
        {
          text: 'A molecule moves back and forth at speed \\(v\\) between two opposite walls a distance \\(L\\) apart. What is the time between its collisions with the same wall?',
          options: ['\\(\\dfrac{L}{v}\\)', '\\(\\dfrac{2L}{v}\\)', '\\(\\dfrac{v}{2L}\\)', '\\(\\dfrac{L}{2v}\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'It travels \\(2L\\) there and back.'
        },
        {
          text: 'Three molecules move with speeds of 2.0~m~s^{-1}, 4.0~m~s^{-1} and 6.0~m~s^{-1}. What is their root-mean-square speed?',
          options: ['4.0~m~s^{-1}', '4.3~m~s^{-1}', '7.5~m~s^{-1}', '19~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\sqrt{\\frac{4.0 + 16 + 36}{3}} = \\sqrt{18.7}\\) = 4.3~m~s^{-1}.'
        },
        'break',
        {
          text: 'Helium at a pressure of \\(1.0 \\times 10^{5}\\)~Pa has a density of 0.18~kg~m^{-3}. What is the root-mean-square speed of its atoms?',
          options: ['430~m~s^{-1}', '750~m~s^{-1}', '\\(1.3 \\times 10^{3}\\)~m~s^{-1}', '\\(1.7 \\times 10^{6}\\)~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(v_\\mathrm{rms} = \\sqrt{\\frac{3P}{\\rho}} = \\sqrt{\\frac{3 \\times (1.0 \\times 10^{5})}{0.18}}\\) = \\(1.3 \\times 10^{3}\\)~m~s^{-1}.'
        },
        {
          text: 'Gases X and Y are at the same pressure. The density of X is twice the density of Y. What is \\(\\dfrac{v_\\mathrm{rms}\\text{ of X}}{v_\\mathrm{rms}\\text{ of Y}}\\)?',
          options: ['\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{1}{\\sqrt{2}}\\)', '\\(\\sqrt{2}\\)', '2'],
          columns: 2,
          answer: 'B',
          scheme: '\\(P = \\frac{1}{3}\\rho v_\\mathrm{rms}^{2}\\): at the same \\(P\\), \\(v_\\mathrm{rms} \\propto \\frac{1}{\\sqrt{\\rho}}\\).'
        },
        {
          text: 'In the derivation of \\(P = \\tfrac{1}{3}\\rho v_\\mathrm{rms}^{2}\\), the mean value of \\(v_{x}^{2}\\) is taken as one third of the mean value of \\(v^{2}\\). Why?',
          options: [
            'The molecules move at random, with no preferred direction.',
            'One third of the molecules move toward each wall.',
            'The pressure acts on three pairs of walls.',
            'The molecules lose two thirds of their energy in collisions.'
          ],
          answer: 'A',
          scheme: '\\(v^{2} = v_{x}^{2} + v_{y}^{2} + v_{z}^{2}\\), and the three averages are equal.'
        },
        {
          text: 'The molecules of a gas in a stationary container move very fast. Why is their mean velocity zero?',
          options: [
            'Most of the molecules are at rest at any instant.',
            'For every velocity there is, on average, an equal and opposite one.',
            'The collisions with the walls stop the molecules.',
            'The root-mean-square speed is zero.'
          ],
          answer: 'B',
          scheme: 'Velocity is a vector; the random velocities cancel on average.'
        },
        {
          text: 'What is the mean kinetic energy of an atom of a monatomic ideal gas at 400~K?',
          options: ['\\(3.7 \\times 10^{-21}\\)~J', '\\(5.5 \\times 10^{-21}\\)~J', '\\(8.3 \\times 10^{-21}\\)~J', '\\(5.0 \\times 10^{3}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\bar{E}_\\mathrm{k} = \\frac{3}{2}k_\\mathrm{B}T = \\frac{3}{2} \\times (1.38 \\times 10^{-23}) \\times 400\\) = \\(8.3 \\times 10^{-21}\\)~J.'
        },
        'break',
        {
          text: 'The root-mean-square speed of the molecules of a gas is 500~m~s^{-1} at 300~K. At what temperature is it 1000~m~s^{-1}?',
          options: ['600~K', '850~K', '1200~K', '2400~K'],
          columns: 2,
          answer: 'C',
          scheme: '\\(v_\\mathrm{rms}^{2} \\propto T\\): doubling \\(v_\\mathrm{rms}\\) needs 4 times the temperature.'
        },
        {
          text: 'A gas is at 27~°C. To what temperature must it be heated for the mean kinetic energy of its molecules to double?',
          options: ['54~°C', '327~°C', '600~°C', '873~°C'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\bar{E}_\\mathrm{k} \\propto T\\) in kelvin: 300~K to 600~K, which is 327~°C.'
        },
        {
          text: 'Helium (molar mass 4~g~mol^{-1}) and methane (molar mass 16~g~mol^{-1}) are at the same temperature. What is \\(\\dfrac{v_\\mathrm{rms}\\text{ of helium}}{v_\\mathrm{rms}\\text{ of methane}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'C',
          scheme: 'Same \\(\\bar{E}_\\mathrm{k}\\), so \\(v_\\mathrm{rms} \\propto \\frac{1}{\\sqrt{m}}\\): \\(\\sqrt{\\frac{16}{4}}\\) = 2.'
        },
        {
          text: 'Which quantity is the same for 1.0~mol of helium and 1.0~mol of argon, both monatomic, at the same temperature?',
          options: ['the root-mean-square speed of the atoms', 'the density', 'the internal energy', 'the mass'],
          columns: 2,
          answer: 'C',
          scheme: '\\(U = \\frac{3}{2}nRT\\) does not depend on the mass of the atoms.'
        },
        'break',
        {
          text: 'What is the internal energy of 3.0~mol of neon, a monatomic gas, at 250~K?',
          options: ['\\(3.1 \\times 10^{3}\\)~J', '\\(6.2 \\times 10^{3}\\)~J', '\\(9.3 \\times 10^{3}\\)~J', '\\(1.6 \\times 10^{-20}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(U = \\frac{3}{2}nRT = \\frac{3}{2} \\times 3.0 \\times 8.31 \\times 250\\) = \\(9.3 \\times 10^{3}\\)~J.'
        },
        {
          text: 'A monatomic ideal gas has a pressure of \\(2.0 \\times 10^{5}\\)~Pa and a volume of 0.030~m^{3}. What is its internal energy?',
          options: ['\\(4.0 \\times 10^{3}\\)~J', '\\(6.0 \\times 10^{3}\\)~J', '\\(9.0 \\times 10^{3}\\)~J', '\\(1.2 \\times 10^{4}\\)~J'],
          columns: 2,
          answer: 'C',
          scheme: '\\(U = \\frac{3}{2}nRT = \\frac{3}{2}PV = \\frac{3}{2} \\times (2.0 \\times 10^{5}) \\times 0.030\\) = \\(9.0 \\times 10^{3}\\)~J.'
        },
        {
          text: 'An ideal gas is compressed slowly at constant temperature. What happens to its internal energy?',
          options: [
            'It increases, because the molecules are closer together.',
            'It increases, because work is done on the gas.',
            'It stays the same.',
            'It decreases, because the volume decreases.'
          ],
          answer: 'C',
          scheme: 'The internal energy of an ideal gas depends only on its temperature.'
        },
        {
          text: 'Why does a real gas at very high pressure depart from ideal gas behavior?',
          options: [
            'The volume of the molecules is no longer negligible compared with the volume of the gas.',
            'The molecules move faster at high pressure.',
            'The collisions become inelastic at high pressure.',
            'The temperature of the gas rises at high pressure.'
          ],
          answer: 'A',
          scheme: 'The molecules are close together, so their own volume matters.'
        },
        {
          text: 'A gas is compressed at constant temperature and its pressure rises. Which explains the rise?',
          options: [
            'The molecules move faster.',
            'The molecules collide with the walls more often.',
            'Each collision with a wall gives a greater change of momentum.',
            'The molecules attract each other more strongly.'
          ],
          answer: 'B',
          scheme: 'Same speed, but more molecules in each unit volume.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The kinetic theory explains the behavior of an ideal gas with a model of moving molecules.',
          body: [
            {
              part: 'State three assumptions of the kinetic model of an ideal gas.',
              marks: 3, lines: 5,
              scheme: ['Any three of: a very large number of identical molecules in random motion; the volume of the molecules is negligible; no forces between molecules except during collisions; collisions are elastic; collisions take negligible time; the molecules obey Newton’s laws (1)(1)(1)']
            },
            {
              part: 'Suppose that the molecules of a gas attract each other. Explain the effect on the pressure the gas exerts on the walls of its container.',
              marks: 2, lines: 5,
              scheme: ['A molecule approaching a wall is pulled back by the molecules behind it, so it slows down (1)', 'It strikes the wall with less momentum, so the pressure is lower than the model predicts (1)']
            },
            {
              part: 'A gas is sealed in a perfectly insulated container. Explain why the collisions of its molecules must be elastic.',
              marks: 2, lines: 5,
              scheme: ['If collisions were inelastic, the molecules would lose kinetic energy and the gas would cool by itself (1)', 'This is not observed: the temperature of the gas stays constant (1)']
            }
          ]
        },
        'break',
        {
          text: 'A nitrogen molecule, of mass \\(4.65 \\times 10^{-26}\\)~kg, moves at 500~m~s^{-1} back and forth between two opposite walls of a cube of side \\(L\\) = 0.10~m. It strikes each wall at right angles and rebounds elastically.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="56mm" height="41.6mm" viewBox="0 0 70 52"><rect x="12" y="4" width="40" height="40" fill="none" stroke="#1b1b1b" stroke-width="0.45"/><line x1="18" y1="22" x2="51" y2="22" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.2 1"/><circle cx="28" cy="22" r="1.6" fill="#1b1b1b"/><line x1="30" y1="22" x2="40" y2="22" stroke="#1b1b1b" stroke-width="0.35"/><polygon points="42,22 39.4,20.8 39.4,23.2" fill="#1b1b1b"/><text x="35" y="19" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">v</text><line x1="12" y1="48" x2="52" y2="48" stroke="#1b1b1b" stroke-width="0.25"/><line x1="12" y1="46.5" x2="12" y2="49.5" stroke="#1b1b1b" stroke-width="0.25"/><line x1="52" y1="46.5" x2="52" y2="49.5" stroke="#1b1b1b" stroke-width="0.25"/><text x="32" y="51.5" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">L</text><text x="54" y="10" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">wall</text></svg>' },
            {
              part: 'Calculate the magnitude of the change in momentum of the molecule in one collision with the wall.',
              marks: 1, lines: 2,
              scheme: '\\(2mv = 2 \\times (4.65 \\times 10^{-26}) \\times 500\\) = **\\(4.7 \\times 10^{-23}\\)~N~s** (1)'
            },
            {
              part: 'Calculate the time between successive collisions of the molecule with the same wall.',
              marks: 1, lines: 2,
              scheme: '\\(\\Delta t = \\dfrac{2L}{v} = \\dfrac{2 \\times 0.10}{500}\\) = **\\(4.0 \\times 10^{-4}\\)~s** (1)'
            },
            {
              part: 'Determine the average force of the molecule on the wall.',
              marks: 2, lines: 3,
              scheme: ['Force = rate of change of momentum: \\(F = \\dfrac{2mv}{\\Delta t} = \\dfrac{mv^{2}}{L}\\) (1)', '\\(F = \\dfrac{4.65 \\times 10^{-23}}{4.0 \\times 10^{-4}}\\) = **\\(1.2 \\times 10^{-19}\\)~N** (1). Allow ecf.']
            },
            {
              part: 'The cube contains \\(2.5 \\times 10^{22}\\) nitrogen molecules moving at random, with a root-mean-square speed of 500~m~s^{-1}. Determine the pressure of the gas.',
              marks: 3, lines: 5,
              scheme: ['Only one third of \\(v_\\mathrm{rms}^{2}\\) is along the direction to the wall, on average (1)', '\\(P = \\dfrac{1}{3} \\dfrac{N m v_\\mathrm{rms}^{2}}{L^{3}}\\) (1)', '\\(P = \\dfrac{(2.5 \\times 10^{22}) \\times (4.65 \\times 10^{-26}) \\times 500^{2}}{3 \\times 0.10^{3}}\\) = **\\(9.7 \\times 10^{4}\\)~Pa** (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table gives the densities of four gases at 273~K and \\(1.01 \\times 10^{5}\\)~Pa.',
          body: [
            { table: { head: ['Gas', 'hydrogen, H_{2}', 'helium, He', 'nitrogen, N_{2}', 'carbon dioxide, CO_{2}'], rows: [['Density / kg~m^{-3}', '0.090', '0.179', '1.25', '1.98']] } },
            {
              part: 'Calculate the root-mean-square speed of helium atoms at 273~K.',
              marks: 2, lines: 3,
              scheme: ['\\(P = \\dfrac{1}{3}\\rho v_\\mathrm{rms}^{2}\\), so \\(v_\\mathrm{rms} = \\sqrt{\\dfrac{3P}{\\rho}}\\) (1)', '\\(v_\\mathrm{rms} = \\sqrt{\\dfrac{3 \\times (1.01 \\times 10^{5})}{0.179}}\\) = **\\(1.30 \\times 10^{3}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Determine \\(\\dfrac{v_\\mathrm{rms}\\text{ of hydrogen}}{v_\\mathrm{rms}\\text{ of carbon dioxide}}\\) at 273~K.',
              marks: 2, lines: 3,
              scheme: ['Same pressure, so \\(v_\\mathrm{rms} \\propto \\dfrac{1}{\\sqrt{\\rho}}\\) (1)', '\\(\\sqrt{\\dfrac{1.98}{0.090}}\\) = **4.7** (1)']
            },
            {
              part: 'Nitrogen has a molar mass of 28~g~mol^{-1}. Show that the ideal gas equation predicts the density of nitrogen given in the table.',
              marks: 2, lines: 4,
              scheme: ['\\(PV = nRT\\) with \\(n = \\dfrac{m}{M}\\), so \\(\\rho = \\dfrac{PM}{RT}\\) (1)', '\\(\\rho = \\dfrac{(1.01 \\times 10^{5}) \\times 0.028}{8.31 \\times 273}\\) = 1.25~kg~m^{-3} (1)']
            },
            {
              part: 'Nitrogen molecules move faster than sound in air, yet a smell takes many seconds to cross a room. Explain why.',
              marks: 2, lines: 4,
              scheme: ['A molecule travels only a tiny distance before colliding with another molecule and changing direction (1)', 'So it follows a random zigzag path and its displacement grows slowly (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The pressure of an ideal gas is given by \\(P = \\tfrac{1}{3}\\rho v_\\mathrm{rms}^{2}\\), and the gas obeys \\(PV = Nk_\\mathrm{B}T\\).',
          body: [
            {
              part: 'Show that the mean kinetic energy of a molecule is \\(\\tfrac{3}{2}k_\\mathrm{B}T\\).',
              marks: 3, lines: 5,
              scheme: ['\\(\\rho = \\dfrac{Nm}{V}\\), so \\(PV = \\dfrac{1}{3}Nmv_\\mathrm{rms}^{2}\\) (1)', 'Equate with \\(PV = Nk_\\mathrm{B}T\\): \\(\\dfrac{1}{3}mv_\\mathrm{rms}^{2} = k_\\mathrm{B}T\\) (1)', '\\(\\bar{E}_\\mathrm{k} = \\dfrac{1}{2}mv_\\mathrm{rms}^{2} = \\dfrac{3}{2}k_\\mathrm{B}T\\) (1)']
            },
            {
              part: 'Calculate the mean kinetic energy of a krypton atom at 20~°C.',
              marks: 1, lines: 2,
              scheme: '\\(\\bar{E}_\\mathrm{k} = \\dfrac{3}{2} \\times (1.38 \\times 10^{-23}) \\times 293\\) = **\\(6.1 \\times 10^{-21}\\)~J** (1)'
            },
            {
              part: 'Krypton has a molar mass of 84~g~mol^{-1}. Determine the root-mean-square speed of krypton atoms at 20~°C.',
              marks: 3, lines: 4,
              scheme: ['\\(m = \\dfrac{0.084}{6.02 \\times 10^{23}}\\) = \\(1.40 \\times 10^{-25}\\)~kg (1)', '\\(v_\\mathrm{rms} = \\sqrt{\\dfrac{2\\bar{E}_\\mathrm{k}}{m}} = \\sqrt{\\dfrac{2 \\times (6.07 \\times 10^{-21})}{1.40 \\times 10^{-25}}}\\) (1)', '= **290~m~s^{-1}** (1). Allow ecf from (b).']
            },
            {
              part: 'Helium has a molar mass of 4.0~g~mol^{-1}. Determine \\(\\dfrac{v_\\mathrm{rms}\\text{ of helium}}{v_\\mathrm{rms}\\text{ of krypton}}\\) at the same temperature.',
              marks: 2, lines: 3,
              scheme: ['Same \\(\\bar{E}_\\mathrm{k}\\), so \\(v_\\mathrm{rms} \\propto \\dfrac{1}{\\sqrt{m}}\\) (1)', '\\(\\sqrt{\\dfrac{84}{4.0}}\\) = **4.6** (1)']
            }
          ]
        },
        'break',
        {
          text: 'The kinetic theory explains the gas laws in terms of how often the molecules strike the walls, and how hard.',
          body: [
            {
              part: 'A gas in a sealed rigid container is heated. Explain, in terms of molecules, why its pressure increases.',
              marks: 3, lines: 5,
              scheme: ['The mean kinetic energy, and so the speed, of the molecules increases (1)', 'They collide with the walls more often, and each collision gives a greater change of momentum (1)', 'The rate of change of momentum, the force on the walls, is greater over the same area (1)']
            },
            {
              part: 'A gas is held in a cylinder by a piston that is free to move. The gas is heated. Explain, in terms of molecules, why its volume increases but its pressure ends at the same value as before.',
              marks: 3, lines: 5,
              scheme: ['Faster molecules at first push harder on the piston than the outside air does, so the piston moves out (1)', 'In the larger volume the molecules strike each unit area of wall less often (1)', 'The piston stops when the pressure inside again equals the pressure outside (1)']
            },
            {
              part: 'A student writes: “the pressure rises because the molecules collide with each other more often”. State what is wrong with this statement.',
              marks: 1, lines: 2,
              scheme: 'The pressure comes from collisions with the walls, not with each other (1)'
            },
            {
              part: 'The kelvin temperature of a gas in a sealed rigid container rises by 10%. Determine the percentage increase in the number of collisions of the molecules with one wall each second.',
              marks: 2, lines: 3,
              scheme: ['The rate of collisions is proportional to \\(v_\\mathrm{rms}\\), which is proportional to \\(\\sqrt{T}\\) (1)', '\\(\\sqrt{1.10}\\) = 1.049, an increase of **4.9%** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A sealed rigid container of volume 0.020~m^{3} holds 0.80~mol of helium, a monatomic gas, at 300~K.',
          body: [
            {
              part: 'Calculate the internal energy of the helium.',
              marks: 2, lines: 3,
              scheme: ['\\(U = \\dfrac{3}{2}nRT\\) (1)', '\\(U = \\dfrac{3}{2} \\times 0.80 \\times 8.31 \\times 300\\) = **\\(3.0 \\times 10^{3}\\)~J** (1)']
            },
            {
              part: 'Explain why the internal energy of the helium is all kinetic energy.',
              marks: 1, lines: 2,
              scheme: 'There are no forces between the atoms, so there is no intermolecular potential energy (1)'
            },
            {
              part: 'The helium is heated to 400~K. Calculate the increase in its internal energy.',
              marks: 1, lines: 2,
              scheme: '\\(\\Delta U = \\dfrac{3}{2}nR\\Delta T = \\dfrac{3}{2} \\times 0.80 \\times 8.31 \\times 100\\) = **\\(1.0 \\times 10^{3}\\)~J** (1)'
            },
            {
              part: 'Show that \\(U = \\tfrac{3}{2}PV\\), and use it to check your answer to (a).',
              marks: 2, lines: 4,
              scheme: ['\\(PV = nRT\\), so \\(\\dfrac{3}{2}nRT = \\dfrac{3}{2}PV\\) (1)', '\\(P = \\dfrac{0.80 \\times 8.31 \\times 300}{0.020}\\) = \\(9.97 \\times 10^{4}\\)~Pa, and \\(\\dfrac{3}{2} \\times (9.97 \\times 10^{4}) \\times 0.020\\) = \\(3.0 \\times 10^{3}\\)~J (1)']
            },
            {
              part: 'In another experiment, the same helium at 300~K is transferred to a cylinder and compressed to half its volume, and its temperature then returns to 300~K. State and explain its internal energy now.',
              marks: 2, lines: 3,
              scheme: ['\\(3.0 \\times 10^{3}\\)~J, unchanged (1)', 'The internal energy of a fixed amount of ideal gas depends only on its temperature (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student uses data for a monatomic gas to plot a graph of \\(v_\\mathrm{rms}^{2}\\) against the kelvin temperature \\(T\\).',
          body: [
            {
              figure: 'graph', size: [120, 62],
              x: { min: 0, max: 600, major: 100, minor: 5, label: '*T* / K', decimals: 0 },
              y: { min: 0, max: 8, major: 1, minor: 5, label: '*v*_{rms}^{2} / 10^{5}~m^{2}~s^{-2}', decimals: 0 },
              points: [[100, 1.25], [200, 2.45], [300, 3.72], [400, 4.90], [500, 6.20], [600, 7.38]],
              line: [[0, 0], [600, 7.4]]
            },
            {
              part: 'Explain why the graph is a straight line through the origin.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{1}{2}mv_\\mathrm{rms}^{2} = \\dfrac{3}{2}k_\\mathrm{B}T\\), so \\(v_\\mathrm{rms}^{2} = \\dfrac{3k_\\mathrm{B}}{m}T\\) (1)', '\\(m\\) and \\(k_\\mathrm{B}\\) are constant, so \\(v_\\mathrm{rms}^{2} \\propto T\\) (1)']
            },
            {
              part: 'Determine the mass of one atom of the gas.',
              marks: 3, lines: 4,
              scheme: ['Gradient \\(\\dfrac{7.4 \\times 10^{5}}{600}\\) = 1230~m^{2}~s^{-2}~K^{-1} (1)', 'Gradient \\(= \\dfrac{3k_\\mathrm{B}}{m}\\), so \\(m = \\dfrac{3 \\times (1.38 \\times 10^{-23})}{1230}\\) (1)', '= **\\(3.4 \\times 10^{-26}\\)~kg** (1)']
            },
            {
              part: 'The gas is helium, neon, argon or krypton, with molar masses 4, 20, 40 and 84~g~mol^{-1}. Identify the gas.',
              marks: 2, lines: 3,
              scheme: ['Molar mass \\((3.4 \\times 10^{-26}) \\times (6.02 \\times 10^{23})\\) = 0.020~kg~mol^{-1} (1)', '**Neon** (1). Allow ecf from (b).']
            },
            {
              part: 'On the graph, draw the line that helium would give.',
              marks: 1,
              scheme: 'A straight line through the origin, 5 times as steep, reaching \\(7.4 \\times 10^{5}\\)~m^{2}~s^{-2} at 120~K (1)'
            }
          ]
        },
        'break',
        {
          text: 'The table shows \\(\\dfrac{PV}{nRT}\\) for a real gas at 300~K, at different pressures.',
          body: [
            { table: { head: ['\\(P\\) / \\(10^{5}\\)~Pa', '1', '50', '100', '200', '400', '800'], rows: [['\\(\\dfrac{PV}{nRT}\\)', '1.00', '0.94', '0.89', '0.84', '0.98', '1.42']] } },
            {
              part: 'State the value of \\(\\dfrac{PV}{nRT}\\) for an ideal gas.',
              marks: 1, lines: 1,
              scheme: '1, at every pressure (1)'
            },
            {
              part: 'Explain why \\(\\dfrac{PV}{nRT}\\) is less than 1 at moderate pressures.',
              marks: 2, lines: 4,
              scheme: ['The molecules are closer together, so the attractive forces between them matter (1)', 'Molecules approaching a wall are pulled back, so the pressure is lower than the ideal value (1)']
            },
            {
              part: 'Explain why \\(\\dfrac{PV}{nRT}\\) is greater than 1 at the highest pressures.',
              marks: 2, lines: 4,
              scheme: ['The volume of the molecules is no longer negligible compared with the volume of the gas (1)', 'The space free for the molecules to move in is less than \\(V\\), so they strike the walls more often and the pressure is higher than the ideal value (1)']
            },
            {
              part: 'The gas is heated to 600~K. State and explain whether its behavior at \\(100 \\times 10^{5}\\)~Pa becomes closer to or further from that of an ideal gas.',
              marks: 2, lines: 4,
              scheme: ['Closer to ideal (1)', 'The molecules move faster, so their kinetic energy is much greater than the potential energy of attraction between them (1)']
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
          text: 'A planet keeps a gas in its atmosphere for billions of years only if the root-mean-square speed of the gas molecules at the top of the atmosphere is less than about one sixth of the escape speed. The top of the Earth’s atmosphere is at about 1000~K, and the escape speed from the Earth is 11.2~km~s^{-1}. Helium has a molar mass of 4.0~g~mol^{-1} and nitrogen, N_{2}, 28~g~mol^{-1}.',
          body: [
            {
              part: 'Determine the root-mean-square speed of helium atoms at 1000~K.',
              marks: 2, lines: 3,
              scheme: ['\\(m = \\dfrac{0.0040}{6.02 \\times 10^{23}}\\) = \\(6.64 \\times 10^{-27}\\)~kg (1)', '\\(v_\\mathrm{rms} = \\sqrt{\\dfrac{3k_\\mathrm{B}T}{m}} = \\sqrt{\\dfrac{3 \\times (1.38 \\times 10^{-23}) \\times 1000}{6.64 \\times 10^{-27}}}\\) = **\\(2.5 \\times 10^{3}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Determine the root-mean-square speed of nitrogen molecules at 1000~K.',
              marks: 1, lines: 2,
              scheme: '\\(v_\\mathrm{rms} \\propto \\dfrac{1}{\\sqrt{m}}\\): \\(2.50 \\times 10^{3} \\times \\sqrt{\\dfrac{4.0}{28}}\\) = **940~m~s^{-1}** (1)'
            },
            {
              part: 'Use the rule to explain why the Earth’s atmosphere contains nitrogen but almost no helium.',
              marks: 2, lines: 3,
              scheme: ['One sixth of the escape speed is \\(\\dfrac{11.2 \\times 10^{3}}{6}\\) = 1.9~km~s^{-1} (1)', 'Nitrogen at 0.94~km~s^{-1} is below this and is kept; helium at 2.5~km~s^{-1} is above it and escapes (1)']
            },
            {
              part: 'The escape speed from the Moon is 2.4~km~s^{-1}, and its sunlit surface reaches 390~K. Determine whether the Moon could keep a nitrogen atmosphere.',
              marks: 2, lines: 3,
              scheme: ['\\(v_\\mathrm{rms}\\) of nitrogen at 390~K: \\(940 \\times \\sqrt{\\dfrac{390}{1000}}\\) = 590~m~s^{-1} (1)', 'Limit \\(\\dfrac{2400}{6}\\) = 400~m~s^{-1}: 590 is greater, so the nitrogen escapes and the Moon cannot keep it (1)']
            },
            {
              part: 'Explain why a gas can escape even when its root-mean-square speed is well below the escape speed.',
              marks: 1, lines: 2,
              scheme: 'The molecules have a range of speeds: a small fraction move much faster than \\(v_\\mathrm{rms}\\), and over billions of years these escape (1)'
            }
          ]
        },
        'break',
        {
          text: 'In a vacuum chamber, a narrow beam of nitrogen molecules, each of mass \\(4.65 \\times 10^{-26}\\)~kg, travels at 500~m~s^{-1} toward a flat plate. All the molecules move at right angles to the plate. The beam contains \\(2.0 \\times 10^{20}\\) molecules per cubic meter. The molecules rebound elastically from the plate.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="32mm" viewBox="0 0 80 40"><rect x="60" y="4" width="3" height="32" fill="#d9dde1" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="10" cy="9" r="1.2" fill="#1b1b1b"/><line x1="11.8" y1="9" x2="21" y2="9" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="23,9 20.4,7.9 20.4,10.1" fill="#1b1b1b"/><circle cx="24" cy="15" r="1.2" fill="#1b1b1b"/><line x1="25.8" y1="15" x2="35" y2="15" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="37,15 34.4,13.9 34.4,16.1" fill="#1b1b1b"/><circle cx="10" cy="21" r="1.2" fill="#1b1b1b"/><line x1="11.8" y1="21" x2="21" y2="21" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="23,21 20.4,19.9 20.4,22.1" fill="#1b1b1b"/><circle cx="24" cy="27" r="1.2" fill="#1b1b1b"/><line x1="25.8" y1="27" x2="35" y2="27" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="37,27 34.4,25.9 34.4,28.1" fill="#1b1b1b"/><circle cx="10" cy="33" r="1.2" fill="#1b1b1b"/><line x1="11.8" y1="33" x2="21" y2="33" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="23,33 20.4,31.9 20.4,34.1" fill="#1b1b1b"/><text x="66" y="21" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">plate</text><text x="4" y="39" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">beam of molecules</text></svg>' },
            {
              part: 'Show that \\(1.0 \\times 10^{23}\\) molecules strike each square meter of the plate each second.',
              marks: 2, lines: 2,
              scheme: ['In 1~s the molecules that strike 1~m^{2} are those within 500~m of it: a volume of 500~m^{3} (1)', '\\((2.0 \\times 10^{20}) \\times 500\\) = \\(1.0 \\times 10^{23}\\) (1)']
            },
            {
              part: 'Determine the pressure of the beam on the plate.',
              marks: 2, lines: 2,
              scheme: ['Change of momentum per molecule \\(2mv\\) = \\(4.65 \\times 10^{-23}\\)~N~s (1)', '\\(P = (1.0 \\times 10^{23}) \\times (4.65 \\times 10^{-23})\\) = **4.7~Pa** (1)']
            },
            {
              part: 'A gas has the same number of molecules per cubic meter and a root-mean-square speed of 500~m~s^{-1}. Its molecules move at random. Calculate the pressure of this gas, and explain why it is less than the pressure of the beam.',
              marks: 3, lines: 4,
              scheme: ['\\(P = \\dfrac{1}{3}\\rho v_\\mathrm{rms}^{2} = \\dfrac{1}{3} \\times (2.0 \\times 10^{20}) \\times (4.65 \\times 10^{-26}) \\times 500^{2}\\) = **0.78~Pa** (1)', 'In the gas, only one third of \\(v^{2}\\) is, on average, along the normal to the wall (1)', 'And only half of the molecules move toward the wall at any time, so the pressure is \\(\\dfrac{1}{6}\\) of the beam’s (1)']
            },
            {
              part: 'The plate is replaced by one to which every molecule sticks. State the new pressure of the beam on the plate.',
              marks: 1, lines: 2,
              scheme: 'Change of momentum \\(mv\\), half as great: **2.3~Pa** (1)'
            }
          ]
        }
      ]
    }
  ]
});
