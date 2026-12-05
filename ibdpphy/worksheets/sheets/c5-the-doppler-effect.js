// C.5 deck slides 3–17 (Parts 1 and 2, SL + HL): what the Doppler effect is, wavefront diagrams for a moving source
// and a moving observer, the Doppler effect for light with Δf/f ≈ Δλ/λ ≈ v/c, red shift and blue shift, shifted
// spectral lines, galaxies, rotating and wobbling stars, radar and Doppler ultrasound. Practice for students in
// their own time.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'The Doppler effect',
  file: 'C.5 - The Doppler Effect',
  footer: 'The Doppler Effect, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(c = 3.00 \\times 10^{8}\\)~m~s^{-1} and, for sound in air, 340~m~s^{-1}.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'What is the Doppler effect?',
          options: [
            'A change in the observed frequency when the source and the observer move relative to each other',
            'A change in the frequency emitted by a source when it moves',
            'A change in the speed of a wave when its source moves',
            'A change in the loudness of a sound as its source comes nearer'
          ],
          answer: 'A',
          scheme: 'The source emits the same frequency throughout; only the observed frequency changes.'
        },
        {
          text: 'A source of sound moves through still air toward an observer at rest. How do the observed frequency and the wavelength reaching the observer compare with their values when the source is at rest?',
          optionHead: ['Observed frequency', 'Wavelength reaching the observer'],
          options: [['lower', 'shorter'], ['higher', 'longer'], ['higher', 'shorter'], ['unchanged', 'shorter']],
          answer: 'C',
          scheme: 'The wavefronts ahead of the source are closer together, and \\(f = \\dfrac{v}{\\lambda}\\) with \\(v\\) unchanged.'
        },
        {
          text: 'A source of sound moves at constant velocity through still air. How does the speed of the sound ahead of the source compare with its speed behind the source?',
          options: ['greater ahead', 'smaller ahead', 'greater ahead by the speed of the source', 'the same ahead and behind'],
          columns: 2,
          answer: 'D',
          scheme: 'The speed of sound is set by the air, not by the motion of the source.'
        },
        'break',
        {
          text: 'Which describes the wavefront diagram for a source of sound moving at constant velocity through still air, slower than sound?',
          options: [
            'Evenly spaced circles, all with the same center',
            'Circles centered on the present position of the source, closer together ahead of it',
            'Circles that cross each other ahead of the source',
            'Circles centered on where the source was when each was emitted, closer together ahead of it'
          ],
          answer: 'D',
          scheme: 'Each wavefront spreads from the point of emission; the source moves on between emissions.'
        },
        {
          text: 'A source of sound is at rest in still air. An observer moves toward it. What happens to the wavelength of the sound in the air near the observer and to the observed frequency?',
          optionHead: ['Wavelength in the air', 'Observed frequency'],
          options: [['unchanged', 'higher'], ['shorter', 'higher'], ['unchanged', 'unchanged'], ['longer', 'lower']],
          answer: 'A',
          scheme: 'The wavefronts are evenly spaced; the observer meets them more often.'
        },
        {
          text: 'A car sounding its horn drives along a straight road at constant speed directly toward an observer at rest. What does the observer hear as the car approaches?',
          options: [
            'A constant frequency equal to the emitted frequency',
            'A constant frequency higher than the emitted frequency',
            'A frequency that rises steadily as the car gets nearer',
            'A frequency that falls steadily as the car gets nearer'
          ],
          answer: 'B',
          scheme: 'The speed of approach is constant, so the shift is constant. Only the loudness grows.'
        },
        {
          text: 'A train sounding its horn passes an observer who stands some distance from the track. What is the observed frequency at the instant the train is closest to the observer, ignoring the time the sound takes to travel?',
          options: ['higher than the emitted frequency', 'equal to the emitted frequency', 'lower than the emitted frequency', 'zero'],
          columns: 2,
          answer: 'B',
          scheme: 'At that instant the train moves at right angles to the line joining it to the observer: no approach, no shift.'
        },
        'break',
        {
          text: 'The wavefronts ahead of a moving source of sound are 0.25~m apart. What frequency does an observer at rest ahead of the source receive?',
          options: ['85~Hz', '340~Hz', '1360~Hz', '1700~Hz'],
          columns: 2,
          answer: 'C',
          scheme: '\\(f = \\dfrac{v}{\\lambda} = \\dfrac{340}{0.25}\\) = 1360~Hz.'
        },
        {
          text: 'A spectral line has a wavelength of 486.1~nm in the laboratory. In the light from a galaxy the same line has a wavelength of 490.0~nm. What is the velocity of the galaxy?',
          options: [
            '\\(2.4 \\times 10^{5}\\)~m~s^{-1} away from Earth',
            '\\(2.4 \\times 10^{6}\\)~m~s^{-1} toward Earth',
            '\\(3.0 \\times 10^{8}\\)~m~s^{-1} away from Earth',
            '\\(2.4 \\times 10^{6}\\)~m~s^{-1} away from Earth'
          ],
          columns: 2,
          answer: 'D',
          scheme: '\\(v = c\\dfrac{\\Delta\\lambda}{\\lambda} = (3.00 \\times 10^{8}) \\times \\dfrac{3.9}{486.1}\\) = \\(2.4 \\times 10^{6}\\)~m~s^{-1}; longer wavelength, so moving away.'
        },
        {
          text: 'The light from a star shows a red shift. What does this tell us?',
          optionHead: ['Observed wavelength', 'Motion of the star'],
          options: [['longer', 'toward Earth'], ['shorter', 'away from Earth'], ['shorter', 'toward Earth'], ['longer', 'away from Earth']],
          answer: 'D',
          scheme: 'Red shift: a shift toward longer wavelengths, from a source moving away.'
        },
        {
          text: 'A spectral line has a frequency of \\(6.0 \\times 10^{14}\\)~Hz. A star emitting this line moves toward Earth at \\(1.5 \\times 10^{5}\\)~m~s^{-1}. What is the change in the observed frequency of the line?',
          options: [
            'an increase of \\(3.0 \\times 10^{8}\\)~Hz',
            'an increase of \\(3.0 \\times 10^{11}\\)~Hz',
            'a decrease of \\(3.0 \\times 10^{11}\\)~Hz',
            'an increase of \\(3.0 \\times 10^{14}\\)~Hz'
          ],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\Delta f = f\\dfrac{v}{c} = (6.0 \\times 10^{14}) \\times \\dfrac{1.5 \\times 10^{5}}{3.00 \\times 10^{8}}\\) = \\(3.0 \\times 10^{11}\\)~Hz; approaching, so an increase.'
        },
        {
          text: 'The relation \\(\\dfrac{\\Delta\\lambda}{\\lambda} \\approx \\dfrac{v}{c}\\) is used to find the speed of a source of light. When is it valid?',
          options: [
            'only when the source moves away from the observer',
            'only when the observer is at rest',
            'only for visible light',
            'only when \\(v\\) is much less than \\(c\\)'
          ],
          columns: 2,
          answer: 'D',
          scheme: 'It is an approximation for speeds much less than the speed of light.'
        },
        {
          text: 'Why does one relation give the Doppler shift of light whether the source or the observer moves?',
          options: [
            'Light needs no medium, so only the relative velocity of source and observer matters.',
            'The speed of light changes by the speed of the source.',
            'The wavelength of light does not change when its source moves.',
            'The shifts of light are too small to tell the two cases apart.'
          ],
          answer: 'A',
          scheme: 'For sound the air is a reference; for light there is none.'
        },
        'break',
        {
          text: 'A radar sends microwaves of frequency 10.5~GHz toward a car that moves directly away from it at 25~m~s^{-1}. What is the change in frequency of the microwaves reflected back to the radar?',
          options: ['a decrease of 1750~Hz', 'a decrease of 875~Hz', 'an increase of 875~Hz', 'an increase of 1750~Hz'],
          columns: 2,
          answer: 'A',
          scheme: '\\(\\Delta f \\approx \\dfrac{2v}{c}f = \\dfrac{2 \\times 25}{3.00 \\times 10^{8}} \\times (1.05 \\times 10^{10})\\) = 1750~Hz; receding, so a decrease.'
        },
        {
          text: 'A star rotates about an axis at right angles to the line of sight from Earth. The star as a whole is at rest relative to Earth. What is the effect of the rotation on a spectral line in the light from the whole star?',
          options: ['The line is shifted to longer wavelengths.', 'The line is shifted to shorter wavelengths.', 'The line is spread over a wider range of wavelengths.', 'The line is unchanged.'],
          answer: 'C',
          scheme: 'One edge moves toward Earth and the other away: blue shift and red shift together broaden the line.'
        },
        {
          text: 'A galaxy moves away from Earth at \\(4.0 \\times 10^{5}\\)~m~s^{-1} in a direction at 60° to the line of sight. What is the shift of a line of laboratory wavelength 500.0~nm?',
          options: ['0', '0.33~nm', '0.58~nm', '0.67~nm'],
          columns: 2,
          answer: 'B',
          scheme: 'Line-of-sight component \\(2.0 \\times 10^{5}\\)~m~s^{-1}; \\(\\Delta\\lambda = 500.0 \\times \\dfrac{2.0 \\times 10^{5}}{3.00 \\times 10^{8}}\\) = 0.33~nm.'
        },
        {
          text: 'Two spectral lines from the same galaxy have laboratory wavelengths of 400~nm and 600~nm. How do the shifts in wavelength of the two lines compare?',
          options: [
            'The two shifts are equal.',
            'The shift of the 400~nm line is 1.5 times larger.',
            'The shift of the 600~nm line is 1.5 times larger.',
            'The shift of the 600~nm line is 2.25 times larger.'
          ],
          answer: 'C',
          scheme: '\\(\\Delta\\lambda = \\lambda\\dfrac{v}{c}\\): the shift is proportional to the wavelength.'
        },
        {
          text: 'The lines in the spectrum of a star are shifted alternately to longer and shorter wavelengths, with a period of 4.2 days. What is the best explanation?',
          options: [
            'The star moves to and fro as an unseen companion orbits it every 4.2 days.',
            'The star expands and contracts as its temperature changes.',
            'The Earth moves toward and away from the star as it orbits the Sun.',
            'The star moves toward Earth for 4.2 days and then away.'
          ],
          answer: 'A',
          scheme: 'A companion pulls the star round a small orbit with the same period.'
        },
        {
          text: 'In Doppler ultrasound, a probe sends ultrasound into an artery and detects the echoes. What does the shift in frequency of the echoes give?',
          options: ['the depth of the artery', 'the speed of the blood', 'the width of the artery', 'the density of the blood'],
          columns: 2,
          answer: 'B',
          scheme: 'The echoes come from moving red blood cells; the shift gives their speed.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A train sounding its horn approaches a level crossing at constant speed, passes it and moves away. A student stands beside the crossing, a few meters from the track.',
          body: [
            {
              part: 'Describe how the pitch of the horn heard by the student changes as the train approaches, passes and moves away.',
              marks: 2, lines: 3,
              scheme: ['Higher than the emitted note, and steady, as the train approaches (1)', 'Falls as the train passes, to a steady note lower than the emitted one as it moves away (1)']
            },
            {
              part: 'The driver of the train hears a steady note throughout. Explain why.',
              marks: 1, lines: 2,
              scheme: 'The driver does not move relative to the horn, so there is no Doppler shift (1)'
            },
            {
              part: 'The horn also sounds louder as the train approaches. Explain why this is not the Doppler effect.',
              marks: 2, lines: 3,
              scheme: ['The loudness changes because the distance to the train changes (1)', 'The Doppler effect is a change of frequency, caused by motion along the line joining source and observer (1)']
            },
            {
              part: 'Sketch a graph to show how the frequency heard by the student varies with time as the train passes. Mark the emitted frequency \\(f\\) on the frequency axis.',
              marks: 2, box: { height: 44 },
              scheme: ['A steady value above \\(f\\), then a steady value below \\(f\\) (1)', 'A smooth fall between them, through \\(f\\) as the train passes (1)']
            }
          ]
        },
        'break',
        {
          text: 'A dipper moves at constant velocity across the water in a ripple tank and makes circular waves at a frequency of 5.0~Hz. The waves travel at 0.20~m~s^{-1}. The diagram shows the wavefronts and the present position of the dipper, as seen from above. Along the dashed line, the distance between neighboring wavefronts is 3.0~cm on one side of the dipper and 5.0~cm on the other.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="78mm" height="57.4mm" viewBox="0 0 118 86.8"><circle cx="65.50" cy="42.00" r="10.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="63.00" cy="42.00" r="20.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="60.50" cy="42.00" r="30.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="58.00" cy="42.00" r="40.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><line x1="4.00" y1="42.00" x2="114.00" y2="42.00" stroke="#1b1b1b" stroke-width="0.2" stroke-dasharray="1.5 1.2"/><circle cx="68.00" cy="42.00" r="1.10" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="68.0" y="47.0" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">dipper</text><line x1="90.50" y1="42.00" x2="98.00" y2="42.00" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="96.61,42.80 98.00,42.00 96.61,41.20" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="91.89,41.20 90.50,42.00 91.89,42.80" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="94.2" y="40.4" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"></text><line x1="98.00" y1="42.00" x2="101.00" y2="36.00" stroke="#1b1b1b" stroke-width="0.2"/><text x="101.5" y="35.5" font-size="3.4" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">3.0 cm</text><line x1="18.00" y1="42.00" x2="30.50" y2="42.00" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="29.11,42.80 30.50,42.00 29.11,41.20" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="19.39,41.20 18.00,42.00 19.39,42.80" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="24.2" y="40.4" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"></text><line x1="18.00" y1="42.00" x2="15.00" y2="36.00" stroke="#1b1b1b" stroke-width="0.2"/><text x="14.5" y="35.5" font-size="3.4" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">5.0 cm</text></svg>' },
            {
              part: 'Explain why the wavefronts are circles with different centers.',
              marks: 2, lines: 3,
              scheme: ['Each wavefront spreads out at the same speed from where the dipper was when it was made (1)', 'The dipper moves on between one wavefront and the next, so each center is further along its path (1)']
            },
            {
              part: 'State the direction in which the dipper is moving.',
              marks: 1, lines: 1,
              scheme: 'To the right, toward the side where the wavefronts are closer together (1)'
            },
            {
              part: 'Calculate the frequency with which wavefronts pass a fixed point on each side of the dipper.',
              marks: 3, lines: 3,
              scheme: ['\\(f = \\dfrac{v}{\\lambda}\\) (1)', 'Ahead: \\(\\dfrac{0.20}{0.030}\\) = **6.7~Hz** (1)', 'Behind: \\(\\dfrac{0.20}{0.050}\\) = **4.0~Hz** (1)']
            },
            {
              part: 'The centers of neighboring wavefronts are 1.0~cm apart. Determine the speed of the dipper.',
              marks: 2, lines: 3,
              scheme: ['The dipper moves 1.0~cm in one period, \\(\\dfrac{1}{5.0}\\) = 0.20~s (1)', '\\(\\dfrac{0.010}{0.20}\\) = **0.050~m~s^{-1}** (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A loudspeaker S, at rest in still air, emits sound of frequency 850~Hz. The diagram shows the wavefronts around S and a cyclist riding toward it.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="68mm" height="43.7mm" viewBox="0 0 98 63"><circle cx="30.00" cy="30.00" r="7.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="30.00" cy="30.00" r="14.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="30.00" cy="30.00" r="21.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="30.00" cy="30.00" r="28.00" fill="none" stroke="#1b1b1b" stroke-width="0.35"/><rect x="28.2" y="27.8" width="3.6" height="4.4" fill="#1b1b1b"/><text x="30.0" y="35.2" font-size="3.0" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">S</text><circle cx="80.00" cy="30.00" r="1.30" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="80.0" y="35.5" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">cyclist</text><line x1="77.50" y1="26.00" x2="66.00" y2="26.00" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="67.91,24.90 66.00,26.00 67.91,27.10" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><text x="72.0" y="23.5" font-size="2.8" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">motion</text></svg>' },
            {
              part: 'Calculate the wavelength of the sound in the air.',
              marks: 1, lines: 2,
              scheme: '\\(\\lambda = \\dfrac{v}{f} = \\dfrac{340}{850}\\) = **0.40~m** (1)'
            },
            {
              part: 'State whether the wavelength of the sound in the air near the cyclist is affected by the motion of the cyclist.',
              marks: 1, lines: 1,
              scheme: 'No: the source is at rest, so the wavefronts are evenly spaced in every direction (1)'
            },
            {
              part: 'Explain why the cyclist hears a frequency higher than 850~Hz.',
              marks: 2, lines: 3,
              scheme: ['Relative to the cyclist the wavefronts approach at the speed of sound plus the cyclist’s speed (1)', 'So the cyclist meets more wavefronts each second (1)']
            },
            {
              part: 'The cyclist rides past S and away from it. State and explain how the frequency heard changes.',
              marks: 2, lines: 3,
              scheme: ['It becomes lower than 850~Hz (1)', 'The wavefronts now catch the cyclist up at a smaller relative speed, so fewer arrive each second (1)']
            },
            {
              part: 'Outline how the wavefront diagram for a moving source differs from this one.',
              marks: 2, lines: 2,
              scheme: ['Moving source: the circles have different centers, along the path of the source (1)', 'So the wavelength in the air is shorter ahead and longer behind; here it is the same in every direction (1)']
            }
          ]
        },
        'break',
        {
          text: 'The table shows the laboratory wavelengths of four hydrogen lines and their wavelengths in the light from a star.',
          body: [
            { table: { head: ['Laboratory wavelength / nm', '410.17', '434.05', '486.13', '656.28'], rows: [['Wavelength from the star / nm', '410.05', '433.92', '485.98', '656.08'], ['Speed of the star / \\(10^{4}\\)~m~s^{-1}', '8.78', '8.99', '9.26', '']] } },
            {
              part: 'State and explain whether the star is moving toward Earth or away from it.',
              marks: 2, lines: 2,
              scheme: ['The wavelengths from the star are shorter: a blue shift (1)', 'So the star is moving toward Earth (1)']
            },
            {
              part: 'Calculate the speed of the star using the 656.28~nm line.',
              marks: 2, lines: 4,
              scheme: ['\\(\\dfrac{\\Delta\\lambda}{\\lambda} \\approx \\dfrac{v}{c}\\), so \\(v = c\\dfrac{\\Delta\\lambda}{\\lambda}\\), with \\(\\Delta\\lambda\\) = 0.20~nm (1)', '\\(v = (3.00 \\times 10^{8}) \\times \\dfrac{0.20}{656.28}\\) = **\\(9.1 \\times 10^{4}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'Determine the speed of the star, with its uncertainty, from all four lines.',
              marks: 2, lines: 3,
              scheme: ['Mean \\(\\dfrac{8.78 + 8.99 + 9.26 + 9.14}{4}\\) = \\(9.0 \\times 10^{4}\\)~m~s^{-1} (1)', 'Uncertainty half the range, \\(\\dfrac{9.26 - 8.78}{2}\\) = 0.2, so **\\((9.0 \\pm 0.2) \\times 10^{4}\\)~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'The speeds from the four lines differ. Suggest why the 656.28~nm line gives the most reliable value.',
              marks: 1, lines: 2,
              scheme: 'Its shift is the largest, because \\(\\Delta\\lambda\\) is proportional to \\(\\lambda\\), so the same reading uncertainty is a smaller fraction of it (1)'
            },
            {
              part: 'Explain why astronomers measure the shifts of spectral lines rather than the shift of the continuous spectrum of the star.',
              marks: 1, lines: 2,
              scheme: 'A smooth spectrum looks the same when shifted; lines are sharp markers at known wavelengths whose shift can be measured (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A spiral galaxy is seen edge-on from Earth, as shown. The hydrogen line of laboratory wavelength 656.3~nm is observed at 661.5~nm in the light from the center C of the galaxy, at 662.0~nm from edge A and at 661.0~nm from edge B.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="84mm" height="37.8mm" viewBox="0 0 100 45"><ellipse cx="50" cy="16" rx="40" ry="6" fill="#f1f3f5" stroke="#1b1b1b" stroke-width="0.35"/><ellipse cx="50" cy="16" rx="9" ry="4.5" fill="#d9dde2" stroke="#1b1b1b" stroke-width="0.3"/><text x="10.0" y="7.5" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">A</text><line x1="10.00" y1="9.00" x2="10.00" y2="13.50" stroke="#1b1b1b" stroke-width="0.25"/><text x="50.0" y="7.5" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">C</text><line x1="50.00" y1="9.00" x2="50.00" y2="11.00" stroke="#1b1b1b" stroke-width="0.25"/><text x="90.0" y="7.5" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">B</text><line x1="90.00" y1="9.00" x2="90.00" y2="13.50" stroke="#1b1b1b" stroke-width="0.25"/><line x1="50.00" y1="26.00" x2="50.00" y2="40.00" stroke="#1b1b1b" stroke-width="0.4"/><polyline points="48.90,38.09 50.00,40.00 51.10,38.09" fill="none" stroke="#1b1b1b" stroke-width="0.4"/><text x="53.0" y="36.0" font-size="2.9" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">to Earth</text></svg>' },
            {
              part: 'Calculate the speed of the galaxy as a whole, and state its direction.',
              marks: 2, lines: 3,
              scheme: ['\\(v = c\\dfrac{\\Delta\\lambda}{\\lambda} = (3.00 \\times 10^{8}) \\times \\dfrac{5.2}{656.3}\\) (1)', '= **\\(2.4 \\times 10^{6}\\)~m~s^{-1}, away from Earth** (1)']
            },
            {
              part: 'Explain why the wavelengths from A and B are different.',
              marks: 2, lines: 3,
              scheme: ['The galaxy rotates, so relative to C one edge moves away from Earth and the other toward it (1)', 'The extra shifts along the line of sight are opposite: A more red-shifted, B less (1)']
            },
            {
              part: 'Determine the speed of rotation at the edges of the galaxy.',
              marks: 2, lines: 3,
              scheme: ['Shift relative to the center 0.5~nm (1)', '\\(v = (3.00 \\times 10^{8}) \\times \\dfrac{0.5}{661.5}\\) = **\\(2.3 \\times 10^{5}\\)~m~s^{-1}** (1)']
            },
            {
              part: 'State which edge is moving toward Earth relative to the center.',
              marks: 1, lines: 1,
              scheme: 'B: its line has the shorter wavelength (1)'
            },
            {
              part: 'Explain why the relation \\(\\frac{\\Delta\\lambda}{\\lambda} \\approx \\frac{v}{c}\\) can be used here.',
              marks: 1, lines: 2,
              scheme: 'The speeds are less than 1% of \\(c\\), much less than the speed of light (1)'
            }
          ]
        },
        'break',
        {
          text: 'A line of laboratory wavelength 600.000~nm is observed in the spectrum of a star on eleven nights. The table shows the velocity \\(v\\) of the star along the line of sight, found from the shift of the line. A positive velocity is away from Earth. On days 3 and 6 the shifts were +0.033~nm and −0.035~nm.',
          body: [
            { table: { head: ['\\(t\\) / days', '0', '1', '2', '3', '4', '5'], rows: [['\\(v\\) / km~s^{-1}', '−15.0', '0', '15.0', '', '3.5', '−13.0']] } },
            { table: { head: ['\\(t\\) / days', '6', '7', '8', '9', '10'], rows: [['\\(v\\) / km~s^{-1}', '', '−7.0', '10.0', '18.0', '10.0']] } },
            {
              part: 'Calculate the two missing values of \\(v\\).',
              marks: 2, lines: 2,
              scheme: ['\\(v = c\\dfrac{\\Delta\\lambda}{\\lambda}\\): day 3, \\((3.00 \\times 10^{8}) \\times \\dfrac{0.033}{600.000}\\) = **16.5~km~s^{-1}** (1)', 'Day 6: **−17.5~km~s^{-1}** (1)']
            },
            {
              figure: 'graph', size: [120, 42],
              x: { min: 0, max: 10, major: 1, minor: 5, label: '*t* / days', decimals: 0 },
              y: { min: -20, max: 20, major: 5, minor: 5, label: '*v* / km~s^{-1}', decimals: 0 },
              line: [[0, 0], [10, 0]]
            },
            {
              part: 'Plot the data on the grid and draw a smooth curve through the points.',
              marks: 2,
              scheme: ['All points plotted to within half a small square (1)', 'A smooth, wave-shaped curve through them (1)']
            },
            {
              part: 'Determine, from your graph, the period of the variation and the greatest speed of the star along the line of sight.',
              marks: 2, lines: 2,
              scheme: ['Period from two crossings of zero in the same direction, at 1.0 and about 7.4 days: **6.4 days**, accept 6.0 to 7.0 (1)', 'Greatest speed about **18~km~s^{-1}** (1)']
            },
            {
              part: 'Explain what the data suggest about the star.',
              marks: 2, lines: 2,
              scheme: ['The star moves alternately away from and toward Earth, in a small orbit (1)', 'It is pulled round by an unseen companion, such as a planet, with an orbital period of about 6.4 days (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A radar speed gun at a tennis match sends microwaves of frequency 10.5~GHz toward a ball served directly toward it. The microwaves reflected from the ball return with a frequency 4.2~kHz higher than the frequency sent.',
          body: [
            {
              part: 'Explain why the shift in frequency of the reflected microwaves is about twice the shift a fixed observer would receive from a source moving at the speed of the ball.',
              marks: 2, lines: 4,
              scheme: ['The ball receives the microwaves as a moving observer, at a higher frequency (1)', 'It sends them back as a moving source, which shifts them again by about the same amount (1)']
            },
            {
              part: 'The change in frequency is about \\(\\frac{2v}{c}f\\). Calculate the speed of the ball.',
              marks: 2, lines: 3,
              scheme: ['\\(\\Delta f \\approx \\dfrac{2v}{c}f\\), so \\(v = \\dfrac{c\\Delta f}{2f}\\) (1)', '\\(v = \\dfrac{(3.00 \\times 10^{8}) \\times 4200}{2 \\times (1.05 \\times 10^{10})}\\) = **60~m~s^{-1}** (1)']
            },
            {
              part: 'For a later serve the ball moves at 20° to the line between the ball and the speed gun. State and explain whether the speed gun gives the true speed of the ball.',
              marks: 2, lines: 4,
              scheme: ['No: it gives a value that is too small (1)', 'The shift depends only on the component of velocity along the line of sight, \\(v\\cos 20^{\\circ}\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'Doppler ultrasound is used to measure the speed of blood in an artery in the neck.',
          body: [
            {
              part: 'Outline how the speed of the blood is found.',
              marks: 3, lines: 5,
              scheme: ['A probe on the skin sends ultrasound, of a few megahertz, into the artery (1)', 'The ultrasound reflects from the moving red blood cells (1)', 'The frequency of the echoes is compared with the frequency sent: the size of the shift gives the speed, and its sign the direction (1)']
            },
            {
              part: 'At a narrowed part of the artery, the shift in frequency is larger than elsewhere. Explain why.',
              marks: 2, lines: 4,
              scheme: ['The same volume of blood each second passes through a narrower gap, so it moves faster (1)', 'A larger speed gives a larger shift (1)']
            },
            {
              part: 'Explain why the probe is held so that the ultrasound does not travel at right angles to the artery.',
              marks: 1, lines: 2,
              scheme: 'The blood would then move across the beam, with no component along it, so there would be no shift (1)'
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
          text: 'Astronomers compare the light from the east and west edges of the Sun’s equator. In the light from the east edge, an iron line of laboratory wavelength 617.33~nm has a wavelength 0.0082~nm shorter than in the light from the west edge. The radius of the Sun is \\(6.96 \\times 10^{8}\\)~m.',
          body: [
            {
              part: 'Determine the time the Sun takes to rotate once at its equator, in days.',
              marks: 4, lines: 5,
              scheme: ['Each edge is shifted by half the difference, 0.0041~nm (1)', '\\(v = c\\dfrac{\\Delta\\lambda}{\\lambda} = (3.00 \\times 10^{8}) \\times \\dfrac{0.0041}{617.33}\\) = \\(2.0 \\times 10^{3}\\)~m~s^{-1} (1)', '\\(T = \\dfrac{2\\pi R}{v} = \\dfrac{2\\pi \\times (6.96 \\times 10^{8})}{2.0 \\times 10^{3}}\\) = \\(2.2 \\times 10^{6}\\)~s (1)', '= **25 days** (1)']
            },
            {
              part: 'The Earth orbits the Sun at \\(3.0 \\times 10^{4}\\)~m~s^{-1}, far faster than the Sun’s equator moves. Explain why the method still works.',
              marks: 2, lines: 3,
              scheme: ['The Earth’s orbital velocity is almost at right angles to the line to the Sun, and any component along it shifts the light from both edges equally (1)', 'The difference between the two edges depends only on the rotation (1)']
            },
            {
              part: 'Light from the center of the Sun’s disk shows no shift from the rotation. Explain why.',
              marks: 1, lines: 2,
              scheme: 'There the rotation carries the surface across the line of sight, with no component along it (1)'
            },
            {
              part: 'Suggest one reason why the shift is hard to measure precisely.',
              marks: 1, lines: 2,
              scheme: 'The fractional shift is only about \\(10^{-5}\\), small compared with the width of the line, which is broadened by the thermal motion of the atoms (1)'
            }
          ]
        },
        'break',
        {
          text: 'A weather radar sends microwaves of frequency 2.80~GHz toward a rotating storm. Echoes from rain at P and Q, on opposite sides of the center O of the storm, are received at the radar. The echo from P has a frequency 448~Hz higher than the frequency sent, and the echo from Q is 224~Hz lower. The change in frequency of a reflected wave is about \\(\\frac{2v}{c}f\\).',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="88mm" height="40.3mm" viewBox="0 0 104 47.6"><rect x="5" y="19" width="6" height="6" fill="#1b1b1b"/><text x="8.0" y="30.0" font-size="2.9" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">radar</text><circle cx="84.00" cy="22.00" r="14.00" fill="none" stroke="#1b1b1b" stroke-width="0.3" stroke-dasharray="1.5 1.2"/><circle cx="84.00" cy="22.00" r="0.90" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="86.5" y="23.0" font-size="3" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">O</text><line x1="11.00" y1="22.00" x2="82.50" y2="8.00" stroke="#1b1b1b" stroke-width="0.25"/><line x1="11.00" y1="22.00" x2="82.50" y2="36.00" stroke="#1b1b1b" stroke-width="0.25"/><circle cx="84.00" cy="8.00" r="1.20" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="84.0" y="5.0" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">P</text><circle cx="84.00" cy="36.00" r="1.20" fill="#1b1b1b" stroke="#1b1b1b" stroke-width="0.3"/><text x="84.0" y="42.0" font-size="3" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Q</text></svg>' },
            {
              part: 'Determine the speed of the rain at P and at Q along the line of sight, and state the direction of each.',
              marks: 3, lines: 3,
              scheme: ['\\(v = \\dfrac{c\\Delta f}{2f} = \\dfrac{(3.00 \\times 10^{8}) \\times 448}{2 \\times (2.80 \\times 10^{9})}\\) (1)', 'P: **24~m~s^{-1}, toward the radar** (1)', 'Q: **12~m~s^{-1}, away from the radar** (1)']
            },
            {
              part: 'The storm rotates about O and also drifts as a whole along the line of sight. Determine the speed of the drift and the speed of rotation at P and Q.',
              marks: 3, lines: 4,
              scheme: ['Drift \\(d\\) and rotation \\(w\\): toward the radar \\(d + w = 24\\) and \\(d - w = -12\\) (1)', 'Drift **6.0~m~s^{-1} toward the radar** (1)', 'Rotation **18~m~s^{-1}** (1). Allow ecf.']
            },
            {
              part: 'Explain why a single radar cannot measure wind blowing at right angles to its beam, and suggest how this could be overcome.',
              marks: 2, lines: 4,
              scheme: ['That motion has no component along the line of sight, so there is no shift (1)', 'Use a second radar at another place, viewing the storm along a different line (1)']
            }
          ]
        }
      ]
    }
  ]
});
