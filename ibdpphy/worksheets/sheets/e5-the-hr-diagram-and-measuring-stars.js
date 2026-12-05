// E.5 deck slides 23–42 (Parts 3 and 4): the Hertzsprung–Russell diagram and its regions, the main sequence, red
// giants, supergiants, white dwarfs and the instability strip, lines of constant radius, the Sun’s path, stellar
// parallax and the parsec, units of distance, luminosity and apparent brightness, the solar constant, Wien’s law and
// the Stefan–Boltzmann law for stars, and finding a star’s radius. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'The HR diagram and measuring stars',
  file: 'E.5 - The HR Diagram and Measuring Stars',
  footer: 'The HR Diagram and Measuring Stars, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. For the Sun, take the luminosity \\(L_{\\odot}\\) = \\(3.85 \\times 10^{26}\\)~W, the radius \\(R_{\\odot}\\) = \\(6.96 \\times 10^{8}\\)~m and the surface temperature \\(T_{\\odot}\\) = 5800~K.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'What is plotted on the horizontal axis of a Hertzsprung–Russell (HR) diagram?',
          options: [
            'surface temperature, increasing to the right',
            'surface temperature, decreasing to the right',
            'luminosity, increasing to the right',
            'mass, decreasing to the right'
          ],
          answer: 'B',
          scheme: 'Hot stars are on the left, cool stars on the right.'
        },
        {
          text: 'A star lies in the upper right of the HR diagram. Which describes the star?',
          options: ['hot, faint and small', 'hot, luminous and small', 'cool, faint and small', 'cool, luminous and large'],
          columns: 2,
          answer: 'D',
          scheme: 'Cool yet luminous, so very large.'
        },
        {
          text: 'Why do most of the stars on an HR diagram lie on the main sequence?',
          options: [
            'Fusing hydrogen in the core is the longest stage of a star’s life.',
            'Most stars have the same mass as the Sun.',
            'Main sequence stars are the brightest, so they are the easiest to see.',
            'Stars move along the main sequence as they age.'
          ],
          answer: 'A',
          scheme: 'Stars spend most of their lives fusing hydrogen in the core.'
        },
        {
          text: 'A star has twice the surface temperature of the Sun and four times its luminosity. What is its radius?',
          options: ['\\(0.25\\,R_{\\odot}\\)', '\\(0.5\\,R_{\\odot}\\)', '\\(1\\,R_{\\odot}\\)', '\\(2\\,R_{\\odot}\\)'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\dfrac{R}{R_{\\odot}} = \\sqrt{\\dfrac{L}{L_{\\odot}}}\\left(\\dfrac{T_{\\odot}}{T}\\right)^{2} = \\sqrt{4} \\times \\left(\\dfrac{1}{2}\\right)^{2}\\) = 0.5.'
        },
        'break',
        {
          text: 'Two stars have the same radius. Star X has twice the surface temperature of star Y. What is \\(\\dfrac{\\text{luminosity of X}}{\\text{luminosity of Y}}\\)?',
          options: ['2', '4', '8', '16'],
          columns: 2,
          answer: 'D',
          scheme: '\\(L = 4\\pi R^{2}\\sigma T^{4}\\): \\(2^{4} = 16\\).'
        },
        {
          text: 'On an HR diagram, how does a line joining stars of the same radius run?',
          options: ['vertically', 'horizontally', 'down to the right', 'up to the right'],
          columns: 2,
          answer: 'C',
          scheme: 'For one radius \\(L \\propto T^{4}\\), and temperature decreases to the right.'
        },
        {
          text: 'The spectrum of a star peaks at a wavelength of 480~nm. What is its surface temperature?',
          options: ['1.4~K', '1700~K', '6000~K', '\\(1.4 \\times 10^{6}\\)~K'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\lambda_{\\max}T = 2.9 \\times 10^{-3}\\)~m~K, so \\(T = \\dfrac{2.9 \\times 10^{-3}}{4.8 \\times 10^{-7}}\\) = 6000~K.'
        },
        {
          text: 'The solar constant at the Earth is 1360~W~m^{-2}. Jupiter is 5.2~AU from the Sun. What is the solar constant at Jupiter?',
          options: ['50~W~m^{-2}', '260~W~m^{-2}', '600~W~m^{-2}', '7100~W~m^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(b \\propto \\frac{1}{d^{2}}\\): \\(\\frac{1360}{5.2^{2}}\\) = 50~W~m^{-2}.'
        },
        {
          text: 'A star has a parallax angle of 0.050 arc-second. What is its distance?',
          options: ['0.050~pc', '2.0~pc', '20~pc', '65~pc'],
          columns: 2,
          answer: 'C',
          scheme: '\\(d = \\frac{1}{p} = \\frac{1}{0.050}\\) = 20~pc.'
        },
        'break',
        {
          text: 'A star is 2.5~pc away. What is this distance in meters?',
          options: ['\\(3.8 \\times 10^{11}\\)~m', '\\(2.4 \\times 10^{16}\\)~m', '\\(7.7 \\times 10^{16}\\)~m', '\\(2.5 \\times 10^{17}\\)~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(2.5 \\times 3.26 \\times (9.46 \\times 10^{15})\\) = \\(7.7 \\times 10^{16}\\)~m.'
        },
        {
          text: 'Over six months a nearby star appears to move through a total angle of 0.30 arc-second against the distant stars. What is its distance?',
          options: ['0.15~pc', '3.3~pc', '6.7~pc', '11~pc'],
          columns: 2,
          answer: 'C',
          scheme: 'The parallax angle is half the shift, 0.15 arc-second: \\(d = \\frac{1}{0.15}\\) = 6.7~pc.'
        },
        {
          text: 'Star X is twice as far from the Earth as star Y. What is \\(\\dfrac{\\text{parallax angle of X}}{\\text{parallax angle of Y}}\\)?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'B',
          scheme: '\\(p \\propto \\frac{1}{d}\\).'
        },
        {
          text: 'Which distance is the greatest?',
          options: ['1~AU', '1~ly', '1~pc', '\\(1.0 \\times 10^{16}\\)~m'],
          columns: 2,
          answer: 'C',
          scheme: '1~pc = 3.26~ly = \\(3.08 \\times 10^{16}\\)~m.'
        },
        'break',
        {
          text: 'A star is moved to three times its distance from an observer. What happens to its apparent brightness?',
          options: ['It is divided by 3.', 'It is divided by 9.', 'It stays the same.', 'It is multiplied by 3.'],
          columns: 2,
          answer: 'B',
          scheme: '\\(b = \\frac{L}{4\\pi d^{2}}\\): three times the distance, one ninth the brightness.'
        },
        {
          text: 'A star of luminosity \\(4.0 \\times 10^{28}\\)~W is \\(2.0 \\times 10^{17}\\)~m from the Earth. What is its apparent brightness at the Earth?',
          options: ['\\(8.0 \\times 10^{-8}\\)~W~m^{-2}', '\\(1.6 \\times 10^{-5}\\)~W~m^{-2}', '\\(1.0 \\times 10^{-6}\\)~W~m^{-2}', '\\(2.0 \\times 10^{11}\\)~W~m^{-2}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(b = \\dfrac{L}{4\\pi d^{2}} = \\dfrac{4.0 \\times 10^{28}}{4\\pi \\times (2.0 \\times 10^{17})^{2}}\\) = \\(8.0 \\times 10^{-8}\\)~W~m^{-2}.'
        },
        {
          text: 'Stars A and B have the same apparent brightness. A is three times as far away as B. What is \\(\\dfrac{\\text{luminosity of A}}{\\text{luminosity of B}}\\)?',
          options: ['\\(\\dfrac{1}{9}\\)', '\\(\\dfrac{1}{3}\\)', '3', '9'],
          columns: 2,
          answer: 'D',
          scheme: '\\(L = 4\\pi d^{2} b\\): three times the distance needs nine times the luminosity.'
        },
        {
          text: 'Where on the HR diagram is the instability strip?',
          options: [
            'a narrow band above the main sequence',
            'across the bottom, below the white dwarfs',
            'along the lower part of the main sequence',
            'in the lower right, among the coolest faint stars'
          ],
          answer: 'A',
          scheme: 'The pulsating stars lie in this band.'
        },
        {
          text: 'Stars P and Q have the same luminosity. The surface temperature of P is three times that of Q. What is \\(\\dfrac{\\text{radius of P}}{\\text{radius of Q}}\\)?',
          options: ['\\(\\dfrac{1}{81}\\)', '\\(\\dfrac{1}{9}\\)', '\\(\\dfrac{1}{3}\\)', '9'],
          columns: 2,
          answer: 'B',
          scheme: 'Same \\(L\\): \\(R^{2}T^{4}\\) is constant, so \\(R \\propto \\frac{1}{T^{2}}\\), giving \\(\\frac{1}{9}\\).'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'The axes of an HR diagram are shown. Both scales are logarithmic.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="125mm" height="95.8mm" viewBox="0 0 120 92"><rect x="22" y="6" width="90" height="70" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="22.0" y1="76" x2="22.0" y2="77.5" stroke="#1b1b1b" stroke-width="0.3"/><text x="22.0" y="81" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">40 000</text><line x1="44.5" y1="76" x2="44.5" y2="77.5" stroke="#1b1b1b" stroke-width="0.3"/><text x="44.5" y="81" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">20 000</text><line x1="67.0" y1="76" x2="67.0" y2="77.5" stroke="#1b1b1b" stroke-width="0.3"/><text x="67.0" y="81" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10 000</text><line x1="89.5" y1="76" x2="89.5" y2="77.5" stroke="#1b1b1b" stroke-width="0.3"/><text x="89.5" y="81" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">5000</text><line x1="112.0" y1="76" x2="112.0" y2="77.5" stroke="#1b1b1b" stroke-width="0.3"/><text x="112.0" y="81" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2500</text><line x1="20.5" y1="76.0" x2="22" y2="76.0" stroke="#1b1b1b" stroke-width="0.3"/><text x="19.5" y="77.0" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10<tspan dy="-1.3" font-size="2.2">−4</tspan></text><line x1="20.5" y1="62.0" x2="22" y2="62.0" stroke="#1b1b1b" stroke-width="0.3"/><text x="19.5" y="63.0" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10<tspan dy="-1.3" font-size="2.2">−2</tspan></text><line x1="20.5" y1="48.0" x2="22" y2="48.0" stroke="#1b1b1b" stroke-width="0.3"/><text x="19.5" y="49.0" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">1</text><line x1="20.5" y1="34.0" x2="22" y2="34.0" stroke="#1b1b1b" stroke-width="0.3"/><text x="19.5" y="35.0" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10<tspan dy="-1.3" font-size="2.2">2</tspan></text><line x1="20.5" y1="20.0" x2="22" y2="20.0" stroke="#1b1b1b" stroke-width="0.3"/><text x="19.5" y="21.0" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10<tspan dy="-1.3" font-size="2.2">4</tspan></text><line x1="20.5" y1="6.0" x2="22" y2="6.0" stroke="#1b1b1b" stroke-width="0.3"/><text x="19.5" y="7.0" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">10<tspan dy="-1.3" font-size="2.2">6</tspan></text><text x="67.0" y="87" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Surface temperature / K</text><text x="5" y="41.0" font-size="3.2" text-anchor="middle" transform="rotate(-90 5 41.0)" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Luminosity / solar luminosities</text></svg>' },
            {
              part: 'On the axes, sketch and label the regions where these stars are found: main sequence, red giants, supergiants, white dwarfs.',
              marks: 3,
              scheme: ['Main sequence: a band from the upper left to the lower right (1)', 'Red giants above the main sequence on the right, supergiants across the top (1)', 'White dwarfs in the lower left, below the main sequence (1)']
            },
            {
              part: 'Mark, with the letter S, the position of the Sun.',
              marks: 1,
              scheme: 'On the main sequence at about 5800~K and a luminosity of 1 (1)'
            },
            {
              part: 'Draw an arrow to show the path the Sun will follow after it leaves the main sequence.',
              marks: 2,
              scheme: ['Up and to the right, to the red giants (1)', 'Then across to the left and down to the white dwarfs (1)']
            },
            {
              part: 'White dwarfs are hot but faint. Explain what this shows about their size.',
              marks: 2, lines: 3,
              scheme: ['A hot surface radiates a large power from each square meter (1)', 'A small total luminosity then means a very small surface area, so they are very small (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table gives data for four stars.',
          body: [
            { table: { head: ['Star', 'A', 'B', 'C', 'D'], rows: [['Surface temperature / K', '25~000', '3500', '12~000', '3200'], ['\\(\\dfrac{L}{L_{\\odot}}\\)', '\\(1 \\times 10^{4}\\)', '\\(1 \\times 10^{3}\\)', '0.005', '0.01']] } },
            {
              part: 'Identify, for each star, the type of star it is.',
              marks: 2, lines: 2,
              scheme: ['A main sequence; B red giant (1)', 'C white dwarf; D main sequence (1)']
            },
            {
              part: 'Determine the radius of star B in units of the Sun’s radius.',
              marks: 2, lines: 4,
              scheme: ['\\(L = 4\\pi R^{2}\\sigma T^{4}\\), so \\(\\dfrac{R}{R_{\\odot}} = \\sqrt{\\dfrac{L}{L_{\\odot}}}\\left(\\dfrac{T_{\\odot}}{T}\\right)^{2}\\) (1)', '\\(\\sqrt{1000} \\times \\left(\\dfrac{5800}{3500}\\right)^{2}\\) = **87** (1)']
            },
            {
              part: 'Determine the radius of star C in meters, and compare it with the radius of the Earth, \\(6.4 \\times 10^{6}\\)~m.',
              marks: 3, lines: 5,
              scheme: ['\\(\\dfrac{R}{R_{\\odot}} = \\sqrt{0.005} \\times \\left(\\dfrac{5800}{12~000}\\right)^{2}\\) = 0.017 (1)', '\\(R = 0.0165 \\times (6.96 \\times 10^{8})\\) = **\\(1.1 \\times 10^{7}\\)~m** (1)', 'About twice the radius of the Earth (1)']
            },
            {
              part: 'Star A and star D are both on the main sequence. State and explain which will stay on the main sequence longer.',
              marks: 2, lines: 4,
              scheme: ['D (1)', 'It has a much smaller mass and a far smaller luminosity, so it uses its fuel far more slowly (1)']
            }
          ]
        },
        'break',
        {
          text: 'A star is very nearly a black body.',
          body: [
            {
              part: 'Show that, for stars of the same radius, \\(L \\propto T^{4}\\).',
              marks: 1, lines: 2,
              scheme: '\\(L = \\sigma A T^{4} = 4\\pi R^{2}\\sigma T^{4}\\); with \\(R\\) fixed, \\(4\\pi R^{2}\\sigma\\) is constant (1)'
            },
            {
              part: 'Show that, on a graph of \\(\\lg L\\) against \\(\\lg T\\), the stars of one radius lie on a straight line of gradient 4.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lg L = 4\\lg T + \\lg(4\\pi R^{2}\\sigma)\\) (1)', 'This is \\(y = mx + c\\) with \\(m = 4\\) and \\(c\\) constant for one radius (1)']
            },
            {
              part: 'Explain why, on an HR diagram, these lines slope down to the right.',
              marks: 2, lines: 3,
              scheme: ['Temperature decreases to the right (1)', 'For one radius a lower temperature means a lower luminosity, so the line falls (1)']
            },
            {
              part: 'State where the line for a larger radius lies on the HR diagram.',
              marks: 1, lines: 1,
              scheme: 'Above and to the right of the first line (1)'
            },
            {
              part: 'A star leaves the main sequence. Its surface temperature falls from 5800~K to 4000~K and its luminosity rises from \\(1\\,L_{\\odot}\\) to \\(1000\\,L_{\\odot}\\). Determine the factor by which its radius increases.',
              marks: 2, lines: 4,
              scheme: ['\\(\\dfrac{R_{2}}{R_{1}} = \\sqrt{\\dfrac{L_{2}}{L_{1}}}\\left(\\dfrac{T_{1}}{T_{2}}\\right)^{2}\\) (1)', '\\(\\sqrt{1000} \\times \\left(\\dfrac{5800}{4000}\\right)^{2}\\) = **66** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The graph shows the spectrum of a star: the intensity of its radiation at each wavelength \\(\\lambda\\).',
          body: [
            {
              figure: 'graph', size: [120, 56],
              x: { min: 0, max: 2000, major: 200, minor: 4, label: '*λ* / nm', decimals: 0 },
              y: { min: 0, max: 1.2, major: 0.2, minor: 2, label: 'Intensity / arbitrary units', decimals: 1 },
              path: [[100, 0], [150, 0.022], [200, 0.171], [250, 0.453], [300, 0.732], [350, 0.917], [400, 0.994], [420, 1.0], [450, 0.989], [500, 0.934], [600, 0.765], [700, 0.594], [800, 0.453], [900, 0.345], [1000, 0.265], [1200, 0.16], [1400, 0.101], [1600, 0.066], [1800, 0.045], [2000, 0.032]]
            },
            {
              part: 'Determine the surface temperature of the star.',
              marks: 2, lines: 3,
              scheme: ['Peak at about 420~nm (1)', '\\(\\lambda_{\\max}T = 2.9 \\times 10^{-3}\\)~m~K, so \\(T = \\dfrac{2.9 \\times 10^{-3}}{4.2 \\times 10^{-7}}\\) = **6900~K** (1)']
            },
            {
              part: 'The luminosity of the star is \\(2.0 \\times 10^{27}\\)~W. Determine its radius.',
              marks: 3, lines: 4,
              scheme: ['\\(L = 4\\pi R^{2}\\sigma T^{4}\\), so \\(R = \\sqrt{\\dfrac{L}{4\\pi\\sigma T^{4}}}\\) (1)', '\\(R = \\sqrt{\\dfrac{2.0 \\times 10^{27}}{4\\pi \\times (5.67 \\times 10^{-8}) \\times 6900^{4}}}\\) (1)', '= **\\(1.1 \\times 10^{9}\\)~m** (1). Allow ecf.']
            },
            {
              part: 'Dark lines cross the spectrum at certain wavelengths. State what they tell astronomers about the star.',
              marks: 1, lines: 2,
              scheme: 'The elements in its outer layers, its composition (1)'
            },
            {
              part: 'Sketch, on the same axes, the spectrum of a star of the same radius with a lower surface temperature.',
              marks: 2,
              scheme: ['Peak at a longer wavelength (1)', 'Curve lower than the first at every wavelength (1)']
            }
          ]
        },
        'break',
        {
          text: 'The diagram shows how the parallax angle \\(p\\) of a nearby star is measured from the Earth six months apart.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="76mm" height="55.1mm" viewBox="0 0 100 72.5"><circle cx="12" cy="5" r="0.7" fill="#1b1b1b"/><circle cx="24" cy="5" r="0.7" fill="#1b1b1b"/><circle cx="37" cy="5" r="0.7" fill="#1b1b1b"/><circle cx="63" cy="5" r="0.7" fill="#1b1b1b"/><circle cx="76" cy="5" r="0.7" fill="#1b1b1b"/><text x="96" y="6" font-size="3" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">distant stars</text><ellipse cx="50" cy="56" rx="22" ry="5" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="50" cy="56" r="2.2" fill="#1b1b1b"/><text x="50" y="65" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Sun</text><circle cx="28" cy="56" r="1.3" fill="#1b1b1b"/><circle cx="72" cy="56" r="1.3" fill="#1b1b1b"/><text x="26" y="62" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Earth in January</text><text x="74" y="62" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Earth in July</text><circle cx="50" cy="22" r="1.4" fill="#1b1b1b"/><text x="53" y="21" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">nearby star</text><line x1="28" y1="56" x2="50" y2="22" stroke="#1b1b1b" stroke-width="0.3"/><line x1="72" y1="56" x2="50" y2="22" stroke="#1b1b1b" stroke-width="0.3"/><line x1="50" y1="56" x2="50" y2="22" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.2 1"/><path d="M50,30 A8,8 0 0,0 54.35,28.72" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="51.2" y="34" font-size="3.2" font-style="italic" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">p</text><text x="99" y="71" font-size="2.7" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#444">Not to scale</text></svg>' },
            {
              part: 'Explain why the nearby star appears to move against the distant stars over a year.',
              marks: 2, lines: 2,
              scheme: ['The Earth moves around its orbit, so the star is seen from different positions (1)', 'The distant stars are so far away that their direction hardly changes, so the nearby star shifts against them (1)']
            },
            {
              part: 'The star appears to move through a total angle of 0.42 arc-second between January and July. Calculate its distance in parsecs.',
              marks: 2, lines: 2,
              scheme: ['\\(p = \\dfrac{0.42}{2}\\) = 0.21 arc-second (1)', '\\(d = \\dfrac{1}{p} = \\dfrac{1}{0.21}\\) = **4.8~pc** (1)']
            },
            {
              part: 'Convert this distance to light years and to meters.',
              marks: 2, lines: 2,
              scheme: ['\\(4.76 \\times 3.26\\) = **16~ly** (1)', '\\(15.5 \\times (9.46 \\times 10^{15})\\) = **\\(1.5 \\times 10^{17}\\)~m** (1). Allow ecf.']
            },
            {
              part: 'The parallax angle is measured with an uncertainty of ±0.01 arc-second. Determine the absolute uncertainty in the distance in parsecs.',
              marks: 2, lines: 2,
              scheme: ['Fractional uncertainty \\(\\dfrac{0.01}{0.21}\\) = 0.048, the same for \\(d\\) (1)', '\\(0.048 \\times 4.76\\) = ±**0.2~pc** (1)']
            },
            {
              part: 'Explain why this method cannot measure the distance to very distant stars.',
              marks: 1, lines: 2,
              scheme: 'The parallax angle becomes too small to measure, smaller than its uncertainty (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The solar constant, the apparent brightness of the Sun at the Earth, is 1360~W~m^{-2}. Mars orbits the Sun at a distance of 1.52~AU.',
          body: [
            {
              part: 'Define apparent brightness.',
              marks: 1, lines: 2,
              scheme: 'The power received per unit area, on a surface facing the star (1)'
            },
            {
              part: 'Calculate the apparent brightness of the Sun at Mars.',
              marks: 2, lines: 3,
              scheme: ['\\(b = \\dfrac{L}{4\\pi d^{2}}\\), so \\(b \\propto \\dfrac{1}{d^{2}}\\) (1)', '\\(\\dfrac{1360}{1.52^{2}}\\) = **590~W~m^{-2}** (1)']
            },
            {
              part: 'A rover on Mars has solar panels of total area 2.0~m^{2}, facing the Sun. Calculate the power of sunlight falling on them, ignoring the Martian atmosphere.',
              marks: 1, lines: 2,
              scheme: '\\(590 \\times 2.0\\) = **\\(1.2 \\times 10^{3}\\)~W** (1). Allow ecf.'
            },
            {
              part: 'Use the luminosity and radius of the Sun to show that its surface temperature is about 5800~K.',
              marks: 2, lines: 4,
              scheme: ['\\(L = 4\\pi R^{2}\\sigma T^{4}\\), so \\(T = \\left(\\dfrac{L}{4\\pi R^{2}\\sigma}\\right)^{\\frac{1}{4}}\\) (1)', '\\(\\left(\\dfrac{3.85 \\times 10^{26}}{4\\pi \\times (6.96 \\times 10^{8})^{2} \\times (5.67 \\times 10^{-8})}\\right)^{\\frac{1}{4}}\\) = **5800~K** (1)']
            },
            {
              part: 'Calculate the wavelength at which the Sun’s spectrum peaks.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda_{\\max} = \\dfrac{2.9 \\times 10^{-3}}{5780}\\) = **\\(5.0 \\times 10^{-7}\\)~m** (1)'
            }
          ]
        },
        'break',
        {
          text: 'An astronomer studies a star. Its parallax angle is 0.025 arc-second and its apparent brightness at the Earth is \\(5.0 \\times 10^{-10}\\)~W~m^{-2}. Its spectrum peaks at a wavelength of 341~nm.',
          body: [
            {
              part: 'Show that the distance to the star is about \\(1.2 \\times 10^{18}\\)~m.',
              marks: 2, lines: 3,
              scheme: ['\\(d = \\dfrac{1}{0.025}\\) = 40~pc (1)', '\\(40 \\times 3.26 \\times (9.46 \\times 10^{15})\\) = \\(1.23 \\times 10^{18}\\)~m (1)']
            },
            {
              part: 'Determine the luminosity of the star, in units of the Sun’s luminosity.',
              marks: 2, lines: 4,
              scheme: ['\\(b = \\dfrac{L}{4\\pi d^{2}}\\), so \\(L = 4\\pi d^{2} b = 4\\pi \\times (1.23 \\times 10^{18})^{2} \\times (5.0 \\times 10^{-10})\\) = \\(9.6 \\times 10^{27}\\)~W (1)', '\\(\\dfrac{9.6 \\times 10^{27}}{3.85 \\times 10^{26}}\\) = **25** (1)']
            },
            {
              part: 'Calculate the surface temperature of the star.',
              marks: 1, lines: 2,
              scheme: '\\(T = \\dfrac{2.9 \\times 10^{-3}}{3.41 \\times 10^{-7}}\\) = **8500~K** (1)'
            },
            {
              part: 'Determine the radius of the star, in units of the Sun’s radius.',
              marks: 2, lines: 4,
              scheme: ['\\(\\dfrac{R}{R_{\\odot}} = \\sqrt{\\dfrac{L}{L_{\\odot}}}\\left(\\dfrac{T_{\\odot}}{T}\\right)^{2}\\) (1)', '\\(\\sqrt{25} \\times \\left(\\dfrac{5800}{8500}\\right)^{2}\\) = **2.3** (1). Allow ecf.']
            },
            {
              part: 'State the region of the HR diagram in which the star lies.',
              marks: 1, lines: 1,
              scheme: 'The main sequence, above and to the left of the Sun (1)'
            }
          ]
        },
        'break',
        {
          text: 'In a laboratory model of a star, a student measures the intensity \\(b\\) of the light from a small lamp, which radiates equally in all directions, at distances \\(d\\) from it.',
          body: [
            { table: { head: ['\\(d\\) / m', '0.20', '0.30', '0.40', '0.50', '0.60'], rows: [['\\(b\\) / W~m^{-2}', '2.95', '1.35', '0.74', '0.49', '0.33'], ['\\(\\dfrac{1}{d^{2}}\\) / m^{-2}', '', '11.1', '', '4.00', '2.78']] } },
            {
              figure: 'graph', size: [110, 46],
              x: { min: 0, max: 30, major: 5, minor: 5, label: '1 / *d*^{2} / m^{-2}', decimals: 0 },
              y: { min: 0, max: 3.5, major: 0.5, minor: 5, label: '*b* / W~m^{-2}', decimals: 1 },
              points: [[11.1, 1.35], [4.0, 0.49], [2.78, 0.33]]
            },
            {
              part: 'Complete the table, plot the two remaining points and draw the line of best fit.',
              marks: 2,
              scheme: ['25.0 and 6.25, plotted at (25.0, 2.95) and (6.25, 0.74) (1)', 'A straight line through the origin (1)']
            },
            {
              part: 'Explain why the graph is expected to be a straight line through the origin.',
              marks: 2, lines: 2,
              scheme: ['\\(b = \\dfrac{L}{4\\pi d^{2}}\\), with \\(L\\) constant (1)', 'So \\(b\\) is proportional to \\(\\frac{1}{d^{2}}\\), with gradient \\(\\frac{L}{4\\pi}\\) (1)']
            },
            {
              part: 'Determine the power the lamp emits as light.',
              marks: 3, lines: 4,
              scheme: ['Gradient from a large triangle, about \\(\\dfrac{2.95}{25}\\) = 0.118~W (1)', 'Gradient \\(= \\dfrac{L}{4\\pi}\\), so \\(L = 4\\pi \\times 0.118\\) (1); = **1.5~W** (1). Accept 1.4–1.6~W.']
            },
            {
              part: 'Light from the room adds a constant amount to every reading. State the effect on the graph.',
              marks: 1, lines: 2,
              scheme: 'The line has the same gradient but a positive intercept on the \\(b\\) axis (1)'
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
          text: 'Two stars, A and B, orbit each other and are at the same distance from the Earth. The parallax angle of the pair is 0.25 arc-second. Measurements of the two stars are given.',
          body: [
            { table: { head: ['Star', 'Peak wavelength / nm', 'Apparent brightness / W~m^{-2}'], rows: [['A', '510', '\\(2.0 \\times 10^{-9}\\)'], ['B', '116', '\\(1.7 \\times 10^{-11}\\)']] } },
            {
              part: 'Explain why \\(\\frac{L_{\\mathrm{A}}}{L_{\\mathrm{B}}}\\) is equal to the ratio of the apparent brightnesses, and show that it is about 120.',
              marks: 2, lines: 3,
              scheme: ['\\(L = 4\\pi d^{2} b\\) with the same \\(d\\) for both, so \\(L \\propto b\\) (1)', '\\(\\dfrac{2.0 \\times 10^{-9}}{1.7 \\times 10^{-11}}\\) = 118 (1)']
            },
            {
              part: 'Determine \\(\\frac{R_{\\mathrm{A}}}{R_{\\mathrm{B}}}\\).',
              marks: 3, lines: 4,
              scheme: ['\\(T_{\\mathrm{A}} = \\dfrac{2.9 \\times 10^{-3}}{5.10 \\times 10^{-7}}\\) = 5700~K and \\(T_{\\mathrm{B}} = \\dfrac{2.9 \\times 10^{-3}}{1.16 \\times 10^{-7}}\\) = 25~000~K (1)', '\\(\\dfrac{R_{\\mathrm{A}}}{R_{\\mathrm{B}}} = \\sqrt{\\dfrac{L_{\\mathrm{A}}}{L_{\\mathrm{B}}}}\\left(\\dfrac{T_{\\mathrm{B}}}{T_{\\mathrm{A}}}\\right)^{2}\\) (1)', '\\(\\sqrt{120} \\times \\left(\\dfrac{25~000}{5700}\\right)^{2}\\) = **210** (1)']
            },
            {
              part: 'Determine the radius of star B, and identify what kind of star it is.',
              marks: 4, lines: 6,
              scheme: ['\\(d = \\dfrac{1}{0.25}\\) = 4.0~pc = \\(1.23 \\times 10^{17}\\)~m (1)', '\\(L_{\\mathrm{B}} = 4\\pi d^{2} b_{\\mathrm{B}} = 4\\pi \\times (1.23 \\times 10^{17})^{2} \\times (1.7 \\times 10^{-11})\\) = \\(3.2 \\times 10^{24}\\)~W (1)', '\\(R_{\\mathrm{B}} = \\sqrt{\\dfrac{L_{\\mathrm{B}}}{4\\pi\\sigma T_{\\mathrm{B}}^{4}}}\\) = **\\(3.4 \\times 10^{6}\\)~m** (1)', 'Hot, faint and smaller than the Earth: a white dwarf (1)']
            }
          ]
        },
        'break',
        {
          text: 'A space telescope orbits the Sun at a distance of 5.2~AU, much farther out than the Earth. It measures parallax angles from opposite sides of its orbit, six months of its own orbit apart.',
          body: [
            {
              part: 'Show that a star with a parallax angle \\(p\\), in arc-seconds, measured from this telescope is at a distance of \\(\\frac{5.2}{p}\\) parsecs.',
              marks: 2, lines: 4,
              scheme: ['For small angles \\(d = \\dfrac{\\text{baseline}}{p}\\), so \\(d\\) is proportional to the radius of the orbit (1)', 'A parallax of 1 arc-second at 1~AU means 1~pc, so at 5.2~AU it means 5.2~pc: \\(d = \\dfrac{5.2}{p}\\) (1)']
            },
            {
              part: 'Both this telescope and one in orbit near the Earth can measure angles down to 0.001 arc-second. Compare the greatest distances the two can measure.',
              marks: 2, lines: 3,
              scheme: ['Near the Earth: \\(\\dfrac{1}{0.001}\\) = 1000~pc; this telescope: \\(\\dfrac{5.2}{0.001}\\) = 5200~pc (1)', 'It reaches 5.2 times as far (1)']
            },
            {
              part: 'The telescope measures a parallax angle of 0.26 arc-second for a star with a surface temperature of 4000~K and an apparent brightness of \\(1.5 \\times 10^{-9}\\)~W~m^{-2}. Determine whether the star is on the main sequence. Main sequence stars at 4000~K have luminosities of about \\(0.1\\,L_{\\odot}\\).',
              marks: 4, lines: 6,
              scheme: ['\\(d = \\dfrac{5.2}{0.26}\\) = 20~pc = \\(6.17 \\times 10^{17}\\)~m (1)', '\\(L = 4\\pi d^{2} b = 4\\pi \\times (6.17 \\times 10^{17})^{2} \\times (1.5 \\times 10^{-9})\\) = \\(7.2 \\times 10^{27}\\)~W, about \\(19\\,L_{\\odot}\\) (1)', 'Far more luminous than a main sequence star at this temperature (1)', 'So it is not on the main sequence: \\(\\dfrac{R}{R_{\\odot}} = \\sqrt{19} \\times \\left(\\dfrac{5800}{4000}\\right)^{2}\\) = 9, a giant (1)']
            },
            {
              part: 'Suggest one reason why the luminosity found in (c) might be too small.',
              marks: 1, lines: 2,
              scheme: 'Dust between the stars absorbs some of the light, so the measured brightness is too small (1)'
            }
          ]
        }
      ]
    }
  ]
});
