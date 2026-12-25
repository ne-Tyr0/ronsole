// Story: what happens on each night, in order. The words themselves are in js/lang/, under the names used here.
(() => {
  const R = window.RF,
    D = (R.story = {});
  // Seasons open by the visitor's own date. Set ready:true when a season's game exists.
  D.SEASONS = [
    {
      id: 'pasko',
      name: 'season.pasko',
      from: [9, 1],
      to: [1, 20],
      ready: true,
      sub: 'season.pasko.sub',
    },
    {
      id: 'puso',
      name: 'season.puso',
      from: [2, 1],
      to: [2, 28],
      ready: false,
      sub: 'season.puso.sub',
    },
    {
      id: 'init',
      name: 'season.init',
      from: [4, 1],
      to: [5, 31],
      ready: false,
      sub: 'season.init.sub',
    },
    {
      id: 'ulan',
      name: 'season.ulan',
      from: [7, 1],
      to: [8, 31],
      ready: false,
      sub: 'season.ulan.sub',
    },
    {
      id: 'lagim',
      name: 'season.lagim',
      from: [10, 20],
      to: [11, 2],
      ready: false,
      sub: 'season.lagim.sub',
    },
  ];
  // words with a card (word.<id>), in the order the story meets them. The pictures are A.WORD in art.js.
  D.WORDS = [
    'barkada',
    'parol',
    'puto',
    'aling',
    'videoke',
    'brownout',
    'ninong',
    'spaghetti',
    'sarisari',
    'jeepney',
    'perya',
  ];

  const A = 'Andoy',
    J = 'Jepoy',
    T = 'Tonyang',
    K = 'Bok',
    N = 'Aling Nena',
    U = 'Buchoy',
    E = 'Nene';
  D.NIGHTS = [
    null,
    {
      t: 'n1.title',
      task: 'ilaw',
      game: 'untangle',
      goal: 'n1.goal',
      intro: [
        ['', 'n1.intro.1'],
        ['', 'n1.intro.2'],
        [A, 'n1.intro.3'],
        [A, 'n1.intro.4', ['n1.intro.4.a', 'n1.intro.4.b']],
        [A, 'n1.intro.5'],
      ],
      pre: [[A, 'n1.pre.1']],
      post: [
        [A, 'n1.post.1'],
        [A, 'n1.post.2'],
        ['', 'n1.post.3'],
      ],
    },
    {
      t: 'n2.title',
      task: 'bintana',
      game: 'parol',
      goal: 'n2.goal',
      intro: [
        [A, 'n2.intro.1'],
        [A, 'n2.intro.2'],
      ],
      pre: [[A, 'n2.pre.1']],
      post: [
        [A, 'n2.post.1'],
        [A, 'n2.post.2'],
      ],
    },
    {
      t: 'n3.title',
      task: 'stall',
      game: 'puto',
      goal: 'n3.goal',
      intro: [
        [A, 'n3.intro.1'],
        [A, 'n3.intro.2'],
      ],
      pre: [[N, 'n3.pre.1']],
      post: [
        [N, 'n3.post.1'],
        [A, 'n3.post.2'],
        [N, 'n3.post.3', 0, 0],
        [A, 'n3.post.4', 0, 0.1],
      ],
    },
    {
      t: 'n4.title',
      task: 'tv',
      game: 'videoke',
      goal: 'n4.goal',
      intro: [
        [J, 'n4.intro.1'],
        [T, 'n4.intro.2'],
        [A, 'n4.intro.3', 0, -0.3],
        [K, 'n4.intro.4'],
      ],
      pre: [[A, 'n4.pre.1']],
      post: [
        [J, 'n4.post.1'],
        [T, 'n4.post.2'],
        [A, 'n4.post.3', 0, 0.8],
      ],
    },
    {
      t: 'n5.title',
      task: '',
      game: 'brown',
      dark: 1,
      goal: 'n5.goal',
      intro: [
        ['', 'n5.intro.1'],
        [A, 'n5.intro.2'],
        [A, 'n5.intro.3'],
      ],
      post: [
        [A, 'n5.post.1'],
        [A, 'n5.post.2'],
        ['', 'n5.post.3'],
      ],
    },
    {
      t: 'n6.title',
      task: 'mesita',
      game: 'balot',
      goal: 'n6.goal',
      intro: [
        [U, 'n6.intro.1'],
        [A, 'n6.intro.2'],
      ],
      pre: [[A, 'n6.pre.1']],
      post: [
        [U, 'n6.post.1'],
        [E, 'n6.post.2'],
        [A, 'n6.post.3', 0, -0.2],
      ],
    },
    {
      t: 'n7.title',
      task: 'kalan',
      game: 'sangkap',
      goal: 'n7.goal',
      intro: [
        [A, 'n7.intro.1'],
        [A, 'n7.intro.2', 0, -0.4],
        [A, 'n7.intro.3'],
      ],
      pre: [[A, 'n7.pre.1']],
      post: [
        [T, 'n7.post.1', 0, 0.2],
        [K, 'n7.post.2'],
        [A, 'n7.post.3'],
      ],
    },
    {
      t: 'n8.title',
      task: 'kahon',
      game: 'kahon',
      goal: 'n8.goal',
      intro: [
        [A, 'n8.intro.1'],
        [A, 'n8.intro.2'],
      ],
      pre: [[A, 'n8.pre.1']],
      post: [
        [A, 'n8.post.1'],
        [A, 'n8.post.2'],
        ['', 'n8.post.3'],
      ],
    },
    {
      t: 'n9.title',
      task: 'tree',
      game: 'star',
      goal: 'n9.goal',
      intro: [
        [J, 'n9.intro.1'],
        [T, 'n9.intro.2'],
        [A, 'n9.intro.3'],
      ],
      pre: [[A, 'n9.pre.1']],
    },
  ];

  // What the player can ask. Answer 0 is always the one that gets close to the truth.
  D.ASK = {
    3: [
      'Andoy',
      'n3.ask',
      ['n3.ask.a', 'n3.ask.b'],
      [
        ['Andoy', 'n3.reply.a', 0, -0.1],
        ['Andoy', 'n3.reply.b', 0, 1],
      ],
    ],
    4: [
      'Andoy',
      'n4.ask',
      ['n4.ask.a', 'n4.ask.b'],
      [
        ['Andoy', 'n4.reply.a', 0, -0.2],
        ['Andoy', 'n4.reply.b', 0, 1],
      ],
    ],
    6: [
      'Andoy',
      'n6.ask',
      ['n6.ask.a', 'n6.ask.b'],
      [
        ['Andoy', 'n6.reply.a', 0, 0],
        ['Andoy', 'n6.reply.b', 0, 0.1],
      ],
    ],
    8: [
      'Andoy',
      'n8.ask',
      ['n8.ask.a', 'n8.ask.b'],
      [
        ['Andoy', 'n8.reply.a', 0, 0.95],
        ['Andoy', 'n8.reply.b', 0, 0.8],
      ],
    ],
  };
  // After each task: ornament earned, one line, its color
  D.RES = {
    1: [1, 'n1.result', 0],
    2: [0, 'n2.result', 2],
    3: [3, 'n3.result', 0],
    4: [4, 'n4.result', 5],
    5: [5, 'n5.result', 1],
    6: [6, 'n6.result', 0],
    7: [7, 'n7.result', 2],
    8: [8, 'n8.result', 1],
  };

  // Nine quiet clues, one a night. at = the thing to tap. The montage at the end checks which ones were noticed.
  D.CLUES = [
    null,
    {
      at: 'porch',
      t: 'n1.clue',
    },
    {
      at: 'pader',
      t: 'n2.clue',
    },
    {
      at: 'mesa',
      t: 'n3.clue',
    },
    {
      at: 'songbook',
      t: 'n4.clue',
    },
    {
      at: 'phone',
      t: 'n5.clue',
    },
    {
      at: 'regalo',
      t: 'n6.clue',
    },
    { at: 'mesa', t: 'n7.clue' },
    {
      at: 'paso',
      t: 'n8.clue',
    },
    {
      at: 'kalendaryo',
      t: 'n9.clue',
    },
  ];

  // Things in the house. x is where it is, l are its lines: [from night, line, to night]. Each is read once.
  // Eight pieces of a torn photo. One more turns up each night, and the ones you missed stay where they are.
  // floor: Muning can sit next to it, and often does.
  D.BITS = [
    { id: 'bit1', x: 832, y: 582, floor: 1, r: 0.3 },
    { id: 'bit2', x: 350, y: 566, r: -0.4 },
    { id: 'bit3', x: 1622, y: 580, floor: 1, r: 0.2 },
    { id: 'bit4', x: 1262, y: 578, floor: 1, r: -0.25 },
    { id: 'bit5', x: 1862, y: 578, floor: 1, r: 0.5 },
    { id: 'bit6', x: 1318, y: 216, r: -0.2 },
    { id: 'bit7', x: 214, y: 254, r: 0.35 },
    { id: 'bit8', x: 2300, y: 200, r: -0.3 },
  ];
  D.LAST = ['trike', 'glint', 'knock', 'hum', 'off', 'paper', 'latch', 'meow'];

  D.SPOTS = [
    {
      id: 'tindahan',
      x: 120,
      y: 420,
      l: [
        [1, 'spot.tindahan.1', 9],
        [1, 'spot.tindahan.2', 2],
        [3, 'spot.tindahan.3', 9],
        [6, 'spot.tindahan.4', 9],
      ],
    },
    {
      id: 'stall',
      x: 292,
      y: 470,
      need: 3,
      l: [
        [3, 'spot.stall.1', 9],
        [5, 'spot.stall.2', 9],
        [7, 'spot.stall.3', 9],
      ],
    },
    {
      id: 'paso',
      x: 440,
      y: 490,
      l: [
        [1, 'spot.paso.1', 9],
        [3, 'spot.paso.2', 9],
        [6, 'spot.paso.3', 9],
      ],
    },
    {
      id: 'porch',
      x: 462,
      y: 270,
      l: [
        [1, 'spot.porch.1', 9],
        [2, 'spot.porch.2', 9],
        [4, 'spot.porch.3', 9],
        [7, 'spot.porch.4', 9],
      ],
    },
    {
      id: 'pinto',
      x: 620,
      y: 420,
      l: [
        [1, 'spot.pinto.1', 9],
        [2, 'spot.pinto.2', 9],
        [4, 'spot.pinto.3', 9],
        [7, 'spot.pinto.4', 9],
      ],
    },
    {
      id: 'bintana',
      x: 806,
      y: 250,
      l: [
        [1, 'spot.bintana.1', 9],
        [2, 'spot.bintana.2', 9],
        [3, 'spot.bintana.3', 9],
        [6, 'spot.bintana.4', 9],
      ],
    },
    {
      id: 'sofa',
      x: 770,
      y: 466,
      l: [
        [1, 'spot.sofa.1', 9],
        [2, 'spot.sofa.2', 9],
        [5, 'spot.sofa.3', 9],
        [8, 'spot.sofa.4', 9],
      ],
    },
    {
      id: 'pader',
      x: 930,
      y: 300,
      l: [
        [1, 'spot.pader.1', 9],
        [5, 'spot.pader.2', 9],
      ],
    },
    {
      id: 'tree',
      x: 985,
      y: 400,
      l: [
        [1, 'spot.tree.1', 1],
        [2, 'spot.tree.2', 9],
        [5, 'spot.tree.3', 9],
        [7, 'spot.tree.4', 9],
      ],
    },
    {
      id: 'kalendaryo',
      x: 1065,
      y: 188,
      l: [
        [1, 'spot.kalendaryo.1', 9],
        [4, 'spot.kalendaryo.2', 9],
        [7, 'spot.kalendaryo.3', 9],
      ],
    },
    {
      id: 'tv',
      x: 1186,
      y: 380,
      l: [
        [1, 'spot.tv.1', 9],
        [2, 'spot.tv.2', 9],
        [4, 'spot.tv.3', 9],
        [7, 'spot.tv.4', 9],
      ],
    },
    {
      id: 'songbook',
      x: 1118,
      y: 540,
      need: 4,
      l: [
        [4, 'spot.songbook.1', 9],
        [6, 'spot.songbook.2', 9],
      ],
    },
    {
      id: 'litrato',
      x: 1140,
      y: 232,
      l: [
        [1, 'spot.litrato.1', 9],
        [4, 'spot.litrato.2', 9],
        [7, 'spot.litrato.3', 9],
      ],
    },
    {
      id: 'ref',
      x: 1318,
      y: 300,
      l: [
        [1, 'spot.ref.1', 9],
        [2, 'spot.ref.2', 9],
        [5, 'spot.ref.3', 9],
        [7, 'spot.ref.4', 9],
      ],
    },
    {
      id: 'mesa',
      x: 1516,
      y: 440,
      l: [
        [1, 'spot.mesa.1', 9],
        [3, 'spot.mesa.2', 9],
      ],
    },
    {
      id: 'kutsara',
      x: 1452,
      y: 220,
      l: [
        [1, 'spot.kutsara.1', 9],
        [4, 'spot.kutsara.2', 9],
      ],
    },
    {
      id: 'kalan',
      x: 1742,
      y: 360,
      l: [
        [1, 'spot.kalan.1', 9],
        [3, 'spot.kalan.2', 9],
        [7, 'spot.kalan.3', 9],
      ],
    },
    {
      id: 'kama',
      x: 1960,
      y: 470,
      l: [
        [1, 'spot.kama.1', 9],
        [4, 'spot.kama.2', 9],
        [7, 'spot.kama.3', 9],
      ],
    },
    {
      id: 'phone',
      x: 2166,
      y: 424,
      l: [
        [1, 'spot.phone.1', 9],
        [2, 'spot.phone.2', 9],
        [4, 'spot.phone.3', 9],
        [7, 'spot.phone.4', 9],
      ],
    },
    {
      id: 'kahon',
      x: 2070,
      y: 560,
      l: [
        [1, 'spot.kahon.1', 7],
        [4, 'spot.kahon.2', 7],
        [9, 'spot.kahon.3', 9],
      ],
    },
    {
      id: 'aparador',
      x: 2318,
      y: 360,
      l: [
        [1, 'spot.aparador.1', 9],
        [3, 'spot.aparador.2', 9],
        [6, 'spot.aparador.3', 9],
      ],
    },
    {
      id: 'muning',
      x: 0,
      y: 550,
      cat: 1,
      l: [
        [1, 'spot.muning.1', 9],
        [2, 'spot.muning.2', 9],
        [7, 'spot.muning.3', 9],
        [1, 'spot.muning.4', 9],
        [3, 'spot.muning.5', 9],
        [5, 'spot.muning.6', 9],
      ],
    },
  ];
  D.FIND = [
    { id: 'posporo', x: 1708, y: 372, t: 'find.posporo' },
    { id: 'kandila', x: 1290, y: 214, t: 'find.kandila' },
    { id: 'baterya', x: 2190, y: 428, t: 'find.baterya' },
    {
      id: 'radyo',
      x: 812,
      y: 486,
      t: 'find.radyo',
    },
  ];
  D.BOX = [
    { id: 'tiket', t: 'box.tiket' },
    { id: 'hoodie', t: 'box.hoodie' },
    {
      id: 'earphones',
      t: 'box.earphones',
    },
    {
      id: 'laruan',
      t: 'box.laruan',
    },
    { id: 'mug', t: 'box.mug' },
    { id: 'sulat', t: 'box.sulat' },
    {
      id: 'susi',
      t: 'box.susi',
    },
  ];
  D.LYR = [
    [0, 'song.1'],
    [16, 'song.2'],
    [32, 'song.3', 1],
    [48, 'song.4'],
    [64, 'song.5'],
  ];

  // The montage: what each happy night really was. The functions use what this player actually did.
  D.TRUTH = [
    () => 'n1.truth',
    () => {
      const c = ((R.S.parol && R.S.parol.c) || R.art.DEF).slice(0, 10),
        n = {};
      c.forEach(k => (n[k] = (n[k] || 0) + 1));
      const top = Object.keys(n)
        .sort((a, b) => n[b] - n[a])
        .slice(0, 2)
        .map(k => R.L(R.art.PNAME[k]));
      return top.length > 1
        ? R.L('n2.truth', { a: top[0], b: top[1].toLowerCase() })
        : R.L('n2.truth.one', { a: top[0] });
    },
    () => 'n3.truth',
    () => 'n4.truth',
    () => 'n5.truth',
    () => 'n6.truth',
    () => 'n7.truth',
    () => {
      const n = Object.values(R.S.keep).filter(v => v === 0).length;
      return n ? R.L('n8.truth', { n }) : 'n8.truth.none';
    },
    () => 'n9.truth',
  ];
  D.GREET = ['greet.1', 'greet.2', 'greet.3', 'greet.4', 'greet.5', 'greet.6', 'greet.7', 'greet.8'];
})();
