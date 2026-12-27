// C.5 deck slides 18–24 (Part 3, Additional HL): the observed frequency for a moving source of sound, with the
// derivation from the changed wavelength, and for a moving observer, choosing the signs, the unequal rise and
// fall, source and observer compared, and finding a speed from a shift. HL practice for students in their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'HL Practice',
  title: 'Doppler equations for sound',
  file: 'C.5 - Doppler Equations for Sound',
  footer: 'Doppler Equations for Sound, DP Physics: HL Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. \\(f_\\mathrm{s}\\) is the frequency emitted by the source and \\(f_\\mathrm{o}\\) the frequency received by the observer. The air is still, and the speed of sound in air is 340~m~s^{-1} unless a question says otherwise.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'A source of sound moves away from an observer at rest. Which equation gives the observed frequency?',
          options: ['\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v - u_\\mathrm{s}}\\)', '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v + u_\\mathrm{s}}\\)', '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v - u_\\mathrm{s}}{v}\\)', '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v + u_\\mathrm{s}}{v}\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'Receding lowers the frequency: a larger number on the bottom.'
        },
        {
          text: 'An observer moves away from a source of sound at rest. Which equation gives the observed frequency?',
          options: ['\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v - u_\\mathrm{o}}\\)', '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v + u_\\mathrm{o}}\\)', '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v + u_\\mathrm{o}}{v}\\)', '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v - u_\\mathrm{o}}{v}\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'Observer speed on the top; receding, so minus.'
        },
        {
          text: 'A source emitting 800~Hz moves at 20~m~s^{-1} toward an observer at rest. What frequency does the observer receive?',
          options: ['753~Hz', '756~Hz', '847~Hz', '850~Hz'],
          columns: 2,
          answer: 'D',
          scheme: '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v - u_\\mathrm{s}} = 800 \\times \\dfrac{340}{320}\\) = 850~Hz.'
        },
        {
          text: 'An observer moves at 25~m~s^{-1} directly away from a source emitting 1200~Hz. What frequency does the observer receive?',
          options: ['1110~Hz', '1120~Hz', '1290~Hz', '1300~Hz'],
          columns: 2,
          answer: 'A',
          scheme: '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v - u_\\mathrm{o}}{v} = 1200 \\times \\dfrac{315}{340}\\) = 1110~Hz.'
        },
        'break',
        {
          text: 'A source of sound moves through still air. Which quantity is the same ahead of the source as behind it?',
          options: ['the wavelength', 'the observed frequency', 'the speed of the sound', 'the time between wavefronts arriving'],
          columns: 2,
          answer: 'C',
          scheme: 'The speed is set by the air; the wavelength and frequency differ.'
        },
        {
          text: 'A source of sound moves at one-fifth of the speed of sound. What is \\(\\dfrac{\\text{frequency heard as it approaches}}{\\text{frequency heard as it recedes}}\\)?',
          options: ['1.20', '1.25', '1.44', '1.50'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\dfrac{v + u_\\mathrm{s}}{v - u_\\mathrm{s}} = \\dfrac{1.2}{0.8}\\) = 1.50'
        },
        {
          text: 'A source of sound approaches an observer at a speed that gets closer and closer to the speed of sound. What happens to the observed frequency?',
          options: ['It approaches twice the emitted frequency.', 'It increases without limit.', 'It falls to zero.', 'It approaches a constant value just above the emitted frequency.'],
          answer: 'B',
          scheme: 'The wavefronts ahead pile up.'
        },
        {
          text: 'In case 1 a source moves at 40~m~s^{-1} toward an observer at rest. In case 2 an observer moves at 40~m~s^{-1} toward a source at rest. The sources are identical. Which statement is correct?',
          options: ['The observed frequency is higher in case 1.', 'The observed frequency is higher in case 2.', 'The observed frequencies are equal.', 'Which is higher depends on the emitted frequency.'],
          answer: 'A',
          scheme: 'Factors 1.133 and 1.118: the moving source gives the larger shift.'
        },
        {
          text: 'A whistle emitting 600~Hz approaches an observer at rest, who hears 640~Hz. What is the speed of the whistle?',
          options: ['11~m~s^{-1}', '21~m~s^{-1}', '23~m~s^{-1}', '40~m~s^{-1}'],
          columns: 2,
          answer: 'B',
          scheme: '\\(u_\\mathrm{s} = v(1 - \\frac{f_\\mathrm{s}}{f_\\mathrm{o}}) = 340 \\times (1 - \\frac{600}{640})\\) = 21~m~s^{-1}.'
        },
        'break',
        {
          text: 'An observer moves directly away from a source emitting 450~Hz and hears 420~Hz. What is the speed of the observer?',
          options: ['23~m~s^{-1}', '24~m~s^{-1}', '30~m~s^{-1}', '45~m~s^{-1}'],
          columns: 2,
          answer: 'A',
          scheme: '\\(u_\\mathrm{o} = v(1 - \\frac{f_\\mathrm{o}}{f_\\mathrm{s}}) = 340 \\times (1 - \\frac{420}{450})\\) = 23~m~s^{-1}.'
        },
        {
          text: 'A source emitting 200~Hz moves at 40~m~s^{-1}. What is the wavelength of the sound in the air directly ahead of the source?',
          options: ['1.7~m', '1.9~m', '1.5~m', '8.5~m'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\lambda\' = \\dfrac{v - u_\\mathrm{s}}{f_\\mathrm{s}} = \\dfrac{340 - 40}{200}\\) = 1.5~m.'
        },
        {
          text: 'An observer moves at 30~m~s^{-1} toward a source at rest that emits 425~Hz. What is the wavelength of the sound in the air around the observer?',
          options: ['0.73~m', '0.80~m', '0.87~m', '1.3~m'],
          columns: 2,
          answer: 'B',
          scheme: 'The wavelength is unchanged: \\(\\lambda = \\dfrac{v}{f_\\mathrm{s}} = \\dfrac{340}{425}\\) = 0.80~m.'
        },
        {
          text: 'At what speed must a source approach an observer at rest for the observed frequency to be twice the emitted frequency?',
          options: ['85~m~s^{-1}', '340~m~s^{-1}', '170~m~s^{-1}', '680~m~s^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: 'Half the speed of sound halves \\(v - u_\\mathrm{s}\\): 170~m~s^{-1}.'
        },
        {
          text: 'An observer moves directly away from a source of sound at the speed of sound. What frequency does the observer receive?',
          options: ['\\(\\dfrac{f_\\mathrm{s}}{2}\\)', '\\(f_\\mathrm{s}\\)', '\\(2f_\\mathrm{s}\\)', 'zero'],
          columns: 2,
          answer: 'D',
          scheme: 'The wavefronts never catch the observer.'
        },
        'break',
        {
          text: 'A source of sound approaches an observer at rest. Which describes a graph of the observed frequency against the speed of the source?',
          options: ['a straight line with a positive gradient', 'a curve rising ever more steeply', 'a curve rising ever less steeply', 'a straight line with a negative gradient'],
          columns: 2,
          answer: 'B',
          scheme: 'The denominator \\(v - u_\\mathrm{s}\\) shrinks toward zero.'
        },
        {
          text: 'An observer moves toward a source emitting 510~Hz. A graph is drawn of the observed frequency against the speed of the observer. What is its gradient?',
          options: ['0.67~m^{-1}', '170~m^{-1}', '510~m^{-1}', '1.5~m^{-1}'],
          columns: 2,
          answer: 'D',
          scheme: 'Gradient \\(\\frac{f_\\mathrm{s}}{v} = \\frac{510}{340}\\) = 1.5~m^{-1}.'
        },
        {
          text: 'A car sounding its horn drives past an observer at 20~m~s^{-1}. How does the rise in frequency above the emitted frequency as it approaches compare with the fall below it as it recedes?',
          options: ['The rise is larger.', 'The fall is larger.', 'They are equal.', 'It depends on the emitted frequency.'],
          columns: 2,
          answer: 'A',
          scheme: 'The source speed is on the bottom of the fraction.'
        },
        {
          text: 'A ship with an engine note of 2000~Hz moves at 10~m~s^{-1} toward a hydrophone at rest in the sea. The speed of sound in seawater is 1500~m~s^{-1}. What frequency does the hydrophone receive?',
          options: ['1987~Hz', '2000~Hz', '2013~Hz', '2061~Hz'],
          columns: 2,
          answer: 'C',
          scheme: '\\(f_\\mathrm{o} = 2000 \\times \\dfrac{1500}{1490}\\) = 2013~Hz.'
        },
        {
          text: 'A car sounding its horn passes an observer who stands some distance from the road. Ignoring the time the sound takes to travel, what frequency is heard at the instant the car is closest to the observer?',
          options: ['zero', 'a frequency lower than \\(f_\\mathrm{s}\\)', '\\(f_\\mathrm{s}\\)', 'a frequency higher than \\(f_\\mathrm{s}\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'The velocity then has no component along the line to the observer.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A source of sound of frequency \\(f_\\mathrm{s}\\) moves at speed \\(u_\\mathrm{s}\\) directly toward an observer at rest. The speed of sound in the air is \\(v\\).',
          body: [
            {
              part: 'Explain why the speed of the sound in the air does not depend on the motion of the source.',
              marks: 1, lines: 2,
              scheme: 'Once a wavefront is emitted it travels through the air at a speed set by the air (1)'
            },
            {
              part: 'Show that the wavelength of the sound ahead of the source is \\(\\lambda\' = \\frac{v - u_\\mathrm{s}}{f_\\mathrm{s}}\\).',
              marks: 2, lines: 4,
              scheme: ['In one period \\(T\\) a wavefront travels \\(vT\\) and the source follows it a distance \\(u_\\mathrm{s}T\\) (1)', 'The next wavefront starts \\(vT - u_\\mathrm{s}T\\) behind it, with \\(T = \\dfrac{1}{f_\\mathrm{s}}\\), so \\(\\lambda\' = \\dfrac{v - u_\\mathrm{s}}{f_\\mathrm{s}}\\) (1)']
            },
            {
              part: 'Hence show that the observed frequency is \\(f_\\mathrm{o} = f_\\mathrm{s}\\frac{v}{v - u_\\mathrm{s}}\\).',
              marks: 1, lines: 2,
              scheme: 'The wavefronts reach the observer at \\(v\\): \\(f_\\mathrm{o} = \\dfrac{v}{\\lambda\'} = f_\\mathrm{s}\\dfrac{v}{v - u_\\mathrm{s}}\\) (1)'
            },
            {
              part: 'State an expression for the wavelength behind the source, and hence the frequency received by an observer at rest behind it.',
              marks: 2, lines: 3,
              scheme: ['\\(\\lambda\'\' = \\dfrac{v + u_\\mathrm{s}}{f_\\mathrm{s}}\\) (1)', '\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v + u_\\mathrm{s}}\\) (1)']
            },
            {
              part: 'The source is now at rest and the observer moves toward it. Explain why the observed frequency cannot be found by the same argument about wavelength.',
              marks: 1, lines: 3,
              scheme: 'The wavelength in the air is unchanged; the frequency rises because the observer meets the wavefronts at a greater relative speed (1)'
            }
          ]
        },
        'break',
        {
          text: 'A motorcycle with an engine note of 320~Hz rides along a straight road at a constant 28~m~s^{-1}. A student stands at the roadside, a few meters from the road.',
          body: [
            {
              part: 'Calculate the frequency the student hears as the motorcycle approaches.',
              marks: 2, lines: 3,
              scheme: ['\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v - u_\\mathrm{s}} = 320 \\times \\dfrac{340}{340 - 28}\\) (1)', '= **349~Hz** (1)']
            },
            {
              part: 'Calculate the frequency the student hears as the motorcycle moves away.',
              marks: 1, lines: 2,
              scheme: '\\(320 \\times \\dfrac{340}{368}\\) = **296~Hz** (1)'
            },
            {
              part: 'Explain why the rise in frequency as the motorcycle approaches is larger than the fall as it moves away.',
              marks: 2, lines: 3,
              scheme: ['The rise is 29~Hz and the fall 24~Hz (1)', '\\(f_\\mathrm{o}\\) depends on \\(\\dfrac{1}{v \\mp u_\\mathrm{s}}\\): reducing the denominator by \\(u_\\mathrm{s}\\) raises \\(f_\\mathrm{o}\\) more than increasing it by \\(u_\\mathrm{s}\\) lowers it (1)']
            },
            {
              part: 'Sketch a graph of the frequency heard against time as the motorcycle passes. Label the values from (a) and (b) and the emitted frequency.',
              marks: 2, box: { height: 44 },
              scheme: ['Steady at 349~Hz, then steady at 296~Hz, with 320~Hz between them (1)', 'A smooth fall, through 320~Hz as the motorcycle passes (1)']
            },
            {
              part: 'Explain why the fall in frequency is smooth rather than sudden.',
              marks: 1, lines: 3,
              scheme: 'Only the component of the velocity along the line to the student counts, and this falls smoothly to zero and reverses as the motorcycle passes (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A siren at a level crossing emits a steady note of 750~Hz. A passenger on a train moving at 40~m~s^{-1} travels toward the siren, passes it and moves away.',
          body: [
            {
              part: 'Show that the frequency heard by an observer moving at \\(u_\\mathrm{o}\\) toward a source at rest is \\(f_\\mathrm{o} = f_\\mathrm{s}\\frac{v + u_\\mathrm{o}}{v}\\).',
              marks: 2, lines: 4,
              scheme: ['The wavelength in the air is unchanged, \\(\\lambda = \\dfrac{v}{f_\\mathrm{s}}\\) (1)', 'The observer meets the wavefronts at a relative speed \\(v + u_\\mathrm{o}\\), so \\(f_\\mathrm{o} = \\dfrac{v + u_\\mathrm{o}}{\\lambda} = f_\\mathrm{s}\\dfrac{v + u_\\mathrm{o}}{v}\\) (1)']
            },
            {
              part: 'Calculate the frequency heard by the passenger before and after the train passes the siren.',
              marks: 2, lines: 3,
              scheme: ['Approaching: \\(750 \\times \\dfrac{380}{340}\\) = **838~Hz** (1)', 'Receding: \\(750 \\times \\dfrac{300}{340}\\) = **662~Hz** (1)']
            },
            {
              part: 'The same siren is now on the train, and a person stands at rest at the level crossing. The train approaches at 40~m~s^{-1}. Calculate the frequency the person hears, and explain why it differs from the approaching frequency in (b).',
              marks: 3, lines: 5,
              scheme: ['\\(750 \\times \\dfrac{340}{300}\\) = **850~Hz** (1)', 'The relative speed is the same, but the frequencies differ (1)', 'Sound travels through the air, so it matters whether the source or the observer moves through the air (1)']
            }
          ]
        },
        'break',
        {
          text: 'A spectator at a race track hears a car’s engine at 521~Hz as it approaches and at 412~Hz as it moves away. The car moves at constant speed \\(u_\\mathrm{s}\\), and its engine note is not known.',
          body: [
            {
              part: 'Show that \\(\\frac{f_{1}}{f_{2}} = \\frac{v + u_\\mathrm{s}}{v - u_\\mathrm{s}}\\), where \\(f_{1}\\) and \\(f_{2}\\) are the frequencies heard as the car approaches and recedes.',
              marks: 2, lines: 4,
              scheme: ['\\(f_{1} = f_\\mathrm{s}\\dfrac{v}{v - u_\\mathrm{s}}\\) and \\(f_{2} = f_\\mathrm{s}\\dfrac{v}{v + u_\\mathrm{s}}\\) (1)', 'Dividing, \\(f_\\mathrm{s}\\) and \\(v\\) cancel, giving \\(\\dfrac{v + u_\\mathrm{s}}{v - u_\\mathrm{s}}\\) (1)']
            },
            {
              part: 'Determine the speed of the car.',
              marks: 3, lines: 5,
              scheme: ['\\(f_{1}(v - u_\\mathrm{s}) = f_{2}(v + u_\\mathrm{s})\\), so \\(u_\\mathrm{s} = v\\dfrac{f_{1} - f_{2}}{f_{1} + f_{2}}\\) (1)', '\\(u_\\mathrm{s} = 340 \\times \\dfrac{521 - 412}{521 + 412}\\) (1)', '= **40~m~s^{-1}** (1)']
            },
            {
              part: 'Determine the frequency of the engine note.',
              marks: 2, lines: 3,
              scheme: ['\\(f_\\mathrm{s} = f_{1}\\dfrac{v - u_\\mathrm{s}}{v} = 521 \\times \\dfrac{340 - 39.7}{340}\\) (1)', '= **460~Hz** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A student fixes a microphone to a cart that moves at constant speed \\(u_\\mathrm{o}\\) directly toward a loudspeaker emitting a steady note. A frequency meter records the frequency \\(f_\\mathrm{o}\\) received. The table shows the results.',
          body: [
            { table: { head: ['\\(u_\\mathrm{o}\\) / m~s^{-1}', '0', '2.0', '4.0', '6.0', '8.0', '10.0'], rows: [['\\(f_\\mathrm{o}\\) / Hz', '1200', '1208', '1213', '1221', '1227', '1235']] } },
            {
              figure: 'graph', size: [120, 47],
              x: { min: 0, max: 10, major: 2, minor: 4, label: '*u*_{o} / m~s^{-1}', decimals: 0 },
              y: { min: 1195, max: 1240, major: 5, minor: 5, label: '*f*_{o} / Hz', decimals: 0 },
              points: [[0, 1200], [2, 1208], [4, 1213]]
            },
            {
              part: 'Plot the remaining points and draw the line of best fit.',
              marks: 2,
              scheme: ['Three points plotted correctly (1)', 'A straight line of best fit (1)']
            },
            {
              part: 'Explain why the graph is a straight line.',
              marks: 1, lines: 2,
              scheme: '\\(f_\\mathrm{o} = f_\\mathrm{s} + \\dfrac{f_\\mathrm{s}}{v}u_\\mathrm{o}\\), with \\(f_\\mathrm{s}\\) and \\(v\\) constant (1)'
            },
            {
              part: 'Determine the speed of sound in the air of the laboratory.',
              marks: 3, lines: 4,
              scheme: ['Intercept \\(f_\\mathrm{s}\\) = 1200~Hz and gradient \\(\\dfrac{f_\\mathrm{s}}{v}\\) (1)', 'Gradient from a large triangle, about 3.5~Hz per m~s^{-1} (1)', '\\(v = \\dfrac{f_\\mathrm{s}}{\\text{gradient}} = \\dfrac{1200}{3.5}\\) = **340~m~s^{-1}**, accept 330 to 370 (1)']
            },
            {
              part: 'The frequency meter reads to \\(\\pm 1\\)~Hz. Explain why this experiment gives only an imprecise value for the speed of sound.',
              marks: 2, lines: 3,
              scheme: ['The shifts are at most about 35~Hz, so \\(\\pm 1\\)~Hz is a large fraction of each shift (1)', 'The gradient, and so \\(v\\), has a large percentage uncertainty (1)']
            }
          ]
        },
        'break',
        {
          text: 'A small loudspeaker emitting 1500~Hz is fixed to the end of an arm of length 0.80~m. The arm turns at 3.0 revolutions per second in a horizontal circle about O. A listener stands far away, level with the circle. The diagram shows the view from above.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="92mm" height="37.7mm" viewBox="0 0 118 48.3"><circle cx="22.00" cy="24.00" r="14.00" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="22.00" cy="24.00" r="0.90" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="19.0" y="25.2" font-size="3.8" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">O</text><line x1="22.00" y1="24.00" x2="22.00" y2="10.00" stroke="#1b1b1b" stroke-width="0.5"/><rect x="20.4" y="8.4" width="3.2" height="3.2" fill="#1b1b1b"/><path d="M15.84,7.09 A18,18 0 0,0 5.09,17.84" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><polyline points="4.70,15.68 5.09,17.84 6.77,16.43" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="38.00" y1="24.00" x2="104.00" y2="24.00" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><circle cx="108.00" cy="24.00" r="1.30" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="106.0" y="31.0" font-size="3.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">listener</text><text x="64.0" y="21.5" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">not to scale</text></svg>' },
            {
              part: 'Calculate the speed of the loudspeaker.',
              marks: 1, lines: 2,
              scheme: '\\(u_\\mathrm{s} = 2\\pi r f = 2\\pi \\times 0.80 \\times 3.0\\) = **15~m~s^{-1}** (1)'
            },
            {
              part: 'Determine the greatest and least frequencies heard by the listener.',
              marks: 3, lines: 5,
              scheme: ['\\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v \\mp u_\\mathrm{s}}\\) (1)', 'Greatest \\(1500 \\times \\dfrac{340}{340 - 15.1}\\) = **1570~Hz** (1)', 'Least \\(1500 \\times \\dfrac{340}{340 + 15.1}\\) = **1440~Hz** (1)']
            },
            {
              part: 'Mark on the diagram, with the letter X, the position of the loudspeaker when it emits the sound that is heard with the greatest frequency. Explain your choice.',
              marks: 2,
              scheme: ['X at the bottom of the circle as drawn, where the loudspeaker moves to the right (1)', 'Its velocity there points straight toward the listener, so the whole speed counts (1)']
            },
            {
              part: 'Calculate the time between hearing the greatest and the least frequency.',
              marks: 1, lines: 2,
              scheme: 'Half a revolution: \\(\\dfrac{1}{2} \\times \\dfrac{1}{3.0}\\) = **0.17~s** (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'An aircraft engine emits a note of 200~Hz. The aircraft flies directly toward an observer on the ground.',
          body: [
            {
              part: 'Calculate the frequency heard when the aircraft flies at half the speed of sound, and at 0.90 times the speed of sound.',
              marks: 2, lines: 4,
              scheme: ['\\(u_\\mathrm{s} = 0.50v\\): \\(f_\\mathrm{o} = 200 \\times \\dfrac{v}{0.50v}\\) = **400~Hz** (1)', '\\(u_\\mathrm{s} = 0.90v\\): \\(200 \\times \\dfrac{1}{0.10}\\) = **2000~Hz** (1)']
            },
            {
              part: 'Describe and explain, using wavefronts, what happens to the frequency ahead of the aircraft as its speed approaches the speed of sound.',
              marks: 2, lines: 4,
              scheme: ['The frequency increases without limit (1)', 'The aircraft almost keeps up with its own wavefronts, so they bunch up and the wavelength ahead approaches zero (1)']
            },
            {
              part: 'Calculate the frequency heard behind the aircraft when it flies at the speed of sound.',
              marks: 1, lines: 2,
              scheme: '\\(200 \\times \\dfrac{v}{2v}\\) = **100~Hz** (1)'
            },
            {
              part: 'At a height of 11~km the speed of sound is 295~m~s^{-1}. State why the equation for a moving source cannot be used for an aircraft flying there at 300~m~s^{-1}.',
              marks: 1, lines: 2,
              scheme: 'The aircraft is faster than sound there, so no sound reaches an observer ahead of it (a shock wave forms) (1)'
            }
          ]
        },
        'break',
        {
          text: 'A hydrophone at rest in the sea listens to the engine of a ship, which emits a note of 180~Hz. The speed of sound in seawater is 1500~m~s^{-1}.',
          body: [
            {
              part: 'The ship moves directly toward the hydrophone at 12~m~s^{-1}. Calculate the frequency received.',
              marks: 1, lines: 2,
              scheme: '\\(180 \\times \\dfrac{1500}{1500 - 12}\\) = **181.5~Hz** (1)'
            },
            {
              part: 'The ship is now at rest and a submarine carrying a hydrophone moves directly toward it at 8.0~m~s^{-1}. Calculate the frequency received.',
              marks: 1, lines: 2,
              scheme: '\\(180 \\times \\dfrac{1500 + 8.0}{1500}\\) = **181.0~Hz** (1)'
            },
            {
              part: 'Explain why Doppler shifts of sound in water are much smaller than in air, for the same speeds.',
              marks: 2, lines: 3,
              scheme: ['The speed of sound in water is much larger (1)', 'The fractional shift depends on \\(\\dfrac{u}{v}\\), which is much smaller (1)']
            },
            {
              part: 'Another ship with the same engine note is heard at 179.0~Hz by the hydrophone at rest. Determine the speed of the ship and state its direction.',
              marks: 2, lines: 4,
              scheme: ['Moving away: \\(f_\\mathrm{o} = f_\\mathrm{s}\\dfrac{v}{v + u_\\mathrm{s}}\\), so \\(u_\\mathrm{s} = v\\left(\\dfrac{f_\\mathrm{s}}{f_\\mathrm{o}} - 1\\right)\\) (1)', '\\(1500 \\times \\left(\\dfrac{180}{179.0} - 1\\right)\\) = **8.4~m~s^{-1}, away from the hydrophone** (1)']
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
          text: 'A bat flies at 5.0~m~s^{-1} directly toward a wall. It emits a call of frequency 42.0~kHz and hears the echo from the wall.',
          body: [
            {
              part: 'Calculate the frequency of the sound received by the wall.',
              marks: 2, lines: 3,
              scheme: ['The bat is a moving source: \\(f = 42.0 \\times \\dfrac{340}{340 - 5.0}\\) (1)', '= **42.6~kHz** (1)']
            },
            {
              part: 'Show that the frequency of the echo heard by the bat is \\(f_\\mathrm{e} = f_\\mathrm{s}\\frac{v + u}{v - u}\\), where \\(u\\) is the speed of the bat, and calculate it.',
              marks: 3, lines: 5,
              scheme: ['The wall reflects the sound as a source at rest, at the frequency it receives (1)', 'The bat hears it as a moving observer: \\(f_\\mathrm{e} = f_\\mathrm{s}\\dfrac{v}{v - u} \\times \\dfrac{v + u}{v}\\) \\(= f_\\mathrm{s}\\dfrac{v + u}{v - u}\\) (1)', '\\(42.0 \\times \\dfrac{345}{335}\\) = **43.3~kHz** (1)']
            },
            {
              part: 'Later the bat hears its 42.0~kHz call return from the wall at 44.0~kHz. Determine its speed.',
              marks: 3, lines: 5,
              scheme: ['\\(\\dfrac{v + u}{v - u} = \\dfrac{44.0}{42.0}\\), so \\(u = v\\dfrac{f_\\mathrm{e} - f_\\mathrm{s}}{f_\\mathrm{e} + f_\\mathrm{s}}\\) (1)', '\\(u = 340 \\times \\dfrac{2.0}{86.0}\\) (1)', '= **7.9~m~s^{-1}** (1)']
            }
          ]
        },
        'break',
        {
          text: 'A car with a horn of frequency 400~Hz travels at 25~m~s^{-1} along a straight road. A listener stands 30~m from the road, opposite point N. The frequency heard depends on the component of the car’s velocity along the line from the car to the listener.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="96mm" height="39.7mm" viewBox="0 0 120 49.6"><line x1="2.00" y1="10.00" x2="118.00" y2="10.00" stroke="#1b1b1b" stroke-width="0.5"/><rect x="12" y="6.8" width="7" height="3.2" fill="#1b1b1b"/><text x="15.5" y="5.0" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">car</text><line x1="21.00" y1="8.40" x2="31.00" y2="8.40" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="29.09,9.50 31.00,8.40 29.09,7.30" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><text x="35.0" y="6.4" font-size="3.4" text-anchor="start" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">25 m s⁻¹</text><circle cx="80.00" cy="40.00" r="1.30" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="80.0" y="46.0" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">listener</text><line x1="80.00" y1="10.00" x2="80.00" y2="40.00" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><text x="82.0" y="26.0" font-size="3.6" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">30 m</text><polyline points="80,13 77,13 77,10" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="80.0" y="8.0" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">N</text></svg>' },
            {
              part: 'Calculate the frequency the listener hears from the car when it is far away and approaching.',
              marks: 1, lines: 1,
              scheme: '\\(400 \\times \\dfrac{340}{340 - 25}\\) = **432~Hz** (1)'
            },
            {
              part: 'Determine the frequency the listener hears for sound emitted when the car is 40~m before N.',
              marks: 3, lines: 3,
              scheme: ['Distance to the listener \\(\\sqrt{40^{2} + 30^{2}}\\) = 50~m, so \\(\\cos\\theta = \\dfrac{40}{50}\\) (1)', 'Component of velocity toward the listener \\(25 \\times 0.80\\) = 20~m~s^{-1} (1)', '\\(f_\\mathrm{o} = 400 \\times \\dfrac{340}{340 - 20}\\) = **425~Hz** (1)']
            },
            {
              part: 'Explain why the frequency the listener hears at the instant the car passes N is slightly higher than 400~Hz.',
              marks: 2, lines: 3,
              scheme: ['The sound takes time to travel at least 30~m to the listener (about 0.09~s) (1)', 'So the sound heard then was emitted a little earlier, while the car still had a component of velocity toward the listener (1)']
            },
            {
              part: 'The listener moves further from the road. Describe how the variation of frequency heard with time changes.',
              marks: 2, lines: 2,
              scheme: ['The highest and lowest frequencies are unchanged (1)', 'The fall from one to the other is more gradual, taking longer (1)']
            }
          ]
        }
      ]
    }
  ]
});
