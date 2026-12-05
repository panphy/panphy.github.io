// E.3 deck slides 27–36 (Part 3): activity and count rate, half-life, random decay and a predictable half-life,
// whole numbers of half-lives, background radiation, finding a half-life from a graph and using radioactive sources.
// Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Half-life',
  file: 'E.3 - Half-Life',
  footer: 'Half-Life, DP Physics: Practice',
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
          text: 'A source has an activity of 2.0~kBq. About how many of its nuclei decay in one minute?',
          options: ['33', '2000', '\\(1.2 \\times 10^{5}\\)', '\\(1.2 \\times 10^{6}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '2000 decays per second: \\(2000 \\times 60\\) = \\(1.2 \\times 10^{5}\\).'
        },
        {
          text: 'A source has an activity of 500~Bq. What does this mean?',
          options: [
            '500 nuclei in the source decay each second.',
            '500 counts are recorded by a detector each second.',
            '500 nuclei in the source are undecayed.',
            'Half of the source decays in 500~s.'
          ],
          answer: 'A',
          scheme: 'Activity is the number of decays per second in the source.'
        },
        {
          text: 'A detector is placed near a source. Why is the count rate less than the activity of the source?',
          options: [
            'The detector records only some of the radiation emitted.',
            'Some nuclei decay without emitting radiation.',
            'The background radiation reduces the count rate.',
            'The activity falls while the count is taken.'
          ],
          answer: 'A',
          scheme: 'Radiation goes in all directions; some is absorbed on the way or passes through the detector unrecorded.'
        },
        {
          text: 'What is the half-life of a radioactive nuclide?',
          options: [
            'half the time for all the nuclei to decay',
            'the time for half the undecayed nuclei to decay',
            'the time for one nucleus to decay',
            'the time for the mass of the sample to halve'
          ],
          answer: 'B',
          scheme: 'The sample does not lose half its mass: decayed nuclei become new nuclides.'
        },
        'break',
        {
          text: 'What fraction of the original nuclei of a sample remains undecayed after four half-lives?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{8}\\)', '\\(\\dfrac{1}{16}\\)', '\\(\\dfrac{15}{16}\\)'],
          columns: 2,
          answer: 'C',
          scheme: '\\(\\left(\\frac{1}{2}\\right)^{4} = \\frac{1}{16}\\).'
        },
        {
          text: 'What fraction of the original nuclei of a sample has decayed after three half-lives?',
          options: ['\\(\\dfrac{1}{8}\\)', '\\(\\dfrac{1}{3}\\)', '\\(\\dfrac{2}{3}\\)', '\\(\\dfrac{7}{8}\\)'],
          columns: 2,
          answer: 'D',
          scheme: '\\(\\frac{1}{8}\\) remains, so \\(1 - \\frac{1}{8} = \\frac{7}{8}\\) has decayed.'
        },
        {
          text: 'A source has an activity of 3200~Bq and a half-life of 5.0~minutes. What is its activity after 20~minutes?',
          options: ['200~Bq', '400~Bq', '800~Bq', '1600~Bq'],
          columns: 2,
          answer: 'A',
          scheme: 'Four half-lives: \\(3200 \\times \\left(\\frac{1}{2}\\right)^{4}\\) = 200~Bq.'
        },
        {
          text: 'The activity of a source falls from 960~Bq to 120~Bq in 18~hours. What is its half-life?',
          options: ['2.3~hours', '6.0~hours', '8.0~hours', '9.0~hours'],
          columns: 2,
          answer: 'B',
          scheme: '\\(\\frac{120}{960} = \\frac{1}{8}\\): three half-lives in 18~hours.'
        },
        {
          text: 'A sample contains \\(8.0 \\times 10^{12}\\) undecayed nuclei of a nuclide with a half-life of 2.0~days. How many nuclei decay in the next 6.0~days?',
          options: ['\\(1.0 \\times 10^{12}\\)', '\\(2.7 \\times 10^{12}\\)', '\\(6.0 \\times 10^{12}\\)', '\\(7.0 \\times 10^{12}\\)'],
          columns: 2,
          answer: 'D',
          scheme: 'Three half-lives leave \\(1.0 \\times 10^{12}\\), so \\(7.0 \\times 10^{12}\\) decay.'
        },
        'break',
        {
          text: 'Which statement about radioactive decay is correct?',
          options: [
            'The nucleus that will decay next can be predicted.',
            'A nucleus that has not decayed for a long time is more likely to decay soon.',
            'Each undecayed nucleus has the same chance of decaying in the next second.',
            'Heating a sample shortens its half-life.'
          ],
          answer: 'C',
          scheme: 'Decay is random and spontaneous; the chance does not depend on age or conditions.'
        },
        {
          text: 'With no source present, a detector records 300 counts in 10~minutes. With a source present it records 85 counts per minute. What is the corrected count rate?',
          options: ['30 counts per minute', '55 counts per minute', '85 counts per minute', '115 counts per minute'],
          columns: 2,
          answer: 'B',
          scheme: 'Background \\(\\frac{300}{10}\\) = 30 counts per minute; \\(85 - 30\\) = 55.'
        },
        {
          text: 'Which is **not** a source of background radiation?',
          options: ['radon gas from rocks', 'cosmic rays', 'food and drink', 'radio waves from cell towers'],
          columns: 2,
          answer: 'D',
          scheme: 'Radio waves are not ionizing radiation.'
        },
        {
          text: 'Samples X and Y start with the same activity. The half-life of X is 2.0~hours and the half-life of Y is 4.0~hours. What is \\(\\dfrac{\\text{activity of X}}{\\text{activity of Y}}\\) after 8.0~hours?',
          options: ['\\(\\dfrac{1}{4}\\)', '\\(\\dfrac{1}{2}\\)', '2', '4'],
          columns: 2,
          answer: 'A',
          scheme: 'X: \\(\\frac{1}{16}\\); Y: \\(\\frac{1}{4}\\). Ratio \\(\\frac{1}{4}\\).'
        },
        {
          text: 'A student throws 600 dice and removes every die that shows a six. The rest are thrown again. About how many dice remain after two throws?',
          options: ['100', '300', '420', '500'],
          columns: 2,
          answer: 'C',
          scheme: '\\(600 \\times \\left(\\frac{5}{6}\\right)^{2}\\) = 417.'
        },
        'break',
        {
          text: 'Which source is most suitable as a medical tracer injected into a patient?',
          optionHead: ['Radiation', 'Half-life'],
          options: [
            ['alpha', '6 hours'],
            ['gamma', '6 hours'],
            ['gamma', '30 years'],
            ['beta', '30 years']
          ],
          answer: 'B',
          scheme: 'Gamma leaves the body to reach the camera; a short half-life keeps the dose small.'
        },
        {
          text: 'A beta source and a detector monitor the thickness of paper in a factory. The paper becomes slightly thicker. What happens to the count rate?',
          options: ['It increases.', 'It decreases.', 'It stays the same.', 'It falls to the background.'],
          columns: 2,
          answer: 'B',
          scheme: 'Thicker paper absorbs more of the beta particles, but not all of them.'
        },
        {
          text: 'The half-life of carbon-14 is 5730 years. A piece of bone has \\(\\frac{1}{8}\\) of the carbon-14 activity of the same mass of living bone. What is its age?',
          options: ['720 years', '17~000 years', '23~000 years', '46~000 years'],
          columns: 2,
          answer: 'B',
          scheme: 'Three half-lives: \\(3 \\times 5730\\) = 17~190 years.'
        },
        {
          text: 'A student measures the half-life of a source from the count rate at a detector, not the activity. Why does this give the correct half-life?',
          options: [
            'The count rate equals the activity.',
            'With a fixed set-up, the count rate is proportional to the activity.',
            'The background count rate is constant.',
            'The detector records every decay.'
          ],
          answer: 'B',
          scheme: 'When the activity halves, the count rate halves.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A small source has an activity of 25~kBq and emits gamma radiation equally in all directions. A detector with a window of area 2.0~cm^{2} faces the source from 10~cm away.',
          body: [
            {
              part: 'State what is meant by an activity of 25~kBq.',
              marks: 1, lines: 2,
              scheme: '25~000 nuclei decay each second (1)'
            },
            {
              part: 'Show that about 0.16% of the gamma photons emitted travel toward the window.',
              marks: 2, lines: 4,
              scheme: ['Area of a sphere of radius 10~cm: \\(4\\pi r^{2} = 4\\pi \\times 10^{2}\\) = 1260~cm^{2} (1)', 'Fraction \\(\\dfrac{2.0}{1260}\\) = 0.0016, 0.16% (1)']
            },
            {
              part: 'Calculate the count rate expected if every photon reaching the window is recorded.',
              marks: 1, lines: 2,
              scheme: '\\(25~000 \\times 0.0016\\) = **40 counts per second** (1)'
            },
            {
              part: 'The measured corrected count rate is much smaller than this. Suggest two reasons.',
              marks: 2, lines: 4,
              scheme: ['Any two of: many gamma photons pass through the detector without interacting (1); some radiation is absorbed in the source, its casing or the air (1); the detector misses counts while it recovers after each count (1)']
            },
            {
              part: 'Explain why the half-life of the source can still be found from the count rate.',
              marks: 1, lines: 3,
              scheme: 'With the set-up unchanged, the detector records a fixed fraction of the decays, so the count rate halves when the activity halves (1)'
            }
          ]
        },
        'break',
        {
          text: 'Technetium-99m is a medical tracer with a half-life of 6.0~hours. It emits gamma radiation. A patient is injected with a dose of activity 480~MBq at 09:00.',
          body: [
            {
              part: 'Calculate the activity of the technetium-99m at 15:00 the next day.',
              marks: 2, lines: 3,
              scheme: ['30~hours is \\(n = \\dfrac{30}{6.0}\\) = 5 half-lives (1)', '\\(480 \\times \\left(\\dfrac{1}{2}\\right)^{5}\\) = **15~MBq** (1)']
            },
            {
              part: 'State the fraction of the technetium-99m nuclei that has decayed by then.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{31}{32}\\) (1)'
            },
            {
              part: 'Determine the time of day at which the activity has fallen to 60~MBq.',
              marks: 1, lines: 2,
              scheme: '\\(\\frac{60}{480} = \\frac{1}{8}\\): three half-lives, 18~hours, so **03:00** (1)'
            },
            {
              part: 'Explain why a gamma emitter is chosen as the tracer.',
              marks: 2, lines: 4,
              scheme: ['Gamma passes out of the body to reach the camera outside (1)', 'It is weakly ionizing, so it does little damage on the way (1)']
            },
            {
              part: 'Explain why a half-life of a few hours is suitable.',
              marks: 2, lines: 4,
              scheme: ['Long enough for the tracer to reach the organ and for the scan to be taken (1)', 'Short enough that the activity, and the dose to the patient, soon falls to a low level (1)']
            }
          ]
        },
        'break',
        {
          text: 'A student measures the count rate from a source every 2.0~minutes. The background count rate is 30 counts per minute.',
          body: [
            { table: { head: ['Time / min', '0', '2.0', '4.0', '6.0', '8.0', '10.0', '12.0'], rows: [['Measured count rate / counts per minute', '668', '485', '352', '254', '192', '141', '111'], ['Corrected count rate / counts per minute', '638', '455', '', '', '', '', '']] } },
            {
              part: 'Complete the table.',
              marks: 1,
              scheme: '322, 224, 162, 111, 81 (1)'
            },
            {
              figure: 'graph', size: [120, 56],
              x: { min: 0, max: 12, major: 2, minor: 4, label: 'Time / min', decimals: 0 },
              y: { min: 0, max: 700, major: 100, minor: 5, label: 'Corrected count rate / counts per minute', decimals: 0 }
            },
            {
              part: 'On the grid, plot the corrected count rate against time and draw a smooth curve.',
              marks: 3,
              scheme: ['Points plotted correctly (2): any one error loses 1 mark', 'Smooth curve through the scatter of the points (1)']
            },
            {
              part: 'Determine the half-life of the source. Use two different readings from your graph.',
              marks: 3, lines: 4,
              scheme: ['First reading, for example 640 to 320 counts per minute in 4.0~minutes (1)', 'Second reading, for example 400 to 200 counts per minute, between 2.7 and 6.7~minutes (1)', 'Mean half-life **4.0~minutes**; allow 3.8–4.2 (1)']
            },
            {
              part: 'Explain why a half-life found from the measured count rates would be too long, and would grow as the source decays.',
              marks: 2, lines: 3,
              scheme: ['The background is a constant addition, so the measured rate takes longer to halve than the source rate (1)', 'As the source rate falls, the background is a larger fraction of each reading, so the effect grows (1)']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'Before an experiment, a student records 270 counts in 15~minutes with no source near the detector.',
          body: [
            {
              part: 'Calculate the background count rate in counts per minute.',
              marks: 1, lines: 2,
              scheme: '\\(\\dfrac{270}{15}\\) = **18 counts per minute** (1)'
            },
            {
              part: 'State two sources of background radiation.',
              marks: 2, lines: 2,
              scheme: ['Any two of: radon gas (1); rocks and soil (1); cosmic rays (1); food and drink (1); medical uses (1)']
            },
            {
              part: 'Explain why the student counts for 15~minutes and not for 1~minute.',
              marks: 2, lines: 4,
              scheme: ['Decay is random, so the number of counts in one minute fluctuates a lot (1)', 'A long count averages out the fluctuations, giving a more reliable mean rate (1)']
            },
            {
              part: 'With a source in place, the detector records 104 counts per minute. Calculate the corrected count rate.',
              marks: 1, lines: 2,
              scheme: '\\(104 - 18\\) = **86 counts per minute** (1). Allow ecf.'
            }
          ]
        },
        'break',
        {
          text: 'A class models radioactive decay with 1200 dice. The dice are thrown, every die showing a six is removed, and the rest are thrown again. The table shows a run of the model.',
          body: [
            { table: { head: ['Throw', '0', '1', '2', '3', '4', '5'], rows: [['Dice remaining', '1200', '1004', '829', '697', '578', '484']] } },
            {
              part: 'Explain how the model represents the random nature of radioactive decay.',
              marks: 2, lines: 4,
              scheme: ['Nobody can predict which die will show a six on a throw, as nobody can predict which nucleus will decay next (1)', 'Every remaining die has the same chance, \\(\\frac{1}{6}\\), on each throw, however many throws it has survived (1)']
            },
            {
              part: 'Explain why the number removed on each throw is not exactly one sixth of the dice thrown.',
              marks: 1, lines: 2,
              scheme: 'The outcome of each throw is random, so the number of sixes scatters about the expected value (1)'
            },
            {
              part: 'Use the table to estimate the “half-life” of the dice, in throws.',
              marks: 2, lines: 3,
              scheme: ['Half of 1200 is 600, reached between throws 3 and 4 (1)', 'Half-life about **3.8 throws**; allow 3.5–4 (1)']
            },
            {
              part: 'The class repeats the model with only 12 dice. Explain why the results are much less regular, and what this suggests about real samples.',
              marks: 2, lines: 4,
              scheme: ['With few dice, the random scatter is a large fraction of the number remaining (1)', 'A real sample has an enormous number of nuclei, so the scatter is a tiny fraction and the half-life is very predictable (1)']
            }
          ]
        },
        'break',
        {
          text: 'Carbon-14 has a half-life of 5730 years. Living things take in carbon-14 all their lives.',
          body: [
            {
              part: 'Explain why the carbon-14 activity of each gram of carbon stays constant while an organism is alive, and falls after it dies.',
              marks: 2, lines: 4,
              scheme: ['While alive, carbon-14 is taken in from the atmosphere as fast as it decays, so its proportion is steady (1)', 'After death the intake stops, and the carbon-14 that is there decays (1)']
            },
            {
              part: 'A wooden bowl has \\(\\frac{1}{16}\\) of the carbon-14 activity of each gram of carbon in living wood. Determine its age.',
              marks: 2, lines: 3,
              scheme: ['\\(\\left(\\frac{1}{2}\\right)^{n} = \\frac{1}{16}\\), so \\(n = 4\\) half-lives (1)', '\\(4 \\times 5730\\) = **23~000 years** (1)']
            },
            {
              part: 'Explain why carbon-14 cannot be used to date a fossil one million years old.',
              marks: 2, lines: 4,
              scheme: ['One million years is about 175 half-lives (1)', 'Far too little carbon-14 is left to measure: it is lost in the background after about ten half-lives (1)']
            },
            {
              part: 'Suggest why uranium-238, with a half-life of 4.5~billion years, is used to date rocks.',
              marks: 1, lines: 2,
              scheme: 'Its half-life is similar to the age of the rocks, so a measurable fraction has decayed (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'A supplier offers the radioactive sources in the table.',
          body: [
            { table: { head: ['Source', 'Radiation', 'Half-life'], rows: [['A', 'alpha', '430 years'], ['B', 'beta', '29 years'], ['C', 'gamma', '6.0 hours'], ['D', 'gamma', '30 years'], ['E', 'beta', '14 days']] } },
            {
              part: 'A factory needs to monitor the thickness of aluminum foil as it is made. Choose the most suitable source and justify your choice.',
              marks: 3, lines: 5,
              scheme: ['Source B (1)', 'Beta is partly absorbed by thin foil, so the count rate changes with its thickness: alpha would be stopped and gamma hardly affected (1)', 'A long half-life keeps the count rate steady over months of use (1)']
            },
            {
              part: 'An engineer looks for a leak in a water pipe buried 1~m underground by adding a source to the water. Choose the most suitable source and justify your choice.',
              marks: 2, lines: 4,
              scheme: ['Source C (1)', 'Gamma passes through the soil to a detector above, and the short half-life means it does not stay in the water supply (1)']
            },
            {
              part: 'Explain why source A would be dangerous if it were used as a medical tracer.',
              marks: 2, lines: 4,
              scheme: ['Alpha would not leave the body to be detected, and is strongly ionizing, so it would damage the tissue around it (1)', 'Its half-life is long, so the patient would be exposed for the rest of their life (1)']
            }
          ]
        },
        'break',
        {
          text: 'The graph shows how the number of undecayed nuclei in a sample of a radioactive nuclide changes with time.',
          body: [
            {
              figure: 'graph', size: [120, 60],
              x: { min: 0, max: 15, major: 3, minor: 3, label: 'Time / days', decimals: 0 },
              y: { min: 0, max: 12, major: 2, minor: 4, label: 'Undecayed nuclei / 10^{18}', decimals: 0 },
              path: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15].map((t) => [t, 6 * Math.pow(2, -t / 3)])
            },
            {
              part: 'Determine the half-life of the nuclide. Use two readings from the graph.',
              marks: 2, lines: 3,
              scheme: ['6.0 to 3.0 in 3.0~days (1)', '3.0 to 1.5 in another 3.0~days: half-life **3.0~days** (1)']
            },
            {
              part: 'Calculate the number of nuclei that decay in the first 6.0~days.',
              marks: 2, lines: 3,
              scheme: ['After 6.0~days \\(1.5 \\times 10^{18}\\) remain (1)', '\\((6.0 \\times 10^{18}) - (1.5 \\times 10^{18})\\) = **\\(4.5 \\times 10^{18}\\)** (1)']
            },
            {
              part: 'On the same axes, sketch the curve for a sample of the same nuclide that starts with twice as many nuclei.',
              marks: 2,
              scheme: ['Starts at \\(12 \\times 10^{18}\\) (1)', 'Halves every 3.0~days: \\(6.0 \\times 10^{18}\\) at 3.0~days, \\(3.0 \\times 10^{18}\\) at 6.0~days (1)']
            },
            {
              part: 'State how the activity of the sample at 3.0~days compares with its activity at the start. Give a reason.',
              marks: 1, lines: 2,
              scheme: 'Half: the activity is proportional to the number of undecayed nuclei (1)'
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
          text: 'A sample contains two radioactive nuclides, P and Q, which do not decay into each other. The half-life of Q is 8.0~hours. The table gives the corrected count rate from the sample.',
          body: [
            { table: { head: ['Time / hours', '0', '4.0', '8.0', '16.0', '24.0'], rows: [['Corrected count rate / counts per minute', '800', '153', '82.5', '40.0', '20.0']] } },
            {
              part: 'Explain how the data show that the sample contains more than one nuclide.',
              marks: 2, lines: 2,
              scheme: ['A single nuclide halves its count rate in equal times (1)', 'Here the rate falls by more than a factor of 5 in the first 4~hours but halves in 8~hours later on (1)']
            },
            {
              part: 'Show that only Q contributes to the count rate after 16~hours.',
              marks: 2, lines: 3,
              scheme: ['From 16 to 24~hours the rate halves, from 40.0 to 20.0 (1)', 'This is one half-life of Q, so any count from P is negligible (1)']
            },
            {
              part: 'Determine the count rate due to Q at time zero.',
              marks: 1, lines: 2,
              scheme: '16~hours is two half-lives of Q: \\(40.0 \\times 2^{2}\\) = **160 counts per minute** (1)'
            },
            {
              part: 'Use the readings at 0 and 8.0~hours to determine the half-life of P.',
              marks: 3, lines: 4,
              scheme: ['P at 0: \\(800 - 160\\) = 640; Q at 8.0~hours is 80, so P at 8.0~hours is \\(82.5 - 80\\) = 2.5 (1)', '\\(\\frac{2.5}{640} = \\frac{1}{256} = \\left(\\frac{1}{2}\\right)^{8}\\): 8 half-lives in 8.0~hours (1)', 'Half-life of P **1.0~hour** (1)']
            },
            {
              part: 'Explain why the value for P found this way is unreliable in a real experiment.',
              marks: 2, lines: 3,
              scheme: ['P’s count at 8.0~hours is the small difference between two larger numbers (1)', 'The random fluctuation in the count rate is larger than 2.5 counts per minute, so P’s value could be far out (1)']
            }
          ]
        },
        'break',
        {
          text: 'A carbon sample from an ancient campfire gives 2300 counts in 100~minutes. With the sample removed, the detector gives 1500 counts in 100~minutes. The same mass of carbon from living wood gives a corrected count rate of 32.0 counts per minute. The half-life of carbon-14 is 5730 years.',
          body: [
            {
              part: 'Determine the age of the campfire.',
              marks: 3, lines: 5,
              scheme: ['Corrected rate \\(\\dfrac{2300}{100} - \\dfrac{1500}{100}\\) = 8.0 counts per minute (1)', '\\(\\frac{8.0}{32.0} = \\frac{1}{4}\\): two half-lives (1)', '\\(2 \\times 5730\\) = **11~500 years** (1)']
            },
            {
              part: 'Because decay is random, a count of \\(N\\) has an uncertainty of about \\(\\sqrt{N}\\). Estimate the percentage uncertainty in the corrected count rate.',
              marks: 3, lines: 5,
              scheme: ['\\(\\sqrt{2300}\\) = 48 and \\(\\sqrt{1500}\\) = 39 counts, so 0.48 and 0.39 counts per minute (1)', 'Uncertainties add for a difference: about 0.87 counts per minute (1)', '\\(\\dfrac{0.87}{8.0}\\), about **11%** (1). Allow 8% from adding in quadrature.']
            },
            {
              part: 'Explain why carbon dating becomes unreliable for samples older than about 50~000 years, even though some carbon-14 remains.',
              marks: 2, lines: 4,
              scheme: ['The corrected count rate becomes tiny compared with the background (1)', 'Its uncertainty, which comes mostly from the background count, is then as large as the value itself (1)']
            }
          ]
        }
      ]
    }
  ]
});
