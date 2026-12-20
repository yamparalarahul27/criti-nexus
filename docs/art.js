import { icon } from './icons.js?v=7143d85'
// Small vector screens drawn specifically for this catalogue. No user content enters the markup.
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const rect = (x, y, w, h, r, c) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path = (d, c) => `<path d="${d}" fill="${c}"/>`
const t = (x, y, s, label, c = 'currentColor', weight = 600, align = 'start') =>
  `<text x="${x}" y="${y}" font-size="${s}" font-weight="${weight}" text-anchor="${align}" fill="${c}">${label}</text>`
const mid = (y, s, label, c, w) => t(100, y, s, label, c, w, 'middle')
const pill = (y, label, c = '#161618', ink = 'white') =>
  rect(14, y, 172, 26, 13, c) + mid(y + 17, 8.2, label, ink)
const black = '#12121b',
  white = '#fff'
const screens = [
  [
    '#17122e',
    white,
    () =>
      mid(40, 11, 'Orbit') +
      repeat(
        17,
        (i) =>
          `<ellipse cx="100" cy="123" rx="73" ry="33" stroke="hsl(${170 + i * 7} 95% 76%)" stroke-width="2.6" fill="none" transform="rotate(${i * 9} 100 123)"/>`,
      ) +
      dot(142, 77, 8, '#eeff91') +
      mid(225, 18, 'Your first wallet.') +
      mid(240, 7.5, 'Choose how you want to sign up.', '#c9c4db', 400) +
      pill(260, 'Continue with email', '#bdacff', black) +
      pill(291, 'Continue with Google', white, black) +
      pill(322, 'Connect a wallet', '#382e52'),
  ],
  [
    '#fafffe',
    '#103831',
    () =>
      t(14, 41, 12, 'coast.') +
      t(14, 77, 23, 'Find your') +
      t(14, 102, 23, 'quiet place.') +
      rect(13, 122, 174, 178, 13, '#aedfdc') +
      dot(127, 170, 25, '#fffbc2') +
      path('M13 223L13 188L40 163L102 223Z', '#548879') +
      path('M54 225L150 192L187 182V229Z', '#206150') +
      path('M13 222H187V267H13Z', '#48b9b5') +
      path('M13 251 Q84 261 187 230V286Q187 300 174 300H26Q13 300 13 287Z', '#f4dfbd') +
      t(23, 281, 12, 'Isola Verde') +
      t(23, 291, 6, 'South coast   ·   4 nights') +
      pill(323, 'Explore trips', '#113f39'),
  ],
  [
    '#edfbda',
    '#123c22',
    () =>
      t(16, 42, 14, 'dew') +
      repeat(
        8,
        (i) =>
          `<ellipse cx="100" cy="95" rx="17" ry="33" transform="rotate(${i * 45} 100 118)" fill="#3ba15a"/>`,
      ) +
      dot(100, 118, 17, '#d4f586') +
      t(15, 203, 19, 'Welcome back') +
      t(15, 220, 8, 'Sign in to your wallet with email.', undefined, 400) +
      t(15, 254, 8, 'Email address') +
      rect(14, 262, 172, 30, 6, white) +
      t(25, 281, 8, 'you@example.com', '#587067', 400) +
      pill(320, 'Continue', '#13452c'),
  ],
  [
    '#20211f',
    white,
    () =>
      t(14, 40, 11, 'Rill   /   Today') +
      t(14, 78, 23, 'Good run.') +
      repeat(
        54,
        (i) =>
          `<path d="M100 100v14" stroke="${i < 43 ? '#dcf55f' : '#55564a'}" stroke-width="5" transform="rotate(${i * 6 - 159} 100 177)"/>`,
      ) +
      mid(180, 22, '6.42 km') +
      mid(194, 8, 'of 8 km', '#e0f2a7') +
      rect(14, 266, 172, 41, 9, '#333531') +
      t(26, 282, 7, 'TIME') +
      t(26, 297, 12, '36:18') +
      t(107, 282, 7, 'PACE') +
      t(107, 297, 12, '5:39') +
      pill(320, 'View activity', '#dcf55f', black),
  ],
  [
    '#312473',
    white,
    () =>
      mid(44, 10, 'Folio') +
      repeat(
        10,
        (i) =>
          `<g transform="rotate(${i * 8 - 34} 100 127)">${rect(58 + i * 2, 69 + i * 2, 84 - i * 4, 115 - i * 4, 22, `hsl(${249 + i * 2} 90% ${44 + i * 4}%)`)}</g>`,
      ) +
      dot(100, 119, 10, white) +
      rect(97, 118, 6, 22, 3, white) +
      mid(224, 17, 'Use a passkey') +
      mid(245, 8, 'A safer way into your wallet.', undefined, 400) +
      pill(290, 'Set up passkey', white, black) +
      mid(341, 8, 'Maybe later'),
  ],
  [
    '#291914',
    '#fff2e1',
    () =>
      mid(38, 8, 'Now playing') +
      rect(16, 57, 168, 168, 6, '#fc6327') +
      repeat(
        10,
        (i) =>
          `<ellipse cx="100" cy="${93 + i * 10}" rx="${66 - Math.abs(i - 5) * 6}" ry="19" fill="${i % 2 ? '#fa6e38' : '#32180d'}" transform="rotate(-18 100 140)"/>`,
      ) +
      t(16, 252, 15, 'Slow motion') +
      t(16, 266, 8, 'Mira Lane', undefined, 400) +
      rect(16, 287, 168, 2, 1, '#795b4a') +
      rect(16, 287, 70, 2, 1, white) +
      dot(86, 288, 3, white) +
      icon('skip-back', 15, 52, 316) +
      icon('pause', 22, 89, 312) +
      icon('skip-forward', 15, 133, 316),
  ],
  [
    '#fff',
    black,
    () =>
      mid(40, 11, 'Pillar') +
      mid(86, 18, 'Set a PIN') +
      mid(107, 8, 'Secure this wallet on your device.', undefined, 400) +
      repeat(4, (i) => dot(64 + i * 24, 143, 6, i < 2 ? '#1954e9' : '#dfe5f5')) +
      icon('backspace', 16, 147, 314) +
      repeat(12, (i) =>
        t(
          45 + (i % 3) * 55,
          203 + Math.floor(i / 3) * 41,
          15,
          [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, ''][i],
          black,
          500,
          'middle',
        ),
      ),
  ],
  [
    '#fff7ef',
    black,
    () =>
      t(15, 57, 20, 'Checkout') +
      rect(15, 77, 170, 107, 8, '#ecdacb') +
      path('M62 116H138L145 167H55Z', '#e05b3d') +
      `<path d="M83 125v-13a17 17 0 0 1 34 0v13" fill="none" stroke="#9e3727" stroke-width="5"/>` +
      t(16, 207, 12, 'Market tote') +
      t(16, 222, 8, 'Clay   /   One size') +
      t(16, 262, 9, 'Shipping') +
      t(149, 262, 9, 'Free') +
      t(16, 288, 12, 'Total') +
      t(146, 288, 12, '$42') +
      pill(318, 'Pay now'),
  ],
  [
    '#0b3437',
    white,
    () =>
      t(16, 44, 13, 'Keel') +
      t(16, 89, 20, 'Keep your') +
      t(16, 112, 20, 'wallet safe.') +
      repeat(
        4,
        (i) =>
          `<g transform="translate(0,${i * 25})">${path('M20 178L98 139L180 173L100 214Z', ['#89fbcf', '#44c7a5', '#1c9e91', '#0c776c'][i])}</g>`,
      ) +
      pill(319, 'Back up wallet', '#b7ffdb', black),
  ],
  [
    '#ffdfef',
    '#352047',
    () =>
      t(15, 52, 18, 'Small steps') +
      t(15, 69, 9, 'Choose a daily habit.') +
      repeat(
        4,
        (i) =>
          rect(13, 96 + i * 47, 174, 38, 10, i === 1 ? '#532858' : white) +
          t(
            25,
            119 + i * 47,
            10,
            ['Read more', 'Walk outside', 'Write a page', 'Stretch'][i],
            i === 1 ? white : black,
          ) +
          dot(166, 115 + i * 47, 6, i === 1 ? '#fbe981' : '#eee4ed'),
      ) +
      pill(321, 'Set my goal', '#532858'),
  ],
  [
    '#ffefa1',
    black,
    () =>
      mid(42, 13, 'Onda') +
      repeat(
        9,
        (i) =>
          `<path d="M20 ${97 + i * 10} Q60 ${48 + i * 10} 100 ${97 + i * 10} T180 ${97 + i * 10}" stroke="#1859d5" stroke-width="6" fill="none"/>`,
      ) +
      mid(245, 17, 'Money in motion') +
      pill(289, 'Create a wallet') +
      mid(340, 8, 'I have an account'),
  ],
  [
    '#142239',
    white,
    () =>
      mid(48, 10, 'Lune') +
      dot(95, 133, 55, '#ffd9a1') +
      dot(118, 115, 48, '#142239') +
      icon('sparkle', 15, 84, 135) +
      icon('sparkle', 10, 119, 108) +
      mid(230, 11, 'Sleep timer') +
      mid(270, 31, '30:00') +
      pill(319, 'Start timer', '#bcd9fa', black),
  ],
]
export function screen(id) {
  const [bg, ink, draw] = screens[id]
  return `<svg viewBox="0 0 200 376" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" color="${ink}" font-family="Helvetica Neue,Arial,sans-serif">${rect(0, 0, 200, 376, 0, bg)}${t(14, 15, 7, '9:41')}${rect(164, 10, 7, 5, 1, ink)}${rect(174, 10, 11, 5, 1, ink)}${draw()}${rect(72, 366, 56, 2.5, 2, ink)}</svg>`
}
