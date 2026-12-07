// D.2 deck slides 17–34 (Parts 2 and 3): electric field strength, the field of a point charge, field lines and the
// fields of two point charges, a charged conducting sphere, the uniform field between parallel plates, an electron
// between plates, gravitational and electric fields compared, magnetic field lines of a bar magnet and the Earth, the
// field of a straight wire, dots and crosses, and the fields of a circular coil and a solenoid. Practice.
Worksheet({
  header: 'DP Physics',
  kind: 'Practice',
  title: 'Electric and magnetic fields',
  file: 'D.2 - Electric and Magnetic Fields',
  footer: 'Electric and Magnetic Fields, DP Physics: Practice',
  endLabel: 'End of practice',
  instructions: [
    'Answer all questions. Show your working and include units where appropriate.',
    'You may use a calculator and a clean copy of the DP Physics data booklet. Use \\(g\\) = 9.8~m~s^{-2}.'
  ],
  sections: [
    {
      title: 'Multiple choice',
      items: [
        {
          text: 'Which unit is equivalent to N~C^{-1}?',
          options: ['V~m^{-1}', 'V~m', 'J~C^{-1}', 'N~C'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E = \\dfrac{V}{d}\\) gives V~m^{-1}, the same unit as N~C^{-1}.'
        },
        {
          text: 'What is the electric field strength 0.50~m from a point charge of +6.0~nC?',
          options: ['22~N~C^{-1}', '110~N~C^{-1}', '220~N~C^{-1}', '430~N~C^{-1}'],
          columns: 2,
          answer: 'C',
          scheme: '\\(E = \\dfrac{kQ}{r^{2}} = \\dfrac{(8.99 \\times 10^{9}) \\times (6.0 \\times 10^{-9})}{0.50^{2}}\\) = 220~N~C^{-1}.'
        },
        {
          text: 'The electric field strength at a distance \\(r\\) from a point charge is \\(E\\). What is the field strength at a distance \\(3r\\)?',
          options: ['\\(\\dfrac{E}{9}\\)', '\\(\\dfrac{E}{3}\\)', '\\(3E\\)', '\\(9E\\)'],
          columns: 2,
          answer: 'A',
          scheme: '\\(E \\propto \\dfrac{1}{r^{2}}\\): three times the distance gives one ninth of the field.'
        },
        {
          text: 'The electric field at a point is directed due east. An electron is placed at the point. What is the direction of the electric force on the electron?',
          options: ['east', 'west', 'north', 'There is no force.'],
          columns: 2,
          answer: 'B',
          scheme: 'The force on a negative charge is opposite to the field.'
        },
        'break',
        {
          text: ['The diagram shows the electric field lines around two point charges X and Y. Which is correct?', '<span style="display:block;text-align:center"><svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="40mm" viewBox="0 0 60 40"><polyline points="26.03,20.84 26.22,20.92 26.40,20.99 26.59,21.07 26.77,21.14 26.96,21.22 27.14,21.30 27.33,21.37 27.51,21.44 27.70,21.52 27.89,21.59 28.07,21.67 28.26,21.74 28.44,21.81 28.63,21.88 28.82,21.96 29.00,22.03 29.19,22.10 29.38,22.17 29.57,22.24 29.75,22.31 29.94,22.37 30.13,22.44 30.32,22.51 30.51,22.57 30.70,22.64 30.89,22.70 31.08,22.76 31.27,22.82 31.46,22.88 31.65,22.94 31.84,23.00 32.03,23.05 32.23,23.11 32.42,23.16 32.61,23.21 32.81,23.26 33.00,23.31 33.20,23.35 33.39,23.40 33.59,23.44 33.78,23.48 33.98,23.51 34.18,23.55 34.37,23.58 34.57,23.61 34.77,23.64 34.97,23.66 35.17,23.68 35.37,23.70 35.57,23.72 35.77,23.73 35.97,23.74 36.17,23.75 36.37,23.75 36.57,23.75 36.77,23.74 36.97,23.74 37.17,23.73 37.36,23.71 37.56,23.69 37.76,23.67 37.96,23.65 38.16,23.62 38.36,23.59 38.55,23.55 38.75,23.51 38.94,23.47 39.14,23.42 39.33,23.37 39.53,23.32 39.72,23.27 39.91,23.21 40.10,23.15 40.29,23.08 40.48,23.01 40.66,22.94 40.85,22.87 41.04,22.79 41.22,22.72 41.40,22.64 41.58,22.55 41.77,22.47 41.95,22.38 42.13,22.29 42.30,22.20 42.48,22.11 42.66,22.02 42.83,21.92 43.01,21.82 43.18,21.73 43.36,21.63 43.53,21.53 43.70,21.42 43.87,21.32 44.05,21.22 44.13,21.17" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="35.17,23.68 33.95,22.85 33.80,24.24" fill="#1b1b1b"/><polyline points="24.84,22.03 24.92,22.22 25.00,22.40 25.08,22.59 25.15,22.77 25.23,22.95 25.31,23.14 25.39,23.32 25.47,23.50 25.55,23.69 25.63,23.87 25.72,24.05 25.80,24.23 25.88,24.42 25.96,24.60 26.05,24.78 26.13,24.96 26.22,25.14 26.30,25.32 26.39,25.50 26.48,25.68 26.57,25.86 26.66,26.04 26.75,26.22 26.84,26.40 26.93,26.57 27.02,26.75 27.12,26.93 27.21,27.10 27.31,27.28 27.41,27.45 27.51,27.63 27.61,27.80 27.71,27.97 27.81,28.15 27.91,28.32 28.01,28.49 28.12,28.66 28.23,28.83 28.34,28.99 28.44,29.16 28.56,29.33 28.67,29.49 28.78,29.66 28.90,29.82 29.01,29.99 29.13,30.15 29.25,30.31 29.37,30.47 29.49,30.63 29.62,30.78 29.74,30.94 29.87,31.09 30.00,31.25 30.13,31.40 30.26,31.55 30.39,31.70 30.52,31.85 30.66,31.99 30.80,32.14 30.94,32.28 31.08,32.42 31.22,32.56 31.37,32.70 31.51,32.84 31.66,32.97 31.81,33.11 31.96,33.24 32.11,33.37 32.27,33.49 32.43,33.62 32.58,33.74 32.74,33.86 32.90,33.98 33.07,34.09 33.23,34.21 33.40,34.32 33.57,34.43 33.74,34.53 33.91,34.64 34.08,34.74 34.25,34.83 34.43,34.93 34.61,35.02 34.79,35.11 34.97,35.20 35.15,35.28 35.33,35.36 35.52,35.44 35.70,35.51 35.89,35.58 36.08,35.65 36.27,35.71 36.46,35.77 36.65,35.83 36.85,35.88 37.04,35.92 37.23,35.97 37.43,36.01 37.63,36.04 37.82,36.08 38.02,36.10 38.22,36.13 38.42,36.15 38.62,36.16 38.82,36.17 39.02,36.18 39.22,36.18 39.42,36.17 39.62,36.16 39.82,36.15 40.02,36.13 40.22,36.11 40.41,36.08 40.61,36.05 40.81,36.01 41.00,35.97 41.20,35.92 41.39,35.86 41.58,35.81 41.77,35.74 41.96,35.67 42.15,35.60 42.33,35.52 42.51,35.44 42.69,35.35 42.87,35.26 43.04,35.16 43.21,35.06 43.38,34.95 43.55,34.84 43.71,34.72 43.87,34.60 44.03,34.48 44.18,34.35 44.33,34.21 44.47,34.08 44.62,33.94 44.75,33.79 44.89,33.64 45.02,33.49 45.15,33.34 45.27,33.18 45.39,33.02 45.50,32.85 45.61,32.69 45.72,32.52 45.82,32.34 45.92,32.17 46.01,31.99 46.10,31.81 46.19,31.63 46.27,31.45 46.35,31.27 46.42,31.08 46.49,30.89 46.56,30.70 46.62,30.51 46.68,30.32 46.73,30.13 46.78,29.94 46.83,29.74 46.87,29.55 46.91,29.35 46.95,29.16 46.98,28.96 47.01,28.76 47.04,28.56 47.06,28.36 47.08,28.16 47.10,27.96 47.11,27.77 47.12,27.57 47.13,27.37 47.13,27.17 47.14,26.97 47.14,26.77 47.13,26.57 47.13,26.37 47.12,26.17 47.11,25.97 47.09,25.77 47.08,25.57 47.06,25.37 47.04,25.17 47.02,24.97 47.00,24.77 46.97,24.57 46.94,24.38 46.92,24.18 46.88,23.98 46.85,23.78 46.82,23.59 46.78,23.39 46.75,23.19 46.71,23.00 46.67,22.80 46.63,22.60 46.58,22.41 46.54,22.21 46.52,22.14" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="37.82,36.08 36.65,35.18 36.43,36.56" fill="#1b1b1b"/><polyline points="23.16,22.03 23.08,22.22 23.01,22.40 22.93,22.59 22.86,22.77 22.78,22.96 22.71,23.14 22.63,23.33 22.56,23.52 22.49,23.70 22.41,23.89 22.34,24.07 22.27,24.26 22.19,24.45 22.12,24.63 22.05,24.82 21.98,25.01 21.91,25.19 21.84,25.38 21.77,25.57 21.70,25.76 21.63,25.94 21.56,26.13 21.49,26.32 21.42,26.51 21.36,26.70 21.29,26.88 21.22,27.07 21.15,27.26 21.09,27.45 21.02,27.64 20.96,27.83 20.89,28.02 20.83,28.21 20.77,28.40 20.70,28.59 20.64,28.78 20.58,28.97 20.52,29.16 20.46,29.35 20.40,29.54 20.34,29.73 20.28,29.92 20.22,30.11 20.16,30.30 20.10,30.49 20.04,30.68 19.98,30.88 19.93,31.07 19.87,31.26 19.82,31.45 19.76,31.64 19.71,31.84 19.65,32.03 19.60,32.22 19.55,32.41 19.49,32.61 19.44,32.80 19.39,32.99 19.34,33.19 19.29,33.38 19.24,33.57 19.19,33.77 19.14,33.96 19.09,34.16 19.04,34.35 19.00,34.55 18.95,34.74 18.90,34.93 18.86,35.13 18.81,35.32 18.77,35.52 18.72,35.71 18.68,35.91 18.64,36.10 18.59,36.30 18.55,36.49 18.51,36.69 18.47,36.89 18.43,37.08 18.39,37.28 18.35,37.47 18.31,37.67 18.27,37.87 18.23,38.06 18.19,38.26 18.16,38.46 18.12,38.65 18.08,38.85 18.05,39.05 18.01,39.24 17.98,39.44 17.94,39.64 17.91,39.83 17.87,40.03 17.87,40.03" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="20.04,30.68 21.09,29.64 19.75,29.24" fill="#1b1b1b"/><polyline points="21.97,20.84 21.78,20.92 21.60,21.00 21.41,21.07 21.23,21.15 21.04,21.23 20.86,21.30 20.68,21.38 20.49,21.46 20.31,21.54 20.12,21.61 19.94,21.69 19.75,21.77 19.57,21.85 19.39,21.93 19.20,22.00 19.02,22.08 18.83,22.16 18.65,22.24 18.47,22.32 18.28,22.40 18.10,22.47 17.91,22.55 17.73,22.63 17.55,22.71 17.36,22.79 17.18,22.87 17.00,22.95 16.81,23.03 16.63,23.11 16.45,23.19 16.26,23.27 16.08,23.35 15.90,23.43 15.71,23.51 15.53,23.59 15.35,23.67 15.16,23.75 14.98,23.83 14.80,23.91 14.61,23.99 14.43,24.07 14.25,24.15 14.07,24.24 13.88,24.32 13.70,24.40 13.52,24.48 13.34,24.56 13.15,24.64 12.97,24.73 12.79,24.81 12.61,24.89 12.42,24.97 12.24,25.05 12.06,25.14 11.88,25.22 11.69,25.30 11.51,25.39 11.33,25.47 11.15,25.55 10.97,25.63 10.79,25.72 10.60,25.80 10.42,25.88 10.24,25.97 10.06,26.05 9.88,26.14 9.70,26.22 9.51,26.30 9.33,26.39 9.15,26.47 8.97,26.56 8.79,26.64 8.61,26.73 8.43,26.81 8.24,26.90 8.06,26.98 7.88,27.07 7.70,27.15 7.52,27.24 7.34,27.32 7.16,27.41 6.98,27.49 6.80,27.58 6.62,27.66 6.44,27.75 6.26,27.83 6.07,27.92 5.89,28.01 5.71,28.09 5.53,28.18 5.35,28.27 5.17,28.35 4.99,28.44 4.81,28.52 4.63,28.61 4.45,28.70 4.27,28.79 4.09,28.87 3.91,28.96 3.73,29.05 3.55,29.13 3.37,29.22 3.19,29.31 3.01,29.40 2.83,29.48 2.65,29.57 2.47,29.66 2.29,29.75 2.11,29.83 1.93,29.92 1.75,30.01 1.57,30.10 1.39,30.19 1.22,30.28 1.04,30.36 0.86,30.45 0.68,30.54 0.50,30.63 0.32,30.72 0.14,30.81 -0.04,30.90 -0.04,30.90" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="13.52,24.48 14.99,24.59 14.42,23.31" fill="#1b1b1b"/><polyline points="21.97,19.16 21.78,19.08 21.60,19.00 21.41,18.93 21.23,18.85 21.04,18.77 20.86,18.70 20.68,18.62 20.49,18.54 20.31,18.46 20.12,18.39 19.94,18.31 19.75,18.23 19.57,18.15 19.39,18.07 19.20,18.00 19.02,17.92 18.83,17.84 18.65,17.76 18.47,17.68 18.28,17.60 18.10,17.53 17.91,17.45 17.73,17.37 17.55,17.29 17.36,17.21 17.18,17.13 17.00,17.05 16.81,16.97 16.63,16.89 16.45,16.81 16.26,16.73 16.08,16.65 15.90,16.57 15.71,16.49 15.53,16.41 15.35,16.33 15.16,16.25 14.98,16.17 14.80,16.09 14.61,16.01 14.43,15.93 14.25,15.85 14.07,15.76 13.88,15.68 13.70,15.60 13.52,15.52 13.34,15.44 13.15,15.36 12.97,15.27 12.79,15.19 12.61,15.11 12.42,15.03 12.24,14.95 12.06,14.86 11.88,14.78 11.69,14.70 11.51,14.61 11.33,14.53 11.15,14.45 10.97,14.37 10.79,14.28 10.60,14.20 10.42,14.12 10.24,14.03 10.06,13.95 9.88,13.86 9.70,13.78 9.51,13.70 9.33,13.61 9.15,13.53 8.97,13.44 8.79,13.36 8.61,13.27 8.43,13.19 8.24,13.10 8.06,13.02 7.88,12.93 7.70,12.85 7.52,12.76 7.34,12.68 7.16,12.59 6.98,12.51 6.80,12.42 6.62,12.34 6.44,12.25 6.26,12.17 6.07,12.08 5.89,11.99 5.71,11.91 5.53,11.82 5.35,11.73 5.17,11.65 4.99,11.56 4.81,11.48 4.63,11.39 4.45,11.30 4.27,11.21 4.09,11.13 3.91,11.04 3.73,10.95 3.55,10.87 3.37,10.78 3.19,10.69 3.01,10.60 2.83,10.52 2.65,10.43 2.47,10.34 2.29,10.25 2.11,10.17 1.93,10.08 1.75,9.99 1.57,9.90 1.39,9.81 1.22,9.72 1.04,9.64 0.86,9.55 0.68,9.46 0.50,9.37 0.32,9.28 0.14,9.19 -0.04,9.10 -0.04,9.10" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="13.52,15.52 14.42,16.69 14.99,15.41" fill="#1b1b1b"/><polyline points="23.16,17.97 23.08,17.78 23.01,17.60 22.93,17.41 22.86,17.23 22.78,17.04 22.71,16.86 22.63,16.67 22.56,16.48 22.49,16.30 22.41,16.11 22.34,15.93 22.27,15.74 22.19,15.55 22.12,15.37 22.05,15.18 21.98,14.99 21.91,14.81 21.84,14.62 21.77,14.43 21.70,14.24 21.63,14.06 21.56,13.87 21.49,13.68 21.42,13.49 21.36,13.30 21.29,13.12 21.22,12.93 21.15,12.74 21.09,12.55 21.02,12.36 20.96,12.17 20.89,11.98 20.83,11.79 20.77,11.60 20.70,11.41 20.64,11.22 20.58,11.03 20.52,10.84 20.46,10.65 20.40,10.46 20.34,10.27 20.28,10.08 20.22,9.89 20.16,9.70 20.10,9.51 20.04,9.32 19.98,9.12 19.93,8.93 19.87,8.74 19.82,8.55 19.76,8.36 19.71,8.16 19.65,7.97 19.60,7.78 19.55,7.59 19.49,7.39 19.44,7.20 19.39,7.01 19.34,6.81 19.29,6.62 19.24,6.43 19.19,6.23 19.14,6.04 19.09,5.84 19.04,5.65 19.00,5.45 18.95,5.26 18.90,5.07 18.86,4.87 18.81,4.68 18.77,4.48 18.72,4.29 18.68,4.09 18.64,3.90 18.59,3.70 18.55,3.51 18.51,3.31 18.47,3.11 18.43,2.92 18.39,2.72 18.35,2.53 18.31,2.33 18.27,2.13 18.23,1.94 18.19,1.74 18.16,1.54 18.12,1.35 18.08,1.15 18.05,0.95 18.01,0.76 17.98,0.56 17.94,0.36 17.91,0.17 17.87,-0.03 17.87,-0.03" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="20.04,9.32 19.75,10.76 21.09,10.36" fill="#1b1b1b"/><polyline points="24.84,17.97 24.92,17.78 25.00,17.60 25.08,17.41 25.15,17.23 25.23,17.05 25.31,16.86 25.39,16.68 25.47,16.50 25.55,16.31 25.63,16.13 25.72,15.95 25.80,15.77 25.88,15.58 25.96,15.40 26.05,15.22 26.13,15.04 26.22,14.86 26.30,14.68 26.39,14.50 26.48,14.32 26.57,14.14 26.66,13.96 26.75,13.78 26.84,13.60 26.93,13.43 27.02,13.25 27.12,13.07 27.21,12.90 27.31,12.72 27.41,12.55 27.51,12.37 27.61,12.20 27.71,12.03 27.81,11.85 27.91,11.68 28.01,11.51 28.12,11.34 28.23,11.17 28.34,11.01 28.44,10.84 28.56,10.67 28.67,10.51 28.78,10.34 28.90,10.18 29.01,10.01 29.13,9.85 29.25,9.69 29.37,9.53 29.49,9.37 29.62,9.22 29.74,9.06 29.87,8.91 30.00,8.75 30.13,8.60 30.26,8.45 30.39,8.30 30.52,8.15 30.66,8.01 30.80,7.86 30.94,7.72 31.08,7.58 31.22,7.44 31.37,7.30 31.51,7.16 31.66,7.03 31.81,6.89 31.96,6.76 32.11,6.63 32.27,6.51 32.43,6.38 32.58,6.26 32.74,6.14 32.90,6.02 33.07,5.91 33.23,5.79 33.40,5.68 33.57,5.57 33.74,5.47 33.91,5.36 34.08,5.26 34.25,5.17 34.43,5.07 34.61,4.98 34.79,4.89 34.97,4.80 35.15,4.72 35.33,4.64 35.52,4.56 35.70,4.49 35.89,4.42 36.08,4.35 36.27,4.29 36.46,4.23 36.65,4.17 36.85,4.12 37.04,4.08 37.23,4.03 37.43,3.99 37.63,3.96 37.82,3.92 38.02,3.90 38.22,3.87 38.42,3.85 38.62,3.84 38.82,3.83 39.02,3.82 39.22,3.82 39.42,3.83 39.62,3.84 39.82,3.85 40.02,3.87 40.22,3.89 40.41,3.92 40.61,3.95 40.81,3.99 41.00,4.03 41.20,4.08 41.39,4.14 41.58,4.19 41.77,4.26 41.96,4.33 42.15,4.40 42.33,4.48 42.51,4.56 42.69,4.65 42.87,4.74 43.04,4.84 43.21,4.94 43.38,5.05 43.55,5.16 43.71,5.28 43.87,5.40 44.03,5.52 44.18,5.65 44.33,5.79 44.47,5.92 44.62,6.06 44.75,6.21 44.89,6.36 45.02,6.51 45.15,6.66 45.27,6.82 45.39,6.98 45.50,7.15 45.61,7.31 45.72,7.48 45.82,7.66 45.92,7.83 46.01,8.01 46.10,8.19 46.19,8.37 46.27,8.55 46.35,8.73 46.42,8.92 46.49,9.11 46.56,9.30 46.62,9.49 46.68,9.68 46.73,9.87 46.78,10.06 46.83,10.26 46.87,10.45 46.91,10.65 46.95,10.84 46.98,11.04 47.01,11.24 47.04,11.44 47.06,11.64 47.08,11.84 47.10,12.04 47.11,12.23 47.12,12.43 47.13,12.63 47.13,12.83 47.14,13.03 47.14,13.23 47.13,13.43 47.13,13.63 47.12,13.83 47.11,14.03 47.09,14.23 47.08,14.43 47.06,14.63 47.04,14.83 47.02,15.03 47.00,15.23 46.97,15.43 46.94,15.62 46.92,15.82 46.88,16.02 46.85,16.22 46.82,16.41 46.78,16.61 46.75,16.81 46.71,17.00 46.67,17.20 46.63,17.40 46.58,17.59 46.54,17.79 46.52,17.86" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="37.82,3.92 36.43,3.44 36.65,4.82" fill="#1b1b1b"/><polyline points="26.03,19.16 26.22,19.08 26.40,19.01 26.59,18.93 26.77,18.86 26.96,18.78 27.14,18.70 27.33,18.63 27.51,18.56 27.70,18.48 27.89,18.41 28.07,18.33 28.26,18.26 28.44,18.19 28.63,18.12 28.82,18.04 29.00,17.97 29.19,17.90 29.38,17.83 29.57,17.76 29.75,17.69 29.94,17.63 30.13,17.56 30.32,17.49 30.51,17.43 30.70,17.36 30.89,17.30 31.08,17.24 31.27,17.18 31.46,17.12 31.65,17.06 31.84,17.00 32.03,16.95 32.23,16.89 32.42,16.84 32.61,16.79 32.81,16.74 33.00,16.69 33.20,16.65 33.39,16.60 33.59,16.56 33.78,16.52 33.98,16.49 34.18,16.45 34.37,16.42 34.57,16.39 34.77,16.36 34.97,16.34 35.17,16.32 35.37,16.30 35.57,16.28 35.77,16.27 35.97,16.26 36.17,16.25 36.37,16.25 36.57,16.25 36.77,16.26 36.97,16.26 37.17,16.27 37.36,16.29 37.56,16.31 37.76,16.33 37.96,16.35 38.16,16.38 38.36,16.41 38.55,16.45 38.75,16.49 38.94,16.53 39.14,16.58 39.33,16.63 39.53,16.68 39.72,16.73 39.91,16.79 40.10,16.85 40.29,16.92 40.48,16.99 40.66,17.06 40.85,17.13 41.04,17.21 41.22,17.28 41.40,17.36 41.58,17.45 41.77,17.53 41.95,17.62 42.13,17.71 42.30,17.80 42.48,17.89 42.66,17.98 42.83,18.08 43.01,18.18 43.18,18.27 43.36,18.37 43.53,18.47 43.70,18.58 43.87,18.68 44.05,18.78 44.13,18.83" fill="none" stroke="#1b1b1b" stroke-width="0.3"/><polygon points="35.17,16.32 33.80,15.76 33.95,17.15" fill="#1b1b1b"/><circle cx="24" cy="20" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="24" y="21.1" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">X</text><circle cx="46" cy="20" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="46" y="21.1" font-size="3.2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">Y</text></svg></span>'],
          optionHead: ['Charge X', 'Charge Y', 'Larger charge'],
          options: [
            ['positive', 'negative', 'X'],
            ['positive', 'negative', 'Y'],
            ['negative', 'positive', 'X'],
            ['negative', 'positive', 'Y']
          ],
          answer: 'A',
          scheme: 'The lines leave X and end on Y; more lines leave X than end on Y.'
        },
        {
          text: 'Point charges \\(+Q\\) and \\(-Q\\) are a distance \\(2r\\) apart. What is the electric field strength at the midpoint between them?',
          options: ['0', '\\(\\dfrac{kQ}{r^{2}}\\)', '\\(\\dfrac{2kQ}{r^{2}}\\)', '\\(\\dfrac{kQ}{2r^{2}}\\)'],
          columns: 2,
          answer: 'C',
          scheme: 'Each charge gives \\(\\dfrac{kQ}{r^{2}}\\), and at the midpoint both fields point toward \\(-Q\\), so they add.'
        },
        {
          text: 'Two equal positive point charges are fixed a short distance apart. Where is the electric field strength zero?',
          options: ['at the midpoint between the charges', 'at every point on the perpendicular bisector of the line joining them', 'nowhere', 'on the line joining them, outside the two charges'],
          answer: 'A',
          scheme: 'At the midpoint the two fields are equal and opposite.'
        },
        'break',
        {
          text: 'A hollow metal sphere carries a positive charge. Which describes the electric field inside the sphere and just outside its surface?',
          optionHead: ['Inside', 'Just outside'],
          options: [
            ['zero', 'at right angles to the surface'],
            ['zero', 'along the surface'],
            ['toward the center', 'at right angles to the surface'],
            ['away from the center', 'along the surface']
          ],
          answer: 'A',
          scheme: 'Any field inside, or along the surface, would move the free charges until it was gone.'
        },
        {
          text: 'Two parallel plates are 1.5~cm apart, with a potential difference of 300~V between them. What is the electric field strength between the plates?',
          options: ['4.5~V~m^{-1}', '20~V~m^{-1}', '200~V~m^{-1}', '\\(2.0 \\times 10^{4}\\)~V~m^{-1}'],
          columns: 2,
          answer: 'D',
          scheme: '\\(E = \\dfrac{V}{d} = \\dfrac{300}{0.015}\\) = \\(2.0 \\times 10^{4}\\)~V~m^{-1}.'
        },
        {
          text: 'A charged particle is between two parallel plates. The separation of the plates is doubled and the potential difference between them is unchanged. What happens to the electric force on the particle?',
          options: ['It is quartered.', 'It is halved.', 'It does not change.', 'It is doubled.'],
          columns: 2,
          answer: 'B',
          scheme: '\\(F = qE = \\dfrac{qV}{d}\\).'
        },
        {
          text: 'A small charge is moved from a point near the positive plate to the middle of the space between two large parallel plates, well away from their edges. How does the electric force on it change?',
          options: ['It increases.', 'It decreases.', 'It stays the same.', 'It falls to zero.'],
          columns: 2,
          answer: 'C',
          scheme: 'The field between the plates is uniform.'
        },
        {
          text: 'A proton and an electron are in the same uniform electric field. How do the size of the force on each and the size of the acceleration of each compare?',
          optionHead: ['Size of force', 'Size of acceleration'],
          options: [
            ['the same', 'greater for the electron'],
            ['greater for the electron', 'greater for the electron'],
            ['the same', 'the same'],
            ['greater for the proton', 'the same']
          ],
          answer: 'A',
          scheme: 'Same size of charge, so the same \\(qE\\); the electron has far less mass.'
        },
        'break',
        {
          text: 'Which is a property of electric fields that gravitational fields do not have?',
          options: [
            'The field strength is a force per unit of a property of the body.',
            'The force between two bodies can be repulsive.',
            'The force between point bodies obeys an inverse square law.',
            'The force acts at a distance.'
          ],
          answer: 'B',
          scheme: 'There are two kinds of charge but only one kind of mass.'
        },
        {
          text: 'Which statement about magnetic field lines is correct?',
          options: [
            'They always form closed loops.',
            'They begin on north poles and end on south poles.',
            'They show the direction of the force on a south pole.',
            'They cross where the field is strongest.'
          ],
          answer: 'A',
          scheme: 'There are no separate poles: the lines continue through the magnet.'
        },
        {
          text: 'The north pole of a compass needle points toward the Earth’s geographic North Pole. What kind of magnetic pole is near the geographic North Pole?',
          options: ['no magnetic pole', 'a magnetic north pole', 'a magnetic south pole', 'both kinds of pole'],
          columns: 2,
          answer: 'C',
          scheme: 'Unlike poles attract the north pole of the needle.'
        },
        {
          text: 'A long straight wire is at right angles to the page, with the current into the page. Point P is on the page, directly to the right of the wire. What is the direction of the magnetic field at P?',
          options: ['toward the top of the page', 'toward the bottom of the page', 'toward the wire', 'away from the wire'],
          columns: 2,
          answer: 'B',
          scheme: 'Current into the page: the field lines are clockwise circles, so to the right of the wire they point down the page.'
        },
        {
          text: 'The magnetic field strength at a distance \\(r\\) from a long straight wire is \\(B\\). What is the field strength at a distance \\(2r\\)?',
          options: ['\\(\\dfrac{B}{4}\\)', '\\(\\dfrac{B}{2}\\)', '\\(B\\)', '\\(2B\\)'],
          columns: 2,
          answer: 'B',
          scheme: 'The field of a long straight wire is proportional to \\(\\dfrac{1}{r}\\).'
        },
        {
          text: 'A solenoid is viewed from one end. The current in the turns flows clockwise. Which is correct?',
          options: ['That end is a north pole.', 'There is no pole at that end.', 'It depends on the number of turns.', 'That end is a south pole.'],
          columns: 2,
          answer: 'D',
          scheme: 'Grip rule: fingers clockwise, the thumb points away from the viewer, so the field lines enter this end.'
        }
      ]
    },
    {
      title: 'Structured questions',
      newPage: true,
      items: [
        {
          schemeBreak: true,
          text: 'A small conducting sphere carries a charge of +5.0~nC. Point P is 0.12~m from the center of the sphere.',
          body: [
            {
              part: 'Define electric field strength.',
              marks: 2, lines: 2,
              scheme: ['The force per unit charge (1)', 'On a small positive test charge placed at the point (1)']
            },
            {
              part: 'Calculate the electric field strength at P, and state its direction.',
              marks: 3, lines: 4,
              scheme: ['\\(E = \\dfrac{kQ}{r^{2}} = \\dfrac{(8.99 \\times 10^{9}) \\times (5.0 \\times 10^{-9})}{0.12^{2}}\\) (1)', '= **\\(3.1 \\times 10^{3}\\)~N~C^{-1}** (1)', 'Directed away from the sphere (1)']
            },
            {
              part: 'A dust grain with a charge of \\(-3.2 \\times 10^{-18}\\)~C is at P. Calculate the size of the electric force on the grain, and state its direction.',
              marks: 2, lines: 3,
              scheme: ['\\(F = qE = (3.2 \\times 10^{-18}) \\times (3.12 \\times 10^{3})\\) = **\\(1.0 \\times 10^{-14}\\)~N** (1)', 'Toward the sphere (1). Allow ecf from (b).']
            },
            {
              part: 'Sketch a graph showing how the field strength \\(E\\) varies with the distance \\(r\\) from the center of the sphere, outside the sphere.',
              marks: 2, box: { height: 40 },
              scheme: ['A curve falling with distance, steep at first, approaching zero but not reaching it (1)', 'Inverse square shape: doubling \\(r\\) gives a quarter of \\(E\\) (1)']
            }
          ]
        },
        'break',
        {
          text: 'Diagram (i) shows an isolated negative point charge. Diagram (ii) shows two equal positive point charges.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="150mm" height="56mm" viewBox="0 0 150 56"><circle cx="32" cy="26" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="32" y="27.2" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−</text><circle cx="96" cy="26" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="96" y="27.2" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">+</text><circle cx="124" cy="26" r="2.6" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="124" y="27.2" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">+</text><text x="32" y="54" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">(i)</text><text x="110" y="54" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">(ii)</text></svg>' },
            {
              part: 'Draw, on diagram (i), the electric field lines around the negative charge.',
              marks: 2,
              scheme: ['At least six straight radial lines, evenly spaced, ending on the charge (1)', 'Arrows toward the charge (1)']
            },
            {
              part: 'Draw, on diagram (ii), the electric field pattern of the two positive charges.',
              marks: 3,
              scheme: ['Lines start on each charge, radial close to it, with arrows away from the charges (1)', 'Lines curve away from the region between the charges and none cross (1)', 'No line passes through the midpoint, where the field is zero (1)']
            },
            {
              part: 'State why two field lines can never cross.',
              marks: 1, lines: 2,
              scheme: 'The field has only one direction at each point (1)'
            },
            {
              part: 'Outline how a field-line diagram shows where the field is strongest.',
              marks: 1, lines: 2,
              scheme: 'The field is strongest where the lines are closest together (1)'
            }
          ]
        },
        'break',
        {
          text: 'Point charges of +8.0~nC and +2.0~nC are fixed at points A and B, 0.30~m apart.',
          body: [
            {
              part: 'Show that the electric field strength is zero at a point on AB 0.20~m from A.',
              marks: 3, lines: 4,
              scheme: ['Field of A there: \\(\\dfrac{k \\times (8.0 \\times 10^{-9})}{0.20^{2}}\\) = 1800~N~C^{-1}, away from A (1)', 'Field of B there: \\(\\dfrac{k \\times (2.0 \\times 10^{-9})}{0.10^{2}}\\) = 1800~N~C^{-1}, away from B (1)', 'Equal in size and opposite in direction, so the resultant is zero (1)']
            },
            {
              part: 'Determine the size and direction of the electric field strength at the midpoint M of AB.',
              marks: 3, lines: 5,
              scheme: ['\\(E_{A} = \\dfrac{(8.99 \\times 10^{9}) \\times (8.0 \\times 10^{-9})}{0.15^{2}}\\) = 3200~N~C^{-1} and \\(E_{B}\\) = 800~N~C^{-1} (1)', 'The fields are opposite, so \\(E = 3200 - 800\\) (1)', '= **\\(2.4 \\times 10^{3}\\)~N~C^{-1}**, toward B (1)']
            },
            {
              part: 'A proton is placed at M. Calculate its initial acceleration.',
              marks: 2, lines: 3,
              scheme: ['\\(F = qE = (1.60 \\times 10^{-19}) \\times (2.4 \\times 10^{3}) = 3.8 \\times 10^{-16}\\)~N (1)', '\\(a = \\dfrac{F}{m} = \\dfrac{3.8 \\times 10^{-16}}{1.673 \\times 10^{-27}}\\) = **\\(2.3 \\times 10^{11}\\)~m~s^{-2}**, toward B (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The metal dome of a Van de Graaff generator is a sphere of radius 0.15~m. It carries a charge of +0.30~μC.',
          body: [
            {
              part: 'State where the charge on the dome is found, and explain why.',
              marks: 2, lines: 3,
              scheme: ['On the outer surface, spread evenly (1)', 'The charges repel one another and are free to move, so they get as far apart as they can (1)']
            },
            {
              part: 'Calculate the electric field strength just outside the surface of the dome.',
              marks: 2, lines: 3,
              scheme: ['The dome acts as a point charge at its center: \\(E = \\dfrac{kQ}{r^{2}} = \\dfrac{(8.99 \\times 10^{9}) \\times (3.0 \\times 10^{-7})}{0.15^{2}}\\) (1)', '= **\\(1.2 \\times 10^{5}\\)~N~C^{-1}** (1)']
            },
            {
              part: 'Explain why the electric field strength inside the dome is zero.',
              marks: 2, lines: 4,
              scheme: ['A field inside would push the free electrons in the metal and make them move (1)', 'They move until their new arrangement cancels the field; once nothing moves the field inside is zero (1)']
            },
            {
              part: 'Sketch a graph showing how the electric field strength varies with distance from the center of the dome, from the center to 0.60~m.',
              marks: 2, box: { height: 40 },
              scheme: ['Zero from the center to 0.15~m (1)', 'Jumps to its greatest value at 0.15~m, then falls as \\(\\dfrac{1}{r^{2}}\\), to a sixteenth at 0.60~m (1)']
            }
          ]
        },
        'break',
        {
          text: 'Two large parallel plates are 2.5~cm apart in a vacuum, with a potential difference of 750~V between them.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="112mm" height="46mm" viewBox="0 2 112 46"><rect x="22" y="8" width="64" height="2" fill="#1b1b1b"/><rect x="22" y="40" width="64" height="2" fill="#1b1b1b"/><line x1="14" y1="10" x2="14" y2="40" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="12.9,12.2 14,10 15.1,12.2" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="12.9,37.8 14,40 15.1,37.8" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><text x="12.5" y="26.2" font-size="3.2" text-anchor="end" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">2.5 cm</text><text x="89" y="10.3" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">positive plate</text><text x="89" y="42.3" font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">negative plate</text></svg>' },
            {
              part: 'Draw, on the diagram, the electric field between the plates.',
              marks: 2,
              scheme: ['Straight, parallel, evenly spaced lines from plate to plate, at right angles to the plates (1)', 'Arrows from the positive plate to the negative plate; lines curve outward at the edges (1)']
            },
            {
              part: 'Calculate the electric field strength between the plates.',
              marks: 1, lines: 2,
              scheme: '\\(E = \\dfrac{V}{d} = \\dfrac{750}{0.025}\\) = **\\(3.0 \\times 10^{4}\\)~V~m^{-1}** (1)'
            },
            {
              part: 'An electron is between the plates. Show that the electric force on it is about \\(4.8 \\times 10^{-15}\\)~N.',
              marks: 1, lines: 2,
              scheme: '\\(F = qE = (1.60 \\times 10^{-19}) \\times (3.0 \\times 10^{4}) = 4.8 \\times 10^{-15}\\)~N (1)'
            },
            {
              part: 'Calculate the acceleration of the electron and state its direction.',
              marks: 2, lines: 2,
              scheme: ['\\(a = \\dfrac{F}{m} = \\dfrac{4.8 \\times 10^{-15}}{9.11 \\times 10^{-31}}\\) = **\\(5.3 \\times 10^{15}\\)~m~s^{-2}** (1)', 'Toward the positive plate (1)']
            },
            {
              part: 'The electron is released from rest at the negative plate. Calculate its speed when it reaches the positive plate.',
              marks: 2, lines: 3,
              scheme: ['The acceleration is constant: \\(v^{2} - u^{2} = 2as\\), with \\(u = 0\\) (1)', '\\(v = \\sqrt{2 \\times (5.27 \\times 10^{15}) \\times 0.025}\\) = **\\(1.6 \\times 10^{7}\\)~m~s^{-1}** (1). Allow ecf.']
            }
          ]
        },
        'break',
        {
          text: 'A small charged sphere hangs between two large vertical parallel plates 4.0~cm apart. A student measures the horizontal electric force \\(F\\) on the sphere for different potential differences \\(V\\) between the plates. The graph shows the results.',
          body: [
            {
              figure: 'graph', size: [104, 46],
              x: { min: 0, max: 6, major: 1, minor: 5, label: '*V* / kV', decimals: 0 },
              y: { min: 0, max: 1.6, major: 0.4, minor: 4, label: '*F* / mN', decimals: 1 },
              points: [[1.0, 0.24], [2.0, 0.51], [3.0, 0.74], [4.0, 1.01], [5.0, 1.24]]
            },
            {
              part: 'Show that \\(F = \\dfrac{qV}{d}\\), where \\(q\\) is the charge on the sphere and \\(d\\) the separation of the plates.',
              marks: 2, lines: 2,
              scheme: ['The field between the plates is uniform, \\(E = \\dfrac{V}{d}\\) (1)', '\\(F = qE\\), so \\(F = \\dfrac{qV}{d}\\) (1)']
            },
            {
              part: 'Draw the line of best fit, and determine its gradient.',
              marks: 2, lines: 2,
              scheme: ['A straight line through the origin (1)', 'Gradient about \\(\\dfrac{1.25 \\times 10^{-3}}{5.0 \\times 10^{3}}\\) = **\\(2.5 \\times 10^{-7}\\)~N~V^{-1}** (1). Allow 2.4 to \\(2.6 \\times 10^{-7}\\).']
            },
            {
              part: 'Determine the charge on the sphere.',
              marks: 2, lines: 2,
              scheme: ['Gradient \\(= \\dfrac{q}{d}\\), so \\(q = (2.5 \\times 10^{-7}) \\times 0.040\\) (1)', '= **\\(1.0 \\times 10^{-8}\\)~C** (1). Allow ecf.']
            },
            {
              part: 'The sphere is moved closer to one plate, with \\(V\\) unchanged. State and explain the effect on \\(F\\).',
              marks: 1, lines: 2,
              scheme: 'No change: the field is the same at every point between the plates (1)'
            }
          ]
        },
        'break',
        {
          schemeBreak: true,
          text: 'The diagram shows a bar magnet.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="150mm" height="84mm" viewBox="0 0 150 84"><rect x="55" y="37" width="20" height="10" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><rect x="75" y="37" width="20" height="10" fill="#fff" stroke="#1b1b1b" stroke-width="0.4"/><text x="65" y="43.4" font-size="4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">N</text><text x="85" y="43.4" font-size="4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">S</text></svg>' },
            {
              part: 'Draw, on the diagram, the magnetic field lines around the magnet.',
              marks: 3,
              scheme: ['At least four lines from the north pole curving around to the south pole, symmetric about the axis (1)', 'Arrows from N to S outside the magnet (1)', 'Lines closest together near the poles, none crossing (1)']
            },
            {
              part: 'Magnetic field lines form closed loops, but electric field lines do not. Explain this difference.',
              marks: 2, lines: 4,
              scheme: ['Electric field lines begin on positive charges and end on negative charges (1)', 'There are no separate north or south poles, so magnetic field lines have nowhere to begin or end: they continue through the magnet (1)']
            },
            {
              part: 'A compass needle is a small magnet. Its north pole points toward the Earth’s geographic North Pole. Explain what kind of magnetic pole is found near the geographic North Pole.',
              marks: 2, lines: 3,
              scheme: ['Unlike poles attract, so the north pole of the needle is pulled toward a south pole (1)', 'So it is a magnetic **south** pole (1)']
            }
          ]
        },
        'break',
        {
          text: 'Diagram (i) shows a long straight wire seen end on, carrying a current out of the page. Diagram (ii) shows a cross-section through a solenoid, cut along its axis.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="150mm" height="76mm" viewBox="0 0 150 76"><circle cx="24" cy="35" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="24" cy="35" r="0.7" fill="#1b1b1b"/><circle cx="62" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="60.5" y1="18.5" x2="63.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="60.5" y1="21.5" x2="63.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="62" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="62" cy="50" r="0.7" fill="#1b1b1b"/><circle cx="71" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="69.5" y1="18.5" x2="72.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="69.5" y1="21.5" x2="72.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="71" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="71" cy="50" r="0.7" fill="#1b1b1b"/><circle cx="80" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="78.5" y1="18.5" x2="81.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="78.5" y1="21.5" x2="81.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="80" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="80" cy="50" r="0.7" fill="#1b1b1b"/><circle cx="89" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="87.5" y1="18.5" x2="90.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="87.5" y1="21.5" x2="90.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="89" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="89" cy="50" r="0.7" fill="#1b1b1b"/><circle cx="98" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="96.5" y1="18.5" x2="99.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="96.5" y1="21.5" x2="99.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="98" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="98" cy="50" r="0.7" fill="#1b1b1b"/><circle cx="107" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="105.5" y1="18.5" x2="108.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="105.5" y1="21.5" x2="108.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="107" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="107" cy="50" r="0.7" fill="#1b1b1b"/><circle cx="116" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="114.5" y1="18.5" x2="117.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="114.5" y1="21.5" x2="117.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="116" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="116" cy="50" r="0.7" fill="#1b1b1b"/><circle cx="125" cy="20" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><line x1="123.5" y1="18.5" x2="126.5" y2="21.5" stroke="#1b1b1b" stroke-width="0.35"/><line x1="123.5" y1="21.5" x2="126.5" y2="18.5" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="125" cy="50" r="2.4" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="125" cy="50" r="0.7" fill="#1b1b1b"/><text x="24" y="74" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">(i)</text><text x="93.5" y="74" font-size="3.4" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">(ii)</text></svg>' },
            {
              part: 'Draw, on diagram (i), the magnetic field lines around the wire.',
              marks: 2,
              scheme: ['Concentric circles centered on the wire, further apart further out (1)', 'Arrows counterclockwise (1)']
            },
            {
              part: 'Draw, on diagram (ii), the magnetic field lines inside and around the solenoid.',
              marks: 3,
              scheme: ['Straight, parallel, evenly spaced lines along the axis inside (1)', 'Outside, closed loops from one end around to the other, like a bar magnet (1)', 'Direction from right to left inside the solenoid, by the grip rule (1)']
            },
            {
              part: 'State which end of the solenoid is a north pole.',
              marks: 1, lines: 1,
              scheme: 'The left-hand end, where the field lines leave (1). Allow ecf from (b).'
            },
            {
              part: 'The current in the solenoid is reversed. Describe the effect on the magnetic field of the solenoid.',
              marks: 2, lines: 2,
              scheme: ['The field lines keep the same pattern but point the opposite way, from left to right inside (1)', 'The poles swap: the right-hand end becomes the north pole (1). Allow ecf from (b) and (c).']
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
          text: 'Point charges of +4.0~nC and −4.0~nC are fixed at A and B, 0.10~m apart. Point P is on the perpendicular bisector of AB, 0.12~m from its midpoint M.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="68mm" height="45.9mm" viewBox="0 0 80 54"><line x1="25" y1="44" x2="40" y2="8" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="55" y1="44" x2="40" y2="8" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="40" y1="44" x2="40" y2="8" stroke="#1b1b1b" stroke-width="0.25" stroke-dasharray="1.5 1.2"/><line x1="25" y1="44" x2="55" y2="44" stroke="#1b1b1b" stroke-width="0.25"/><circle cx="40" cy="8" r="0.9" fill="#1b1b1b"/><circle cx="40" cy="44" r="0.6" fill="#1b1b1b"/><circle cx="25" cy="44" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="25" y="45.2" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">+</text><circle cx="55" cy="44" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><text x="55" y="45.2" font-size="3.6" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b">−</text><g font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><text x="40" y="5" text-anchor="middle">P</text><text x="40" y="49" text-anchor="middle">M</text><text x="21" y="45.1" text-anchor="end">A</text><text x="59" y="45.1">B</text><text x="41.5" y="27">0.12 m</text><text x="25" y="52" text-anchor="middle">+4.0 nC</text><text x="55" y="52" text-anchor="middle">−4.0 nC</text></g></svg>' },
            {
              part: 'Determine the size and direction of the electric field strength at P.',
              marks: 4, lines: 5,
              scheme: ['AP = BP = \\(\\sqrt{0.050^{2} + 0.12^{2}}\\) = 0.13~m (1)', 'Each field \\(\\dfrac{(8.99 \\times 10^{9}) \\times (4.0 \\times 10^{-9})}{0.13^{2}}\\) = \\(2.1 \\times 10^{3}\\)~N~C^{-1} (1)', 'The components along PM cancel; those parallel to AB add: \\(E = 2 \\times (2.13 \\times 10^{3}) \\times \\dfrac{0.050}{0.13}\\) (1)', '= **\\(1.6 \\times 10^{3}\\)~N~C^{-1}**, parallel to AB, in the direction from A to B (1)']
            },
            {
              part: 'P is moved along the bisector to a distance \\(y\\) from M, where \\(y\\) is much larger than the separation \\(d\\) of the charges. Show that the field strength at P is then about \\(\\dfrac{kqd}{y^{3}}\\), where \\(q\\) is the size of each charge.',
              marks: 3, lines: 3,
              scheme: ['Each charge is about \\(y\\) from P, so each field is about \\(\\dfrac{kq}{y^{2}}\\) (1)', 'The fraction of each field parallel to AB is \\(\\dfrac{d}{2y}\\) (1)', '\\(E = 2 \\times \\dfrac{kq}{y^{2}} \\times \\dfrac{d}{2y} = \\dfrac{kqd}{y^{3}}\\) (1)']
            },
            {
              part: 'Molecules such as water are neutral, but their positive and negative charges are slightly separated. Suggest why the electric forces between such molecules are much weaker, at the same distance, than the forces between ions.',
              marks: 2, lines: 2,
              scheme: ['The net charge is zero, so the fields of the positive and negative charges almost cancel (1)', 'The field falls as \\(\\dfrac{1}{y^{3}}\\), faster than the \\(\\dfrac{1}{r^{2}}\\) of an ion (1)']
            }
          ]
        },
        'break',
        {
          text: 'A long vertical wire passes through a horizontal table. A compass on the table is 5.0~cm due north of the wire. With no current, the needle points north, along the horizontal component of the Earth’s magnetic field. With a current of 4.0~A upward in the wire, the needle turns through 30°. The magnetic field of the wire is proportional to \\(\\frac{I}{r}\\), where \\(r\\) is the distance from the wire.',
          body: [
            { svg: '<svg xmlns="http://www.w3.org/2000/svg" width="64mm" height="40mm" viewBox="0 0 80 50"><circle cx="36" cy="40" r="2.2" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><circle cx="36" cy="40" r="0.6" fill="#1b1b1b"/><circle cx="36" cy="14" r="6" fill="#fff" stroke="#1b1b1b" stroke-width="0.35"/><polygon points="36,9 37,14 35,14" fill="#1b1b1b"/><polygon points="36,19 37,14 35,14" fill="#fff" stroke="#1b1b1b" stroke-width="0.25"/><line x1="30" y1="20" x2="30" y2="38" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="28.9,22.2 30,20 31.1,22.2" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><polyline points="28.9,35.8 30,38 31.1,35.8" fill="none" stroke="#1b1b1b" stroke-width="0.25"/><line x1="70" y1="20" x2="70" y2="8" stroke="#1b1b1b" stroke-width="0.35"/><polygon points="70,6 71.2,9 68.8,9" fill="#1b1b1b"/><g font-size="3.2" font-family="Arial, Helvetica, sans-serif" fill="#1b1b1b"><text x="28.5" y="30" text-anchor="end">5.0 cm</text><text x="44" y="15">compass</text><text x="40" y="41.2">wire</text><text x="70" y="4.5" text-anchor="middle">north</text><text x="79" y="49" text-anchor="end" font-size="2.7" fill="#444">View from above</text></g></svg>' },
            {
              part: 'Determine whether the needle turns toward the east or the west.',
              marks: 2, lines: 2,
              scheme: ['Seen from above, the current is out of the table, so the field lines are counterclockwise circles (1)', 'Due north of the wire the field of the wire points **west**, so the needle turns toward the west (1)']
            },
            {
              part: 'The compass is moved to 10~cm due north of the wire, with the current unchanged. Determine the angle through which the needle now turns.',
              marks: 3, lines: 3,
              scheme: ['The needle lines up with the resultant of the two fields, which are at right angles: \\(\\tan\\theta = \\dfrac{B_{\\mathrm{wire}}}{B_{\\mathrm{Earth}}}\\) (1)', 'Twice the distance halves \\(B_{\\mathrm{wire}}\\), so \\(\\tan\\theta = \\dfrac{\\tan 30^{\\circ}}{2} = 0.29\\) (1)', '\\(\\theta\\) = **16°** (1)']
            },
            {
              part: 'With the compass still 10~cm from the wire, the current is reversed and increased to 8.0~A. State the new direction of the needle.',
              marks: 2, lines: 2,
              scheme: ['\\(\\frac{I}{r}\\) is the same as at the start, so the needle turns through 30° (1)', 'Toward the east, because the field of the wire is reversed (1)']
            },
            {
              part: 'Suggest why this method gives unreliable results when the compass is very close to the wire.',
              marks: 1, lines: 2,
              scheme: 'The field of the wire then changes greatly across the length of the needle, and \\(\\theta\\) approaches 90°, where \\(\\tan\\theta\\) changes very quickly (1)'
            }
          ]
        }
      ]
    }
  ]
});
