// C.3 deck slides 3–14 (Part 1): wavefronts and rays, reflection and refraction at a boundary, why a wave
// refracts, Snell’s law and refractive index, critical angle and total internal reflection, optical fibers
// and the mirage. Practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Waves at a boundary',
  file: 'C.3 - Waves at a Boundary',
  footer: 'Waves at a Boundary, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Take the speed of light in a vacuum, and in air, as \\(3.00 \\times 10^{8}\\)~m~s^{-1}.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Plane waves travel across a ripple tank. What does the distance between neighboring wavefronts represent?',
          options: ['the amplitude', 'the wavelength', 'half a wavelength', 'the period'],
          columns: 2,
          answer: 'B',
          scheme: 'Neighboring wavefronts are one wavelength apart.'
        },
        {
          text: 'Light passes from glass into air. Which describes the changes in its speed, frequency and wavelength?',
          optionHead: ['Speed', 'Frequency', 'Wavelength'],
          options: [
            ['increases', 'increases', 'unchanged'],
            ['decreases', 'unchanged', 'decreases'],
            ['unchanged', 'decreases', 'increases'],
            ['increases', 'unchanged', 'increases']
          ],
          answer: 'D',
          scheme: 'The frequency is set by the source; the speed rises, so \\(\\lambda = \\frac{v}{f}\\) rises too.'
        },
        {
          text: 'Light travels at \\(1.9 \\times 10^{8}\\)~m~s^{-1} in a plastic. What is the refractive index of the plastic?',
          options: ['0.63', '1.1', '1.6', '\\(5.7 \\times 10^{16}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(n = \\dfrac{c}{v} = \\dfrac{3.00 \\times 10^{8}}{1.9 \\times 10^{8}}\\) = 1.6'
        },
        {
          text: 'A ray of light in air strikes a flat glass surface. The angle between the ray and the surface is 50°. What is the angle of incidence?',
          options: ['40°', '50°', '90°', '140°'],
          columns: 2,
          answer: 'A',
          scheme: 'Angles are measured from the normal: \\(90^{\\circ} - 50^{\\circ} = 40^{\\circ}\\).'
        },
        'break',
        {
          text: 'Light in air strikes a plastic of refractive index 1.40 at an angle of incidence of 35°. What is the angle of refraction?',
          options: ['17°', '24°', '25°', '53°'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\sin\\theta_{2} = \\dfrac{n_{1}\\sin\\theta_{1}}{n_{2}} = \\dfrac{1.00 \\times \\sin 35^{\\circ}}{1.40}\\) = 0.41, so \\(\\theta_{2}\\) = 24°.'
        },
        {
          text: 'A ray of light passes from water into air with an angle of incidence of 30°. Which is correct?',
          options: [
            'It bends away from the normal and the angle of refraction is greater than 30°.',
            'It bends toward the normal and the angle of refraction is less than 30°.',
            'It bends toward the normal and the angle of refraction is greater than 30°.',
            'It does not bend, because only its speed changes.'
          ],
          answer: 'A',
          scheme: 'Light speeds up in air, so it bends away from the normal.'
        },
        {
          text: 'Water waves travel at 0.30~m~s^{-1} in deep water and 0.20~m~s^{-1} in shallow water. They cross into the shallow water with an angle of incidence of 45°. What is the angle of refraction?',
          options: ['18°', '28°', '30°', '45°'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\dfrac{\\sin\\theta_{2}}{\\sin\\theta_{1}} = \\dfrac{v_{2}}{v_{1}}\\): \\(\\sin\\theta_{2} = \\dfrac{0.20}{0.30} \\times \\sin 45^{\\circ}\\) = 0.47, so \\(\\theta_{2}\\) = 28°.'
        },
        {
          text: 'A sound of frequency 500~Hz passes from air, where its speed is 340~m~s^{-1}, into water, where its speed is 1500~m~s^{-1}. What is its wavelength in the water?',
          options: ['0.23~m', '0.68~m', '3.0~m', '4.4~m'],
          columns: 2,
          answer: 'C',
          scheme: 'The frequency is unchanged: \\(\\lambda = \\dfrac{v}{f} = \\dfrac{1500}{500}\\) = 3.0~m.'
        },
        {
          text: 'Water has a refractive index of 1.33 and glass a refractive index of 1.50. In which case can total internal reflection happen?',
          options: ['light going from air into water', 'light going from air into glass', 'light going from water into glass', 'light going from glass into water'],
          columns: 2,
          answer: 'D',
          scheme: 'Only on the way into a medium of lower refractive index.'
        },
        'break',
        {
          text: 'What is the critical angle for light in a plastic of refractive index 1.60 surrounded by air?',
          options: ['32°', '39°', '51°', '58°'],
          columns: 2,
          answer: 'B',
          scheme: '\\(n_{1}\\sin\\theta_{\\mathrm{c}} = n_{2}\\sin 90^{\\circ}\\): \\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{1.00}{1.60}\\), so \\(\\theta_{\\mathrm{c}}\\) = 39°.'
        },
        {
          text: 'The critical angle for light leaving a transparent material into air is 45°. What is the refractive index of the material?',
          options: ['0.71', '1.00', '1.41', '2.00'],
          columns: 2,
          answer: 'C',
          scheme: '\\(n = \\dfrac{1}{\\sin 45^{\\circ}}\\) = 1.41'
        },
        {
          text: 'A glass of refractive index 1.60 is in contact with water of refractive index 1.33. What is the critical angle for light in the glass at the boundary?',
          options: ['39°', '49°', '51°', '56°'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{n_{2}}{n_{1}} = \\dfrac{1.33}{1.60}\\) = 0.83, so \\(\\theta_{\\mathrm{c}}\\) = 56°.'
        },
        {
          text: 'Which statement about an optical fiber is correct?',
          options: [
            'The core has a greater refractive index than the cladding.',
            'The cladding has a greater refractive index than the core.',
            'Light stays in the core only if it meets the cladding at less than the critical angle.',
            'Light travels faster in the core than in the cladding.'
          ],
          answer: 'A',
          scheme: 'Total internal reflection needs a lower refractive index outside the core.'
        },
        'break',
        {
          text: 'Light of frequency \\(6.0 \\times 10^{14}\\)~Hz enters glass of refractive index 1.45. What is its wavelength in the glass?',
          options: ['238~nm', '345~nm', '500~nm', '725~nm'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\lambda = \\frac{v}{f} = \\frac{c}{nf}\\) = \\(3.45 \\times 10^{-7}\\)~m.'
        },
        {
          text: 'Light passes from air into a glass block. A student measures pairs of angles of incidence \\(\\theta_{1}\\) and refraction \\(\\theta_{2}\\). Which graph is a straight line through the origin?',
          options: ['\\(\\theta_{1}\\) against \\(\\theta_{2}\\)', '\\(\\sin\\theta_{1}\\) against \\(\\theta_{2}\\)', '\\(\\sin\\theta_{1}\\) against \\(\\sin\\theta_{2}\\)', '\\(\\dfrac{1}{\\sin\\theta_{1}}\\) against \\(\\sin\\theta_{2}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\sin\\theta_{1} = n\\sin\\theta_{2}\\): the gradient is the refractive index.'
        },
        {
          text: 'Light travels at \\(2.0 \\times 10^{8}\\)~m~s^{-1} in medium X and at \\(2.4 \\times 10^{8}\\)~m~s^{-1} in medium Y. What is the critical angle for light going from X into Y?',
          options: ['34°', '40°', '56°', 'There is no critical angle.'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{n_{\\mathrm{Y}}}{n_{\\mathrm{X}}} = \\dfrac{v_{\\mathrm{X}}}{v_{\\mathrm{Y}}} = \\dfrac{2.0}{2.4}\\), so \\(\\theta_{\\mathrm{c}}\\) = 56°.'
        },
        {
          text: 'On a hot day, a road far ahead seems to be covered in water. What causes this?',
          options: [
            'Light from the sky is reflected by a layer of water vapor just above the road.',
            'Light from the road is refracted toward the observer by cool air near the road.',
            'Light from the sky is totally internally reflected at the surface of the road.',
            'Light from the sky is refracted by air of lower refractive index near the road, until it turns upward.'
          ],
          answer: 'D',
          scheme: 'The rays bend away from the normal in the hot air and turn back up.'
        },
        {
          text: 'A ray of light in air enters a parallel-sided glass block at an angle of incidence of 50°. At what angle does it leave the opposite face?',
          options: ['0°', '31°', '40°', '50°'],
          columns: 2,
          answer: 'D',
          scheme: 'Snell’s law run backwards at the far face: it leaves parallel to the incident ray.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'Plane waves of frequency 8.0~Hz cross a ripple tank from deep water into shallow water. The diagram shows the wavefronts in the deep water, where the wavelength is 3.0~cm. The wavefronts make an angle of 40° with the boundary, so the angle of incidence is 40°.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="92mm" height="48.5mm" viewBox="0 0 110 58"><defs><clipPath id="rtc"><rect x="5" y="3" width="100" height="31"/></clipPath></defs><g clip-path="url(#rtc)"><line x1="-40.00" y1="34.00" x2="5.96" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="-29.11" y1="34.00" x2="16.85" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="-18.22" y1="34.00" x2="27.74" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="-7.33" y1="34.00" x2="38.63" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="3.56" y1="34.00" x2="49.52" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="14.45" y1="34.00" x2="60.41" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="25.34" y1="34.00" x2="71.30" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="36.23" y1="34.00" x2="82.19" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="47.12" y1="34.00" x2="93.08" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="58.01" y1="34.00" x2="103.97" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="68.90" y1="34.00" x2="114.86" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="79.79" y1="34.00" x2="125.75" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="90.68" y1="34.00" x2="136.64" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/><line x1="101.57" y1="34.00" x2="147.53" y2="-4.57" stroke="#1b1b1b" stroke-width="0.35"/></g><line x1="5.00" y1="34.00" x2="105.00" y2="34.00" stroke="#1b1b1b" stroke-width="0.6"/><path d="M55.12,34 A8,8 0 0,0 53.25,28.86" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="56.6" y="31.5" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">40°</text><text x="104.0" y="38.5" font-size="2.9" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">boundary</text><text x="7.0" y="39.5" font-size="3.1" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Shallow water</text><rect x="6" y="4.5" width="24" height="5" fill="#fff"/><text x="7.0" y="8.3" font-size="3.1" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Deep water</text></svg>' },
            {
              part: 'Calculate the speed of the waves in the deep water.',
              marks: 1, lines: 2,
              scheme: '\\(v = f\\lambda = 8.0 \\times 0.030\\) = **0.24~m~s^{-1}** (1)'
            },
            {
              part: 'The speed of the waves in the shallow water is 0.15~m~s^{-1}. State the frequency of the waves in the shallow water, and explain your answer.',
              marks: 2, lines: 3,
              scheme: ['8.0~Hz (1)', 'Every wavefront that reaches the boundary passes into the shallow water: none pile up or are created there (1)']
            },
            {
              part: 'Calculate the wavelength in the shallow water.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = \\dfrac{v}{f} = \\dfrac{0.15}{8.0}\\) = **1.9~cm** (1)'
            },
            {
              part: 'Determine the angle of refraction.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{\\sin\\theta_{2}}{\\sin\\theta_{1}} = \\dfrac{v_{2}}{v_{1}}\\), so \\(\\sin\\theta_{2} = \\dfrac{0.15}{0.24} \\times \\sin 40^{\\circ}\\) = 0.40 (1)', '\\(\\theta_{2}\\) = **24°** (1). Allow ecf from (a).']
            },
            {
              part: 'Draw, on the diagram, four wavefronts in the shallow water.',
              marks: 2,
              scheme: ['Wavefronts closer together, about 0.6 times the spacing in the deep water (1)', 'Each joins a wavefront in the deep water at the boundary, turned to a smaller angle with the boundary, about 24° (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student shines a ray of light from air into a glass block and traces the rays. The table shows the angle of incidence \\(\\theta_{1}\\) and the angle of refraction \\(\\theta_{2}\\) for six rays. Each angle is measured to ±1°.',
          body: [
            { table: { head: ['\\(\\theta_{1}\\) / °', '20', '30', '40', '50', '60', '70'], rows: [['\\(\\theta_{2}\\) / °', '13.5', '19.5', '25.5', '31.0', '35.5', '39.0'], ['\\(\\sin\\theta_{1}\\)', '0.342', '0.500', '', '0.766', '0.866', '0.940'], ['\\(\\sin\\theta_{2}\\)', '0.233', '0.334', '', '0.515', '0.581', '0.629']] } },
            {
              part: 'Complete the table.',
              marks: 1, lines: 0,
              scheme: '0.643 and 0.431 (1)'
            },
            {
              part: 'On the grid, plot a graph of \\(\\sin\\theta_{1}\\) against \\(\\sin\\theta_{2}\\) and draw the line of best fit.',
              marks: 3,
              scheme: ['At least five points plotted correctly (1)', 'All six points correct to within half a small square (1)', 'A straight line through the origin (1)']
            },
            {
              figure: 'graph', size: [110, 50],
              x: { min: 0, max: 0.7, major: 0.1, minor: 5, label: 'sin *θ*_{2}', decimals: 1 },
              y: { min: 0, max: 1.0, major: 0.2, minor: 5, label: 'sin *θ*_{1}', decimals: 1 }
            },
            {
              part: 'Use your graph to determine the refractive index of the glass.',
              marks: 2, lines: 2,
              scheme: ['\\(n_{1}\\sin\\theta_{1} = n_{2}\\sin\\theta_{2}\\) with \\(n_{1}\\) = 1.00, so the gradient is \\(n_{2}\\) (1)', 'Gradient from a large triangle: **1.49** (accept 1.46 to 1.52) (1)']
            },
            {
              part: 'Explain why the value of the refractive index from the graph is more reliable than a value from the ray with \\(\\theta_{1}\\) = 20°.',
              marks: 2, lines: 3,
              scheme: ['An uncertainty of ±1° is a large fraction of a small angle: about 7% of 13.5° (1)', 'The line of best fit averages all six rays, so random errors in single readings have less effect (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A ray of sunlight strikes the flat surface of a pond. The ray makes an angle of 25° with the surface. The refractive index of the water is 1.33.',
          body: [
            {
              part: 'State the angle of incidence.',
              marks: 1, lines: 1,
              scheme: '**65°** (1)'
            },
            {
              part: 'Calculate the angle of refraction.',
              marks: 2, lines: 3,
              scheme: ['\\(n_{1}\\sin\\theta_{1} = n_{2}\\sin\\theta_{2}\\): \\(\\sin\\theta_{2} = \\dfrac{1.00 \\times \\sin 65^{\\circ}}{1.33}\\) = 0.68 (1)', '\\(\\theta_{2}\\) = **43°** (1). Allow ecf from (a).']
            },
            {
              part: 'Light of wavelength 550~nm in air is part of the sunlight. Calculate its wavelength in the water.',
              marks: 2, lines: 3,
              scheme: ['\\(f\\) is unchanged and \\(v = \\dfrac{c}{n}\\), so \\(\\lambda_{\\mathrm{water}} = \\dfrac{\\lambda_{\\mathrm{air}}}{n}\\) (1)', '\\(\\dfrac{550}{1.33}\\) = **414~nm** (1)']
            },
            {
              part: 'A swimmer under water sees this light. State and explain whether it has the same color as it has in air.',
              marks: 1, lines: 2,
              scheme: 'The same color: color depends on frequency, which does not change (1)'
            },
            {
              part: 'A diver is 2.0~m below the surface of the still pond. Looking up, the diver sees everything above the surface in a bright circle overhead. Determine the radius of the circle on the surface.',
              marks: 3, lines: 5,
              scheme: ['Light from just above the surface at grazing incidence enters at the critical angle: \\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{1.00}{1.33}\\), \\(\\theta_{\\mathrm{c}}\\) = 48.8° (1)', 'Radius \\(= 2.0 \\tan\\theta_{\\mathrm{c}}\\) (1)', '= **2.3~m** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A ray of light enters a right-angled prism made of plastic. The ray meets the first face along the normal and then strikes the long face of the prism at X.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="49.4mm" viewBox="0 0 70 54"><polygon points="20,8 20,50 62,50" fill="#f1f3f5" stroke="#1b1b1b" stroke-width="0.4"/><line x1="2.00" y1="38.00" x2="50.00" y2="38.00" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="8.60,36.68 11.00,38.00 8.60,39.32" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="42.00" y1="46.00" x2="58.00" y2="30.00" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><path d="M44.00,38 A6,6 0 0,1 45.76,42.24" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="38.5" y="44.5" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">45°</text><polyline points="20,46 24,46 24,50" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="23.0" y="30.0" font-size="3.1" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">plastic</text><text x="54" y="39.5" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">X</text></svg>' },
            {
              part: 'Explain why the ray does not change direction as it enters the prism.',
              marks: 1, lines: 2,
              scheme: 'It meets the face along the normal: the angle of incidence is 0°, so the angle of refraction is 0° (1)'
            },
            {
              part: 'The refractive index of the plastic is 1.35. Show that the ray is not totally internally reflected at X.',
              marks: 2, lines: 3,
              scheme: ['\\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{1.00}{1.35}\\), \\(\\theta_{\\mathrm{c}}\\) = 48° (1)', 'The angle of incidence at X is 45°, less than the critical angle (1)']
            },
            {
              part: 'Calculate the angle of refraction of the ray as it leaves the prism at X.',
              marks: 2, lines: 3,
              scheme: ['\\(1.35 \\sin 45^{\\circ} = 1.00 \\sin\\theta_{2}\\) (1)', '\\(\\theta_{2}\\) = **73°** (1)']
            },
            {
              part: 'Determine the least refractive index the prism must have for the ray to be totally internally reflected at X.',
              marks: 2, lines: 3,
              scheme: ['The critical angle must be at most 45° (1)', '\\(n = \\dfrac{1}{\\sin 45^{\\circ}}\\) = **1.41** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'An optical fiber has a core of refractive index 1.48 and a cladding of refractive index 1.46. Light enters the end of the fiber from air at an angle \\(\\theta\\) to its axis.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="100mm" height="36.4mm" viewBox="0 0 110 40"><rect x="12" y="8" width="96" height="6" fill="#e2e5e9" stroke="#1b1b1b" stroke-width="0.3"/><rect x="12" y="14" width="96" height="16" fill="#f7f8f9" stroke="#1b1b1b" stroke-width="0.3"/><rect x="12" y="30" width="96" height="6" fill="#e2e5e9" stroke="#1b1b1b" stroke-width="0.3"/><line x1="4.00" y1="22.00" x2="30.00" y2="22.00" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="2.00" y1="30.00" x2="12.00" y2="22.00" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="4.30,26.47 7.00,26.00 5.95,28.53" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="12,22 28,14 60,30 92,14 106,21" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="42.44,19.75 44.00,22.00 41.26,22.11" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><text x="5.2" y="25.6" font-size="2.8" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">θ</text><text x="60.0" y="11.9" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">cladding</text><text x="76.0" y="26.8" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">core</text><text x="60.0" y="34.0" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">cladding</text><text x="3.0" y="6.0" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">air</text></svg>' },
            {
              part: 'Explain why the light stays in the core, even where the fiber bends gently.',
              marks: 2, lines: 4,
              scheme: ['The light goes toward a lower refractive index at the core–cladding boundary (1)', 'It meets the boundary at more than the critical angle, so it is totally internally reflected, again and again (1)']
            },
            {
              part: 'Calculate the critical angle at the core–cladding boundary.',
              marks: 2, lines: 3,
              scheme: ['\\(n_{1}\\sin\\theta_{\\mathrm{c}} = n_{2}\\sin 90^{\\circ}\\): \\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{1.46}{1.48}\\) (1)', '\\(\\theta_{\\mathrm{c}}\\) = **80.6°** (1)']
            },
            {
              part: 'Determine the greatest angle \\(\\theta\\) for which the light is totally internally reflected in the core.',
              marks: 3, lines: 5,
              scheme: ['Inside the core the ray must be at most \\(90^{\\circ} - 80.6^{\\circ}\\) = 9.4° to the axis (1)', 'At the end face, \\(1.00 \\sin\\theta = 1.48 \\sin 9.4^{\\circ}\\) (1)', '\\(\\theta\\) = **14°** (1). Allow ecf from (b).']
            },
            {
              part: 'Calculate the time for light to travel 5.0~km along the axis of the fiber.',
              marks: 2, lines: 3,
              scheme: ['\\(v = \\dfrac{c}{n} = \\dfrac{3.00 \\times 10^{8}}{1.48}\\) = \\(2.03 \\times 10^{8}\\)~m~s^{-1} (1)', '\\(t = \\dfrac{5.0 \\times 10^{3}}{2.03 \\times 10^{8}}\\) = **\\(2.5 \\times 10^{-5}\\)~s** (1)']
            }
          ]
        },
        'break',
        {
          text: 'Earthquakes send P-waves through the Earth. A P-wave travels at 6.0~km~s^{-1} in the crust and at 8.0~km~s^{-1} in the mantle below. It meets the flat boundary between them from the crust, with an angle of incidence of 30°.',
          body: [
            {
              part: 'Calculate the angle of refraction in the mantle.',
              marks: 2, lines: 3,
              scheme: ['\\(\\dfrac{\\sin\\theta_{2}}{\\sin\\theta_{1}} = \\dfrac{v_{2}}{v_{1}}\\): \\(\\sin\\theta_{2} = \\dfrac{8.0}{6.0} \\times \\sin 30^{\\circ}\\) = 0.67 (1)', '\\(\\theta_{2}\\) = **42°** (1)']
            },
            {
              part: 'Explain why a P-wave going from the crust into the mantle has a critical angle.',
              marks: 2, lines: 3,
              scheme: ['It goes into the faster medium, so it bends away from the normal (1)', 'The angle of refraction reaches 90° before the angle of incidence does (1)']
            },
            {
              part: 'Determine the critical angle.',
              marks: 2, lines: 3,
              scheme: ['\\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{v_{1}}{v_{2}} = \\dfrac{6.0}{8.0}\\) (1)', '\\(\\theta_{\\mathrm{c}}\\) = **49°** (1)']
            },
            {
              part: 'The P-wave has a frequency of 4.0~Hz. Calculate its wavelength in the mantle.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = \\dfrac{v}{f} = \\dfrac{8.0 \\times 10^{3}}{4.0}\\) = **2.0~km** (1)'
            },
            {
              part: 'Outline, in terms of wavefronts, why the P-wave changes direction at the boundary.',
              marks: 2, lines: 4,
              scheme: ['The end of each wavefront that reaches the boundary first speeds up first, while the rest is still in the crust (1)', 'That part gets ahead, so the wavefront turns, and so does the direction of travel at right angles to it (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student aims a ray of light at the center O of the flat face of a semicircular glass block. The ray enters through the curved face, along a radius. The angle \\(\\theta\\) can be changed.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="72mm" height="41.6mm" viewBox="0 0 90 52"><path d="M17,16 A28,28 0 0,0 73,16 Z" fill="#f1f3f5" stroke="#1b1b1b" stroke-width="0.4"/><line x1="45.00" y1="4.00" x2="45.00" y2="50.00" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><line x1="25.00" y1="50.64" x2="45.00" y2="16.00" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="27.16,44.27 29.50,42.85 29.44,45.59" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><path d="M45,25 A9,9 0 0,1 40.50,23.79" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><text x="40.0" y="29.5" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">θ</text><text x="46.5" y="14.5" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">O</text><text x="57.0" y="26.0" font-size="3.1" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">glass</text><text x="65.0" y="9.0" font-size="3.1" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">air</text></svg>' },
            {
              part: 'Explain why the ray does not bend as it enters the curved face.',
              marks: 1, lines: 2,
              scheme: 'Along a radius it meets the curved surface along the normal (1)'
            },
            {
              part: 'The ray leaving O just skims along the flat face when \\(\\theta\\) = 41°. Determine the refractive index of the glass.',
              marks: 2, lines: 3,
              scheme: ['41° is the critical angle: \\(n \\sin 41^{\\circ} = 1.00 \\sin 90^{\\circ}\\) (1)', '\\(n\\) = **1.52** (1)']
            },
            {
              part: 'Calculate the angle of refraction in the air when \\(\\theta\\) = 30°.',
              marks: 2, lines: 3,
              scheme: ['\\(\\sin\\theta_{2} = 1.52 \\sin 30^{\\circ}\\) = 0.76 (1)', '\\(\\theta_{2}\\) = **50°** (1). Allow ecf from (b).']
            },
            {
              part: 'Describe how the rays leaving O change as \\(\\theta\\) is increased from 30° to 50°.',
              marks: 2, lines: 4,
              scheme: ['Up to 41° there is a refracted ray, which moves toward the flat face, and a weak reflected ray (1)', 'Beyond 41° the refracted ray disappears and all the light is reflected back into the glass (1)']
            }
          ]
        },
        'break',
        {
          text: 'A ray of light in air strikes a parallel-sided glass block 6.0~cm thick at an angle of incidence of 55°. The refractive index of the glass is 1.55.',
          body: [
            {
              part: 'Calculate the angle of refraction in the glass.',
              marks: 2, lines: 3,
              scheme: ['\\(\\sin\\theta_{2} = \\dfrac{1.00 \\times \\sin 55^{\\circ}}{1.55}\\) = 0.53 (1)', '\\(\\theta_{2}\\) = **32°** (1)']
            },
            {
              part: 'State the angle at which the ray leaves the far face, and explain your answer.',
              marks: 2, lines: 3,
              scheme: ['55° (1)', 'The faces are parallel, so it meets the far face at 32°, and Snell’s law run in reverse gives 55° (1)']
            },
            {
              part: 'Sketch the path of the ray into, through and out of the block. Label the angles.',
              marks: 2, box: { height: 50 },
              scheme: ['Bends toward the normal on entry and away from it on leaving, with angles labeled (1)', 'The ray leaves parallel to the incident ray, shifted sideways (1)']
            },
            {
              part: 'Determine the length of the path of the ray inside the glass.',
              marks: 2, lines: 3,
              scheme: ['Path length \\(= \\dfrac{\\text{thickness}}{\\cos\\theta_{2}} = \\dfrac{6.0}{\\cos 32^{\\circ}}\\) (1)', '= **7.1~cm** (1). Allow ecf from (a).']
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
          text: 'On a hot day the air just above a road is hotter, and less dense, than the air higher up. A model treats the air as flat layers. The table gives the refractive index of each layer, from the top layer down to the layer next to the road.',
          body: [
            { table: { head: ['Layer', '1 (top)', '2', '3', '4', '5 (road)'], rows: [['Refractive index', '1.000290', '1.000270', '1.000250', '1.000230', '1.000210']] } },
            {
              part: 'A ray of light from the sky travels down through layer 1 at 89.5° to the vertical. Determine the boundary at which the ray is turned back upward.',
              marks: 3, lines: 4,
              scheme: ['\\(n \\sin\\theta\\) is the same in every layer: \\(1.000290 \\sin 89.5^{\\circ}\\) = 1.000252 (1)', 'Entering layer 3 would need \\(\\sin\\theta = \\dfrac{1.000252}{1.000250}\\), greater than 1 (1)', 'So it is totally internally reflected at the boundary between **layers 2 and 3** (1)']
            },
            {
              part: 'Show that a ray in layer 1 is turned back before it reaches the road only if it travels within about 0.7° of the horizontal.',
              marks: 2, lines: 3,
              scheme: ['Least angle: \\(1.000290 \\sin\\theta = 1.000210 \\sin 90^{\\circ}\\) (1)', '\\(\\sin\\theta\\) = 0.999920, \\(\\theta\\) = 89.28°: within 0.72° of the horizontal (1)']
            },
            {
              part: 'A driver’s eyes are 1.5~m above the road. Use (b) to estimate the least distance at which the driver sees the “water”. Suggest why it is never seen near the car.',
              marks: 2, lines: 3,
              scheme: ['Rays reaching the eye rise at no more than about 0.7° to the horizontal: \\(\\dfrac{1.5}{\\tan 0.72^{\\circ}}\\) = **120~m** (1)', 'Nearer the car, light from the road reaches the eye at steeper angles, so only the road is seen there (1)']
            },
            {
              part: 'In the air above a real road the refractive index changes smoothly with height. State one way in which the path of a ray differs from the path in the model.',
              marks: 1, lines: 1,
              scheme: 'It is a smooth curve, not a series of straight lines with sharp bends (1)'
            }
          ]
        },
        'break',
        {
          text: 'A refractometer measures the refractive index of a liquid. A drop of the liquid lies on the flat top face of a glass prism of refractive index 1.70. Light inside the prism strikes the glass–liquid boundary at many angles. Beyond a certain angle all the light is reflected, which the instrument detects as a sharp edge between a bright field and a dark field.',
          body: [
            {
              part: 'Explain why the glass of the prism must have a greater refractive index than any liquid to be tested.',
              marks: 2, lines: 2,
              scheme: ['Total internal reflection, and so the edge, happens only for light going toward a lower refractive index (1)', 'A liquid with a greater index than the glass would give no critical angle to measure (1)']
            },
            {
              part: 'For a sample of fruit juice the edge appears at an angle of incidence of (52.0 ± 0.5)°. Determine the refractive index of the juice, with its absolute uncertainty.',
              marks: 3, lines: 4,
              scheme: ['\\(n_{\\mathrm{juice}} = 1.70 \\sin 52.0^{\\circ}\\) = **1.340** (1)', 'Extremes \\(1.70 \\sin 51.5^{\\circ}\\) = 1.330 and \\(1.70 \\sin 52.5^{\\circ}\\) = 1.349 (1)', 'Uncertainty **±0.009** (1)']
            },
            { p: 'The refractive index of sugar solutions rises linearly with the percentage of sugar: 1.333 for pure water, 1.348 for 10% and 1.364 for 20%.' },
            {
              part: 'Estimate the percentage of sugar in the juice. Comment on whether this measurement can show that the juice contains any sugar.',
              marks: 3, lines: 4,
              scheme: ['Increase of index per 1% of sugar: \\(\\dfrac{1.364 - 1.333}{20}\\) = 0.00155 (1)', '\\(\\dfrac{1.340 - 1.333}{0.00155}\\) = **4.5%** (1). Accept 4% to 5%.', 'The range 1.330 to 1.349 includes pure water, 1.333, so it cannot show sugar is present; the uncertainty in the angle would need to be below about ±0.3° (1)']
            },
            {
              part: 'The juice is replaced by pure water. Calculate the angle of incidence at which the edge appears.',
              marks: 1, lines: 2,
              scheme: '\\(\\sin\\theta_{\\mathrm{c}} = \\dfrac{1.333}{1.70}\\): **51.6°** (1)'
            }
          ]
        }
      ]
    }
  ]
});
