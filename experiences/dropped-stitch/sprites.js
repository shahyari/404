/**
 * Everything knitted into the sweater, one character per stitch. Dots are
 * see-through; the other characters are yarn colors from YARN.
 *
 * Marchers face left, the way they walk. `legs` are the frames of their walk,
 * drawn directly under `body`.
 */

export const YARN = {
  W: [238, 238, 234], // snow
  w: [166, 190, 218], // snow in front of something white
  L: [214, 217, 218], // snow on the ground
  V: [15, 92, 57], // the sweater
  G: [112, 196, 98],
  R: [186, 22, 28],
  r: [118, 14, 22],
  Y: [222, 158, 36],
  K: [34, 28, 27],
  S: [150, 160, 168],
  s: [92, 100, 110],
  B: [44, 104, 190],
  b: [120, 184, 228],
  P: [112, 62, 160],
  O: [226, 122, 40],
  o: [158, 74, 26],
  T: [218, 190, 146],
  C: [206, 148, 84], // cookie dough
  D: [92, 50, 26], // chocolate
  N: [236, 150, 164],
};

const art = (text) => text.trim().split('\n').map((line) => line.trim());

/** A computer mouse, with ears. Its tail ends in a USB plug. */
const mouse = {
  body: art(`
    ..NN..NN...............
    ..NNSSNNSS.............
    .SSSSsSSSSSS...........
    SSKSSsSSSSSSS..........
    SSSSRsSSSSSSSK......YWW
    NSSSssSSSSSSS.KK..KKYWW
    .WWWWWWWWWWW....KK.....
  `),
  legs: [art(`
    ..N..N...N.............
  `), art(`
    ...N...N..N............
  `)],
};

/** A CAT-5 cat: the tail is a network cable. */
const cat = {
  body: art(`
    ......................YWYWY
    .O.....O..............WWWWW
    .OO...OO..............WWWWW
    .ONOOONO...............WWW.
    .OOOOOOO................B..
    OOOOOOOOO...............B..
    OOKOOOKOO...............BB.
    OOKOOOKOO................B.
    OWWWNWWWO..OOOOOOOOO.....B.
    .WWKWKWW.OOOoOOoOOoOOO..BB.
    ..WWWWWOOOOOoOOoOOoOOOOBB..
    .BBBBBBBOOOOoOOoOOoOOOBB...
    ..BBBBBOOOOOOOOOOOOOOO.....
    ...BB.OOOOOOWWWWWOOOOO.....
    ...BB.OOOOWWWWWWWWOOOO.....
  `),
  legs: [art(`
    ......OO.OO......OO.OO.....
    .....OO...OO....OO...OO....
    ....oo....oo...oo....oo....
  `), art(`
    .......OOOO.......OOOO.....
    .......OOOO.......OOOO.....
    ......oooo.......oooo......
  `)],
};

/** A software bug. */
const bug = {
  body: art(`
    K..K..........
    .K..K.RRRRR...
    .KKKKRRRKRRR..
    KWKWKRKRRRRRR.
    KKKKKRRRRKRRR.
    KKKKKRRKRRRRR.
    .KKKKKKKKKKKK.
  `),
  legs: [art(`
    ...K..K...K...
    ..K...K....K..
  `), art(`
    ....K...K..K..
    ....K..K...K..
  `)],
};

/** An old CRT in a Santa hat, off to deliver backups. */
const computer = {
  body: art(`
    ........RRRRR.......
    ......RRRRRRRR......
    .....RRRRRRRRRRWW...
    ....RRRRRRRRR..WW...
    ...WWWWWWWWWWW......
    .TTTTTTTTTTTTTTTTT..
    TTKKKKKKKKKKKKKKTTo.
    TKKKKKKKKKKKKKKKKToo
    TKKGGKKKKKGGKKKKKToo
    TKKGGKKKKKGGKKKKKToo
    TKKKKKKKKKKKKKKKKToo
    TKGKKKKKKKKKGKKKKToo
    TKKGGGGGGGGGKKKKKToo
    TKKKKKKKKKKKKKKKKToo
    TTKKKKKKKKKKKKKKTTo.
    .TTTTTTTTTTTTGTRTT..
    ....BBBBBBBBBB......
    ...WBWBWBWBWBWB.....
    ...BBBBBBBBBBBBNNKKK
    ....RRRRRRRRRR......
  `),
  legs: [art(`
    ....SS......SS......
    ...SS........SS.....
    .KKKK......KKKK.....
  `), art(`
    ......SS..SS........
    ......SS..SS........
    ....KKKKKKKK........
  `)],
};

/** A floppy disk on a sled. */
const sled = {
  body: art(`
    ......BBBSSSSSSBBB...
    ......BBBSSSKKSBBBB..
    ......BBBSSSKKSBBBB..
    ......BBBSSSSSSBBBB..
    ......BBBBBBBBBBBBB..
    ......BWWWWWWWWWWWB..
    ......BWRRRRRRRRRWB..
    ......BWWWWWWWWWWWB..
    ......BWRRRRRRWWWWB..
    .KK...BWWWWWWWWWWWB..
    KKoooooooooooooooooo.
    .Y...oo.......oo.....
    ..Y..YY.......YY.....
    ...YYYYYYYYYYYYYYYYYY
  `),
};

/** An internet cookie, already bitten by a tracker. */
const cookie = {
  body: art(`
    ....CCCCC.C...
    ..CCCDDC......
    .CDDCDDC...C..
    .CDDCCCC......
    CCCCCCCCCCC.C.
    CWKCCCWKCCCCC.
    CKKCCCKKCCDDC.
    CCCCCCCCCCDDC.
    CCKCCCKCCCCCC.
    .CCKKKCCDDCC..
    .CCCCCCCDDCC..
    ..CDDCCCCCC...
    ....CCCCC.....
  `),
  legs: [art(`
    ....D...D.....
    ..RRR.RRR.....
  `), art(`
    .....D.D......
    ...RRRRR......
  `)],
};

/** Snail mail: the shell is an @. */
const snail = {
  body: art(`
    ..............PPPPPPP....
    ............PPPPPPPPPPP..
    ...........PPPPWWWWWPPPP.
    ...........PPPWPPPPPWPPP.
    .W...W....PPPWPPWWWPPWPPP
    .K...K....PPPWPWPPWPPWPPP
    ..T.T.....PPPWPWPPWPPWPPP
    ..T.T.....PPPWPPWWWWWPPPP
    .TTTTT....PPPWPPPPPPPPPPP
    TTTTTTT....PPPWPPPPWPPPP.
    TTTTTTT....PPPPWWWWPPPPP.
    TKTTTTTT....PPPPPPPPPPP..
    .TKKTTTTTTTTTTPPPPPPPTT..
    ..TTTTTTTTTTTTTTTTTTTTTTT
  `),
  legs: [art(`
    ...TTT.TTTT.TTTT.TTTT.TTT
  `), art(`
    ...TTTTT.TTTT.TTTT.TTTT.T
  `)],
};

/** A web crawler, hanging from its own thread. */
const crawler = {
  thread: 7, // column the thread is tied to
  body: art(`
    .......W.......
    .P...P.P.P...P.
    P.P.P.PPP.P.P.P
    P..P.PPPPP.P..P
    ..P.PPPPPPP.P..
    .P.PPWWPWWPP.P.
    P..PPKWPKWPP..P
    P.PPPPPPPPPPP.P
    .P..PPKKKPP..P.
    .P.P.PPPPP.P.P.
    ..P.........P..
  `),
};

/**
 * The parades, taken in turn. `gap` is the space in front of each marcher.
 * `bob` moves one up and down.
 */
export const PARADES = [
  [
    { ...mouse, gap: 6 },
    { ...cat, gap: 9 },
  ],
  [
    { ...bug, gap: 5 },
    { ...bug, gap: 4 },
    { ...computer, gap: 9 },
    { ...sled, gap: 0 },
  ],
  [
    { ...cookie, gap: 5 },
    { ...crawler, gap: 6, bob: 3 },
    { ...snail, gap: 5 },
  ],
];

/** The star on the tree is a wildcard. */
export const STAR = art(`
  ....Y....
  .Y..Y..Y.
  ..Y.Y.Y..
  ...YYY...
  YYYYYYYYY
  ...YYY...
  ..Y.Y.Y..
  .Y..Y..Y.
  ....Y....
`);

/** Small pictures for the patterned stripes. X takes the stripe's color. */
export const MOTIFS = [
  art(`
    X......
    XX.....
    XXX....
    XXXX...
    XXXXX..
    XXX....
    X.XX...
  `),
  art(`
    XXXXXXXXX
    XX.....XX
    X.X...X.X
    X..X.X..X
    X...X...X
    X.......X
    XXXXXXXXX
  `),
  art(`
    ..XXXXX..
    .X.....X.
    X..XXX..X
    ..X...X..
    ....X....
    ...XXX...
    ....X....
  `),
  art(`
    ...........
    ..X...X.X..
    .X....X..X.
    X....X....X
    .X..X....X.
    ..X.X...X..
    ...........
  `),
  art(`
    ...X...
    .X.X.X.
    X..X..X
    X..X..X
    X.....X
    .X...X.
    ..XXX..
  `),
];

export const BITS = {
  0: art(`
    XXX
    X.X
    X.X
    X.X
    XXX
  `),
  1: art(`
    .X.
    XX.
    .X.
    .X.
    XXX
  `),
};
