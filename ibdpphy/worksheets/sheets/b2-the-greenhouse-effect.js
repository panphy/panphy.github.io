// B.2 deck slides 3–33 (Parts 1–3): the energy balance of a planet, emissivity, albedo, the solar constant and the
// inverse square law, the mean intensity S/4, the temperature of a planet with no atmosphere, greenhouse gases and
// their sources, absorption of infrared by molecular energy levels and by resonance, re-emission in all directions,
// one-layer and partly absorbing models of the atmosphere, the enhanced greenhouse effect and albedo feedback. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'The greenhouse effect',
  file: 'B.2 - The Greenhouse Effect',
  footer: 'The Greenhouse Effect, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. \\(\\epsilon\\) stands for emissivity and \\(\\alpha\\) for albedo.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which pair of quantities both have no unit?',
          options: ['albedo and emissivity', 'albedo and solar constant', 'emissivity and intensity', 'solar constant and intensity'],
          columns: 2,
          answer: 'A',
          scheme: 'Both are ratios of two powers.'
        },
        {
          text: 'Why can a planet gain or lose energy to space only by radiation?',
          options: [
            'Space is very cold.',
            'Conduction and convection need a medium, and space is a vacuum.',
            'Radiation travels faster than conduction and convection.',
            'The atmosphere blocks conduction and convection.'
          ],
          answer: 'B',
          scheme: 'Conduction and convection need matter to carry the energy.'
        },
        {
          text: 'A surface at a temperature of 320~K radiates 470~W~m^{-2}. What is its emissivity?',
          options: ['0.21', '0.79', '0.89', '1.3'],
          columns: 2,
          answer: 'B',
          scheme: 'A black body at 320~K radiates \\(\\sigma T^{4}\\) = 595~W~m^{-2}, and 470 is 79% of this.'
        },
        {
          text: 'Sunlight of intensity 500~W~m^{-2} falls on fresh snow of albedo 0.85. What power does each square meter of snow absorb?',
          options: ['75~W', '425~W', '500~W', '590~W'],
          columns: 2,
          answer: 'A',
          scheme: 'Fraction absorbed \\(1 - \\alpha\\) = 0.15: \\(0.15 \\times 500\\) = 75~W.'
        },
        'break',
        {
          text: 'A planet orbits the Sun at three times the distance of the Earth. What is the solar constant at the planet? The solar constant at the Earth is \\(1.36 \\times 10^{3}\\)~W~m^{-2}.',
          options: ['150~W~m^{-2}', '450~W~m^{-2}', '790~W~m^{-2}', '\\(4.1 \\times 10^{3}\\)~W~m^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(S \\propto d^{-2}\\): three times the distance gives a ninth of 1360~W~m^{-2}.'
        },
        {
          text: 'The solar constant at a planet is 600~W~m^{-2} and its albedo is 0.40. What is the mean intensity absorbed, averaged over the whole surface of the planet?',
          options: ['60~W~m^{-2}', '90~W~m^{-2}', '150~W~m^{-2}', '360~W~m^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: '\\((1 - \\alpha) \\dfrac{S}{4} = 0.60 \\times \\dfrac{600}{4}\\) = 90~W~m^{-2}.'
        },
        {
          text: 'The temperature of a black body rises from 250~K to 300~K. By what factor does the power it radiates increase?',
          options: ['1.2', '1.4', '2.1', '2.5'],
          columns: 2,
          answer: 'C',
          scheme: '\\(P \\propto T^{4}\\): \\(\\left(\\dfrac{300}{250}\\right)^{4}\\) = 2.1.'
        },
        {
          text: 'Planets X and Y have no atmosphere and the same albedo. X is four times as far from their star as Y. What is \\(\\dfrac{\\text{temperature of X}}{\\text{temperature of Y}}\\)?',
          options: ['\\(\\dfrac{1}{16}\\)', '\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '\\(\\dfrac{1}{\\sqrt{2}}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(T^{4} \\propto S \\propto d^{-2}\\), so \\(T \\propto d^{-\\frac{1}{2}}\\), and \\(4^{-\\frac{1}{2}}\\) is a half.'
        },
        {
          text: 'Which change increases the albedo of the Earth?',
          options: [
            'Sea ice melts to open ocean.',
            'Forest grows on land that was covered in snow.',
            'The cloud cover increases.',
            'The concentration of carbon dioxide increases.'
          ],
          answer: 'C',
          scheme: 'Cloud tops are bright and reflect sunlight; the other changes lower the albedo or leave it unchanged.'
        },
        'break',
        {
          text: 'A planet’s surface radiates as a black body at 250~K. What is the wavelength at which its emission is greatest?',
          options: ['\\(1.2 \\times 10^{-7}\\)~m', '\\(1.2 \\times 10^{-6}\\)~m', '\\(1.2 \\times 10^{-5}\\)~m', '0.73~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\lambda_{\\mathrm{max}} = \\dfrac{2.9 \\times 10^{-3}}{250}\\) = \\(1.2 \\times 10^{-5}\\)~m, in the infrared.'
        },
        {
          text: 'Which list contains only greenhouse gases?',
          options: ['CH_{4}, N_{2}O, CO_{2}', 'N_{2}, O_{2}, CO_{2}', 'H_{2}O, Ar, CH_{4}', 'O_{2}, N_{2}O, H_{2}O'],
          columns: 2,
          answer: 'A',
          scheme: 'Nitrogen, oxygen and argon do not absorb infrared.'
        },
        {
          text: 'Why does nitrogen, N_{2}, not absorb infrared radiation?',
          options: [
            'Its molecules have no natural frequency of vibration.',
            'Its molecules are too heavy to vibrate.',
            'There is too little nitrogen in the atmosphere.',
            'The infrared radiation cannot drive the vibrations of its molecules, so they do not resonate.'
          ],
          answer: 'D',
          scheme: 'With no driven vibration there is no resonance, so no energy is absorbed. The reason: two identical atoms have no separation of charge for the electric field of the radiation to push on.'
        },
        {
          text: 'Two vibrational energy levels of a water molecule are 0.19~eV apart. What is the wavelength of the photon the molecule absorbs in this transition?',
          options: ['\\(2.4 \\times 10^{-7}\\)~m', '\\(6.5 \\times 10^{-7}\\)~m', '\\(2.4 \\times 10^{-6}\\)~m', '\\(6.5 \\times 10^{-6}\\)~m'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\lambda = \\dfrac{hc}{E} = \\dfrac{1.24 \\times 10^{-6}}{0.19}\\) = \\(6.5 \\times 10^{-6}\\)~m.'
        },
        'break',
        {
          text: 'A vibration of a methane molecule has a natural frequency of \\(4.0 \\times 10^{13}\\)~Hz. What is the wavelength of the radiation that drives this vibration at resonance?',
          options: ['\\(7.5 \\times 10^{-9}\\)~m', '\\(7.5 \\times 10^{-6}\\)~m', '\\(1.3 \\times 10^{5}\\)~m', '\\(1.2 \\times 10^{22}\\)~m'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\lambda = \\dfrac{c}{f} = \\dfrac{3.00 \\times 10^{8}}{4.0 \\times 10^{13}}\\) = \\(7.5 \\times 10^{-6}\\)~m.'
        },
        {
          text: 'A carbon dioxide molecule in the atmosphere absorbs an infrared photon from the surface. What happens to the energy next?',
          options: [
            'It is reflected straight back to the surface.',
            'It stays in the molecule permanently.',
            'It is emitted as a photon in a random direction, or shared with other molecules in collisions.',
            'It is emitted as a photon of visible light.'
          ],
          answer: 'C',
          scheme: 'Re-emission is in all directions; in the lower atmosphere collisions often pass the energy on first.'
        },
        {
          text: 'In a one-layer model, the atmosphere absorbs all the infrared from the surface. The surface radiates 400~W~m^{-2}. What intensity does the layer radiate to space?',
          options: ['100~W~m^{-2}', '200~W~m^{-2}', '400~W~m^{-2}', '800~W~m^{-2}'],
          columns: 2,
          answer: 'B',
          scheme: 'The layer absorbs 400 and radiates it equally from two faces: 200~W~m^{-2} up and 200 down.'
        },
        {
          text: 'What is the primary cause of the enhanced greenhouse effect?',
          options: ['the burning of fossil fuels', 'the hole in the ozone layer', 'nuclear power stations', 'evaporation of water from the oceans'],
          columns: 2,
          answer: 'A',
          scheme: 'Burning fossil fuels adds carbon dioxide that stays in the air for centuries.'
        },
        {
          text: 'A planet with no atmosphere has an albedo of 0.20. Its albedo rises to 0.36. What is \\(\\dfrac{\\text{new temperature}}{\\text{old temperature}}\\)?',
          options: ['0.80', '0.89', '0.95', '1.06'],
          columns: 2,
          answer: 'C',
          scheme: '\\(T \\propto (1 - \\alpha)^{\\frac{1}{4}}\\): \\(\\left(\\dfrac{0.64}{0.80}\\right)^{\\frac{1}{4}}\\) = 0.95.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The Sun has a luminosity of \\(3.85 \\times 10^{26}\\)~W. The Earth orbits at \\(1.50 \\times 10^{11}\\)~m from the Sun and Mars at \\(2.28 \\times 10^{11}\\)~m.',
          body: [
            {
              part: 'Show that the solar constant at the Earth is about \\(1.4 \\times 10^{3}\\)~W~m^{-2}.',
              marks: 2, lines: 3,
              scheme: ['\\(S = \\dfrac{L}{4\\pi d^{2}}\\) (1)', '\\(= \\dfrac{3.85 \\times 10^{26}}{4\\pi \\times (1.50 \\times 10^{11})^{2}}\\) = \\(1.36 \\times 10^{3}\\)~W~m^{-2} (1)']
            },
            {
              part: 'Calculate the solar constant at Mars.',
              marks: 1, lines: 3,
              scheme: '\\(S_{\\mathrm{M}} = 1.36 \\times 10^{3} \\times \\left(\\dfrac{1.50}{2.28}\\right)^{2}\\) = **590~W~m^{-2}** (1)'
            },
            {
              part: 'Explain why the mean intensity of sunlight over the whole surface of Mars is a quarter of its solar constant.',
              marks: 2, lines: 4,
              scheme: ['Mars intercepts the sunlight falling on a disk of its own radius, power \\(S \\pi R^{2}\\) (1)', 'This is shared over the whole sphere, area \\(4\\pi R^{2}\\), so the mean intensity is \\(\\dfrac{S \\pi R^{2}}{4\\pi R^{2}} = \\dfrac{S}{4}\\) (1)']
            },
            {
              part: 'Mars has an albedo of 0.25 and a very thin atmosphere. Treat the surface as a black body at one temperature. Determine the mean surface temperature of Mars.',
              marks: 2, lines: 5,
              scheme: ['\\((1 - \\alpha)\\dfrac{S_{\\mathrm{M}}}{4} = \\sigma T^{4}\\), so \\(T^{4} = \\dfrac{0.75 \\times 589}{4 \\times (5.67 \\times 10^{-8})}\\) (1)', '\\(T^{4} = 1.95 \\times 10^{9}\\)~K^{4}, \\(T\\) = **210~K** (1). Allow ecf from (b).']
            }
          ]
        },
        'break',
        {
          text: 'A student uses a radiometer to measure the power radiated per unit area by three plates. Each plate is held at a temperature of 350~K.',
          body: [
            { table: { head: ['Surface', 'Power radiated per unit area / W~m^{-2}', 'Emissivity'], rows: [['Matt black paint', '835', ''], ['White paint', '770', ''], ['Polished aluminum', '43', '']] } },
            {
              part: 'Define emissivity.',
              marks: 1, lines: 2,
              scheme: 'The power radiated per unit area divided by the power radiated per unit area by a black body at the same temperature (1)'
            },
            {
              part: 'Calculate the power radiated per unit area by a black body at 350~K.',
              marks: 1, lines: 2,
              scheme: '\\(\\sigma T^{4} = (5.67 \\times 10^{-8}) \\times 350^{4}\\) = **851~W~m^{-2}** (1)'
            },
            {
              part: 'Complete the table.',
              marks: 2,
              scheme: 'Two correct (1); all three correct, 0.98, 0.90 and 0.051 (1). Allow ecf from (b).'
            },
            {
              part: 'The matt black plate has an area of 0.040~m^{2}. Calculate the total power it radiates.',
              marks: 2, lines: 3,
              scheme: ['\\(P = \\epsilon \\sigma A T^{4}\\) (1)', '\\(= 0.98 \\times 851 \\times 0.040\\) = **33~W** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A satellite studies a region of the Arctic Ocean in summer. 60% of the region is open ocean, albedo 0.06, and 40% is sea ice, albedo 0.85. The mean intensity of sunlight reaching the region is 180~W~m^{-2}.',
          body: [
            {
              part: 'Define albedo.',
              marks: 1, lines: 2,
              scheme: 'The total scattered (reflected) power divided by the total incident power (1)'
            },
            {
              part: 'Show that the albedo of the region is about 0.38.',
              marks: 2, lines: 3,
              scheme: ['Weighted by area: \\(0.60 \\times 0.06 + 0.40 \\times 0.85\\) (1)', '\\(= 0.036 + 0.34\\) = 0.376 (1)']
            },
            {
              part: 'Calculate the mean power absorbed by each square meter of the region.',
              marks: 1, lines: 2,
              scheme: '\\((1 - 0.376) \\times 180\\) = **110~W~m^{-2}** (1)'
            },
            {
              part: 'Half of the sea ice melts. Determine the increase in the mean power absorbed by each square meter.',
              marks: 2, lines: 4,
              scheme: ['New albedo \\(0.80 \\times 0.06 + 0.20 \\times 0.85\\) = 0.218 (1)', 'Absorbed \\(0.782 \\times 180\\) = 141~W~m^{-2}; increase **28~W~m^{-2}** (1). Allow ecf.']
            },
            {
              part: 'Positive feedback is a change that causes effects that increase the original change. Explain why the melting of sea ice is an example of positive feedback.',
              marks: 2, lines: 4,
              scheme: ['Open water has a lower albedo than ice, so more sunlight is absorbed and the region warms (1)', 'The warming melts more ice, which strengthens the original change (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A planet orbits a red dwarf star whose surface temperature is 3200~K. The surface of the planet is at 260~K. Treat both as black bodies.',
          body: [
            {
              part: 'Calculate the wavelength at which the emission is greatest for the star and for the planet.',
              marks: 2, lines: 4,
              scheme: ['Star: \\(\\lambda_{\\mathrm{max}} = \\dfrac{2.9 \\times 10^{-3}}{3200}\\) = **\\(9.1 \\times 10^{-7}\\)~m** (1)', 'Planet: \\(\\dfrac{2.9 \\times 10^{-3}}{260}\\) = **\\(1.1 \\times 10^{-5}\\)~m** (1)']
            },
            {
              part: 'Calculate, in eV, the energy of a photon at each of these wavelengths.',
              marks: 2, lines: 4,
              scheme: ['\\(E = \\dfrac{hc}{\\lambda}\\): star \\(\\dfrac{1.24 \\times 10^{-6}}{9.06 \\times 10^{-7}}\\) = **1.4~eV** (1)', 'Planet \\(\\dfrac{1.24 \\times 10^{-6}}{1.12 \\times 10^{-5}}\\) = **0.11~eV** (1). Allow ecf from (a).']
            },
            {
              part: 'The planet’s atmosphere contains carbon dioxide and water vapor. The spacings of the vibrational energy levels of these molecules are about 0.1~eV. Explain why the atmosphere absorbs much of the radiation emitted by the planet but little of the radiation from the star.',
              marks: 3, lines: 6,
              scheme: ['A molecule absorbs a photon only if the photon’s energy equals the gap between two of its energy levels (1)', 'Photons of about 0.1~eV from the planet match the vibrational gaps, so they are absorbed (1)', 'Photons of about 1.4~eV from the star match no gap, so most pass through (1)']
            },
            {
              part: 'Suggest why a planet orbiting a cooler star may have more of the incoming starlight absorbed by its atmosphere.',
              marks: 1, lines: 3,
              scheme: 'A cooler star’s spectrum is shifted to longer wavelengths, so more of its radiation is infrared, which the greenhouse gases can absorb (1)'
            }
          ]
        },
        'break',
        {
          text: 'One of the vibrations of a carbon dioxide molecule, a stretch in which the carbon atom moves between the two oxygen atoms, has a natural frequency of \\(7.0 \\times 10^{13}\\)~Hz.',
          body: [
            {
              part: 'State what is meant by resonance.',
              marks: 1, lines: 2,
              scheme: 'A large amplitude of oscillation when a system is driven at its natural frequency (1)'
            },
            {
              part: 'Calculate the wavelength of the radiation that is absorbed most strongly by this vibration.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = \\dfrac{c}{f} = \\dfrac{3.00 \\times 10^{8}}{7.0 \\times 10^{13}}\\) = **\\(4.3 \\times 10^{-6}\\)~m** (1)'
            },
            {
              part: 'Explain, using the resonance model, why carbon dioxide absorbs this radiation but nitrogen, N_{2}, does not.',
              marks: 3, lines: 5,
              scheme: ['The infrared drives the CO_{2} vibration at its natural frequency, so the molecule resonates (1)', 'At resonance the amplitude grows, so energy is transferred from the radiation to the molecule: it absorbs (1)', 'Infrared does not drive the vibration of N_{2}, so N_{2} does not resonate and absorbs no energy (1)', 'Accept for any point: infrared is an oscillating electric field that pushes on charges; CO_{2} has charge separation (O slightly negative, C slightly positive) that the field can drive; N_{2} has two identical atoms and no separation of charge.']
            },
            {
              part: 'After absorbing infrared, a molecule re-emits it. Explain how this re-emission makes the surface of the Earth warmer than it would be with no atmosphere.',
              marks: 2, lines: 5,
              scheme: ['Re-emission is in all directions, so part of the energy returns to the surface (1)', 'The surface receives sunlight plus this infrared, so to be in balance it must radiate more, which needs a higher temperature (1)']
            },
            {
              part: 'Name two greenhouse gases other than carbon dioxide.',
              marks: 1, lines: 2,
              scheme: 'Two of water vapor, methane, nitrous oxide (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A planet absorbs a mean intensity of 180~W~m^{-2} of sunlight. Its atmosphere is modeled as a single layer that is transparent to sunlight and absorbs all the infrared radiated by the surface. The layer radiates equally from its upper and lower faces. A, B and C are the intensities of the infrared in the diagram.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="76mm" height="42.9mm" viewBox="0 0 110 62"><text x="5" y="7" font-size="4.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Space</text><rect x="5" y="22" width="100" height="8" fill="#e8ecef" stroke="#1b1b1b" stroke-width="0.3"/><text x="104" y="27.2" font-size="3.8" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Atmosphere</text><rect x="5" y="52" width="100" height="7" fill="#cfd5da" stroke="#1b1b1b" stroke-width="0.3"/><text x="104" y="56.8" font-size="3.8" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Surface</text><line x1="22" y1="4" x2="22" y2="51.4" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="20.6,49 22,51.4 23.4,49" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="24" y="8" font-size="3.8" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Sunlight</text><text x="24" y="12.8" font-size="3.8" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">180 W m⁻²</text><line x1="50" y1="51.6" x2="50" y2="30.6" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="48.6,33 50,30.6 51.4,33" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="52" y="43" font-size="4.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text><line x1="66" y1="21.4" x2="66" y2="4" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="64.6,6.4 66,4 67.4,6.4" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="68" y="13" font-size="4.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><line x1="82" y1="30.6" x2="82" y2="51.4" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="80.6,49 82,51.4 83.4,49" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="84" y="43" font-size="4.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text></svg>' },
            {
              part: 'Explain why A must be 180~W~m^{-2}.',
              marks: 1, lines: 2,
              scheme: 'For the planet as a whole, power out to space equals power in; the layer is the only source of radiation to space, so A = 180~W~m^{-2} (1)'
            },
            {
              part: 'Show that C is 360~W~m^{-2}.',
              marks: 2, lines: 2,
              scheme: ['B = A = 180~W~m^{-2}, as the layer radiates equally from both faces (1)', 'Layer in balance: C = A + B = 360~W~m^{-2} (1). Or: surface in balance, C = 180 + B.']
            },
            {
              part: 'Determine the temperature of the surface.',
              marks: 2, lines: 2,
              scheme: ['\\(\\sigma T_{\\mathrm{s}}^{4} = 360\\), \\(T_{\\mathrm{s}}^{4} = \\dfrac{360}{5.67 \\times 10^{-8}}\\) (1)', '\\(T_{\\mathrm{s}}^{4} = 6.35 \\times 10^{9}\\)~K^{4}, \\(T_{\\mathrm{s}}\\) = **282~K** (1)']
            },
            {
              part: 'Calculate the temperature of the layer.',
              marks: 1, lines: 2,
              scheme: '\\(\\sigma T_{\\mathrm{a}}^{4} = 180\\): \\(T_{\\mathrm{a}} = \\left(\\dfrac{180}{5.67 \\times 10^{-8}}\\right)^{\\frac{1}{4}}\\) = **237~K** (1)'
            },
            {
              part: 'The model gives a surface temperature higher than the planet’s measured mean surface temperature. Suggest two reasons.',
              marks: 2, lines: 3,
              scheme: ['A real atmosphere does not absorb all the infrared from the surface; some escapes directly to space (1)', 'Any one of: convection and evaporation carry energy up without radiation; the atmosphere absorbs some sunlight directly; clouds (1)']
            }
          ]
        },
        'break',
        {
          text: 'A planet absorbs a mean intensity of 200~W~m^{-2} of sunlight. Its atmosphere is modeled as one layer that is transparent to sunlight and absorbs a fraction 0.60 of the infrared radiated by the surface, so its emissivity is also 0.60. The surface is at temperature \\(T_{\\mathrm{s}}\\) and the layer at \\(T_{\\mathrm{a}}\\).',
          body: [
            {
              part: 'By considering the energy balance of the layer, show that \\(\\sigma T_{\\mathrm{a}}^{4} = \\tfrac{1}{2} \\sigma T_{\\mathrm{s}}^{4}\\).',
              marks: 2, lines: 3,
              scheme: ['Absorbed \\(0.60 \\sigma T_{\\mathrm{s}}^{4}\\); emitted \\(0.60 \\sigma T_{\\mathrm{a}}^{4}\\) from each of two faces (1)', '\\(0.60 \\sigma T_{\\mathrm{s}}^{4} = 2 \\times 0.60 \\sigma T_{\\mathrm{a}}^{4}\\), so \\(\\sigma T_{\\mathrm{a}}^{4} = \\tfrac{1}{2} \\sigma T_{\\mathrm{s}}^{4}\\) (1)']
            },
            {
              part: 'By considering the energy balance of the surface, show that \\(\\sigma T_{\\mathrm{s}}^{4}\\) is about 290~W~m^{-2}.',
              marks: 2, lines: 4,
              scheme: ['\\(200 + 0.60 \\sigma T_{\\mathrm{a}}^{4} = \\sigma T_{\\mathrm{s}}^{4}\\), so \\(200 = \\sigma T_{\\mathrm{s}}^{4}(1 - 0.30)\\) (1)', '\\(\\sigma T_{\\mathrm{s}}^{4} = \\dfrac{200}{0.70}\\) = 286~W~m^{-2} (1)']
            },
            {
              part: 'Calculate \\(T_{\\mathrm{s}}\\).',
              marks: 1, lines: 2,
              scheme: '\\(T_{\\mathrm{s}} = \\left(\\dfrac{286}{5.67 \\times 10^{-8}}\\right)^{\\frac{1}{4}}\\) = **266~K** (1)'
            },
            {
              part: 'Show that the total intensity leaving the planet to space equals the intensity of sunlight absorbed.',
              marks: 2, lines: 3,
              scheme: ['From the surface through the layer: \\(0.40 \\times 286\\) = 114~W~m^{-2}; from the layer: \\(0.60 \\times 143\\) = 86~W~m^{-2} (1)', '\\(114 + 86\\) = 200~W~m^{-2}, equal to the sunlight absorbed (1)']
            },
            {
              part: 'More greenhouse gas is added, and the layer now absorbs a fraction 0.65. Determine the increase in \\(T_{\\mathrm{s}}\\).',
              marks: 2, lines: 3,
              scheme: ['\\(\\sigma T_{\\mathrm{s}}^{4} = \\dfrac{200}{1 - 0.325}\\) = 296~W~m^{-2}, \\(T_{\\mathrm{s}}\\) = 269~K (1)', 'Increase **2.4~K** (1). Allow ecf from (c).']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The table gives the annual mean concentration of carbon dioxide in the air at Mauna Loa, Hawaii, in parts per million (ppm).',
          body: [
            { table: { head: ['Year', '1960', '1970', '1980', '1990', '2000', '2010', '2020'], rows: [['CO_{2} / ppm', '317', '326', '339', '354', '370', '390', '414']] } },
            {
              figure: 'graph', size: [110, 50],
              x: { min: 1950, max: 2030, major: 10, minor: 5, label: 'Year', decimals: 0 },
              y: { min: 300, max: 420, major: 20, minor: 4, label: 'CO_{2} / ppm', decimals: 0 },
              points: [[1960, 317], [1970, 326], [1980, 339], [1990, 354]]
            },
            {
              part: 'Plot the remaining points on the grid and draw a smooth curve through all the points.',
              marks: 2,
              scheme: 'Points for 2000, 2010 and 2020 plotted correctly (1); smooth curve, getting steeper (1)'
            },
            {
              part: 'Determine the rate of increase of the concentration in 2010.',
              marks: 2, lines: 2,
              scheme: ['Tangent drawn at 2010 (1)', 'Gradient **2.2~ppm per year**; allow 1.8 to 2.6 (1)']
            },
            {
              part: 'Distinguish between the greenhouse effect and the enhanced greenhouse effect.',
              marks: 2, lines: 3,
              scheme: ['Greenhouse effect: the natural warming of the surface by gases in the atmosphere that absorb and re-emit infrared (1)', 'Enhanced greenhouse effect: the extra warming caused by greenhouse gases added by human activity (1)']
            },
            {
              part: 'Explain how an increase in carbon dioxide leads to a higher equilibrium temperature of the surface.',
              marks: 3, lines: 4,
              scheme: ['More of the infrared from the surface is absorbed and more is re-emitted back down (1)', 'For a time the planet radiates less to space than it absorbs, so the surface warms (1)', 'It warms until power out equals power in again, at a higher temperature (1)']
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
          text: 'A rocky planet with no atmosphere orbits a star of luminosity \\(2.4 \\times 10^{25}\\)~W at a distance of \\(3.0 \\times 10^{10}\\)~m. Its albedo is 0.30, and its surface radiates as a black body.',
          body: [
            {
              part: 'The planet rotates quickly, so its whole surface is at one temperature. Determine this temperature.',
              marks: 4, lines: 7,
              scheme: ['\\(S = \\dfrac{L}{4\\pi d^{2}} = \\dfrac{2.4 \\times 10^{25}}{4\\pi \\times (3.0 \\times 10^{10})^{2}}\\) = \\(2.1 \\times 10^{3}\\)~W~m^{-2} (1)', '\\((1 - \\alpha)\\dfrac{S}{4} = \\sigma T^{4}\\) (1)', '\\(T^{4} = \\dfrac{0.70 \\times 2122}{4 \\times (5.67 \\times 10^{-8})}\\) = \\(6.55 \\times 10^{9}\\)~K^{4} (1)', '\\(T\\) = **284~K** (1)']
            },
            {
              part: 'In fact the planet always keeps the same face toward its star. The night side radiates almost nothing, and the day side is at one temperature. Show that the temperature of the day side is \\(2^{\\frac{1}{4}}\\) times the temperature found in (a), and calculate it.',
              marks: 3, lines: 7,
              scheme: ['The power absorbed is unchanged, \\((1 - \\alpha) S \\pi R^{2}\\), but it is radiated by a hemisphere of area \\(2\\pi R^{2}\\), not \\(4\\pi R^{2}\\) (1)', 'So \\(\\sigma T_{\\mathrm{d}}^{4} = (1 - \\alpha)\\dfrac{S}{2}\\), twice \\(\\sigma T^{4}\\), and \\(T_{\\mathrm{d}} = 2^{\\frac{1}{4}} T\\) (1)', '\\(T_{\\mathrm{d}} = 1.19 \\times 284\\) = **338~K** (1). Allow ecf from (a).']
            },
            {
              part: 'Even on the day side, the temperature is not the same everywhere. Explain why the point directly below the star is hotter than the edge of the day side.',
              marks: 2, lines: 4,
              scheme: ['Near the edge the starlight strikes the surface at a glancing angle, so the same beam is spread over a larger area (1)', 'The intensity absorbed there is smaller, so the surface radiates less and is at a lower temperature (1)']
            }
          ]
        },
        'break',
        {
          text: 'A thick atmosphere can be modeled as \\(N\\) separate layers, one above another. Each layer is transparent to sunlight, absorbs all the infrared that reaches it, and radiates equally from its upper and lower faces. The surface absorbs a mean intensity \\(F\\) of sunlight.',
          body: [
            {
              part: 'For two layers, show that the surface radiates an intensity \\(3F\\).',
              marks: 3, lines: 5,
              scheme: ['Top layer: it alone radiates to space, so it radiates \\(F\\) up and \\(F\\) down (1)', 'Top layer in balance: it absorbs \\(2F\\), all from the lower layer, which radiates \\(2F\\) up and \\(2F\\) down (1)', 'Lower layer in balance: it absorbs \\(4F\\) = surface emission + \\(F\\), so the surface radiates \\(3F\\) (1). Or: surface in balance, \\(F + 2F = 3F\\).']
            },
            {
              part: 'Suggest an expression for the intensity radiated by the surface with \\(N\\) layers.',
              marks: 1, lines: 2,
              scheme: '\\((N + 1)F\\) (1)'
            },
            {
              part: 'Venus has a solar constant of \\(2.6 \\times 10^{3}\\)~W~m^{-2}, an albedo of 0.76 and a mean surface temperature of 735~K. Estimate the number of layers that the model needs to give this temperature.',
              marks: 3, lines: 5,
              scheme: ['\\(F = (1 - \\alpha)\\dfrac{S}{4} = 0.24 \\times \\dfrac{2.6 \\times 10^{3}}{4}\\) = 156~W~m^{-2} (1)', '\\(\\sigma T_{\\mathrm{s}}^{4} = (5.67 \\times 10^{-8}) \\times 735^{4}\\) = \\(1.65 \\times 10^{4}\\)~W~m^{-2} (1)', '\\(N + 1 = \\dfrac{1.65 \\times 10^{4}}{156}\\) = 106, so **about 100 layers** (1)']
            },
            {
              part: 'Explain why the model suits Venus better than the Earth, and state one way in which it fails for any real planet.',
              marks: 2, lines: 3,
              scheme: ['The Venus atmosphere is so dense that infrared is absorbed and re-emitted many times on the way up; the Earth’s absorbs only part of it (1)', 'Any one of: convection carries energy upward without radiation; some sunlight is absorbed or reflected by the atmosphere; layers do not absorb all wavelengths (1)']
            }
          ]
        }
      ]
    }
  ]
});
