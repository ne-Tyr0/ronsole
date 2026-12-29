/* js/core.js */
/* core.js — constants, math helpers, shared palette.
 * Every module hangs off a single global so the game runs from file:// with no
 * module loader and so the headless test harness can eval the same files. */
(function (global) {
  'use strict';

  var C = {
    /* ---- the clock -------------------------------------------------------
     * DT is the physics sub-step and everything below is tuned against it.
     * TICK is the unit the game actually advances in: one tick is SUBSTEPS
     * sub-steps, and nothing may ever advance by anything else.
     *
     * The split exists for lockstep. A tick is the quantum every client
     * agrees on — one input set in, one identical state out — so it wants to
     * be as coarse as the network can stand (60Hz, one packet a tick). The
     * physics wants the opposite: 120Hz, because that is what the pendulum
     * and the sweep were tuned at and halving the rate changes how the game
     * feels. Running two 1/120 sub-steps per 1/60 tick gives both. */
    DT: 1 / 120,
    SUBSTEPS: 2,
    TICK_HZ: 60,
    TICK_DT: 1 / 60,

    /* Ticks of input delay in a networked match. Every client runs tick N
     * with inputs everyone sent at tick N-DELAY, so a few milliseconds of LAN
     * jitter costs nothing; only a stall longer than this stalls the sim. */
    NET_DELAY: 3,
    NET_PORT: 8787,
    NET_HASH_EVERY: 12,      // ticks between checksum exchanges
    NET_TIMEOUT: 8,          // seconds of silence before the relay drops a peer

    /* Most ticks the background-tab fallback may simulate in one wake-up (see
     * keepUp in net/client.js). A hidden tab has its timers throttled to about
     * 1Hz, so a wake legitimately owes a second of ticks and anything near a
     * single frame's worth would run the room in slow motion. This bounds the
     * lurch when a suspended laptop resumes; it is not a rate limit. */
    NET_CATCHUP_MAX: 120,

    // Match pacing, in ticks. Both are part of the simulation: every client
    // counts them down off the same tick stream, so nobody needs to be told
    // when the round starts.
    COUNTDOWN_TICKS: 180,    // 3s of "GET READY" before a round runs
    INTERMISSION_TICKS: 240, // 4s on the round-over card before the next one

    // Versus: a round cannot run forever, or one player standing still holds
    // the whole lobby hostage. Unfinished runs are marked DNF at the limit.
    ROUND_LIMIT: 240,        // sim seconds
    DNF_TIME: 300,           // what a DNF contributes to a cumulative total

    // Co-op: how hard players shove each other apart on contact.
    BUMP_PUSH: 260,          // exchanged speed, px/s
    BUMP_SLACK: 170,         // a shove harder than this knocks a taut rope slack

    GRAVITY: 2200,
    TERMINAL_VY: 1500,
    MAX_SPEED: 1650,

    PLAYER_W: 20,
    PLAYER_H: 32,

    RUN_ACCEL: 4200,
    RUN_MAX: 360,
    GROUND_FRICTION: 3600,
    AIR_ACCEL: 1500,
    AIR_MAX: 430,
    JUMP_VEL: -790,
    COYOTE: 0.09,
    JUMP_BUFFER: 0.10,

    // thwip
    WEB_RANGE: 470,
    WEB_MISS_CD: 0.20,
    MIN_ROPE: 55,
    HOLD_RELEASE_MIN: 0.15,  // taps stay stuck, holds release on mouseup

    // wall slide / wall jump (fast + big modes only)
    WALL_PROBE: 5,           // how far to the side we look for a wall
    WALL_SLIDE_VY: 240,      // terminal fall speed while hugging a wall
    WALL_SLIDE_MIN_VY: 40,   // don't grab until actually descending
    WALL_JUMP_VX: 430,
    WALL_JUMP_VY: -730,
    WALL_JUMP_LOCK: 0.14,    // input can't fight the kick for this long
    WALL_COYOTE: 0.10,       // grace after leaving a wall

    // boost pads
    BOOST_CD: 0.25,          // per-pad retrigger guard

    // breaking anchors: seconds of load before the ring snaps
    FUSE_DEFAULT: 0.9,
    FUSE_REGROW: 2.6,        // pads/anchors come back this long after snapping

    // pendulum
    PEND_DAMP: 0.28,
    PUMP_ACCEL: 1150,
    MAX_OMEGA: 15,
    ROPE_BREAK_SLACK: 0.22, // web tears if a wall pins you this far past full extension

    SLOWMO: 0.42,
    SLOWMO_BLEND: 14,        // how fast time scale eases

    // Karlson-style slow-mo: a held ability on a drainable meter, used by any
    // mode whose slowmo model is 'meter'. Those modes get NO automatic slow-mo,
    // so full speed is the resting state and slowing down is a decision.
    SLOW_METER: 0.35,        // time scale while the button is held
    SLOW_DRAIN: 1 / 3.0,     // full meter lasts 3s
    SLOW_REFILL: 1 / 4.0,    // and takes 4s to come back
    SLOW_MIN_TAP: 0.12,      // can't re-trigger below this much charge

    // Only Up towers: a 30k-px fall at 42% time scale would be ~48 real
    // seconds of watching yourself lose. After this long in uninterrupted
    // freefall, time scale ramps UP instead and the plunge becomes a whoosh.
    // long enough that a slip you could still save stays in slow motion, and
    // only a fall you have genuinely lost winds the clock up
    PLUMMET_AFTER: 1.6,
    PLUMMET_SCALE: 2.4,
    PLUMMET_RAMP: 1.3,       // how fast it winds up to full speed

    // penalties (seconds added to the run clock)
    PIT_PENALTY: 2.0,
    HIT_PENALTY: 1.0,
    HIT_INVULN: 0.7,
    STUN_TIME: 0.22,
    DEATH_RESPAWN: 0.28,     // instant-death modes: pause before the auto-retry

    // enemies
    GRUNT_SPEED: 90,
    ARMOR_SPEED: 55,
    SHOOTER_RANGE: 760,
    SHOOTER_WINDUP: 0.5,
    SHOOTER_RELOAD: 1.4,
    BULLET_SPEED: 260,
    BULLET_LIFE: 4.0,
    STICK_SEARCH: 220,       // how far we look for a surface to pin an enemy to

    /* The web-shot: fired at an enemy, this one travels.
     *
     * Anchors stay hitscan and must — mid-air re-thwip at up to WEB_RANGE is
     * the core traversal tech, and travel time there would mean attaching to
     * where you WERE. Enemies are different: webbing them was a free delete
     * button, point-and-click with no way to miss something you could see,
     * which is the one place the game's "aim is free, the cursor is the shot"
     * promise did not actually cost anything.
     *
     * Deliberately fast. At 1600px/s the full 470px range takes 0.29s, and
     * these enemies crawl — 90px/s for a grunt, 55 for armor, zero for a
     * shooter — so the lead needed is 26px at worst. The change is about
     * weight and the enemy getting a moment to close on you, not about
     * turning it into a marksmanship test. */
    WEB_SHOT_SPEED: 1600,
    WEB_SHOT_R: 7,

    // camera
    /* 600, not 470. The rope reaches 470px and the ring line hangs 330-400px
     * over the deck, so a 470px window could not hold both the player and the
     * thing they were aiming at: a quarter of all shots were fired at a ring
     * that was off the screen, and 20 of 23 maps opened with none in sight. */
    VIEW_H: 600,
    VIEW_UP: 150,            // hang the frame above the player: that is where the rings are
    CAM_LAG: 6.5,
    CAM_LOOKAHEAD: 0.11,
    ZOOM_MIN: 0.82,
    ZOOM_SPEED_REF: 3400,
    CAM_LAG_PLUMMET: 11,     // the camera has to keep up with a long drop
    VIEW_H_TALL: 660         // towers pull back a little: you read them vertically
  };

  var P = {
    sky0: '#0b0d18',
    sky1: '#1a1c33',
    far: '#171a2e',
    mid: '#1f2440',
    near: '#272e50',
    solid: '#2f3a56',
    solidTop: '#547ab5',
    beam: '#3a4668',
    anchor: '#ffd166',
    anchorDim: '#8a7434',
    web: '#f2f7ff',
    body: '#17c3b2',
    bodyDark: '#0e8c80',
    head: '#f7f7ff',
    accent: '#ff5470',
    grunt: '#f4a261',
    shooter: '#b892ff',
    armor: '#8d99ae',
    armorPlate: '#4a5568',
    hazard: '#ff5470',
    goal: '#06d6a0',
    ink: '#e9edff',
    cocoon: '#eaf0ff',
    boost: '#ffd166',
    boostDim: '#7a5f1f',
    fuse: '#ff9f45',
    fuseSpent: '#4a3b2a',
    mover: '#8fd3ff',
    slow: '#7ab8ff',
    gold: '#ffd166',
    silver: '#c9d4e8',
    bronze: '#d08c56'
  };

  var M = {
    clamp: function (v, a, b) { return v < a ? a : (v > b ? b : v); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    sign: function (v) { return v < 0 ? -1 : (v > 0 ? 1 : 0); },
    len: function (x, y) { return Math.sqrt(x * x + y * y); },
    dist: function (x1, y1, x2, y2) { return Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)); },
    approach: function (v, target, rate) {
      if (v < target) return Math.min(target, v + rate);
      if (v > target) return Math.max(target, v - rate);
      return v;
    },
    // small deterministic PRNG so decorative background layers are stable
    rng: function (seed) {
      var s = seed >>> 0 || 1;
      return function () {
        s ^= s << 13; s >>>= 0;
        s ^= s >> 17;
        s ^= s << 5; s >>>= 0;
        return s / 4294967296;
      };
    },

    /* The same generator with its state on the outside, for anything inside
     * the simulation. Math.random() cannot appear below this line: two clients
     * running the same inputs have to produce the same world, and a global
     * generator is shared mutable state that drifts the moment one of them
     * draws from it a different number of times. Every consumer owns a Rand
     * seeded from something stable instead. */
    Rand: function (seed) {
      this.s = (seed >>> 0) || 1;
    },

    /* Mix two integers into a seed. Used to give each entity its own stream
     * from the match seed plus its index, so nothing depends on the order the
     * entities happen to be created or reset in. */
    seedOf: function (a, b) {
      var h = (a >>> 0) ^ 0x9e3779b9;
      h = Math.imul(h ^ (b >>> 0), 0x85ebca6b) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
      return (h ^ (h >>> 16)) >>> 0 || 1;
    },
    /* The figure is 32px tall and about 1.8m, so a metre is 18px. The HUD used
     * to print raw pixels with an m after them, which made the first tower
     * seven kilometres high. */
    metres: function (px) { return Math.round(px / 18); },
    fmtTime: function (t) {
      if (t == null || !isFinite(t)) return '--:--.--';
      var neg = t < 0; t = Math.abs(t);
      var m = Math.floor(t / 60);
      var s = Math.floor(t % 60);
      var cs = Math.floor((t * 100) % 100);
      return (neg ? '-' : '') + (m < 10 ? '0' : '') + m + ':' +
        (s < 10 ? '0' : '') + s + '.' + (cs < 10 ? '0' : '') + cs;
    }
  };

  M.Rand.prototype.next = function () {
    var s = this.s;
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    this.s = s;
    return s;
  };
  M.Rand.prototype.float = function () { return this.next() / 4294967296; };
  M.Rand.prototype.range = function (a, b) { return a + (b - a) * this.float(); };

  global.THWIP = global.THWIP || {};
  /* One place for the UI typeface. skin.js prepends a custom family here and
   * mirrors it into the --font CSS variable, so the stylesheet never has to
   * know whether assets/ exists.
   *
   * Specified face: DEPARTURE MONO (SIL OFL, departuremono.com). Chosen for
   * three reasons, in order of how much they matter:
   *
   *   1. It is monospaced. The clock is the most-read element in the game and
   *      it updates every frame; a proportional face makes the digits change
   *      width and the whole readout jitters. Non-negotiable.
   *   2. It is drawn on a pixel grid, which is the art direction.
   *   3. It reads as a departure board — a timing device — which is exactly
   *      what this game is.
   *
   * The fallback chain degrades to the system monospace, so the layout is
   * identical whether or not the font is installed; only the character
   * changes. Drop the file in assets/fonts/ and name it in the manifest. */
  global.THWIP.FONT = '"Departure Mono", "Silkscreen", ui-monospace, ' +
    'SFMono-Regular, Menlo, Consolas, monospace';
  global.THWIP.C = C;
  global.THWIP.P = P;
  global.THWIP.M = M;
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/trig.js */
/* trig.js — sine, cosine and atan2 that give the same answer everywhere.
 *
 * WHY THIS FILE EXISTS
 *
 * Math.cos(0.1) is not one number. It is:
 *
 *     node 24   0x3fefd712f9a817c0
 *     chrome    0x3fefd712f9a817c1
 *
 * — the same engine family, one bit apart. The ECMAScript spec allows it:
 * sin, cos, tan, atan, exp, log and pow are "implementation-approximated",
 * so every engine, and every version of every engine, is free to be off by an
 * ulp wherever it likes. Only +, -, *, /, sqrt and the conversions are pinned
 * exactly by IEEE-754.
 *
 * One bit does not stay one bit. The swing is a pendulum integrated at 120Hz
 * off sin and cos; that last mantissa bit doubles every few steps until, about
 * a second later, two players who pressed the same buttons are on different
 * sides of a wall. This is not theory — it is what the checksum in js/hash.js
 * caught the first time a browser client and a node client played the same
 * match, and the desync started on the very first tick the world moved.
 *
 * So the simulation does not call Math for any of it. These are the fdlibm
 * kernels — the same polynomials most C libraries use — written in plain
 * arithmetic. Every operation in here is exactly specified by IEEE-754, so
 * every engine that runs this code produces the same bits, and the results are
 * accurate to about one ulp, which means the game plays exactly as it did when
 * it was calling Math directly.
 *
 * The rule for anything added later: if it can change the world, it uses these.
 * If it only draws, Math is fine and faster. And the one thing NOT to do is
 * "round the result to six places to be safe" — rounding a value that is
 * already one ulp apart gives two different roundings just as often.
 */
(function (global) {
  'use strict';
  var T = global.THWIP = global.THWIP || {};

  /* ---- argument reduction ------------------------------------------------
   * Cody-Waite: subtract n * (pi/2) using pi/2 split across three doubles, so
   * the cancellation that would eat the low bits of a large angle happens
   * against exact values instead. Good to full accuracy well past the few
   * hundred radians this game ever asks for (a tower run's mover phase is the
   * worst case, and that is under a thousand). */
  var INV_PIO2 = 6.36619772367581382433e-01;
  var PIO2_1 = 1.57079632673412561417e+00;
  var PIO2_1T = 6.07710050650619224932e-11;
  var PIO2_2 = 6.07710050630396597660e-11;
  var PIO2_2T = 2.02226624879595063154e-21;

  // fdlibm __kernel_sin, |x| <= pi/4
  var S1 = -1.66666666666666324348e-01;
  var S2 = 8.33333333332248946124e-03;
  var S3 = -1.98412698298579493134e-04;
  var S4 = 2.75573137070700676789e-06;
  var S5 = -2.50507602534068634195e-08;
  var S6 = 1.58969099521155010221e-10;

  function kSin(x, y) {
    var z = x * x;
    var v = z * x;
    var r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
    return x - ((z * (0.5 * y - v * r) - y) - v * S1);
  }

  // fdlibm __kernel_cos, |x| <= pi/4
  var C1 = 4.16666666666666019037e-02;
  var C2 = -1.38888888888741095749e-03;
  var C3 = 2.48015872894767294178e-05;
  var C4 = -2.75573143513906633035e-07;
  var C5 = 2.08757232129817482790e-09;
  var C6 = -1.13596475577881948265e-11;

  function kCos(x, y) {
    var z = x * x;
    var r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
    var hz = 0.5 * z;
    var w = 1.0 - hz;
    return w + (((1.0 - w) - hz) + (z * r - x * y));
  }

  /* Reduce |x| to (-pi/4, pi/4] plus a quadrant count. Returns the quadrant;
   * the reduced high and low parts come back through the scratch pair, which
   * exists so the hot path allocates nothing. */
  var _r0 = 0, _r1 = 0;

  function reduce(x) {
    var n = Math.round(x * INV_PIO2);
    var r = x - n * PIO2_1;
    var w = n * PIO2_1T;
    var y0 = r - w;
    // one more correction step, so a few hundred radians still lands clean
    var t = r;
    w = n * PIO2_2;
    r = t - w;
    w = n * PIO2_2T - ((t - r) - w);
    y0 = r - w;
    _r0 = y0;
    _r1 = (r - y0) - w;
    return n & 3;
  }

  function sin(x) {
    if (!isFinite(x)) return NaN;
    var neg = x < 0;
    if (neg) x = -x;
    var q = reduce(x);
    var v;
    if (q === 0) v = kSin(_r0, _r1);
    else if (q === 1) v = kCos(_r0, _r1);
    else if (q === 2) v = -kSin(_r0, _r1);
    else v = -kCos(_r0, _r1);
    return neg ? -v : v;
  }

  function cos(x) {
    if (!isFinite(x)) return NaN;
    if (x < 0) x = -x;
    var q = reduce(x);
    if (q === 0) return kCos(_r0, _r1);
    if (q === 1) return -kSin(_r0, _r1);
    if (q === 2) return -kCos(_r0, _r1);
    return kSin(_r0, _r1);
  }

  /* ---- atan --------------------------------------------------------------
   * fdlibm's five-interval split. Each interval subtracts a known atan value
   * (stored as a hi/lo pair so the subtraction keeps its low bits) and runs
   * the same rational polynomial on what is left. */
  var ATAN_HI = [
    4.63647609000806093515e-01,   // atan(0.5)
    7.85398163397448278999e-01,   // atan(1.0)
    9.82793723247329054082e-01,   // atan(1.5)
    1.57079632679489655800e+00    // atan(inf)
  ];
  var ATAN_LO = [
    2.26987774529616870924e-17,
    3.06161699786838301793e-17,
    1.39033110312309984516e-17,
    6.12323399573676603587e-17
  ];
  var AT = [
    3.33333333333329318027e-01, -1.99999999998764832476e-01,
    1.42857142725034663711e-01, -1.11111104054623557880e-01,
    9.09088713343650656196e-02, -7.69187620504482999495e-02,
    6.66107313738753120669e-02, -5.83357013379057348645e-02,
    4.97687799461593236017e-02, -3.65315727442169155270e-02,
    1.62858201153657823623e-02
  ];

  function atan(x) {
    if (x !== x) return NaN;
    var neg = x < 0;
    if (neg) x = -x;
    if (x > 1e300) return neg ? -ATAN_HI[3] : ATAN_HI[3];

    var id, z, w, s1, s2, r;
    if (x < 0.4375) {
      if (x < 3.7252902984e-09) return neg ? -x : x;   // underflow guard
      id = -1;
    } else if (x < 1.1875) {
      if (x < 0.6875) { id = 0; x = (2.0 * x - 1.0) / (2.0 + x); }
      else { id = 1; x = (x - 1.0) / (x + 1.0); }
    } else if (x < 2.4375) {
      id = 2; x = (x - 1.5) / (1.0 + 1.5 * x);
    } else {
      id = 3; x = -1.0 / x;
    }

    z = x * x;
    w = z * z;
    s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
    s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
    if (id < 0) {
      r = x - x * (s1 + s2);
    } else {
      z = ATAN_HI[id] - ((x * (s1 + s2) - ATAN_LO[id]) - x);
      r = z;
    }
    return neg ? -r : r;
  }

  var PI = 3.14159265358979311600e+00;
  var PI_LO = 1.22464679914735317722e-16;
  var PIO2 = 1.57079632679489655800e+00;

  function atan2(y, x) {
    if (x !== x || y !== y) return NaN;
    if (y === 0) {
      // sign of zero decides which side of a flat line we are on
      if (x > 0 || (x === 0 && 1 / x > 0)) return (1 / y < 0) ? -0 : 0;
      return (1 / y < 0) ? -PI : PI;
    }
    if (x === 0) return y > 0 ? PIO2 : -PIO2;
    if (!isFinite(x) || !isFinite(y)) {
      if (!isFinite(y) && !isFinite(x)) {
        var q = x > 0 ? PI / 4 : 3 * PI / 4;
        return y > 0 ? q : -q;
      }
      if (!isFinite(y)) return y > 0 ? PIO2 : -PIO2;
      return x > 0 ? (y > 0 ? 0 : -0) : (y > 0 ? PI : -PI);
    }

    var z = atan(Math.abs(y / x));
    if (x > 0) return y > 0 ? z : -z;
    z = PI - (z - PI_LO);
    return y > 0 ? z : -z;
  }

  T.Trig = {
    sin: sin,
    cos: cos,
    atan: atan,
    atan2: atan2,
    PI: PI,
    TAU: 6.28318530717958623200e+00,

    /* Damping applied once per physics sub-step. It used to be
     * Math.pow(0.02, dt), which is a transcendental — and since every
     * sub-step is exactly C.DT, it was also the same number every time. It is
     * written here as a decimal literal because decimal-to-double conversion
     * IS exactly specified, so this constant is identical on every engine
     * where Math.pow(0.02, 1/120) might not have been. */
    DECAY_PER_STEP: 0.9679254668634245        // 0.02 ^ (1/120)
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/aim.js */
/* aim.js — aim assist, and an honest account of how much you leaned on it.
 *
 * This file sits ABOVE the simulation boundary, and that is the whole design.
 *
 * Assist runs in captureInput(), turning the raw cursor into the aim point
 * that then gets packed and sent. By the time anything else in the game sees
 * it — the simulation, the relay, a remote client, a saved ghost — it is
 * simply "where this player aimed". Nothing downstream knows or cares that a
 * correction happened. That buys three things for free:
 *
 *   - determinism is untouched. Assist never runs inside a tick, so there is
 *     no new state to hash, nothing to seed, and no way for it to desync a
 *     match. js/trig.js and the no-wall-clock rule do not apply here for the
 *     same reason they do not apply to mouse sensitivity.
 *   - every player picks their own level. Assist is applied before the input
 *     goes on the wire, so nobody else's client needs to know anyone's
 *     setting, and two players on different levels stay in perfect lockstep.
 *   - ghosts replay exactly. The recorded input stream already has the
 *     assisted aim baked into it, so a ghost re-runs the shots you actually
 *     took rather than re-deriving them through a setting you have since
 *     changed.
 *
 * The reason plain Math.atan2 is fine here when the simulation may not touch
 * it: this runs on one machine, for one player, and its output is rounded to
 * a whole pixel by net/protocol.js before it goes anywhere. A last-mantissa-bit
 * difference between two engines cannot survive that rounding, let alone reach
 * another client.
 *
 * ---- what it will not do -------------------------------------------------
 *
 * Assist only ever helps you hit an ANCHOR. Enemies are left alone: tagging
 * one is a convenience that lasts the whole run and is never the thing that
 * kills a line, whereas missing a swing is exactly that. Auto-tagging enemies
 * would also quietly undo the one mechanic the game is built around not doing
 * for you.
 *
 * And it can only ever propose a shot the game would really take. Every
 * candidate is checked through World.previewShot — the same no-side-effects
 * call the reticle uses — so assist can never point you at an anchor that a
 * wall is in front of. Being pulled into a blocker is worse than no help.
 */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M;

  var DEG = Math.PI / 180;

  /* The scale. OFF is the game as it has always been, and is the default:
   * nobody gets assist without asking for it.
   *
   * `cone` is how far off a shot may be and still be corrected; `pull` is how
   * much of that error is taken off. Those are separate on purpose. LIGHT
   * halves your error inside a narrow cone — it makes a near miss land more
   * often without ever taking the shot for you, and you can still miss. FULL
   * removes the error entirely inside a wide one, which is a snap, and is the
   * top of the scale by design: it is there so that someone who cannot reliably
   * click a moving target can still play the game, not as the way to play it. */
  var LEVELS = [
    { id: 0, name: 'OFF', cone: 0, pull: 0 },
    { id: 1, name: 'LIGHT', cone: 4 * DEG, pull: 0.5 },
    { id: 2, name: 'STANDARD', cone: 8 * DEG, pull: 0.85 },
    { id: 3, name: 'FULL', cone: 14 * DEG, pull: 1 }
  ];

  /* Corrections are measured against ONE fixed reference — the widest cone on
   * the scale — rather than against whatever cone is currently in force.
   *
   * Normalising by the active cone would say that three degrees of help is a
   * lot on LIGHT and a little on FULL, which is precisely backwards: it would
   * score the most cautious setting the harshest. A degree is a degree. */
  var REF_CONE = LEVELS[LEVELS.length - 1].cone;

  function levelAt(i) { return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i | 0))]; }

  // signed shortest angle from a to b
  function angDiff(a, b) {
    var d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function raw(x, y) {
    return { x: x, y: y, target: null, correction: 0, reliance: 0, pulled: false };
  }

  /* Where this player is actually aiming, once assist has had its say.
   *
   * `prev` is the anchor chosen last tick. Handing it back keeps the choice
   * sticky: with two anchors a degree apart, picking the nearest every tick
   * makes the reticle flicker between them and the shot becomes a coin toss at
   * the moment you click. A small preference for the one already held is worth
   * more than always being marginally closer.
   */
  function solve(world, p, rawX, rawY, level, prev) {
    var L = levelAt(level);
    if (!world || !p || L.pull <= 0) return raw(rawX, rawY);

    var cx = p.cx(), cy = p.cy();
    var dx = rawX - cx, dy = rawY - cy;
    var dist = M.len(dx, dy);
    if (dist < 1) return raw(rawX, rawY);

    var rawAng = Math.atan2(dy, dx);
    var anchors = world.anchorTargets || [];
    var best = null, bestErr = L.cone, prevErr = null, prevPick = null;

    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      if (a.ref.broken) continue;                    // a snapped ring is gone
      var ax = a.rect.x + a.rect.w * 0.5;
      var ay = a.rect.y + a.rect.h * 0.5;
      var ad = M.len(ax - cx, ay - cy);
      if (ad > C.WEB_RANGE || ad < 1) continue;

      var err = Math.abs(angDiff(rawAng, Math.atan2(ay - cy, ax - cx)));
      if (err > L.cone) continue;

      /* Would the game actually give us this anchor? Ask it, rather than
       * assuming — a ring behind a wall is in the cone and is not a shot. */
      if (!reaches(world, p, ax, ay, a.ref)) continue;

      if (err < bestErr) { bestErr = err; best = { x: ax, y: ay, ref: a.ref, err: err }; }
      if (prev && a.ref === prev) { prevErr = err; prevPick = { x: ax, y: ay, ref: a.ref, err: err }; }
    }

    // stickiness: keep last tick's anchor unless something is clearly better
    if (prevPick && best && prevPick.ref !== best.ref && prevErr <= bestErr * 1.35) best = prevPick;
    else if (prevPick && !best) best = prevPick;

    if (!best) return raw(rawX, rawY);

    var delta = angDiff(rawAng, Math.atan2(best.y - cy, best.x - cx));
    var applied = delta * L.pull;
    var ang = rawAng + applied;
    var mag = Math.abs(applied);

    /* Aim out at the anchor's distance rather than the cursor's. The packed
     * aim is a whole pixel, and a point close to the target survives that
     * rounding with the angle intact where a distant one need not. */
    var reach = M.len(best.x - cx, best.y - cy);

    return {
      x: cx + Math.cos(ang) * reach,
      y: cy + Math.sin(ang) * reach,
      target: best.ref,
      correction: mag,
      reliance: Math.min(1, mag / REF_CONE),
      pulled: mag > 1e-4
    };
  }

  /* Does a shot at (ax,ay) really land on this anchor? previewShot has no side
   * effects and is the same call the reticle makes, so assist and the crosshair
   * can never disagree about what a click would do. */
  function reaches(world, p, ax, ay, ref) {
    var hit = world.previewShot(ax, ay, p);
    return !!(hit && hit.kind === 'anchor' && hit.ref === ref);
  }

  /* Would a click right now actually put a web in the air?
   *
   * This mirrors the gate the simulation applies before calling fire(), and it
   * exists so the reliance tally counts SHOTS rather than CLICKS. Billing every
   * mouse-down would fold in presses during the countdown, presses while dead,
   * and the mash on the miss cooldown — none of which fire anything. All of
   * them land in the denominator, and every one of them makes a run look
   * cleaner than it was, which is the wrong direction for this number to be
   * wrong in.
   *
   * In a match this reads a world a few ticks behind the tick the input is
   * being sent for, so a press in the exact frame a cooldown expires can still
   * be miscounted by one. The states that actually repeat — countdown, dead,
   * cooling down — all last far longer than the input buffer. */
  function wouldFire(world, p) {
    return !!(world && p && world.state === 'playing' && p.active() &&
      p.missCd <= 0 && p.stun <= 0);
  }

  /* ---- the accounting --------------------------------------------------
   *
   * What gets reported is RELIANCE, not the setting. A shot that needed no
   * correction scores zero however much assist was switched on, so somebody
   * playing on STANDARD who aims true still finishes the map clean.
   *
   * That is the point. A number that only read back the option would reward
   * turning it off and nothing else, which helps no one: the player who needs
   * it would be permanently marked, and the player who does not would get
   * credit for a menu setting rather than for aiming. This measures how much
   * of the run the game actually did for you. */
  function Tracker() {
    this.shots = 0;         // shots taken
    this.helped = 0;        // shots that were meaningfully corrected
    this.sum = 0;           // total reliance across all shots
    this.maxLevel = 0;      // strongest setting seen during the run
    this.degrees = 0;       // total correction, for the curious
  }

  // a shot was fired this tick, with `res` from solve()
  Tracker.prototype.shot = function (res) {
    this.shots++;
    if (!res) return;
    this.sum += res.reliance;
    this.degrees += res.correction / DEG;
    if (res.reliance > 0.02) this.helped++;
  };

  // called every tick, so a run with assist on but no shots is still marked
  Tracker.prototype.note = function (level) {
    if ((level | 0) > this.maxLevel) this.maxLevel = level | 0;
  };

  Tracker.prototype.use = function () {
    return this.shots ? this.sum / this.shots : 0;
  };

  /* CLEAN is the only tier that is about the setting; the rest are about the
   * shooting. Somebody who leaves assist on and never needs it lands in SHARP,
   * one step down, and that feels like the right shape: the run was yours, the
   * safety net was there. */
  Tracker.prototype.tier = function () {
    if (!this.maxLevel) return 'CLEAN';
    var u = this.use();
    if (u < 0.02) return 'SHARP';
    if (u < 0.15) return 'GUIDED';
    return 'ASSISTED';
  };

  Tracker.prototype.summary = function () {
    return {
      tier: this.tier(),
      use: this.use(),
      shots: this.shots,
      helped: this.helped,
      level: this.maxLevel,
      degrees: this.degrees
    };
  };

  /* Cleanest first. showResults compares against SHARP to decide whether a run
   * may take the clean best, so the ORDER here is load-bearing, not decoration. */
  var RANK = { CLEAN: 3, SHARP: 2, GUIDED: 1, ASSISTED: 0 };

  T.Aim = {
    LEVELS: LEVELS,
    REF_CONE: REF_CONE,
    solve: solve,
    wouldFire: wouldFire,
    Tracker: Tracker,
    rank: function (tier) { return RANK[tier] || 0; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/settings.js */
/* settings.js — options, persistence, and quality presets.
 *
 * The renderer reads T.Q (a flat bag of resolved booleans and numbers) rather
 * than reading settings objects per draw call, so the hot path never does a
 * lookup or a branch on a string. Changing anything recomputes T.Q once.
 *
 * Presets are not a separate mechanism: a preset is a set of values written
 * into the same store, and touching any individual option moves you to
 * CUSTOM. That keeps one source of truth and avoids the classic bug where the
 * preset says LOW and half the options say otherwise.
 */
(function (global) {
  'use strict';
  var T = global.THWIP;

  /* Every option: type, default, and what it costs. `cost` is a rough hint
   * used to explain the choice in the UI, not a measurement. */
  var DEFS = {
    // --- sound ---------------------------------------------------------
    volMaster: { kind: 'range', def: 80, label: 'MASTER' },
    volMusic: {
      kind: 'range', def: 60, label: 'MUSIC',
      help: 'The arrangement follows your speed. Keep a chain going to hear all of it.'
    },
    volSfx: { kind: 'range', def: 90, label: 'EFFECTS' },
    volVoice: {
      kind: 'range', def: 70, label: 'MOUTH NOISES',
      help: 'The yoinks and bonks. Zero turns them off.'
    },

    // --- display -------------------------------------------------------
    resScale: {
      kind: 'pick', def: 1, label: 'RESOLUTION',
      opts: [[0.5, '50%'], [0.65, '65%'], [0.8, '80%'], [1, '100%'], [1.5, '150%']],
      help: 'Renders below native and scales up. The single biggest lever on ' +
        'a weak device: 50% is a quarter of the pixels.'
    },
    fpsCap: {
      kind: 'pick', def: 0, label: 'FRAME LIMIT',
      opts: [[0, 'UNCAPPED'], [30, '30'], [45, '45'], [60, '60'], [120, '120']],
      help: 'A steady 30 feels better than an unstable 55. Also saves battery.'
    },
    adaptive: {
      kind: 'bool', def: true, label: 'ADAPTIVE RESOLUTION',
      help: 'Lowers the render scale in small steps while the machine cannot ' +
        'hold 60, and puts it back when it can. The FPS counter says when.'
    },
    fpsShow: {
      kind: 'pick', def: 0, label: 'FPS COUNTER',
      opts: [[0, 'OFF'], [1, 'FPS ONLY'], [2, 'FPS + GRAPH']],
      help: 'The graph plots the last 120 frame times, so you can see a stutter ' +
        'that an averaged number hides.'
    },

    // --- graphics ------------------------------------------------------
    parallax: {
      kind: 'pick', def: 3, label: 'CITY LAYERS',
      opts: [[0, 'NONE'], [1, 'ONE'], [2, 'TWO'], [3, 'THREE']],
      help: 'How deep the skyline goes.'
    },
    particles: {
      kind: 'pick', def: 1, label: 'PARTICLES',
      opts: [[0, 'OFF'], [0.5, 'HALF'], [1, 'FULL']],
      help: 'Impact sparks, web splats, dust.'
    },
    trail: { kind: 'bool', def: true, label: 'MOTION TRAIL', help: 'The streak behind you at speed.' },
    stars: { kind: 'bool', def: true, label: 'STARFIELD', help: 'Baked; costs one draw.' },
    facade: { kind: 'bool', def: true, label: 'WINDOW DETAIL', help: 'Lit windows on tower faces.' },
    hatch: { kind: 'bool', def: true, label: 'SURFACE DETAIL', help: 'Hatching on solid geometry.' },
    vignette: { kind: 'bool', def: true, label: 'SLOW-MO VIGNETTE', help: 'Blue edge glow while time is slowed.' },
    smoothing: { kind: 'bool', def: false, label: 'SMOOTH SCALING', help: 'Off keeps pixel art crisp.' },

    // --- comfort -------------------------------------------------------
    shake: {
      kind: 'pick', def: 1, label: 'SCREEN SHAKE',
      opts: [[0, 'OFF'], [0.5, 'HALF'], [1, 'FULL']],
      help: 'Camera kick on impacts and deaths.'
    },
    flashes: {
      kind: 'bool', def: true, label: 'FULL-SCREEN FLASHES',
      help: 'Death and damage flashes. Turn off if flashing images bother you. ' +
        'Nothing you need to see is lost.'
    },
    hints: { kind: 'bool', def: true, label: 'LEVEL HINTS', help: 'The tip that fades in at the start of a map.' },
    /* The same help, kept apart for touch screens: a fingertip covers the ring
     * it is pointing at, so it starts higher there and leaves a mouse alone. */
    touchAssist: {
      kind: 'pick', def: 2, label: 'AIM ASSIST',
      opts: T.Aim.LEVELS.map(function (l) { return [l.id, l.name]; }),
      help: 'Bends a near miss toward a ring you could really have hit. Never ' +
        'toward enemies, never through a wall. Runs are marked by how much ' +
        'you leaned on it, not by this setting.'
    },
    aimAssist: {
      kind: 'pick', def: 0, label: 'AIM ASSIST',
      /* Built from js/aim.js rather than written out again. Two hand-kept
       * copies of the same four names is a menu that eventually lies about
       * what the game is doing. */
      opts: T.Aim.LEVELS.map(function (l) { return [l.id, l.name]; }),
      help: 'Bends a near miss toward a ring you could really have hit. Never ' +
        'toward enemies, never through a wall. Runs are marked by how much ' +
        'you leaned on it, not by this setting.'
    },
    ghost: {
      kind: 'pick', def: 1, label: 'GHOST',
      opts: [[0, 'OFF'], [1, 'MY BEST'], [2, 'THE BOT']],
      help: 'Who you race. On a map you have not cleared yet, MY BEST shows ' +
        'the bot instead, so there is always a line to follow.'
    },
    pops: {
      kind: 'bool', def: true, label: 'COMIC POPS',
      help: 'THWIP. BONK. YOINK. The words that jump out of the big moments.'
    }
  };

  /* Presets write real values, so there is never a preset/option mismatch.
   *
   * They deliberately do NOT touch fpsCap or adaptive. A frame limit is a
   * preference — about battery, fan noise, or matching a display — not a
   * quality level. Bundling `fpsCap: 30` into LOW meant anything that selected
   * LOW silently halved the framerate, which is indistinguishable from the game
   * being slow. That is the opposite of what a performance preset is for, and
   * the same argument applies to the adaptive scaler: it is a safety net that
   * should be on at every quality level, not a rung on the ladder. */
  var PRESETS = {
    LOW: { resScale: 0.5, parallax: 0, particles: 0, trail: false, stars: false,
      facade: false, hatch: false, vignette: false },
    MEDIUM: { resScale: 0.8, parallax: 1, particles: 0.5, trail: true, stars: true,
      facade: false, hatch: true, vignette: true },
    HIGH: { resScale: 1, parallax: 3, particles: 1, trail: true, stars: true,
      facade: true, hatch: true, vignette: true }
  };

  var KEY = 'thwip.settings';
  /* Bumped when a stored value could be actively harmful rather than merely
   * stale. v2 discards anything written by the old auto-detect, which could
   * leave a perfectly capable machine pinned to LOW at 30fps with no
   * indication of why the game felt slow. */
  var VERSION = 2;
  var store = {};

  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { /* private mode */ }
    var got = {};
    if (raw) { try { got = JSON.parse(raw) || {}; } catch (e) { got = {}; } }
    if (got.v !== VERSION) got = {};                 // one-time reset
    Object.keys(DEFS).forEach(function (k) {
      store[k] = got[k] === undefined ? DEFS[k].def : got[k];
    });
    // the ghost was an on/off switch before there was a second one to race
    if (typeof store.ghost === 'boolean') store.ghost = store.ghost ? 1 : 0;
    store.v = VERSION;
    try { localStorage.removeItem('thwip.autodetected'); } catch (e) { }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
  }

  /* Flatten into the bag the renderer actually reads every frame. */
  function apply() {
    T.Q = {
      parallax: store.parallax,
      particles: store.particles,
      trail: store.trail,
      stars: store.stars,
      facade: store.facade,
      hatch: store.hatch,
      vignette: store.vignette,
      shake: store.shake,
      flashes: store.flashes,
      hints: store.hints,
      smoothing: store.smoothing,
      pops: store.pops,
      fpsShow: store.fpsShow
    };
    if (T.Audio) S.pushVolumes();
    if (T.onSettingsChange) T.onSettingsChange();
  }

  /* Which preset, if any, the current values exactly match. */
  function detectPreset() {
    var names = Object.keys(PRESETS);
    for (var i = 0; i < names.length; i++) {
      var p = PRESETS[names[i]], ok = true;
      for (var k in p) if (store[k] !== p[k]) { ok = false; break; }
      if (ok) return names[i];
    }
    return 'CUSTOM';
  }

  var S = {
    defs: DEFS,
    presetNames: Object.keys(PRESETS),
    get: function (k) { return store[k]; },
    all: function () { return store; },
    /* Sliders are 0-100 and squared on the way out, because loudness is not
     * linear: a straight mapping spends the bottom half of the slider doing
     * almost nothing and the top tenth doing everything. */
    pushVolumes: function () {
      function v(k) { var x = store[k] / 100; return x * x; }
      T.Audio.setVolumes({ master: v('volMaster') * 1.25, music: v('volMusic') * 1.6,
        sfx: v('volSfx') * 1.1, voice: v('volVoice') * 1.3 });
    },
    preset: detectPreset,

    set: function (k, v) {
      if (!(k in DEFS)) return;
      store[k] = v;
      save();
      apply();
    },

    usePreset: function (name) {
      var p = PRESETS[name];
      if (!p) return;
      Object.keys(p).forEach(function (k) { store[k] = p[k]; });
      save();
      apply();
    },

    reset: function () {
      Object.keys(DEFS).forEach(function (k) { store[k] = DEFS[k].def; });
      save();
      apply();
    }

    /* There used to be an autoDetectOnce() here that timed twenty frames just
     * after load and picked a preset from the result. It is gone, and should
     * not come back in that form.
     *
     * It measured the worst possible window — page load, webfont, and twenty
     * PNGs still decoding — so a capable machine routinely came out over the
     * 24ms threshold and got pinned to LOW, which at the time also carried a
     * 30fps cap. The result was a game that silently ran at half framerate
     * with the detail turned off, and no indication that a setting had done
     * it. Guessing wrong quietly is worse than not guessing: HIGH by default
     * with a visible SETTINGS button lets the player decide from what they
     * can actually see. */
  };

  load();
  apply();
  T.Settings = S;
})(typeof window !== 'undefined' ? window : globalThis);

;
/* assets/manifest.js */
/* assets/manifest.js — your art, declared.
 *
 * Every slot is optional and every one of them ships switched off: `src: null`
 * means "declared, not supplied yet", and the game draws that piece out of
 * canvas primitives instead. Set a src, reload, and that one piece is yours.
 * Fill them in one at a time — the game is playable the whole way. Deleting
 * this file, or the whole assets/ folder, returns THWIP to how it shipped.
 *
 * The path each slot wants is in the comment beside it. assets/mocks/ holds a
 * correctly-sized, labelled template for every slot; copy one into
 * assets/sprites/, paint over it, and point the src at it.
 *
 * Opening index.html?mocks lights every slot up with those templates for one
 * page load, which is the fastest way to see where a slot actually lands
 * before drawing anything. See assets/README.md for frame sizes, the
 * collision-box numbers below, and what each animation row is for.
 *
 * This is a .js file rather than .json on purpose: opened from file://, the
 * page cannot fetch() a sibling file, but it can always load a <script>.
 */
window.THWIP = window.THWIP || {};
window.THWIP.SKIN = {
  /* Pixel art: turns off image smoothing and snaps draws to whole pixels.
   * Set false if you are drawing at 3-4x and want it filtered down. */
  pixel: true,
  base: 'assets/',

  /* Drop a .woff2/.woff/.ttf in assets/fonts/ and name it here. It replaces
   * the monospace stack across the HUD, menus and results screen.
   *
   * `family` is just the label the @font-face is registered under — it does
   * not have to match the file. Naming it after the real face means the stack
   * in core.js already lists it, so the font would still resolve even if this
   * entry were removed and the font were installed system-wide.
   *
   * This one IS filled in: the font is here and the UI was designed around it. */
  font: {
    family: 'Departure Mono',
    src: 'fonts/DepartureMono-Regular.woff2'
  },

  sprites: {
    /* ---- the character ------------------------------------------------
     * box is the 20x32 collision rect inside one frame. Rows are listed in
     * `rows`; `counts` says how many frames each row actually uses. */
    'player.body': {
      src: null,                                          // 'sprites/player_body.png'
      frameW: 32, frameH: 48,
      box: [6, 14, 20, 32],
      rows: { idle: 0, run: 1, air: 2, swing: 3, slide: 4 },
      counts: { idle: 1, run: 6, air: 2, swing: 2, slide: 1 }
    },
    /* The lead arm, rotated in code to point down the web line. One image,
     * pivot at the shoulder end. Omit it and the body sheet is used alone. */
    'player.arm': {
      src: null,                                          // 'sprites/player_arm.png'
      pivot: [3, 4]
    },

    /* ---- enemies -------------------------------------------------------
     * Armor MUST read as un-webbable at a glance — that is a rule, not
     * decoration. The shooter needs a visible barrel; its 0.5s windup tell
     * is drawn over the top in code either way. */
    'enemy.grunt': {
      src: null, frameW: 32, frameH: 44, box: [4, 8, 24, 34],   // 'sprites/enemy_grunt.png'
      rows: { walk: 0 }, counts: { walk: 4 }
    },
    'enemy.shooter': {
      src: null, frameW: 34, frameH: 46, box: [4, 8, 26, 36],   // 'sprites/enemy_shooter.png'
      rows: { idle: 0, windup: 1 }, counts: { idle: 2, windup: 2 }
    },
    'enemy.armor': {
      src: null, frameW: 46, frameH: 54, box: [4, 8, 38, 44],   // 'sprites/enemy_armor.png'
      rows: { walk: 0 }, counts: { walk: 4 }
    },
    /* Webbed-up state, shared by grunt and shooter. Nine-sliced, because
     * the three enemy sizes differ. */
    'enemy.cocoon': { src: null, slice: [10, 10, 10, 10] },     // 'sprites/enemy_cocoon.png'

    /* ---- anchors -------------------------------------------------------
     * Three types that must stay instantly distinguishable: normal holds,
     * fuse burns through, mover slides. The burn-down arc and the track line
     * are drawn over these in code. */
    'ring.normal': { src: null, frameW: 48, frameH: 48, box: [7, 7, 34, 34] },  // 'sprites/ring_normal.png'
    'ring.fuse': { src: null, frameW: 48, frameH: 48, box: [7, 7, 34, 34] },    // 'sprites/ring_fuse.png'
    'ring.mover': { src: null, frameW: 48, frameH: 48, box: [7, 7, 34, 34] },   // 'sprites/ring_mover.png'
    'ring.broken': { src: null, frameW: 48, frameH: 48, box: [7, 7, 34, 34] },  // 'sprites/ring_broken.png'
    'beam': { src: null, slice: [8, 8, 8, 8] },                                 // 'sprites/beam.png'

    /* ---- level geometry ------------------------------------------------
     * `kind` on a solid picks the slot. Edges and middles REPEAT rather than
     * stretch, so the material stays the same scale on a 60px lip and on a
     * 30,000px tower face. `slice` is [top, right, bottom, left]:
     *
     *   ground  a fixed top cap over a body that tiles both ways — the cap is
     *           the walkable surface and wants to stay crisp
     *   wall    all zeroes: a plain repeating tile, no special edge
     *   block   inset on all four sides, because a standalone chunk has a
     *           silhouette to preserve rather than a surface to extend */
    'solid.ground': { src: null, slice: [10, 0, 0, 0] },        // 'sprites/solid_ground.png'
    'solid.wall': { src: null, slice: [0, 0, 0, 0] },           // 'sprites/solid_wall.png'
    'solid.block': { src: null, slice: [12, 12, 12, 12] },      // 'sprites/solid_block.png'

    /* ---- set dressing --------------------------------------------------
     * City layers tile horizontally; `h` is how tall to draw the strip in
     * world units. Fill these and the procedural skyline is replaced. */
    'city.far': { src: null, h: 260 },                          // 'sprites/city_far.png'
    'city.mid': { src: null, h: 300 },                          // 'sprites/city_mid.png'
    'city.near': { src: null, h: 320 },                         // 'sprites/city_near.png'

    'boost': { src: null, slice: [6, 6, 6, 6] },                // 'sprites/boost.png'
    'hazard': { src: null, frameW: 32, frameH: 32, box: [0, 0, 32, 32] },  // 'sprites/hazard.png'
    /* stretch, never tile: a door is one object. Sent through the repeating
     * nine-slice path it came out as a row of doors. */
    'goal': { src: null, slice: [14, 14, 14, 14], stretch: true }          // 'sprites/goal.png'
  }
};

/* ---- index.html?mocks --------------------------------------------------
 * Point every slot at its labelled template in assets/mocks/ for this page
 * load only. Nothing is written and nothing above changes; it is a way to
 * SEE the layout — which slot covers which surface, how a nine-slice inset
 * behaves on a 30,000px tower face — before spending a day drawing.
 *
 * The filename is derived rather than listed, so a new slot works here the
 * moment make-placeholders.js knows how to draw it: dots become underscores,
 * 'player.body' -> mocks/player_body.png. */
if (typeof location !== 'undefined' && /[?&]mocks(?:[=&]|$)/.test(location.search)) {
  (function (sp) {
    Object.keys(sp).forEach(function (name) {
      sp[name].src = 'mocks/' + name.replace(/\./g, '_') + '.png';
    });
  })(window.THWIP.SKIN.sprites);
}

;
/* js/skin.js */
/* skin.js — optional art layer.
 *
 * The game draws itself out of canvas primitives and always can: every slot
 * here is opt-in, and anything the manifest does not declare falls back to the
 * hand-drawn version in render.js. Delete the whole assets/ folder and nothing
 * breaks. Skin only the player and the rest stays procedural.
 *
 * Why the manifest is a .js file and not .json: a page opened straight off
 * disk is an opaque origin, and fetch()/XHR to a sibling file is blocked. A
 * <script> tag is not. Images and @font-face both load fine from file:// —
 * verified — so the no-build-step promise survives having art.
 *
 * The one real cost: drawing a file:// image onto the canvas taints it, so
 * getImageData/toDataURL start throwing. The game never calls either. The dev
 * harness does (tools/harness.js send()), which is why that is documented as
 * an http:// tool.
 *
 * Coordinates. Every character sprite declares `box`: the rect INSIDE one
 * frame that lines up with the collision box. That is the only alignment
 * number an artist has to measure, and it means art can overflow the hitbox
 * (capes, hair, a raised arm) without touching physics.
 *
 *      frame 32x48                 box: [6, 14, 20, 32]
 *      +------------------+
 *      |      .----.      |        6px from the left
 *      |     ( o  o )     |        14px from the top
 *      |   +-----------+  |        20x32, the collision box
 *      |   |  T O R S O|  |
 *      |   |           |  |        the character is drawn wherever it likes
 *      |   +-----------+  |        in the frame; only `box` is load-bearing
 *      +------------------+
 */
(function (global) {
  'use strict';
  var T = global.THWIP;

  var S = global.THWIP && global.THWIP.SKIN ? global.THWIP.SKIN : null;
  var imgs = {};            // name -> HTMLImageElement (only once loaded)
  var meta = {};            // name -> manifest entry
  var pending = 0, failed = [];

  var Skin = {
    enabled: false,
    pixel: false,
    loaded: 0,
    total: 0,
    failed: failed,

    /* The image for a slot, or null if the slot is unset or still loading.
     * Callers use the null to mean "draw it the old way", so a slow-loading
     * asset degrades to the primitive rather than to a blank frame. */
    img: function (name) { return imgs[name] || null; },
    meta: function (name) { return meta[name] || null; },
    has: function (name) { return !!imgs[name]; },
    ready: function () { return pending === 0; }
  };

  if (!S || !S.sprites) { T.Skin = Skin; return; }

  Skin.enabled = true;
  Skin.pixel = !!S.pixel;
  var base = S.base || 'assets/';

  Object.keys(S.sprites).forEach(function (name) {
    var e = S.sprites[name];
    if (!e || !e.src) return;                 // declared but not supplied yet
    meta[name] = e;
    Skin.total++;
    pending++;
    var im = new Image();
    im.onload = function () {
      imgs[name] = im;
      Skin.loaded++;
      pending--;
    };
    im.onerror = function () {
      failed.push(name + ' (' + e.src + ')');
      pending--;
      if (global.console) console.warn('[skin] missing asset:', base + e.src);
    };
    im.src = base + e.src;
  });

  /* ---- font ------------------------------------------------------------
   * Injected rather than written into index.html so that the stylesheet has
   * no dependency on assets/ existing. Everything reads T.FONT / --font. */
  if (S.font && S.font.src && S.font.family) {
    var fam = S.font.family;
    var url = base + S.font.src;
    var fmt = /\.woff2$/i.test(url) ? 'woff2'
      : /\.woff$/i.test(url) ? 'woff'
        : /\.otf$/i.test(url) ? 'opentype' : 'truetype';
    var st = document.createElement('style');
    st.textContent = '@font-face{font-family:"' + fam + '";src:url("' + url +
      '") format("' + fmt + '");font-display:block;}';
    document.head.appendChild(st);
    var stack = '"' + fam + '", ' + T.FONT;
    T.FONT = stack;
    document.documentElement.style.setProperty('--font', stack);
    // canvas text only picks the face up once it is actually loaded
    if (document.fonts && document.fonts.load) {
      document.fonts.load('16px "' + fam + '"').catch(function () {});
    }
  }

  /* ---- drawing helpers -------------------------------------------------- */

  /* Line the sprite up so its `box` lands exactly on the collision rect.
   * Returns the top-left to draw the whole frame at. */
  function place(m, rect) {
    var b = m.box || [0, 0, m.frameW || 0, m.frameH || 0];
    var sx = rect.w / b[2], sy = rect.h / b[3];
    return {
      x: rect.x - b[0] * sx, y: rect.y - b[1] * sy,
      w: (m.frameW || b[2]) * sx, h: (m.frameH || b[3]) * sy
    };
  }

  /* One frame of a sheet, aligned to a collision rect.
   * `row`/`col` are zero-based cells of frameW x frameH. */
  Skin.drawFrame = function (ctx, name, rect, row, col, flip) {
    var im = imgs[name], m = meta[name];
    if (!im) return false;
    var fw = m.frameW || im.width, fh = m.frameH || im.height;
    var d = place(m, rect);
    if (Skin.pixel) {
      d.x = Math.round(d.x); d.y = Math.round(d.y);
      d.w = Math.round(d.w); d.h = Math.round(d.h);
    }
    ctx.save();
    if (flip) {
      // mirror about the box centre so facing does not shift the feet
      ctx.translate(rect.x + rect.w * 0.5, 0);
      ctx.scale(-1, 1);
      ctx.translate(-(rect.x + rect.w * 0.5), 0);
    }
    ctx.drawImage(im, (col || 0) * fw, (row || 0) * fh, fw, fh, d.x, d.y, d.w, d.h);
    ctx.restore();
    return true;
  };

  /* A whole image, rotated about a declared pivot. Used for the player's lead
   * arm, which has to point down the web line. */
  Skin.drawPivot = function (ctx, name, x, y, angle, scale, flip) {
    var im = imgs[name], m = meta[name];
    if (!im) return false;
    var px = (m.pivot && m.pivot[0]) || 0, py = (m.pivot && m.pivot[1]) || 0;
    scale = scale || 1;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (flip) ctx.scale(1, -1);            // keep the elbow on the outside
    ctx.scale(scale, scale);
    ctx.drawImage(im, -px, -py);
    ctx.restore();
    return true;
  };

  /* Draw a patch of the source into a destination rect, REPEATING it along
   * whichever axes are flagged and stretching along the others. Partial tiles
   * are clipped from the top-left of the patch, which is what a repeating
   * texture wants.
   *
   * Only used for the clamped case now — see drawNine. Repeating by looping
   * drawImage costs one call per tile, which is fine for a 200px lip and
   * ruinous for a 17,000px tower face. */
  function region(ctx, im, sx, sy, sw, sh, dx, dy, dw, dh, tileX, tileY) {
    if (sw <= 0 || sh <= 0 || dw <= 0 || dh <= 0) return;
    var stepX = tileX ? sw : dw, stepY = tileY ? sh : dh;
    for (var y = 0; y < dh; y += stepY) {
      var ph = Math.min(stepY, dh - y);
      for (var x = 0; x < dw; x += stepX) {
        var pw = Math.min(stepX, dw - x);
        ctx.drawImage(im, sx, sy, tileX ? pw : sw, tileY ? ph : sh,
          dx + x, dy + y, pw, ph);
      }
    }
  }

  /* Cut a sheet into its nine regions once, as offscreen canvases, and build
   * a repeat-pattern for each of the five that tile. Done lazily on first
   * draw and cached on the manifest entry. */
  function slicesOf(ctx, name) {
    var m = meta[name], im = imgs[name];
    if (m._sl) return m._sl;
    var s = m.slice || [0, 0, 0, 0];
    var t = s[0], ri = s[1], b = s[2], l = s[3];
    var iw = im.width, ih = im.height;
    var mw = Math.max(1, iw - l - ri), mh = Math.max(1, ih - t - b);
    function cut(sx, sy, sw, sh) {
      if (sw <= 0 || sh <= 0) return null;
      var c = document.createElement('canvas');
      c.width = sw; c.height = sh;
      var cx = c.getContext('2d');
      cx.imageSmoothingEnabled = !Skin.pixel;
      cx.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
      return c;
    }
    var sl = {
      t: t, r: ri, b: b, l: l,
      tl: cut(0, 0, l, t), tm: cut(l, 0, mw, t), tr: cut(iw - ri, 0, ri, t),
      ml: cut(0, t, l, mh), mm: cut(l, t, mw, mh), mr: cut(iw - ri, t, ri, mh),
      bl: cut(0, ih - b, l, b), bm: cut(l, ih - b, mw, b), br: cut(iw - ri, ih - b, ri, b)
    };
    ['tm', 'ml', 'mm', 'mr', 'bm'].forEach(function (k) {
      if (sl[k]) { try { sl[k + 'P'] = ctx.createPattern(sl[k], 'repeat'); } catch (e) { } }
    });
    m._sl = sl;
    return sl;
  }

  /* Fill a rect with a repeat-pattern, aligned to the rect's own origin.
   * One canvas op no matter how large the rect is. */
  function fillPat(ctx, p, dx, dy, dw, dh) {
    if (!p || dw <= 0 || dh <= 0) return;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = p;
    ctx.fillRect(0, 0, dw, dh);
    ctx.restore();
  }

  /* Nine-slice for level geometry: corners fixed, edges and middle REPEAT.
   *
   * They used to stretch. That is the conventional nine-slice behaviour and it
   * is wrong for this game — solids here run from a 60px lip to a 30,000px
   * tower face, so a 24px centre patch was being scaled 200x across a ground
   * plate. Brickwork turns into smears. Repeating keeps the material at a
   * constant scale no matter how big the rectangle is, which is the whole
   * point of having a texture. Set `stretch: true` on a slot to opt out —
   * useful for something like a banner that should scale as a unit.
   *
   * `slice` is [top, right, bottom, left] in source pixels; all-zero means the
   * whole image is a plain repeating tile. */
  Skin.drawNine = function (ctx, name, r) {
    var im = imgs[name], m = meta[name];
    if (!im) return false;
    var s = m.slice || [0, 0, 0, 0];
    var t = s[0], ri = s[1], b = s[2], l = s[3];
    var iw = im.width, ih = im.height;
    var mw = Math.max(1, iw - l - ri), mh = Math.max(1, ih - t - b);
    var kx = Math.min(1, r.w / (l + ri || 1)), ky = Math.min(1, r.h / (t + b || 1));

    /* Clamped (a rect thinner than its own insets, e.g. a 28px balcony) or
     * explicitly asked to scale as a unit: fall back to the loop. Both cases
     * are small rects, so the call count stays trivial. */
    if (m.stretch || kx < 1 || ky < 1) {
      var rep = !m.stretch;
      var L0 = l * kx, R0 = ri * kx, T0 = t * ky, B0 = b * ky;
      var cw0 = Math.max(0, r.w - L0 - R0), ch0 = Math.max(0, r.h - T0 - B0);
      var a0 = r.x, a1 = r.x + L0, a2 = r.x + L0 + cw0;
      var c0 = r.y, c1 = r.y + T0, c2 = r.y + T0 + ch0;
      region(ctx, im, 0, 0, l, t, a0, c0, L0, T0, false, false);
      region(ctx, im, l, 0, mw, t, a1, c0, cw0, T0, rep, false);
      region(ctx, im, iw - ri, 0, ri, t, a2, c0, R0, T0, false, false);
      region(ctx, im, 0, t, l, mh, a0, c1, L0, ch0, false, rep);
      region(ctx, im, l, t, mw, mh, a1, c1, cw0, ch0, rep, rep);
      region(ctx, im, iw - ri, t, ri, mh, a2, c1, R0, ch0, false, rep);
      region(ctx, im, 0, ih - b, l, b, a0, c2, L0, B0, false, false);
      region(ctx, im, l, ih - b, mw, b, a1, c2, cw0, B0, rep, false);
      region(ctx, im, iw - ri, ih - b, ri, b, a2, c2, R0, B0, false, false);
      return true;
    }

    /* The normal path: nine canvas ops regardless of how big the rect is.
     *
     * This used to loop drawImage once per tile, which is O(area). A tower
     * face is 620 x 17,000, so it was issuing ~4,600 calls per wall per
     * frame — 9,400 for a corridor, before anything else drew. Repeat
     * patterns push that work into the compositor and make the cost of a
     * 30,000px wall identical to the cost of a doorstep. */
    var sl = slicesOf(ctx, name);
    var cw = Math.max(0, r.w - l - ri), ch = Math.max(0, r.h - t - b);
    var x0 = r.x, x1 = r.x + l, x2 = r.x + l + cw;
    var y0 = r.y, y1 = r.y + t, y2 = r.y + t + ch;

    if (sl.tl) ctx.drawImage(sl.tl, x0, y0);
    if (sl.tr) ctx.drawImage(sl.tr, x2, y0);
    if (sl.bl) ctx.drawImage(sl.bl, x0, y2);
    if (sl.br) ctx.drawImage(sl.br, x2, y2);
    fillPat(ctx, sl.tmP, x1, y0, cw, t);
    fillPat(ctx, sl.bmP, x1, y2, cw, b);
    fillPat(ctx, sl.mlP, x0, y1, l, ch);
    fillPat(ctx, sl.mrP, x2, y1, ri, ch);
    fillPat(ctx, sl.mmP, x1, y1, cw, ch);
    return true;
  };

  /* Fill a rect by repeating a whole image, in one canvas op. Used for long
   * runs of the same thing — spike beds especially, which can be 1,800px of
   * identical teeth. */
  Skin.fillTile = function (ctx, name, r) {
    var im = imgs[name], m = meta[name];
    if (!im) return false;
    if (!m._pat) {
      try { m._pat = ctx.createPattern(im, 'repeat'); } catch (e) { return false; }
    }
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.fillStyle = m._pat;
    ctx.fillRect(0, 0, r.w, r.h);
    ctx.restore();
    return true;
  };

  /* Horizontally tiled strip, for parallax city layers. Draws only the
   * columns the camera can actually see. */
  Skin.drawTiledX = function (ctx, name, x0, x1, y, h) {
    var im = imgs[name];
    if (!im) return false;
    var w = im.width;
    var scale = h ? h / im.height : 1;
    var tw = w * scale;
    var start = Math.floor(x0 / tw) * tw;
    for (var x = start; x < x1; x += tw) {
      ctx.drawImage(im, x, y, tw, im.height * scale);
    }
    return true;
  };

  T.Skin = Skin;
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/physics.js */
/* physics.js — AABB sweeping, raycasts, and the rigid-pendulum integrator.
 * Pure math: no DOM, no canvas. Shared by the game and the headless test.
 *
 * ---- on the scratch objects ---------------------------------------------
 * Everything below runs inside the tick loop, several times per body per
 * sub-step, and every one of these used to hand back a freshly allocated
 * object. Two bodies at 60 ticks a second with two sub-steps each is a few
 * thousand short-lived objects a second — free on a desktop, and on a low-end
 * machine a minor GC every couple of seconds, which is a dropped frame you can
 * see. Since the numbers are identical either way, this is pure win: the
 * simulation is bit-for-bit what it was, it just stops making litter.
 *
 * The contract, which is the whole reason this is safe: a returned scratch is
 * valid until the NEXT call to the same function. Nothing here is re-entrant —
 * no sweep calls a sweep, no raycast calls a raycast — and every caller reads
 * what it needs before calling again. Anything that has to KEEP a rect owns
 * its own copy; World.buildTargets is the one place that does, and it says so.
 */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M, Tg = T.Trig;

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /* Grow a rect into a destination the caller owns. Both hot callers — the
   * enemy raycast targets and the safe-ground probe — go through this. */
  function inflateInto(out, r, n) {
    out.x = r.x - n; out.y = r.y - n;
    out.w = r.w + n * 2; out.h = r.h + n * 2;
    return out;
  }

  /* Deliberately still allocates, and deliberately still here. It has no
   * callers left in the hot path, so the allocation costs nothing — and a
   * version of it that quietly handed back shared scratch would be a trap for
   * whoever reaches for the obvious-looking name next. Scratch is opt-in. */
  function inflate(r, n) { return inflateInto({}, r, n); }

  /* Move an AABB by (dx,dy) against a list of solid rects, resolving X then Y
   * in small sub-steps so fast movement can't tunnel through thin geometry. */
  var _b = { x: 0, y: 0, w: 0, h: 0 };
  var _res = { x: 0, y: 0, hitX: 0, hitY: 0 };

  function sweep(box, dx, dy, solids) {
    var b = _b, res = _res;
    b.x = box.x; b.y = box.y; b.w = box.w; b.h = box.h;
    res.x = b.x; res.y = b.y; res.hitX = 0; res.hitY = 0;
    var mag = Math.max(Math.abs(dx), Math.abs(dy));
    var steps = Math.max(1, Math.ceil(mag / 6));
    var sx = dx / steps, sy = dy / steps;
    var i, k, s;

    for (i = 0; i < steps; i++) {
      if (sx !== 0) {
        b.x += sx;
        for (k = 0; k < solids.length; k++) {
          s = solids[k];
          if (overlap(b, s)) {
            b.x = sx > 0 ? s.x - b.w : s.x + s.w;
            res.hitX = sx > 0 ? 1 : -1;
          }
        }
      }
      if (sy !== 0) {
        b.y += sy;
        for (k = 0; k < solids.length; k++) {
          s = solids[k];
          if (overlap(b, s)) {
            b.y = sy > 0 ? s.y - b.h : s.y + s.h;
            res.hitY = sy > 0 ? 1 : -1;
          }
        }
      }
    }
    res.x = b.x; res.y = b.y;
    return res;
  }

  var _probe = { x: 0, y: 0, w: 0, h: 2 };
  function onGround(box, solids) {
    var probe = _probe;
    probe.x = box.x + 1; probe.y = box.y + box.h; probe.w = box.w - 2;
    for (var k = 0; k < solids.length; k++) if (overlap(probe, solids[k])) return solids[k];
    return null;
  }

  /* Ray vs AABB (slab method). Returns entry distance t along a unit dir, or -1. */
  function rayRect(ox, oy, dx, dy, r) {
    var t0 = 0, t1 = Infinity, inv, a, b, tmp;
    // X slab
    if (Math.abs(dx) < 1e-8) {
      if (ox < r.x || ox > r.x + r.w) return -1;
    } else {
      inv = 1 / dx;
      a = (r.x - ox) * inv; b = (r.x + r.w - ox) * inv;
      if (a > b) { tmp = a; a = b; b = tmp; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) return -1;
    }
    // Y slab
    if (Math.abs(dy) < 1e-8) {
      if (oy < r.y || oy > r.y + r.h) return -1;
    } else {
      inv = 1 / dy;
      a = (r.y - oy) * inv; b = (r.y + r.h - oy) * inv;
      if (a > b) { tmp = a; a = b; b = tmp; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) return -1;
    }
    return t0 >= 0 ? t0 : (t1 >= 0 ? 0 : -1);
  }

  /* Nearest hit among a list of {rect, ref, kind} entries.
   *
   * The hit record is scratch (see the header). Every caller either reads it
   * immediately or copies the fields it wants — stickEnemy compares four casts
   * and keeps the best, and it keeps NUMBERS, not the record. */
  var _hit = { t: 0, x: 0, y: 0, target: null };

  function raycast(ox, oy, dx, dy, maxDist, targets) {
    var best = null, bt = maxDist, i, t;
    for (i = 0; i < targets.length; i++) {
      t = rayRect(ox, oy, dx, dy, targets[i].rect);
      if (t >= 0 && t <= bt) { bt = t; best = targets[i]; }
    }
    if (!best) return null;
    _hit.t = bt;
    _hit.x = ox + dx * bt;
    _hit.y = oy + dy * bt;
    _hit.target = best;
    return _hit;
  }

  /* ---- rigid pendulum -------------------------------------------------
   * Player position is anchor + L * (sin t, cos t): theta 0 hangs straight
   * down, theta grows clockwise-on-screen (to the right and up). */
  function pendulumPos(web, out) {
    out.x = web.ax + web.L * Tg.sin(web.theta);
    out.y = web.ay + web.L * Tg.cos(web.theta);
    return out;
  }

  /* theta'' = -(g/L) sin(theta) - damp*theta' + (aInput * cos(theta))/L */
  function pendulumStep(web, dt, inputAccelX) {
    var alpha = -(C.GRAVITY / web.L) * Tg.sin(web.theta)
      - C.PEND_DAMP * web.omega
      + (inputAccelX * Tg.cos(web.theta)) / web.L;
    web.omega = M.clamp(web.omega + alpha * dt, -C.MAX_OMEGA, C.MAX_OMEGA);
    web.theta += web.omega * dt;
  }

  /* velocity <-> angular velocity conversions (momentum carry-over) */
  function velocityToOmega(web, vx, vy) {
    return (vx * Tg.cos(web.theta) - vy * Tg.sin(web.theta)) / web.L;
  }

  function omegaToVelocity(web, out) {
    var s = web.omega * web.L;
    out.x = s * Tg.cos(web.theta);
    out.y = -s * Tg.sin(web.theta);
    return out;
  }

  function angleFromAnchor(ax, ay, px, py) {
    return Tg.atan2(px - ax, py - ay);
  }

  T.Physics = {
    overlap: overlap,
    inflate: inflate,
    inflateInto: inflateInto,
    sweep: sweep,
    onGround: onGround,
    rayRect: rayRect,
    raycast: raycast,
    pendulumPos: pendulumPos,
    pendulumStep: pendulumStep,
    velocityToOmega: velocityToOmega,
    omegaToVelocity: omegaToVelocity,
    angleFromAnchor: angleFromAnchor
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/player.js */
/* player.js — the figure: ground/air movement, jump, and the swing.
 * Firing decisions live in world.js (they need anchors + enemies); this file
 * owns everything about how the body moves once a web exists or doesn't.
 *
 * The swing is a rigid pendulum in theta/L (see physics.js) but the rope is a
 * rope, not a welded rod: it only pulls. Whenever geometry knocks the body off
 * its arc the rope goes SLACK and normal platformer physics take over, then it
 * snaps TAUT again the moment the body reaches full extension. That single rule
 * is what makes ground skims at the bottom of an arc keep their momentum and
 * stops a wall clip from leaving you dead-hanging in mid air. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M, Ph = T.Physics, Tg = T.Trig;

  var _p = { x: 0, y: 0 }, _v = { x: 0, y: 0 };

  function Player(x, y, index) {
    this.w = C.PLAYER_W;
    this.h = C.PLAYER_H;
    /* Slot in world.players. It is the player's identity everywhere: the
     * input array is indexed by it, the collision pass iterates by it, and
     * the renderer picks a colour from it. Nothing anywhere may key off
     * "is this me" — that is the one fact clients disagree about. */
    this.index = index || 0;
    this.name = 'P' + ((index || 0) + 1);
    this.spawnX = x;
    this.spawnY = y;
    this.deaths = 0;
    /* Collision scratch, owned by this body. box() used to build a fresh rect
     * on every call and it is called a dozen times per sub-step; the wall probe
     * built two more. One rect per body, refreshed in place, is the same
     * numbers with none of the garbage. Two bodies never share one, so
     * overlap(a.box(), b.box()) still compares two distinct rects. */
    this._box = { x: 0, y: 0, w: this.w, h: this.h };
    this._wl = { x: 0, y: 0, w: C.WALL_PROBE, h: 0 };
    this._wr = { x: 0, y: 0, w: C.WALL_PROBE, h: 0 };
    this.resetRun();
    this.reset(x, y);
  }

  /* Cleared once per round rather than once per attempt: a death inside a
   * round puts the body back on the spawn, it does not un-finish you. */
  Player.prototype.resetRun = function () {
    this.finished = false;      // reached the goal
    this.out = false;           // eliminated for this round (versus)
    this.finishTime = 0;
    this.penalty = 0;
    this.thwips = 0;
    this.misses = 0;
    this.deaths = 0;
  };

  /* Simulated this tick? A finished or eliminated body is frozen where it
   * stands: still drawn, still solid in co-op, but no longer taking input. */
  Player.prototype.active = function () { return !this.finished && !this.out; };

  Player.prototype.reset = function (x, y) {
    this.x = x - this.w * 0.5;
    this.y = y - this.h;
    // where the body was at the end of the previous tick, for render
    // interpolation. A teleport must not be interpolated, so it snaps here.
    this.px = this.x;
    this.py = this.y;
    this.vx = 0; this.vy = 0;
    this.grounded = false;
    this.wasGrounded = false;
    this.web = null;
    this.facing = 1;
    this.missCd = 0;
    this.stun = 0;
    this.invuln = 0;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.runPhase = 0;
    this.lean = 0;
    this.armAim = -Math.PI / 2;
    this.landImpact = 0;
    this.wallDir = 0;        // -1 wall on the left, 1 on the right, 0 none
    this.wallCoyote = 0;
    this.wallLock = 0;       // brief window where input can't cancel a kick
    this.sliding = false;
    this.boostCd = 0;
  };

  /* Called by the world once per tick, before anything moves. */
  Player.prototype.snapshot = function () {
    this.px = this.x;
    this.py = this.y;
  };

  Player.prototype.cx = function () { return this.x + this.w * 0.5; };
  Player.prototype.cy = function () { return this.y + this.h * 0.5; };
  /* Valid until the next call on THIS body. Nothing keeps one. */
  Player.prototype.box = function () {
    var b = this._box;
    b.x = this.x; b.y = this.y; b.w = this.w; b.h = this.h;
    return b;
  };
  Player.prototype.speed = function () { return M.len(this.vx, this.vy); };
  Player.prototype.airborne = function () { return !this.grounded; };
  Player.prototype.swinging = function () { return !!this.web && this.web.taut; };

  Player.prototype.attach = function (ax, ay, ref) {
    var cx = this.cx(), cy = this.cy();
    var L = Math.max(C.MIN_ROPE, M.dist(ax, ay, cx, cy));
    var web = {
      ax: ax, ay: ay, L: L, ref: ref, taut: true,
      theta: Ph.angleFromAnchor(ax, ay, cx, cy),
      omega: 0, age: 0, hold: 0, wobble: 1, snap: 0, stall: 0
    };
    // carry momentum: the tangential part of current velocity becomes spin
    web.omega = M.clamp(Ph.velocityToOmega(web, this.vx, this.vy), -C.MAX_OMEGA, C.MAX_OMEGA);
    this.web = web;
    Ph.omegaToVelocity(web, _v);
    this.vx = _v.x; this.vy = _v.y;
    this.grounded = false;
    this.coyote = 0;
    return web;
  };

  /* Convert spin back into linear velocity tangent to the arc. */
  Player.prototype.detach = function () {
    var web = this.web;
    if (!web) return;
    if (web.taut) {
      Ph.omegaToVelocity(web, _v);
      this.vx = _v.x;
      this.vy = _v.y;
    }
    this.web = null;
    this.coyote = 0;
    this.clampSpeed();
  };

  Player.prototype.clampSpeed = function () {
    var s = M.len(this.vx, this.vy);
    if (s > C.MAX_SPEED) {
      var k = C.MAX_SPEED / s;
      this.vx *= k; this.vy *= k;
    }
  };

  Player.prototype.hurt = function (dirX, world) {
    if (this.invuln > 0) return false;
    this.invuln = C.HIT_INVULN;
    this.stun = C.STUN_TIME;
    if (this.web) { this.detach(); world.emit('release', null, this); }
    this.vx = dirX * 340;
    this.vy = -260;
    world.emit('hurt', null, this);
    world.shakeAdd(7, this);
    world.addPenalty(C.HIT_PENALTY, this);
    return true;
  };

  /* Which side, if any, has a wall within WALL_PROBE of the body. Checked
   * against a slice of the torso rather than the whole box so a ledge you are
   * already standing on can never read as a wall. */
  Player.prototype.wallSide = function (solids) {
    var i, s;
    var yTop = this.y + 4, hh = this.h - 8;
    var left = this._wl, right = this._wr;
    left.x = this.x - C.WALL_PROBE; left.y = yTop; left.h = hh;
    right.x = this.x + this.w; right.y = yTop; right.h = hh;
    for (i = 0; i < solids.length; i++) {
      s = solids[i];
      if (Ph.overlap(right, s)) return 1;
      if (Ph.overlap(left, s)) return -1;
    }
    return 0;
  };

  /* A pad overwrites velocity rather than adding to it, so its exit speed is a
   * promise you can route around. It also cuts any live rope: while taut, the
   * pendulum re-derives velocity from omega every step, so a pad that only set
   * vx/vy would do nothing at all. */
  Player.prototype.applyBoost = function (pad, world) {
    if (this.boostCd > 0) return false;
    this.boostCd = C.BOOST_CD;
    if (this.web) { this.detach(); world.emit('release', {}, this); }
    this.vx = pad.dx * pad.power;
    this.vy = pad.dy * pad.power;
    this.grounded = false;
    this.coyote = 0;
    this.wallLock = C.WALL_JUMP_LOCK;
    this.clampSpeed();
    world.emit('boost', { x: pad.x + pad.w * 0.5, y: pad.y + pad.h * 0.5, pad: pad }, this);
    return true;
  };

  Player.prototype.update = function (dt, input, world) {
    var solids = world.solids;

    this.missCd = Math.max(0, this.missCd - dt);
    this.stun = Math.max(0, this.stun - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.landImpact = Math.max(0, this.landImpact - dt * 4);
    this.wallLock = Math.max(0, this.wallLock - dt);
    this.boostCd = Math.max(0, this.boostCd - dt);

    var moveX = 0;
    if (this.stun <= 0 && this.wallLock <= 0) {
      moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    }

    if (input.jumpPressed) this.jumpBuf = C.JUMP_BUFFER;
    this.jumpBuf = Math.max(0, this.jumpBuf - dt);

    this.wasGrounded = this.grounded;

    if (this.web) {
      this.web.age += dt;
      this.web.wobble *= Tg.DECAY_PER_STEP;
      this.web.snap = Math.max(0, this.web.snap - dt * 5);
      if (this.web.taut) this.updateTaut(dt, moveX, world, solids);
      else {
        this.updateFree(dt, moveX, input, world, solids);
        this.tryCatch(world, solids);
      }
      // Safety valve: a web that is jammed against geometry and going nowhere
      // comes loose. Without this you can wedge into an inside corner and hang
      // there forever, which is the one failure state with no way out.
      if (this.web && this.web.stall > 0.45) {
        this.detach();
        world.emit('release', null, this);
      }
    } else {
      this.updateFree(dt, moveX, input, world, solids);
    }

    if (moveX !== 0) this.facing = moveX;
    else if (this.swinging()) this.facing = this.vx >= 0 ? 1 : -1;

    // run cycle + body lean, used purely by the renderer
    if (this.grounded) this.runPhase += Math.abs(this.vx) * dt * 0.045;
    var leanTarget = this.swinging() ? M.clamp(-this.web.theta * 0.9, -1.1, 1.1)
      : M.clamp(this.vx / 900, -0.5, 0.5);
    this.lean = M.lerp(this.lean, leanTarget, Math.min(1, dt * 12));

    if (this.web) this.armAim = Tg.atan2(this.web.ay - this.cy(), this.web.ax - this.cx());
    else this.armAim = Tg.atan2(input.aimY - this.cy(), input.aimX - this.cx());

    this.clampSpeed();
  };

  /* ---- free body: running, jumping, falling (also used while rope is slack) */
  Player.prototype.updateFree = function (dt, moveX, input, world, solids) {
    var accel = this.grounded ? C.RUN_ACCEL : C.AIR_ACCEL;
    var maxH = this.grounded ? C.RUN_MAX : C.AIR_MAX;
    var wallOk = !!(world.mode && world.mode.wallJump);

    if (moveX !== 0) {
      // never fight the player's own momentum: accelerate only when under the
      // cap or when the input opposes travel, and never clamp a fast slide down
      if (M.sign(this.vx) !== moveX || Math.abs(this.vx) < maxH) {
        this.vx += moveX * accel * dt;
        if (M.sign(this.vx) === moveX && Math.abs(this.vx) > maxH) {
          this.vx = M.sign(this.vx) * Math.max(maxH, Math.abs(this.vx));
        }
      }
    } else if (this.grounded) {
      this.vx = M.approach(this.vx, 0, C.GROUND_FRICTION * dt);
    }

    if (this.grounded) this.coyote = C.COYOTE;
    else this.coyote = Math.max(0, this.coyote - dt);

    /* Wall contact. wallDir stays latched for WALL_COYOTE after you leave the
     * surface, so a kick thrown a frame or two late still comes out — the same
     * forgiveness the ground jump already gets. */
    this.sliding = false;
    var touching = (wallOk && !this.grounded && !this.web) ? this.wallSide(solids) : 0;
    if (touching !== 0) {
      this.wallDir = touching;
      this.wallCoyote = C.WALL_COYOTE;
      // hug it only while actively pressing in and already on the way down
      if (moveX === touching && this.vy > C.WALL_SLIDE_MIN_VY) this.sliding = true;
    } else {
      this.wallCoyote = Math.max(0, this.wallCoyote - dt);
      if (this.wallCoyote <= 0) this.wallDir = 0;
    }

    if (this.jumpBuf > 0 && this.stun <= 0) {
      if (this.coyote > 0) {
        this.vy = C.JUMP_VEL;
        this.jumpBuf = 0; this.coyote = 0;
        this.grounded = false;
        world.emit('jump', null, this);
      } else if (wallOk && this.wallDir !== 0 && this.wallCoyote > 0) {
        // kick away from the wall, and lock steering briefly so the arc reads
        this.vx = -this.wallDir * C.WALL_JUMP_VX;
        this.vy = C.WALL_JUMP_VY;
        this.jumpBuf = 0;
        this.wallCoyote = 0;
        this.wallLock = C.WALL_JUMP_LOCK;
        this.facing = -this.wallDir;
        this.sliding = false;
        world.emit('walljump', {
          x: this.x + (this.wallDir > 0 ? this.w : 0), y: this.cy(), dir: this.wallDir
        }, this);
        this.wallDir = 0;
      }
    }
    // short-hop: cut the rise when the button is let go early
    if (!input.jumpHeld && this.vy < -180) this.vy *= Tg.DECAY_PER_STEP;

    this.vy = Math.min(C.TERMINAL_VY, this.vy + C.GRAVITY * dt);
    if (this.sliding && this.vy > C.WALL_SLIDE_VY) this.vy = C.WALL_SLIDE_VY;

    var r = Ph.sweep(this.box(), this.vx * dt, this.vy * dt, solids);
    this.x = r.x; this.y = r.y;
    if (r.hitX) this.vx = 0;

    var hard = false;
    if (r.hitY > 0) {
      if (this.vy > 260) hard = true;
      this.vy = 0;
    } else if (r.hitY < 0) {
      this.vy = Math.max(0, this.vy);
    }

    this.grounded = !!Ph.onGround(this.box(), solids) && this.vy >= 0;

    if (this.grounded && !this.wasGrounded) {
      this.landImpact = hard ? 1 : 0.35;
      world.emit('land', this.landImpact, this);
      if (hard) world.shakeAdd(M.clamp(4 + Math.abs(this.vx) * 0.006, 4, 9), this);
    }
  };

  /* ---- taut rope: the pendulum proper -------------------------------- */
  Player.prototype.updateTaut = function (dt, moveX, world, solids) {
    var web = this.web;

    Ph.pendulumStep(web, dt, moveX * C.PUMP_ACCEL);
    Ph.pendulumPos(web, _p);

    var r = Ph.sweep(this.box(), _p.x - this.w * 0.5 - this.x, _p.y - this.h * 0.5 - this.y, solids);
    this.x = r.x; this.y = r.y;

    Ph.omegaToVelocity(web, _v);
    this.vx = _v.x; this.vy = _v.y;
    this.grounded = false;

    if (!r.hitX && !r.hitY) { web.stall = 0; return; }

    {
      // knocked off the arc: the rope can't push, so it goes slack and normal
      // physics take over with whatever velocity the surface allowed through
      var smack = r.hitX && Math.abs(this.vx) > 250;
      web.stall = this.speed() < 60 ? web.stall + dt : 0;
      if (r.hitX) this.vx = 0;
      if (r.hitY) { if (this.vy > 320) world.emit('scuff', null, this); this.vy = 0; }
      web.taut = false;
      web.omega = 0;
      this.grounded = !!Ph.onGround(this.box(), solids);
      // a face-first wall hit tears the web loose instead of leaving you
      // dangling against the bricks; grazes and floor skims keep it
      if (smack) { this.detach(); world.emit('release', null, this); world.shakeAdd(4, this); }
    }
  };

  /* ---- slack rope: catch at full extension --------------------------- */
  Player.prototype.tryCatch = function (world, solids) {
    var web = this.web;
    var cx = this.cx(), cy = this.cy();
    var d = M.dist(web.ax, web.ay, cx, cy);
    if (d <= web.L) return;

    // Pull back onto the circle, as far as geometry allows. If a wall keeps the
    // body outside full extension the rope stays slack — but it must never
    // stretch, so past a hard limit the web simply tears loose.
    var nx = (cx - web.ax) / d, ny = (cy - web.ay) / d;
    var tx = web.ax + nx * web.L, ty = web.ay + ny * web.L;
    var r = Ph.sweep(this.box(), tx - this.w * 0.5 - this.x, ty - this.h * 0.5 - this.y, solids);
    this.x = r.x; this.y = r.y;
    d = M.dist(web.ax, web.ay, this.cx(), this.cy());
    if (d > web.L * (1 + C.ROPE_BREAK_SLACK)) {
      this.detach();
      world.emit('release', null, this);
      return;
    }
    if (d > web.L + 2) {                       // pinned short of the arc: stay slack
      web.stall += 1 / 120;
      return;
    }
    web.stall = 0;

    web.theta = Ph.angleFromAnchor(web.ax, web.ay, this.cx(), this.cy());
    // inelastic catch: the radial part of the velocity is eaten by the rope,
    // the tangential part becomes spin, so the swing picks up seamlessly
    var radial = this.vx * nx + this.vy * ny;
    web.omega = M.clamp(Ph.velocityToOmega(web, this.vx, this.vy), -C.MAX_OMEGA, C.MAX_OMEGA);
    web.taut = true;
    web.snap = M.clamp(Math.abs(radial) / 700, 0.15, 1);
    Ph.omegaToVelocity(web, _v);
    this.vx = _v.x; this.vy = _v.y;
    this.grounded = false;
    if (radial > 260) world.emit('taut', { r: web.snap }, this);
  };

  T.Player = Player;
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/enemies.js */
/* enemies.js — patrol grunt, ranged shooter, armored blocker.
 * Webbing an enemy pins it to the nearest surface for the rest of the attempt;
 * nobody dies, they just stop being part of the encounter. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M, Ph = T.Physics;

  var SIZES = {
    grunt: { w: 24, h: 34 },
    shooter: { w: 26, h: 36 },
    armor: { w: 38, h: 44 }
  };

  /* `seed` gives this unit its own PRNG stream. It is derived from the match
   * seed and the unit's slot in the level, never drawn from a shared
   * generator, so the stagger on a patrol is the same on every client and the
   * same on every attempt — a retry faces the encounter it just lost to, not
   * a reshuffled one. */
  function Enemy(def, seed) {
    this.type = def.type;
    var s = SIZES[def.type] || SIZES.grunt;
    this.w = def.w || s.w;
    this.h = def.h || s.h;
    this.spawnX = def.x - this.w * 0.5;
    this.spawnY = def.y - this.h;
    this.minX = def.minX != null ? def.minX : this.spawnX - 110;
    this.maxX = def.maxX != null ? def.maxX : this.spawnX + 110;
    this.dir0 = def.dir || 1;
    this.webbable = def.type !== 'armor';
    this.seed = (seed >>> 0) || 1;
    // collision scratch owned by this unit — see the note on Player.box
    this._box = { x: 0, y: 0, w: this.w, h: this.h };
    this._probe = { x: 0, y: 0, w: 6, h: 6 };
    this._wall = { x: 0, y: 0, w: this.w, h: this.h - 4 };
    this.reset();
  }

  Enemy.prototype.reset = function () {
    var rnd = new M.Rand(this.seed);
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.dir = this.dir0;
    this.vx = 0; this.vy = 0;
    this.stuck = false;
    this.stuckDir = 'down';
    this.stuckAge = 0;
    this.strand = null;
    this.webFrom = null;      // where the shot was fired from, for the strand
    this.state = 'idle';
    this.timer = 0.4 + rnd.float() * 0.6;
    this.aimX = 0; this.aimY = 0;
    this.flash = 0;
    this.phase = rnd.float() * 6.28;
  };

  Enemy.prototype.box = function () {
    var b = this._box;
    b.x = this.x; b.y = this.y; b.w = this.w; b.h = this.h;
    return b;
  };
  Enemy.prototype.cx = function () { return this.x + this.w * 0.5; };
  Enemy.prototype.cy = function () { return this.y + this.h * 0.5; };

  Enemy.prototype.update = function (dt, world) {
    this.flash = Math.max(0, this.flash - dt * 3);
    if (this.stuck) { this.stuckAge += dt; return; }
    this.phase += dt;

    if (this.type === 'grunt') this.patrol(dt, world, C.GRUNT_SPEED);
    else if (this.type === 'armor') this.patrol(dt, world, C.ARMOR_SPEED);
    else if (this.type === 'shooter') this.aimAndFire(dt, world);
  };

  Enemy.prototype.patrol = function (dt, world, speed) {
    this.vx = this.dir * speed;
    var next = this.x + this.vx * dt;
    // turn at the patrol bounds or at a ledge / wall
    if (next < this.minX) { next = this.minX; this.dir = 1; }
    else if (next + this.w > this.maxX) { next = this.maxX - this.w; this.dir = -1; }

    var probe = this._probe;
    probe.x = this.dir > 0 ? next + this.w - 2 : next - 4;
    probe.y = this.y + this.h;
    var footing = false, k;
    for (k = 0; k < world.solids.length; k++) {
      if (Ph.overlap(probe, world.solids[k])) { footing = true; break; }
    }
    var wall = this._wall;
    wall.x = next; wall.y = this.y + 2;
    for (k = 0; k < world.solids.length; k++) {
      if (Ph.overlap(wall, world.solids[k])) { footing = false; break; }
    }
    if (footing) this.x = next;
    else this.dir *= -1;

    // stay glued to the floor (also snaps a sloppily placed spawn down onto it)
    this.vy = Math.min(900, this.vy + C.GRAVITY * dt);
    var r = Ph.sweep(this.box(), 0, this.vy * dt, world.solids);
    this.y = r.y;
    if (r.hitY) this.vy = 0;
  };

  /* Who this unit is shooting at. With more than one player in the world the
   * answer has to come from the sim and nothing else — picking "the local
   * player" would have every client aiming at a different target and the two
   * simulations would part company on the first bullet. Nearest wins, ties
   * broken by slot order. */
  Enemy.prototype.aimAndFire = function (dt, world) {
    var p = world.nearestPlayer(this.cx(), this.cy());
    if (!p) return;
    var dx = p.cx() - this.cx(), dy = p.cy() - this.cy();
    var d = M.len(dx, dy);
    this.dir = dx >= 0 ? 1 : -1;

    if (this.state === 'idle') {
      this.timer -= dt;
      if (this.timer <= 0 && d < C.SHOOTER_RANGE && world.hasLineOfSight(this.cx(), this.cy(), p.cx(), p.cy())) {
        this.state = 'windup';
        this.timer = C.SHOOTER_WINDUP;
        // locks onto the player's position at the start of the tell
        this.aimX = p.cx(); this.aimY = p.cy();
        world.emit('telegraph', this);
      }
    } else if (this.state === 'windup') {
      this.timer -= dt;
      if (this.timer <= 0) {
        var ax = this.aimX - this.cx(), ay = this.aimY - this.cy();
        var al = M.len(ax, ay) || 1;
        world.spawnBullet(this.cx() + (ax / al) * 22, this.cy() + (ay / al) * 22,
          (ax / al) * C.BULLET_SPEED, (ay / al) * C.BULLET_SPEED);
        this.state = 'idle';
        this.timer = C.SHOOTER_RELOAD;
      }
    }
  };

  T.Enemy = Enemy;
  T.ENEMY_SIZES = SIZES;

  /* Pin to the closest solid surface around the enemy. */
  T.stickEnemy = function (e, world) {
    var cx = e.cx(), cy = e.cy();
    var dirs = [
      { n: 'down', dx: 0, dy: 1 },
      { n: 'up', dx: 0, dy: -1 },
      { n: 'left', dx: -1, dy: 0 },
      { n: 'right', dx: 1, dy: 0 }
    ];
    var best = null, i, hit;
    for (i = 0; i < dirs.length; i++) {
      hit = Ph.raycast(cx, cy, dirs[i].dx, dirs[i].dy, C.STICK_SEARCH, world.rayTargetsSolid);
      if (hit && (!best || hit.t < best.t)) { best = { t: hit.t, d: dirs[i], x: hit.x, y: hit.y }; }
    }
    e.stuck = true;
    e.stuckAge = 0;
    e.vx = 0; e.vy = 0;
    if (best) {
      e.stuckDir = best.d.n;
      if (best.d.n === 'down') e.y = best.y - e.h;
      else if (best.d.n === 'up') e.y = best.y;
      else if (best.d.n === 'left') e.x = best.x;
      else e.x = best.x - e.w;
      e.strand = null;
    } else {
      // nothing close enough: leave them dangling from a strand overhead
      e.stuckDir = 'air';
      hit = Ph.raycast(cx, cy, 0, -1, 900, world.rayTargetsSolid);
      e.strand = hit ? { x: hit.x, y: hit.y } : { x: cx, y: cy - 120 };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/levels.js */
/* levels.js — the level kit, the registry, and the three original layouts.
 *
 * Levels are registered under a string id and looked up by id, so one layout
 * can serve more than one mode: CLASSIC's three levels are also FAST's maps
 * 18-20, from a single definition, playing by whatever rules the mode sets.
 * The other packs (levels-fast.js, levels-big.js) register into this same
 * table using the kit exported at the bottom.
 *
 * Anchor points are the ONLY webbable geometry (yellow rings and studded
 * girders) so route-reading stays legible at speed.
 *
 * The one rule the horizontal layouts obey: a ring line sits ~CLEAR px above
 * the floor it spans, and it rises BEFORE the floor steps up. A swing bottoms
 * out roughly `rope length` below its anchor, so that spacing is what keeps
 * arcs skimming over platform tops instead of slamming into their faces. Rings
 * are spaced well inside WEB_RANGE, which leaves room to skip one or two — that
 * is where the speedrun routing lives. Obstacles are kept out of the main
 * corridor and put on the alternate routes (the ground below, the girders
 * above). */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M, Tg = T.Trig;

  /* Vertical gap from a ring line down to the floor it spans. Must exceed the
   * longest rope players actually swing on (~340) or arcs bottom out into the
   * terrain. Steps up are led by ~520px so the corridor is already high by the
   * time a rope attached before the step swings past it. */
  var CLEAR = 400;

  /* The exit door on every horizontal map. Sized to be unmistakable at speed
   * and to be hit rather than threaded. */
  var DOOR_W = 104, DOOR_H = 132;

  /* ---- the kit --------------------------------------------------------- */

  function solid(x, y, w, h, kind) {
    return { x: x, y: y, w: w, h: h, kind: kind || 'block' };
  }

  /* A ring. `o.fuse` makes it snap after that many seconds of load (true =
   * the default fuse); `o.move` sends it sliding along (dx,dy) on a sine. */
  function ring(x, y, o) {
    var r = { x: x - 17, y: y - 17, w: 34, h: 34, solid: false, kind: 'ring' };
    if (o) {
      if (o.fuse) r.fuse = o.fuse === true ? C.FUSE_DEFAULT : o.fuse;
      if (o.move) {
        r.move = {
          dx: o.move.dx || 0, dy: o.move.dy || 0,
          period: o.move.period || 3, phase: o.move.phase || 0
        };
        r.bx = r.x; r.by = r.y;
      }
    }
    return r;
  }

  function beam(x, y, w, h, o) {
    var b = { x: x, y: y, w: w, h: h || 24, solid: true, kind: 'beam' };
    if (o && o.move) {
      b.move = {
        dx: o.move.dx || 0, dy: o.move.dy || 0,
        period: o.move.period || 3, phase: o.move.phase || 0
      };
      b.bx = b.x; b.by = b.y;
      b.solid = false;         // a moving solid would crush the sweep; keep it webbable-only
    }
    return b;
  }

  function hazard(x, y, w, h) {
    return { x: x, y: y, w: w, h: h, kind: 'spike' };
  }

  function enemy(type, x, y, minX, maxX) {
    return { type: type, x: x, y: y, minX: minX, maxX: maxX };
  }

  /* Directional pad: touching it sets velocity along (dx,dy) at `power`.
   * It overwrites rather than adds, so a pad is a promise about exit speed. */
  function boost(x, y, w, h, dx, dy, power) {
    var l = M.len(dx, dy) || 1;
    return {
      x: x, y: y, w: w, h: h, kind: 'boost',
      dx: dx / l, dy: dy / l, power: power || 1000
    };
  }

  /* Walk a polyline and drop a ring roughly every `spacing` px, with a gentle
   * sine wobble so the line never looks like it came off a ruler. */
  function ringPath(pts, spacing, amp, seed, o) {
    var out = [], i, ax, ay, bx, by, segLen, n, j, t, x, y, travelled = 0;
    amp = amp || 0;
    var rnd = M.rng(seed || 7);
    for (i = 0; i < pts.length - 1; i++) {
      ax = pts[i].x; ay = pts[i].y; bx = pts[i + 1].x; by = pts[i + 1].y;
      segLen = M.dist(ax, ay, bx, by);
      n = Math.max(1, Math.round(segLen / spacing));
      for (j = 0; j < n; j++) {
        t = j / n;
        x = M.lerp(ax, bx, t);
        y = M.lerp(ay, by, t);
        travelled += segLen / n;
        if (amp) y += Tg.sin(travelled * 0.011 + rnd() * 0.5) * amp;
        out.push(ring(Math.round(x), Math.round(y), o));
      }
    }
    out.push(ring(Math.round(pts[pts.length - 1].x), Math.round(pts[pts.length - 1].y), o));
    return out;
  }

  /* The vertical equivalent: a climbing line up a tower, zig-zagging around a
   * centre so consecutive rings are never straight overhead (a rope thrown
   * straight up has no arc in it, and you just hang). */
  function ringLadder(cx, yBottom, yTop, spacing, spread, seed, o) {
    var out = [], rnd = M.rng(seed || 3), y = yBottom, i = 0;
    while (y > yTop) {
      var side = (i % 2 === 0 ? 1 : -1);
      var jitter = (rnd() - 0.5) * spread * 0.35;
      out.push(ring(Math.round(cx + side * spread * (0.55 + rnd() * 0.45) + jitter),
        Math.round(y), o));
      y -= spacing * (0.85 + rnd() * 0.3);
      i++;
    }
    return out;
  }

  var kit = {
    solid: solid, ring: ring, beam: beam, hazard: hazard, enemy: enemy,
    boost: boost, ringPath: ringPath, ringLadder: ringLadder, CLEAR: CLEAR,
    /* floor plates: [x0, x1, top] — the gaps between them are the pits */
    floors: function (list, bottom) {
      return list.map(function (f) {
        return solid(f[0], f[2], f[1] - f[0], bottom - f[2], 'ground');
      });
    }
  };

  /* ---- registry -------------------------------------------------------- */

  var REG = {}, ORDER = [];

  function register(def) {
    REG[def.id] = def;
    if (ORDER.indexOf(def.id) < 0) ORDER.push(def.id);
  }

  function meta(id) { return REG[id] || null; }

  /* Every rect the level owns, including where moving pieces travel to. */
  function spanAll(def) {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    function span(r) {
      minX = Math.min(minX, r.x); maxX = Math.max(maxX, r.x + r.w);
      minY = Math.min(minY, r.y); maxY = Math.max(maxY, r.y + r.h);
      if (r.move) {
        minX = Math.min(minX, r.x + r.move.dx); maxX = Math.max(maxX, r.x + r.w + r.move.dx);
        minY = Math.min(minY, r.y + r.move.dy); maxY = Math.max(maxY, r.y + r.h + r.move.dy);
      }
    }
    def.solids.forEach(span);
    def.anchors.forEach(span);
    def.boosts.forEach(span);
    def.hazards.forEach(span);
    span(def.goal);
    return { minX: minX, maxX: maxX, minY: minY, maxY: maxY };
  }

  function build(id) {
    if (typeof id === 'number') id = CLASSIC[M.clamp(id, 0, CLASSIC.length - 1)];
    var entry = REG[id];
    if (!entry) throw new Error('unknown level id: ' + id);

    var def = entry.build();
    def.id = id;
    def.name = entry.name;
    def.hint = entry.hint || '';
    def.par = entry.par || null;
    def.axis = entry.axis || 'x';
    def.hazards = def.hazards || [];
    def.enemies = def.enemies || [];
    def.boosts = def.boosts || [];

    /* One standard door for every side-scrolling map.
     *
     * The goal used to be a 56px post, which is a narrow thing to hit when
     * you arrive at 1400px/s, and read as a flag rather than an exit. It is
     * now a proper doorway: wider, taller, and anchored by its bottom edge so
     * it still sits on the deck it was placed on. Towers keep their own goal,
     * which is already a wide band across the summit.
     *
     * The backboard behind it lives here too, rather than in the FAST pack
     * where it started. It is a universal rule — you must not be able to sail
     * over the finish and off the end of the world — and keeping it next to
     * the door means the two can never disagree about where the door ends. */
    if (def.axis !== 'y') {
      var bottom = def.goal.y + def.goal.h;
      if (def.goal.w < DOOR_W) {
        def.goal.w = DOOR_W;
        def.goal.h = DOOR_H;
        def.goal.y = bottom - DOOR_H;
      }
      var cap = solid(def.goal.x + def.goal.w + 24, def.goal.y - 820,
        70, 820 + def.goal.h + 400, 'wall');
      def.anchors = def.anchors.filter(function (a) {
        return !T.Physics.overlap(a, cap);
      });
      def.solids.push(cap);
    }

    var s = spanAll(def);
    def.bounds = {
      minX: s.minX, maxX: s.maxX,
      minY: def.axis === 'y' ? s.minY : Math.min(s.minY, 0),
      maxY: def.killY
    };
    /* Height of the climb, for the altitude readout: ground level down to the
     * goal. Only meaningful on vertical maps but harmless everywhere. */
    def.baseY = def.spawn.y;
    def.summitY = def.goal.y + def.goal.h;
    def.climb = Math.max(1, def.baseY - def.summitY);

    // an anchor buried in a solid can never be hit by a raycast — catch it here
    def.buried = def.anchors.filter(function (a) {
      return !a.solid && def.solids.some(function (sl) { return T.Physics.overlap(a, sl); });
    });
    return def;
  }

  /* ---------------------------------------------------------------- level 1
   * Flat, forgiving, one long ring line.
   *
   * Every gap is 320px against a 259px running jump, so none of them can be
   * hopped. This level used to keep them under 210 "so a pure run-and-jump
   * clear also exists" — which sounded generous and was a mistake: it made the
   * first level of a swinging game teach players that they never have to
   * swing. Forgiving now means a dense ring line and a wide margin for a
   * sloppy arc, not an alternative route that skips the game. */
  function skyline() {
    var FLOOR = 620, BOTTOM = 1100;
    var solids = kit.floors([
      [-60, 660, FLOOR], [980, 1420, FLOOR], [1740, 2160, FLOOR],
      [2480, 2900, FLOOR], [3220, 3640, FLOOR], [3960, 4380, FLOOR],
      [4700, 5040, FLOOR]
    ], BOTTOM);
    solids.push(solid(-60, -200, 60, 1300, 'wall'));

    var anchors = ringPath([{ x: 250, y: FLOOR - CLEAR }, { x: 4820, y: FLOOR - CLEAR }],
      235, 20, 11);
    // girder route: higher, longer ropes, fewer holds — quicker if you can read it
    anchors.push(beam(1380, 108, 400));
    anchors.push(beam(3120, 108, 400));

    return {
      spawn: { x: 110, y: FLOOR },
      goal: { x: 4820, y: FLOOR - 100, w: 56, h: 100 },
      killY: 1160,
      solids: solids,
      anchors: anchors,
      hazards: [],
      // patrols kept inside the new, shorter plates, and the armored unit off
      // the final plate so it can never end up parked on the goal
      enemies: [
        enemy('grunt', 1120, FLOOR, 1000, 1400),
        enemy('grunt', 1900, FLOOR, 1760, 2140),
        enemy('armor', 2650, FLOOR, 2500, 2880),
        enemy('shooter', 3400, FLOOR),
        enemy('grunt', 4120, FLOOR, 3980, 4360)
      ]
    };
  }

  /* ---------------------------------------------------------------- level 2
   * The ground breaks up into islands and the whole route climbs two storeys.
   * The ring line leads each step up, so committing to the swing carries you
   * over terrain the ground route has to work around. */
  function rivet() {
    var BOTTOM = 1260;
    // note: a plate always runs right up to a step face — a pit at the foot of
    // a wall is an inside corner, and inside corners are where swings die
    var solids = kit.floors([
      [-60, 640, 760], [900, 1180, 760], [1460, 1760, 760], [2060, 2600, 760],
      [2600, 3080, 600], [3320, 4100, 600],
      [4100, 4980, 480]
    ], BOTTOM);
    solids.push(solid(-60, -300, 60, 1500, 'wall'));

    // floor 760 -> 600 (step at 2560) -> 480 (step at 4060); line = floor - CLEAR
    var anchors = ringPath([
      { x: 240, y: 360 }, { x: 1700, y: 360 }, { x: 2040, y: 200 },
      { x: 3200, y: 200 }, { x: 3540, y: 80 }, { x: 4860, y: 80 }
    ], 235, 18, 23);
    // high line over the middle third
    anchors = anchors.concat(ringPath([{ x: 1400, y: 60 }, { x: 2300, y: 50 }], 280, 8, 41));
    anchors.push(beam(2700, 30, 320));

    return {
      spawn: { x: 110, y: 760 },
      goal: { x: 4800, y: 380, w: 56, h: 100 },
      killY: 1320,
      solids: solids,
      anchors: anchors,
      // spikes line the pits rather than the walkways: a swing that grazes the
      // floor should cost you speed, never a respawn
      hazards: [
        hazard(670, 830, 200, 26), hazard(1210, 830, 220, 26),
        hazard(1790, 830, 240, 26), hazard(3110, 670, 180, 26)
      ],
      enemies: [
        // patrol stops well short of the spawn: harmless under CLASSIC's shove,
        // but under FAST's rules a grunt standing on the spawn point means you
        // restart into it and die again forever
        enemy('grunt', 400, 760, 300, 600),
        enemy('shooter', 1000, 760, 910, 1170),
        enemy('grunt', 1600, 760, 1500, 1720),
        enemy('armor', 2200, 760, 2070, 2550),
        enemy('grunt', 2750, 600, 2610, 3070),
        enemy('shooter', 3600, 600, 3330, 3890),
        enemy('armor', 4200, 480, 4110, 4500),
        enemy('grunt', 4700, 480, 4520, 4940)
      ]
    };
  }

  /* ---------------------------------------------------------------- level 3
   * Terrain rolls up and down twice before the final climb, the ring line
   * rolls with it, and there are three parallel lines through the middle.
   * Densest enemy placement, plus spikes on the ground route. */
  function gauntlet() {
    var BOTTOM = 1400;
    var solids = kit.floors([
      [-60, 1200, 800], [1500, 2400, 640], [2700, 3900, 800],
      [3900, 4800, 640], [5060, 6040, 520]
    ], BOTTOM);
    solids.push(solid(-60, -400, 60, 1700, 'wall'));
    // low ceilings, to make the top route feel like a tunnel
    solids.push(solid(2300, -60, 500, 60, 'block'));
    solids.push(solid(3300, -60, 500, 60, 'block'));

    // terrain 800 -> 640 -> 800 -> 640 -> 520, each step up led by ~520px
    var anchors = ringPath([
      { x: 250, y: 400 }, { x: 700, y: 400 }, { x: 1000, y: 240 },
      { x: 2400, y: 240 }, { x: 2700, y: 400 }, { x: 3100, y: 400 },
      { x: 3400, y: 240 }, { x: 4300, y: 240 }, { x: 4600, y: 120 },
      { x: 5940, y: 120 }
    ], 230, 16, 71);
    // low line — shortest path, straight through the nest above the plateau
    anchors = anchors.concat(ringPath([{ x: 1600, y: 430 }, { x: 2300, y: 440 }], 250, 8, 97));
    // top line — long ropes under the ceiling slabs
    anchors = anchors.concat(ringPath([{ x: 2320, y: 100 }, { x: 3760, y: 100 }], 285, 6, 131));
    anchors.push(beam(4820, 70, 300));

    return {
      spawn: { x: 110, y: 800 },
      goal: { x: 5880, y: 420, w: 56, h: 100 },
      killY: 1460,
      solids: solids,
      anchors: anchors,
      // each spike bed sits below the LOWER of the two floors it spans, so only
      // something already falling into the pit can reach it
      hazards: [
        hazard(1230, 870, 250, 26), hazard(2430, 870, 250, 26),
        hazard(4830, 710, 210, 26)
      ],
      enemies: [
        enemy('grunt', 320, 800, 260, 520),   // clear of the spawn, as in rivet
        enemy('shooter', 980, 800),
        enemy('grunt', 1600, 640, 1545, 1890),
        enemy('armor', 2100, 640, 1960, 2330),
        enemy('shooter', 2240, 640),
        enemy('grunt', 2900, 800, 2710, 3190),
        enemy('shooter', 3400, 800, 3210, 3590),
        enemy('armor', 4000, 640, 3910, 4390),
        enemy('grunt', 4300, 640, 4230, 4460),
        enemy('shooter', 4640, 640),
        enemy('grunt', 5200, 520, 5110, 5390),
        enemy('armor', 5700, 520, 5620, 6030)
      ]
    };
  }

  var CLASSIC = ['skyline', 'rivet', 'gauntlet'];

  register({
    id: 'skyline', name: 'SKYLINE WARMUP', build: skyline, par: [14, 20, 30],
    hint: 'Jump, then click a ring to thwip. Hold to swing, let go past the low point.'
  });
  register({
    id: 'rivet', name: 'RIVET DISTRICT', build: rivet, par: [11, 16, 23],
    hint: 'Pits are a soft fail: +2s and you respawn. Armored units cannot be webbed.'
  });
  register({
    id: 'gauntlet', name: 'THWIP GAUNTLET', build: gauntlet, par: [15, 22, 32],
    hint: 'Three lines run through the middle. Pick one and commit.'
  });

  T.Levels = {
    kit: kit,
    register: register,
    meta: meta,
    build: build,
    ids: ORDER,
    clearance: CLEAR,
    // back-compat for anything still thinking in terms of the original three
    count: CLASSIC.length,
    names: ['SKYLINE WARMUP', 'RIVET DISTRICT', 'THWIP GAUNTLET']
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/levels-fast.js */
/* levels-fast.js — maps 1-17 of FAST PACED. (18-20 are CLASSIC's three,
 * registered in levels.js and shared verbatim under this mode's rules.)
 *
 * Rules of the pack:
 *   - Maps 1-14 are 10-25 second maps. One idea each, legible on sight, over
 *     before you get comfortable. 15-17 are the long ones.
 *   - Toys arrive in the order the unlock blocks open them: pads (1),
 *     fundamentals (2-3), wall kicks (4), fuses (5), movers (6), then
 *     combinations, then everything at once.
 *   - There is no free slow-mo here, so ring lines run tighter than CLASSIC's:
 *     you read them at full speed. Spacing ~190-215 instead of 235, and
 *     clearance under a line is trimmed to CLR because the ropes are shorter.
 *   - Everything kills. Spikes go where a miss deserves one, never as traffic
 *     in the main corridor.
 *   - Every map progresses in +X. Vertical is EXTRA BIG's job, and the
 *     headless autopilot reads forward progress on that axis.
 *
 *   - THE ROPE IS NEVER OPTIONAL. Every map holds at least one gap that
 *     cannot be crossed on foot, by pad, or by wall kick. The yardsticks:
 *
 *         running jump     259px across, 142px up
 *         hop off a step   ~330px, because falling downhill buys airtime
 *         launch pad       ~890px at 45 degrees, ~1090px at a flatter one
 *
 *     so a gap that must cost a thwip is >340px with no pad before it, or
 *     >1250px with one. `node tools/ropecheck.js` replays every map with
 *     anchor-targeting switched off and fails if any can still be finished;
 *     run it after touching terrain. Seven maps once cleared that way,
 *     including the first level of the game — which meant the best thing in
 *     it was something a player could quietly opt out of. */
(function (global) {
  'use strict';
  var T = global.THWIP, L = T.Levels, K = L.kit;
  var solid = K.solid, ring = K.ring, beam = K.beam, hazard = K.hazard,
    enemy = K.enemy, boost = K.boost, ringPath = K.ringPath, floors = K.floors;

  var CLR = 330;                        // ring line height above its floor

  function backstop(y, h) { return solid(-60, y, 60, h, 'wall'); }
  function fuseRing(x, y, secs) { return ring(x, y, { fuse: secs || true }); }
  function mover(x, y, dx, dy, period, phase) {
    return ring(x, y, { move: { dx: dx, dy: dy, period: period, phase: phase || 0 } });
  }

  /* A chimney: a tall wall you cannot jump, fronted by a floating slab so
   * there are two facing surfaces to kick between, with a crawl gap underneath
   * to get in and a ceiling on top so swinging over is not an option.
   * Climb is `floor - top`; you exit onto the back wall and crawl right. */
  function chimney(x, floorY, top) {
    return [
      solid(x, top, 80, (floorY - 100) - top, 'block'),        // front slab, gap beneath
      solid(x + 280, top, 80, floorY - top, 'block'),          // back wall, on the deck
      // the lid sits 110px over the wall tops: enough to stand up and walk out
      // once you clear the lip, not enough to swing the whole thing
      solid(x - 220, top - 170, 820, 60, 'block')
    ];
  }

  /* ---------------------------------------------------------------- 1 ----
   * LAUNCH PAD — the mode's handshake, and it teaches the combination rather
   * than the parts.
   *
   * Gap one is 340px: the pad clears it alone, so you learn what a pad does.
   * Gap two is 1080px and a pad only throws you about 890, so the launch puts
   * you over open air and you have to thwip out of it. That ordering is the
   * whole lesson. The first version made both gaps pad-clearable, which meant
   * the opening map of a swinging game could be finished without ever firing
   * the rope — the worst possible thing to teach first. */
  function launchpad() {
    var F = 620, B = 1100;
    var solids = floors([[-60, 560, F], [900, 1460, F], [2540, 3160, F]], B);
    solids.push(backstop(-200, 1300));
    return {
      spawn: { x: 90, y: F },
      goal: { x: 3020, y: F - 100, w: 56, h: 100 },
      killY: 1160,
      solids: solids,
      anchors: ringPath([{ x: 660, y: F - CLR }, { x: 2980, y: F - CLR }], 205, 14, 5),
      boosts: [
        boost(400, F - 24, 130, 24, 0.74, -0.67, 1400),
        boost(1280, F - 24, 130, 24, 0.74, -0.67, 1400)
      ],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 2 ----
   * QUICKSTEP — no toys at all. One dense ring line over one long spike bed.
   * The only thing under test is thwip cadence with the clock at full speed. */
  function quickstep() {
    var F = 640, B = 1100;
    var solids = floors([[-60, 470, F], [2320, 2900, F]], B);
    solids.push(backstop(-200, 1300));
    return {
      spawn: { x: 90, y: F },
      goal: { x: 2760, y: F - 100, w: 56, h: 100 },
      killY: 1160,
      solids: solids,
      anchors: ringPath([{ x: 360, y: F - CLR }, { x: 2520, y: F - CLR - 30 }], 192, 12, 17),
      hazards: [hazard(470, 700, 1850, 30)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 3 ----
   * DROP IN — the deck falls away in three steps and the ring line falls with
   * it, so every arc bottoms out lower than the last. Reading a descent. */
  function dropin() {
    var B = 1560;
    /* Gaps are 430px, not 280.
     *
     * A running jump only carries 259px on the flat, but this map descends,
     * and falling to the next deck buys extra airtime: a hop off a 200px step
     * covers about 330px. Gaps sized against the flat-ground number were all
     * quietly walkable on the way down, which made a map about reading a
     * descent into a map about stepping down some stairs. */
    var solids = floors([
      [-60, 620, 420], [1050, 1570, 620], [2000, 2500, 840], [2930, 3570, 1040]
    ], B);
    solids.push(backstop(-400, 1960));
    return {
      spawn: { x: 90, y: 420 },
      goal: { x: 3430, y: 940, w: 56, h: 100 },
      killY: 1620,
      solids: solids,
      anchors: ringPath([
        { x: 300, y: 90 }, { x: 1200, y: 250 }, { x: 2100, y: 470 }, { x: 3340, y: 700 }
      ], 200, 10, 29),
      hazards: [
        hazard(620, 690, 430, 30), hazard(1570, 910, 430, 30), hazard(2500, 1110, 430, 30)
      ],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 4 ----
   * KICKFLIP — the wall. Three chimneys, each capped so the thwip route is
   * closed and the only way through is kicking between two faces. Rings only
   * exist in the stretches between them. */
  function kickflip() {
    var F = 700, B = 1320;
    /* The deck runs out 500px short of the goal. This is a wall map and stays
     * one — three mandatory chimneys, no rope between them — but it used to
     * have unbroken ground the whole way, which meant the entire map could be
     * walked. One rope at the end keeps the map honest about which game it is
     * in without diluting what it is about. */
    var solids = floors([[-60, 3560, F], [4060, 4520, F]], B);
    solids.push(backstop(-500, 1900));
    var xs = [620, 1740, 2860];
    xs.forEach(function (x) { solids = solids.concat(chimney(x, F, 340)); });

    /* No rope between the chimneys, deliberately. The way into a shaft is the
     * crawl gap at deck level, and a ring line running past at rope height
     * just throws you into the outside of the wall over and over — the two
     * ideas fight each other. Here the walls are the whole map; the rope only
     * comes back once the last chimney is behind you. */
    var anchors = ringPath([{ x: 3600, y: 350 }, { x: 4040, y: 350 }], 195, 8, 61);
    return {
      spawn: { x: 90, y: F },
      goal: { x: 4380, y: F - 100, w: 56, h: 100 },
      killY: 1380,
      solids: solids,
      anchors: anchors,
      /* Narrow enough to clear with a running jump — with no rope out here a
       * bed you cannot jump is simply a wall. Placement matters more than
       * width: you leave a chimney off the back wall at 430px/s and fall 360px,
       * which puts you down about 240px past it, so the beds sit well clear of
       * where the climb spits you out. */
      hazards: [hazard(1400, 670, 190, 30), hazard(2520, 670, 190, 30)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 5 ----
   * SNAP DECISION — fuse rings. Every ring on the main line burns through in
   * 0.8s, so the map physically cannot be swung slowly. A solid ring sits high
   * above every third one as the bail-out, at an uncomfortable rope length. */
  function snapdecision() {
    var F = 660, B = 1220;
    var solids = floors([[-60, 500, F], [1160, 1420, F], [2360, 3020, F]], B);
    solids.push(backstop(-300, 1560));
    var anchors = [], i, x;
    for (i = 0; i < 10; i++) {
      x = 360 + i * 212;
      anchors.push(fuseRing(x, 332 - (i % 2) * 24, 0.8));
      if (i % 3 === 1) anchors.push(ring(x + 96, 96));
    }
    return {
      spawn: { x: 90, y: F },
      goal: { x: 2880, y: F - 100, w: 56, h: 100 },
      killY: 1280,
      solids: solids,
      anchors: anchors,
      hazards: [hazard(500, 720, 655, 30), hazard(1420, 720, 935, 30)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 6 ----
   * PENDULUM — moving rings. Seven sweeping horizontally on staggered phases,
   * so the line only exists at the right moment. A static ring sits at the far
   * end of each sweep as the thing to bail onto when you mistime it. */
  function pendulumMap() {
    var F = 680, B = 1240;
    var solids = floors([[-60, 520, F], [1500, 1760, F], [2900, 3520, F]], B);
    solids.push(backstop(-300, 1600));
    var anchors = [], i, x;
    for (i = 0; i < 7; i++) {
      x = 420 + i * 350;
      anchors.push(mover(x, 340 - (i % 2) * 30, 220, 0, 2.6, i * 0.28));
      anchors.push(ring(x + 300, 120));
    }
    return {
      spawn: { x: 90, y: F },
      goal: { x: 3380, y: F - 100, w: 56, h: 100 },
      killY: 1300,
      solids: solids,
      anchors: anchors,
      hazards: [hazard(520, 740, 975, 30), hazard(1760, 740, 1135, 30)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 7 ----
   * HALF PIPE — one enormous valley. You are meant to fall into it, hit the
   * pad at the bottom and come out the far side faster than you went in. The
   * ring line over the top is the cautious route and it is slower. */
  function halfpipe() {
    var B = 1500;
    // The far wall is terraced in 130px steps rather than one 280px face. A
    // sheer face at the bottom of a bowl is an inside corner: it hides the
    // whole ring line behind itself, so a player who lands short has nothing
    // to shoot and no way out. The steps make the slow route possible.
    /* The terraces climb OUT of the bowl but stop 440px short of the goal
     * deck. They exist so a player who lands badly is not wedged in an inside
     * corner — but as a full route to the exit they turned the bowl into a
     * staircase, and the pad at the bottom became decorative. Now they buy you
     * a recovery and the last gap still costs you a rope. */
    var solids = floors([
      [-60, 700, 420], [700, 900, 700], [900, 1900, 1020],
      [1900, 2060, 890], [2060, 2220, 760], [2220, 2380, 630],
      [2380, 2620, 500], [3060, 3560, 420]
    ], B);
    solids.push(backstop(-400, 1900));
    return {
      spawn: { x: 90, y: 420 },
      goal: { x: 3400, y: 320, w: 56, h: 100 },
      killY: 1560,
      solids: solids,
      anchors: ringPath([{ x: 300, y: 90 }, { x: 1400, y: 300 }, { x: 3360, y: 90 }], 210, 10, 83),
      // one pad across the whole bowl floor: you cannot fall in and miss it,
      // and it throws you just high enough to reach the ring line above
      boosts: [boost(940, 996, 920, 24, 0.38, -0.925, 1640)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 8 ----
   * CROSSWIND — the movers run vertically this time, which is far nastier:
   * a ring that is drifting down while you swing under it lengthens the arc
   * out from under you. Static holds are deliberately sparse. */
  function crosswind() {
    var F = 700, B = 1280;
    var solids = floors([[-60, 480, F], [1240, 1480, F], [2240, 2480, F], [3120, 3700, F]], B);
    solids.push(backstop(-300, 1640));
    var anchors = [], i, x;
    for (i = 0; i < 9; i++) {
      x = 380 + i * 340;
      anchors.push(mover(x, 200, 0, 210, 2.2, i * 0.33));
      if (i % 4 === 2) anchors.push(ring(x + 160, 150));
    }
    return {
      spawn: { x: 90, y: F },
      goal: { x: 3560, y: F - 100, w: 56, h: 100 },
      killY: 1340,
      solids: solids,
      anchors: anchors,
      hazards: [
        hazard(480, 760, 755, 30), hazard(1480, 760, 755, 30), hazard(2480, 760, 635, 30)
      ],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 9 ----
   * THE GRINDER — a corridor with a spiked floor and a spiked ceiling and not
   * much between them. The rope has to stay short. First map with traffic. */
  function grinder() {
    var F = 760, B = 1300;
    var solids = floors([[-60, 700, F], [3060, 3620, F]], B);
    solids.push(backstop(-400, 1700));
    // the lid: a run of slabs overhead, low enough that long ropes clip them
    var i, solidsLid = [];
    for (i = 0; i < 6; i++) solidsLid.push(solid(760 + i * 400, 40, 300, 60, 'block'));
    solids = solids.concat(solidsLid);
    return {
      spawn: { x: 90, y: F },
      goal: { x: 3480, y: F - 100, w: 56, h: 100 },
      killY: 1360,
      solids: solids,
      anchors: ringPath([{ x: 420, y: 300 }, { x: 3200, y: 300 }], 188, 16, 137),
      hazards: [
        hazard(700, 820, 2360, 30),                      // the pit floor
        hazard(1160, 100, 240, 26), hazard(1960, 100, 240, 26), hazard(2760, 100, 240, 26)
      ],
      enemies: [
        enemy('grunt', 3200, F, 3080, 3420),
        enemy('armor', 3480, F, 3300, 3600)
      ]
    };
  }

  /* ---------------------------------------------------------------- 10 ---
   * CHIMNEY — a staircase of shafts. Each one lifts you a storey and the deck
   * behind you is gone, so the climb is the route rather than a detour. Still
   * reads left-to-right; the towers proper are EXTRA BIG's job. */
  function chimneyMap() {
    var B = 1560;
    // decks butt straight up against each other: each step is 240px, well over
    // a jump, so the chimney beside it is the only way onto the next one
    // like KICKFLIP: three storeys of mandatory chimney, then one gap that
    // only the rope crosses, so the map cannot be finished on walls alone
    var solids = floors([
      [-60, 1000, 900], [1000, 1920, 660], [1920, 2840, 420], [2840, 3400, 180],
      [3800, 4280, 180]
    ], B);
    solids.push(backstop(-200, 2000));
    solids = solids.concat(
      chimney(560, 900, 600),
      chimney(1480, 660, 360),
      chimney(2400, 420, 120)
    );
    // the ceilings close off almost the whole map to rope, by design — the two
    // ends are the only places a ring is any use
    var anchors = [ring(200, 620), ring(300, 430),
      ring(3100, -40), ring(3340, -60), ring(3580, -40), ring(3820, -20)];
    return {
      spawn: { x: 90, y: 900 },
      goal: { x: 4140, y: 80, w: 56, h: 100 },
      killY: 1620,
      solids: solids,
      anchors: anchors,
      // narrow enough to clear with a running jump, so the decks still cost you
      // something to cross without being impassable on foot
      hazards: [
        hazard(1180, 630, 140, 30), hazard(2100, 390, 140, 30), hazard(3020, 150, 140, 30)
      ],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 11 ---
   * FUSE — no safe line anywhere. Every ring burns, the short ones fastest,
   * and they regrow too slowly to wait for. Pure forward commitment. */
  function fuseMap() {
    var F = 700, B = 1260;
    var solids = floors([[-60, 460, F], [1500, 1740, F], [3300, 3900, F]], B);
    solids.push(backstop(-300, 1620));
    var anchors = [], i, x, fs;
    for (i = 0; i < 16; i++) {
      x = 340 + i * 210;
      fs = 0.55 + (i % 3) * 0.22;
      anchors.push(fuseRing(x, 340 - (i % 3) * 34, fs));
    }
    return {
      spawn: { x: 90, y: F },
      goal: { x: 3760, y: F - 100, w: 56, h: 100 },
      killY: 1320,
      solids: solids,
      anchors: anchors,
      hazards: [hazard(460, 760, 1035, 30), hazard(1740, 760, 1555, 30)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 12 ---
   * SLINGSHOT — pads all the way down. Barely any rings; the map is about
   * carrying pad speed through the air and only thwipping to correct. */
  function slingshot() {
    var F = 620, B = 1200;
    /* Gaps are 1250px and a pad only throws about 1090, so every single hop
     * is pad-then-rope: the launch buys you most of the distance and the
     * thwip finishes it. The gaps used to be 580-680, which the pads cleared
     * outright — the rings were decoration and the map played itself. */
    var solids = floors([
      [-60, 520, F], [1770, 2090, F], [3340, 3660, F], [4910, 5550, F]
    ], B);
    solids.push(backstop(-300, 1600));
    var anchors = [];
    [[760, 1620], [2330, 3190], [3900, 4760]].forEach(function (seg, i) {
      anchors = anchors.concat(ringPath(
        [{ x: seg[0], y: 250 }, { x: seg[1], y: 250 }], 215, 16, 51 + i * 17));
    });
    return {
      spawn: { x: 90, y: F },
      goal: { x: 5400, y: F - 100, w: 56, h: 100 },
      killY: 1260,
      solids: solids,
      anchors: anchors,
      boosts: [
        boost(360, F - 24, 140, 24, 0.78, -0.63, 1560),
        boost(1850, F - 24, 140, 24, 0.78, -0.63, 1560),
        boost(3420, F - 24, 140, 24, 0.78, -0.63, 1560)
      ],
      hazards: [hazard(520, 700, 1250, 30), hazard(2090, 700, 1250, 30)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 13 ---
   * CAT'S CRADLE — a field of movers on both axes at odds with each other.
   * There is always a hold somewhere; the map is finding it in time. */
  function cradle() {
    var F = 720, B = 1300;
    var solids = floors([[-60, 500, F], [1800, 2040, F], [3320, 3960, F]], B);
    solids.push(backstop(-300, 1660));
    var anchors = [], i, x;
    for (i = 0; i < 12; i++) {
      x = 360 + i * 260;
      if (i % 3 === 0) anchors.push(mover(x, 300, 190, 0, 2.4, i * 0.21));
      else if (i % 3 === 1) anchors.push(mover(x, 190, 0, 200, 1.9, i * 0.17));
      else anchors.push(mover(x, 250, 140, 140, 3.1, i * 0.31));
    }
    anchors.push(ring(1400, 60), ring(2600, 60));
    return {
      spawn: { x: 90, y: F },
      goal: { x: 3820, y: F - 100, w: 56, h: 100 },
      killY: 1360,
      solids: solids,
      anchors: anchors,
      hazards: [hazard(500, 780, 1295, 30), hazard(2040, 780, 1275, 30)],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 14 ---
   * FREEFALL — four long drops with the catch rings placed deep inside them.
   * Without automatic slow-mo you are falling at full speed past the only
   * thing that will hold you, which is exactly what the meter is for. */
  function freefall() {
    var B = 2600;
    var solids = floors([
      [-60, 560, 200], [1080, 1420, 700], [1940, 2280, 1200], [2800, 3480, 1700]
    ], B);
    solids.push(backstop(-400, 3000));
    var anchors = [
      ring(760, 150), ring(900, 330), ring(1010, 520),
      ring(1620, 640), ring(1760, 830), ring(1880, 1030),
      ring(2480, 1140), ring(2620, 1330), ring(2740, 1530),
      ring(3060, 1400), ring(3320, 1380)
    ];
    return {
      spawn: { x: 90, y: 200 },
      goal: { x: 3360, y: 1600, w: 56, h: 100 },
      killY: 2660,
      solids: solids,
      anchors: anchors,
      hazards: [
        hazard(560, 2540, 520, 30), hazard(1420, 2540, 520, 30), hazard(2280, 2540, 520, 30)
      ],
      enemies: []
    };
  }

  /* ---------------------------------------------------------------- 15 ---
   * IRON LUNG — the first long one. Pads and chimneys alternate over a route
   * that climbs three storeys; no single section is hard, there are just a lot
   * of them and one mistake sends you back to the start. */
  function ironlung() {
    var B = 1700;
    // Five decks climbing 120px at a time — every step is jumpable on foot, so
    // a blown line costs speed rather than the attempt. That matters far more
    // here than on a 15-second map: this is the first one where dying hurts.
    var solids = floors([
      [-60, 1000, 1000], [1000, 1960, 880], [2240, 3160, 760],
      [3160, 4080, 640], [4360, 5300, 520]
    ], B);
    solids.push(backstop(-300, 2100));

    var anchors = ringPath([
      { x: 300, y: 670 }, { x: 1860, y: 550 }, { x: 2300, y: 430 },
      { x: 3100, y: 430 }, { x: 3420, y: 310 }, { x: 4080, y: 310 },
      { x: 4420, y: 190 }, { x: 5240, y: 190 }
    ], 205, 12, 211);
    anchors.push(beam(2620, 70, 320));

    return {
      spawn: { x: 90, y: 1000 },
      goal: { x: 5160, y: 420, w: 56, h: 100 },
      killY: 1760,
      solids: solids,
      anchors: anchors,
      boosts: [
        boost(1500, 856, 140, 24, 0.76, -0.65, 1500),
        boost(4600, 496, 140, 24, 0.76, -0.65, 1420)
      ],
      hazards: [
        hazard(1960, 950, 280, 30), hazard(4080, 710, 280, 30)
      ],
      enemies: [
        enemy('grunt', 1400, 880, 1020, 1940),
        enemy('shooter', 2600, 760, 2260, 3140),
        enemy('grunt', 3700, 640, 3180, 4060),
        enemy('armor', 4800, 520, 4380, 5280)
      ]
    };
  }

  /* ---------------------------------------------------------------- 16 ---
   * NIGHT SHIFT — movers and fuses over a long descent, with real traffic on
   * the deck. The mover line is the fast one and the fuse line is the bail. */
  function nightshift() {
    var B = 1800;
    var solids = floors([
      [-60, 800, 500], [1080, 1900, 740], [2180, 3000, 980],
      [3280, 4200, 1220], [4480, 5900, 1220]
    ], B);
    solids.push(backstop(-400, 2300));

    var anchors = [], i, x;
    for (i = 0; i < 14; i++) {
      x = 420 + i * 330;
      anchors.push(mover(x, 140 + i * 62, 0, 170, 2.3, i * 0.24));
      if (i % 2 === 1) anchors.push(fuseRing(x + 150, 40 + i * 62, 0.75));
    }
    anchors = anchors.concat(ringPath([{ x: 5060, y: 880 }, { x: 5960, y: 880 }], 200, 10, 307));

    return {
      spawn: { x: 90, y: 500 },
      goal: { x: 5860, y: 1120, w: 56, h: 100 },
      killY: 1860,
      solids: solids,
      anchors: anchors,
      boosts: [boost(4700, 1196, 150, 24, 0.8, -0.6, 1480)],
      hazards: [
        hazard(800, 810, 280, 30), hazard(1900, 1050, 280, 30),
        hazard(3000, 1290, 280, 30), hazard(4200, 1290, 280, 30)
      ],
      enemies: [
        enemy('grunt', 1400, 740, 1100, 1880),
        enemy('shooter', 2500, 980, 2200, 2980),
        enemy('armor', 3600, 1220, 3300, 4180),
        enemy('grunt', 5200, 1220, 4500, 5880),
        enemy('shooter', 5600, 1220)
      ]
    };
  }

  /* ---------------------------------------------------------------- 17 ---
   * OVERPASS — everything, in the order you learned it: pads, a chimney, the
   * mover field, the fuse run, then a long open sprint to the goal. The
   * longest map in the mode that is not one of the originals. */
  function overpass() {
    var F = 900, B = 1700;
    var solids = floors([
      [-60, 900, F], [1180, 1700, F], [1980, 2700, 660],
      [2980, 3900, 660], [4180, 5100, 420], [5380, 6600, 420]
    ], B);
    solids.push(backstop(-400, 2200));

    var anchors = ringPath([{ x: 380, y: 560 }, { x: 1700, y: 560 }], 200, 10, 401);
    // step the line down across the pit rather than leaving one long reach:
    // this is where the deck drops 240px and the rope has to lead it
    anchors.push(ring(1880, 480), ring(2020, 380));
    // mover field over the middle
    var i, x;
    for (i = 0; i < 6; i++) {
      x = 2060 + i * 300;
      anchors.push(mover(x, 300, 180, 0, 2.5, i * 0.26));
    }
    // one solid hold to bridge the mover field into the fuse run: the movers
    // slide, so the reach from the last one is never the same twice
    anchors.push(ring(3770, 250));
    // fuse run up the step
    for (i = 0; i < 6; i++) {
      anchors.push(fuseRing(3960 + i * 205, 200 - (i % 2) * 30, 0.85));
    }
    anchors = anchors.concat(ringPath([{ x: 5300, y: 90 }, { x: 6520, y: 90 }], 205, 10, 409));
    anchors.push(beam(2820, 40, 300));

    return {
      spawn: { x: 90, y: F },
      goal: { x: 6480, y: 320, w: 56, h: 100 },
      killY: 1760,
      solids: solids,
      anchors: anchors,
      boosts: [
        boost(600, F - 24, 140, 24, 0.76, -0.65, 1500),
        boost(3400, 636, 140, 24, 0.78, -0.63, 1500),
        boost(5600, 396, 140, 24, 0.8, -0.6, 1400)
      ],
      hazards: [
        hazard(900, 970, 280, 30), hazard(1700, 970, 280, 30),
        hazard(2700, 730, 280, 30), hazard(3900, 730, 280, 30), hazard(5100, 490, 280, 30)
      ],
      enemies: [
        // patrols stay well clear of the spawn: where contact kills, a grunt
        // that wanders over your feet is not an obstacle, it is a soft-lock
        enemy('grunt', 700, F, 430, 880),
        enemy('shooter', 2400, 660, 2000, 2680),
        enemy('grunt', 3300, 660, 3000, 3880),
        enemy('armor', 4600, 420, 4200, 5080),
        enemy('shooter', 5800, 420, 5400, 6100),
        enemy('grunt', 6200, 420, 5900, 6580)
      ]
    };
  }

  /* ---- registration ----------------------------------------------------
   * par = [gold, silver, bronze] in seconds, including time penalties.
   *
   * Calibrated off the headless autopilot in tools/simtest.js, which plays the
   * intended line cleanly but with no route knowledge and no risk-taking:
   * gold is about twice its time, silver ~2.9x, bronze ~4.2x. The two wall
   * maps use a tighter multiplier because kicking up a chimney is the one
   * thing the autopilot is genuinely worse at than a person. Re-run the sim
   * after changing a layout and these want revisiting with it. */
  var PACK = [
    ['launchpad', 'LAUNCH PAD', launchpad, [16, 23, 34],
      'Yellow pads throw you. Hold RIGHT MOUSE to slow time, but the meter is small.'],
    ['quickstep', 'QUICKSTEP', quickstep, [9, 13, 18],
      'No pads, no tricks. Keep the rope moving and do not touch the floor.'],
    ['dropin', 'DROP IN', dropin, [19, 28, 41],
      'The deck falls away. Attach high and let the arc carry you over the gap.'],
    ['kickflip', 'KICKFLIP', kickflip, [24, 35, 50],
      'Press into a wall while falling to slide it. Jump to kick off. There is no rope route here.'],
    ['snapdecision', 'SNAP DECISION', snapdecision, [8, 11, 17],
      'Orange rings burn through in under a second. The high line is safe and slow.'],
    ['pendulum', 'PENDULUM', pendulumMap, [10, 14, 21],
      'Blue rings slide. Fire where the ring will be, not where it is.'],
    ['halfpipe', 'HALF PIPE', halfpipe, [20, 29, 43],
      'Drop into the bowl. The pad at the bottom pays back more than the fall cost you.'],
    ['crosswind', 'CROSSWIND', crosswind, [10, 14, 21],
      'These rings slide up and down. One on its way down drops the arc out from under you.'],
    ['grinder', 'THE GRINDER', grinder, [14, 20, 30],
      'Spiked floor, spiked lid. Keep the rope short.'],
    ['chimney', 'CHIMNEY', chimneyMap, [31, 45, 64],
      'Three shafts, three storeys. There is no going back down, so go up.'],
    ['fuse', 'FUSE', fuseMap, [11, 16, 23],
      'Every ring burns and none of them regrow in time. Forward only.'],
    ['slingshot', 'SLINGSHOT', slingshot, [16, 24, 34],
      'Each pad throws you most of the way. The rope is for the rest.'],
    ['cradle', "CAT'S CRADLE", cradle, [13, 19, 27],
      'Movers on every axis. There is always a hold. Find it before the floor finds you.'],
    ['freefall', 'FREEFALL', freefall, [28, 41, 60],
      'Long drops, deep catches. This is what the slow-mo meter is for.'],
    ['ironlung', 'IRON LUNG', ironlung, [35, 50, 73],
      'The long ones start here. Nothing is hard on its own; there is just a lot of it.'],
    ['nightshift', 'NIGHT SHIFT', nightshift, [18, 25, 37],
      'Movers for speed, fuses for the bail-out, and traffic on every deck.'],
    ['overpass', 'OVERPASS', overpass, [18, 26, 37],
      'Everything, in the order you learned it.']
  ];

  /* The backboard behind each goal used to be added here. It now lives in
   * levels.js build(), alongside the door sizing — it has to be placed after
   * the door's final width is known, or a wider door grows straight through
   * it, and it is a rule that should apply to every horizontal map rather
   * than just this pack. */
  PACK.forEach(function (p) {
    L.register({ id: p[0], name: p[1], par: p[3], hint: p[4], build: p[2] });
  });
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/levels-big.js */
/* levels-big.js — the three EXTRA BIG towers.
 *
 * A tower is a canyon: two full-height building faces with a corridor between
 * them, and you go up it. That shape does a lot of work at once —
 *
 *   - Both walls run the whole height, so a wall kick is always available as a
 *     RECOVERY — never as a way up. Crossing an 800px corridor takes ~1.9s and
 *     you fall 2700px in that time, so the rope is the only way to gain height.
 *   - Balconies alternate sides, so there is somewhere to land and re-plan
 *     roughly every storey. They are the closest thing to mercy in the mode.
 *   - Overhangs force the line off-centre; a rope thrown straight up has no arc
 *     in it and you just hang there, so the ladder always zig-zags.
 *
 * Nothing here can kill you and nothing catches you. There are no enemies and
 * no spikes: the tower's difficulty is entirely in reach, spacing and timing,
 * which is what keeps a lost 5-minute climb feeling like your fault. The street
 * at the bottom is solid, so a fall from the roof ends with you standing on the
 * pavement, looking up, with the clock still running. */
(function (global) {
  'use strict';
  var T = global.THWIP, M = T.M, Ph = T.Physics, L = T.Levels, K = L.kit;
  var solid = K.solid, ring = K.ring, ringLadder = K.ringLadder;

  var FACE = 620;      // how thick each building is; only the inner face matters
  var STREET = 420;    // depth of the pavement slab

  function mover(x, y, dx, dy, period, phase) {
    return ring(x, y, { move: { dx: dx, dy: dy, period: period, phase: phase || 0 } });
  }

  /* How far anything is allowed to stick out from a face. The ladder runs at
   * mid ± spread, so as long as spread keeps the rungs clear of REACH the
   * structures can never swallow one. */
  var REACH = 200;

  function clearOf(rect, solids) {
    for (var i = 0; i < solids.length; i++) if (Ph.overlap(rect, solids[i])) return false;
    return true;
  }

  /* One tower.
   *   h        climb height in px, street to roof
   *   gap      corridor width between the two inner faces
   *   spacing  vertical step of the ring ladder
   *   spread   how far the ladder swings either side of centre
   *   ledge    px between balconies
   *   alcove   px between narrow chimney alcoves (0 for none)
   *   cranes   px between moving rings (0 for none)
   *   fuses    fraction of the height, measured from the roof down, where
   *            rings start burning through (0 for none)
   *
   * The rung step is bounded by sqrt(spacing^2 + (2*spread)^2) and every tower
   * is tuned to keep that comfortably under WEB_RANGE — a ladder with one
   * unreachable rung is not a hard climb, it is an impossible one. */
  function tower(o) {
    var h = o.h, gap = o.gap, top = -h, mid = gap * 0.5;
    var rnd = M.rng(o.seed || 5);
    var solids = [];
    var y, i;

    // the two buildings, and the pavement between them
    solids.push(solid(-FACE, top - 900, FACE, h + 900 + STREET, 'wall'));
    solids.push(solid(gap, top - 900, FACE, h + 900 + STREET, 'wall'));
    solids.push(solid(0, 0, gap, STREET, 'ground'));
    /* The summit is a narrow platform in the middle of the corridor with open
     * sky either side of it, and the ladder's two columns come up through
     * those openings. A full-width roof deck seals the shaft — the goal ends
     * up on the far side of a solid ceiling — and a ledge against one face can
     * only be reached from that side, which strands anyone who tops out on the
     * other. This shape can be finished from either column, and overshooting
     * it just drops you back onto it. */
    solids.push(solid(mid - 90, top, 180, 24, 'block'));

    // balconies, alternating sides — the only rest the mode offers
    i = 0;
    for (y = -o.ledge; y > top + 600; y -= o.ledge) {
      var left = (i % 2 === 0);
      var len = 140 + Math.round(rnd() * 55);
      solids.push(left ? solid(0, y, len, 28, 'block')
        : solid(gap - len, y, len, 28, 'block'));
      // every fourth one carries an overhang: the line has to bend around it
      if (i % 4 === 3) {
        solids.push(left ? solid(0, y - 330, REACH, 34, 'block')
          : solid(gap - REACH, y - 330, REACH, 34, 'block'));
      }
      i++;
    }

    /* Buttresses: short columns off a face, spaced so they read as structure
     * and give you something to kick off on the way past. Deliberately kept
     * SHORT. An earlier pass made them full-height, which turned each one into
     * a 120px chimney you could get into but not usefully out of — the ladder
     * is on the far side of the column, so anyone who climbed one arrived
     * somewhere with nothing in reach. A tower should be lost to a missed
     * thwip, never to architecture you cannot leave. */
    if (o.alcove) {
      i = 0;
      for (y = -o.alcove; y > top + 1200; y -= o.alcove) {
        var hgt = 260 + Math.round(rnd() * 120);
        solids.push(i % 2 === 0 ? solid(0, y - hgt, 150, hgt, 'block')
          : solid(gap - 150, y - hgt, 150, hgt, 'block'));
        i++;
      }
    }

    /* The ladder. Rungs alternate sides at a fixed magnitude so the worst-case
     * step is known up front; the jitter only ever pulls a rung inward. If a
     * rung still lands in something, walk it toward the centre until it is
     * clear rather than dropping it and leaving a hole in the climb. */
    var anchors = [], side = 1, rung, ox, tries;
    for (y = -300; y > top + 300; y -= o.spacing) {
      ox = o.spread * (0.84 + rnd() * 0.16);
      rung = null;
      for (tries = 0; tries < 6 && !rung; tries++) {
        var cand = ring(Math.round(mid + side * ox), Math.round(y));
        if (clearOf(cand, solids)) rung = cand;
        else ox *= 0.72;                       // pull in toward the corridor
      }
      anchors.push(rung || ring(Math.round(mid), Math.round(y)));
      side = -side;
    }

    // cranes: moving holds down the middle, never out where a wall could eat
    // them. Extras on top of the ladder, never a rung the climb depends on.
    if (o.cranes) {
      i = 0;
      for (y = -o.cranes; y > top + 900; y -= o.cranes) {
        anchors.push(mover(Math.round(mid - 80), Math.round(y), 160, 0, 3.0, (i * 0.37) % 1));
        i++;
      }
    }

    /* Burn-through rings near the roof, where a snap costs the most. The fuse
     * is deliberately long — 1.8s against a swing cycle of roughly 1.5s. Short
     * enough that you cannot sit and think near the top, long enough that a
     * competent swing gets off in time. Anything tighter turns the last third
     * of a five-minute climb into a coin flip, which is a different feeling
     * from hard. */
    if (o.fuses) {
      var burnFrom = top + h * o.fuses;
      anchors.forEach(function (a) { if (a.y < burnFrom) a.fuse = 1.8; });
    }

    // two finishing rungs, one in each opening, so the summit can be taken
    // from whichever side of the corridor the climb happens to arrive on
    anchors.push(ring(Math.round(mid + o.spread), top + 230));
    anchors.push(ring(Math.round(mid - o.spread), top + 70));

    /* The summit is a band across the middle of the corridor rather than a
     * doorway. Both ladder columns rise through it, so topping out on either
     * side finishes the climb — after four minutes of this, missing by 40px of
     * corridor because you came up the wrong side would be a joke. */
    return {
      spawn: { x: Math.round(mid), y: 0 },
      goal: { x: Math.round(mid - 150), y: top - 110, w: 300, h: 110 },
      // the camera frames the whole canyon off this, so both faces stay on
      // screen — a tower that only ever shows open sky reads as nothing at all
      corridor: gap,
      killY: STREET + 460,          // unreachable: the pavement is solid
      solids: solids,
      anchors: anchors,
      hazards: [],
      enemies: []
    };
  }

  /* ---- 1 · THE LOBBY -----------------------------------------------------
   * Wide corridor, short rungs, a balcony every other storey. Teaches the
   * vertical language: zig-zag the ladder, release at the apex, land on
   * something when you lose the thread. Winnable on the third attempt. */
  function lobby() {
    return tower({ h: 7000, gap: 880, spacing: 200, spread: 118, ledge: 620,
      alcove: 2400, cranes: 0, fuses: 0, seed: 1201 });
  }

  /* ---- 2 · MIDTOWN RISE --------------------------------------------------
   * Longer rungs, a narrower corridor, balconies twice as far apart, and
   * cranes swinging through the line. Long enough that losing it near the top
   * genuinely stings. */
  function midtown() {
    return tower({ h: 16000, gap: 800, spacing: 222, spread: 120, ledge: 940,
      alcove: 3600, cranes: 1500, fuses: 0, seed: 1607 });
  }

  /* ---- 3 · THE SPIRE -----------------------------------------------------
   * Thirty thousand pixels. The rungs are at the edge of comfortable reach,
   * balconies are rare, and the top third burns through under you. This is the
   * one that is supposed to hurt. */
  function spire() {
    return tower({ h: 30000, gap: 820, spacing: 226, spread: 124, ledge: 1450,
      alcove: 4200, cranes: 1900, fuses: 0.18, seed: 2311 });
  }

  L.register({
    id: 'lobby', name: 'THE LOBBY', build: lobby, axis: 'y', par: [90, 130, 190],
    hint: 'Up. Nothing kills you, and nothing catches you either.'
  });
  L.register({
    id: 'midtown', name: 'MIDTOWN RISE', build: midtown, axis: 'y', par: [190, 270, 380],
    hint: 'Cranes swing through the line. Balconies are the only rest you get.'
  });
  L.register({
    id: 'spire', name: 'THE SPIRE', build: spire, axis: 'y', par: [300, 430, 600],
    hint: 'Sixteen hundred metres. The rings near the roof burn. Good luck.'
  });
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/modes.js */
/* modes.js — the three ways to play, as data.
 *
 * A mode is a rule set, not a content bundle: it says how failure works, where
 * slow-mo comes from, whether you can kick off walls, and what the results
 * screen scores you on. Level geometry is looked up by string id, so the same
 * layout can appear in more than one mode under different rules — which is
 * exactly what CLASSIC's three levels do as FAST's endurance finale.
 *
 *   fail     'soft'  respawn on last safe ground, +2s   (the original rule)
 *            'death' instant restart, deaths counted    (Karlson)
 *            'none'  nothing kills you; you just fall   (Only Up)
 *   slowmo   'auto'  42% whenever airborne + unattached (the original rule)
 *            'meter' held ability on a drainable bar, no automatic slow-mo
 *   scoring  'grade' S-D on time spent airborne
 *            'medals' gold/silver/bronze against par times
 *            'altitude' highest point reached, kept across failed runs
 */
(function (global) {
  'use strict';
  var T = global.THWIP;

  var MODES = [
    {
      id: 'classic',
      name: 'CLASSIC',
      tagline: 'THE ORIGINAL THREE',
      blurb: 'Three rooftops to learn on. Time slows when you let go, and a fall only ' +
        'costs you two seconds.',
      fail: 'soft',
      slowmo: 'auto',
      wallJump: false,
      plummet: false,
      scoring: 'grade',
      unlockBlock: 0,              // 0 = everything open from the start
      levels: ['skyline', 'rivet', 'gauntlet']
    },
    {
      id: 'fast',
      name: 'FAST PACED',
      tagline: '20 MAPS · DIE · RETRY',
      blurb: 'Twenty maps, one mistake each. Die, blink, go again. Slow-mo is on the ' +
        'right mouse button and it runs out.',
      fail: 'death',
      slowmo: 'meter',
      wallJump: true,
      plummet: false,
      scoring: 'medals',
      unlockBlock: 5,              // five at a time
      levels: [
        'launchpad', 'quickstep', 'dropin', 'kickflip', 'snapdecision',
        'pendulum', 'halfpipe', 'crosswind', 'grinder', 'chimney',
        'fuse', 'slingshot', 'cradle', 'freefall', 'ironlung',
        'nightshift', 'overpass',
        'skyline', 'rivet', 'gauntlet'
      ]
    },
    {
      id: 'big',
      name: 'EXTRA BIG',
      tagline: '3 TOWERS · NO CHECKPOINTS',
      blurb: 'Three towers and no checkpoints. Miss one ring near the roof and you ' +
        'get to see the whole building again.',
      fail: 'none',
      slowmo: 'auto',
      wallJump: true,
      plummet: true,
      scoring: 'altitude',
      unlockBlock: 0,
      levels: ['lobby', 'midtown', 'spire']
    }
  ];

  var byId = {};
  MODES.forEach(function (m) { byId[m.id] = m; });

  T.Modes = {
    list: MODES,
    get: function (id) { return byId[id] || byId.classic; },
    /* Which slot a level sits in inside a mode, 1-based, for 'L4' in the HUD. */
    numberOf: function (mode, levelId) {
      var i = mode.levels.indexOf(levelId);
      return i < 0 ? 1 : i + 1;
    },
    /* Blocks of `unlockBlock` open as you clear them; 0 means no gating. */
    isUnlocked: function (mode, index, clearedCount) {
      if (!mode.unlockBlock) return true;
      return index < (Math.floor(clearedCount / mode.unlockBlock) + 1) * mode.unlockBlock;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/hash.js */
/* hash.js — a checksum of everything the simulation is allowed to remember.
 *
 * This is the whole safety net for lockstep. Two clients that agree on the
 * inputs but disagree about the world will otherwise carry on happily,
 * rendering two different games, and you find out ten seconds later when one
 * player is at the goal and the other is in a pit. Hashing the state every
 * tick turns that into an exact tick number and a diff.
 *
 * Floats are hashed by their BITS, not by a rounded decimal. A checksum that
 * rounds to three places is a checksum that cannot see the divergence you are
 * actually hunting: desync starts in the last mantissa bit and doubles from
 * there, so by the time it shows up at 0.001 it has already changed the run.
 *
 * The one rule for anything added to the sim later: if it can change what
 * happens next, it belongs in here. If it is decoration — a particle, a
 * screen shake, a camera — it must not be, because those are allowed to
 * differ between two clients watching the same match.
 */
(function (global) {
  'use strict';
  var T = global.THWIP;

  var f64 = new Float64Array(1);
  var u32 = new Uint32Array(f64.buffer);

  /* FNV-1a, 32-bit, fed a byte at a time through the two words of a double.
   * Cheap enough to run every tick on a 4-player world without showing up in
   * a frame budget, and it changes completely on a one-bit input change. */
  function H(h, v) {
    h ^= v >>> 0;
    return Math.imul(h, 16777619) >>> 0;
  }

  function num(h, v) {
    // normalise the two zeroes and every NaN, so a hash mismatch always means
    // a real state difference rather than a sign bit nobody can observe
    if (v === 0) v = 0;
    else if (v !== v) return H(h, 0x7ff80000);
    f64[0] = v;
    return H(H(h, u32[0]), u32[1]);
  }

  function flag(h, v) { return H(h, v ? 1 : 0); }

  function rect(h, r) {
    h = num(h, r.x); h = num(h, r.y);
    return h;
  }

  function hashPlayer(h, p) {
    h = num(h, p.x); h = num(h, p.y);
    h = num(h, p.vx); h = num(h, p.vy);
    h = flag(h, p.grounded); h = flag(h, p.sliding);
    h = H(h, (p.facing + 2) | 0);
    h = H(h, (p.wallDir + 2) | 0);
    h = num(h, p.coyote); h = num(h, p.jumpBuf);
    h = num(h, p.missCd); h = num(h, p.stun); h = num(h, p.invuln);
    h = num(h, p.wallCoyote); h = num(h, p.wallLock); h = num(h, p.boostCd);
    h = flag(h, p.finished); h = flag(h, p.out);
    h = num(h, p.finishTime);
    h = H(h, p.deaths | 0);
    if (p.web) {
      h = H(h, 1);
      h = num(h, p.web.ax); h = num(h, p.web.ay); h = num(h, p.web.L);
      h = num(h, p.web.theta); h = num(h, p.web.omega);
      h = flag(h, p.web.taut);
      h = num(h, p.web.hold); h = num(h, p.web.age); h = num(h, p.web.stall);
    } else {
      h = H(h, 0);
    }
    return h;
  }

  function hashWorld(w) {
    var h = 2166136261, i, e, b, s, a;
    h = H(h, w.tickCount | 0);
    h = H(h, w.state === 'playing' ? 1 : w.state === 'dead' ? 2 : 3);
    h = num(h, w.runTime); h = num(h, w.penalty); h = num(h, w.airTime);
    h = num(h, w.timeScale); h = num(h, w.simTime);
    // the sub-step remainder and the held edges decide what the NEXT tick
    // does, so two worlds that agree on everything else and differ here are
    // already desynced — they just have not shown it yet
    h = num(h, w.acc);
    for (i = 0; i < w.pending.length; i++) {
      h = flag(h, w.pending[i].jump);
      h = flag(h, w.pending[i].fire);
      h = flag(h, w.pending[i].release);
    }
    h = num(h, w.slowCharge); h = flag(h, w.slowActive); h = flag(h, w.slowLock);
    h = num(h, w.deathTimer); h = num(h, w.fallTime); h = num(h, w.plummet);
    h = num(h, w.peakY); h = num(h, w.bestY);
    h = num(h, w.lastSafe.x); h = num(h, w.lastSafe.y); h = num(h, w.safeTimer);
    h = H(h, w.deaths | 0); h = H(h, w.respawns | 0); h = H(h, w.stuckCount | 0);
    h = H(h, w.thwips | 0); h = H(h, w.misses | 0);

    for (i = 0; i < w.players.length; i++) h = hashPlayer(h, w.players[i]);

    for (i = 0; i < w.enemies.length; i++) {
      e = w.enemies[i];
      h = num(h, e.x); h = num(h, e.y); h = num(h, e.vy);
      h = H(h, (e.dir + 2) | 0);
      h = flag(h, e.stuck);
      h = H(h, e.state === 'idle' ? 1 : 2);
      h = num(h, e.timer); h = num(h, e.aimX); h = num(h, e.aimY);
    }

    h = H(h, w.bullets.length);
    for (i = 0; i < w.bullets.length; i++) {
      b = w.bullets[i];
      h = num(h, b.x); h = num(h, b.y); h = num(h, b.vx); h = num(h, b.vy);
      h = num(h, b.life);
    }

    h = H(h, w.webShots.length);
    for (i = 0; i < w.webShots.length; i++) {
      s = w.webShots[i];
      h = num(h, s.x); h = num(h, s.y); h = num(h, s.life);
    }

    // level pieces that move or break, and so are state rather than scenery
    for (i = 0; i < w.movers.length; i++) h = rect(h, w.movers[i]);
    for (i = 0; i < w.fuses.length; i++) {
      a = w.fuses[i];
      h = num(h, a.load); h = flag(h, a.broken); h = num(h, a.regrow);
    }
    return h >>> 0;
  }

  /* A hash on its own says "these differ". This says where, which is the
   * difference between a five minute fix and an afternoon. */
  function diffWorlds(a, b) {
    var out = [], i, n;
    function cmp(label, x, y) {
      if (x !== y && !(x !== x && y !== y)) {
        out.push(label + ': ' + x + ' vs ' + y);
      }
    }
    cmp('tick', a.tickCount, b.tickCount);
    cmp('state', a.state, b.state);
    cmp('runTime', a.runTime, b.runTime);
    cmp('timeScale', a.timeScale, b.timeScale);
    cmp('slowCharge', a.slowCharge, b.slowCharge);
    n = Math.max(a.players.length, b.players.length);
    for (i = 0; i < n; i++) {
      var pa = a.players[i] || {}, pb = b.players[i] || {};
      cmp('p' + i + '.x', pa.x, pb.x);
      cmp('p' + i + '.y', pa.y, pb.y);
      cmp('p' + i + '.vx', pa.vx, pb.vx);
      cmp('p' + i + '.vy', pa.vy, pb.vy);
      cmp('p' + i + '.web', !!pa.web, !!pb.web);
      if (pa.web && pb.web) {
        cmp('p' + i + '.web.theta', pa.web.theta, pb.web.theta);
        cmp('p' + i + '.web.omega', pa.web.omega, pb.web.omega);
        cmp('p' + i + '.web.L', pa.web.L, pb.web.L);
        cmp('p' + i + '.web.taut', pa.web.taut, pb.web.taut);
      }
    }
    n = Math.max(a.enemies.length, b.enemies.length);
    for (i = 0; i < n; i++) {
      var ea = a.enemies[i] || {}, eb = b.enemies[i] || {};
      cmp('e' + i + '.x', ea.x, eb.x);
      cmp('e' + i + '.y', ea.y, eb.y);
      cmp('e' + i + '.timer', ea.timer, eb.timer);
      cmp('e' + i + '.stuck', ea.stuck, eb.stuck);
    }
    cmp('bullets', a.bullets.length, b.bullets.length);
    cmp('webShots', a.webShots.length, b.webShots.length);
    return out;
  }

  T.Hash = { world: hashWorld, diff: diffWorlds, mix: H, num: num };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* net/protocol.js */
/* net/protocol.js — how an input is written down.
 *
 * One tick of one player is three numbers: a bitmask of buttons and the two
 * coordinates of the cursor. It has to be exactly the same three numbers on
 * every machine, which is why the aim is ROUNDED here, at capture, and not
 * anywhere downstream. A cursor sits at a fractional world position that
 * depends on the window size, the zoom and the camera — all local, all
 * different on every screen — and feeding that raw into a shared simulation is
 * a desync in the first second. A whole pixel is far finer than anyone aims.
 *
 * The same encoding is the ghost's file format. A ghost is a saved input log
 * replayed through the same deterministic sim, so if the two used different
 * representations they would be two systems that only look alike; sharing this
 * file is what makes them one.
 *
 * Loaded by the browser as a plain script and by node as a module. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.THWIP = root.THWIP || {};
    root.THWIP.Proto = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null),
  function () {
    'use strict';

    var BIT = {
      LEFT: 1,
      RIGHT: 2,
      JUMP_HELD: 4,
      JUMP: 8,          // edge: pressed during this tick
      FIRE: 16,         // edge
      RELEASE: 32,      // edge
      SLOW: 64
    };

    var NEUTRAL = {
      left: false, right: false, jumpPressed: false, jumpHeld: false,
      firePressed: false, fireReleased: false, slowHeld: false, aimX: 0, aimY: 0
    };

    /* input object -> [bits, aimX, aimY] */
    function pack(inp) {
      if (!inp) return [0, 0, 0];
      var b = 0;
      if (inp.left) b |= BIT.LEFT;
      if (inp.right) b |= BIT.RIGHT;
      if (inp.jumpHeld) b |= BIT.JUMP_HELD;
      if (inp.jumpPressed) b |= BIT.JUMP;
      if (inp.firePressed) b |= BIT.FIRE;
      if (inp.fireReleased) b |= BIT.RELEASE;
      if (inp.slowHeld) b |= BIT.SLOW;
      return [b, Math.round(inp.aimX) | 0, Math.round(inp.aimY) | 0];
    }

    /* [bits, aimX, aimY] -> input object, reusing `out` if given */
    function unpack(a, out) {
      var o = out || {};
      var b = a ? a[0] | 0 : 0;
      o.left = (b & BIT.LEFT) !== 0;
      o.right = (b & BIT.RIGHT) !== 0;
      o.jumpHeld = (b & BIT.JUMP_HELD) !== 0;
      o.jumpPressed = (b & BIT.JUMP) !== 0;
      o.firePressed = (b & BIT.FIRE) !== 0;
      o.fireReleased = (b & BIT.RELEASE) !== 0;
      o.slowHeld = (b & BIT.SLOW) !== 0;
      o.aimX = a ? a[1] : 0;
      o.aimY = a ? a[2] : 0;
      return o;
    }

    function same(a, b) {
      return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
    }

    /* ---- log format -------------------------------------------------------
     * Run-length encoded, base-36, one string. A swing holds the same buttons
     * and a still cursor for a long stretch, so the runs are long and a 30
     * second ghost lands in a few kilobytes — which matters, because these
     * live in localStorage alongside every other level's. */
    function encodeLog(ticks) {
      var out = [], i, run = 1;
      for (i = 0; i < ticks.length; i++) {
        if (i + 1 < ticks.length && same(ticks[i], ticks[i + 1])) { run++; continue; }
        out.push((run > 1 ? run.toString(36) + '*' : '') +
          ticks[i][0].toString(36) + ',' +
          ticks[i][1].toString(36) + ',' +
          ticks[i][2].toString(36));
        run = 1;
      }
      return out.join(';');
    }

    function decodeLog(s) {
      var out = [], parts, i, k, seg, run, star, f;
      if (!s) return out;
      parts = String(s).split(';');
      for (i = 0; i < parts.length; i++) {
        seg = parts[i];
        if (!seg) continue;
        run = 1;
        star = seg.indexOf('*');
        if (star >= 0) {
          run = parseInt(seg.slice(0, star), 36) || 1;
          seg = seg.slice(star + 1);
        }
        f = seg.split(',');
        var tick = [parseInt(f[0], 36) | 0, parseInt(f[1], 36) | 0, parseInt(f[2], 36) | 0];
        for (k = 0; k < run; k++) out.push(tick);
      }
      return out;
    }

    return {
      BIT: BIT,
      NEUTRAL: NEUTRAL,
      pack: pack,
      unpack: unpack,
      same: same,
      encodeLog: encodeLog,
      decodeLog: decodeLog
    };
  });

;
/* modes/match.js */
/* modes/match.js — match rules, and the round runner that drives them.
 *
 * THWIP has two independent rule axes and it is worth being clear about which
 * is which, because both of them are called "modes" in conversation:
 *
 *   PLAY MODE   js/modes.js — CLASSIC / FAST / EXTRA BIG. What the LEVEL does
 *               to you: what a spike costs, where slow-mo comes from, whether
 *               you can kick off walls, what the results screen scores.
 *   MATCH RULES this file — SOLO / CO-OP / VERSUS. What the MATCH does with
 *               the result: how many bodies are in the world, whether they
 *               collide, what one player dying means for the others, when a
 *               round is over and how the lobby is ranked at the end.
 *
 * Any pairing is legal. Co-op through a FAST map means a spike wipes the whole
 * team; co-op through a tower means nothing can kill you and it is a race up
 * the side of a building with four people in the way.
 *
 * A rule set is data plus five small functions, and adding one is meant to be
 * an afternoon rather than a refactor. The contract:
 *
 *   id, name, blurb          for the lobby
 *   minPlayers, maxPlayers   what the lobby will let you start with
 *   rounds                   true if the host picks a round count
 *   playerCollision          bodies are solid to each other
 *   timeScale                'sim'   the play mode's slow-mo applies
 *                            'fixed' the clock always runs at 1.0
 *   countdown                ticks of GET READY before the round runs
 *   init(world)              called once, after the world is built
 *   onFail(world, p, cause)  a pit, a spike, a bullet, a body
 *   onGoal(world, p)         p touched the door
 *   tick(world)              once per tick, after the sub-steps
 *   complete(world)          the round is over
 *   clock(world)             the number the HUD shows
 *   scoreRound(world)        [{index, time, dnf}] for the round just ended
 *   standings(match)         the ranked table at the end of the match
 *
 * Everything above runs inside the simulation on every client, so it must be a
 * pure function of world state: no wall clock, no Math.random, no reading of
 * "am I the local player". Anything that breaks that rule desyncs the match. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M;

  var REG = {};
  var ORDER = [];

  function register(rules) {
    REG[rules.id] = rules;
    if (ORDER.indexOf(rules.id) < 0) ORDER.push(rules.id);
    return rules;
  }

  /* Shared helpers the rule sets lean on, kept here so three files do not
   * grow three subtly different copies of the same loop. */
  var util = {
    /* Nobody left to play: everyone has finished or been knocked out. */
    allDone: function (w) {
      for (var i = 0; i < w.players.length; i++) {
        if (w.players[i].active()) return false;
      }
      return true;
    },
    allFinished: function (w) {
      for (var i = 0; i < w.players.length; i++) {
        if (!w.players[i].finished) return false;
      }
      return true;
    },
    /* The classic solo behaviour for a soft fail, an instant-death mode and a
     * tower, in that order. Co-op and versus override the whole thing; this is
     * what "play it like the level says" means. */
    modeFail: function (w, p, cause) {
      if (w.mode.fail === 'none') {
        if (cause === 'pit') w.toSpawn(p);
        return;
      }
      if (w.mode.fail === 'death') { w.freeze(cause, p); return; }
      w.respawn(p);
    },
    /* Latest finish across the lobby — the number a team is judged on. */
    teamTime: function (w) {
      var t = 0;
      for (var i = 0; i < w.players.length; i++) {
        t = Math.max(t, w.playerTime(w.players[i]));
      }
      return t;
    }
  };

  T.MatchRules = {
    list: function () {
      return ORDER.map(function (id) { return REG[id]; });
    },
    ids: ORDER,
    register: register,
    util: util,
    get: function (id) {
      return REG[id] || REG.solo;
    },
    has: function (id) { return !!REG[id]; }
  };

  /* ---- the round runner --------------------------------------------------
   * A match is a sequence of rounds, each a fresh World. It is part of the
   * simulation: every client counts the countdown and the intermission off the
   * same tick stream and builds round two from the same seed, so nobody has to
   * be told when to start. The relay never sends a "next round" message and
   * could not be trusted to if it did — the timing would differ by a frame and
   * that is a desync.
   *
   * Solo runs through here too, with a one-round no-countdown rule set, so
   * there is exactly one path from "an input arrives" to "the world moves".
   * The ghost is the same machinery again with a saved input log. */
  function Match(cfg) {
    cfg = cfg || {};
    this.rules = T.MatchRules.get(cfg.rules || 'solo');
    this.modeId = cfg.modeId || 'classic';
    this.seed = (cfg.seed >>> 0) || 1;
    this.roundCount = Math.max(1, this.rules.rounds ? (cfg.rounds || 1) : 1);
    /* One level id per round. v1 fills it with the same map, but the round
     * runner has never known that: hand it a different id per round and you
     * have a playlist, with no other change anywhere. */
    this.levels = cfg.levels && cfg.levels.length
      ? cfg.levels.slice()
      : [];
    while (this.levels.length < this.roundCount) {
      this.levels.push(cfg.levelId || this.levels[0] || 'skyline');
    }
    this.names = (cfg.names || []).slice();
    this.playerCount = M.clamp(cfg.players || 1, 1, 8);
    this.localIndex = M.clamp(cfg.localIndex | 0, 0, this.playerCount - 1);

    this.round = 0;
    this.tickCount = 0;
    this.rounds = [];            // scoreRound() output, one entry per round
    this.state = 'countdown';    // countdown | running | intermission | done
    this.timer = this.rules.countdown || 0;
    this.world = null;
    this.startRound(0);
  }

  Match.prototype.levelId = function (i) {
    return this.levels[Math.min(i, this.levels.length - 1)];
  };

  Match.prototype.startRound = function (i) {
    this.round = i;
    this.world = new T.World(this.levelId(i), this.modeId, {
      players: this.playerCount,
      names: this.names,
      localIndex: this.localIndex,
      // a fresh stream per round, still fixed by the match seed
      seed: M.seedOf(this.seed, i + 1),
      rules: this.rules.id
    });
    this.state = (this.rules.countdown || 0) > 0 ? 'countdown' : 'running';
    this.timer = this.rules.countdown || 0;
  };

  /* One tick of the match. Always consumes exactly one input set, whatever
   * state it is in, so every client's tick number means the same thing even
   * while a countdown is running and nothing is moving. */
  Match.prototype.tick = function (inputs) {
    this.tickCount++;
    if (this.state === 'countdown') {
      if (--this.timer <= 0) this.state = 'running';
      return;
    }
    if (this.state === 'running') {
      this.world.tickFixed(inputs);
      if (this.world.state === 'clear') this.endRound();
      return;
    }
    if (this.state === 'intermission') {
      if (--this.timer <= 0) {
        if (this.round + 1 >= this.roundCount) this.state = 'done';
        else this.startRound(this.round + 1);
      }
    }
  };

  Match.prototype.endRound = function () {
    this.rounds.push({
      round: this.round,
      level: this.world.level.id,
      name: this.world.level.name,
      scores: this.rules.scoreRound(this.world)
    });
    if (this.round + 1 >= this.roundCount) {
      // the last round holds on the results, rather than blinking straight out
      this.state = 'intermission';
      this.timer = C.INTERMISSION_TICKS;
      this.round = this.roundCount - 1;
      this.finalRound = true;
    } else {
      this.state = 'intermission';
      this.timer = C.INTERMISSION_TICKS;
    }
  };

  Match.prototype.done = function () { return this.state === 'done'; };

  /* Cumulative table, lowest total first. Ties broken by slot so the order is
   * the same on every screen in the room. */
  Match.prototype.standings = function () {
    if (this.rules.standings) return this.rules.standings(this);
    var rows = [], i, k, r, s;
    for (i = 0; i < this.playerCount; i++) {
      rows.push({
        index: i,
        name: this.names[i] || ('P' + (i + 1)),
        splits: [], total: 0, dnfs: 0
      });
    }
    for (k = 0; k < this.rounds.length; k++) {
      r = this.rounds[k];
      for (i = 0; i < r.scores.length; i++) {
        s = r.scores[i];
        if (!rows[s.index]) continue;
        rows[s.index].splits.push(s);
        rows[s.index].total += s.dnf ? C.DNF_TIME : s.time;
        if (s.dnf) rows[s.index].dnfs++;
      }
    }
    rows.sort(function (a, b) {
      if (a.total !== b.total) return a.total - b.total;
      return a.index - b.index;
    });
    for (i = 0; i < rows.length; i++) rows[i].place = i + 1;
    return rows;
  };

  T.Match = Match;
})(typeof window !== 'undefined' ? window : globalThis);

;
/* modes/solo.js */
/* modes/solo.js — one player, the game as it has always been.
 *
 * This is not a special case sitting beside the multiplayer path; it is the
 * same path with one body in the world, and it exists as a rule set so that
 * every rule the other two override has a stated default. If a change here
 * changes single-player, it was going to change co-op and versus too.
 *
 * Everything in it defers to the play mode: a spike does whatever CLASSIC,
 * FAST or EXTRA BIG says a spike does, the clock counts real seconds at
 * whatever rate the mode's slow-mo is running, and touching the door ends the
 * run. The ghost replay uses this rule set as well — a ghost is a solo run in
 * its own world, fed a saved input log. */
(function (global) {
  'use strict';
  var T = global.THWIP, U = T.MatchRules.util;

  T.MatchRules.register({
    id: 'solo',
    name: 'SOLO',
    blurb: 'One runner, one clock.',
    minPlayers: 1,
    maxPlayers: 1,
    rounds: false,
    playerCollision: false,
    timeScale: 'sim',
    countdown: 0,

    init: function () {},

    onFail: function (w, p, cause) { U.modeFail(w, p, cause); },

    onGoal: function (w, p) {
      p.finished = true;
      p.finishTime = w.runTime;
      w.finishRound();
      w.emit('goal', {}, p);
    },

    tick: function () {},

    complete: function (w) { return U.allDone(w); },

    // the original: the run clock plus every penalty picked up along the way
    clock: function (w) {
      return (w.state === 'clear' ? w.finishTime : w.runTime) + w.penalty;
    },

    scoreRound: function (w) {
      var p = w.players[0];
      return [{
        index: 0,
        time: w.playerTime(p),
        dnf: !p.finished
      }];
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

;
/* modes/coop.js */
/* modes/coop.js — everyone gets to the door, or nobody does.
 *
 * Three rules, and the second one is the whole mode:
 *
 *   1. Bodies are SOLID. You bump, you shove, you land on each other's heads,
 *      and a team-mate arriving at speed will absolutely knock you off a
 *      ledge. That is not a bug to be filtered out later — it is the reason to
 *      play this instead of two people speedrunning in separate windows.
 *   2. One death is everyone's death. Whatever the play mode thinks a spike
 *      costs, in co-op it takes the entire team back to the start together.
 *      No individual respawns: there is no version of this where three people
 *      wait at the door while the fourth walks the level alone.
 *   3. The round ends when every player is through the door. The clock is one
 *      shared team clock and it stops on the LAST arrival, so getting there
 *      first is worth nothing on its own.
 *
 * Slow-mo stays live and is shared: if the whole team is in the air the world
 * goes slow for everyone, and anybody may spend the meter for the group. It is
 * a co-operative mode, so a collective resource is the point — and unlike
 * versus there is nobody to grief with it. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, U = T.MatchRules.util;

  T.MatchRules.register({
    id: 'coop',
    name: 'CO-OP',
    blurb: 'Solid bodies. One death resets the team. Everybody through the door.',
    minPlayers: 1,
    maxPlayers: 8,
    rounds: false,
    playerCollision: true,
    timeScale: 'sim',
    countdown: C.COUNTDOWN_TICKS,

    init: function () {},

    /* Any fatal contact, by anyone, is a team reset — including in EXTRA BIG,
     * where nothing normally kills you. Falling off a tower still doesn't:
     * `pit` under a 'none' mode puts that one body back on the street, exactly
     * as it does solo, because a 30,000px climb where one slip costs everyone
     * their progress is not a co-op mode, it is a punishment. */
    onFail: function (w, p, cause) {
      if (w.mode.fail === 'none') { U.modeFail(w, p, cause); return; }
      w.freeze(cause, p);
    },

    onGoal: function (w, p) {
      p.finished = true;
      p.finishTime = w.runTime;
      p.out = false;
      if (p.web) p.detach();
      p.vx = 0; p.vy = 0;
      w.emit('goal', { partial: true }, p);
      w.checkRoundOver();
    },

    tick: function () {},

    /* Everyone through. There is no elimination in co-op — a death took the
     * whole team back to the start, so the only way out of the level is the
     * door.
     *
     * Except by leaving. A player who disconnects is marked out, and if that
     * did not count as done here the remaining team would be locked into a
     * round with a win condition that can never be met: waiting at the goal
     * for somebody who shut their laptop. */
    complete: function (w) {
      for (var i = 0; i < w.players.length; i++) {
        if (!w.players[i].finished && !w.players[i].out) return false;
      }
      return true;
    },

    // one shared clock, stopped by the last arrival
    clock: function (w) {
      return w.state === 'clear' ? U.teamTime(w) : w.runTime + w.penalty;
    },

    scoreRound: function (w) {
      var out = [], i, p, team = 0;
      // the team clock is the last ARRIVAL, so somebody who left partway does
      // not hand the room a time they did not earn
      for (i = 0; i < w.players.length; i++) {
        if (w.players[i].finished) team = Math.max(team, w.playerTime(w.players[i]));
      }
      for (i = 0; i < w.players.length; i++) {
        p = w.players[i];
        out.push({
          index: i,
          time: w.playerTime(p),
          dnf: !p.finished,
          team: team
        });
      }
      return out;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

;
/* modes/versus.js */
/* modes/versus.js — a ranked speedrun, best cumulative time over N rounds.
 *
 * Everyone runs the same level at the same time, on one life each. Your round
 * time is your own clock from the start of the round to the moment you touch
 * the door; die and the round is over for you and scores as a DNF. After the
 * last round the totals are summed and the lobby is ranked lowest-first.
 *
 * Two deliberate differences from co-op:
 *
 *   Bodies pass straight through each other. In co-op the shoving IS the
 *   mode; here it would only ever be griefing — standing in a doorway costs
 *   the blocker nothing and costs the blocked everything, and no amount of
 *   tuning fixes an incentive that lopsided. This is a race against the clock,
 *   not against the other bodies.
 *
 *   The clock runs at 1.0 and nothing may slow it. Slow-mo is one world-wide
 *   time scale, so in a shared world it is a lever on everyone else's run:
 *   whoever holds the meter decides how fast the player next to them
 *   experiences their own attempt. In a ranked mode that is not a resource,
 *   it is a weapon, so versus opts out of the time scale entirely.
 *
 * A round also cannot run forever. One player standing still would otherwise
 * hold the whole lobby at the results screen indefinitely, so an unfinished
 * run is called at ROUND_LIMIT and scored as a DNF like any other. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, U = T.MatchRules.util;

  T.MatchRules.register({
    id: 'versus',
    name: 'VERSUS',
    blurb: 'Same map, one life, best cumulative time over the round count wins.',
    minPlayers: 1,
    maxPlayers: 8,
    rounds: true,
    playerCollision: false,
    timeScale: 'fixed',
    countdown: C.COUNTDOWN_TICKS,

    init: function () {},

    /* One life. Whatever the play mode would have done — a soft respawn with a
     * time penalty, an instant retry — in versus a hazard ends your round and
     * everyone else keeps running. A tower, where nothing kills you, is the
     * one exception: there the fall is the punishment and the run continues. */
    onFail: function (w, p, cause) {
      if (w.mode.fail === 'none') { U.modeFail(w, p, cause); return; }
      w.eliminate(p, cause);
    },

    onGoal: function (w, p) {
      p.finished = true;
      p.finishTime = w.runTime;
      if (p.web) p.detach();
      p.vx = 0; p.vy = 0;
      w.emit('goal', { partial: true }, p);
      w.checkRoundOver();
    },

    tick: function (w) {
      if (w.state !== 'playing') return;
      if (w.runTime < C.ROUND_LIMIT) return;
      for (var i = 0; i < w.players.length; i++) {
        if (w.players[i].active()) w.eliminate(w.players[i], 'timeout');
      }
    },

    complete: function (w) { return U.allDone(w); },

    // your own run, not the lobby's — the HUD clock is yours alone
    clock: function (w) { return w.playerTime(w.player); },

    scoreRound: function (w) {
      var out = [], i, p;
      for (i = 0; i < w.players.length; i++) {
        p = w.players[i];
        out.push({
          index: i,
          time: p.finished ? p.finishTime + p.penalty : C.DNF_TIME,
          dnf: !p.finished
        });
      }
      return out;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/world.js */
/* world.js — the whole simulation, with no rendering and no DOM.
 *
 * The world advances in whole TICKS and in nothing else. One tick is
 * C.SUBSTEPS physics sub-steps of C.DT, it consumes exactly one input per
 * player, and it is the only way time passes in here. There is no frame delta
 * anywhere below this line: two machines running the same inputs through the
 * same number of ticks get the same world, bit for bit, which is what makes
 * the lockstep netcode in net/ possible at all.
 *
 * What that cost, and why it was worth paying: the old loop took a real frame
 * delta and folded it into the clock, the slow-mo blend and the meter. All
 * three were then functions of your framerate — playable, but not
 * reproducible, and two clients could never have agreed on them. They are now
 * functions of the tick count. `tick(realDt, input)` survives at the bottom as
 * a shim for the dev tools, and it does the same thing every driver does:
 * turns real seconds into a whole number of ticks.
 *
 * The world holds PLAYERS, plural — one in a solo run, two to eight in a
 * match, plus whatever a ghost replay is doing in its own instance. Sim code
 * iterates `players` in slot order and must never read `world.player`, which
 * exists only so the camera, the HUD and the results screen have something to
 * point at. "Which one is me" is the one fact clients disagree about, so it
 * cannot be allowed to change what happens.
 *
 * main.js drives it a tick at a time from real frames; net/client.js drives it
 * a tick at a time from the relay; tools/simtest.js drives the exact same code
 * with a scripted autopilot. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M, Ph = T.Physics, Tg = T.Trig;

  var NEUTRAL = {
    left: false, right: false, jumpPressed: false, jumpHeld: false,
    firePressed: false, fireReleased: false, slowHeld: false, aimX: 0, aimY: 0
  };

  /* Where slot i stands at the start of a round. Spread around the level's
   * spawn point so a co-op team does not begin the round inside each other,
   * alternating sides so the middle of the pack is always the low slots. */
  function spawnOffset(i, n) {
    if (n < 2) return 0;
    var step = 30;
    return (((i + 1) >> 1) * step) * (i % 2 ? -1 : 1);
  }

  /* new World(levelId, modeId, opts)
   *   levelId  string id, or a numeric index into the original three
   *   modeId   which rule set the LEVEL plays by (classic / fast / big)
   *   opts     players, names, localIndex, seed, rules (solo / coop / versus)
   * The two rule axes are independent on purpose: `mode` says what the level
   * does to you, `rules` says what the match does with the result. */
  function World(levelId, modeId, opts) {
    opts = opts || {};
    this.mode = T.Modes.get(modeId || 'classic');
    this.rules = T.MatchRules.get(opts.rules || 'solo');
    this.seed = (opts.seed >>> 0) || 1;
    this.levelIndex = levelId;
    this.level = T.Levels.build(levelId);
    this.levelNum = T.Modes.numberOf(this.mode, this.level.id);

    // collidable geometry = level solids + girder-style anchors
    this.solids = this.level.solids.concat(
      this.level.anchors.filter(function (a) { return a.solid; })
    );
    this.blockerTargets = this.solids.map(function (s) {
      return { rect: s, kind: 'blocker', ref: s };
    });
    this.anchorTargets = this.level.anchors.map(function (a) {
      return { rect: a, kind: 'anchor', ref: a };
    });
    this.rayTargetsSolid = this.blockerTargets;
    this.staticTargets = this.anchorTargets.concat(this.blockerTargets);
    this._targets = [];
    /* Scratch rects for the per-step collision tests. These are the hottest
     * object literals in the file: a bullet built one every sub-step, a
     * web-shot built two, and the safe-ground probe built one per player.
     * None of them outlives the test it is used for. */
    this._hbox = { x: 0, y: 0, w: 0, h: 0 };
    this._sbox = { x: 0, y: 0, w: C.WEB_SHOT_R * 2, h: C.WEB_SHOT_R * 2 };
    this._stip = { x: 0, y: 0, w: 0, h: 0 };
    this._safe = { x: 0, y: 0, w: 0, h: 0 };

    // pieces that need per-step work, pulled out once so step() isn't walking
    // the whole anchor list on maps that have none of them
    this.movers = this.level.anchors.filter(function (a) { return !!a.move; });
    this.fuses = this.level.anchors.filter(function (a) { return a.fuse > 0; });
    this.boosts = this.level.boosts;

    var n = M.clamp(opts.players || 1, 1, 8);
    var names = opts.names || [];
    this.players = [];
    for (var i = 0; i < n; i++) {
      var p = new T.Player(this.level.spawn.x + spawnOffset(i, n), this.level.spawn.y, i);
      if (names[i]) p.name = names[i];
      this.players.push(p);
    }
    /* View only. Never read this from simulation code. */
    this.localIndex = M.clamp(opts.localIndex | 0, 0, n - 1);
    this.player = this.players[this.localIndex];

    var self = this;
    this.enemies = this.level.enemies.map(function (d, k) {
      // seeded from the match seed and the unit's slot, so every client gets
      // the same patrol stagger and a retry gets the same one again
      return new T.Enemy(d, M.seedOf(self.seed, k + 1));
    });
    /* One raycast target per enemy, built once and refreshed in place.
     * buildTargets runs on every reticle frame and on every candidate aim
     * assist evaluates — half a dozen times a frame — and it used to allocate
     * a wrapper and an inflated rect per live enemy each time. These rects DO
     * outlive the call that fills them (the array is handed to raycast and read
     * afterwards), which is why they are owned here rather than borrowed from
     * Physics' scratch. */
    this.enemyTargets = this.enemies.map(function (e) {
      return { rect: { x: 0, y: 0, w: 0, h: 0 }, kind: 'enemy', ref: e };
    });
    this.bullets = [];
    this.webShots = [];       // web-shots in flight, see updateWebShots
    this.events = [];
    this.deaths = 0;              // survives reset(): it counts the whole session
    this.bestY = this.level.spawn.y;
    this.tickCount = 0;
    this.acc = 0;                 // world seconds owed to the physics sub-step
    this.pending = this.players.map(function () {
      return { jump: false, fire: false, release: false };
    });
    this._one = [null];
    this._legacyAcc = 0;
    this.reset();
    if (this.rules.init) this.rules.init(this);
  }

  World.prototype.reset = function () {
    var L = this.level, n = this.players.length, i, p;
    for (i = 0; i < n; i++) {
      p = this.players[i];
      p.resetRun();
      p.reset(L.spawn.x + spawnOffset(i, n), L.spawn.y);
      p.airTime = 0;
    }
    this.enemies.forEach(function (e) { e.reset(); });
    this.bullets.length = 0;
    this.webShots.length = 0;
    this.events.length = 0;
    this.runTime = 0;
    this.penalty = 0;
    this.airTime = 0;
    this.state = 'playing';
    this.respawns = 0;
    this.stuckCount = 0;
    this.shake = 0;
    this.flash = 0;
    this.timeScale = 1;
    this.acc = 0;
    for (i = 0; i < this.pending.length; i++) {
      this.pending[i].jump = this.pending[i].fire = this.pending[i].release = false;
    }
    this.lastSafe = { x: L.spawn.x, y: L.spawn.y };
    this.safeTimer = 0;
    this.finishTime = 0;
    this.thwips = 0;
    this.misses = 0;

    this.animTime = 0;
    this.simTime = 0;             // advances at the simulation's own rate
    this.slowCharge = 1;          // meter modes start full
    this.slowActive = false;
    this.slowLock = false;        // set when it runs dry, cleared on release
    this.deathTimer = 0;
    this.fallTime = 0;            // uninterrupted freefall, drives the plummet
    this.plummet = 0;             // 0..1 ramp into fast-forward
    this.peakY = L.spawn.y;       // highest point reached this attempt
    this.boostCharge = 0;         // decorative: fades the pad you just hit

    this.movers.forEach(function (a) {
      a.x = a.bx; a.y = a.by;
    });
    this.fuses.forEach(function (a) {
      a.load = 0; a.broken = false; a.regrow = 0;
    });
    this.boosts.forEach(function (b) { b.glow = 0; });
  };

  /* An event carries the player it happened to, so the driver can put the
   * sound and the sparks in the right place with more than one body on
   * screen. `p` is null for anything the world did on its own. */
  World.prototype.emit = function (type, data, p) {
    this.events.push({ type: type, data: data, p: p || null });
  };

  /* Screen shake and the damage flash are camera dressing, not state: they are
   * deliberately outside the checksum, and only ever raised by something that
   * happened to the player this client is looking through. Being thrown around
   * by a team-mate's landing on the far side of the map is noise. */
  World.prototype.shakeAdd = function (n, p) {
    if (p && p !== this.player) return;
    this.shake = Math.min(22, this.shake + n);
  };
  World.prototype.flashAdd = function (n, p) {
    if (p && p !== this.player) return;
    this.flash = Math.max(this.flash, n);
  };

  World.prototype.addPenalty = function (s, p) {
    this.penalty += s;
    if (p) p.penalty += s;
  };

  /* What the clock reads. Which clock that is — your own run, or the team's —
   * is the match rules' business. */
  World.prototype.displayTime = function () { return this.rules.clock(this); };

  /* One player's time for this round: their own finish if they got one, the
   * running clock if they are still out there, plus whatever they have picked
   * up in penalties. */
  World.prototype.playerTime = function (p) {
    return (p.finished ? p.finishTime : this.runTime) + p.penalty;
  };

  World.prototype.airRatio = function () {
    var p = this.player;
    var t = p.finished ? p.finishTime : this.runTime;
    return t > 0.2 ? M.clamp(p.airTime / t, 0, 1) : 0;
  };
  World.prototype.grade = function () {
    var r = this.airRatio();
    if (r >= 0.92) return 'S';
    if (r >= 0.80) return 'A';
    if (r >= 0.65) return 'B';
    if (r >= 0.45) return 'C';
    return 'D';
  };

  /* Medal for a finished time against the level's [gold, silver, bronze] par. */
  World.prototype.medal = function (t) {
    var p = this.level.par;
    if (!p) return null;
    if (t == null) t = this.displayTime();
    if (t <= p[0]) return 'GOLD';
    if (t <= p[1]) return 'SILVER';
    if (t <= p[2]) return 'BRONZE';
    return null;
  };

  /* How far up the tower you are, in px above the street, and as a fraction of
   * the full climb. peakY is the best of THIS attempt; bestY survives falls,
   * which is the only progress an Only Up run has to show for itself. */
  World.prototype.height = function () {
    return Math.max(0, this.level.baseY - this.player.cy());
  };
  World.prototype.peakHeight = function () {
    return Math.max(0, this.level.baseY - this.peakY);
  };
  World.prototype.sessionHeight = function () {
    return Math.max(0, this.level.baseY - this.bestY);
  };
  World.prototype.climbRatio = function () {
    return M.clamp(this.sessionHeight() / this.level.climb, 0, 1);
  };

  /* ---- who is still playing --------------------------------------------- */

  World.prototype.activeCount = function () {
    var n = 0;
    for (var i = 0; i < this.players.length; i++) if (this.players[i].active()) n++;
    return n;
  };

  /* Nearest active body to a point, ties broken by slot order so the answer
   * never depends on anything but the state itself. */
  World.prototype.nearestPlayer = function (x, y) {
    var best = null, bd = Infinity, i, p, d;
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      if (!p.active()) continue;
      d = M.dist(x, y, p.cx(), p.cy());
      if (d < bd) { bd = d; best = p; }
    }
    // everyone finished or out: the last body standing keeps shooters honest
    return best || this.players[0];
  };

  World.prototype.hasLineOfSight = function (x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, d = M.len(dx, dy);
    if (d < 1) return true;
    var hit = Ph.raycast(x1, y1, dx / d, dy / d, d - 2, this.blockerTargets);
    return !hit;
  };

  World.prototype.spawnBullet = function (x, y, vx, vy) {
    this.bullets.push({ x: x, y: y, vx: vx, vy: vy, r: 7, life: C.BULLET_LIFE });
    this.emit('shoot', { x: x, y: y });
  };

  /* ---- the thwip -------------------------------------------------------- */

  /* Anchors + world geometry + live enemies, as raycast targets. Geometry is in
   * there as a blocker so you can never web something through a wall. Other
   * players are deliberately NOT targets: bodies are things you bump into, not
   * things you tie a rope to. */
  World.prototype.buildTargets = function () {
    var t = this._targets, st = this.staticTargets, et = this.enemyTargets;
    var i, s, n = 0;
    for (i = 0; i < st.length; i++) {
      s = st[i];
      // a snapped ring is not there any more, for the ray or the reticle
      if (s.kind === 'anchor' && s.ref.broken) continue;
      t[n++] = s;
    }
    for (i = 0; i < et.length; i++) {
      if (et[i].ref.stuck) continue;
      Ph.inflateInto(et[i].rect, et[i].ref.box(), 4);
      t[n++] = et[i];
    }
    t.length = n;
    return t;
  };

  /* What a shot would hit right now — for the reticle. No side effects.
   *
   * The record is scratch and is valid until the next call. Aim assist walks
   * a handful of candidates through here every frame and the crosshair asks
   * again straight after; both read it before asking again. */
  var _shot = { kind: null, ref: null, x: 0, y: 0 };

  World.prototype.previewShot = function (aimX, aimY, p) {
    p = p || this.player;
    var cx = p.cx(), cy = p.cy();
    var dx = aimX - cx, dy = aimY - cy;
    var l = M.len(dx, dy);
    if (l < 0.0001) return null;
    var hit = Ph.raycast(cx, cy, dx / l, dy / l, C.WEB_RANGE, this.buildTargets());
    if (!hit) return null;
    _shot.kind = hit.target.kind;
    _shot.ref = hit.target.ref;
    _shot.x = hit.x;
    _shot.y = hit.y;
    return _shot;
  };

  World.prototype.fire = function (aimX, aimY, p) {
    p = p || this.player;
    var cx = p.cx(), cy = p.cy();
    var dx = aimX - cx, dy = aimY - cy;
    var l = M.len(dx, dy);
    if (l < 0.0001) return false;
    dx /= l; dy /= l;

    var hit = Ph.raycast(cx, cy, dx, dy, C.WEB_RANGE, this.buildTargets());
    if (!hit) return this.whiff(cx + dx * C.WEB_RANGE, cy + dy * C.WEB_RANGE, p);

    if (hit.target.kind === 'enemy') {
      /* Launch a web-shot rather than resolving it here.
       *
       * What the click MEANS is still decided instantly by the raycast, so
       * the reticle's colour is never a lie about which action you are about
       * to take — but the web itself has to fly. Tagging an enemy still never
       * costs your current swing. */
      this.webShots.push({
        x: cx, y: cy, vx: dx * C.WEB_SHOT_SPEED, vy: dy * C.WEB_SHOT_SPEED,
        from: { x: cx, y: cy }, life: (C.WEB_RANGE * 1.15) / C.WEB_SHOT_SPEED,
        owner: p.index
      });
      if (!p.web) p.missCd = C.WEB_MISS_CD;
      this.emit('websho', { x: cx, y: cy }, p);
      return true;
    }

    if (hit.target.kind === 'anchor') {
      if (p.web) { p.detach(); }
      p.attach(hit.x, hit.y, hit.target.ref);
      this.thwips++;
      p.thwips++;
      this.emit('thwip', { x: hit.x, y: hit.y, L: p.web.L }, p);
      return true;
    }

    // hit plain geometry: nothing to hold onto
    return this.whiff(hit.x, hit.y, p);
  };

  World.prototype.whiff = function (x, y, p) {
    p = p || this.player;
    if (p.web) {
      // a click into nothing while swinging is just a manual release — no
      // cooldown, because re-thwipping instantly is the point of the game
      p.detach();
      this.emit('release', { x: x, y: y }, p);
      return false;
    }
    p.missCd = C.WEB_MISS_CD;
    this.misses++;
    p.misses++;
    this.emit('whiff', { x: x, y: y }, p);
    return false;
  };

  /* ---- time scale ------------------------------------------------------
   * Three sources, by mode:
   *   'auto'  the original rule — 42% whenever airborne and unattached
   *   'meter' no automatic slow-mo at all; 35% only while the button is held
   *           and the meter has charge left
   * On top of either, Only Up towers FAST-FORWARD a long fall. Falling 30,000px
   * at 42% would be the better part of a minute of watching yourself lose; the
   * plummet ramp turns it into a ~6s whoosh that still hurts.
   *
   * With more than one body in the world there is still only one clock, so the
   * rule becomes unanimous: it slows when EVERY player is falling free, and
   * the meter answers to anyone holding the button. A match whose rules say
   * 'fixed' opts out of all of it and runs at full speed — see modes/versus.js
   * for why a race should not hand anyone a lever on everyone else's clock. */
  World.prototype.timeTarget = function (realDt, inputs) {
    var i, p, n = 0, allFree = true, allFalling = true, wants = false;
    if (this.rules.timeScale === 'fixed') return 1;

    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      if (!p.active()) continue;
      n++;
      if (p.web || p.grounded) { allFree = false; allFalling = false; }
      else if (p.vy <= 240) allFalling = false;
      if (inputs[i] && inputs[i].slowHeld) wants = true;
    }
    var free = this.state === 'playing' && n > 0 && allFree;

    if (this.mode.plummet) {
      this.fallTime = (free && allFalling) ? this.fallTime + realDt : 0;
      var want = this.fallTime > C.PLUMMET_AFTER ? 1 : 0;
      this.plummet = M.clamp(this.plummet + (want ? realDt : -realDt * 3) * C.PLUMMET_RAMP, 0, 1);
    }

    if (this.mode.slowmo === 'meter') {
      wants = wants && this.state === 'playing';
      // Running the meter dry locks it out until you let go. Without that it
      // refills a sliver and re-engages on the very next frame, and a held
      // button turns into a strobe of half-speed instead of an ability you
      // spent. Emptying it is supposed to cost you something.
      if (!wants) this.slowLock = false;
      if (wants && !this.slowLock &&
          (this.slowActive ? this.slowCharge > 0 : this.slowCharge > C.SLOW_MIN_TAP)) {
        this.slowActive = true;
        this.slowCharge -= realDt * C.SLOW_DRAIN;
        if (this.slowCharge <= 0) {
          this.slowCharge = 0;
          this.slowActive = false;
          this.slowLock = true;
        }
      } else {
        this.slowActive = false;
        this.slowCharge = Math.min(1, this.slowCharge + realDt * C.SLOW_REFILL);
      }
      return this.slowActive ? C.SLOW_METER : 1;
    }

    if (this.plummet > 0) return M.lerp(free ? C.SLOWMO : 1, C.PLUMMET_SCALE, this.plummet);
    return free ? C.SLOWMO : 1;
  };

  /* ---- the tick ---------------------------------------------------------
   * One input per player in, one identical world out.
   *
   * A tick is exactly 1/60 of a REAL second — not of world time. That
   * distinction is the whole design. The clock, the slow-mo blend and the
   * meter all count real seconds, exactly as they did when they were fed a
   * frame delta, so a tick can simply hand them the constant they were always
   * averaging towards. What varies is how much WORLD each tick buys: at half
   * time scale a tick is worth half a sub-step's-worth of movement, and the
   * accumulator below carries the remainder to the next one.
   *
   * Pinning the tick to real time rather than to sim time buys three things.
   * The clock still costs you real seconds while the world crawls, which is
   * what makes slow-mo a decision rather than a free upgrade. Input is still
   * sampled sixty times a real second no matter how slow the world is, so
   * bullet time still means finer control and not laggier control. And at a
   * steady 60fps the sub-step sequence is exactly the one the old
   * frame-delta loop produced, so nothing about how the game feels moved —
   * it just stopped depending on your monitor.
   *
   * `acc` and `pending` are simulation state like any other: they are in the
   * checksum, and they are why a click during heavy slow-mo — where a tick
   * can buy no sub-step at all — is held rather than dropped. */
  World.prototype.tickFixed = function (inputs) {
    var i, p, inp, realDt = C.TICK_DT;
    inputs = inputs || [];
    this.tickCount++;

    for (i = 0; i < this.players.length; i++) {
      this.players[i].snapshot();
      inp = inputs[i];
      if (!inp) continue;
      p = this.pending[i];
      if (inp.jumpPressed) p.jump = true;
      if (inp.firePressed) p.fire = true;
      if (inp.fireReleased) p.release = true;
    }

    this.animTime += realDt;

    if (this.state === 'playing') {
      this.runTime += realDt;
      var anyAir = false;
      for (i = 0; i < this.players.length; i++) {
        p = this.players[i];
        if (!p.active()) continue;
        if (p.airborne()) { p.airTime += realDt; anyAir = true; }
      }
      if (anyAir) this.airTime += realDt;
    }

    // a mode that kills holds on the death frame, then starts the attempt over
    if (this.state === 'dead') {
      this.deathTimer -= realDt;
      this.decay(realDt);
      if (this.deathTimer <= 0) this.retry();
      return;
    }

    var targetScale = this.timeTarget(realDt, inputs);
    this.timeScale = M.lerp(this.timeScale, targetScale, Math.min(1, realDt * C.SLOWMO_BLEND));
    if (Math.abs(this.timeScale - targetScale) < 0.02) this.timeScale = targetScale;

    this.decay(realDt);
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      if (p.web) p.web.hold += realDt;
    }

    this.acc += realDt * this.timeScale;
    if (this.acc > 0.25) this.acc = 0.25;
    var guard = 0, edge = true;
    while (this.acc >= C.DT && guard++ < 8) {
      this.step(C.DT, inputs, edge);
      edge = false;
      this.acc -= C.DT;
      if (this.state !== 'playing') break;
    }
    if (this.rules.tick) this.rules.tick(this);
  };

  World.prototype.decay = function (realDt) {
    this.shake = Math.max(0, this.shake - realDt * 26);
    this.flash = Math.max(0, this.flash - realDt * 3);
    this.boostCharge = Math.max(0, this.boostCharge - realDt * 2.5);
  };

  /* ---- legacy driver ----------------------------------------------------
   * Real seconds in, whole ticks out. The game itself does not use this — see
   * the driver in main.js, which has to interleave the network — but every dev
   * tool under tools/ does, and so does anything that wants to poke the sim
   * with a frame delta and not think about it. */
  World.prototype.tick = function (realDt, input) {
    input = input || NEUTRAL;
    // edges belong to the first tick this call produces, and survive a call
    // that produces none
    this._one[0] = input;
    this._legacyAcc = Math.min(0.25, this._legacyAcc + realDt);
    var guard = 0, ran = false;
    while (this._legacyAcc >= C.TICK_DT && guard++ < 8) {
      this._legacyAcc -= C.TICK_DT;
      this.tickFixed(this._one);
      if (!ran) {
        ran = true;
        // one press is one press, however many ticks this call runs
        this._one[0] = {
          left: input.left, right: input.right,
          jumpHeld: input.jumpHeld, slowHeld: input.slowHeld,
          aimX: input.aimX, aimY: input.aimY,
          jumpPressed: false, firePressed: false, fireReleased: false
        };
      }
      if (this.state === 'clear') break;
    }
    if (!ran) {
      // no tick this call: hold the edges so the next one gets them
      var pend = this.pending[0];
      if (input.jumpPressed) pend.jump = true;
      if (input.firePressed) pend.fire = true;
      if (input.fireReleased) pend.release = true;
    }
  };

  /* Death in a 'death' mode is a full restart of the attempt — the clock goes
   * back to zero, exactly like hitting R. Only the death tally carries over.
   * In co-op the same path takes the whole team back to the start. */
  World.prototype.retry = function () {
    var d = this.deaths;
    var b = this.bestY;
    var perPlayer = this.players.map(function (p) { return p.deaths; });
    this.reset();
    this.deaths = d;
    this.bestY = b;
    for (var i = 0; i < this.players.length; i++) this.players[i].deaths = perPlayer[i];
    this.emit('teamreset', null, null);
  };

  /* Stop the world on the death frame. Whoever caused it is remembered so the
   * card can say whose fault it was. */
  World.prototype.freeze = function (cause, p) {
    if (this.state !== 'playing') return;
    this.state = 'dead';
    this.deathTimer = C.DEATH_RESPAWN;
    this.deaths++;
    if (p) p.deaths++;
    this.diedTo = p || null;
    this.deathCause = cause;
    this.shakeAdd(14);
    this.flash = 1;
    for (var i = 0; i < this.players.length; i++) {
      if (this.players[i].web) this.players[i].detach();
    }
    this.emit('die', { cause: cause, x: (p || this.player).cx(), y: (p || this.player).cy() }, p);
  };

  /* Take one body out of the round and leave the rest of it running. */
  World.prototype.eliminate = function (p, cause) {
    if (!p.active()) return;
    p.out = true;
    p.deaths++;
    this.deaths++;
    if (p.web) p.detach();
    p.vx = 0; p.vy = 0;
    this.emit('die', { cause: cause, x: p.cx(), y: p.cy() }, p);
    this.checkRoundOver();
  };

  /* Put a body back on the spawn without ending anything — the tower rule. */
  World.prototype.toSpawn = function (p) {
    p.web = null;
    p.reset(this.level.spawn.x + spawnOffset(p.index, this.players.length),
      this.level.spawn.y);
    this.emit('respawn', null, p);
  };

  World.prototype.respawn = function (p) {
    p = p || this.player;
    p.web = null;
    p.reset(this.lastSafe.x, this.lastSafe.y);
    p.invuln = 1.0;            // never respawn straight into another hit
    this.respawns++;
    this.addPenalty(C.PIT_PENALTY, p);
    this.shakeAdd(9, p);
    this.flashAdd(1, p);
    this.emit('respawn', null, p);
  };

  /* What a hazard or a pit does. The play mode has an opinion (soft fail,
   * instant death, nothing at all) and the match rules get the final say —
   * co-op turns any death into a team reset no matter what the level thinks.
   * See modes/ for the three implementations. */
  World.prototype.fail = function (cause, p) {
    this.rules.onFail(this, p || this.player, cause);
  };

  World.prototype.reachGoal = function (p) {
    if (!p.active()) return;
    this.rules.onGoal(this, p);
  };

  /* Everyone has either finished or been knocked out: the round is over. The
   * rules decide what "everyone" means. */
  World.prototype.checkRoundOver = function () {
    if (this.state !== 'playing') return;
    if (this.rules.complete(this)) this.finishRound();
  };

  World.prototype.finishRound = function () {
    if (this.state === 'clear') return;
    this.state = 'clear';
    this.finishTime = this.runTime;
    this.shakeAdd(8);
  };

  /* Rings that slide along a track. A rope already tied to one has its anchor
   * point carried with it, which is the whole point — the pendulum is defined
   * relative to the anchor, so the body comes along for the ride. */
  World.prototype.updateMovers = function () {
    var t = this.simTime, i, a, m, s, p, web;
    for (i = 0; i < this.movers.length; i++) {
      a = this.movers[i]; m = a.move;
      s = 0.5 - 0.5 * Tg.cos((t / m.period + m.phase) * Tg.TAU);
      a.x = a.bx + m.dx * s;
      a.y = a.by + m.dy * s;
    }
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      web = p.web;
      if (web && web.ref && web.ref.move) {
        web.ax = web.ref.x + web.ref.w * 0.5;
        web.ay = web.ref.y + web.ref.h * 0.5;
      }
    }
  };

  /* Rings that only hold for so long. Load builds while you hang on it and
   * bleeds back off at half rate once you let go, so a quick tap-and-go can
   * reuse a ring the route expects you to burn. Two players hanging on the
   * same ring burn it at the same rate as one — it is a fuse, not a scale —
   * but it drops both of them. */
  World.prototype.updateFuses = function (dt) {
    var i, k, a, p, held;
    for (i = 0; i < this.fuses.length; i++) {
      a = this.fuses[i];
      if (a.broken) {
        a.regrow -= dt;
        if (a.regrow <= 0) { a.broken = false; a.load = 0; }
        continue;
      }
      held = false;
      for (k = 0; k < this.players.length; k++) {
        if (this.players[k].web && this.players[k].web.ref === a) { held = true; break; }
      }
      if (held) {
        a.load += dt;
        if (a.load >= a.fuse) {
          a.broken = true;
          a.regrow = C.FUSE_REGROW;
          for (k = 0; k < this.players.length; k++) {
            p = this.players[k];
            if (p.web && p.web.ref === a) { p.detach(); this.shakeAdd(4, p); }
          }
          this.emit('snap', { x: a.x + a.w * 0.5, y: a.y + a.h * 0.5 });
        }
      } else if (a.load > 0) {
        a.load = Math.max(0, a.load - dt * 0.5);
      }
    }
  };

  /* Web-shots in flight. They collide with whatever they actually reach, so a
   * grunt that walks clear in the 0.2s of travel genuinely dodges it — which
   * is the entire point of making them travel.
   *
   * Two different hulls, on purpose. Enemies are tested against the shot's
   * full radius, so a shot the ray said would connect still connects. Geometry
   * is tested against the centre point alone, because the ray that classified
   * the click was a point ray: stand on a roof, fire flat at a grunt on the
   * same roof, and a fat hull clips the deck a pixel below the muzzle and eats
   * the shot the game just promised you. */
  World.prototype.updateWebShots = function (dt) {
    var i, k, s, e, box, tip, gone, owner;
    for (i = this.webShots.length - 1; i >= 0; i--) {
      s = this.webShots[i];
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.life -= dt;
      gone = s.life <= 0;
      owner = this.players[s.owner || 0] || this.players[0];
      box = this._sbox;
      box.x = s.x - C.WEB_SHOT_R; box.y = s.y - C.WEB_SHOT_R;
      tip = this._stip;
      tip.x = s.x; tip.y = s.y;

      if (!gone) {
        for (k = 0; k < this.enemies.length; k++) {
          e = this.enemies[k];
          if (e.stuck || !Ph.overlap(box, e.box())) continue;
          if (e.webbable) {
            e.webFrom = s.from;          // strand is drawn from where you fired
            T.stickEnemy(e, this);
            e.flash = 1;
            this.stuckCount++;
            this.shakeAdd(5, owner);
            this.emit('stick', { x: s.x, y: s.y, enemy: e }, owner);
          } else {
            // armour: the web just spatters off it, which is the read we want
            e.flash = 1;
            this.shakeAdd(2, owner);
            this.emit('clank', { x: s.x, y: s.y }, owner);
          }
          gone = true;
          break;
        }
      }
      if (!gone) {
        for (k = 0; k < this.solids.length; k++) {
          if (Ph.overlap(tip, this.solids[k])) {
            this.emit('websplat', { x: s.x, y: s.y }, owner);
            gone = true;
            break;
          }
        }
      }
      if (gone) this.webShots.splice(i, 1);
    }
  };

  /* ---- bodies bumping into each other -----------------------------------
   * Only in a rule set that asks for it (co-op does, versus deliberately does
   * not). Resolved after everyone has moved, pair by pair in slot order, along
   * whichever axis is least buried — the standard positional pushout. Order
   * matters for the result, which is exactly why it is fixed rather than
   * "whoever the loop happens to reach first".
   *
   * The velocity exchange is what makes it a bump instead of a soft filter,
   * and a hard enough shove knocks a taut rope slack so the shove actually
   * lands on a swinging player: while taut the pendulum re-derives position
   * from theta every step and would simply undo the push next tick. */
  World.prototype.resolvePlayerCollisions = function () {
    var ps = this.players, i, k, a, b, ox, oy, half, dir;
    for (i = 0; i < ps.length; i++) {
      for (k = i + 1; k < ps.length; k++) {
        a = ps[i]; b = ps[k];
        if (!Ph.overlap(a.box(), b.box())) continue;

        ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);

        if (oy <= ox) {
          // stacked: the higher body ends up standing on the lower one
          dir = (a.y + a.h * 0.5) < (b.y + b.h * 0.5) ? -1 : 1;
          half = oy * 0.5;
          if (a.active()) a.y += dir * half;
          if (b.active()) b.y -= dir * half;
          var up = dir < 0 ? a : b, down = dir < 0 ? b : a;
          if (up.vy > 0) {
            up.vy = 0;
            up.grounded = true;
            if (up.web && up.web.taut) { up.web.taut = false; up.web.omega = 0; }
          }
          if (down.vy < 0) down.vy = 0;
        } else {
          dir = (a.x + a.w * 0.5) < (b.x + b.w * 0.5) ? -1 : 1;
          half = ox * 0.5;
          if (a.active()) a.x += dir * half;
          if (b.active()) b.x -= dir * half;
          var closing = (b.vx - a.vx) * dir;
          if (closing > 0 || Math.abs(a.vx - b.vx) > 40) {
            var swap = M.clamp(Math.abs(a.vx - b.vx) * 0.5, 0, C.BUMP_PUSH);
            a.vx += dir * swap;
            b.vx -= dir * swap;
            if (swap > C.BUMP_SLACK) {
              if (a.web && a.web.taut) { a.web.taut = false; a.web.omega = 0; }
              if (b.web && b.web.taut) { b.web.taut = false; b.web.omega = 0; }
              this.emit('clank', { x: (a.cx() + b.cx()) * 0.5, y: (a.cy() + b.cy()) * 0.5 }, a);
            }
          }
        }
      }
    }
  };

  /* ---- one physics sub-step --------------------------------------------
   * `edge` is true on the first sub-step of a tick and false on the rest, so
   * a press or a release fires exactly once per tick no matter how finely the
   * tick is chopped up. */
  World.prototype.step = function (dt, inputs, edge) {
    var i, k, e, b, p, inp, box, gone;
    this.simTime += dt;
    if (this.movers.length) this.updateMovers();
    if (this.webShots.length) this.updateWebShots(dt);

    /* Edge-triggered actions fire on exactly one sub-step. They are held in
     * `pending` rather than read straight off the input because a tick does
     * not always buy a sub-step — under heavy slow-mo most of them do not —
     * and a click that lands on one of those must be honoured late, never
     * dropped. */
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      if (!p.active()) continue;
      inp = inputs[i] || NEUTRAL;
      var pend = this.pending[i];
      var jumpPressed = false;

      if (edge) {
        jumpPressed = pend.jump;
        if (this.state === 'playing') {
          if (pend.fire && p.missCd <= 0 && p.stun <= 0) {
            this.fire(inp.aimX, inp.aimY, p);
          }
          if (pend.release && p.web && p.web.hold > C.HOLD_RELEASE_MIN) {
            p.detach();
            this.emit('release', {}, p);
          }
        }
        pend.jump = pend.fire = pend.release = false;
      }

      p.update(dt, {
        left: inp.left, right: inp.right,
        jumpPressed: jumpPressed, jumpHeld: inp.jumpHeld,
        aimX: inp.aimX, aimY: inp.aimY
      }, this);
    }

    if (this.rules.playerCollision && this.players.length > 1) {
      this.resolvePlayerCollisions();
    }

    for (i = 0; i < this.enemies.length; i++) this.enemies[i].update(dt, this);

    // bullets
    for (i = this.bullets.length - 1; i >= 0; i--) {
      b = this.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.life -= dt;
      box = this._hbox;
      box.x = b.x - b.r; box.y = b.y - b.r; box.w = b.r * 2; box.h = b.r * 2;
      gone = b.life <= 0;
      if (!gone) {
        for (k = 0; k < this.solids.length; k++) {
          if (Ph.overlap(box, this.solids[k])) { gone = true; this.emit('spark', { x: b.x, y: b.y }); break; }
        }
      }
      if (!gone && this.state === 'playing') {
        for (k = 0; k < this.players.length; k++) {
          p = this.players[k];
          if (!p.active() || !Ph.overlap(box, p.box())) continue;
          if (this.mode.fail === 'death') this.fail('shot', p);
          else p.hurt(M.sign(b.vx) || 1, this);
          gone = true;
          break;
        }
      }
      if (gone) this.bullets.splice(i, 1);
    }

    if (this.state !== 'playing') return;

    if (this.fuses.length) this.updateFuses(dt);

    // enemy contact — a shove and a time penalty, or, in a mode that kills,
    // exactly what a spike does
    for (i = 0; i < this.enemies.length; i++) {
      e = this.enemies[i];
      if (e.stuck) continue;
      for (k = 0; k < this.players.length; k++) {
        p = this.players[k];
        if (!p.active() || !Ph.overlap(p.box(), e.box())) continue;
        if (this.mode.fail === 'death') {
          this.fail('enemy', p);
          if (this.state !== 'playing') return;
        } else {
          p.hurt(M.sign(p.cx() - e.cx()) || 1, this);
        }
      }
    }

    // launch pads
    for (i = 0; i < this.boosts.length; i++) {
      b = this.boosts[i];
      b.glow = Math.max(0, (b.glow || 0) - dt * 2.2);
      for (k = 0; k < this.players.length; k++) {
        p = this.players[k];
        if (!p.active() || !Ph.overlap(p.box(), b)) continue;
        if (p.applyBoost(b, this)) {
          b.glow = 1;
          this.boostCharge = 1;
          this.shakeAdd(3, p);
        }
      }
    }

    // altitude, for the towers: peak of this attempt and of the session
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      if (!p.active()) continue;
      if (p.cy() < this.peakY) this.peakY = p.cy();
      if (p.cy() < this.bestY) this.bestY = p.cy();
    }

    /* Remember the last honest patch of ground for respawns. It has to be well
     * clear of hazards, not just off them: dropping the player back onto the
     * lip of a spike field turns one soft fail into an endless loop. With a
     * team on the map it is whoever is furthest along, which is the patch of
     * ground the group actually wants to come back to. */
    this.safeTimer -= dt;
    for (i = 0; i < this.players.length && this.safeTimer <= 0; i++) {
      p = this.players[i];
      if (!p.active() || !p.grounded) continue;
      if (this.onHazard(Ph.inflateInto(this._safe, p.box(), 70))) continue;
      this.lastSafe.x = p.cx();
      this.lastSafe.y = p.y + p.h;
      this.safeTimer = 0.12;
    }

    // fails and finishes, per the mode's rule and then the match's
    for (i = 0; i < this.players.length; i++) {
      p = this.players[i];
      if (!p.active()) continue;
      if (p.y > this.level.killY) {
        this.fail('pit', p);
        if (this.state !== 'playing') return;
        continue;
      }
      if (this.onHazard(p.box())) {
        this.fail('spike', p);
        if (this.state !== 'playing') return;
        continue;
      }
      if (Ph.overlap(p.box(), this.level.goal)) {
        this.reachGoal(p);
        if (this.state !== 'playing') return;
      }
    }
  };

  World.prototype.onHazard = function (box) {
    var h = this.level.hazards;
    for (var i = 0; i < h.length; i++) if (Ph.overlap(box, h[i])) return true;
    return false;
  };

  /* The checksum of this world right now — see js/hash.js. */
  World.prototype.hash = function () { return T.Hash.world(this); };

  T.World = World;
  T.NEUTRAL_INPUT = NEUTRAL;
  T.spawnOffset = spawnOffset;
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/ghost.js */
/* ghost.js — your best run, as a phantom lockstep player.
 *
 * A ghost here is not a recording of positions. It is a recording of INPUTS:
 * the same three numbers per tick that the netcode sends over the wire,
 * replayed through a second instance of the same deterministic simulation. The
 * ghost you race is therefore not an animation of your old run, it is your old
 * run, happening again.
 *
 * That is worth the trouble for one reason: it is the same code path as
 * multiplayer. A remote player is a body driven by an input stream that
 * arrived over a socket; a ghost is a body driven by an input stream that came
 * out of localStorage. If replays drift, matches desync, and the ghost is the
 * cheap way to find out — it runs every time you replay a level, on one
 * machine, with no networking to blame.
 *
 * It also costs almost nothing to store. Positions would be four floats a tick
 * per body; inputs are a bitmask and a rounded cursor, run-length encoded (see
 * net/protocol.js), which is a few kilobytes for a thirty second run.
 *
 * The replay lives in its OWN world, not as an extra body in yours. That is
 * deliberate: a phantom sharing your world would web the enemies you were
 * about to web and trip the fuses you were about to swing on. Nothing about
 * the ghost may touch your run — it is a second sim, advanced to match your
 * clock, and only its body is drawn. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M, Proto = T.Proto;

  var VERSION = 2;

  /* ---- recording -------------------------------------------------------- */

  function Recorder(world) {
    this.seed = world ? world.seed : 1;
    this.level = world ? world.level.id : null;
    this.mode = world ? world.mode.id : null;
    this.ticks = [];
  }

  Recorder.prototype.push = function (packed) {
    // 4 minutes at 60Hz. A run longer than that is not a ghost anyone races.
    if (this.ticks.length < C.TICK_HZ * 240) this.ticks.push(packed);
  };

  Recorder.prototype.serialize = function (time) {
    return {
      v: VERSION,
      seed: this.seed,
      level: this.level,
      mode: this.mode,
      time: time,
      n: this.ticks.length,
      log: Proto.encodeLog(this.ticks)
    };
  };

  /* ---- replay -----------------------------------------------------------
   * A solo world fed the saved log, one tick at a time, chasing the live run's
   * clock rather than its tick count. Those are different numbers whenever
   * slow-mo is involved: two attempts that reached 4.0 seconds took different
   * numbers of ticks to get there if one of them spent longer in the air. The
   * clock is what a race is about, so the clock is what we match. */
  function Replay(data) {
    this.data = data;
    this.ticks = Proto.decodeLog(data.log);
    this.time = data.time;
    this.world = new T.World(data.level, data.mode, {
      players: 1,
      seed: (data.seed >>> 0) || 1,
      rules: 'solo',
      names: ['GHOST']
    });
    this.world.isGhost = true;
    this.at = 0;
    this.done = false;
    this._in = [Proto.unpack(null, {})];
  }

  Replay.prototype.player = function () { return this.world.players[0]; };

  Replay.prototype.step = function () {
    if (this.at >= this.ticks.length || this.world.state === 'clear') {
      this.done = true;
      return false;
    }
    Proto.unpack(this.ticks[this.at++], this._in[0]);
    this.world.tickFixed(this._in);
    return true;
  };

  /* Run the phantom forward until its clock catches the live one. Capped so a
   * long stall in the live run can never turn into a thousand-tick catch-up
   * inside one frame. */
  Replay.prototype.advanceTo = function (runTime) {
    var guard = 0;
    while (!this.done && this.world.runTime < runTime && guard++ < 16) {
      if (!this.step()) break;
    }
  };

  Replay.prototype.reset = function () {
    this.world.reset();
    this.at = 0;
    this.done = false;
  };

  /* ---- storage ---------------------------------------------------------- */

  function key(modeId, levelId) { return 'thwip.ghost.' + modeId + '.' + levelId; }

  function save(modeId, levelId, rec, time) {
    try {
      global.localStorage.setItem(key(modeId, levelId),
        JSON.stringify(rec.serialize(time)));
      return true;
    } catch (e) {
      // quota, private mode, file:// with storage disabled — a missing ghost
      // is not worth taking the run down over
      return false;
    }
  }

  function load(modeId, levelId) {
    var raw, data;
    try { raw = global.localStorage.getItem(key(modeId, levelId)); } catch (e) { return null; }
    if (!raw) return null;
    try { data = JSON.parse(raw); } catch (e) { return null; }
    if (!data || data.v !== VERSION || !data.log) return null;
    if (data.level !== levelId || data.mode !== modeId) return null;
    return data;
  }

  function clear(modeId, levelId) {
    try { global.localStorage.removeItem(key(modeId, levelId)); } catch (e) { /* ignore */ }
  }

  /* Play a recording through once, off screen, before anybody races it.
   *
   * Recordings made before the recorder knew about dying hold every failed
   * attempt in front of the good one, and all of them stop a tick short of the
   * door. Both are repairable, so repair them: drop everything up to the last
   * restart, and lean on the last input until the door opens. One that still
   * does not get there was made on a map that has since changed: null. */
  function settle(data) {
    var r = new Replay(data), log = r.ticks, cut = 0, was = 0, i;
    while (r.step()) {
      if (r.world.runTime < was) cut = r.at;
      was = r.world.runTime;
    }
    if (cut) {
      log = log.slice(cut);
      r = new Replay({ seed: data.seed, level: data.level, mode: data.mode, time: data.time, log: Proto.encodeLog(log) });
      while (r.step()) { /* to the end */ }
    }
    for (i = 0; i < 2 && r.world.state !== 'clear' && log.length; i++) {
      log.push(log[log.length - 1]);
      r.ticks = log;
      r.done = false;
      r.step();
    }
    if (r.world.state !== 'clear') return null;
    data.log = Proto.encodeLog(log);
    data.n = log.length;
    data.ok = 1;
    return data;
  }

  /* Build a replay for this level, or null if there is nothing recorded or the
   * recording no longer runs (a level edit moves the geometry out from under a
   * saved input stream, and a ghost that walks into a wall is worse than no
   * ghost at all — so it is dropped if it cannot reach the door). */
  function spawn(modeId, levelId) {
    var data = load(modeId, levelId);
    if (!data) return null;
    try {
      if (!data.ok) {
        if (!settle(data)) return null;
        try { global.localStorage.setItem(key(modeId, levelId), JSON.stringify(data)); } catch (e) { /* next time, then */ }
      }
      return new Replay(data);
    } catch (e) {
      clear(modeId, levelId);
      return null;
    }
  }

  T.Ghost = {
    VERSION: VERSION,
    Recorder: Recorder,
    Replay: Replay,
    key: key,
    save: save,
    load: load,
    clear: clear,
    spawn: spawn
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/demos.js */
/* demos.js: GENERATED by tools/makedemos.js. Do not edit.
 *
 * The autopilot's best run of every map, as inputs. Plays behind the title
 * screen, guides you round a map you have not cleared, and sets the ACE time. */
(function (global) {
  'use strict';
  var D = {
    'big/lobby': { seed: 493009611, time: 65.083,
      log: 'k,f4,-8c;c,f4,-8c;3*6,f4,-8c;6*4,f4,-8c;k,9e,-dw;1i*6,9e,-dw;2*4,9e,-dw;1e*5,9e,-dw;11,9e,-dw;k,9e,-dw;4*5,9e,-dw;6*4,9e,-dw;k,9e,-dw;x*6,9e,-dw;k,f4,-8c;d*6,f4,-8c;18,f4,-8c;k,f4,-8c;3*6,f4,-8c;c,f4,-8c;3*6,f4,-8c;3*4,f4,-8c;k,9e,-dw;u*6,9e,-dw;12,9e,-dw;b*5,9e,-dw;k,9e,-dw;6*6,9e,-dw;4,9e,-dw;1g*5,9e,-dw;11,9e,-dw;k,9e,-dw;3*5,9e,-dw;7*4,9e,-dw;k,9e,-dw;13*6,9e,-dw;k,f4,-8c;d*6,f4,-8c;18,f4,-8c;k,f4,-8c;2*6,f4,-8c;c,f4,-8c;5*6,f4,-8c;5*4,f4,-8c;15*5,f4,-8c;18,f4,-8c;k,f4,-8c;o*5,f4,-8c;11,f4,-8c;k,9e,-dw;z*5,9e,-dw;11,9e,-dw;k,9e,-dw;a*5,9e,-dw;11,9e,-dw;k,9e,-dw;7*5,9e,-dw;4,9e,-dw;1d*6,9e,-dw;12,9e,-dw;k,f4,-jg;m*6,f4,-jg;12,f4,-jg;k,f4,-jg;6,f4,-jg;9*4,f4,-jg;k,f4,-jg;1k*5,f4,-jg;11,f4,-jg;2*6,f4,-jg;k,98,-p0;p*5,98,-p0;2*4,98,-p0;1h*6,98,-p0;12,98,-p0;k,f4,-jg;a*6,f4,-jg;12,f4,-jg;k,f0,-uk;1e*5,f0,-uk;11,f0,-uk;6,f0,-uk;k,97,-104;13*5,97,-104;1m*6,97,-104;12,97,-104;k,f0,-uk;a*6,f0,-uk;12,f0,-uk;k,f2,-15o;1e*5,f2,-15o;11,f2,-15o;2*6,f2,-15o;k,93,-1b8;13*5,93,-1b8;1n*6,93,-1b8;12,93,-1b8;k,f2,-15o;a*6,f2,-15o;12,f2,-15o;k,f1,-1gs;1e*5,f1,-1gs;11,f1,-1gs;6,f1,-1gs;k,95,-1mc;13*5,95,-1mc;1n*6,95,-1mc;12,95,-1mc;5,95,-1mc;k,95,-1mc;a*6,95,-1mc;12,95,-1mc;k,f8,-1rw;j*6,f8,-1rw;12,f8,-1rw;k,f8,-1rw;a*6,f8,-1rw;12,f8,-1rw;k,f8,-1rw;6,f8,-1rw;2*4,f8,-1rw;1e*5,f8,-1rw;11,f8,-1rw;6,f8,-1rw;k,9d,-1xg;n*5,9d,-1xg;k,9d,-1xg;1o*6,9d,-1xg;12,9d,-1xg;3*5,9d,-1xg;k,9d,-1xg;a*6,9d,-1xg;12,9d,-1xg;k,f1,-230;o*6,f1,-230;12,f1,-230;1t*5,f1,-230;k,f8,-1rw;4,f8,-1rw;j*5,f8,-1rw;11,f8,-1rw;k,9d,-1xg;q*5,9d,-1xg;11,9d,-1xg;k,9d,-1xg;a*5,9d,-1xg;11,9d,-1xg;o*6,9d,-1xg;k,9d,-1xg;12*6,9d,-1xg;12,9d,-1xg;2*4,9d,-1xg;k,f1,-230;k*6,f1,-230;1i*5,f1,-230;11,f1,-230;k,9d,-28k;9*5,9d,-28k;4,9d,-28k;k,9d,-28k;3*4,9d,-28k;1i*6,9d,-28k;12,9d,-28k;k,f1,-230;a*6,f1,-230;12,f1,-230;k,f8,-2e4;1q*6,f8,-2e4;2*4,f8,-2e4;1g*5,f8,-2e4;11,f8,-2e4;3*6,f8,-2e4;k,f8,-2e4;a*5,f8,-2e4;11,f8,-2e4;k,97,-2jo;13*5,97,-2jo;2*4,97,-2jo;1e*6,97,-2jo;12,97,-2jo;2*5,97,-2jo;k,fg,-2p8;n*6,fg,-2p8;k,fg,-2p8;1l*5,fg,-2p8;11,fg,-2p8;3*6,fg,-2p8;k,fg,-2p8;a*5,fg,-2p8;11,fg,-2p8;k,8z,-2us;r*5,8z,-2us;11,8z,-2us;k,8z,-2us;9*5,8z,-2us;2*4,8z,-2us;1d*6,8z,-2us;12,8z,-2us;k,f2,-30c;q*6,f2,-30c;12,f2,-30c;17*5,f2,-30c;k,f2,-30c;10*5,f2,-30c;11,f2,-30c;k,9g,-35w;o*5,9g,-35w;11,9g,-35w;k,9g,-35w;a*4,9g,-35w;k,9g,-35w;1k*6,9g,-35w;12,9g,-35w;5,9g,-35w;k,9g,-35w;a*6,9g,-35w;12,9g,-35w;k,f5,-3bg;h*6,f5,-3bg;12,f5,-3bg;k,f5,-3bg;a*6,f5,-3bg;12,f5,-3bg;k,f5,-3bg;3*6,f5,-3bg;2*4,f5,-3bg;1b*5,f5,-3bg;11,f5,-3bg;k,8y,-3h0;q*5,8y,-3h0;11,8y,-3h0;1c*6,8y,-3h0;k,8y,-3h0;y*6,8y,-3h0;12,8y,-3h0;k,f8,-3mk;s*6,f8,-3mk;12,f8,-3mk;k,f8,-3mk;3*6,f8,-3mk;7*4,f8,-3mk;k,f8,-3mk;1i*5,f8,-3mk;11,f8,-3mk;k,93,-3s4;n*5,93,-3s4;k,93,-3s4;1n*6,93,-3s4;12,93,-3s4;3*5,93,-3s4;k,93,-3s4;a*6,93,-3s4;12,93,-3s4;k,f3,-3xo;c*6,f3,-3xo;1i*5,f3,-3xo;11,f3,-3xo;6,f3,-3xo;k,92,-438;r*5,92,-438;k,92,-438;1j*6,92,-438;12,92,-438;k,f3,-3xo;a*6,f3,-3xo;12,f3,-3xo;k,ff,-48s;18*5,ff,-48s;11,ff,-48s;k,9e,-4ec;18*5,9e,-4ec;11,9e,-4ec;i*6,9e,-4ec;k,9e,-4ec;1d*6,9e,-4ec;12,9e,-4ec;3*5,9e,-4ec;k,9e,-4ec;a*6,9e,-4ec;12,9e,-4ec;k,fa,-4jw;k*6,fa,-4jw;12,fa,-4jw;k,fa,-4jw;a*6,fa,-4jw;12,fa,-4jw;k,fa,-4jw;4,fa,-4jw;1d*5,fa,-4jw;11,fa,-4jw;k,8z,-4pg;q*5,8z,-4pg;k,8z,-4pg;1l*6,8z,-4pg;12,8z,-4pg;5*5,8z,-4pg;k,8z,-4pg;a*6,8z,-4pg;12,8z,-4pg;k,f3,-4v0;11*6,f3,-4v0;2*4,f3,-4v0;1d*5,f3,-4v0;11,f3,-4v0;6,f3,-4v0;k,9f,-50k;o*5,9f,-50k;11,9f,-50k;k,9f,-50k;1m*6,9f,-50k;12,9f,-50k;5,9f,-50k;k,9f,-50k;a*6,9f,-50k;12,9f,-50k;k,fi,-582;s*6,fi,-582;1j*5,fi,-582;11,fi,-582;k,fi,-582;a*5,fi,-582;11,fi,-582;k,8y,-5ci;f*5,8y,-5ci;11,8y,-5ci;k,8y,-5ci;a*5,8y,-5ci;11,8y,-5ci;k,8y,-5ci;5*5,8y,-5ci;4,8y,-5ci;1b*6,8y,-5ci;12,8y,-5ci;k,8y,-5ci;a*6,8y,-5ci;12,8y,-5ci;1j*5,8y,-5ci;l*4,8y,-5ci;6*6,8y,-5ci;k,8y,-5ci;m*5,8y,-5ci;11,8y,-5ci;k,8y,-5ci;a*5,8y,-5ci;11,8y,-5ci;17*6,8y,-5ci' },
    'big/midtown': { seed: 493009611, time: 169.1,
      log: 'k,ea,-8c;c,ea,-8c;6*6,ea,-8c;3*4,ea,-8c;k,88,-ei;1h*6,88,-ei;2*4,88,-ei;1f*5,88,-ei;k,88,-ei;a*4,88,-ei;k,88,-ei;1i*6,88,-ei;12,88,-ei;k,e5,-ko;k*6,e5,-ko;k,e5,-ko;1l*5,e5,-ko;11,e5,-ko;k,e5,-ko;a*5,e5,-ko;11,e5,-ko;k,89,-qu;q*5,89,-qu;1i*6,89,-qu;12,89,-qu;k,e0,-x0;i*6,e0,-x0;k,e0,-x0;1l*5,e0,-x0;11,e0,-x0;k,e0,-x0;5,e0,-x0;9*4,e0,-x0;k,89,-136;4,89,-136;1k*5,89,-136;2*4,89,-136;1j*6,89,-136;12,89,-136;k,89,-136;a*6,89,-136;12,89,-136;k,e1,-19c;v*6,e1,-19c;k,bh,-15o;4,bh,-15o;1j*5,bh,-15o;11,bh,-15o;k,89,-136;a*5,89,-136;11,89,-136;k,8b,-1fi;17*5,8b,-1fi;3*4,8b,-1fi;1k*6,8b,-1fi;12,8b,-1fi;k,8b,-1fi;a*6,8b,-1fi;12,8b,-1fi;k,ec,-1lo;13*6,ec,-1lo;2*4,ec,-1lo;1h*5,ec,-1lo;11,ec,-1lo;k,ec,-1lo;a*5,ec,-1lo;11,ec,-1lo;k,83,-1ru;11*5,83,-1ru;4,83,-1ru;1e*6,83,-1ru;12,83,-1ru;k,e1,-1y0;n*6,e1,-1y0;k,e1,-1y0;1k*5,e1,-1y0;11,e1,-1y0;k,e1,-1y0;a*5,e1,-1y0;11,e1,-1y0;k,7t,-246;v*5,7t,-246;1f*6,7t,-246;12,7t,-246;k,e6,-2ac;n*6,e6,-2ac;k,e6,-2ac;1k*5,e6,-2ac;11,e6,-2ac;k,aa,-2bc;4*5,aa,-2bc;6*4,aa,-2bc;k,e6,-2ac;4,e6,-2ac;1g*6,e6,-2ac;k,e6,-2ac;a*4,e6,-2ac;k,e6,-2ac;l*5,e6,-2ac;k,bw,-2bc;11*5,bw,-2bc;2*4,bw,-2bc;1e*6,bw,-2bc;12,bw,-2bc;k,ae,-2bc;a*6,ae,-2bc;12,ae,-2bc;n*5,ae,-2bc;k,ec,-2mo;1m*5,ec,-2mo;11,ec,-2mo;k,ec,-2mo;a*5,ec,-2mo;11,ec,-2mo;k,83,-2su;16*5,83,-2su;2*4,83,-2su;1j*6,83,-2su;12,83,-2su;k,83,-2su;a*6,83,-2su;12,83,-2su;k,ec,-2z0;s*6,ec,-2z0;1h*5,ec,-2z0;11,ec,-2z0;k,7x,-356;5*5,7x,-356;5*4,7x,-356;k,7x,-356;4*4,7x,-356;1p*6,7x,-356;12,7x,-356;k,7x,-356;a*6,7x,-356;12,7x,-356;k,eb,-3bc;1o*6,eb,-3bc;2*4,eb,-3bc;1l*5,eb,-3bc;11,eb,-3bc;k,eb,-3bc;a*5,eb,-3bc;11,eb,-3bc;k,83,-3hi;q*5,83,-3hi;1i*6,83,-3hi;12,83,-3hi;k,a6,-3h0;a*6,a6,-3h0;12,a6,-3h0;k,e1,-3no;11*6,e1,-3no;2*4,e1,-3no;1c*5,e1,-3no;11,e1,-3no;k,86,-3tu;o*5,86,-3tu;1k*6,86,-3tu;12,86,-3tu;k,86,-3tu;a*6,86,-3tu;12,86,-3tu;k,ef,-400;t*6,ef,-400;1f*5,ef,-400;11,ef,-400;k,85,-466;n*5,85,-466;k,85,-466;1k*6,85,-466;12,85,-466;k,85,-466;a*6,85,-466;12,85,-466;k,eb,-4cc;u*6,eb,-4cc;1g*5,eb,-4cc;11,eb,-4cc;k,86,-4ii;m*5,86,-4ii;k,86,-4ii;1l*6,86,-4ii;12,86,-4ii;k,86,-4ii;6,86,-4ii;9*4,86,-4ii;k,e8,-4oo;1l*6,e8,-4oo;2*4,e8,-4oo;1h*5,e8,-4oo;11,e8,-4oo;k,ae,-4mo;a*5,ae,-4mo;11,ae,-4mo;k,87,-4uu;10*5,87,-4uu;2*4,87,-4uu;1e*6,87,-4uu;12,87,-4uu;k,e9,-510;n*6,e9,-510;k,e9,-510;1l*5,e9,-510;11,e9,-510;k,e9,-510;a*5,e9,-510;11,e9,-510;k,81,-576;10*5,81,-576;2*4,81,-576;1f*6,81,-576;12,81,-576;k,e9,-5dc;l*6,e9,-5dc;k,e9,-5dc;1l*5,e9,-5dc;11,e9,-5dc;k,e9,-5dc;a*5,e9,-5dc;11,e9,-5dc;k,83,-5ji;10*5,83,-5ji;4,83,-5ji;1g*6,83,-5ji;12,83,-5ji;k,e3,-5po;k*6,e3,-5po;10*5,e3,-5po;k,e3,-5po;4,e3,-5po;15*5,e3,-5po;11,e3,-5po;k,7u,-5vu;m*5,7u,-5vu;k,7u,-5vu;1k*6,7u,-5vu;12,7u,-5vu;k,cg,-5sc;a*6,cg,-5sc;12,cg,-5sc;k,e3,-620;b*6,e3,-620;k,7u,-5vu;2*4,7u,-5vu;1h*5,7u,-5vu;k,7u,-5vu;a*4,7u,-5vu;k,7u,-5vu;r*6,7u,-5vu;k,bb,-5sc;r*6,bb,-5sc;k,d2,-5sc;a*4,d2,-5sc;k,d9,-5sc;4,d9,-5sc;5,d9,-5sc;6,d9,-5sc;2*4,d9,-5sc;13*5,d9,-5sc;11,d9,-5sc;k,7u,-5vu;n*5,7u,-5vu;11,7u,-5vu;k,7u,-5vu;a*5,7u,-5vu;11,7u,-5vu;k,7u,-5vu;2*5,7u,-5vu;4,7u,-5vu;14*6,7u,-5vu;12,7u,-5vu;k,e3,-620;m*6,e3,-620;k,e3,-620;13*6,e3,-620;2*4,e3,-620;1d*5,e3,-620;11,e3,-620;k,7z,-686;v*5,7z,-686;k,7z,-686;1i*6,7z,-686;12,7z,-686;k,7z,-686;a*4,7z,-686;k,e7,-6ec;22*6,e7,-6ec;2*4,e7,-6ec;1j*5,e7,-6ec;11,e7,-6ec;k,e7,-6ec;a*5,e7,-6ec;11,e7,-6ec;k,7z,-6ki;z*5,7z,-6ki;2*4,7z,-6ki;1f*6,7z,-6ki;12,7z,-6ki;k,e1,-6qo;m*6,e1,-6qo;k,e1,-6qo;1k*5,e1,-6qo;11,e1,-6qo;k,e1,-6qo;a*5,e1,-6qo;11,e1,-6qo;k,80,-6wu;r*5,80,-6wu;1g*6,80,-6wu;12,80,-6wu;k,e3,-730;k*6,e3,-730;k,e3,-730;f*5,e3,-730;k,9d,-6y0;1a*5,9d,-6y0;11,9d,-6y0;k,80,-6wu;a*5,80,-6wu;11,80,-6wu;9*6,80,-6wu;k,87,-796;4,87,-796;b*5,87,-796;1l*6,87,-796;12,87,-796;k,87,-796;a*6,87,-796;12,87,-796;k,87,-796;a*6,87,-796;12,87,-796;g*5,87,-796;k,87,-796;1h*5,87,-796;k,87,-796;a*4,87,-796;k,87,-796;p*6,87,-796;k,e3,-730;13*6,e3,-730;k,e3,-730;a*4,e3,-730;k,e3,-730;u*5,e3,-730;k,9e,-6y0;w*5,9e,-6y0;11,9e,-6y0;k,80,-6wu;a*5,80,-6wu;11,80,-6wu;k,87,-796;k*5,87,-796;2*4,87,-796;1j*6,87,-796;12,87,-796;k,87,-796;a*6,87,-796;12,87,-796;k,e0,-7fc;10*6,e0,-7fc;2*4,e0,-7fc;1g*5,e0,-7fc;11,e0,-7fc;k,7u,-7li;l*5,7u,-7li;k,7u,-7li;1l*6,7u,-7li;12,7u,-7li;k,7u,-7li;a*6,7u,-7li;12,7u,-7li;k,e3,-7ro;11*6,e3,-7ro;2*4,e3,-7ro;1g*5,e3,-7ro;11,e3,-7ro;k,7y,-7xu;l*5,7y,-7xu;k,7y,-7xu;1l*6,7y,-7xu;12,7y,-7xu;k,7y,-7xu;a*6,7y,-7xu;12,7y,-7xu;k,eg,-840;12*6,eg,-840;4,eg,-840;1g*5,eg,-840;11,eg,-840;k,7u,-8a6;3*5,7u,-8a6;7*4,7u,-8a6;k,7u,-8a6;3*4,7u,-8a6;1r*6,7u,-8a6;12,7u,-8a6;k,7u,-8a6;a*6,7u,-8a6;12,7u,-8a6;k,7u,-8a6;2*6,7u,-8a6;2*4,7u,-8a6;15*5,7u,-8a6;k,7u,-8a6;3*4,7u,-8a6;1n*6,7u,-8a6;12,7u,-8a6;k,7u,-8a6;a*6,7u,-8a6;12,7u,-8a6;k,e0,-8gc;1t*6,e0,-8gc;2*4,e0,-8gc;1k*5,e0,-8gc;11,e0,-8gc;k,e0,-8gc;7*5,e0,-8gc;1k*6,e0,-8gc;k,e0,-8gc;a*4,e0,-8gc;k,e0,-8gc;1j*5,e0,-8gc;11,e0,-8gc;k,89,-8mi;8*5,89,-8mi;2*4,89,-8mi;k,e0,-8gc;4,e0,-8gc;1i*6,e0,-8gc;k,e0,-8gc;a*4,e0,-8gc;k,e0,-8gc;1k*5,e0,-8gc;11,e0,-8gc;k,89,-8mi;8*5,89,-8mi;2*4,89,-8mi;k,e0,-8gc;2*4,e0,-8gc;1h*6,e0,-8gc;k,e0,-8gc;a*4,e0,-8gc;k,e0,-8gc;1l*5,e0,-8gc;11,e0,-8gc;k,89,-8mi;a*5,89,-8mi;k,89,-8mi;3*4,89,-8mi;1l*6,89,-8mi;12,89,-8mi;k,89,-8mi;a*6,89,-8mi;12,89,-8mi;k,dy,-8so;1g*6,dy,-8so;2*4,dy,-8so;1j*5,dy,-8so;11,dy,-8so;k,dy,-8so;a*4,dy,-8so;k,89,-8yu;1m*5,89,-8yu;2*4,89,-8yu;1j*6,89,-8yu;12,89,-8yu;k,89,-8yu;a*6,89,-8yu;12,89,-8yu;k,89,-8yu;a*6,89,-8yu;12,89,-8yu;k,89,-8yu;2*6,89,-8yu;4,89,-8yu;1k*5,89,-8yu;k,89,-8yu;a*4,89,-8yu;k,89,-8yu;s*6,89,-8yu;k,dy,-8so;10*6,dy,-8so;12,dy,-8so;1a*5,dy,-8so;k,dy,-8so;v*5,dy,-8so;11,dy,-8so;k,89,-8yu;n*5,89,-8yu;k,89,-8yu;h*6,89,-8yu;k,dy,-8so;9*6,dy,-8so;e,dy,-8so;6,dy,-8so;k,89,-8yu;1j*6,89,-8yu;12,89,-8yu;k,89,-8yu;a*6,89,-8yu;12,89,-8yu;k,89,-8yu;9*6,89,-8yu;2*4,89,-8yu;a*5,89,-8yu;10,89,-8yu;h*5,89,-8yu;k,dy,-8so;9*5,dy,-8so;4*4,dy,-8so;9*5,dy,-8so;11,dy,-8so;1e*6,dy,-8so;k,dy,-8so;j*6,dy,-8so;12,dy,-8so;22*5,dy,-8so;k,dy,-8so;e*5,dy,-8so;11,dy,-8so;d*6,dy,-8so;k,ee,-950;1f*5,ee,-950;2*4,ee,-950;1e*6,ee,-950;y*5,ee,-950;k,89,-8yu;m*5,89,-8yu;k,dy,-8so;d*5,dy,-8so;11,dy,-8so;k,89,-8yu;17*5,89,-8yu;11,89,-8yu;k,89,-8yu;a*5,89,-8yu;11,89,-8yu;k,89,-8yu;7*5,89,-8yu;4,89,-8yu;1a*6,89,-8yu;12,89,-8yu;k,ee,-950;s*6,ee,-950;2*4,ee,-950;1f*5,ee,-950;11,ee,-950;k,81,-9b6;n*5,81,-9b6;k,81,-9b6;1l*6,81,-9b6;12,81,-9b6;k,c6,-99c;a*6,c6,-99c;12,c6,-99c;k,e2,-9hc;14*6,e2,-9hc;4,e2,-9hc;1e*5,e2,-9hc;11,e2,-9hc;k,7w,-9ni;n*5,7w,-9ni;4,7w,-9ni;1k*6,7w,-9ni;12,7w,-9ni;k,7w,-9ni;a*6,7w,-9ni;12,7w,-9ni;k,e3,-9to;z*6,e3,-9to;2*4,e3,-9to;1g*5,e3,-9to;11,e3,-9to;k,8a,-9zu;k*5,8a,-9zu;k,8a,-9zu;1l*6,8a,-9zu;12,8a,-9zu;k,8a,-9zu;a*6,8a,-9zu;12,8a,-9zu;k,ea,-a60;l*6,ea,-a60;g*5,ea,-a60;k,8a,-9zu;18*5,8a,-9zu;k,8a,-9zu;a*4,8a,-9zu;k,8a,-9zu;j*6,8a,-9zu;k,e3,-9to;17*6,e3,-9to;k,e3,-9to;a*4,e3,-9to;k,e3,-9to;1i*5,e3,-9to;11,e3,-9to;k,8a,-9zu;l*5,8a,-9zu;k,8a,-9zu;1m*6,8a,-9zu;12,8a,-9zu;k,8a,-9zu;a*6,8a,-9zu;12,8a,-9zu;k,ea,-a60;r*6,ea,-a60;1h*5,ea,-a60;11,ea,-a60;k,7y,-ac6;l*5,7y,-ac6;k,7y,-ac6;1l*6,7y,-ac6;12,7y,-ac6;k,bi,-af0;e*6,bi,-af0;12,bi,-af0;k,ec,-aic;l*6,ec,-aic;f*5,ec,-aic;k,8w,-af0;1b*5,8w,-af0;11,8w,-af0;k,7y,-ac6;a*5,7y,-ac6;11,7y,-ac6;6,7y,-ac6;k,84,-aoi;a*5,84,-aoi;1l*6,84,-aoi;12,84,-aoi;k,84,-aoi;a*6,84,-aoi;12,84,-aoi;k,dz,-auo;v*6,dz,-auo;1h*5,dz,-auo;11,dz,-auo;k,dz,-auo;a*5,dz,-auo;11,dz,-auo;k,dz,-auo;a*5,dz,-auo;11,dz,-auo;v*6,dz,-auo;k,88,-b0u;10*6,88,-b0u;12,88,-b0u;k,e9,-b70;y*6,e9,-b70;k,e9,-b70;1h*5,e9,-b70;11,e9,-b70;k,8b,-bd6;m*5,8b,-bd6;k,8b,-bd6;1l*6,8b,-bd6;12,8b,-bd6;k,8b,-bd6;a*4,8b,-bd6;k,e2,-bjc;5*4,e2,-bjc;1o*5,e2,-bjc;11,e2,-bjc;k,cs,-bko;c*5,cs,-bko;11,cs,-bko;k,80,-bpi;1h*5,80,-bpi;2*4,80,-bpi;1i*6,80,-bpi;12,80,-bpi;k,80,-bpi;7*6,80,-bpi;4,80,-bpi;1h*5,80,-bpi;k,80,-bpi;a*4,80,-bpi;k,80,-bpi;l*6,80,-bpi;k,d6,-bko;12*6,d6,-bko;k,e2,-bjc;a*4,e2,-bjc;k,e2,-bjc;2*4,e2,-bjc;17*5,e2,-bjc;11,e2,-bjc;k,80,-bpi;1b*5,80,-bpi;j*6,80,-bpi;k,d4,-bko;z*6,d4,-bko;k,e2,-bjc;a*4,e2,-bjc;k,c8,-bko;1h*5,c8,-bko;11,c8,-bko;k,8y,-bko;5*5,8y,-bko;4,8y,-bko;4*10,8y,-bko;k,80,-bpi;1i*6,80,-bpi;12,80,-bpi;k,dx,-bvo;a*6,dx,-bvo;c*5,dx,-bvo;9*6,dx,-bvo;3*4,dx,-bvo;1m*5,dx,-bvo;11,dx,-bvo;k,dx,-bvo;a*5,dx,-bvo;11,dx,-bvo;k,7w,-c1u;v*5,7w,-c1u;1i*6,7w,-c1u;k,eg,-c62;1w*5,eg,-c62;11,eg,-c62;k,7s,-cai;1b*5,7s,-cai;1k*6,7s,-cai;12,7s,-cai;6*5,7s,-cai;k,7s,-cai;a*6,7s,-cai;12,7s,-cai;k,7s,-cai;a*6,7s,-cai;12,7s,-cai;k,7s,-cai;1j*5,7s,-cai;k,7s,-cai;a*4,7s,-cai;k,7s,-cai;1h*6,7s,-cai;12,7s,-cai;5*5,7s,-cai;k,7s,-cai;a*6,7s,-cai;12,7s,-cai;1c*5,7s,-cai;k,7s,-cai;4,7s,-cai;10*5,7s,-cai;11,7s,-cai;k,7s,-cai;a*5,7s,-cai;11,7s,-cai;28*6,7s,-cai' },
    'big/spire': { seed: 493009611, time: 267.5,
      log: 'k,et,-8c;c,et,-8c;7*6,et,-8c;2*4,et,-8c;k,8h,-em;1g*6,8h,-em;2*4,8h,-em;1f*5,8h,-em;k,8h,-em;a*4,8h,-em;k,8h,-em;1k*6,8h,-em;12,8h,-em;k,en,-kw;l*6,en,-kw;k,en,-kw;1m*5,en,-kw;11,en,-kw;k,en,-kw;a*5,en,-kw;11,en,-kw;k,83,-r6;10*5,83,-r6;2*4,83,-r6;1g*6,83,-r6;12,83,-r6;k,ep,-xg;q*6,ep,-xg;k,ep,-xg;1k*5,ep,-xg;11,ep,-xg;k,ep,-xg;a*5,ep,-xg;11,ep,-xg;k,8i,-13q;10*5,8i,-13q;4,8i,-13q;1g*6,8i,-13q;12,8i,-13q;k,em,-1a0;q*6,em,-1a0;k,em,-1a0;1k*5,em,-1a0;11,em,-1a0;k,8g,-1ga;5*5,8g,-1ga;5*4,8g,-1ga;k,8g,-1ga;1x*5,8g,-1ga;2*4,8g,-1ga;1m*6,8g,-1ga;12,8g,-1ga;k,bt,-1gs;a*6,bt,-1gs;12,bt,-1gs;k,es,-1mk;j*6,es,-1mk;9*5,es,-1mk;k,dm,-1gs;17*5,dm,-1gs;11,dm,-1gs;k,be,-1gs;a*5,be,-1gs;11,be,-1gs;k,81,-1su;16*5,81,-1su;2*4,81,-1su;1m*6,81,-1su;12,81,-1su;k,81,-1su;a*6,81,-1su;12,81,-1su;k,ef,-1z4;y*6,ef,-1z4;2*4,ef,-1z4;1h*5,ef,-1z4;11,ef,-1z4;k,85,-25e;n*5,85,-25e;k,85,-25e;1m*6,85,-25e;12,85,-25e;k,85,-25e;a*6,85,-25e;12,85,-25e;k,et,-2bo;11*6,et,-2bo;2*4,et,-2bo;1g*5,et,-2bo;11,et,-2bo;k,8a,-2hy;s*5,8a,-2hy;k,8a,-2hy;1k*6,8a,-2hy;12,8a,-2hy;k,ej,-2o8;m*6,ej,-2o8;k,ej,-2o8;1n*5,ej,-2o8;11,ej,-2o8;k,ej,-2o8;a*5,ej,-2o8;11,ej,-2o8;k,85,-2ui;z*5,85,-2ui;4,85,-2ui;1h*6,85,-2ui;12,85,-2ui;k,ef,-30s;r*6,ef,-30s;k,ef,-30s;1l*5,ef,-30s;11,ef,-30s;k,88,-372;l*5,88,-372;k,88,-372;1n*6,88,-372;12,88,-372;k,88,-372;a*6,88,-372;12,88,-372;k,ee,-3dc;y*6,ee,-3dc;4,ee,-3dc;1h*5,ee,-3dc;11,ee,-3dc;k,86,-3jm;6*5,86,-3jm;4*4,86,-3jm;k,86,-3jm;3*4,86,-3jm;1q*6,86,-3jm;12,86,-3jm;k,86,-3jm;a*6,86,-3jm;12,86,-3jm;k,et,-3pw;1r*6,et,-3pw;2*4,et,-3pw;1l*5,et,-3pw;11,et,-3pw;k,et,-3pw;a*5,et,-3pw;11,et,-3pw;k,7y,-3w6;13*5,7y,-3w6;2*4,7y,-3w6;1h*6,7y,-3w6;12,7y,-3w6;k,ef,-42g;r*6,ef,-42g;k,ef,-42g;1l*5,ef,-42g;11,ef,-42g;k,87,-48q;l*5,87,-48q;k,87,-48q;1n*6,87,-48q;12,87,-48q;k,87,-48q;a*6,87,-48q;12,87,-48q;k,en,-4f0;z*6,en,-4f0;2*4,en,-4f0;1g*5,en,-4f0;11,en,-4f0;k,7z,-4la;p*5,7z,-4la;k,7z,-4la;c*6,7z,-4la;k,ar,-4ec;19*6,ar,-4ec;12,ar,-4ec;k,en,-4f0;6,en,-4f0;8*4,en,-4f0;20*5,en,-4f0;k,en,-4f0;h*5,en,-4f0;11,en,-4f0;7*4,en,-4f0;k,7z,-4la;14*5,7z,-4la;11,7z,-4la;k,7z,-4la;a*5,7z,-4la;11,7z,-4la;k,7z,-4la;4*5,7z,-4la;4,7z,-4la;15*6,7z,-4la;12,7z,-4la;k,ef,-4rk;17*6,ef,-4rk;12,ef,-4rk;14*5,ef,-4rk;k,ef,-4rk;14*5,ef,-4rk;11,ef,-4rk;k,8c,-4xu;t*5,8c,-4xu;k,8c,-4xu;k*6,8c,-4xu;k,ef,-4rk;10*6,ef,-4rk;k,ef,-4rk;5*4,ef,-4rk;1n*5,ef,-4rk;11,ef,-4rk;k,ef,-4rk;a*5,ef,-4rk;11,ef,-4rk;k,8c,-4xu;1j*5,8c,-4xu;2*4,8c,-4xu;1i*6,8c,-4xu;k,8c,-4xu;a*4,8c,-4xu;k,8c,-4xu;6*6,8c,-4xu;2*4,8c,-4xu;1h*5,8c,-4xu;k,8c,-4xu;a*4,8c,-4xu;k,8c,-4xu;1n*6,8c,-4xu;12,8c,-4xu;k,eq,-544;w*6,eq,-544;k,eq,-544;1j*5,eq,-544;11,eq,-544;k,88,-5ae;q*5,88,-5ae;k,88,-5ae;1l*6,88,-5ae;12,88,-5ae;k,88,-5ae;a*6,88,-5ae;12,88,-5ae;k,eb,-5go;y*6,eb,-5go;2*4,eb,-5go;1f*5,eb,-5go;11,eb,-5go;k,8e,-5my;r*5,8e,-5my;k,8e,-5my;1k*6,8e,-5my;12,8e,-5my;k,ei,-5t8;l*6,ei,-5t8;k,ei,-5t8;1n*5,ei,-5t8;11,ei,-5t8;k,96,-5v4;g*5,96,-5v4;11,96,-5v4;k,8g,-5zi;g*5,8g,-5zi;k,ad,-5v4;3*5,ad,-5v4;4,ad,-5v4;1i*6,ad,-5v4;12,ad,-5v4;k,dm,-5v4;2*6,dm,-5v4;3*4,dm,-5v4;h*5,dm,-5v4;k,eu,-65s;4,eu,-65s;7*6,eu,-65s;1n*5,eu,-65s;11,eu,-65s;k,eu,-65s;a*5,eu,-65s;11,eu,-65s;k,7z,-6c2;12*5,7z,-6c2;2*4,7z,-6c2;1h*6,7z,-6c2;12,7z,-6c2;k,el,-6ic;p*6,el,-6ic;k,el,-6ic;1m*5,el,-6ic;11,el,-6ic;k,el,-6ic;a*5,el,-6ic;11,el,-6ic;k,8h,-6om;y*5,8h,-6om;2*4,8h,-6om;1g*6,8h,-6om;12,8h,-6om;k,ei,-6uw;6*6,ei,-6uw;4*4,ei,-6uw;k,ei,-6uw;3*4,ei,-6uw;1p*5,ei,-6uw;11,ei,-6uw;k,ei,-6uw;a*5,ei,-6uw;11,ei,-6uw;k,85,-716;1o*5,85,-716;2*4,85,-716;1l*6,85,-716;12,85,-716;k,85,-716;a*6,85,-716;12,85,-716;k,ef,-77g;10*6,ef,-77g;2*4,ef,-77g;1h*5,ef,-77g;11,ef,-77g;k,8b,-7dq;p*5,8b,-7dq;k,8b,-7dq;8*4,8b,-7dq;1i*6,8b,-7dq;12,8b,-7dq;k,el,-7k0;l*6,el,-7k0;k,el,-7k0;1n*5,el,-7k0;11,el,-7k0;k,el,-7k0;a*5,el,-7k0;11,el,-7k0;k,81,-7qa;10*5,81,-7qa;2*4,81,-7qa;1h*6,81,-7qa;12,81,-7qa;k,eo,-7wk;q*6,eo,-7wk;k,eo,-7wk;1l*5,eo,-7wk;11,eo,-7wk;k,eo,-7wk;7*5,eo,-7wk;1k*6,eo,-7wk;k,eo,-7wk;a*4,eo,-7wk;k,eo,-7wk;1o*5,eo,-7wk;11,eo,-7wk;k,8g,-82u;b*5,8g,-82u;k,eo,-7wk;4,eo,-7wk;1i*6,eo,-7wk;k,eo,-7wk;a*4,eo,-7wk;k,eo,-7wk;1s*5,eo,-7wk;11,eo,-7wk;k,8g,-82u;d*5,8g,-82u;k,8g,-82u;2*4,8g,-82u;1l*6,8g,-82u;12,8g,-82u;k,er,-894;13*6,er,-894;1n*5,er,-894;11,er,-894;k,er,-894;a*5,er,-894;11,er,-894;k,87,-8fe;y*5,87,-8fe;2*4,87,-8fe;1g*6,87,-8fe;12,87,-8fe;k,el,-8lo;o*6,el,-8lo;k,el,-8lo;1l*5,el,-8lo;11,el,-8lo;k,el,-8lo;a*5,el,-8lo;11,el,-8lo;k,7z,-8ry;11*5,7z,-8ry;2*4,7z,-8ry;1f*6,7z,-8ry;12,7z,-8ry;k,ed,-8y8;t*6,ed,-8y8;k,ed,-8y8;4,ed,-8y8;7*5,ed,-8y8;2*4,ed,-8y8;k,bz,-8so;1c*5,bz,-8so;11,bz,-8so;k,df,-8so;a*5,df,-8so;11,df,-8so;k,8b,-94i;11*5,8b,-94i;1k*6,8b,-94i;5,8b,-94i;2*6,8b,-94i;2*4,8b,-94i;1f*5,8b,-94i;k,8b,-94i;a*4,8b,-94i;k,8b,-94i;1l*6,8b,-94i;12,8b,-94i;k,es,-9as;a*4,es,-9as;k,es,-9as;4,es,-9as;1z*5,es,-9as;11,es,-9as;k,es,-9as;9*5,es,-9as;4,es,-9as;1g*6,es,-9as;1s*5,es,-9as;k,es,-9as;t*5,es,-9as;11,es,-9as;k,88,-9h2;16*5,88,-9h2;q*6,88,-9h2;k,es,-9as;12*6,es,-9as;1i*5,es,-9as;k,es,-9as;w*5,es,-9as;11,es,-9as;k,88,-9h2;w*5,88,-9h2;k,88,-9h2;1j*6,88,-9h2;12,88,-9h2;k,eh,-9nc;o*6,eh,-9nc;k,eh,-9nc;1l*5,eh,-9nc;11,eh,-9nc;k,eh,-9nc;a*5,eh,-9nc;11,eh,-9nc;k,85,-9tm;10*5,85,-9tm;4,85,-9tm;1g*6,85,-9tm;12,85,-9tm;k,em,-9zw;s*6,em,-9zw;k,em,-9zw;1k*5,em,-9zw;11,em,-9zw;k,88,-a66;5*5,88,-a66;5*4,88,-a66;k,88,-a66;3*4,88,-a66;1r*6,88,-a66;12,88,-a66;k,d6,-a9g;10*6,d6,-a9g;2*4,d6,-a9g;1a*5,d6,-a9g;d*6,d6,-a9g;2*5,d6,-a9g;2*4,d6,-a9g;1j*6,d6,-a9g;12,d6,-a9g;k,ec,-acg;a*4,ec,-acg;k,ec,-acg;3*4,ec,-acg;1j*5,ec,-acg;11,ec,-acg;k,85,-aiq;m*5,85,-aiq;k,85,-aiq;1m*6,85,-aiq;12,85,-aiq;k,85,-aiq;a*6,85,-aiq;12,85,-aiq;k,en,-ap0;10*6,en,-ap0;2*4,en,-ap0;1g*5,en,-ap0;11,en,-ap0;k,85,-ava;r*5,85,-ava;k,85,-ava;1k*6,85,-ava;12,85,-ava;k,eq,-b1k;n*6,eq,-b1k;k,eq,-b1k;1m*5,eq,-b1k;11,eq,-b1k;k,eq,-b1k;a*5,eq,-b1k;11,eq,-b1k;k,84,-b7u;11*5,84,-b7u;2*4,84,-b7u;1g*6,84,-b7u;12,84,-b7u;k,es,-be4;p*6,es,-be4;1w*5,es,-be4;k,eq,-b1k;e*5,eq,-b1k;11,eq,-b1k;k,84,-b7u;1a*5,84,-b7u;11,84,-b7u;k,84,-b7u;a*5,84,-b7u;11,84,-b7u;k,84,-b7u;1g*6,84,-b7u;12,84,-b7u;k,es,-be4;m*6,es,-be4;7*5,es,-be4;5*6,es,-be4;2*4,es,-be4;1h*5,es,-be4;11,es,-be4;k,85,-bke;x*5,85,-bke;k,85,-bke;1k*6,85,-bke;12,85,-bke;k,eg,-bqo;n*6,eg,-bqo;k,eg,-bqo;1n*5,eg,-bqo;11,eg,-bqo;k,b3,-bq8;a*5,b3,-bq8;11,b3,-bq8;k,7y,-bwy;12*5,7y,-bwy;2*4,7y,-bwy;1f*6,7y,-bwy;12,7y,-bwy;k,es,-c38;u*6,es,-c38;k,es,-c38;1j*5,es,-c38;11,es,-c38;k,7z,-c9i;p*5,7z,-c9i;k,7z,-c9i;1m*6,7z,-c9i;12,7z,-c9i;k,7z,-c9i;a*6,7z,-c9i;12,7z,-c9i;k,eh,-cfs;10*6,eh,-cfs;2*4,eh,-cfs;1f*5,eh,-cfs;11,eh,-cfs;k,86,-cm2;8*5,86,-cm2;2*4,86,-cm2;k,86,-cm2;2*4,86,-cm2;1q*6,86,-cm2;12,86,-cm2;k,86,-cm2;a*6,86,-cm2;12,86,-cm2;k,ee,-csc;1p*6,ee,-csc;2*4,ee,-csc;1l*5,ee,-csc;11,ee,-csc;k,ee,-csc;a*5,ee,-csc;11,ee,-csc;k,8d,-cym;z*5,8d,-cym;2*4,8d,-cym;1i*6,8d,-cym;12,8d,-cym;k,ep,-d4w;n*6,ep,-d4w;13*5,ep,-d4w;k,ep,-d4w;15*5,ep,-d4w;11,ep,-d4w;k,83,-db6;p*5,83,-db6;k,83,-db6;7*4,83,-db6;1j*6,83,-db6;12,83,-db6;k,83,-db6;5*6,83,-db6;5*4,83,-db6;k,ee,-dhg;3*4,ee,-dhg;1k*5,ee,-dhg;11,ee,-dhg;k,7z,-dnq;11*5,7z,-dnq;1n*6,7z,-dnq;12,7z,-dnq;k,7z,-dnq;a*6,7z,-dnq;12,7z,-dnq;k,7z,-dnq;a*6,7z,-dnq;12,7z,-dnq;l*5,7z,-dnq;k,7z,-dnq;1d*5,7z,-dnq;k,7z,-dnq;a*4,7z,-dnq;k,7z,-dnq;1m*6,7z,-dnq;12,7z,-dnq;k,ef,-du0;y*6,ef,-du0;1i*5,ef,-du0;11,ef,-du0;k,86,-e0a;j*5,86,-e0a;k,86,-e0a;1m*6,86,-e0a;12,86,-e0a;k,86,-e0a;a*6,86,-e0a;12,86,-e0a;k,et,-e6k;11*6,et,-e6k;2*4,et,-e6k;1g*5,et,-e6k;11,et,-e6k;k,86,-ecu;s*5,86,-ecu;k,86,-ecu;1k*6,86,-ecu;12,86,-ecu;k,ek,-ej4;n*6,ek,-ej4;k,ek,-ej4;1m*5,ek,-ej4;11,ek,-ej4;k,9a,-ens;r*5,9a,-ens;k*6,9a,-ens;k,ek,-ej4;18*6,ek,-ej4;k,ek,-ej4;a*4,ek,-ej4;k,ek,-ej4;m*5,ek,-ej4;k,86,-ecu;16*5,86,-ecu;k,86,-ecu;a*4,86,-ecu;k,86,-ecu;o*6,86,-ecu;k,et,-e6k;14*6,et,-e6k;k,et,-e6k;a*4,et,-e6k;k,et,-e6k;1l*5,et,-e6k;11,et,-e6k;k,86,-ecu;u*5,86,-ecu;k,86,-ecu;1a*6,86,-ecu;10,86,-ecu;k,et,-e6k;a*6,et,-e6k;12,et,-e6k;6*5,et,-e6k;k,ek,-ej4;1r*6,ek,-ej4;1n*5,ek,-ej4;11,ek,-ej4;k,ek,-ej4;a*5,ek,-ej4;11,ek,-ej4;k,81,-epe;y*5,81,-epe;4,81,-epe;1i*6,81,-epe;12,81,-epe;k,eh,-evo;p*6,eh,-evo;k,eh,-evo;1l*5,eh,-evo;11,eh,-evo;k,eh,-evo;a*5,eh,-evo;11,eh,-evo;k,82,-f1y;10*5,82,-f1y;2*4,82,-f1y;1f*6,82,-f1y;12,82,-f1y;k,ep,-f88;s*6,ep,-f88;k,ep,-f88;1k*5,ep,-f88;11,ep,-f88;k,8g,-fei;n*5,8g,-fei;k,8g,-fei;1n*6,8g,-fei;12,8g,-fei;k,8g,-fei;a*6,8g,-fei;12,8g,-fei;k,eb,-fks;w*6,eb,-fks;2*4,eb,-fks;1h*5,eb,-fks;11,eb,-fks;k,8a,-fr2;m*5,8a,-fr2;k,8a,-fr2;1l*6,8a,-fr2;12,8a,-fr2;k,8a,-fr2;7*6,8a,-fr2;4,8a,-fr2;1i*5,8a,-fr2;k,8a,-fr2;a*4,8a,-fr2;k,8a,-fr2;4,8a,-fr2;1n*6,8a,-fr2;12,8a,-fr2;k,eq,-fxc;8*6,eq,-fxc;2*4,eq,-fxc;k,8a,-fr2;4,8a,-fr2;1i*5,8a,-fr2;k,8a,-fr2;a*4,8a,-fr2;k,8a,-fr2;1r*6,8a,-fr2;12,8a,-fr2;k,eq,-fxc;b*6,eq,-fxc;k,eq,-fxc;3*4,eq,-fxc;1o*5,eq,-fxc;11,eq,-fxc;k,85,-g3m;18*5,85,-g3m;1n*6,85,-g3m;12,85,-g3m;k,af,-g4k;a*6,af,-g4k;12,af,-g4k;k,eo,-g9w;f*6,eo,-g9w;e*5,eo,-g9w;k,d8,-g4k;13*5,d8,-g4k;11,d8,-g4k;k,cw,-g4k;a*5,cw,-g4k;11,cw,-g4k;k,8d,-gg6;v*5,8d,-gg6;k,eo,-g9w;4,eo,-g9w;1j*6,eo,-g9w;k,eo,-g9w;a*4,eo,-g9w;k,eo,-g9w;3*4,eo,-g9w;2*5,eo,-g9w;5*4,eo,-g9w;1e*5,eo,-g9w;11,eo,-g9w;k,8d,-gg6;m*5,8d,-gg6;1p*6,8d,-gg6;12,8d,-gg6;k,8d,-gg6;a*6,8d,-gg6;12,8d,-gg6;k,ej,-gmg;y*6,ej,-gmg;2*4,ej,-gmg;1h*5,ej,-gmg;11,ej,-gmg;k,8i,-gsq;n*5,8i,-gsq;k,8i,-gsq;1m*6,8i,-gsq;12,8i,-gsq;k,8i,-gsq;a*6,8i,-gsq;12,8i,-gsq;k,ek,-gz0;y*6,ek,-gz0;4,ek,-gz0;1h*5,ek,-gz0;11,ek,-gz0;k,82,-h5a;o*5,82,-h5a;k,82,-h5a;1l*6,82,-h5a;12,82,-h5a;k,ed,-hbk;m*6,ed,-hbk;k,ed,-hbk;1m*5,ed,-hbk;11,ed,-hbk;k,ed,-hbk;a*5,ed,-hbk;11,ed,-hbk;k,81,-hhu;z*5,81,-hhu;4,81,-hhu;1h*6,81,-hhu;12,81,-hhu;k,et,-ho4;p*6,et,-ho4;k,et,-ho4;8*4,et,-ho4;1i*5,et,-ho4;11,et,-ho4;k,8b,-hue;n*5,8b,-hue;k,8b,-hue;1m*6,8b,-hue;12,8b,-hue;k,8b,-hue;a*6,8b,-hue;12,8b,-hue;k,ee,-i0o;y*6,ee,-i0o;2*4,ee,-i0o;1h*5,ee,-i0o;11,ee,-i0o;k,8h,-i6y;n*5,8h,-i6y;k,8h,-i6y;1m*6,8h,-i6y;12,8h,-i6y;k,8h,-i6y;a*6,8h,-i6y;12,8h,-i6y;7*5,8h,-i6y;k,8h,-i6y;4,8h,-i6y;1i*5,8h,-i6y;k,8h,-i6y;a*4,8h,-i6y;k,8h,-i6y;1q*6,8h,-i6y;12,8h,-i6y;k,et,-id8;m*6,et,-id8;5*5,et,-id8;4*6,et,-id8;2*4,et,-id8;1j*5,et,-id8;11,et,-id8;k,87,-iji;p*5,87,-iji;k,87,-iji;1m*6,87,-iji;12,87,-iji;k,87,-iji;a*6,87,-iji;12,87,-iji;k,er,-ips;11*6,er,-ips;2*4,er,-ips;1g*5,er,-ips;11,er,-ips;k,82,-iw2;p*5,82,-iw2;k,82,-iw2;1m*6,82,-iw2;12,82,-iw2;k,eu,-j2c;l*6,eu,-j2c;k,eu,-j2c;1n*5,eu,-j2c;11,eu,-j2c;k,9b,-j24;a*5,9b,-j24;11,9b,-j24;k,9s,-j24;2*5,9s,-j24;2*4,9s,-j24;17*6,9s,-j24;12,9s,-j24;k,d4,-j24;a*6,d4,-j24;12,d4,-j24;k,8d,-j8m;a*6,8d,-j8m;12,8d,-j8m;k,ek,-jew;13*6,ek,-jew;3*4,ek,-jew;1m*5,ek,-jew;11,ek,-jew;k,ek,-jew;8*5,ek,-jew;2*4,ek,-jew;k,87,-jl6;17*5,87,-jl6;2*4,87,-jl6;1j*6,87,-jl6;12,87,-jl6;k,87,-jl6;5*6,87,-jl6;5*4,87,-jl6;k,eq,-jrg;4*4,eq,-jrg;1m*5,eq,-jrg;11,eq,-jrg;k,8d,-jxq;15*5,8d,-jxq;1n*6,8d,-jxq;12,8d,-jxq;k,8d,-jxq;8*6,8d,-jxq;2*4,8d,-jxq;k,ef,-k40;u*6,ef,-k40;1i*5,ef,-k40;11,ef,-k40;k,8e,-kaa;l*5,8e,-kaa;k,8e,-kaa;1m*6,8e,-kaa;12,8e,-kaa;k,8e,-kaa;6,8e,-kaa;2*4,8e,-kaa;q*5,8e,-kaa;k,ef,-k40;a*5,ef,-k40;11,ef,-k40;1r*6,ef,-k40;k,ef,-k40;f*6,ef,-k40;12,ef,-k40;d*5,ef,-k40;k,er,-kgk;4,er,-kgk;2*6,er,-kgk;4*4,er,-kgk;1x*5,er,-kgk;11,er,-kgk;k,9e,-kiw;w*5,9e,-kiw;2*4,9e,-kiw;1g*6,9e,-kiw;12,9e,-kiw;k,da,-kiw;a*6,da,-kiw;1k*5,da,-kiw;k,er,-kgk;f*5,er,-kgk;11,er,-kgk;k,85,-kmu;1c*5,85,-kmu;11,85,-kmu;k,85,-kmu;a*5,85,-kmu;11,85,-kmu;k,85,-kmu;5,85,-kmu;1d*6,85,-kmu;k,ep,-kt4;t*6,ep,-kt4;k,ep,-kt4;1n*5,ep,-kt4;11,ep,-kt4;k,ep,-kt4;a*5,ep,-kt4;11,ep,-kt4;k,7y,-kze;13*5,7y,-kze;2*4,7y,-kze;1g*6,7y,-kze;12,7y,-kze;k,ef,-l5o;s*6,ef,-l5o;k,ef,-l5o;1k*5,ef,-l5o;11,ef,-l5o;k,87,-lby;l*5,87,-lby;k,87,-lby;1n*6,87,-lby;12,87,-lby;k,87,-lby;a*6,87,-lby;12,87,-lby;k,et,-li8;10*6,et,-li8;2*4,et,-li8;1g*5,et,-li8;11,et,-li8;k,83,-loi;r*5,83,-loi;k,83,-loi;1l*6,83,-loi;12,83,-loi;k,eq,-lus;m*6,eq,-lus;k,eq,-lus;1n*5,eq,-lus;11,eq,-lus;k,eq,-lus;a*5,eq,-lus;11,eq,-lus;k,85,-m12;10*5,85,-m12;2*4,85,-m12;1h*6,85,-m12;12,85,-m12;k,ep,-m7c;p*6,ep,-m7c;k,ep,-m7c;1l*5,ep,-m7c;11,ep,-m7c;k,7y,-mdm;m*5,7y,-mdm;k,7y,-mdm;1n*6,7y,-mdm;12,7y,-mdm;k,7y,-mdm;a*6,7y,-mdm;12,7y,-mdm;k,7y,-mdm;a*6,7y,-mdm;12,7y,-mdm;c*5,7y,-mdm;k,7y,-mdm;4,7y,-mdm;d*5,7y,-mdm;k,ej,-mjw;18*5,ej,-mjw;11,ej,-mjw;k,ej,-mjw;a*5,ej,-mjw;11,ej,-mjw;k,85,-mq6;18*5,85,-mq6;2*4,85,-mq6;1j*6,85,-mq6;12,85,-mq6;k,ee,-mwg;b*6,ee,-mwg;a*5,ee,-mwg;8*6,ee,-mwg;3*4,ee,-mwg;1o*5,ee,-mwg;11,ee,-mwg;k,ee,-mwg;a*5,ee,-mwg;11,ee,-mwg;k,ee,-mwg;6*5,ee,-mwg;4*4,ee,-mwg;k,7y,-n3e;1n*5,7y,-n3e;3*4,7y,-n3e;1m*6,7y,-n3e;12,7y,-n3e;7*5,7y,-n3e;k,7y,-n3e;a*6,7y,-n3e;12,7y,-n3e;k,7y,-n3e;5*6,7y,-n3e;2*4,7y,-n3e;1h*5,7y,-n3e;k,7y,-n3e;a*4,7y,-n3e;k,7y,-n3e;1i*6,7y,-n3e;12,7y,-n3e;4*5,7y,-n3e;k,7y,-n3e;a*6,7y,-n3e;12,7y,-n3e;1b*5,7y,-n3e;6*4,7y,-n3e;k,7y,-n3e;z*5,7y,-n3e;11,7y,-n3e;k,7y,-n3e;a*5,7y,-n3e;11,7y,-n3e;1y*6,7y,-n3e' },
    'classic/gauntlet': { seed: 493009611, time: 9.3,
      log: 'm,6y,be;a*6,6y,be;12,6y,be;e,6y,be;w*6,6y,be;m,d7,ap;w*6,d7,ap;12,d7,ap;8*6,d7,ap;m,jg,be;a*6,jg,be;12,jg,be;8*6,jg,be;m,rs,69;m*6,rs,69;12,rs,69;8*6,rs,69;m,y9,74;b*6,y9,74;12,y9,74;b*6,y9,74;m,1b8,6u;u*6,1b8,6u;12,1b8,6u;d*6,1b8,6u;m,1o7,6c;q*6,1o7,6c;12,1o7,6c;e*6,1o7,6c;m,230,ao;12*6,230,ao;12,230,ao;f*6,230,ao;m,2e4,ao;g*6,2e4,ao;12,2e4,ao;b*6,2e4,ao;m,2mg,73;h*6,2mg,73;12,2mg,73;b*6,2mg,73;m,2yy,6i;q*6,2yy,6i;12,2yy,6i;c*6,2yy,6i;m,3bg,6c;o*6,3bg,6c;12,3bg,6c;c*6,3bg,6c;m,3js,3r;e*6,3js,3r;12,3js,3r;b*6,3js,3r;m,3w7,3m;o*6,3w7,3m;12,3w7,3m;c*6,3w7,3m;m,48l,2y;o*6,48l,2y;12,48l,2y;d*6,48l,2y;m,4l0,3c;b*6,4l0,3c' },
    'classic/rivet': { seed: 493009611, time: 6.6,
      log: 'm,6o,a8;a*6,6o,a8;12,6o,a8;e,6o,a8;w*6,6o,a8;m,df,9o;t*6,df,9o;12,df,9o;2*6,df,9o;m,k7,af;e*6,k7,af;12,k7,af;6,k7,af;m,qy,9i;f*6,qy,9i;12,qy,9i;4*6,qy,9i;m,xp,ah;b*6,xp,ah;12,xp,ah;3*6,xp,ah;m,14h,9r;c*6,14h,9r;12,14h,9r;5*6,14h,9r;m,1b8,9t;b*6,1b8,9t;12,1b8,9t;5*6,1b8,9t;m,1fy,8a;a*6,1fy,8a;12,1fy,8a;f*6,1fy,8a;m,1r4,5p;f*6,1r4,5p;12,1r4,5p;3*6,1r4,5p;m,1xk,5n;b*6,1xk,5n;12,1xk,5n;4*6,1xk,5n;m,240,56;b*6,240,56;12,240,56;4*6,240,56;m,2ag,61;a*6,2ag,61;12,2ag,61;4*6,2ag,61;m,2gw,5b;b*6,2gw,5b;12,2gw,5b;5*6,2gw,5b;m,2lm,3o;a*6,2lm,3o;12,2lm,3o;d*6,2lm,3o;m,2wg,1s;g*6,2wg,1s;12,2wg,1s;3*6,2wg,1s;m,32k,2j;a*6,32k,2j;12,32k,2j;4*6,32k,2j;m,38o,2d;a*6,38o,2d;12,38o,2d;3*6,38o,2d;m,3es,1u;b*6,3es,1u;12,3es,1u;2*6,3es,1u;m,3kw,2q;b*6,3kw,2q;12,3kw,2q;3*6,3kw,2q;m,3r0,28;3*6,3r0,28' },
    'classic/skyline': { seed: 493009611, time: 6.1,
      log: 'm,6y,6e;a*6,6y,6e;12,6y,6e;e,6y,6e;w*6,6y,6e;m,6y,6e;a*6,6y,6e;12,6y,6e;m,dn,5o;j*6,dn,5o;12,dn,5o;m,kb,6l;i*6,kb,6l;12,kb,6l;m,r0,5l;g*6,r0,5l;12,r0,5l;6,r0,5l;m,xo,6l;d*6,xo,6l;12,xo,6l;4*6,xo,6l;m,14d,5z;b*6,14d,5z;12,14d,5z;3*6,14d,5z;m,1b1,66;a*6,1b1,66;12,1b1,66;3*6,1b1,66;m,1hq,6i;b*6,1hq,6i;12,1hq,6i;3*6,1hq,6i;m,1oe,5o;b*6,1oe,5o;12,1oe,5o;3*6,1oe,5o;m,1v3,6o;b*6,1v3,6o;12,1v3,6o;4*6,1v3,6o;m,21r,5l;b*6,21r,5l;12,21r,5l;3*6,21r,5l;m,28g,6h;a*6,28g,6h;12,28g,6h;3*6,28g,6h;m,2f4,67;c*6,2f4,67;12,2f4,67;3*6,2f4,67;m,2lt,5v;b*6,2lt,5v;12,2lt,5v;2*6,2lt,5v;m,2sh,6h;c*6,2sh,6h;12,2sh,6h;6,2sh,6h;m,2z6,5k;d*6,2z6,5k;12,2z6,5k;6,2z6,5k;m,35u,6m;c*6,35u,6m;12,35u,6m;3*6,35u,6m;m,3cj,5q;b*6,3cj,5q;12,3cj,5q;3*6,3cj,5q;m,3j7,6b;a*6,3j7,6b;12,3j7,6b;2*6,3j7,6b;m,3pw,64;8*6,3pw,64' },
    'fast/chimney': { seed: 493009611, time: 21.167,
      log: 'm,5k,h8;a*6,5k,h8;12,5k,h8;e,5k,h8;g*6,5k,h8;m,8c,by;c*6,8c,by;12,8c,by;7*6,8c,by;1y*1y,8c,by;16*6,8c,by;e,8c,by;o*6,8c,by;j*1y,8c,by;26,8c,by;q*6,8c,by;1l*1y,8c,by;e,8c,by;6*6,8c,by;2*e,8c,by;n*5,8c,by;1x,8c,by;25,8c,by;d,8c,by;o*6,8c,by;1y,8c,by;a*6,8c,by;e,8c,by;a*6,8c,by;18*1y,8c,by;6,8c,by;e,8c,by;q*6,8c,by;17*1y,8c,by;1b*6,8c,by;e,8c,by;o*6,8c,by;i*1y,8c,by;26,8c,by;p*6,8c,by;1p*1y,8c,by;e,8c,by;5*6,8c,by;2*e,8c,by;n*5,8c,by;25,8c,by;6,8c,by;d,8c,by;x*6,8c,by;e,8c,by;a*6,8c,by;18*1y,8c,by;6,8c,by;e,8c,by;q*6,8c,by;17*1y,8c,by;1b*6,8c,by;e,8c,by;o*6,8c,by;i*1y,8c,by;26,8c,by;p*6,8c,by;1o*1y,8c,by;e,8c,by;5*6,8c,by;e,8c,by;5,8c,by;e,8c,by;n*5,8c,by;25,8c,by;6,8c,by;d,8c,by;n*6,8c,by;5*1y,8c,by;8*6,8c,by;e,8c,by;b*6,8c,by;g*1y,8c,by;2e,2e4,-14;1y,2e4,-14;c*6,2e4,-14;1a,2e4,-14;g*6,2e4,-14;m,2rg,-14;l*6,2rg,-14;1a,2rg,-14;g*6,2rg,-14;m,2rg,-14;q*6,2rg,-14;12,2rg,-14;3*6,2rg,-14;m,2y4,-k;c*6,2y4,-k;12,2y4,-k;o*6,2y4,-k' },
    'fast/cradle': { seed: 493009611, time: 4.05,
      log: 'l*6,82,e0;e,82,e0;g*6,82,e0;m,h8,au;11*6,h8,au;12,h8,au;7*6,h8,au;m,xp,8c;w*6,xp,8c;12,xp,8c;8*6,xp,8c;m,1i8,8c;s*6,1i8,8c;12,1i8,8c;8*6,1i8,8c;m,232,8c;q*6,232,8c;12,232,8c;8*6,232,8c;m,2lc,au;n*6,2lc,au;12,2lc,au;h*6,2lc,au;1y,2lc,au' },
    'fast/crosswind': { seed: 493009611, time: 4,
      log: 'p*6,82,dg;e,82,dg;g*6,82,dg;m,k0,a8;14*6,k0,a8;12,k0,a8;3*6,k0,a8;m,tg,9p;b*6,tg,9p;12,tg,9p;2*6,tg,9p;m,12w,89;h*6,12w,89;12,12w,89;3*6,12w,89;m,1cc,8n;d*6,1cc,8n;12,1cc,8n;4*6,1cc,8n;m,1ls,8s;d*6,1ls,8s;12,1ls,8s;3*6,1ls,8s;m,1v8,7k;e*6,1v8,7k;12,1v8,7k;3*6,1v8,7k;m,24o,9t;e*6,24o,9t;12,24o,9t;2*6,24o,9t;m,2e4,6m;h*6,2e4,6m;12,2e4,6m;c*6,2e4,6m;b*1y,2e4,6m' },
    'fast/dropin': { seed: 493009611, time: 5,
      log: 'm,8c,2r;a*6,8c,2r;1a,8c,2r;g*6,8c,2r;m,dc,35;s*6,dc,35;12,dc,35;2*6,dc,35;m,ic,49;a*6,ic,49;12,ic,49;6*6,ic,49;m,sc,5t;m*6,sc,5t;12,sc,5t;2*6,sc,5t;m,12c,8f;y*6,12c,8f;12,12c,8f;4*6,12c,8f;m,1cc,ak;j*6,1cc,ak;12,1cc,ak;4*6,1cc,ak;m,1mc,cu;n*6,1mc,cu;12,1mc,cu;3*6,1mc,cu;m,1xt,fc;j*6,1xt,fc;1a,1xt,fc;g*6,1xt,fc;m,29b,hh;15*6,29b,hh;12,29b,hh;6*6,29b,hh;m,2ks,jg;f*6,2ks,jg;12,2ks,jg' },
    'fast/freefall': { seed: 493009611, time: 13.217,
      log: '25*6,82,-g;e,82,-g;o*6,82,-g;28*1y,82,-g;2e,p0,96;1y,p0,96;x*6,p0,96;12,p0,96;m,p0,96;a*6,p0,96;12,p0,96;4*6,p0,96;21*1y,p0,96;11*6,p0,96;e,p0,96;o*6,p0,96;28*1y,p0,96;2e,1cw,n2;y*6,1cw,n2;12,1cw,n2;7*6,1cw,n2;1u*1y,1cw,n2;t*6,1cw,n2;e,1cw,n2;o*6,1cw,n2;1o*1y,1cw,n2;2e,20s,10y;y*6,20s,10y;12,20s,10y;m,20s,10y;a*6,20s,10y;12,20s,10y;4*6,20s,10y;u*1y,20s,10y;2e,2d0,12w;1y,2d0,12w;n*6,2d0,12w;1a,2d0,12w;d*6,2d0,12w' },
    'fast/fuse': { seed: 493009611, time: 4.167,
      log: 'm,9g,9g;a*6,9g,9g;12,9g,9g;e,9g,9g;g*6,9g,9g;m,fa,8i;x*6,fa,8i;12,fa,8i;4*6,fa,8i;m,qy,9g;l*6,qy,9g;12,qy,9g;4*6,qy,9g;m,ws,8i;a*6,ws,8i;12,ws,8i;a*6,ws,8i;m,1ea,8i;q*6,1ea,8i;12,1ea,8i;6*6,1ea,8i;m,1py,9g;g*6,1py,9g;12,1py,9g;4*6,1py,9g;m,21m,7k;l*6,21m,7k;12,21m,7k;5*6,21m,7k;m,2da,8i;g*6,2da,8i;12,2da,8i;6*6,2da,8i;m,2oy,9g;f*6,2oy,9g;12,2oy,9g;8*6,2oy,9g' },
    'fast/gauntlet': { seed: 493009611, time: 7.983,
      log: 'm,8w,lr;e,8w,lr;g*6,8w,lr;m,6y,be;g*6,6y,be;12,6y,be;6,6y,be;m,d7,ap;j*6,d7,ap;12,d7,ap;m,r8,lq;b*6,r8,lq;4*1y,r8,lq;2e,jg,be;a*6,jg,be;12,jg,be;5*6,jg,be;m,rs,69;n*6,rs,69;12,rs,69;2*6,rs,69;m,y9,74;e*6,y9,74;12,y9,74;3*6,y9,74;m,1eo,hb;8*6,1eo,hb;7*1y,1eo,hb;2e,1ex,bv;d*6,1ex,bv;1a,1ex,bv;g*6,1ex,bv;m,1o7,6c;a*6,1o7,6c;m,1q8,ha;9*6,1q8,ha;1a,1q8,ha;g*6,1q8,ha;m,1sg,2s;c*6,1sg,2s;12,1sg,2s;5*6,1sg,2s;m,20g,2s;a*6,20g,2s;12,20g,2s;5*6,20g,2s;m,28g,2r;a*6,28g,2r;m,2ci,lr;d*6,2ci,lr;2*1y,2ci,lr;2e,2og,2r;a*6,2og,2r;m,2mg,lq;b*6,2mg,lq;12,2mg,lq;8*6,2mg,lq;m,357,70;11*6,357,70;12,357,70;6,357,70;m,3eq,hb;f*6,3eq,hb;m,3kw,ha;q*1y,3kw,ha;2e,3pz,2y;1y,3pz,2y;c*6,3pz,2y;m,42p,dz;12,42p,dz;e*6,42p,dz;m,42e,3f;a*6,42e,3f;12,42e,3f;f*6,42e,3f;m,4l0,3c;l*6,4l0,3c' },
    'fast/grinder': { seed: 493009611, time: 4.15,
      log: '10*6,82,f4;e,82,f4;g*6,82,f4;m,gt,7z;r*6,gt,7z;12,gt,7z;2*6,gt,7z;m,r4,8r;n*6,r4,8r;12,r4,8r;5*6,r4,8r;m,11f,87;f*6,11f,87;12,11f,87;4*6,11f,87;m,1bp,80;g*6,1bp,80;12,1bp,80;5*6,1bp,80;m,1m0,8s;e*6,1m0,8s;12,1m0,8s;5*6,1m0,8s;m,1wb,89;f*6,1wb,89;12,1wb,89;6*6,1wb,89;m,2br,86;e*6,2br,86;m,2ir,kn;d*6,2ir,kn;12,2ir,kn;f*6,2ir,kn;2*1y,2ir,kn' },
    'fast/halfpipe': { seed: 493009611, time: 4.65,
      log: 'm,8c,2o;a*6,8c,2o;12,8c,2o;e,8c,2o;g*6,8c,2o;m,eg,3f;r*6,eg,3f;1a,eg,3f;g*6,eg,3f;m,qo,5u;o*6,qo,5u;12,qo,5u;4*6,qo,5u;m,ws,76;c*6,ws,76;12,ws,76;6,ws,76;m,12w,8j;q*6,12w,8j;12,12w,8j;3*6,12w,8j;m,1f0,7a;y*6,1f0,7a;12,1f0,7a;6*6,1f0,7a;m,1l1,6e;a*6,1l1,6e;12,1l1,6e;f*6,1l1,6e;m,237,46;j*6,237,46;12,237,46;3*6,237,46;m,298,3y;a*6,298,3y;12,298,3y;4*6,298,3y;m,2fa,3a;a*6,2fa,3a;12,2fa,3a;8*6,2fa,3a' },
    'fast/ironlung': { seed: 493009611, time: 7,
      log: 'm,8c,iw;a*6,8c,iw;12,8c,iw;e,8c,iw;g*6,8c,iw;m,dr,hv;x*6,dr,hv;12,dr,hv;8*6,dr,hv;m,ol,hl;i*6,ol,hl;12,ol,hl;7*6,ol,hl;m,zf,gp;a*6,zf,gp;m,181,nz;1a,181,nz;g*6,181,nz;m,1a9,fd;r*6,1a9,fd;12,1a9,fd;8*6,1a9,fd;m,1ls,dg;j*6,1ls,dg;m,208,km;6,208,km;12,208,km;d*6,208,km;m,1xg,ca;d*6,1xg,ca;12,1xg,ca;8*6,1xg,ca;m,28k,bu;l*6,28k,bu;12,28k,bu;8*6,28k,bu;m,2ik,a5;k*6,2ik,a5;12,2ik,a5;7*6,2ik,a5;m,2t4,8u;a*6,2t4,8u;m,319,hb;c*6,319,hb;12,319,hb;8*6,319,hb;m,35c,8o;q*6,35c,8o;12,35c,8o;8*6,35c,8o;m,3es,4y;5*6,3es,4y;e,3es,4y;g*6,3es,4y;m,3q6,5h;o*6,3q6,5h;12,3q6,5h;9*6,3q6,5h;m,41k,5a;8*6,41k,5a' },
    'fast/kickflip': { seed: 493009611, time: 16.55,
      log: '3p*6,82,dg;e,82,dg;o*6,82,dg;8*1y,82,dg;26,82,dg;5,82,dg;e,82,dg;o*5,82,dg;1x,82,dg;25,82,dg;6,82,dg;d,82,dg;n*6,82,dg;6*1y,82,dg;g*6,82,dg;28*1y,82,dg;g*6,82,dg;e,82,dg;o*6,82,dg;18*1y,82,dg;1g*6,82,dg;e,82,dg;o*6,82,dg;8*1y,82,dg;26,82,dg;5,82,dg;e,82,dg;o*5,82,dg;1x,82,dg;25,82,dg;6,82,dg;d,82,dg;n*6,82,dg;6*1y,82,dg;g*6,82,dg;28*1y,82,dg;g*6,82,dg;e,82,dg;o*6,82,dg;18*1y,82,dg;1g*6,82,dg;e,82,dg;o*6,82,dg;8*1y,82,dg;26,82,dg;5,82,dg;e,82,dg;o*5,82,dg;1x,82,dg;25,82,dg;6,82,dg;d,82,dg;n*6,82,dg;6*1y,82,dg;g*6,82,dg;w*1y,82,dg;2e,2s0,9v;1y,2s0,9v;n*6,2s0,9v;12,2s0,9v;7*6,2s0,9v;m,348,9q;i*6,348,9q;12,348,9q;e*6,348,9q' },
    'fast/launchpad': { seed: 493009611, time: 3.917,
      log: '17*6,82,b8;e,82,b8;g*6,82,b8;m,ic,8c;q*6,ic,8c;12,ic,8c;6,ic,8c;m,o7,7o;d*6,o7,7o;12,o7,7o;6,o7,7o;m,u2,8c;b*6,u2,8c;12,u2,8c;2*6,u2,8c;m,zx,83;a*6,zx,83;12,zx,83;3*6,zx,83;m,1bn,8g;p*6,1bn,8g;12,1bn,8g;3*6,1bn,8g;m,1hh,7u;a*6,1hh,7u;12,1hh,7u;8*6,1hh,7u;m,1t7,8a;a*6,1t7,8a;12,1t7,8a;2*6,1t7,8a;m,1z2,7o;a*6,1z2,7o;12,1z2,7o;5*6,1z2,7o;m,2as,82;a*6,2as,82;12,2as,82;e,2as,82;6*6,2as,82' },
    'fast/nightshift': { seed: 493009611, time: 7.517,
      log: '9*6,82,7w;e,82,7w;g*6,82,7w;m,bo,5d;n*6,bo,5d;12,bo,5d;6,bo,5d;m,ku,9q;a*6,ku,9q;12,ku,9q;e,ku,9q;g*6,ku,9q;m,p0,2u;q*6,p0,2u;12,p0,2u;a*6,p0,2u;2*1y,p0,2u;2e,17c,6a;c*6,17c,6a;m,192,k3;m*6,192,k3;12,192,k3;7*6,192,k3;m,1po,9q;j*6,1po,9q;m,1xg,qq;8*6,1xg,qq;12,1xg,qq;6*6,1xg,qq;m,23u,gm;o*6,23u,gm;12,23u,gm;3*6,23u,gm;m,2d0,m5;i*6,2d0,m5;12,2d0,m5;2*6,2d0,m5;m,2m6,jf;l*6,2m6,jf;12,2m6,jf;3*6,2m6,jf;m,2vc,pe;m*6,2vc,pe;12,2vc,pe;3*6,2vc,pe;m,34i,nz;l*6,34i,nz;12,34i,nz;3*6,34i,nz;m,38o,k2;a*6,38o,k2;12,38o,k2;a*6,38o,k2;m,3r0,ni;10*6,3r0,ni;12,3r0,ni;4*6,3r0,ni;m,41k,o7;a*6,41k,o7;m,4bk,xe;5*6,4bk,xe;12,4bk,xe;9*6,4bk,xe;m,4ig,xf;3*6,4ig,xf;g*1y,4ig,xf;e,4ig,xf;8*6,4ig,xf' },
    'fast/overpass': { seed: 493009611, time: 9.75,
      log: 'm,ak,ft;a*6,ak,ft;12,ak,ft;e,ak,ft;g*6,ak,ft;m,ak,ft;a*6,ak,ft;m,ls,oj;7*6,ls,oj;12,ls,oj;7*6,ls,oj;m,l1,fk;n*6,l1,fk;12,l1,fk;4*6,l1,fk;m,qa,fr;a*6,qa,fr;12,qa,fr;c*6,qa,fr;m,15z,fq;t*6,15z,fq;12,15z,fq;5*6,15z,fq;m,1b8,fk;a*6,1b8,fk;12,1b8,fk;a*6,1b8,fk;m,1uo,hu;c*6,1uo,hu;3*1y,1uo,hu;2e,1n5,8c;a*6,1n5,8c;12,1n5,8c;2*6,1n5,8c;m,1yf,8c;p*6,1yf,8c;12,1yf,8c;3*6,1yf,8c;m,21w,8c;a*6,21w,8c;12,21w,8c;9*6,21w,8c;m,2ev,8c;h*6,2ev,8c;12,2ev,8c;2*6,2ev,8c;m,2k3,8c;a*6,2k3,8c;m,2vt,hv;12,2vt,hv;e*6,2vt,hv;m,2wq,6y;l*6,2wq,6y;12,2wq,6y;4*6,2wq,6y;m,320,5k;a*6,320,5k;12,320,5k;8*6,320,5k;m,3de,5k;5*6,3de,5k;e,3de,5k;g*6,3de,5k;m,3j3,4q;l*6,3j3,4q;12,3j3,4q;2*6,3j3,4q;m,3uh,4q;d*6,3uh,4q;1a,3uh,4q;g*6,3uh,4q;m,3uh,4q;m*6,3uh,4q;12,3uh,4q;2*6,3uh,4q;m,438,2q;q*6,438,2q;m,4h4,b6;a*6,4h4,b6;5*1y,4h4,b6;2e,48v,28;4*6,48v,28;e,48v,28;g*6,48v,28;m,4ej,2p;h*6,4ej,2p;m,4q6,b7;6,4q6,b7;12,4q6,b7;a*6,4q6,b7;3*1y,4q6,b7;2e,4pt,28;j*6,4pt,28;12,4pt,28;3*6,4pt,28;m,4vh,2r;a*6,4vh,2r;12,4vh,2r;2*6,4vh,2r' },
    'fast/pendulum': { seed: 493009611, time: 3.8,
      log: '7*6,82,cw;e,82,cw;g*6,82,cw;m,d0,9g;w*6,d0,9g;12,d0,9g;7*6,d0,9g;m,v5,9g;u*6,v5,9g;12,v5,9g;9*6,v5,9g;m,1ax,8m;k*6,1ax,8m;12,1ax,8m;8*6,1ax,8m;m,1rr,8m;11*6,1rr,8m;12,1rr,8m;i*6,1rr,8m;k*1y,1rr,8m;f*6,1rr,8m' },
    'fast/quickstep': { seed: 493009611, time: 3.35,
      log: 'm,a0,8w;a*6,a0,8w;12,a0,8w;e,a0,8w;g*6,a0,8w;m,fg,88;o*6,fg,88;1a,fg,88;g*6,fg,88;m,qd,8l;l*6,qd,8l;12,qd,8l;4*6,qd,8l;m,11a,8h;m*6,11a,8h;12,11a,8h;4*6,11a,8h;m,1c7,7r;j*6,1c7,7r;12,1c7,7r;5*6,1c7,7r;m,1n3,7z;f*6,1n3,7z;12,1n3,7z;5*6,1n3,7z;m,1y0,7s;a*6,1y0,7s;12,1y0,7s;f*6,1y0,7s' },
    'fast/rivet': { seed: 493009611, time: 5.017,
      log: 'm,b4,kn;e,b4,kn;g*6,b4,kn;m,df,9o;y*6,df,9o;m,rs,km;12,rs,km;e*6,rs,km;2e,qy,9i;d*6,qy,9i;12,qy,9i;7*6,qy,9i;m,14h,9r;a*6,14h,9r;m,19u,kn;9*6,19u,kn;12,19u,kn;7*6,19u,kn;m,1fy,8a;f*6,1fy,8a;12,1fy,8a;6*6,1fy,8a;m,1r4,5p;h*6,1r4,5p;12,1r4,5p;7*6,1r4,5p;m,2c2,g7;8*6,2c2,g7;7*1y,2c2,g7;2e,2ag,61;a*6,2ag,61;12,2ag,61;e,2ag,61;a*6,2ag,61;m,2s0,g6;d*6,2s0,g6;2*1y,2s0,g6;2e,2qc,2p;a*6,2qc,2p;12,2qc,2p;8*6,2qc,2p;m,32k,2j;d*6,32k,2j;12,32k,2j;7*6,32k,2j;m,3es,1u;a*6,3es,1u;m,3mu,cv;6*6,3mu,cv;12,3mu,cv;8*6,3mu,cv;m,3r0,28;7*6,3r0,28' },
    'fast/skyline': { seed: 493009611, time: 5.267,
      log: 'm,6y,6e;a*6,6y,6e;12,6y,6e;e,6y,6e;g*6,6y,6e;m,dn,5o;t*6,dn,5o;12,dn,5o;5*6,dn,5o;m,r0,5l;c*6,r0,5l;m,z1,gr;g*6,z1,gr;12,z1,gr;7*6,z1,gr;m,14d,5z;k*6,14d,5z;12,14d,5z;5*6,14d,5z;m,1mv,gr;9*6,1mv,gr;6*1y,1mv,gr;2e,1oe,5o;m*6,1oe,5o;12,1oe,5o;9*6,1oe,5o;m,21r,5l;d*6,21r,5l;12,21r,5l;9*6,21r,5l;m,2f4,67;a*6,2f4,67;m,2mg,gq;4*6,2mg,gq;12,2mg,gq;a*6,2mg,gq;m,2sh,6h;j*6,2sh,6h;12,2sh,6h;5*6,2sh,6h;m,380,gr;9*6,380,gr;6*1y,380,gr;2e,3cj,5q;p*6,3cj,5q;12,3cj,5q;9*6,3cj,5q;m,3pw,64;7*6,3pw,64' },
    'fast/slingshot': { seed: 493009611, time: 6.3,
      log: '1w*6,82,b8;m,x2,7d;14*6,x2,7d;12,x2,7d;8*6,x2,7d;m,190,6y;a*6,190,6y;12,190,6y;b*6,190,6y;m,1sq,79;8*6,1sq,79;e,1sq,79;g*6,1sq,79;m,1yp,6i;q*6,1yp,6i;12,1yp,6i;5*6,1yp,6i;m,2an,6q;m*6,2an,6q;12,2an,6q;6*6,2an,6q;m,2gm,6y;a*6,2gm,6y;12,2gm,6y;e*6,2gm,6y;m,30c,79;16*6,30c,79;12,30c,79;8*6,30c,79;m,3i9,6r;u*6,3i9,6r;12,3i9,6r;h*6,3i9,6r;6*1y,3i9,6r;f*6,3i9,6r' },
    'fast/snapdecision': { seed: 493009611, time: 3.6,
      log: 'm,a0,98;a*6,a0,98;12,a0,98;e,a0,98;g*6,a0,98;m,fw,8k;n*6,fw,8k;12,fw,8k;e,fw,8k;g*6,fw,8k;m,ro,8k;s*6,ro,8k;12,ro,8k;6*6,ro,8k;m,13g,8k;i*6,13g,8k;12,13g,8k;6*6,13g,8k;m,1f8,8k;i*6,1f8,8k;12,1f8,8k;6*6,1f8,8k;m,1r0,8k;h*6,1r0,8k;12,1r0,8k;d*6,1r0,8k;g*1y,1r0,8k;9*6,1r0,8k' }
  };
  global.THWIP.Demos = {
    all: D,
    get: function (modeId, levelId) { return D[modeId + '/' + levelId] || null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/audio.js */
/* audio.js: the sound engine and the whole effects bank.
 *
 * No files. Every sound is a RECIPE, a small function that builds a graph of
 * oscillators and filtered noise, so the game still has audio when it is opened
 * straight off the disk.
 *
 * What changed from the first version is when the recipes run. They used to
 * run at the moment of the sound: a thwip built nine nodes on the audio thread
 * mid-swing, a goal built a dozen. Now the entire bank is rendered ONCE, while
 * the menu is up, and playing a sound is a single buffer source. That is
 * cheaper, and it buys
 * the thing that matters more: pitch is now just playbackRate, so a sound you
 * hear two hundred times a run never plays the same way twice.
 *
 * Three layers, on three sliders:
 *   sfx     the physical sound of the thing
 *   voice   mouth noises. Synthesised with formants, because the funniest
 *           sound for hitting a wall is a person saying "bonk"
 *   music   js/music.js
 *
 * Any slot can be dubbed over with your own microphone (see `dub`), which is
 * how the good ones get made. */
(function (global) {
  'use strict';
  var T = global.THWIP, M = T.M;

  var BAKE_RATE = 32000;              // plenty for this material, 27% less memory
  var MAX_VOICES = 26;

  var ctx = null, started = false, muted = false;
  var bus = {};                       // sfx, voice, ui, music, tone, master...
  var takes = {};                     // name -> [AudioBuffer], the baked bank
  var baked = false, baking = null;
  var live = 0;                       // sources currently sounding
  var lastAt = {};                    // per-name retrigger guard
  var lastVar = {};                   // per-name last variant, so none repeats
  var dubs = {};                      // name -> AudioBuffer recorded by the player
  var vol = { master: 0.8, music: 0.6, sfx: 0.9, voice: 0.7 };
  var slow = 0;
  var ear = { x: 0, y: 0, hw: 600 };  // where the camera is, for pan and distance
  var windGain = null, windFilter = null, lastSpeed = -1, lastSlow = -1;

  /* ---- synthesis kit ----------------------------------------------------
   * Everything takes the context as its first argument, so the same recipe
   * renders offline into the bank or live into the speakers. */

  // The same noise for everybody, made once per sample rate: the bank has a context per take
  var noises = {};
  function noiseOf(A) {
    if (noises[A.sampleRate]) return noises[A.sampleRate];
    var len = Math.floor(A.sampleRate * 1.3);
    var b = A.createBuffer(1, len, A.sampleRate), d = b.getChannelData(0);
    var r = M.rng(90210);
    for (var i = 0; i < len; i++) d[i] = r() * 2 - 1;
    noises[A.sampleRate] = b;
    return b;
  }

  // points: [[seconds, value], ...] relative to t. Exponential between points.
  function curve(param, t, points) {
    param.setValueAtTime(Math.max(0.0001, points[0][1]), t + points[0][0]);
    for (var i = 1; i < points.length; i++) {
      param.exponentialRampToValueAtTime(Math.max(0.0001, points[i][1]), t + points[i][0]);
    }
  }

  function amp(A, out, t, a, d, g) {
    var n = A.createGain();
    curve(n.gain, t, [[0, 0.0001], [a, g], [a + d, 0.0001]]);
    n.connect(out);
    return n;
  }

  function osc(A, out, t, type, f, a, d, g) {
    var o = A.createOscillator();
    o.type = type;
    if (typeof f === 'number') o.frequency.setValueAtTime(f, t);
    else curve(o.frequency, t, f);
    o.connect(amp(A, out, t, a, d, g));
    o.start(t); o.stop(t + a + d + 0.02);
    return o;
  }

  function hiss(A, out, t, type, f, q, a, d, g) {
    var s = A.createBufferSource(), fl = A.createBiquadFilter();
    s.buffer = noiseOf(A); s.loop = true;
    fl.type = type; fl.Q.value = q;
    if (typeof f === 'number') fl.frequency.setValueAtTime(f, t);
    else curve(fl.frequency, t, f);
    s.connect(fl); fl.connect(amp(A, out, t, a, d, g));
    s.start(t, (t * 7.31) % 1.1); s.stop(t + a + d + 0.02);
  }

  function drive(A, out, k) {
    var w = A.createWaveShaper(), n = 512, c = new Float32Array(n), i, x;
    for (i = 0; i < n; i++) { x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); }
    w.curve = c;
    w.connect(out);
    return w;
  }

  // two-operator FM, for bells and springs
  function fm(A, out, t, f, ratio, index, a, d, g) {
    var c = A.createOscillator(), m = A.createOscillator(), mg = A.createGain();
    if (typeof f === 'number') c.frequency.setValueAtTime(f, t); else curve(c.frequency, t, f);
    var base = typeof f === 'number' ? f : f[0][1];
    m.frequency.value = base * ratio;
    curve(mg.gain, t, [[0, base * index], [a + d, base * index * 0.04]]);
    m.connect(mg); mg.connect(c.frequency);
    c.connect(amp(A, out, t, a, d, g));
    c.start(t); m.start(t);
    c.stop(t + a + d + 0.02); m.stop(t + a + d + 0.02);
  }

  /* ---- a mouth ----------------------------------------------------------
   * A buzzing source through three resonances is a vowel; sliding the
   * resonances is speech. Vowel targets are the textbook formants, scaled up a
   * little because the person making these noises is small and in a hurry. */
  var VOWEL = {
    a: [800, 1200, 2500], o: [470, 820, 2600], u: [320, 700, 2500],
    i: [290, 2300, 3000], e: [440, 2050, 2700], A: [680, 1700, 2450],
    m: [240, 950, 2150], '0': [500, 1450, 2450]
  };

  function mouth(A, out, t, o) {
    var d = o.d, src = A.createOscillator(), sub = A.createOscillator();
    var g = A.createGain(), sg = A.createGain(), mix = drive(A, out, o.grit || 1.6);
    var size = o.size || 1.16, k, i;
    src.type = 'sawtooth'; sub.type = 'square'; sg.gain.value = 0.25;
    curve(src.frequency, t, o.f);
    curve(sub.frequency, t, o.f.map(function (p) { return [p[0], p[1] * 1.004]; }));
    if (o.vib) {
      var lfo = A.createOscillator(), lg = A.createGain();
      lfo.frequency.value = o.vib[0]; lg.gain.value = o.vib[1];
      lfo.connect(lg); lg.connect(src.frequency); lg.connect(sub.frequency);
      lfo.start(t); lfo.stop(t + d + 0.05);
    }
    curve(g.gain, t, o.env || [[0, 0.0001], [0.015, 1], [d * 0.7, 0.8], [d, 0.0001]]);
    src.connect(g); sub.connect(sg); sg.connect(g);
    for (k = 0; k < 3; k++) {
      var bp = A.createBiquadFilter(), bg = A.createGain();
      bp.type = 'bandpass'; bp.Q.value = [5, 9, 9][k];
      bg.gain.value = (o.g || 0.5) * [1.5, 1.0, 0.45][k];
      var pts = [];
      for (i = 0; i < o.v.length; i++) pts.push([o.v[i][0], VOWEL[o.v[i][1]][k] * size]);
      curve(bp.frequency, t, pts);
      g.connect(bp); bp.connect(bg); bg.connect(mix);
    }
    src.start(t); sub.start(t);
    src.stop(t + d + 0.03); sub.stop(t + d + 0.03);
  }

  /* ---- the bank ---------------------------------------------------------
   * def(name, seconds, variants, options, recipe)
   *   jit   random detune per play, in semitones either way
   *   gap   shortest time between two of the same sound
   *   on    which slider it answers to */
  var BANK = {}, ORDER = [];
  function def(name, d, v, o, fn) {
    BANK[name] = { d: d, v: v, fn: fn, g: o.g == null ? 1 : o.g,
      jit: o.jit == null ? 0.7 : o.jit, gap: o.gap || 0.03, on: o.on || 'sfx', label: o.label };
    ORDER.push(name);
  }

  // ---- the web
  /* The money sound. Four parts, and the order is the whole trick: a snap of
   * air, a chirp falling two octaves in 70ms, line whipping out, and a thump
   * underneath so it lands in the chest and not only in the ear. */
  def('thwip', 0.24, 4, { g: 0.85, jit: 1.1, label: 'THWIP' }, function (A, o, t, r, i) {
    var top = 1750 + i * 130;
    hiss(A, o, t, 'bandpass', [[0, 2600], [0.018, 8200], [0.09, 1500]], 1.1, 0.002, 0.095, 0.62);
    osc(A, o, t, 'sawtooth', [[0, top], [0.075, 210]], 0.002, 0.08, 0.30);
    osc(A, o, t, 'square', [[0, top * 0.62], [0.05, 300]], 0.002, 0.05, 0.10);
    hiss(A, o, t + 0.03, 'bandpass', [[0, 3200], [0.13, 6400 + i * 300]], 7, 0.02, 0.12, 0.34);
    osc(A, o, t, 'sine', [[0, 190], [0.07, 62]], 0.002, 0.10, 0.62);
  });
  def('release', 0.14, 3, { g: 0.3 }, function (A, o, t) {
    hiss(A, o, t, 'bandpass', [[0, 2200], [0.07, 5200]], 1.6, 0.003, 0.08, 0.5);
    osc(A, o, t, 'triangle', [[0, 520], [0.05, 860]], 0.002, 0.05, 0.22);
  });
  def('taut', 0.26, 3, { g: 0.45 }, function (A, o, t, r, i) {
    // a plucked cable
    fm(A, o, t, 118 + i * 9, 2.01, 3.2, 0.002, 0.22, 0.5);
    hiss(A, o, t, 'bandpass', 1900, 3, 0.002, 0.03, 0.3);
  });
  def('whiff', 0.24, 3, { g: 0.3 }, function (A, o, t) {
    hiss(A, o, t, 'bandpass', [[0, 900], [0.09, 1900], [0.2, 420]], 1.3, 0.05, 0.16, 0.7);
  });
  def('websho', 0.14, 3, { g: 0.5 }, function (A, o, t) {
    hiss(A, o, t, 'bandpass', [[0, 5200], [0.07, 1500]], 1.4, 0.002, 0.07, 0.6);
    osc(A, o, t, 'square', [[0, 980], [0.05, 380]], 0.002, 0.05, 0.16);
  });
  def('websplat', 0.2, 3, { g: 0.45 }, function (A, o, t) {
    hiss(A, o, t, 'lowpass', [[0, 3200], [0.12, 500]], 0.8, 0.002, 0.13, 0.6);
    osc(A, o, t, 'sine', [[0, 260], [0.08, 90]], 0.002, 0.09, 0.4);
  });
  def('stick', 0.42, 3, { g: 0.8, label: 'SPLAT' }, function (A, o, t, r, i) {
    // wet. two slaps and a stretch
    osc(A, o, t, 'sine', [[0, 230], [0.14, 48]], 0.002, 0.18, 0.75);
    hiss(A, o, t, 'lowpass', [[0, 4200], [0.1, 420]], 1.2, 0.002, 0.13, 0.7);
    hiss(A, o, t + 0.045, 'bandpass', [[0, 1500], [0.09, 380]], 3, 0.002, 0.11, 0.55);
    osc(A, o, t + 0.09, 'triangle', [[0, 180 + i * 20], [0.12, 420 + i * 30], [0.26, 240]], 0.02, 0.24, 0.16);
  });
  def('clank', 0.55, 3, { g: 0.62, label: 'CLANK' }, function (A, o, t, r, i) {
    // a saucepan
    [1, 1.52, 2.27, 3.36].forEach(function (k, n) {
      osc(A, o, t, 'square', 420 * k * (1 + i * 0.03), 0.001, 0.42 / (n + 1), 0.13 / (n + 1));
    });
    fm(A, o, t, 640 + i * 24, 1.41, 2.4, 0.001, 0.4, 0.34);
    hiss(A, o, t, 'highpass', 4200, 0.7, 0.001, 0.03, 0.5);
  });
  def('snap', 0.34, 3, { g: 0.8, label: 'RING SNAP' }, function (A, o, t) {
    hiss(A, o, t, 'highpass', 2600, 0.8, 0.001, 0.035, 0.9);
    osc(A, o, t, 'square', [[0, 1700], [0.05, 260]], 0.001, 0.06, 0.3);
    fm(A, o, t + 0.02, [[0, 330], [0.24, 120]], 2.7, 5, 0.002, 0.26, 0.4);
  });

  // ---- the body
  def('step', 0.09, 5, { g: 0.2, jit: 1.6, gap: 0.05 }, function (A, o, t, r, i) {
    osc(A, o, t, 'sine', [[0, 190 + i * 16], [0.04, 78]], 0.001, 0.045, 0.55);
    hiss(A, o, t, 'bandpass', 1500 + i * 260, 1.4, 0.001, 0.028, 0.5);
  });
  def('jump', 0.2, 3, { g: 0.34 }, function (A, o, t) {
    osc(A, o, t, 'triangle', [[0, 210], [0.11, 640]], 0.004, 0.11, 0.42);
    hiss(A, o, t, 'highpass', [[0, 1400], [0.1, 4200]], 0.7, 0.004, 0.08, 0.2);
  });
  def('land', 0.3, 4, { g: 0.7, jit: 1.2 }, function (A, o, t, r, i) {
    osc(A, o, t, 'sine', [[0, 170], [0.1, 42]], 0.001, 0.15, 0.85);
    hiss(A, o, t, 'lowpass', [[0, 1900], [0.12, 260]], 0.8, 0.002, 0.13, 0.55);
    hiss(A, o, t + 0.02, 'bandpass', 700 + i * 120, 2.2, 0.002, 0.07, 0.3);
  });
  def('scuff', 0.24, 3, { g: 0.22, gap: 0.12 }, function (A, o, t) {
    hiss(A, o, t, 'bandpass', [[0, 3100], [0.2, 1200]], 1.4, 0.006, 0.2, 0.55);
  });
  def('slide', 0.4, 2, { g: 0.14, gap: 0.3 }, function (A, o, t) {
    hiss(A, o, t, 'bandpass', [[0, 2600], [0.36, 1700]], 2.6, 0.05, 0.32, 0.6);
  });
  def('walljump', 0.26, 3, { g: 0.62, label: 'WALL KICK' }, function (A, o, t) {
    osc(A, o, t, 'sine', [[0, 260], [0.06, 80]], 0.001, 0.08, 0.7);
    hiss(A, o, t, 'bandpass', [[0, 3400], [0.07, 1200]], 1.3, 0.001, 0.07, 0.5);
    osc(A, o, t + 0.015, 'triangle', [[0, 260], [0.12, 980]], 0.004, 0.13, 0.36);
  });
  def('boost', 0.62, 2, { g: 0.92, label: 'LAUNCH PAD' }, function (A, o, t) {
    // a spring the size of a door
    var i, c = A.createOscillator(), l = A.createOscillator(), lg = A.createGain();
    curve(c.frequency, t, [[0, 120], [0.09, 420], [0.5, 210]]);
    c.type = 'triangle';
    curve(l.frequency, t, [[0, 34], [0.5, 15]]);
    curve(lg.gain, t, [[0, 150], [0.5, 12]]);
    l.connect(lg); lg.connect(c.frequency);
    c.connect(amp(A, o, t, 0.002, 0.52, 0.5));
    c.start(t); l.start(t); c.stop(t + 0.56); l.stop(t + 0.56);
    osc(A, o, t, 'sine', [[0, 150], [0.18, 44]], 0.002, 0.2, 0.9);
    hiss(A, o, t, 'highpass', [[0, 700], [0.3, 5200]], 0.7, 0.01, 0.3, 0.3);
    for (i = 0; i < 3; i++) osc(A, o, t + i * 0.035, 'square', 392 * Math.pow(1.335, i), 0.002, 0.05, 0.08);
  });
  def('hurt', 0.34, 3, { g: 0.78 }, function (A, o, t) {
    var x = drive(A, o, 3);
    osc(A, x, t, 'square', [[0, 260], [0.2, 70]], 0.002, 0.2, 0.32);
    hiss(A, o, t, 'lowpass', [[0, 2400], [0.16, 300]], 0.8, 0.001, 0.16, 0.6);
  });
  def('die', 0.62, 3, { g: 1.0, jit: 0.4, label: 'DEATH' }, function (A, o, t, r, i) {
    // a crunch, then the arcade cabinet giving up
    var x = drive(A, o, 4);
    hiss(A, x, t, 'lowpass', [[0, 5200], [0.22, 220]], 1, 0.001, 0.26, 0.7);
    osc(A, o, t, 'sine', [[0, 210], [0.2, 32]], 0.001, 0.3, 0.95);
    for (var k = 0; k < 5; k++) {
      osc(A, o, t + 0.05 + k * 0.055, 'square', (520 - i * 30) * Math.pow(0.77, k), 0.002, 0.05, 0.15);
    }
  });
  def('respawn', 0.34, 2, { g: 0.34 }, function (A, o, t) {
    hiss(A, o, t, 'bandpass', [[0, 400], [0.26, 4800]], 1.6, 0.18, 0.09, 0.6);
    osc(A, o, t + 0.12, 'triangle', [[0, 330], [0.12, 880]], 0.01, 0.13, 0.3);
  });

  // ---- the city
  def('shoot', 0.22, 3, { g: 0.4 }, function (A, o, t) {
    osc(A, o, t, 'square', [[0, 620], [0.12, 130]], 0.002, 0.12, 0.26);
    hiss(A, o, t, 'bandpass', [[0, 2400], [0.1, 500]], 1.2, 0.001, 0.09, 0.5);
  });
  def('telegraph', 0.5, 1, { g: 0.2, jit: 0 }, function (A, o, t) {
    // rising ticks that crowd together: you hear how long you have left
    for (var i = 0, u = 0; i < 9; i++) {
      osc(A, o, t + u, 'square', 620 + i * 95, 0.001, 0.03, 0.2);
      u += 0.085 * Math.pow(0.84, i);
    }
  });
  def('spark', 0.12, 3, { g: 0.28 }, function (A, o, t) {
    hiss(A, o, t, 'highpass', 3600, 0.9, 0.001, 0.06, 0.6);
    osc(A, o, t, 'square', [[0, 1500], [0.03, 500]], 0.001, 0.03, 0.12);
  });

  // ---- rewards
  def('ping', 0.6, 1, { g: 0.34, jit: 0, gap: 0.02 }, function (A, o, t) {
    // A5. Tuned at play time to whatever chord the music is on
    fm(A, o, t, 880, 3, 1.1, 0.002, 0.5, 0.42);
    osc(A, o, t, 'sine', 1760, 0.002, 0.25, 0.12);
  });
  def('goal', 1.5, 1, { g: 1.0, jit: 0, label: 'THE DOOR' }, function (A, o, t) {
    osc(A, o, t, 'sine', [[0, 190], [0.3, 38]], 0.002, 0.5, 0.95);
    hiss(A, o, t, 'highpass', [[0, 5200], [0.9, 2200]], 0.6, 0.002, 1.0, 0.32);
    [0, 4, 7, 12, 16, 19].forEach(function (s, i) {
      var f = 523.25 * Math.pow(2, s / 12);
      osc(A, o, t + i * 0.045, 'sawtooth', f, 0.006, 0.9 - i * 0.05, 0.07);
      fm(A, o, t + i * 0.045, f, 2, 1.2, 0.003, 0.8, 0.12);
    });
  });
  def('best', 1.1, 1, { g: 0.42, jit: 0, label: 'NEW BEST' }, function (A, o, t) {
    [[0, 0], [0.09, 4], [0.18, 7], [0.27, 12], [0.45, 7], [0.54, 12]].forEach(function (n, i) {
      var f = 659.25 * Math.pow(2, n[1] / 12), l = i === 5 ? 0.45 : 0.09;
      osc(A, o, t + n[0], 'square', f, 0.003, l, 0.14);
      osc(A, o, t + n[0], 'triangle', f * 2, 0.003, l, 0.12);
    });
  });
  def('stamp', 0.4, 2, { g: 0.9, jit: 0.3, label: 'MEDAL STAMP' }, function (A, o, t) {
    osc(A, o, t, 'sine', [[0, 160], [0.12, 40]], 0.001, 0.22, 1);
    hiss(A, o, t, 'lowpass', [[0, 3600], [0.1, 300]], 0.9, 0.001, 0.12, 0.8);
    fm(A, o, t + 0.01, 1200, 1.5, 2, 0.001, 0.3, 0.16);
  });
  def('count', 0.05, 2, { g: 0.12, gap: 0.02 }, function (A, o, t) {
    osc(A, o, t, 'square', 1250, 0.001, 0.025, 0.35);
  });
  def('slowin', 0.5, 1, { g: 0.5, jit: 0, label: 'SLOW-MO' }, function (A, o, t) {
    osc(A, o, t, 'sine', [[0, 620], [0.4, 90]], 0.01, 0.42, 0.6);
    hiss(A, o, t, 'lowpass', [[0, 3000], [0.4, 200]], 1, 0.01, 0.4, 0.4);
  });
  def('slowout', 0.34, 1, { g: 0.4, jit: 0 }, function (A, o, t) {
    osc(A, o, t, 'sine', [[0, 110], [0.24, 720]], 0.03, 0.24, 0.5);
    hiss(A, o, t, 'bandpass', [[0, 300], [0.26, 4200]], 1, 0.12, 0.14, 0.4);
  });

  // ---- menus
  def('ui', 0.08, 3, { g: 0.26, on: 'ui', jit: 0.3 }, function (A, o, t) {
    osc(A, o, t, 'square', [[0, 620], [0.03, 930]], 0.001, 0.035, 0.22);
    osc(A, o, t, 'sine', [[0, 240], [0.03, 120]], 0.001, 0.04, 0.4);
  });
  def('hover', 0.04, 3, { g: 0.07, on: 'ui', jit: 0.6 }, function (A, o, t) {
    osc(A, o, t, 'triangle', 1050, 0.001, 0.022, 0.5);
  });
  def('back', 0.1, 2, { g: 0.2, on: 'ui', jit: 0.3 }, function (A, o, t) {
    osc(A, o, t, 'square', [[0, 700], [0.05, 380]], 0.001, 0.05, 0.22);
  });
  def('denied', 0.2, 1, { g: 0.26, on: 'ui', jit: 0 }, function (A, o, t) {
    osc(A, o, t, 'square', 190, 0.002, 0.06, 0.3);
    osc(A, o, t + 0.09, 'square', 160, 0.002, 0.08, 0.3);
  });

  /* ---- mouth noises ----------------------------------------------------- */
  function vo(label, g, gap) { return { on: 'voice', jit: 1.4, gap: gap || 0.5, g: g, label: label }; }

  def('v_thwip', 0.3, 3, vo('"thwip!"', 0.5, 0.9), function (A, o, t, r, i) {
    hiss(A, o, t, 'highpass', 4600, 0.6, 0.012, 0.05, 0.22);                     // th
    mouth(A, o, t + 0.045, { d: 0.12, g: 0.55, f: [[0, 230], [0.1, 390 + i * 40]],
      v: [[0, 'u'], [0.05, 'i'], [0.12, 'i']] });                                // wi
    hiss(A, o, t + 0.18, 'bandpass', 1100, 1.2, 0.001, 0.025, 0.6);              // p
  });
  def('v_yoink', 0.42, 3, vo('"yoink!"', 0.72), function (A, o, t, r, i) {
    mouth(A, o, t, { d: 0.25, g: 0.6, f: [[0, 300 + i * 30], [0.08, 210], [0.24, 440 + i * 40]],
      v: [[0, 'i'], [0.05, 'o'], [0.13, 'o'], [0.2, 'i'], [0.25, 'm']] });
    hiss(A, o, t + 0.28, 'bandpass', 2100, 1.6, 0.001, 0.035, 0.6);              // k
  });
  def('v_bonk', 0.36, 3, vo('"bonk"', 0.72), function (A, o, t, r, i) {
    osc(A, o, t, 'sine', [[0, 150], [0.03, 80]], 0.001, 0.03, 0.6);              // b
    mouth(A, o, t + 0.015, { d: 0.17, g: 0.7, f: [[0, 260 - i * 20], [0.16, 175]],
      v: [[0, 'o'], [0.1, 'o'], [0.17, 'm']] });
    hiss(A, o, t + 0.21, 'bandpass', 1700, 1.6, 0.001, 0.03, 0.6);
  });
  def('v_oof', 0.34, 3, vo('"oof"', 0.7), function (A, o, t, r, i) {
    mouth(A, o, t, { d: 0.15, g: 0.75, f: [[0, 250 + i * 25], [0.14, 130]], v: [[0, 'u'], [0.15, 'u']] });
    hiss(A, o, t + 0.13, 'bandpass', 2600, 0.7, 0.02, 0.13, 0.18);               // f
  });
  def('v_wah', 0.72, 3, vo('"waaah"', 0.66), function (A, o, t, r, i) {
    // somebody falling off something, in a hurry
    mouth(A, o, t, { d: 0.6, g: 0.6, f: [[0, 480 + i * 50], [0.1, 620 + i * 50], [0.58, 130]],
      v: [[0, 'u'], [0.08, 'a'], [0.4, 'a'], [0.6, 'o']], vib: [11, 22] });
  });
  def('v_whee', 0.85, 2, vo('"wheee!"', 0.56, 2.5), function (A, o, t, r, i) {
    mouth(A, o, t, { d: 0.72, g: 0.5, f: [[0, 330], [0.18, 720 + i * 80], [0.7, 540]],
      v: [[0, 'u'], [0.12, 'i'], [0.72, 'i']], vib: [7, 26], size: 1.3 });
  });
  def('v_hup', 0.16, 4, vo('"hup"', 0.34, 1.1), function (A, o, t, r, i) {
    hiss(A, o, t, 'bandpass', 1500, 0.8, 0.01, 0.03, 0.18);
    mouth(A, o, t + 0.02, { d: 0.08, g: 0.6, f: [[0, 250 + i * 26], [0.08, 340 + i * 26]], v: [[0, '0'], [0.08, '0']] });
  });
  def('v_woo', 0.95, 2, vo('"wooo!"', 0.7, 2), function (A, o, t, r, i) {
    mouth(A, o, t, { d: 0.8, g: 0.65, f: [[0, 260], [0.2, 620 + i * 60], [0.5, 660 + i * 60], [0.8, 380]],
      v: [[0, 'u'], [0.3, 'o'], [0.8, 'u']], vib: [6, 16] });
  });
  def('v_eep', 0.18, 4, vo('"eep!"', 0.42, 0.25), function (A, o, t, r, i) {
    mouth(A, o, t, { d: 0.11, g: 0.5, f: [[0, 620 + i * 60], [0.1, 980 + i * 60]], v: [[0, 'i'], [0.11, 'i']], size: 1.5 });
  });
  def('v_mmph', 0.42, 3, vo('"mmph!"', 0.5, 0.3), function (A, o, t, r, i) {
    // a grunt with a face full of web
    var lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(o);
    mouth(A, lp, t, { d: 0.32, g: 1.1, f: [[0, 190 + i * 20], [0.08, 280 + i * 20], [0.18, 200], [0.32, 240]],
      v: [[0, 'm'], [0.32, 'm']], vib: [16, 14] });
  });
  def('v_ooh', 0.6, 2, vo('"oooh"', 0.6, 1), function (A, o, t, r, i) {
    mouth(A, o, t, { d: 0.5, g: 0.6, f: [[0, 210], [0.2, 330 + i * 30], [0.5, 230]], v: [[0, 'o'], [0.5, 'u']], vib: [5, 8] });
  });
  def('v_uhoh', 0.5, 2, vo('"uh oh"', 0.62, 3), function (A, o, t, r, i) {
    mouth(A, o, t, { d: 0.11, g: 0.6, f: [[0, 340 + i * 20], [0.1, 330 + i * 20]], v: [[0, '0'], [0.11, '0']] });
    mouth(A, o, t + 0.19, { d: 0.22, g: 0.6, f: [[0, 260 + i * 20], [0.2, 225]], v: [[0, 'o'], [0.22, 'u']] });
  });

  /* ---- instruments ------------------------------------------------------
   * js/music.js plays these like a sampler: one note is baked at A and pitched
   * with playbackRate, so a bar of music is a handful of buffer sources. */
  function ins(g) { return { jit: 0, gap: 0, on: 'music', g: g }; }
  def('m_kick', 0.32, 1, ins(1), function (A, o, t) {
    osc(A, o, t, 'sine', [[0, 190], [0.05, 62], [0.26, 42]], 0.001, 0.27, 1);
    hiss(A, o, t, 'highpass', 2400, 0.7, 0.001, 0.008, 0.5);
  });
  def('m_snare', 0.26, 2, ins(0.85), function (A, o, t, r, i) {
    hiss(A, o, t, 'highpass', 1500 + i * 300, 0.7, 0.001, 0.17, 0.62);
    osc(A, o, t, 'triangle', [[0, 260], [0.06, 175]], 0.001, 0.11, 0.6);
  });
  def('m_clap', 0.28, 1, ins(0.5), function (A, o, t) {
    [0, 0.011, 0.023].forEach(function (u) { hiss(A, o, t + u, 'bandpass', 1300, 1.3, 0.001, 0.02, 0.8); });
    hiss(A, o, t + 0.034, 'bandpass', 1400, 1.1, 0.001, 0.19, 0.7);
  });
  def('m_hat', 0.07, 2, ins(0.5), function (A, o, t, r, i) {
    hiss(A, o, t, 'highpass', 8200 + i * 900, 0.8, 0.001, 0.036, 0.55);
  });
  def('m_open', 0.32, 1, ins(0.5), function (A, o, t) {
    hiss(A, o, t, 'highpass', 7200, 0.8, 0.001, 0.26, 0.45);
  });
  def('m_ride', 0.45, 1, ins(0.34), function (A, o, t) {
    [1, 1.342, 1.79, 2.41].forEach(function (k) { osc(A, o, t, 'square', 3300 * k, 0.001, 0.34, 0.035); });
    hiss(A, o, t, 'highpass', 9000, 0.7, 0.001, 0.12, 0.2);
  });
  def('m_crash', 1.5, 1, ins(0.62), function (A, o, t) {
    hiss(A, o, t, 'highpass', [[0, 3600], [1.3, 6200]], 0.6, 0.002, 1.4, 0.55);
  });
  def('m_rise', 1.4, 1, ins(0.4), function (A, o, t) {
    hiss(A, o, t, 'bandpass', [[0, 500], [1.36, 9000]], 1.4, 1.3, 0.05, 0.6);
  });
  def('m_bass', 0.62, 1, ins(0.9), function (A, o, t) {                                 // A1
    var f = A.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5;
    curve(f.frequency, t, [[0, 1500], [0.16, 420], [0.6, 190]]);
    f.connect(drive(A, o, 1.7));
    osc(A, f, t, 'sawtooth', 55, 0.004, 0.55, 0.62);
    osc(A, o, t, 'sine', 55, 0.004, 0.55, 0.5);
  });
  def('m_reese', 0.9, 1, ins(0.85), function (A, o, t) {                                 // A1
    var f = A.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 3;
    curve(f.frequency, t, [[0, 420], [0.25, 1150], [0.85, 300]]);
    f.connect(drive(A, o, 2.6));
    [0.992, 1, 1.009].forEach(function (k) { osc(A, f, t, 'sawtooth', 55 * k, 0.006, 0.84, 0.32); });
    osc(A, o, t, 'sine', 55, 0.006, 0.84, 0.42);
  });
  def('m_pluck', 0.34, 1, ins(0.55), function (A, o, t) {                                // A4
    var f = A.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 4;
    curve(f.frequency, t, [[0, 5200], [0.2, 700]]);
    f.connect(o);
    osc(A, f, t, 'square', 440, 0.002, 0.28, 0.24);
    osc(A, f, t, 'sawtooth', 441.5, 0.002, 0.28, 0.2);
  });
  def('m_lead', 1.1, 1, ins(0.5), function (A, o, t) {                                  // A4
    var f = A.createBiquadFilter(), l = A.createOscillator(), lg = A.createGain();
    f.type = 'lowpass'; f.Q.value = 1.5; f.frequency.value = 3400; f.connect(o);
    l.frequency.value = 5.6;
    curve(lg.gain, t, [[0, 0.01], [0.2, 0.4], [0.5, 5]]);
    l.connect(lg); l.start(t); l.stop(t + 1.1);
    [[438, 'square', 0.17], [440, 'sawtooth', 0.2], [442.4, 'sawtooth', 0.17]].forEach(function (v) {
      lg.connect(osc(A, f, t, v[1], v[0], 0.008, 1.0, v[2]).frequency);
    });
  });
  def('m_keys', 1.7, 1, ins(0.45), function (A, o, t) {                                  // A4
    fm(A, o, t, 440, 1, 1.5, 0.004, 1.6, 0.34);
    fm(A, o, t, 440, 14, 0.12, 0.002, 0.12, 0.1);
  });
  def('m_pad', 4.6, 1, ins(0.42), function (A, o, t) {                                   // A3
    var f = A.createBiquadFilter(), g = A.createGain();
    f.type = 'lowpass'; f.Q.value = 0.8;
    curve(f.frequency, t, [[0, 500], [2, 1500], [4.4, 600]]);
    curve(g.gain, t, [[0, 0.0001], [0.5, 0.16], [3.6, 0.13], [4.5, 0.0001]]);
    f.connect(g); g.connect(o);
    [218.9, 220, 221.3, 440.8].forEach(function (hz, k) {
      var s = A.createOscillator(), sg = A.createGain();
      s.type = 'sawtooth'; s.frequency.value = hz; sg.gain.value = k === 3 ? 0.35 : 0.8;
      s.connect(sg); sg.connect(f); s.start(t); s.stop(t + 4.55);
    });
  });

  /* ---- baking -----------------------------------------------------------
   * An OfflineAudioContext needs no user gesture, so the bank is rendered
   * while the player is still reading the menu and is ready before the first
   * click that is allowed to make noise.
   *
   * One tiny context per take, not one long render for the lot. A node in an
   * offline graph is processed for the whole length of the render whether or
   * not it is sounding, so putting 120 takes end to end in one context cost
   * nodes x total length: 34 seconds. Each take alone costs nodes x its own
   * length, and the same bank is done in a fraction of one.
   *
   * Every take is normalised as it lands, so the `g` on a slot is a fader and
   * means the same thing on every sound, including one you recorded yourself. */
  function bakeTake(OAC, name, i) {
    var s = BANK[name], A = new OAC(1, Math.ceil(s.d * BAKE_RATE), BAKE_RATE);
    s.fn(A, A.destination, 0.001, M.rng(i + 11), i);
    return A.startRendering().then(function (buf) {
      var d = buf.getChannelData(0), n = d.length, peak = 0, k;
      for (k = 0; k < n; k++) { var a = d[k] < 0 ? -d[k] : d[k]; if (a > peak) peak = a; }
      var gain = peak > 0 ? 0.9 / peak : 1, fade = Math.min(n, 320);
      for (k = 0; k < n; k++) d[k] *= gain;
      for (k = 0; k < fade; k++) d[n - 1 - k] *= k / fade;
      takes[name][i] = buf;
    });
  }

  function bake() {
    if (baking) return baking;
    var OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    if (!OAC) return (baking = Promise.resolve(false));
    var jobs = [], rank = { ui: 0, sfx: 1, music: 2, voice: 3 };
    ORDER.forEach(function (name) {
      takes[name] = [];
      for (var i = 0; i < BANK[name].v; i++) jobs.push([name, i]);
    });
    jobs.sort(function (a, b) { return rank[BANK[a[0]].on] - rank[BANK[b[0]].on]; });
    // between frames, so that starting to play early never costs one
    function spare() {
      return new Promise(function (go) {
        if (global.requestIdleCallback) global.requestIdleCallback(go, { timeout: 120 });
        else setTimeout(go, 0);
      });
    }
    function lane() {
      var j = jobs.shift();
      if (!j) return Promise.resolve();
      return bakeTake(OAC, j[0], j[1]).catch(function () { }).then(spare).then(lane);
    }
    // three at a time: enough to overlap the renders, few enough to stay polite
    baking = Promise.all([lane(), lane(), lane()]).then(function () {
      baked = true;
      return true;
    });
    return baking;
  }

  /* ---- the desk --------------------------------------------------------- */
  function gainNode(v, to) {
    var g = ctx.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  }

  /* Opening the speakers can hold up the whole page, sometimes for over a
   * second, so the desk is built before the first click: without a device,
   * which is instant, then given the speakers in the background. A browser
   * that can't do that looks for the device first, which makes opening it
   * quicker. `started` stays false until the click, so nothing plays before
   * it. Don't suspend() the early one: it can stay silent. */
  function ahead() {
    var AC = global.AudioContext || global.webkitAudioContext, nav = global.navigator && global.navigator.mediaDevices;
    if (!AC) return;
    if (AC.prototype.setSinkId) { setTimeout(function () { desk(true); }, 30); return; }
    (nav && nav.enumerateDevices ? nav.enumerateDevices() : Promise.resolve()).catch(function () { }).then(function () { desk(false); });
  }

  function desk(free) {
    if (ctx) return true;
    var AC = global.AudioContext || global.webkitAudioContext, how = { latencyHint: 'interactive' };
    if (!AC) return false;
    if (free) how.sinkId = { type: 'none' };
    try { ctx = new AC(how); } catch (e) { return false; }
    if (free) ctx.setSinkId('').catch(function () { });

    // a brick wall at the end, so ten things at once is loud and never crackly
    var lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -9; lim.ratio.value = 14; lim.knee.value = 6;
    lim.attack.value = 0.002; lim.release.value = 0.14;
    bus.master = gainNode(muted ? 0 : vol.master, ctx.destination);
    lim.connect(bus.master);
    bus.limit = lim;

    // slow-mo closes this over the world. Menus and music have their own paths
    bus.tone = ctx.createBiquadFilter();
    bus.tone.type = 'lowpass'; bus.tone.frequency.value = 18000; bus.tone.Q.value = 0.5;
    bus.tone.connect(lim);

    bus.sfx = gainNode(vol.sfx, bus.tone);
    bus.voice = gainNode(vol.voice, bus.tone);
    bus.ui = gainNode(vol.sfx, lim);
    bus.duck = gainNode(1, lim);
    bus.music = gainNode(vol.music, bus.duck);

    // a short slap off the buildings
    var ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.55), ctx.sampleRate), c, i, d, n;
    for (c = 0; c < 2; c++) {
      d = ir.getChannelData(c); n = d.length;
      var r = M.rng(41 + c);
      for (i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    var verb = ctx.createConvolver();
    verb.buffer = ir;
    bus.send = gainNode(0.11, verb);
    verb.connect(lim);
    bus.sfx.connect(bus.send);
    bus.voice.connect(bus.send);

    // wind, driven by speed
    var w = ctx.createBufferSource();
    w.buffer = noiseOf(ctx); w.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 500; windFilter.Q.value = 0.9;
    windGain = gainNode(0, bus.sfx);
    w.connect(windFilter); windFilter.connect(windGain);
    w.start();
    return true;
  }

  function init() {
    if (started) return true;
    if (!desk(false)) return false;
    bus.master.gain.value = muted ? 0 : vol.master;
    started = true;
    if (T.Settings) T.Settings.pushVolumes();
    bake();
    loadDubs();
    if (T.Music) T.Music.attach(ctx, bus.music);
    return true;
  }

  /* ---- playing ----------------------------------------------------------
   * `o` may carry: x, y (world position, for pan and falloff), semi (pitch in
   * semitones), g (gain), at (seconds from now). */
  function start(buf, off, dur, to, g, rate, pan, when) {
    var s = ctx.createBufferSource(), v = gainNode(g);
    s.buffer = buf;
    s.playbackRate.value = rate;
    s.connect(v);
    if (Math.abs(pan) > 0.04 && ctx.createStereoPanner) {
      var p = ctx.createStereoPanner();
      p.pan.value = pan;
      v.connect(p); p.connect(to);
    } else v.connect(to);
    live++;
    s.onended = function () { live--; v.disconnect(); };
    s.start(when, off, dur);
    return s;
  }

  function play(name, o) {
    if (!started || muted) return;
    var s = BANK[name];
    if (!s) return;
    var now = ctx.currentTime, when = now + ((o && o.at) || 0);
    if (when - (lastAt[name] || -9) < s.gap) return;
    if (live > MAX_VOICES && s.on !== 'ui') return;
    lastAt[name] = when;

    var g = s.g * (o && o.g != null ? o.g : 1), pan = 0;
    if (o && o.x != null) {
      /* Off to the side is panned, off the screen fades. Without this a shooter
       * two rooftops away ticks in your ear as if it were on your shoulder. */
      var dx = (o.x - ear.x) / ear.hw, dy = ((o.y == null ? ear.y : o.y) - ear.y) / ear.hw;
      pan = M.clamp(dx * 0.7, -0.8, 0.8);
      var far = Math.max(0, Math.sqrt(dx * dx + dy * dy) - 0.9);
      g *= 1 / (1 + far * far * 6);
      if (g < 0.02) return;
    }
    var semi = ((o && o.semi) || 0) + (Math.random() * 2 - 1) * s.jit;
    var rate = Math.pow(2, semi / 12) * (s.on === 'ui' ? 1 : 1 - slow * 0.3);
    var to = bus[s.on] || bus.sfx;
    try {
      if (dubs[name]) {
        start(dubs[name], 0, dubs[name].duration, to, g * 1.1, rate, pan, when);
        return;
      }
      var v = takes[name], k = 0;
      if (v && v.length === s.v && v[0]) {
        if (v.length > 1) {
          k = Math.floor(Math.random() * (v.length - 1));
          if (k >= (lastVar[name] | 0)) k++;            // never the same take twice
          k %= v.length;
          lastVar[name] = k;
        }
        start(v[k] || v[0], 0, s.d, to, g, rate, pan, when);
      } else {
        // the bank is still rendering: run the recipe live, just this once
        s.fn(ctx, gainNode(g, to), when, Math.random, 0);
      }
    } catch (e) { /* never let audio kill a frame */ }
  }

  function setVolumes(v) {
    ['master', 'music', 'sfx', 'voice'].forEach(function (k) {
      if (v[k] != null) vol[k] = M.clamp(v[k], 0, 1.6);
    });
    if (!started) return;
    var t = ctx.currentTime;
    bus.master.gain.setTargetAtTime(muted ? 0 : vol.master, t, 0.02);
    bus.music.gain.setTargetAtTime(vol.music, t, 0.02);
    bus.sfx.gain.setTargetAtTime(vol.sfx, t, 0.02);
    bus.ui.gain.setTargetAtTime(vol.sfx, t, 0.02);
    bus.voice.gain.setTargetAtTime(vol.voice, t, 0.02);
  }

  /* ---- dubbing ----------------------------------------------------------
   * Record a mouth noise over any slot. Kept in IndexedDB as raw samples and
   * never leaves the machine. */
  function idb(mode, fn) {
    return new Promise(function (ok, no) {
      if (!global.indexedDB) return no(new Error('no storage'));
      var q = global.indexedDB.open('thwip-dubs', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('dubs'); };
      q.onerror = function () { no(q.error); };
      q.onsuccess = function () {
        var tx = q.result.transaction('dubs', mode), r = fn(tx.objectStore('dubs'));
        tx.oncomplete = function () { ok(r && r.result); q.result.close(); };
        tx.onerror = function () { no(tx.error); q.result.close(); };
      };
    });
  }

  function toBuffer(rec) {
    var b = ctx.createBuffer(1, rec.pcm.length, rec.rate);
    b.getChannelData(0).set(rec.pcm);
    return b;
  }

  function loadDubs() {
    idb('readonly', function (st) {
      st.openCursor().onsuccess = function (e) {
        var c = e.target.result;
        if (!c) return;
        if (BANK[c.key]) { try { dubs[c.key] = toBuffer(c.value); } catch (x) { /* skip */ } }
        c.continue();
      };
    }).catch(function () { /* private mode: dubs just do not persist */ });
  }

  /* Trim the silence off both ends and bring it up to level: nobody hits
   * record and makes a noise at the same instant, or at the same loudness. */
  function tidy(buf) {
    var d = buf.getChannelData(0), n = d.length, peak = 0, i, a = 0, b = n - 1;
    for (i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak < 0.01) return null;
    while (a < n && Math.abs(d[a]) < peak * 0.08) a++;
    while (b > a && Math.abs(d[b]) < peak * 0.05) b--;
    a = Math.max(0, a - Math.floor(buf.sampleRate * 0.004));
    b = Math.min(n, b + Math.floor(buf.sampleRate * 0.03));
    var out = d.slice(a, Math.min(b, a + buf.sampleRate * 2));
    var fade = Math.min(out.length, Math.floor(buf.sampleRate * 0.02));
    for (i = 0; i < out.length; i++) out[i] *= 0.9 / peak;
    for (i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
    return { rate: buf.sampleRate, pcm: out };
  }

  function record(name, seconds) {
    var md = global.navigator && global.navigator.mediaDevices;
    if (!md || !md.getUserMedia || !global.MediaRecorder) {
      return Promise.reject(new Error('NO MICROPHONE HERE'));
    }
    if (!init()) return Promise.reject(new Error('NO AUDIO HERE'));
    /* Raw. Call-quality processing is built to remove exactly the noises this
     * is for: a "pfft" is what noise suppression thinks noise is. */
    return md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (stream) {
      return new Promise(function (ok, no) {
        var rec = new global.MediaRecorder(stream), bits = [];
        rec.ondataavailable = function (e) { bits.push(e.data); };
        rec.onerror = no;
        rec.onstop = function () {
          stream.getTracks().forEach(function (tr) { tr.stop(); });
          new Blob(bits).arrayBuffer().then(function (ab) { return ctx.decodeAudioData(ab); })
            .then(function (buf) {
              var got = tidy(buf);
              if (!got) throw new Error('HEARD NOTHING');
              dubs[name] = toBuffer(got);
              idb('readwrite', function (st) { return st.put(got, name); }).catch(function () {});
              ok(got.pcm.length / got.rate);
            }).catch(no);
        };
        rec.start();
        setTimeout(function () { if (rec.state !== 'inactive') rec.stop(); }, (seconds || 1.4) * 1000);
      });
    });
  }

  T.Audio = {
    ready: function () { return started; },
    init: init,
    ahead: ahead,
    bake: bake,
    resume: function () {
      if (!init()) return;
      if (ctx.state === 'suspended') ctx.resume();
    },
    suspend: function () { if (started && ctx.state === 'running') ctx.suspend(); },
    play: play,
    /* Where the camera is and how wide it sees. Set once a frame. */
    listen: function (x, y, halfWidth) { ear.x = x; ear.y = y; ear.hw = halfWidth || 600; },
    setVolumes: setVolumes,

    /* Wind rises with speed. Called every frame, so a change too small to hear
     * schedules nothing. */
    setSpeed: function (s) {
      if (!started) return;
      var g = M.clamp(s, 0, 1);
      if (Math.abs(g - lastSpeed) < 0.01) return;
      lastSpeed = g;
      windGain.gain.setTargetAtTime(g * g * 0.30, ctx.currentTime, 0.08);
      windFilter.frequency.setTargetAtTime(380 + g * 1500, ctx.currentTime, 0.1);
    },
    setSlowmo: function (v) {
      v = M.clamp(v, 0, 1);
      slow = v;
      if (!started || Math.abs(v - lastSlow) < 0.01) return;
      lastSlow = v;
      bus.tone.frequency.setTargetAtTime(18000 * Math.pow(0.055, v), ctx.currentTime, 0.05);
      if (T.Music) T.Music.setSlow(v);
    },
    /* Push the music out of the way for a moment. */
    duck: function (depth, secs) {
      if (!started) return;
      var t = ctx.currentTime, p = bus.duck.gain;
      p.cancelScheduledValues(t);
      p.setTargetAtTime(1 - depth, t, 0.012);
      p.setTargetAtTime(1, t + (secs || 0.2), 0.16);
    },
    toggleMute: function () {
      muted = !muted;
      if (started) bus.master.gain.setTargetAtTime(muted ? 0 : vol.master, ctx.currentTime, 0.02);
      return muted;
    },
    isMuted: function () { return muted; },

    // for the sound lab, the sequencer and the tests
    bank: BANK, order: ORDER,
    baked: function () { return baked; },
    take: function (name, i) { return takes[name] && takes[name][i || 0]; },
    context: function () { return ctx; },
    tap: function (node) { if (started) bus.master.connect(node); },    // hear what the player hears
    record: record,
    isDubbed: function (name) { return !!dubs[name]; },
    undub: function (name) {
      delete dubs[name];
      idb('readwrite', function (st) { return st.delete(name); }).catch(function () {});
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/music.js */
/* music.js: the score. Four tracks, no files, and it is listening to you.
 *
 * A small step sequencer playing the instruments baked by js/audio.js. Each
 * track is split into stems (pad, bass, hats, drums, arp, lead) and one number
 * decides which of them you can hear: INTENSITY, which main.js feeds from how
 * fast you are going and how long you have kept the chain alive. Stand still
 * and it thins out to a pad and a bass line. Get moving and it builds itself
 * around you. Nothing is triggered or crossfaded; the band is always playing
 * and you are the one riding the faders.
 *
 * Three things it does that a looping file could not:
 *
 *   it never restarts   dying in FAST does not stop the music. The retry lands
 *                       back in the same bar, so thirty deaths are one song.
 *   it bends            slow-mo drags the tempo and the pitch down together,
 *                       like a thumb on the record.
 *   it climbs           in a tower the whole track rises a key with every
 *                       fifth of the building. Fall, and it comes down too. */
(function (global) {
  'use strict';
  var T = global.THWIP, M = T.M;

  /* ---- the tracks -------------------------------------------------------
   * Notes are MIDI numbers. Drum rows are sixteen steps: X hard, x normal,
   * o ghost. A row that is an array is one string per bar, cycled.
   * Lead bars are [step, note, length in steps]. */
  var TRACKS = {
    menu: {
      name: 'ROOFTOP, 4AM', bpm: 84, swing: 0.24, floor: 0.55,
      chords: [[41, [56, 60, 63, 67]], [41, [56, 60, 63, 67]], [37, [53, 56, 60, 65]], [37, [53, 56, 60, 65]],
        [32, [56, 60, 63, 67]], [32, [56, 60, 63, 67]], [39, [55, 58, 63, 65]], [39, [55, 58, 60, 63]]],
      bass: ['x.....x...x.....', 'x.....x.......x.'], bassKind: 'm_bass',
      kick: ['x.......o.x.....', 'x.........x...o.'], snare: ['....x.......x...', '....x.......x..o'],
      clap: null, hat: ['x.xox.x.x.xox.xo'], open: null, ride: null,
      keys: ['x.....o....o....', 'x.......o.......'], arp: null,
      lead: [[], [[8, 72, 2], [10, 75, 2], [12, 77, 4]], [], [[4, 75, 2], [6, 72, 2], [8, 68, 6]],
        [], [[8, 75, 2], [10, 77, 2], [12, 80, 4]], [[4, 79, 3], [7, 77, 3], [10, 75, 6]], []],
      leadKind: 'm_keys',
      mix: { pad: 0.55, bass: 0.6, drums: 0.42, hats: 0.24, keys: 0.36, arp: 0, lead: 0.34 }
    },

    classic: {
      name: 'SKYLINE', bpm: 124, swing: 0, floor: 0.12,
      chords: [[33, [57, 60, 64, 67]], [33, [57, 60, 64, 67]], [29, [53, 57, 60, 64]], [29, [53, 57, 60, 64]],
        [38, [53, 57, 60, 62]], [38, [53, 57, 60, 62]], [31, [55, 59, 62, 67]], [31, [55, 59, 62, 67]]],
      bass: ['x.^.x.^.x.^.x.^.'], bassKind: 'm_bass',
      kick: ['X...X...X...X...'], snare: null, clap: ['....x.......x...', '....x.......x..o'],
      hat: ['x.o.x.o.x.o.x.oo'], open: ['..x...x...x...x.'], ride: null,
      keys: null, arp: [0, 1, 2, 3, 2, 1, 2, 3], arpEvery: 1,
      lead: [[[0, 72, 6], [6, 71, 2], [8, 69, 6], [14, 71, 2]], [[0, 72, 4], [4, 76, 4], [8, 74, 8]],
        [[0, 72, 6], [6, 71, 2], [8, 69, 6], [14, 67, 2]], [[0, 69, 12]],
        [[0, 77, 6], [6, 76, 2], [8, 74, 6], [14, 72, 2]], [[0, 74, 4], [4, 72, 4], [8, 69, 8]],
        [[0, 71, 6], [6, 72, 2], [8, 74, 6], [14, 76, 2]], [[0, 79, 4], [4, 77, 4], [8, 74, 4], [12, 71, 4]]],
      leadB: [[[0, 81, 2], [2, 79, 2], [4, 76, 4], [10, 76, 2], [12, 79, 4]], [[0, 81, 6], [8, 84, 4], [12, 83, 4]],
        [[0, 81, 2], [2, 79, 2], [4, 77, 4], [10, 76, 2], [12, 77, 4]], [[0, 76, 8], [10, 72, 2], [12, 74, 4]],
        [[0, 77, 4], [4, 76, 4], [8, 74, 4], [12, 77, 4]], [[0, 81, 12]],
        [[0, 79, 4], [4, 77, 4], [8, 74, 4], [12, 71, 4]], [[0, 74, 6], [6, 76, 2], [8, 71, 8]]],
      leadKind: 'm_lead',
      mix: { pad: 0.42, bass: 0.62, drums: 0.72, hats: 0.30, keys: 0, arp: 0.26, lead: 0.26 }
    },

    fast: {
      name: 'DIE, RETRY', bpm: 172, swing: 0, floor: 0.3,
      chords: [[28, [52, 55, 59, 64]], [28, [52, 55, 59, 64]], [36, [52, 55, 60, 64]], [36, [52, 55, 60, 64]],
        [31, [50, 55, 59, 62]], [31, [50, 55, 59, 62]], [38, [50, 54, 57, 62]], [38, [50, 54, 57, 62]]],
      bass: ['x..x..^.x..5..7.', 'x..x..^.x.x...5.'], bassKind: 'm_reese',
      kick: ['X.........X.....', 'X.........X.....', 'X.........X.....', 'X..X......X.....'],
      snare: ['....X..o.o..X..o', '....X..o.o..X...', '....X..o.o..X..o', '....X..o.o..X.xo'],
      clap: null, hat: ['x.o.x.o.x.o.x.o.', 'x.o.x.oox.o.x.o.'], open: ['..........x.....'],
      ride: ['x...x...x...x...'],
      keys: null, arp: [0, 2, 1, 3, 2, 0, 3, 1], arpEvery: 1,
      lead: [[[0, 76, 3], [3, 74, 3], [6, 71, 4], [10, 67, 2], [12, 69, 2], [14, 71, 2]],
        [[0, 71, 6], [8, 69, 2], [10, 67, 2], [12, 64, 4]],
        [[0, 72, 3], [3, 71, 3], [6, 67, 4], [10, 64, 2], [12, 67, 2], [14, 69, 2]],
        [[0, 71, 8], [12, 67, 2], [14, 69, 2]],
        [[0, 71, 3], [3, 74, 3], [6, 79, 6], [12, 78, 2], [14, 76, 2]], [[0, 74, 6], [8, 71, 4], [12, 74, 4]],
        [[0, 78, 3], [3, 76, 3], [6, 74, 4], [10, 69, 2], [12, 71, 2], [14, 74, 2]], [[0, 76, 12]]],
      leadB: [[[0, 76, 1], [2, 76, 1], [3, 79, 2], [6, 76, 1], [8, 83, 3], [11, 81, 3], [14, 79, 2]],
        [[0, 76, 1], [2, 76, 1], [3, 79, 2], [6, 78, 1], [8, 74, 3], [11, 76, 5]],
        [[0, 76, 1], [2, 76, 1], [3, 79, 2], [6, 76, 1], [8, 84, 3], [11, 83, 3], [14, 79, 2]],
        [[0, 76, 6], [8, 74, 2], [10, 72, 2], [12, 71, 4]],
        [[0, 74, 1], [2, 74, 1], [3, 79, 2], [6, 74, 1], [8, 83, 3], [11, 81, 3], [14, 79, 2]],
        [[0, 74, 6], [8, 79, 2], [10, 81, 2], [12, 83, 4]],
        [[0, 78, 1], [2, 78, 1], [3, 81, 2], [6, 78, 1], [8, 86, 3], [11, 83, 3], [14, 81, 2]],
        [[0, 81, 4], [4, 78, 4], [8, 74, 4], [12, 78, 4]]],
      leadKind: 'm_lead',
      mix: { pad: 0.30, bass: 0.40, drums: 0.92, hats: 0.30, keys: 0, arp: 0.20, lead: 0.24 }
    },

    big: {
      name: 'ALTITUDE', bpm: 108, swing: 0, floor: 0.1,
      chords: [[38, [57, 62, 64, 66]], [38, [57, 62, 64, 66]], [37, [57, 61, 64, 69]], [37, [57, 61, 64, 69]],
        [35, [54, 57, 59, 62]], [35, [54, 57, 59, 62]], [31, [55, 59, 62, 69]], [31, [55, 59, 62, 69]]],
      bass: ['x.....x...x.....', 'x.....x...x...x.'], bassKind: 'm_bass',
      kick: ['X.....x...X.....', 'X.....x...X...o.'], snare: null, clap: ['........x.......'],
      hat: ['o.x.o.x.o.x.o.x.'], open: null, ride: ['x.......x.......'],
      keys: ['x...............', '........o.......'],
      arp: [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3], arpEvery: 3,          // three against four
      lead: [[[0, 78, 12]], [[0, 76, 6], [8, 74, 8]], [[0, 76, 12]], [[0, 73, 6], [8, 76, 8]],
        [[0, 74, 12]], [[0, 78, 6], [8, 81, 8]], [[0, 79, 8], [8, 78, 4], [12, 74, 4]], [[0, 71, 8], [8, 74, 8]]],
      leadKind: 'm_lead',
      mix: { pad: 0.62, bass: 0.5, drums: 0.5, hats: 0.22, keys: 0.32, arp: 0.34, lead: 0.2 }
    }
  };

  // where on the intensity dial each stem fades in: [starts, fully in]
  var FADE = {
    pad: [-1, -0.5], keys: [-1, -0.5], bass: [0.02, 0.14], hats: [0.16, 0.34],
    arp: [0.28, 0.52], drums: [0.34, 0.5], lead: [0.62, 0.8]
  };

  var LOOK = 0.14;              // seconds scheduled ahead of the clock

  /* ---- a rig ------------------------------------------------------------
   * One track, wired to one output. The game has a live one; the tests build
   * another on an OfflineAudioContext and listen to that. */
  function Rig(A, out, id) {
    var t = TRACKS[id], self = this;
    this.A = A; this.id = id; this.t = t;
    this.n = 0; this.next = 0;
    this.intensity = t.floor; this.slow = 0; this.lift = 0;
    this.levels = {};

    this.fader = A.createGain(); this.fader.gain.value = 1; this.fader.connect(out);
    this.lid = A.createBiquadFilter();
    this.lid.type = 'lowpass'; this.lid.frequency.value = 18000; this.lid.Q.value = 0.6;
    this.lid.connect(this.fader);
    // everything that is not a drum breathes with the kick
    this.pump = A.createGain(); this.pump.connect(this.lid);

    this.echo = A.createDelay(1);
    this.echo.delayTime.value = 60 / t.bpm / 4 * 3;
    var fb = A.createGain(), wet = A.createGain();
    fb.gain.value = 0.34; wet.gain.value = 0.32;
    this.echo.connect(fb); fb.connect(this.echo);
    this.echo.connect(wet); wet.connect(this.pump);

    this.stems = {};
    Object.keys(FADE).forEach(function (k) {
      var g = A.createGain();
      g.gain.value = 0;
      g.connect(k === 'drums' || k === 'hats' ? self.lid : self.pump);
      if (k === 'arp' || k === 'lead' || k === 'keys') g.connect(self.echo);
      self.stems[k] = g;
    });
    this.mix(0, true);
  }

  Rig.prototype.stepLen = function () { return 60 / this.t.bpm / 4 / (1 - this.slow * 0.34); };

  // move the faders to where the intensity says they should be
  Rig.prototype.mix = function (at, hard) {
    var v = this.intensity, k, f, x, g;
    for (k in FADE) {
      f = FADE[k];
      x = M.clamp((v - f[0]) / (f[1] - f[0]), 0, 1);
      g = x * x * (3 - 2 * x) * (this.t.mix[k] || 0);
      if (!hard && Math.abs(g - (this.levels[k] || 0)) < 0.004) continue;
      this.levels[k] = g;
      if (hard) this.stems[k].gain.value = g;
      else this.stems[k].gain.setTargetAtTime(g, at, 0.18);
    }
  };

  Rig.prototype.hit = function (stem, name, t, g, semi, dur) {
    if (this.levels[stem] < 0.004) return;            // muted stems cost nothing
    var tk = T.Audio.bank[name], buf = T.Audio.take(name, tk.v > 1 ? this.n % tk.v : 0);
    if (!buf) return;
    g *= tk.g;
    var A = this.A, src = A.createBufferSource(), v = A.createGain();
    src.buffer = buf;
    src.playbackRate.value = Math.pow(2, (semi || 0) / 12) * (1 - this.slow * 0.26);
    v.gain.setValueAtTime(g, t);
    var len = tk.d / src.playbackRate.value;
    if (dur && dur < len) {
      v.gain.setValueAtTime(g, t + dur * 0.82);
      v.gain.linearRampToValueAtTime(0, t + dur + 0.03);
      len = dur + 0.04;
    }
    src.connect(v); v.connect(this.stems[stem]);
    src.onended = function () { v.disconnect(); };
    src.start(t);
    src.stop(t + len);
  };

  function cell(row, bar, step) {
    if (!row) return '.';
    return row[bar % row.length].charAt(step);
  }
  var LOUD = { X: 1, x: 0.78, o: 0.34 };

  Rig.prototype.step = function (n, t) {
    var k = this.t, st = n % 16, bar = Math.floor(n / 16), pass = Math.floor(bar / 8), b8 = bar % 8;
    var chord = k.chords[b8], six = this.stepLen(), up = this.lift, c, i, v;
    if (k.swing && st % 2) t += six * k.swing;
    var last = b8 === 7, hot = this.intensity;

    // drums
    c = cell(k.kick, bar, st);
    if (LOUD[c]) {
      this.hit('drums', 'm_kick', t, LOUD[c]);
      if (this.levels.drums > 0.02) {
        var p = this.pump.gain, depth = 1 - 0.5 * LOUD[c] * Math.min(1, this.levels.drums * 1.4);
        p.setValueAtTime(depth, t);
        p.linearRampToValueAtTime(1, t + Math.min(0.24, six * 3));
      }
    }
    c = cell(k.snare, bar, st); if (LOUD[c]) this.hit('drums', 'm_snare', t, LOUD[c] * 0.8);
    c = cell(k.clap, bar, st); if (LOUD[c]) this.hit('drums', 'm_clap', t, LOUD[c] * 0.6);
    c = cell(k.hat, bar, st); if (LOUD[c]) this.hit('hats', 'm_hat', t, LOUD[c]);
    c = cell(k.open, bar, st); if (LOUD[c]) this.hit('hats', 'm_open', t, LOUD[c] * 0.7);
    if (hot > 0.66) { c = cell(k.ride, bar, st); if (LOUD[c]) this.hit('hats', 'm_ride', t, LOUD[c]); }

    // the turnaround: a roll into the top of the loop, a crash out of it
    if (last && st >= 12 && hot > 0.5) this.hit('drums', 'm_snare', t, 0.25 + (st - 12) * 0.13);
    if (last && st === 4 && hot > 0.5) this.hit('hats', 'm_rise', t, 0.8, 0, six * 12);
    if (b8 === 0 && st === 0 && n > 0 && hot > 0.5) this.hit('drums', 'm_crash', t, 0.5);

    // bass: x root, ^ octave, 5 fifth, 7 minor seventh
    c = cell(k.bass, bar, st);
    if (c !== '.') {
      var semi = c === '^' ? 12 : c === '5' ? 7 : c === '7' ? 10 : 0;
      this.hit('bass', k.bassKind, t, c === '^' ? 0.7 : 1, chord[0] - 33 + semi + up, six * 2.6);
    }

    // pad: one long chord every two bars, folded so it always sits mid-keyboard
    if (st === 0 && b8 % 2 === 0) {
      for (i = 0; i < chord[1].length; i++) {
        this.hit('pad', 'm_pad', t, 0.62, chord[1][i] - 57 + up, six * 32);
      }
    }
    c = cell(k.keys, bar, st);
    if (LOUD[c]) {
      for (i = 0; i < chord[1].length; i++) {
        this.hit('keys', 'm_keys', t + i * 0.012, LOUD[c] * 0.5, chord[1][i] - 69 + 12 * (i === 0 ? 0 : 1) + up);
      }
    }

    // arp: walks the chord, an octave higher when things are hot
    if (k.arp && n % k.arpEvery === 0) {
      v = k.arp[Math.floor(n / k.arpEvery) % k.arp.length];
      var tone = chord[1][v % chord[1].length] + 12 * Math.floor(v / chord[1].length) + 12;
      if (hot > 0.75 && pass % 2) tone += 12;
      this.hit('arp', 'm_pluck', t, st % 4 === 0 ? 0.9 : 0.6, tone - 69 + up, six * 1.8);
    }

    /* Lead: the tune on the first pass, the answer on the second, then a pass
     * off. A hook that never stops is a car alarm. */
    var line = pass % 3 === 0 ? k.lead : pass % 3 === 1 ? (k.leadB || k.lead) : null;
    if (line) {
      for (i = 0; i < line[b8].length; i++) {
        v = line[b8][i];
        if (v[0] === st) this.hit('lead', k.leadKind, t, 0.9, v[1] - 69 + up, six * v[2]);
      }
    }
  };

  /* ---- the live one ----------------------------------------------------- */
  var ctx = null, out = null, rig = null, want = null, timer = null;
  var target = 0, lid = 18000, level = 1, lift = 0, slowV = 0, lastMix = 0;

  function pump() {
    if (!ctx || ctx.state !== 'running') return;
    if (want && (!rig || rig.id !== want) && T.Audio.baked()) swap(want);
    if (!rig) return;
    var now = ctx.currentTime;
    // the tab was asleep: pick the beat up from here, do not play the backlog
    if (rig.next < now - 0.25) rig.next = now + 0.04;
    while (rig.next < now + LOOK) {
      rig.step(rig.n, rig.next);
      rig.next += rig.stepLen();
      rig.n++;
    }
  }

  function swap(id) {
    var now = ctx.currentTime, old = rig;
    if (old) {
      old.fader.gain.setTargetAtTime(0, now, 0.12);
      setTimeout(function () { old.fader.disconnect(); }, 900);
    }
    rig = new Rig(ctx, out, id);
    rig.next = now + (old ? 0.16 : 0.06);
    rig.slow = slowV; rig.lift = lift;
    rig.intensity = Math.max(target, rig.t.floor);
    rig.mix(now, true);
    rig.lid.frequency.value = lid;
    rig.fader.gain.value = level;
  }

  T.Music = {
    tracks: TRACKS,
    Rig: Rig,
    attach: function (c, o) {
      ctx = c; out = o;
      if (!timer) timer = setInterval(pump, 40);
    },
    play: function (id) { want = TRACKS[id] ? id : 'menu'; },
    current: function () { return rig ? rig.id : want; },

    /* 0 to 1. Rises quickly and falls slowly, so one bad bounce does not
     * collapse the arrangement and getting going again is rewarded at once. */
    setIntensity: function (v, dt) {
      if (!rig) { target = v; return; }
      var floor = rig.t.floor;
      v = Math.max(floor, Math.min(1, v));
      target += (v - target) * Math.min(1, (dt || 0.016) * (v > target ? 2.6 : 0.42));
      rig.intensity = target;
      var now = ctx.currentTime;
      if (now - lastMix > 0.09) { lastMix = now; rig.mix(now, false); }
    },
    intensity: function () { return rig ? rig.intensity : 0; },

    setSlow: function (v) { slowV = v; if (rig) rig.slow = v; },
    setLift: function (semi) { lift = semi; if (rig) rig.lift = semi; },

    /* How far away the band is: 'play' in the room, 'pause' next door,
     * 'results' behind the panel. */
    room: function (where) {
      lid = where === 'pause' ? 420 : where === 'results' ? 1500 : 18000;
      level = where === 'hush' ? 0 : where === 'pause' ? 0.6 : where === 'results' ? 0.8 : 1;
      if (!rig) return;
      rig.lid.frequency.setTargetAtTime(lid, ctx.currentTime, 0.09);
      rig.fader.gain.setTargetAtTime(level, ctx.currentTime, 0.09);
    },

    /* The nth note up whatever chord is sounding, in semitones from A5. The
     * thwip chain plays these, so a good line is always in tune. */
    chainNote: function (n) {
      if (!rig) return n % 12;
      var bar = Math.floor(rig.n / 16) % 8, c = rig.t.chords[bar][1];
      n = Math.min(n, 11);
      return c[n % c.length] + 12 * Math.floor(n / c.length) + 12 - 81 + rig.lift;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/juice.js */
/* juice.js: everything that makes a correct simulation feel like a toy.
 *
 * The camera's elbows, the ribbon behind you, the scarf, the speed lines, the
 * words that jump out of a hit, the pieces you come apart into. All of it is
 * dressing: it reads the world and never writes to it, runs on frame time, and
 * could be deleted without changing where anybody lands. That is the rule that
 * keeps it out of the lockstep, so keep it that way.
 *
 * Math.random and Math.sin are fine in here for the same reason they are
 * banned in js/world.js. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, P = T.P, M = T.M;

  function q(k, d) { return T.Q && T.Q[k] != null ? T.Q[k] : d; }

  /* ---- camera -----------------------------------------------------------
   * One follow function for the game, the title screen and the lab, plus a
   * spring on top of it. The spring is the difference between a camera that
   * shakes and one that gets SHOVED: a thwip tugs the frame toward the ring, a
   * pad kicks it back, a hard landing sits it down. Shake says something
   * happened. A shove says which way. */
  var Cam = {
    make: function () {
      return { x: 0, y: 0, zoom: 1, shakeX: 0, shakeY: 0,
        kx: 0, ky: 0, vx: 0, vy: 0, punch: 0, look: 0 };
    },
    base: function (view, level) {
      var z = view.h / (level.axis === 'y' ? C.VIEW_H_TALL : C.VIEW_H);
      // a tower is framed by width as well: seeing both faces is the point
      // on a phone that makes ants of everybody, so there it follows you across
      if (level.corridor) z = Math.min(z, Math.max(view.w / (level.corridor + 260), Math.min(0.6, view.w / 760)));
      // and an upright phone, or there is no seeing the next ring
      else z = Math.min(z, view.w / 550);
      return z;
    },
    snap: function (cam, world, view) {
      var p = world.player;
      cam.x = p.cx(); cam.y = p.cy() - C.VIEW_UP;
      cam.zoom = Cam.base(view, world.level);
      cam.kx = cam.ky = cam.vx = cam.vy = cam.punch = cam.shakeX = cam.shakeY = 0;
      Cam.clamp(cam, world, view);
    },
    kick: function (cam, dx, dy, zoom) {
      var s = q('shake', 1);
      cam.vx += dx * 26 * s; cam.vy += dy * 26 * s;
      cam.punch += (zoom || 0) * s;
    },
    clamp: function (cam, world, view) {
      var b = world.level.bounds, vw = view.w / cam.zoom, vh = view.h / cam.zoom;
      if (b.maxX - b.minX > vw) cam.x = M.clamp(cam.x, b.minX + vw * 0.5, b.maxX - vw * 0.5);
      if (b.maxY - b.minY > vh) cam.y = M.clamp(cam.y, b.minY + vh * 0.5, b.maxY - vh * 0.5);
    },
    follow: function (cam, world, view, alpha, dt) {
      var p = world.player, tall = world.level.axis === 'y';
      /* Follow the INTERPOLATED body. Tracking the raw simulation position puts
       * a 60Hz staircase into every frame drawn between ticks. */
      var cx = p.px + (p.x - p.px) * alpha + p.w * 0.5;
      var cy = p.py + (p.y - p.py) * alpha + p.h * 0.5;
      var tx = cx + M.clamp(p.vx * (tall ? 0.05 : C.CAM_LOOKAHEAD), -190, 190);
      /* Sit low in the frame, so the ring line is in it. The lift comes off as
       * you fall: on the way down, what you need to see is the ground. */
      var up = tall ? 24 : C.VIEW_UP * (1 - M.clamp(p.vy / 1100, 0, 1) * 0.8);
      var ty = cy + M.clamp(p.vy * (tall ? 0.10 : 0.055), -200, tall ? 260 : 150) - up;
      var lag = M.lerp(C.CAM_LAG, C.CAM_LAG_PLUMMET, world.plummet);
      var k = 1 - Math.exp(-dt * lag);
      cam.x = M.lerp(cam.x, tx, k);
      cam.y = M.lerp(cam.y, ty, k);

      var target = Cam.base(view, world.level) *
        M.clamp(1 - p.speed() / C.ZOOM_SPEED_REF, C.ZOOM_MIN, 1) * (1 - world.plummet * 0.16);
      cam.zoom = M.lerp(cam.zoom, target, 1 - Math.exp(-dt * 3.2));
      cam.punch *= Math.exp(-dt * 9);
      if (cam.punch > 0.0005 || cam.punch < -0.0005) cam.zoom *= 1 + cam.punch * dt * 9;
      Cam.clamp(cam, world, view);

      // the spring
      cam.vx += (-cam.kx * 320 - cam.vx * 24) * dt;
      cam.vy += (-cam.ky * 320 - cam.vy * 24) * dt;
      cam.kx += cam.vx * dt; cam.ky += cam.vy * dt;
      var s = world.shake * q('shake', 1), rx = 0, ry = 0;
      if (s > 0.05) { rx = (Math.random() - 0.5) * s * 1.6; ry = (Math.random() - 0.5) * s * 1.6; }
      cam.shakeX = rx - cam.kx; cam.shakeY = ry - cam.ky;
    }
  };

  /* ---- the ribbon -------------------------------------------------------
   * Your line, drawn. It used to be loose rectangles dropped once a frame,
   * which at 1000px/s left a row of dashes with gaps you could drive through. */
  var RN = 22;
  function Ribbon() { this.x = new Float32Array(RN); this.y = new Float32Array(RN); this.a = new Float32Array(RN); this.n = 0; }
  Ribbon.prototype.push = function (x, y, a) {
    if (this.n && Math.abs(x - this.x[0]) + Math.abs(y - this.y[0]) > 400) this.n = 0;   // teleported
    for (var i = Math.min(this.n, RN - 1); i > 0; i--) {
      this.x[i] = this.x[i - 1]; this.y[i] = this.y[i - 1]; this.a[i] = this.a[i - 1];
    }
    this.x[0] = x; this.y[0] = y; this.a[0] = a;
    if (this.n < RN) this.n++;
  };
  /* One tapered shape: down one side, back up the other. Two fills, the second
   * over the near half, is enough of a fade that nobody sees there are two. */
  Ribbon.prototype.side = function (ctx, n, dir, first) {
    for (var k = 0; k < n; k++) {
      var i = dir > 0 ? k : n - 1 - k, a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      var dx = this.x[a] - this.x[b], dy = this.y[a] - this.y[b], l = Math.sqrt(dx * dx + dy * dy) || 1;
      var w = 8 * (1 - i / (n - 1)) * Math.min(1, this.a[i] * 1.5) * dir;
      var x = this.x[i] - dy / l * w, y = this.y[i] + dx / l * w;
      if (first && k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
  };
  Ribbon.prototype.draw = function (ctx, colour) {
    if (this.n < 4 || (this.a[0] < 0.03 && this.a[this.n >> 1] < 0.03)) return;
    ctx.fillStyle = colour;
    for (var pass = 0; pass < 2; pass++) {
      var n = pass ? Math.max(3, this.n >> 1) : this.n;
      ctx.globalAlpha = pass ? 0.34 : 0.30;
      ctx.beginPath();
      this.side(ctx, n, 1, true);
      this.side(ctx, n, -1, false);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /* ---- the scarf --------------------------------------------------------
   * Seven points on a string. It is the only soft thing in a game made of
   * rectangles, so it does a lot of work: you read your own speed and the
   * direction of a swing off it without looking at a number. */
  var SN = 7, SL = 6.2;
  function Scarf() { this.x = new Float32Array(SN); this.y = new Float32Array(SN); this.px = new Float32Array(SN); this.py = new Float32Array(SN); this.live = false; }
  Scarf.prototype.update = function (ax, ay, vx, vy, facing, dt, t) {
    var i, it, dx, dy, d, k;
    if (!this.live || Math.abs(ax - this.x[0]) + Math.abs(ay - this.y[0]) > 300) {
      for (i = 0; i < SN; i++) { this.x[i] = this.px[i] = ax - facing * i * SL; this.y[i] = this.py[i] = ay + i; }
      this.live = true;
    }
    dt = Math.min(dt, 1 / 40);
    // the air is standing still and you are not, so it is always behind you
    var drag = Math.pow(0.0006, dt), g = 620 * dt * dt, wx = -vx * dt * 0.16, wy = -vy * dt * 0.16;
    for (i = 1; i < SN; i++) {
      var ox = this.x[i], oy = this.y[i];
      // a flutter that gets busier with speed
      var f = Math.sin(t * 17 + i * 1.3) * (0.05 + Math.min(1, (Math.abs(vx) + Math.abs(vy)) / 900) * 0.5);
      this.x[i] += (ox - this.px[i]) * drag + wx * i / SN - facing * 34 * dt * dt * i;
      this.y[i] += (oy - this.py[i]) * drag + g + f + wy * i / SN;
      this.px[i] = ox; this.py[i] = oy;
    }
    this.x[0] = ax; this.y[0] = ay;
    for (it = 0; it < 4; it++) {
      for (i = 1; i < SN; i++) {
        dx = this.x[i] - this.x[i - 1]; dy = this.y[i] - this.y[i - 1];
        d = Math.sqrt(dx * dx + dy * dy) || 1;
        k = (d - SL) / d;
        this.x[i] -= dx * k; this.y[i] -= dy * k;
      }
    }
  };
  Scarf.prototype.draw = function (ctx, colour, dark) {
    if (!this.live) return;
    var i;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = dark; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(this.x[0], this.y[0]);
    for (i = 1; i < SN; i++) ctx.lineTo(this.x[i], this.y[i] + 1.5);
    ctx.stroke();
    ctx.strokeStyle = colour; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(this.x[0], this.y[0]);
    for (i = 1; i < SN; i++) ctx.lineTo(this.x[i], this.y[i]);
    ctx.stroke();
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  };

  /* ---- words ------------------------------------------------------------ */
  var pops = [];
  function pop(text, x, y, colour, size) {
    if (!q('pops', true)) return;
    if (pops.length > 7) pops.shift();
    pops.push({ s: text, x: x, y: y, c: colour || P.ink, z: size || 22, t: 0,
      r: (Math.random() - 0.5) * 0.24, d: Math.random() < 0.5 ? -1 : 1 });
  }
  function drawPops(ctx) {
    for (var i = 0; i < pops.length; i++) {
      var p = pops[i], a = p.t < 0.45 ? 1 : 1 - (p.t - 0.45) / 0.2;
      // overshoot, settle, drift
      var k = p.t < 0.07 ? 0.4 + p.t / 0.07 * 0.9 : 1.3 - Math.min(1, (p.t - 0.07) / 0.09) * 0.3;
      ctx.save();
      ctx.translate(p.x + p.d * p.t * 26, p.y - p.t * 46);
      ctx.rotate(p.r);
      ctx.scale(k, k);
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = p.z + 'px ' + T.FONT;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#06070f';
      ctx.fillText(p.s, 2, 2); ctx.fillText(p.s, -2, 1); ctx.fillText(p.s, 1, -2); ctx.fillText(p.s, 3, 4);
      ctx.fillStyle = p.c;
      ctx.fillText(p.s, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  /* ---- coming apart ----------------------------------------------------- */
  var bits = [];
  var PARTS = [[0, -15, 12, 12, 'head'], [0, -6, 12, 7, 'body'], [0, 1, 12, 6, 'accent'], [0, 6, 12, 4, 'bodyDark'],
    [-7, -4, 4, 10, 'body'], [7, -4, 4, 10, 'bodyDark'], [-3, 13, 5, 9, 'bodyDark'], [4, 13, 5, 9, 'bodyDark']];
  function shatter(p) {
    bits.length = 0;
    for (var i = 0; i < PARTS.length; i++) {
      var b = PARTS[i], a = Math.atan2(b[1] - 2, b[0] || (i % 2 ? 3 : -3)), s = 160 + Math.random() * 300;
      bits.push({ x: p.cx() + b[0], y: p.cy() + b[1], w: b[2], h: b[3], c: P[b[4]], t: 0,
        vx: Math.cos(a) * s + p.vx * 0.28, vy: Math.sin(a) * s - 190 + p.vy * 0.12,
        r: 0, vr: (Math.random() - 0.5) * 26 });
    }
  }
  function drawBits(ctx) {
    for (var i = 0; i < bits.length; i++) {
      var b = bits[i];
      ctx.save();
      ctx.globalAlpha = M.clamp((1.1 - b.t) * 2.4, 0, 1);
      ctx.translate(b.x, b.y); ctx.rotate(b.r);
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.w * 0.5, -b.h * 0.5, b.w, b.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ---- speed lines ------------------------------------------------------
   * Screen space, along the line of travel, only at the edges and only when
   * you have earned them. One path, one stroke. */
  function drawSpeed(ctx, view, p, time) {
    var sp = p.speed(), a = M.clamp((sp - 820) / 620, 0, 1);
    if (a <= 0.02 || q('particles', 1) <= 0) return;
    var dx = -p.vx / sp, dy = -p.vy / sp, i, n = 16, cell = Math.floor(time * 22);
    ctx.strokeStyle = '#e9edff';
    ctx.globalAlpha = a * 0.20;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (i = 0; i < n; i++) {
      // hashed, so a streak holds for a beat rather than fizzing every frame
      var h = Math.sin((i * 127.1 + ((cell + i) >> 2) * 311.7)) * 43758.5453, u = h - Math.floor(h);
      var h2 = Math.sin((i * 269.5 + ((cell + i) >> 2) * 183.3)) * 43758.5453, v = h2 - Math.floor(h2);
      var x = u * view.w, y = (v < 0.5 ? v * 0.62 : 1 - (1 - v) * 0.62) * view.h;
      var len = (70 + 190 * u) * (0.5 + a);
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * len, y + dy * len);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  var ribbon = new Ribbon(), scarf = new Scarf(), heat = 0;

  T.Cam = Cam;
  T.Juice = {
    pop: pop,
    shatter: shatter,
    // how long the chain is, 0..1: tints the ribbon
    heat: function (v) { heat = v; },
    reset: function () { pops.length = 0; bits.length = 0; ribbon.n = 0; scarf.live = false; heat = 0; },
    restart: function () { ribbon.n = 0; scarf.live = false; heat = 0; },
    update: function (dt, p, alpha, time) {
      var i, w = 0, b;
      for (i = 0; i < pops.length; i++) { pops[i].t += dt; if (pops[i].t < 0.65) pops[w++] = pops[i]; }
      pops.length = w;
      for (i = 0, w = 0; i < bits.length; i++) {
        b = bits[i]; b.t += dt;
        if (b.t > 1.1) continue;
        b.vy += 1700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        bits[w++] = b;
      }
      bits.length = w;
      if (!p) return;
      var x = p.px + (p.x - p.px) * alpha + p.w * 0.5, y = p.py + (p.y - p.py) * alpha + p.h * 0.5;
      if (q('trail', true)) ribbon.push(x, y, M.clamp((p.speed() - 380) / 620, 0, 1)); else ribbon.n = 0;
      var rot = M.clamp(p.lean * 0.55, -0.8, 0.8);
      scarf.update(x + Math.sin(rot) * 9 - p.facing * 3, y - Math.cos(rot) * 9, p.vx, p.vy, p.facing, dt, time);
    },
    drawBack: function (ctx, skinned) {
      ribbon.draw(ctx, heat > 0.85 ? P.accent : heat > 0.4 ? P.gold : P.body);
      if (!skinned) scarf.draw(ctx, P.accent, '#9c2740');
    },
    drawFront: function (ctx) { drawBits(ctx); drawPops(ctx); },
    drawSpeed: drawSpeed
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/render.js */
/* render.js — all drawing. Canvas primitives only: rects, circles, lines.
 * Deliberately scrappy jam-game art, but everything that moves gets juice. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, P = T.P, M = T.M, Juice = T.Juice;

  /* Resolved quality settings, read every frame. settings.js owns the real
   * values; this fallback keeps the renderer usable when it is not loaded
   * (the headless tests never load it). */
  var Q = T.Q || (T.Q = {
    parallax: 3, particles: 1, trail: true, stars: true, facade: true,
    hatch: true, vignette: true, shake: 1, flashes: true, hints: true,
    smoothing: false, fpsShow: 0
  });
  T.onSettingsChange = function () {
    Q = T.Q;
    // baked layers hold the old detail level; drop them so they rebuild, and
    // let their canvases go — that is the bulk of the renderer's memory
    layers = null; layerLevel = null; sky = null; skyKey = '';
  };

  /* The optional art layer. When a slot is unset every one of these calls is
   * a cheap `false` and the primitive path below runs instead, so the game is
   * fully playable with no assets/ folder at all. */
  var Skin = T.Skin || { enabled: false, pixel: false,
    has: function () { return false; }, meta: function () { return null; },
    img: function () { return null; },
    drawFrame: function () { return false; }, drawPivot: function () { return false; },
    drawNine: function () { return false; }, drawTiledX: function () { return false; } };

  /* ---- particles -------------------------------------------------------
   * Pooled, and swept rather than spliced.
   *
   * A death burst is 34 particles, a goal 90, and each one used to be a fresh
   * object thrown away a third of a second later — a few thousand short-lived
   * objects a second at a busy moment, which is a minor GC right when the
   * screen is at its most crowded. They are recycled now, so a run allocates
   * its particles once and then reuses the same few hundred forever.
   *
   * The removals matter as much as the allocations. splice() per dead particle
   * shifts the whole tail of a 400-entry list, once for each of the ~400 that
   * expire every half second. Sweeping the list ONCE and compacting the
   * survivors forward does the same job in one pass — and it keeps them in
   * creation order, which the draw loop leans on: a burst is one colour by
   * construction, so contiguous bursts mean a handful of fillStyle writes
   * instead of one per particle. Swapping the tail into the gap would have been
   * marginally cheaper here and much more expensive over there. */
  var FX = {
    list: [],
    pool: [],
    reset: function () {
      for (var i = 0; i < this.list.length; i++) this.pool.push(this.list[i]);
      this.list.length = 0;
    },
    add: function (x, y, vx, vy, life, size, color, kind) {
      // budget scales with the quality setting; OFF drops them at the source
      // so no time is spent updating things that will never be drawn
      var cap = 420 * (T.Q ? T.Q.particles : 1);
      if (cap < 1) return;
      // at budget the OLDEST goes, so a fresh burst is always the one you see
      if (this.list.length > cap) this.pool.push(this.list.shift());
      var p = this.pool.pop();
      if (!p) p = { x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 0, size: 0, color: '', kind: 'dot' };
      p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.life = life;
      p.size = size; p.color = color; p.kind = kind || 'dot';
      this.list.push(p);
    },
    burst: function (x, y, n, spd, life, size, color, kind) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * Math.PI * 2;
        var s = spd * (0.35 + Math.random() * 0.65);
        this.add(x, y, Math.cos(a) * s, Math.sin(a) * s,
          life * (0.6 + Math.random() * 0.6), size, color, kind);
      }
    },
    cone: function (x, y, dx, dy, n, spd, life, size, color) {
      var base = Math.atan2(dy, dx);
      for (var i = 0; i < n; i++) {
        var a = base + (Math.random() - 0.5) * 1.5;
        var s = spd * (0.3 + Math.random() * 0.7);
        this.add(x, y, Math.cos(a) * s, Math.sin(a) * s,
          life * (0.6 + Math.random() * 0.6), size, color, 'dot');
      }
    },
    update: function (dt) {
      var i, p, n, w;
      // one pow() for the whole list rather than one per particle
      var drag = Math.pow(0.15, dt);
      var grav = 900 * dt;
      n = this.list.length;
      for (i = 0, w = 0; i < n; i++) {
        p = this.list[i];
        p.t += dt;
        if (p.t >= p.life) { this.pool.push(p); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind !== 'web') p.vy += grav;
        p.vx *= drag;
        this.list[w++] = p;
      }
      this.list.length = w;

    },
    /* Culled to the camera, and batched by colour.
     *
     * Particles were the last thing in the renderer drawing without a
     * viewport test: up to 420 of them, each costing a globalAlpha write, a
     * fillStyle write and a fillRect whether or not it was anywhere near the
     * screen. A burst thrown at the far end of a 6,000px map was still being
     * painted every frame. Sorting by colour also collapses most of the
     * fillStyle churn, since a burst is one colour by construction. */
    draw: function (ctx, vis) {
      var i, p, k, lastCol = null;
      for (i = 0; i < this.list.length; i++) {
        p = this.list[i];
        if (p.x < vis.x0 || p.x > vis.x1 || p.y < vis.y0 || p.y > vis.y1) continue;
        k = 1 - p.t / p.life;
        ctx.globalAlpha = Math.min(1, k * 1.4);
        if (p.color !== lastCol) { ctx.fillStyle = p.color; lastCol = p.color; }
        if (p.kind === 'streak') {
          ctx.fillRect(p.x, p.y, p.size * (1 + k * 3), p.size * 0.5);
        } else {
          ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size * k, p.size * k);
        }
      }
      ctx.globalAlpha = 1;
    }
  };

  /* ---- string churn ----------------------------------------------------
   * Two caches, for the two things this renderer used to rebuild every frame
   * and throw away a millisecond later.
   *
   * rgba(): a dozen colours in here are "a fixed hue at a computed alpha" —
   * the goal's glow, the plummet wash, the hint fade, a shooter's tell. Each
   * one was a toFixed() and a concatenation per frame. Alpha is quantised to
   * 1/64, which is finer than an 8-bit destination can resolve, so the set of
   * strings is small and bounded and every one of them is built once.
   *
   * fontStr(): T.FONT is an eighty-character fallback stack, and the HUD sets
   * a font about twenty times a frame. Same shorthand, same twenty strings,
   * built fresh every time.
   *
   * Both are keyed in two levels — a bucket per base value, then an array
   * index — rather than by a composed key. Building `rgb + '|' + q` to look
   * something up would allocate the string the cache exists to avoid; the base
   * is a literal at every call site, so the property lookup costs nothing and
   * the hit path allocates nothing at all. */
  var rgbaCache = {};
  function rgba(rgb, a) {
    var t = rgbaCache[rgb] || (rgbaCache[rgb] = []);
    var q = a <= 0 ? 0 : a >= 1 ? 64 : (a * 64) | 0;
    return t[q] || (t[q] = 'rgba(' + rgb + ',' + (q / 64) + ')');
  }

  var fontCache = {}, fontDpr = 1;
  function fontStr(size, weight) {
    var w = weight || 'normal';
    var t = fontCache[w] || (fontCache[w] = []);
    // 11 is the "small" size, and a true 11px is only comfortable when that is
    // all the display has: aim for 14 and take the nearest sharp one
    return t[size] || (t[size] = w + ' ' +
      Math.max(1, Math.round((size === 11 ? 14 : size) * fontDpr / 11)) * 11 / fontDpr + 'px ' + T.FONT);
  }

  /* Departure Mono is drawn on an 11px grid, so 11, 22, 33 and 44 are crisp and
   * everything between them is mush. It also ships a single weight: this used
   * to default to bold, which the browser faked by smearing every glyph a
   * pixel to the right. Sizes below stick to the grid. */

  /* Blend two #rrggbb strings. Only used for the altitude sky, so it does not
   * need to be fast or general. */
  function mixHex(a, b, t) {
    t = M.clamp(t, 0, 1);
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(M.lerp((pa >> 16) & 255, (pb >> 16) & 255, t));
    var g = Math.round(M.lerp((pa >> 8) & 255, (pb >> 8) & 255, t));
    var bl = Math.round(M.lerp(pa & 255, pb & 255, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  /* ---- time of day ------------------------------------------------------
   * Twenty-three maps used to share one sky, so every one of them was the same
   * place. Only the backdrop changes: rooftops, rings and spikes keep their
   * colours everywhere, because those are things you read. */
  var THEMES = {
    night: { s: ['#0b0d18', '#1a1c33', '#2b1f3d'], c: ['#171a2e', '#1f2440', '#272e50'], moon: '#e9edff', at: [0.80, 0.20, 30] },
    teal: { s: ['#061318', '#0c2832', '#1d5452'], c: ['#0f2f37', '#122c38', '#16283a'], moon: '#c8fff1', at: [0.24, 0.24, 38] },
    ember: { s: ['#140a16', '#381a2c', '#8c4238'], c: ['#452233', '#381f34', '#2b1d37'], moon: '#ffd39a', at: [0.72, 0.56, 62] },
    rose: { s: ['#110b20', '#2d1b46', '#7a3f68'], c: ['#3a2450', '#30214a', '#282046'], moon: '#ffdcef', at: [0.30, 0.42, 48] },
    nomoon: { s: ['#0b0d18', '#1a1c33', '#2b1f3d'], c: ['#171a2e', '#1f2440', '#272e50'], moon: '#e9edff', at: [0, 0, 0] },
    steel: { s: ['#0a111d', '#182943', '#456285'], c: ['#203250', '#1e2d4a', '#1f2a48'], moon: '#f2f8ff', at: [0.66, 0.30, 26] }
  };
  var THEME_OF = { rivet: 'teal', gauntlet: 'ember', dropin: 'steel', kickflip: 'steel', snapdecision: 'ember',
    pendulum: 'teal', halfpipe: 'rose', crosswind: 'steel', grinder: 'ember', fuse: 'ember', slingshot: 'rose',
    cradle: 'teal', freefall: 'steel', overpass: 'rose', midtown: 'teal', spire: 'rose',
    lab_reel: 'teal', lab_zip: 'steel', lab_yoink: 'ember', lab_heat: 'rose', lab_moon: 'nomoon' };
  function themeOf(id) { return THEMES[THEME_OF[id] || 'night']; }

  /* ---- parallax city --------------------------------------------------- */
  var layers = null, layerLevel = null;

  /* Stable per-level seed. Level ids are strings now, so hash them. */
  function seedOf(id) {
    var h = 2166136261, i;
    id = String(id);
    for (i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h % 100000;
  }

  /* How much of a parallax layer's detail is actually stored.
   *
   * A layer is a strip as wide as the whole level times its parallax factor.
   * On the widest map that is 5,464 x 1,130 pixels for the near layer alone,
   * and the three together came to FORTY-FIVE MEGABYTES of offscreen canvas —
   * by a wide margin the largest thing this game allocated, on hardware chosen
   * for not having much of anything. What is stored in all that space is
   * flat-coloured building silhouettes and 3x4px window dots at 30% alpha, six
   * hundred pixels behind a player moving at 1,400px/s.
   *
   * Baked at half scale and drawn back at two, it is a QUARTER of the memory
   * for a difference you cannot see in motion — and a source that fits in
   * cache generally blits faster than one four times the size, so this is not
   * even a speed trade. BUDGET is the backstop: a level wide enough to blow
   * past it drops the scale another notch rather than allocating whatever it
   * happens to want. */
  var LAYER_STEPS = [0.5, 0.4, 0.3, 0.25];
  var LAYER_BUDGET = 12 * 1024 * 1024;      // bytes, all three layers together
  var layerScale = LAYER_STEPS[0];

  function layerSpan(L) {
    var pad = 200;
    var x0 = L.items.length ? L.items[0].x * L.f - pad : 0;
    var last = L.items[L.items.length - 1];
    var x1 = last ? (last.x + last.w) * L.f + pad : 0;
    L.bakedX = x0;
    L.bakedW = Math.max(1, Math.min(8192, Math.ceil(x1 - x0)));
    L.bakedH = Math.max(1, Math.ceil(L.top + 700));
  }

  /* Bake a parallax layer into one offscreen canvas.
   *
   * Drawing it live meant a fillRect per lit window per frame — around 570 of
   * them, which is most of the frame budget on a weak device and all of it
   * wasted, because the layer never changes. Painted once, it costs a single
   * drawImage no matter how much detail is in it. */
  function bakeLayer(L, baseY) {
    var s = layerScale;
    var f = L.f * s;
    var x0 = L.bakedX;
    var w = Math.max(1, Math.ceil(L.bakedW * s));
    var h = Math.max(1, Math.ceil(L.bakedH * s));
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    var win = 'rgba(255,214,102,0.30)';
    var dot = Math.max(1, 3 * s), doth = Math.max(1, 4 * s);
    for (var k = 0; k < L.items.length; k++) {
      var it = L.items[k];
      var x = it.x * f - x0 * s, bw = it.w * f;
      var y = (baseY - it.h) * f * 0.35;
      g.fillStyle = L.color;
      g.fillRect(x, y, bw, h - y);
      if (it.spire) g.fillRect(x + bw * 0.45, y - 26 * f, Math.max(1, 4 * s), 26 * f);
      g.fillStyle = win;
      for (var wi = 0; wi < it.win.length; wi++) {
        g.fillRect(x + it.win[wi][0] * f, y + it.win[wi][1] * f, dot, doth);
      }
    }
    L.baked = c;
  }

  /* ---- the sky ---------------------------------------------------------
   * Gradient AND starfield, baked flat into one image.
   *
   * These were the two most expensive things in the frame and neither of them
   * moves. The gradient was a full-screen fill that a software rasteriser
   * evaluates per pixel — the gradient OBJECT was cached, the per-pixel work
   * was not — and the stars were a second full-screen pass, blended. Painted
   * once into a single canvas, the whole sky becomes one opaque copy, which is
   * the cheapest operation a 2D context has.
   *
   * Baked at the BACKING-STORE size and blitted with the transform reset, so
   * it is a true 1:1 copy: no scaling, no filtering, and it gets automatically
   * cheaper when RESOLUTION is turned down. (The old star bake was in CSS
   * pixels and then stretched by the device pixel ratio, so this is sharper
   * as well as faster.)
   *
   * What it costs: the twinkle. That was a global alpha wobble of ±18% over an
   * eight-second period on a field of 2px dots — the old comment already
   * conceded it was indistinguishable from a per-star one — and it is not worth
   * a full-screen blend every frame on the machines this is trying to reach.
   * The stars are baked at that wobble's mean, so the field sits exactly where
   * your eye averaged it anyway. */
  var sky = null, skyKey = '';

  function bakeSky(view, band, stars, theme) {
    var dpr = view.dpr || 1;
    var w = Math.max(1, Math.round(view.w * dpr));
    var h = Math.max(1, Math.round(view.h * dpr));
    // reuse the existing backing store when only the altitude changed
    var c = (sky && sky.width === w && sky.height === h)
      ? sky : document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');

    var grad = g.createLinearGradient(0, 0, 0, h);
    var S = theme.s;
    grad.addColorStop(0, band > 0 ? mixHex(S[0], '#02030a', band) : S[0]);
    grad.addColorStop(0.5, band > 0 ? mixHex(S[1], '#0a0c1e', band) : S[1]);
    grad.addColorStop(0.95, band > 0 ? mixHex(S[2], '#131024', band) : S[2]);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    if (stars) {
      var rnd = M.rng(99);
      var n = 60 + Math.round(band * 90);
      var px = Math.max(2, Math.round(2 * dpr));
      // 0.55 was the baked alpha, the rest is the old per-frame fade at the
      // mean of its wobble
      g.fillStyle = 'rgba(255,255,255,' +
        (0.55 * (0.45 + band * 0.4) * 0.91).toFixed(3) + ')';
      for (var i = 0; i < n; i++) {
        g.fillRect(rnd() * w, rnd() * h * (0.55 + band * 0.4), px, px);
      }
    }
    // the moon. stepped rings rather than a blur, so it belongs to the pixels
    var mx = theme.at[0] * w, my = theme.at[1] * h, mr = theme.at[2] * dpr * Math.min(1.4, view.h / 720);
    g.fillStyle = theme.moon;
    [[2.6, 0.035], [1.9, 0.05], [1.4, 0.08], [1, 0.9]].forEach(function (k) {
      g.globalAlpha = k[1];
      g.beginPath(); g.arc(mx, my, mr * k[0], 0, 6.2832); g.fill();
    });
    g.globalAlpha = 0.10;
    g.fillStyle = S[0];
    [[-0.3, -0.25, 0.26], [0.28, 0.2, 0.34], [-0.1, 0.45, 0.16]].forEach(function (k) {
      g.beginPath(); g.arc(mx + k[0] * mr, my + k[1] * mr, mr * k[2], 0, 6.2832); g.fill();
    });
    g.globalAlpha = 1;
    sky = c;
  }

  function buildLayers(level, index) {
    if (layerLevel === index && layers) return;
    layerLevel = index;
    var b = level.bounds;
    var seed = seedOf(index);
    var specs = [
      { f: 0.18, color: themeOf(index).c[0], top: 240, range: 260, w: 150, gap: 40, lights: 0.25 },
      { f: 0.34, color: themeOf(index).c[1], top: 340, range: 300, w: 120, gap: 34, lights: 0.4 },
      { f: 0.55, color: themeOf(index).c[2], top: 430, range: 320, w: 96, gap: 26, lights: 0.5 }
    ];
    layers = specs.map(function (s, li) {
      var rnd = M.rng(1013 + li * 77 + seed * 31);
      var items = [];
      var x = b.minX - 1200;
      var end = b.maxX + 1200;
      while (x < end) {
        var w = s.w * (0.5 + rnd() * 1.1);
        var h = s.range * (0.35 + rnd() * 0.9);
        var win = [];
        var cols = Math.max(1, Math.floor(w / 22));
        var rows = Math.max(1, Math.floor(h / 26));
        for (var cx = 0; cx < cols; cx++) {
          for (var cy = 0; cy < rows; cy++) {
            if (rnd() < s.lights * 0.35) win.push([8 + cx * 22, 14 + cy * 26]);
          }
        }
        items.push({ x: x, w: w, h: h, win: win, spire: rnd() < 0.22 });
        x += w + s.gap * (0.3 + rnd());
      }
      return { f: s.f, color: s.color, top: s.top, items: items };
    });

    /* Pick the bake scale for THIS level, before anything is painted. A map
     * twice as wide as another should not cost twice the memory just because
     * it happens to be longer. */
    var full = 0, li2;
    for (li2 = 0; li2 < layers.length; li2++) {
      layerSpan(layers[li2]);
      full += layers[li2].bakedW * layers[li2].bakedH * 4;
    }
    layerScale = LAYER_STEPS[LAYER_STEPS.length - 1];
    for (li2 = 0; li2 < LAYER_STEPS.length; li2++) {
      var s2 = LAYER_STEPS[li2];
      if (full * s2 * s2 <= LAYER_BUDGET) { layerScale = s2; break; }
    }
  }

  var vigImg = null, vigKey = '', plumGrad = null, plumKey = -1;
  // keyed on the door's top AND its height: two levels can put a goal at the
  // same y and give it a different size, and the gradient spans y..y+h
  var goalGrad = null, goalKeyY = -1, goalKeyH = -1;
  function drawBackground(ctx, view, cam, level, alt) {
    /* Climbing thins the air: on a tower the sky darkens and the stars come
     * out as you gain height, which is the only readout of progress you get
     * without looking at the HUD. Flat levels sit at alt 0 and are unchanged.
     * Quantised, so a climb re-bakes eight times and not once a frame. */
    var band = Math.round(alt * 8) / 8;
    var key = view.w + 'x' + view.h + '@' + (view.dpr || 1) + '|' + band +
      (Q.stars ? '|s' : '') + (THEME_OF[level.id] || 'night');
    if (key !== skyKey) { bakeSky(view, band, Q.stars, themeOf(level.id)); skyKey = key; }

    /* 1:1, in device pixels. save/restore rather than assuming the caller's
     * transform, so this stays correct wherever draw() is called from. */
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(sky, 0, 0);
    ctx.restore();

    var baseY = level.bounds.maxY;

    /* Skinned skyline: three tiled strips at the same parallax factors the
     * procedural city uses.
     *
     * Anchored by the BOTTOM of each strip, not the top. Hanging them off a
     * top offset left them floating in mid-screen at whatever height the
     * artwork happened to be, with sky visible underneath — a skyline has to
     * meet the bottom of the frame or it reads as scenery pasted on the glass.
     * The horizon rides the camera by the layer's parallax factor, and is
     * clamped so the strip never lifts clear of the screen edge. */
    var slots = ['city.far', 'city.mid', 'city.near'];
    if (Q.parallax > 0 &&
        (Skin.has(slots[0]) || Skin.has(slots[1]) || Skin.has(slots[2]))) {
      // the CITY LAYERS setting has to bite on the skinned path too, and the
      // layers are listed far-to-near so trimming takes the nearest ones off
      for (var ci = 3 - Math.min(3, Q.parallax); ci < 3; ci++) {
        if (!Skin.has(slots[ci])) continue;
        var sm = Skin.meta(slots[ci]);
        var f = layers[ci].f;
        var sh = sm.h || 300;
        var sox = -cam.x * f + view.w * 0.5;
        var horizon = view.h * 0.5 + (baseY - cam.y) * f;
        var bottom = Math.max(horizon, view.h);
        ctx.save();
        ctx.translate(sox, bottom - sh);
        Skin.drawTiledX(ctx, slots[ci], -sox - 300, -sox + view.w + 300, 0, sh);
        ctx.restore();
      }
      return;
    }

    // how many parallax layers to draw at all — the cheapest quality dial
    var depth = Math.min(layers.length, Q.parallax);
    for (var li = layers.length - depth; li < layers.length; li++) {
      var L = layers[li];
      if (!L.baked) bakeLayer(L, baseY);
      var ox = -cam.x * L.f + view.w * 0.5;
      var oy = -cam.y * L.f + view.h * 0.5 + L.top * 0.5;
      // dest size is the layer's FULL size; the source is the reduced bake
      // a street longer than the widest bake just goes round again
      var bx = Math.round(L.bakedX + ox);
      while (bx + L.bakedW < 0) bx += L.bakedW;
      for (; bx < view.w; bx += L.bakedW) ctx.drawImage(L.baked, bx, Math.round(oy), L.bakedW, L.bakedH);
    }
  }

  /* ---- level geometry --------------------------------------------------
   * Culling tests BOTH axes. It used to be horizontal only, which was fine
   * when every level was a side-scroller — on a 30,000px tower an x-only test
   * rejects nothing at all and the renderer draws the entire building every
   * frame. */
  function visible(vis, r) {
    return !(r.x > vis.x1 || r.x + r.w < vis.x0 || r.y > vis.y1 || r.y + r.h < vis.y0);
  }

  var facWarmX = [], facWarmY = [], facWarm = 0;
  var facCoolX = [], facCoolY = [], facCool = 0;

  function drawSolids(ctx, level, vis) {
    var s, i;
    /* A building's lit windows go into two paths, one per colour, and are
     * filled with the building: a face is two fills however many windows it
     * has. They go down WITH their own solid, like the hatch, so a wall drawn
     * later covers them. Level geometry does overlap: the goal backboard sits
     * across the last rooftop. */
    facWarm = 0; facCool = 0;

    for (i = 0; i < level.solids.length; i++) {
      s = level.solids[i];
      if (!visible(vis, s)) continue;

      /* Nine-sliced by `kind`, so one tile serves every rectangle in the game
       * from a 60px lip to a 30,000px tower face. Falls through to the
       * primitive slab whenever the slot is unset. */
      var slot = s.kind === 'ground' ? 'solid.ground'
        : s.kind === 'wall' ? 'solid.wall' : 'solid.block';
      if (Skin.has(slot) || Skin.has('solid.block')) {
        Skin.drawNine(ctx, Skin.has(slot) ? slot : 'solid.block',
          { x: s.x, y: s.y, w: s.w, h: s.h });
        continue;
      }

      ctx.fillStyle = P.solid;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = P.solidTop;
      ctx.fillRect(s.x, s.y, s.w, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(s.x, s.y + 4, s.w, 5);
      // hatching so big blocks do not read as flat slabs. Clipped to the part
      // actually on screen: a tower face is 30,000px tall and hatching all of
      // it would be tens of thousands of strokes a frame.
      var y0 = Math.max(s.y + 6, vis.y0), y1 = Math.min(s.y + s.h, vis.y1);
      if (Q.hatch && y1 - y0 > 4) {
        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (var x = s.x + 18; x < s.x + s.w; x += 36) {
          if (x < vis.x0 - 40 || x > vis.x1 + 40) continue;
          ctx.moveTo(x, y0);
          ctx.lineTo(x, Math.min(y1, y0 + 150));
        }
        ctx.stroke();
      }
      // lit windows down a tall face, so a building reads as a building
      if (Q.facade && s.w > 200 && (s.h > 900 || s.kind === 'ground')) {
        gatherFacade(s, vis);
        flushFacade(ctx);
      }
    }
  }

  /* Window grid on the inside face of a tower, only where the camera is.
   *
   * The cells go into one of two paths by colour and both are filled at the
   * end of drawSolids, so a corridor with two full-height faces costs four
   * canvas calls' worth of state instead of one fillStyle per window. */
  function gatherFacade(s, vis) {
    var step = 74;
    // rooftops keep a clean band under the lip; that edge is what you land on
    var y0 = Math.max(s.y + (s.kind === 'ground' ? 34 : 0), Math.floor(vis.y0 / step) * step);
    var y1 = Math.min(s.y + s.h, vis.y1);
    for (var y = y0; y < y1; y += step) {
      for (var x = s.x + 26; x < s.x + s.w - 20; x += 58) {
        if (x < vis.x0 - 20 || x > vis.x1 + 20) continue;
        // hash the cell so the same windows stay lit frame to frame
        var k = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1000;
        if (k > 300) continue;
        if (k > 120) {
          facWarmX[facWarm] = x; facWarmY[facWarm] = y + 18; facWarm++;
        } else {
          facCoolX[facCool] = x; facCoolY[facCool] = y + 18; facCool++;
        }
      }
    }
  }

  function flushFacade(ctx) {
    var i;
    if (facWarm) {
      ctx.fillStyle = 'rgba(255,214,102,0.16)';
      ctx.beginPath();
      for (i = 0; i < facWarm; i++) ctx.rect(facWarmX[i], facWarmY[i], 22, 26);
      ctx.fill();
      facWarm = 0;
    }
    if (facCool) {
      ctx.fillStyle = 'rgba(150,200,255,0.10)';
      ctx.beginPath();
      for (i = 0; i < facCool; i++) ctx.rect(facCoolX[i], facCoolY[i], 22, 26);
      ctx.fill();
      facCool = 0;
    }
  }

  /* Spike beds. Two things matter here and neither is obvious:
   *
   * They can be very long — QUICKSTEP's is 1,850px, about 115 teeth — and the
   * bed was being drawn in full every frame no matter how little of it was on
   * screen. Teeth are now clipped to the camera, which is most of the saving.
   *
   * The rest is batching: every tooth used to be its own beginPath/fill pair,
   * so a single bed cost ~500 canvas calls. All the teeth of all the beds now
   * go into one path and one fill. */
  function drawHazards(ctx, level, vis, time) {
    var i, h, any = false;
    for (i = 0; i < level.hazards.length; i++) {
      h = level.hazards[i];
      if (!visible(vis, h)) continue;

      // skinned beds tile via a pattern: one op regardless of length
      if (Skin.has('hazard')) {
        var x0 = Math.max(h.x, vis.x0), x1 = Math.min(h.x + h.w, vis.x1);
        if (x1 > x0) Skin.fillTile(ctx, 'hazard', { x: x0, y: h.y, w: x1 - x0, h: h.h });
        continue;
      }

      ctx.fillStyle = 'rgba(255,84,112,0.18)';
      ctx.fillRect(Math.max(h.x, vis.x0), h.y - 6,
        Math.min(h.x + h.w, vis.x1) - Math.max(h.x, vis.x0), h.h + 6);

      if (!any) { ctx.beginPath(); any = true; }
      var n = Math.max(2, Math.floor(h.w / 16)), step = h.w / n;
      var k0 = Math.max(0, Math.floor((vis.x0 - h.x) / step) - 1);
      var k1 = Math.min(n, Math.ceil((vis.x1 - h.x) / step) + 1);
      for (var k = k0; k < k1; k++) {
        var x = h.x + (k + 0.5) * step;
        ctx.moveTo(x - step * 0.5, h.y + h.h);
        ctx.lineTo(x, h.y - 2 - Math.sin(time * 3 + k) * 1.5);
        ctx.lineTo(x + step * 0.5, h.y + h.h);
      }
    }
    if (any) { ctx.fillStyle = P.hazard; ctx.fill(); }
  }

  /* Burn-down arc: how much fuse is left, drawn as the ring unwinding
   * clockwise from the top like a clock running out. You read this off the
   * rope mid-swing, never off the HUD, so it is never left to the art. */
  function drawBurn(ctx, a, cx, cy, time) {
    var burn = M.clamp(a.load / a.fuse, 0, 1);
    ctx.strokeStyle = P.hazard;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 11, -Math.PI / 2, -Math.PI / 2 + burn * 6.283);
    ctx.stroke();
    if (burn > 0.6) {
      ctx.globalAlpha = (burn - 0.6) * 2.5 * (0.5 + 0.5 * Math.sin(time * 30));
      ctx.fillStyle = P.hazard;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawAnchors(ctx, level, vis, time, player, teach) {
    var i, a, cx, cy, plx = player.cx(), ply = player.cy();
    var aimRef = player.web ? player.web.ref : null;
    for (i = 0; i < level.anchors.length; i++) {
      a = level.anchors[i];
      if (!visible(vis, a)) continue;
      var live = a === aimRef;

      // a snapped ring: the bracket is still there, the ring is not
      if (a.broken) {
        if (Skin.has('ring.broken')) { Skin.drawFrame(ctx, 'ring.broken', a, 0, 0, false); continue; }
        cx = a.x + a.w * 0.5; cy = a.y + a.h * 0.5;
        ctx.strokeStyle = P.fuseSpent;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0.5, 2.4);
        ctx.moveTo(cx + 7, cy + 6);
        ctx.arc(cx, cy, 11, 3.7, 5.5);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = P.fuseSpent;
        ctx.fillRect(cx - 3, cy - 22, 6, 9);
        continue;
      }

      // the track a moving ring runs along, so its sweep is readable at speed
      if (a.move) {
        ctx.strokeStyle = 'rgba(143,211,255,0.22)';
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(a.bx + a.w * 0.5, a.by + a.h * 0.5);
        ctx.lineTo(a.bx + a.move.dx + a.w * 0.5, a.by + a.move.dy + a.h * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (a.kind === 'beam') {
        if (Skin.has('beam')) { Skin.drawNine(ctx, 'beam', a); continue; }
        ctx.fillStyle = P.beam;
        ctx.fillRect(a.x, a.y, a.w, a.h);
        ctx.fillStyle = live ? '#fff2c4' : P.anchor;
        for (var sx = a.x + 10; sx < a.x + a.w - 4; sx += 26) {
          ctx.fillRect(sx, a.y + a.h - 6, 8, 4);
          ctx.fillRect(sx, a.y + 2, 8, 4);
        }
        ctx.strokeStyle = 'rgba(255,209,102,0.35)';
        ctx.lineWidth = 2;
        ctx.strokeRect(a.x + 1, a.y + 1, a.w - 2, a.h - 2);
        continue;
      }
      cx = a.x + a.w * 0.5; cy = a.y + a.h * 0.5;
      var pulse = 0.5 + 0.5 * Math.sin(time * 2.2 + cx * 0.01);
      // colour carries the type: yellow holds, orange burns, blue slides
      var base = a.fuse ? P.fuse : (a.move ? P.mover : P.anchor);

      var rslot = a.fuse ? 'ring.fuse' : (a.move ? 'ring.mover' : 'ring.normal');
      if (Skin.has(rslot)) {
        Skin.drawFrame(ctx, rslot, a, 0, 0, false);
        // the burn-down arc stays in code: it is a timer you have to read,
        // and it must look the same regardless of who drew the ring
        if (a.fuse && a.load > 0.01) drawBurn(ctx, a, cx, cy, time);
        continue;
      }

      /* In reach is bright, out of reach is not. The range was only ever
       * shown by the crosshair going grey, which is after you have aimed. */
      var dx = cx - plx, dy = cy - ply, near = dx * dx + dy * dy < C.WEB_RANGE * C.WEB_RANGE;
      // the ring takes the yank, along the rope
      if (live && player.web.wobble > 0.02) {
        var jl = Math.sin(player.web.age * 60) * player.web.wobble * 5, jd = Math.sqrt(dx * dx + dy * dy) || 1;
        cx -= dx / jd * jl; cy -= dy / jd * jl;
      }
      ctx.strokeStyle = live ? '#fff2c4' : base;
      ctx.lineWidth = live ? 5 : near ? 4 : 3;
      ctx.globalAlpha = live || near ? 1 : 0.5;
      ctx.beginPath();
      ctx.arc(cx, cy, live ? 12 : 11, 0, Math.PI * 2);
      ctx.stroke();
      if (near || live) {
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.26 + pulse * 0.22;
        ctx.beginPath();
        ctx.arc(cx, cy, 17 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (teach && teach.ring === a) {
        var tp = 26 + Math.sin(time * 9) * 5;
        ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.globalAlpha = 1;
        ctx.beginPath();
        for (var tc = 0; tc < 4; tc++) {
          var qx = tc % 2 ? 1 : -1, qy = tc > 1 ? 1 : -1;
          ctx.moveTo(cx + qx * tp, cy + qy * (tp - 11)); ctx.lineTo(cx + qx * tp, cy + qy * tp); ctx.lineTo(cx + qx * (tp - 11), cy + qy * tp);
        }
        ctx.stroke();
      }

      if (a.fuse && a.load > 0.01) drawBurn(ctx, a, cx, cy, time);

      ctx.fillStyle = live ? '#ffffff' : base;
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
      // little mount bracket so rings read as bolted to something
      ctx.fillStyle = a.move ? 'rgba(143,211,255,0.5)' : P.anchorDim;
      ctx.fillRect(cx - 3, cy - 22, 6, 9);
      ctx.globalAlpha = 1;
    }
  }

  /* ---- launch pads ------------------------------------------------------ */
  function drawBoosts(ctx, level, vis, time) {
    for (var i = 0; i < level.boosts.length; i++) {
      var b = level.boosts[i];
      if (!visible(vis, b)) continue;
      var glow = b.glow || 0;
      var cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.5;
      var ang = Math.atan2(b.dy, b.dx);

      // the throw, as a cone of chevrons pointing where it sends you
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = rgba('255,209,102', 0.10 + glow * 0.30);
      ctx.beginPath();
      ctx.moveTo(0, -b.h * 0.5);
      ctx.lineTo(120 + glow * 60, -46);
      ctx.lineTo(120 + glow * 60, 46);
      ctx.lineTo(0, b.h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = P.boost;
      ctx.lineWidth = 3;
      for (var k = 0; k < 3; k++) {
        var t = ((time * 1.6 + k * 0.33) % 1);
        ctx.globalAlpha = (1 - t) * (0.5 + glow * 0.5);
        var d = 16 + t * 74;
        ctx.beginPath();
        ctx.moveTo(d - 12, -15);
        ctx.lineTo(d, 0);
        ctx.lineTo(d - 12, 15);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // the pad body; the chevron cone above stays in code because it is what
      // tells you which way you are about to be thrown
      if (Skin.has('boost')) {
        Skin.drawNine(ctx, 'boost', b);
      } else {
        ctx.fillStyle = P.boostDim;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = glow > 0.05 ? '#fff3cf' : P.boost;
        ctx.fillRect(b.x, b.y, b.w, 6);
        for (var sx = b.x + 8; sx < b.x + b.w - 6; sx += 22) {
          ctx.fillRect(sx, b.y + 9, 10, 4);
        }
      }
    }
  }

  /* The exit, as one wide doorway.
   *
   * This used to be a narrow striped post with GOAL floating over it, which
   * read as a flag rather than a way out — and when skinned it was pushed
   * through the nine-slice pattern path, whose whole job is to repeat the
   * middle, so a single flag tiled into a row of them. A door is drawn as one
   * unit: frame, lintel, and a lit opening you can see through. */
  function drawGoal(ctx, goal, time) {
    var x = goal.x, y = goal.y, w = goal.w, h = goal.h;
    var pulse = 0.5 + 0.5 * Math.sin(time * 2);

    // the light spilling out of it, which is what you actually spot at speed
    ctx.fillStyle = rgba('6,214,160', 0.10 + pulse * 0.07);
    ctx.fillRect(x - 26, y - 34, w + 52, h + 34);

    if (Skin.has('goal')) { Skin.drawNine(ctx, 'goal', goal); return; }

    var jamb = Math.max(6, Math.round(w * 0.11));
    // opening. The gradient is fixed to the door, which does not move, so it
    // is built once per level rather than once per frame.
    if (goalKeyY !== y || goalKeyH !== h) {
      goalGrad = ctx.createLinearGradient(0, y, 0, y + h);
      goalGrad.addColorStop(0, 'rgba(6,214,160,0.30)');
      goalGrad.addColorStop(1, 'rgba(186,252,233,0.85)');
      goalKeyY = y; goalKeyH = h;
    }
    ctx.fillStyle = goalGrad;
    ctx.fillRect(x + jamb, y + jamb, w - jamb * 2, h - jamb);
    // a couple of slow bands rising through the opening, so it reads as live
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (var i = 0; i < 2; i++) {
      var yy = y + h - ((time * 34 + i * 64) % (h + 40));
      if (yy > y + jamb && yy < y + h - 8) ctx.fillRect(x + jamb, yy, w - jamb * 2, 4);
    }
    // frame
    ctx.fillStyle = P.goal;
    ctx.fillRect(x, y, jamb, h);
    ctx.fillRect(x + w - jamb, y, jamb, h);
    ctx.fillRect(x, y, w, jamb);
    // lintel, so the top edge has some weight to it
    ctx.fillStyle = '#bafce9';
    ctx.fillRect(x - 8, y - 10, w + 16, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x - 8, y, w + 16, 3);
  }

  /* ---- enemies --------------------------------------------------------- */
  /* The web landing, over about a fifth of a second.
   *
   * The travelling belongs to the shot itself now (World.updateWebShots), so
   * this picks up at the moment of arrival: the line snaps taut all the way
   * back to where you fired and fades, while the wrapping closes over them
   * from the middle outward. Animating the strand's flight here as well would
   * play the same journey twice.
   *
   * Both phases run off `stuckAge`, which the enemy already tracks. They exist
   * because an enemy that switches to "cocoon" between one frame and the next
   * reads as a state change rather than as something you did to them. */
  function cocoonPhase(e) {
    var age = e.stuckAge;
    return {
      snap: 1 - M.clamp(age / 0.12, 0, 1),  // the line back to the muzzle, fading
      wrap: M.clamp(age / 0.20, 0, 1)       // silk closing over them
    };
  }

  function drawWebStrand(ctx, e, a) {
    if (!e.webFrom || a <= 0) return;
    ctx.globalAlpha = a;
    ctx.strokeStyle = P.web;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.webFrom.x, e.webFrom.y);
    ctx.lineTo(e.cx(), e.cy());
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.globalAlpha = 1;
  }

  function drawCocoon(ctx, e, time) {
    var ph = cocoonPhase(e);
    // the silk closes from the middle out, so the body is still readable
    // underneath for the first couple of frames
    var gx = e.w * 0.5 * (1 - ph.wrap), gy = e.h * 0.5 * (1 - ph.wrap);
    // still in there, and not happy about it
    var wig = ph.wrap >= 1 ? Math.max(0, Math.sin(time * 2.1 + e.phase) - 0.72) * Math.sin(time * 42) * 6 : 0;
    var x = e.x - 3 + gx + wig, y = e.y - 3 + gy;
    var w = e.w + 6 - gx * 2, h = e.h + 6 - gy * 2;

    if (ph.snap > 0) drawWebStrand(ctx, e, ph.snap);
    if (ph.wrap <= 0) return;

    if (Skin.has('enemy.cocoon')) {
      if (e.stuckDir === 'air' && e.strand) {
        ctx.strokeStyle = 'rgba(242,247,255,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(e.strand.x, e.strand.y);
        ctx.lineTo(e.cx(), e.cy());
        ctx.stroke();
      }
      // nine-sliced, because the three enemy types are three different sizes
      Skin.drawNine(ctx, 'enemy.cocoon', { x: x, y: y, w: w, h: h });
      return;
    }
    if (e.stuckDir === 'air' && e.strand) {
      ctx.strokeStyle = 'rgba(242,247,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.strand.x, e.strand.y);
      ctx.lineTo(e.cx(), e.cy());
      ctx.stroke();
    }
    ctx.fillStyle = P.cocoon;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(120,140,180,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var t = i / 5;
      ctx.moveTo(x, y + h * t);
      ctx.lineTo(x + w, y + h * (t - 0.18));
      ctx.moveTo(x + w, y + h * t);
      ctx.lineTo(x, y + h * (t - 0.18));
    }
    ctx.stroke();
    // muffled eyes, once there is enough silk for them to peer out of
    if (ph.wrap > 0.65) {
      ctx.fillStyle = 'rgba(40,50,70,0.55)';
      ctx.fillRect(x + w * 0.28, y + h * 0.3, 4, 3);
      ctx.fillRect(x + w * 0.58, y + h * 0.3, 4, 3);
    }
  }

  /* Skinned enemy. The windup tell and the hit flash stay in code on top of
   * the sprite: they are rules the player has to read, not decoration, and
   * they should look the same whoever drew the art. */
  function drawEnemySkin(ctx, e, time, world, slot, m) {
    var bob = Math.sin(time * 6 + e.phase) * (e.type === 'shooter' ? 0.8 : 1.6);
    var box = { x: e.x, y: e.y + bob, w: e.w, h: e.h };
    var rows = m.rows || {}, counts = m.counts || {};
    var row = 0, col = 0;
    if (e.type === 'shooter' && e.state === 'windup' && rows.windup != null) {
      row = rows.windup;
      col = Math.floor(time * 10) % (counts.windup || 1);
    } else {
      var key = rows.walk != null ? 'walk' : 'idle';
      row = rows[key] || 0;
      var n = counts[key] || 1;
      // step the walk cycle off distance travelled, not wall time
      col = Math.floor(Math.abs(e.x) * 0.06) % n;
    }
    Skin.drawFrame(ctx, slot, box, row, col, e.dir < 0);

    if (e.type === 'shooter') drawShooterTell(ctx, e, bob);
    if (e.flash > 0) {
      ctx.globalAlpha = e.flash * 0.7;
      ctx.fillStyle = '#fff';
      ctx.fillRect(e.x - 2, e.y - 2 + bob, e.w + 4, e.h + 4);
      ctx.globalAlpha = 1;
    }
  }

  /* The 0.5s tell: a ring that closes, a line to the locked point, and a
   * marker where the shot will land. Drawn for both skinned and primitive
   * shooters so the read never changes. */
  function drawShooterTell(ctx, e, bob) {
    var wind = e.state === 'windup' ? 1 - e.timer / C.SHOOTER_WINDUP : 0;
    if (wind <= 0) return;
    var mx = e.cx() + e.dir * 16, my = e.cy() - 4 + bob;
    ctx.strokeStyle = rgba('255,84,112', 0.35 + wind * 0.6);
    ctx.lineWidth = 2 + wind * 2;
    ctx.beginPath();
    ctx.arc(mx, my, 20 * (1 - wind) + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.25 + wind * 0.45;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(e.aimX, e.aimY);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,84,112,0.8)';
    ctx.fillRect(e.aimX - 5, e.aimY - 5, 10, 10);
  }

  function drawEnemy(ctx, e, time, world) {
    /* While the silk is closing, the body stays visible underneath it. The
     * cocoon used to replace the enemy on the same frame the shot landed,
     * which made a hit read as a swap rather than as something happening to
     * them. Their pose is frozen — `phase` stops advancing once stuck — so
     * what you see is the last moment before they were wrapped. */
    if (e.stuck) {
      if (cocoonPhase(e).wrap < 1) drawEnemyBody(ctx, e, time, world);
      drawCocoon(ctx, e, time);
      return;
    }
    drawEnemyBody(ctx, e, time, world);
  }

  /* Eyes. Two white dots that watch you go past are most of a personality, and
   * they carry information: a wide stare is somebody you are about to hit. */
  function eyes(ctx, e, world, x, y, gap, r, time) {
    var p = world.player, dx = p.cx() - e.cx(), dy = p.cy() - e.cy(), d = Math.sqrt(dx * dx + dy * dy) || 1;
    var scare = M.clamp(1 - d / 230, 0, 1), blink = (time * 0.7 + e.phase) % 3.1 < 0.09 && scare < 0.3;
    r += scare * 1.8;
    var lx = dx / d * r * 0.42, ly = dy / d * r * 0.42;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(x - gap, y, r, blink ? 0.8 : r, 0, 0, 6.2832);
    ctx.ellipse(x + gap, y, r, blink ? 0.8 : r, 0, 0, 6.2832);
    ctx.fill();
    if (blink) return;
    ctx.fillStyle = '#141020';
    ctx.beginPath();
    ctx.arc(x - gap + lx, y + ly, r * 0.48, 0, 6.2832);
    ctx.arc(x + gap + lx, y + ly, r * 0.48, 0, 6.2832);
    ctx.fill();
  }

  function drawEnemyBody(ctx, e, time, world) {
    var slot = 'enemy.' + e.type;
    if (Skin.has(slot)) { drawEnemySkin(ctx, e, time, world, slot, Skin.meta(slot)); return; }
    var x = e.x, y = e.y, w = e.w, h = e.h;
    var bob = Math.sin(time * 6 + e.phase) * (e.type === 'shooter' ? 0.8 : 1.6);

    if (e.type === 'armor') {
      ctx.fillStyle = P.armorPlate;
      ctx.fillRect(x - 3, y + 4 + bob, w + 6, h - 4);
      ctx.fillStyle = P.armor;
      ctx.fillRect(x, y + bob, w, h);
      ctx.fillStyle = P.armorPlate;
      ctx.fillRect(x + 3, y + 8 + bob, w - 6, 6);
      ctx.fillRect(x + 3, y + 20 + bob, w - 6, 6);
      // visor + a struck-through web glyph: this one cannot be stuck
      eyes(ctx, e, world, x + w * 0.5 + e.dir * 4, y + 11 + bob, 6, 3, time);
      ctx.strokeStyle = 'rgba(255,84,112,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y - 12 + bob, 6, 0, Math.PI * 2);
      ctx.moveTo(x + w * 0.5 - 5, y - 17 + bob);
      ctx.lineTo(x + w * 0.5 + 5, y - 7 + bob);
      ctx.stroke();
    } else if (e.type === 'shooter') {
      var wind = e.state === 'windup' ? 1 - e.timer / C.SHOOTER_WINDUP : 0;
      ctx.fillStyle = P.shooter;
      ctx.fillRect(x, y + bob, w, h);
      ctx.fillStyle = '#2b2450';
      ctx.fillRect(x + 3, y + 5 + bob, w - 6, 13);
      eyes(ctx, e, world, x + w * 0.5, y + 11 + bob, 5.4, 3.8, time);
      if (wind > 0) {                      // eyebrows down: this one means it
        ctx.fillStyle = P.hazard;
        ctx.fillRect(x + 3, y + 5 + bob, w - 6, 2 + wind * 4);
      }
      // muzzle + the 0.5s tell: a ring that closes and a line to the lock point
      if (wind > 0) {
        var mx = e.cx() + e.dir * 16, my = e.cy() - 4 + bob;
        ctx.strokeStyle = rgba('255,84,112', 0.35 + wind * 0.6);
        ctx.lineWidth = 2 + wind * 2;
        ctx.beginPath();
        ctx.arc(mx, my, 20 * (1 - wind) + 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.25 + wind * 0.45;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(e.aimX, e.aimY);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,84,112,0.8)';
        ctx.fillRect(e.aimX - 5, e.aimY - 5, 10, 10);
      }
      ctx.fillStyle = P.armorPlate;
      ctx.fillRect(e.cx() + (e.dir > 0 ? 8 : -20), e.cy() - 6 + bob, 12, 6);
    } else {
      ctx.fillStyle = P.grunt;
      ctx.fillRect(x, y + bob, w, h);
      ctx.fillStyle = '#7a3d18';
      var step = Math.sin(time * 9 + e.phase) * 4;
      ctx.fillRect(x + 3, y + h + bob - 2, 6, 5 + step * 0.3);
      ctx.fillRect(x + w - 9, y + h + bob - 2, 6, 5 - step * 0.3);
      eyes(ctx, e, world, x + w * 0.5 + e.dir * 2, y + 11 + bob, 5, 3.8, time);
      // the mouth, which is a line until it is an O
      var mw = M.dist(world.player.cx(), world.player.cy(), e.cx(), e.cy()) < 170;
      ctx.fillStyle = '#5a2a10';
      ctx.fillRect(x + w * 0.5 + e.dir * 2 - (mw ? 3 : 4), y + 20 + bob, mw ? 6 : 8, mw ? 7 : 2);
    }

    if (e.flash > 0) {
      ctx.globalAlpha = e.flash * 0.7;
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 2, y - 2 + bob, w + 4, h + 4);
      ctx.globalAlpha = 1;
    }
  }

  /* Web-shots in flight: a glob with a short tail, so the direction and the
   * speed both read while it is travelling. */
  function drawWebShots(ctx, world, vis) {
    var s, i, tx, ty;
    for (i = 0; i < world.webShots.length; i++) {
      s = world.webShots[i];
      if (s.x < vis.x0 || s.x > vis.x1 || s.y < vis.y0 || s.y > vis.y1) continue;
      tx = s.x - s.vx * 0.022; ty = s.y - s.vy * 0.022;
      ctx.strokeStyle = 'rgba(242,247,255,0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = P.cocoon;
      ctx.beginPath();
      ctx.arc(s.x, s.y, C.WEB_SHOT_R * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBullets(ctx, world, time, vis) {
    for (var i = 0; i < world.bullets.length; i++) {
      var b = world.bullets[i];
      // a shot fired across the map is still a live object; it just does not
      // need painting until it is somewhere the player can see
      if (b.x + b.r < vis.x0 || b.x - b.r > vis.x1 ||
          b.y + b.r < vis.y0 || b.y - b.r > vis.y1) continue;
      ctx.fillStyle = 'rgba(255,84,112,0.25)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.hazard;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd7e0';
      ctx.beginPath();
      ctx.arc(b.x - b.vx * 0.004, b.y - b.vy * 0.004, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---- interpolation ----------------------------------------------------
   * The simulation moves in whole 1/60 ticks and the display does not, so a
   * body is drawn between where it was at the end of the last tick and where
   * it is now. `a` is how far through the current tick the frame landed.
   *
   * Only the bodies are interpolated. Everything else in the world either
   * moves slowly enough not to need it (patrols, bullets) or is attached to
   * geometry that does not move at all, and interpolating a rope's anchor
   * point would make a fixed ring appear to breathe. */
  function ix(p, a) { return p.px + (p.x - p.px) * a; }
  function iy(p, a) { return p.py + (p.y - p.py) * a; }

  /* Who is who, at a glance. The local body keeps the game's colours; the
   * others are tinted by slot and drawn down at REMOTE_ALPHA, which is the
   * one visual rule multiplayer really needs — you have to be able to tell
   * instantly which of the four figures on screen is the one your hands are
   * attached to, and still read the other three well enough to swing around
   * them. */
  var SLOT_TINTS = [
    { body: '#17c3b2', dark: '#0e8c80' },   // slot 0 keeps the original teal
    { body: '#ff9f45', dark: '#b06b23' },
    { body: '#b892ff', dark: '#7a5cc0' },
    { body: '#8fd3ff', dark: '#4d8cb5' },
    { body: '#ffd166', dark: '#b08c33' },
    { body: '#ff5470', dark: '#b02a45' },
    { body: '#06d6a0', dark: '#049170' },
    { body: '#c9d4e8', dark: '#8a93a6' }
  ];
  var REMOTE_ALPHA = 0.45;
  var GHOST_ALPHA = 0.42;

  /* Set by drawOther around a body it wants faded. Everything that draws a body
   * MULTIPLIES by it. They used to assign globalAlpha outright, which quietly
   * threw the fade away: ghosts and team-mates were drawn solid, and a ghost
   * was a second you, in your colours, at full strength. */
  var fadeBy = 1, tintAs = null;
  var GHOST_TINT = { body: '#aebbe0', dark: '#7d8bb5' };
  function tintOf(p) { return tintAs || SLOT_TINTS[(p.index || 0) % SLOT_TINTS.length]; }

  /* ---- the web --------------------------------------------------------- */
  function drawWeb(ctx, p, time, a) {
    var web = p.web;
    if (!web) return;
    a = a == null ? 1 : a;
    var px = ix(p, a) + p.w * 0.5, py = iy(p, a) + p.h * 0.5 - 6;
    var d = M.dist(web.ax, web.ay, px, py);
    var tension = web.taut ? M.clamp(Math.abs(web.omega) * web.L / 900, 0, 1) : 0;
    // slack rope droops hard; a fast taut rope is nearly a straight line
    var sag = web.taut ? 4 + 14 * (1 - tension) : 18 + (web.L - d) * 0.35;
    var mx = (px + web.ax) * 0.5;
    var my = (py + web.ay) * 0.5 + sag;
    // a quick shiver right after the shot lands
    if (web.wobble > 0.02) {
      var nx = -(py - web.ay) / (d || 1), ny = (px - web.ax) / (d || 1);
      var s = Math.sin(web.age * 46) * web.wobble * 9;
      mx += nx * s; my += ny * s;
    }

    /* The line leaves the wrist and gets there, over about four frames. The
     * attach is still instant; this only draws the journey. */
    var reach = M.clamp(web.age / 0.06, 0, 1), ex = web.ax, ey = web.ay;
    if (reach < 1) { ex = px + (ex - px) * reach; ey = py + (ey - py) * reach; mx = (px + ex) * 0.5; my = (py + ey) * 0.5; }

    ctx.lineCap = 'round';
    ctx.globalAlpha = fadeBy;
    ctx.strokeStyle = 'rgba(242,247,255,0.22)';
    ctx.lineWidth = 5 + web.snap * 5;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.quadraticCurveTo(mx, my, px, py);
    ctx.stroke();

    // thinner as it takes the load
    ctx.strokeStyle = P.web;
    ctx.lineWidth = web.taut ? 3 - tension * 1.1 : 1.6;
    ctx.globalAlpha = (web.taut ? 1 : 0.75) * fadeBy;
    ctx.stroke();
    ctx.globalAlpha = fadeBy;
    if (reach < 1) { ctx.lineCap = 'butt'; ctx.globalAlpha = 1; return; }

    // anchor splat
    var pop = M.clamp(1 - web.age * 4, 0, 1);
    ctx.fillStyle = P.web;
    ctx.beginPath();
    ctx.arc(web.ax, web.ay, 3.5 + pop * 5, 0, Math.PI * 2);
    ctx.fill();
    if (pop > 0) {
      ctx.strokeStyle = rgba('242,247,255', pop * 0.8);
      ctx.lineWidth = 2;
      for (var i = 0; i < 5; i++) {
        var a = i * 1.257 + web.age * 3;
        ctx.beginPath();
        ctx.moveTo(web.ax, web.ay);
        ctx.lineTo(web.ax + Math.cos(a) * (6 + pop * 12), web.ay + Math.sin(a) * (6 + pop * 12));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  }

  /* ---- the figure ------------------------------------------------------ */
  function limb(ctx, x0, y0, x1, y1, x2, y2, wdt, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = wdt;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  /* Which row and frame of the body sheet the current state wants. The state
   * machine is the same one the primitive figure reads, so a skinned player
   * animates off exactly the same signals. */
  function playerCell(p, m) {
    var rows = m.rows || {}, counts = m.counts || {};
    function cell(k, i) { return { row: rows[k] || 0, col: Math.min(i, (counts[k] || 1) - 1) }; }
    if (p.sliding) return cell('slide', 0);
    if (p.swinging()) return cell('swing', p.vx >= 0 ? 0 : 1);
    if (!p.grounded) return cell('air', p.vy < 0 ? 0 : 1);
    if (Math.abs(p.vx) > 20) {
      var n = counts.run || 1;
      // runPhase advances with speed and cycles every 2*PI
      return cell('run', Math.floor((p.runPhase / (Math.PI * 2)) * n) % n);
    }
    return cell('idle', 0);
  }

  function drawPlayerSkin(ctx, p, time, m, a) {
    var cx = ix(p, a) + p.w * 0.5, cy = iy(p, a) + p.h * 0.5;
    var rot = M.clamp(p.lean * 0.55, -0.8, 0.8);
    var flick = p.invuln > 0 && Math.floor(time * 22) % 2 === 0;
    var c = playerCell(p, m);

    ctx.save();
    // rotate and squash about the body centre, exactly as the primitive does,
    // then hand the sprite a box in local space
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    var sq = 1 + p.landImpact * 0.35;
    ctx.scale(1 + p.landImpact * 0.3, 1 / sq);
    ctx.globalAlpha = (flick ? 0.45 : 1) * fadeBy;

    var box = { x: -p.w * 0.5, y: -p.h * 0.5, w: p.w, h: p.h };
    Skin.drawFrame(ctx, 'player.body', box, c.row, c.col, p.facing < 0);

    /* The lead arm points down the web line. It is a big part of reading
     * where your rope is going, so it is rotated separately rather than
     * baked into the sheet. */
    if (Skin.has('player.arm')) {
      var a = p.armAim - rot;
      Skin.drawPivot(ctx, 'player.arm', 0, -p.h * 0.18, a, 1,
        Math.cos(a) < 0);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function swingingFree(p) { return !p.web && !p.grounded && !p.sliding; }

  function drawPlayer(ctx, p, time, a) {
    a = a == null ? 1 : a;
    var pm = Skin.enabled && Skin.has('player.body') ? Skin.meta('player.body') : null;
    if (pm) { drawPlayerSkin(ctx, p, time, pm, a); return; }

    var tint = tintOf(p);
    var cx = ix(p, a) + p.w * 0.5, cy = iy(p, a) + p.h * 0.5;
    var rot = M.clamp(p.lean * 0.55, -0.8, 0.8);
    var flick = p.invuln > 0 && Math.floor(time * 22) % 2 === 0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    // squash on landing, stretch along the fall
    var sq = 1 + p.landImpact * 0.35, st = swingingFree(p) ? M.clamp(Math.abs(p.vy) / 1500, 0, 1) * 0.16 : 0;
    ctx.scale((1 + p.landImpact * 0.3) * (1 - st), (1 + st) / sq);
    ctx.globalAlpha = (flick ? 0.45 : 1) * fadeBy;

    var f = p.facing;
    var swinging = p.swinging();

    // legs
    if (p.grounded && Math.abs(p.vx) > 20) {
      var s1 = Math.sin(p.runPhase), s2 = Math.sin(p.runPhase + Math.PI);
      limb(ctx, 0, 5, s1 * 5, 11, s1 * 9, 16, 5, tint.dark);
      limb(ctx, 0, 5, s2 * 5, 11, s2 * 9, 16, 5, tint.dark);
    } else if (swinging) {
      var tr = M.clamp(-p.vx / 700, -1, 1);
      limb(ctx, 0, 5, -f * 3 + tr * 4, 11, -f * 7 + tr * 8, 15, 5, tint.dark);
      limb(ctx, 0, 5, -f * 1 + tr * 5, 12, -f * 3 + tr * 10, 17, 5, tint.dark);
    } else {
      limb(ctx, 0, 5, f * 4, 10, f * 2, 15, 5, tint.dark);
      limb(ctx, 0, 5, -f * 2, 11, -f * 6, 14, 5, tint.dark);
    }

    // torso
    ctx.fillStyle = tint.body;
    ctx.fillRect(-6, -10, 12, 17);
    ctx.fillStyle = P.accent;
    ctx.fillRect(-6, -4, 12, 3);
    ctx.fillStyle = tint.dark;
    ctx.fillRect(-6, 5, 12, 2);

    // arms — the lead arm points down the web line, the other trails
    var armA = p.armAim - rot;
    var ax1 = Math.cos(armA) * 8, ay1 = Math.sin(armA) * 8;
    var ax2 = Math.cos(armA) * 14, ay2 = Math.sin(armA) * 14;
    limb(ctx, 0, -6, ax1, -6 + ay1 * 0.8, ax2, -6 + ay2, 4.5, tint.body);
    var back = swinging ? -armA * 0.3 + 2.6 : (p.grounded ? Math.sin(p.runPhase + 1) * 0.8 + 2.2 : 2.0);
    limb(ctx, 0, -6, Math.cos(back) * 7 * f, -4 + Math.sin(back) * 6,
      Math.cos(back) * 12 * f, -2 + Math.sin(back) * 11, 4, tint.dark);

    // head
    ctx.fillStyle = P.head;
    ctx.beginPath();
    ctx.arc(0, -15, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.accent;
    ctx.beginPath();
    // the visor is the face: it widens in a fall, narrows at speed, and blinks
    var fallen = swingingFree(p) && p.vy > 0 ? M.clamp(p.vy / 1100, 0, 1) : 0;
    var vh = (time % 3.7 < 0.1) ? 0.6 : 2.6 + fallen * 2.2 - M.clamp((p.speed() - 700) / 900, 0, 1) * 0.9 * (1 - fallen);
    ctx.ellipse(f * 2, -15.5, 4.2 + fallen * 0.6, vh, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ---- fitting the window ------------------------------------------------
   * The HUD and the menus are laid out at one size and enlarged together on
   * big windows, so a 4K screen reads like a laptop. T.uiScale is how much. */
  T.crisp = function (want, dpr) { return Math.max(1, Math.round(want * dpr / 11)) * 11 / dpr; };
  T.uiScale = function (view) {
    var u = Math.max(Math.min(view.w / 1280, view.h / 720), Math.min(view.w / 700, view.h / 900));
    return u < 1.1 ? 1 : Math.min(3, u);
  };
  /* Room the touch buttons take, in page pixels: up from the bottom, in from
   * each side, and in from the top right corner. All zero with a mouse. */
  T.keep = { bottom: 0, stack: 0, left: 0, right: 0, corner: 0 };
  var NOKEEP = T.keep, HV = {};
  function hudView(view) {
    var u = T.uiScale(view), k = T.touch ? T.keep : NOKEEP;
    HV.u = u; HV.w = view.w / u; HV.h = view.h / u; HV.dpr = (view.dpr || 1) * u;
    HV.touch = !!T.touch;
    HV.tight = HV.w < 560;        // an upright phone: the clock gets its own row
    HV.bottom = k.bottom / u; HV.stack = k.stack / u; HV.left = k.left / u; HV.right = k.right / u; HV.corner = k.corner / u;
    return HV;
  }
  function hudSize(size) {
    var u = HV.u || 1;
    return T.crisp((size === 11 ? 14 : size) * u, Math.min(2, global.devicePixelRatio || 1)) / u;
  }
  function hudWidth(ctx, s, size) { ctx.font = fontStr(hudSize(size)); return ctx.measureText(s).width; }
  function hudLines(ctx, s, size, room) {
    var out = [], line = '';
    s.split(' ').forEach(function (w) {
      var next = line ? line + ' ' + w : w;
      if (line && hudWidth(ctx, next, size) > room) { out.push(line); line = w; } else line = next;
    });
    out.push(line);
    return out;
  }

  /* ---- HUD ------------------------------------------------------------- */
  function hudText(ctx, s, x, y, size, color, align, weight) {
    ctx.font = fontStr(hudSize(size), weight);
    ctx.textAlign = align || 'left';
    ctx.fillStyle = color;
    ctx.fillText(s, x, y);
  }

  /* ---- HUD -------------------------------------------------------------
   * Four corners and one hero, rather than the five competing zones this
   * used to have. At 1400px/s you get one glance, so each corner owns exactly
   * one question:
   *
   *   top-left     where am I            top-centre   the clock, and my pace
   *   bottom-left  how fast am I going   top-right    the thing this mode scores
   *   right edge   how high am I         (towers only)
   *
   * The slow-mo meter is deliberately NOT up here. It is a panic resource
   * spent mid-air, and your eyes are on the cursor when you need it, so it
   * rides the reticle instead — see drawReticle. */

  /* Pace, as position rather than arithmetic. Three bands for the three
   * medals and a marker for right now: you learn whether you are still on
   * gold without reading a number, which is the whole point mid-swing. */
  function drawParBar(ctx, view, world, t, ace) {
    var par = world.level.par;
    if (!par) return;
    var w = 220, h = 6, x = Math.round(view.w * 0.5 - w * 0.5), y = view.tight ? 104 : 66;
    var span = par[2] * 1.1;
    function px(v) { return Math.min(w, v / span * w); }

    ctx.fillStyle = 'rgba(6,7,15,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    var from = 0, cols = [P.gold, P.silver, P.bronze];
    for (var i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = cols[i];
      ctx.fillRect(x + from + (i ? 1 : 0), y, px(par[i]) - from - (i ? 1 : 0), h);
      from = px(par[i]);
    }
    ctx.globalAlpha = 1;
    var col = t <= par[0] ? P.gold : t <= par[1] ? P.silver : t <= par[2] ? P.bronze : P.hazard;
    ctx.fillStyle = col;
    ctx.fillRect(x, y, px(t), h);
    if (ace) { ctx.fillStyle = '#b892ff'; ctx.fillRect(Math.round(x + px(ace)) - 1, y - 4, 3, h + 8); }
    ctx.fillStyle = P.ink;
    ctx.fillRect(Math.round(x + px(t)) - 1, y - 3, 2, h + 6);
  }

  /* Altitude, for the towers. Two marks: where you are now, and the best this
   * session — the high-water mark is the only thing a lost climb leaves you.
   * Sits below the top-right corner so it never collides with it. */
  function drawAltimeter(ctx, view, world) {
    var h = Math.max(40, Math.min(320, view.h - 230, view.h - view.stack - (view.tight && view.touch ? 230 : 160))), x = view.w - 34, y = 110;
    var now = M.clamp(world.height() / world.level.climb, 0, 1);
    var best = M.clamp(world.sessionHeight() / world.level.climb, 0, 1);

    ctx.fillStyle = 'rgba(6,7,15,0.55)';
    ctx.fillRect(x - 2, y - 2, 12, h + 4);
    ctx.fillStyle = 'rgba(6,214,160,0.34)';
    ctx.fillRect(x, y + h * (1 - best), 8, h * best);
    ctx.fillStyle = P.body;
    ctx.fillRect(x, y + h * (1 - now), 8, h * now);

    // the session high-water mark, called out because a lost climb keeps it
    if (best - now > 0.02) {
      ctx.fillStyle = P.goal;
      ctx.fillRect(x - 4, Math.round(y + h * (1 - best)) - 1, 16, 2);
      hudText(ctx, M.metres(world.sessionHeight()) + 'm', x - 10, y + h * (1 - best) + 4, 11, P.goal, 'right');
    }
    hudText(ctx, 'ROOF', x + 12, y - 10, 11, HUD_DIM, 'right');
    hudText(ctx, M.metres(world.height()) + 'm', x + 12, y + h + 30, 22, P.ink, 'right');
  }

  var HUD_DIM = 'rgba(233,237,255,0.66)';

  function drawHud(ctx, view, world, ui) {
    var p = world.player;
    var t = world.displayTime();
    var mode = world.mode;

    // plummet: the screen stretches and reddens as a lost fall winds up.
    // Built once at full strength and faded with globalAlpha, exactly as the
    // vignette below does — a gradient object per frame is not free, and one
    // rebuilt only to vary its own stop opacities is pure waste.
    if (Q.flashes && world.plummet > 0.02) {
      var pl = world.plummet;
      if (plumKey !== view.h) {
        plumGrad = ctx.createLinearGradient(0, 0, 0, view.h);
        plumGrad.addColorStop(0, 'rgba(255,84,112,0.22)');
        plumGrad.addColorStop(0.4, 'rgba(255,84,112,0)');
        plumKey = view.h;
      }
      ctx.globalAlpha = pl;
      ctx.fillStyle = plumGrad;
      ctx.fillRect(0, 0, view.w, view.h);
      ctx.globalAlpha = 1;
      hudText(ctx, 'FALLING', view.w * 0.5, view.tight ? 160 : 108, 22,
        rgba('255,84,112', 0.85 * pl), 'center');
    }

    // slow-mo vignette
    var slow = 1 - M.clamp((world.timeScale - C.SLOWMO) / (1 - C.SLOWMO), 0, 1);
    if (Q.vignette && slow > 0.01) {
      // built at full strength once and faded with globalAlpha, rather than
      // rebuilt every frame just to vary the stop opacities
      /* Only where it shows. The glow is nothing at all across the middle of
       * the screen, and blending nothing over half a million pixels costs
       * exactly as much as blending something. Two side strips, baked at the
       * size they are drawn, are all of it that anybody can see. */
      var dpr = view.dpr || 1, sw = Math.ceil(Math.max(60, view.w * 0.5 - view.h * 0.5));
      var vkey = view.w + 'x' + view.h + '@' + dpr;
      if (vigKey !== vkey) {
        vigImg = vigImg || document.createElement('canvas');
        vigImg.width = Math.ceil(sw * dpr) * 2; vigImg.height = Math.ceil(view.h * dpr);
        for (var side = 0; side < 2; side++) {
          var vg = vigImg.getContext('2d');
          vg.setTransform(dpr, 0, 0, dpr, side ? vigImg.width * 0.5 - (view.w - sw) * dpr : 0, 0);
          var g = vg.createRadialGradient(view.w * 0.5, view.h * 0.5, view.h * 0.5, view.w * 0.5, view.h * 0.5, view.h * 0.92);
          g.addColorStop(0, 'rgba(60,110,255,0)');
          g.addColorStop(1, 'rgba(60,110,255,0.34)');
          vg.fillStyle = g;
          vg.fillRect(side ? view.w - sw : 0, 0, sw, view.h);
        }
        vigKey = vkey;
      }
      var hw = vigImg.width * 0.5, vhh = vigImg.height;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = slow;
      ctx.drawImage(vigImg, 0, 0, hw, vhh, 0, 0, hw, vhh);
      ctx.drawImage(vigImg, hw, 0, hw, vhh, Math.round(view.w * dpr) - hw, 0, hw, vhh);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    if (Q.flashes && world.flash > 0.004) {
      ctx.fillStyle = rgba('255,84,112', world.flash * 0.24);
      ctx.fillRect(0, 0, view.w, view.h);
    }

    /* ---- top centre: the clock is the hero ----------------------------
     * It is a speedrun game; nothing else on screen outranks the time. No
     * panel behind it — a filled box at the top of a dark game just adds
     * furniture. The digits carry a shadow instead so they hold over sky. */
    /* The shadow is DRAWN, not blurred.
     *
     * This used to set shadowBlur before the biggest text on screen, every
     * frame. A blur is a separable convolution over the glyphs' bounding box
     * and there is no cheap path for it without a GPU — on the machines this
     * pass is aimed at, that one property cost more than the entire rest of the
     * HUD put together. A dark copy two pixels down holds the digits over sky
     * just as well, and costs one more fillText. */
    var clockCol = world.state === 'clear' ? P.goal : P.ink;
    var clock = M.fmtTime(t);
    var cs = view.tight ? 33 : 44, cy = view.tight ? 92 : 50;
    hudText(ctx, clock, view.w * 0.5 + 3, cy + 3, cs, 'rgba(0,0,0,0.75)', 'center');
    hudText(ctx, clock, view.w * 0.5, cy, cs, clockCol, 'center');
    if (world.penalty > 0) {
      hudText(ctx, '+' + world.penalty.toFixed(0) + 's', view.w * 0.5 + (view.tight ? 95 : 126), cy, 22, P.hazard, 'left');
    }
    if (mode.scoring === 'medals') drawParBar(ctx, view, world, t, ui.ace);

    /* ---- top left: where am I ------------------------------------------ */
    // below the way home, which floats in the corner
    var bestSay = 'BEST ' + (ui.best ? M.fmtTime(ui.best) : '--:--.--');
    if (view.tight) hudText(ctx, bestSay, view.w * 0.5, 130, 11, HUD_DIM, 'center');
    else {
      hudText(ctx, world.level.name, 20, 82, view.w < 820 ? 11 : 22, P.ink);
      hudText(ctx, bestSay, 20, 102, 11, HUD_DIM);
    }

    /* ---- top right: whatever this mode actually scores you on ---------- */
    var rx = view.w - 20 - view.corner;
    if (mode.scoring === 'grade') {
      var air = world.airRatio();
      hudText(ctx, world.grade(), rx, view.tight ? 40 : 50, view.tight ? 33 : 44, air >= 0.92 ? P.gold : air > 0.8 ? P.goal : P.ink, 'right');
      hudText(ctx, 'AIR ' + Math.round(air * 100) + '%', rx, view.tight ? 60 : 72, 11, HUD_DIM, 'right');
    } else if (mode.scoring === 'medals' && world.deaths) {
      hudText(ctx, String(world.deaths), rx, 40, 33, P.hazard, 'right');
      hudText(ctx, world.deaths === 1 ? 'DEATH' : 'DEATHS', rx, 60, 11, HUD_DIM, 'right');
    }
    if (mode.scoring === 'altitude') drawAltimeter(ctx, view, world);

    /* ---- bottom left: momentum, and the chain that is feeding it -------- */
    var sp = M.clamp(p.speed() / 1300, 0, 1), by = view.h - 30;
    // thumbs own the bottom corners on a touch screen, so it moves up top
    if (view.touch) by = view.tight ? 146 : 116;
    ctx.fillStyle = 'rgba(6,7,15,0.55)';
    ctx.fillRect(18, by - 2, 136, 10);
    ctx.fillStyle = sp > 0.82 ? P.accent : P.body;
    ctx.fillRect(20, by, 132 * sp, 6);
    if (ui.chain > 1) {
      hudText(ctx, 'x' + ui.chain, 20, view.touch ? by + 38 : by - 12, 33, ui.chain >= 10 ? P.accent : ui.chain >= 5 ? P.gold : P.ink);
    }

    // death curtain: brief, and it says why
    if (world.state === 'dead') {
      var k = M.clamp(world.deathTimer / C.DEATH_RESPAWN, 0, 1);
      // the wash is the only part that flashes; the word DEAD always shows,
      // so turning flashes off never costs you information
      if (Q.flashes) {
        ctx.fillStyle = rgba('120,10,26', 0.24 * k);
        ctx.fillRect(0, 0, view.w, view.h);
      }
      // in co-op it matters who it was, and it matters that it is not personal
      if (world.players.length > 1) {
        hudText(ctx, 'TEAM RESET', view.w * 0.5, view.h * 0.5 - 6, 33, P.hazard, 'center');
        if (world.diedTo) {
          hudText(ctx, world.diedTo.name + ' went down. Everyone back to the start.',
            view.w * 0.5, view.h * 0.5 + 24, 11, P.ink, 'center');
        }
      } else if (Q.pops === false) {
        // with the pops on, the word is already where you died
        hudText(ctx, 'DEAD', view.w * 0.5, view.h * 0.5 - 6, 44, P.hazard, 'center');
      }
    }

    if (ui.match) drawMatchHud(ctx, view, world, ui);

    /* ---- bottom centre: the map says its name, then its one piece of
     * advice, then gets out of the way for good. */
    if (world.state === 'playing' && !world.deaths && world.runTime < 6) {
      var ra = world.runTime;
      /* Between the thumbs if there is room for words there, above them if
       * not. Long names shrink and long advice takes more lines. */
      var side = Math.max(view.left, view.right), room = view.w - 2 * side - 40, lift = 0;
      if (side && room < 240) { room = view.w - 32; lift = view.bottom; }
      var hint = Q.hints && !ui.teach && world.level.hint ? hudLines(ctx, T.words(world.level.hint), 11, Math.min(room, 900)) : null;
      var lh = Math.round(hudSize(11) * 1.4), low = view.h - 30 - lift - (hint ? (hint.length - 1) * lh : 0);
      if (ra < 1.9) {
        var ns = 44;
        while (ns > 11 && hudWidth(ctx, world.level.name, ns) > room) ns -= 11;
        var tin = 1 - Math.pow(1 - M.clamp(ra / 0.28, 0, 1), 3);
        ctx.globalAlpha = tin * M.clamp((1.9 - ra) / 0.4, 0, 1);
        hudText(ctx, world.level.name, view.w * 0.5 + 4, low - 32 + (1 - tin) * 30, ns, '#06070f', 'center');
        hudText(ctx, world.level.name, view.w * 0.5, low - 36 + (1 - tin) * 30, ns, P.ink, 'center');
        ctx.globalAlpha = 1;
      }
      if (hint) {
        ctx.globalAlpha = M.clamp((6 - ra) / 1.5, 0, 1);
        for (var hi = 0; hi < hint.length; hi++) {
          hudText(ctx, hint[hi], view.w * 0.5 + 1, low + hi * lh + 1, 11, '#06070f', 'center');
          hudText(ctx, hint[hi], view.w * 0.5, low + hi * lh, 11, P.ink, 'center');
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  /* ---- the match layer --------------------------------------------------
   * Everything a HUD needs to say that is about the ROOM rather than about
   * the run: who is still out there, how long until the round starts, and
   * whether the game is waiting on somebody's packets.
   *
   * All of it is drawn from simulation state, which is why it needs no
   * network messages of its own — the countdown is a tick count every client
   * arrives at independently. */
  function drawMatchHud(ctx, view, world, ui) {
    var match = ui.match, cx = view.w * 0.5, i, p;

    /* Waiting on the room. This is the one honest thing a lockstep game must
     * tell you: nobody is being predicted, so if a packet is late everyone
     * holds. Saying so beats a silent freeze that reads as a crash. */
    if (ui.stalled) {
      ctx.fillStyle = 'rgba(6,8,16,0.55)';
      ctx.fillRect(cx - 150, view.h - 78, 300, 26);
      hudText(ctx, 'WAITING FOR THE OTHER PLAYERS', cx, view.h - 60, 11,
        P.gold, 'center', '');
    }

    if (match.state === 'countdown') {
      var secs = Math.ceil(match.timer / C.TICK_HZ);
      var frac = (match.timer % C.TICK_HZ) / C.TICK_HZ;
      ctx.save();
      ctx.globalAlpha = 0.35 + frac * 0.65;
      hudText(ctx, secs > 0 ? String(secs) : 'GO', cx, view.h * 0.5, 99,
        secs > 0 ? P.ink : P.goal, 'center');
      ctx.restore();
      hudText(ctx, world.rules.name + ' · ' + world.level.name, cx, view.h * 0.5 + 44,
        11, 'rgba(233,237,255,0.6)', 'center', '');
      if (match.roundCount > 1) {
        hudText(ctx, 'ROUND ' + (match.round + 1) + ' OF ' + match.roundCount,
          cx, view.h * 0.5 + 66, 11, P.gold, 'center', '');
      }
      return;
    }

    if (match.state === 'intermission') {
      var last = match.rounds[match.rounds.length - 1];
      ctx.fillStyle = 'rgba(6,7,15,0.72)';
      ctx.fillRect(0, 0, view.w, view.h);
      var final = match.round + 1 >= match.roundCount;
      hudText(ctx, final ? 'MATCH OVER' : 'ROUND ' + (match.round + 1) + ' DONE',
        cx, view.h * 0.5 - 90, 33, P.ink, 'center');
      if (last) {
        var rows = last.scores.slice().sort(function (a, b) {
          if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
          return a.time - b.time;
        });
        for (i = 0; i < rows.length; i++) {
          var name = world.players[rows[i].index]
            ? world.players[rows[i].index].name : 'P' + (rows[i].index + 1);
          var y = view.h * 0.5 - 46 + i * 22;
          hudText(ctx, (i + 1) + '.  ' + name, cx - 120, y, 11,
            rows[i].index === world.localIndex ? P.goal : P.ink, 'left');
          hudText(ctx, rows[i].dnf ? 'DNF' : M.fmtTime(rows[i].time), cx + 120, y, 11,
            rows[i].dnf ? P.hazard : P.ink, 'right');
        }
      }
      hudText(ctx, final ? 'RESULTS COMING UP' :
        'NEXT ROUND IN ' + Math.ceil(match.timer / C.TICK_HZ),
      cx, view.h * 0.5 + 110, 11, 'rgba(233,237,255,0.55)', 'center', '');
      return;
    }

    // running: the lobby down the right-hand side, in slot order
    var n = world.players.length;
    if (n < 2) return;
    var bx = view.w - 18, by = 92;
    for (i = 0; i < n; i++) {
      p = world.players[i];
      var col = p.index === world.localIndex ? SLOT_TINTS[i % SLOT_TINTS.length].body
        : 'rgba(233,237,255,0.6)';
      var mark = p.finished ? '✓' : p.out ? '✕' : p.gone ? '-' : '·';
      var t = p.finished ? M.fmtTime(p.finishTime + p.penalty)
        : p.out ? 'OUT' : '';
      hudText(ctx, mark + ' ' + p.name, bx - 62, by + i * 17, 11,
        p.out || p.gone ? 'rgba(233,237,255,0.5)' : col, 'right', '');
      hudText(ctx, t, bx, by + i * 17, 11,
        p.finished ? P.goal : 'rgba(233,237,255,0.6)', 'right', '');
    }
    if (match.roundCount > 1) {
      hudText(ctx, 'ROUND ' + (match.round + 1) + '/' + match.roundCount,
        bx, by - 18, 11, P.gold, 'right', '');
    }
  }

  /* ---- crosshair ------------------------------------------------------- */
  function drawReticle(ctx, world, aim, view) {
    var p = world.player;
    /* Two points, and the difference between them is the whole story. The
     * crosshair stays under the cursor, because that is where the hand is and
     * dragging it around would feel like the mouse was fighting back. The shot
     * line comes off the ASSISTED point, because that is where the web is
     * actually going — a crosshair that shows an unassisted line while the
     * game quietly fires somewhere else is the one thing aim assist must never
     * do. When they disagree, the gap is drawn. */
    var ax = aim.x == null ? aim.wx : aim.x;
    var ay = aim.y == null ? aim.wy : aim.y;
    /* Range is judged on the assisted point too, not the cursor. Aim past an
     * anchor with assist on and the cursor is out of range while the shot is
     * not: greying the crosshair there would report "too far" about a web that
     * would have connected. */
    var d = M.len(ax - p.cx(), ay - p.cy()) || 1;
    var inRange = d <= C.WEB_RANGE;
    var hit = world.previewShot(ax, ay);
    var col = !inRange ? 'rgba(233,237,255,0.3)'
      : hit && hit.kind === 'anchor' ? P.anchor
        : hit && hit.kind === 'enemy' ? (hit.ref.webbable ? P.web : P.hazard)
          : 'rgba(233,237,255,0.45)';

    // the shot line, so free-aim reads before you commit
    if (hit) {
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(p.cx(), p.cy());
      ctx.lineTo(hit.x, hit.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hit.x, hit.y, 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* The correction, shown rather than hidden: a short arc from the cursor to
     * where the shot is really pointed. Somebody playing with assist on should
     * always be able to see how much of the shot was theirs. */
    if (aim.res && aim.res.pulled) {
      ctx.strokeStyle = P.web;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(aim.wx, aim.wy);
      ctx.lineTo(ax, ay);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(ax, ay, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    var r = 10;
    ctx.beginPath();
    ctx.arc(aim.wx, aim.wy, r, 0.4, 1.17);
    ctx.arc(aim.wx, aim.wy, r, 1.97, 2.74);
    ctx.arc(aim.wx, aim.wy, r, 3.54, 4.31);
    ctx.arc(aim.wx, aim.wy, r, 5.11, 5.88);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(aim.wx - 1.5, aim.wy - 1.5, 3, 3);

    /* Slow-mo charge, as a ring around the crosshair.
     *
     * It used to be a bar under the clock, which is the one place you are
     * guaranteed NOT to be looking: this is a reflex resource you spend while
     * falling, and in a free-aim game your eyes are locked to the cursor. Put
     * the meter where the eyes already are and it needs no glance at all.
     * Empty and locked out reads as a full red ring — unmissable, and it is
     * the only time the reticle ever goes solid. */
    if (world.mode.slowmo === 'meter') {
      var ch = M.clamp(world.slowCharge, 0, 1);
      var rr = r + 6;
      if (world.slowLock) {
        ctx.strokeStyle = 'rgba(255,84,112,0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(aim.wx, aim.wy, rr, 0, Math.PI * 2);
        ctx.stroke();
      } else if (ch < 0.999 || world.slowActive) {
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(aim.wx, aim.wy, rr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = world.slowActive ? '#cfe6ff' : P.slow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(aim.wx, aim.wy, rr, -Math.PI / 2, -Math.PI / 2 + ch * 6.283);
        ctx.stroke();
      }
    }
    if (p.missCd > 0) {
      ctx.strokeStyle = 'rgba(255,84,112,0.8)';
      ctx.beginPath();
      ctx.arc(aim.wx, aim.wy, 15, -Math.PI / 2, -Math.PI / 2 + (p.missCd / C.WEB_MISS_CD) * 6.283);
      ctx.stroke();
    }
  }

  /* ---- everybody else ---------------------------------------------------
   * A remote body is the same figure at reduced opacity with a name over it.
   * The dimming is the design intent from the original notes — other people
   * read as present but not as YOU — and it doubles as the answer to the
   * practical question a co-op player asks forty times a run, which is "which
   * one am I". A finished body gets a tick instead of a name so the room can
   * see who is already home. */
  /* A name is a fixed string measured against a fixed font, so measure it once
   * — but only once the font it will actually be drawn in has arrived. The
   * webfont loads after this module does, and a width measured against the
   * fallback would otherwise be frozen in for the session, sizing every name
   * plate wrong. */
  var tagW = {};
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { tagW = {}; }, function () { });
  }
  var _obox = { x: 0, y: 0, w: 0, h: 0 };

  function drawTag(ctx, p, a, alpha, label, colour) {
    var x = ix(p, a) + p.w * 0.5, y = iy(p, a) - 12;
    ctx.globalAlpha = alpha;
    ctx.font = fontStr(11);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,8,16,0.55)';
    var wdt = tagW[label];
    if (wdt === undefined) wdt = tagW[label] = ctx.measureText(label).width + 8;
    ctx.fillRect(x - wdt * 0.5, y - 9, wdt, 12);
    ctx.fillStyle = colour;
    ctx.fillText(label, x, y);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  function drawOther(ctx, p, time, a, vis, alpha, label, tint) {
    _obox.x = ix(p, a) - 40; _obox.y = iy(p, a) - 40;
    _obox.w = p.w + 80; _obox.h = p.h + 80;
    if (!visible(vis, _obox)) return;
    fadeBy = alpha; tintAs = tint || null;
    drawWeb(ctx, p, time, a);
    drawPlayer(ctx, p, time, a);
    fadeBy = 1;
    if (label) {
      drawTag(ctx, p, a, Math.min(1, alpha + 0.35),
        p.finished ? '✓ ' + label : label, tintOf(p).body);
    }
    tintAs = null;
  }

  /* ---- top level ------------------------------------------------------- */
  function draw(ctx, view, world, cam, ui) {
    var level = world.level;
    if (view.dpr && view.dpr !== fontDpr) { fontDpr = view.dpr; fontCache = {}; tagW = {}; }
    buildLayers(level, level.id);
    var time = ui.time;
    var alpha = ui.alpha == null ? 1 : M.clamp(ui.alpha, 0, 1);
    // pixel art must not be filtered; set once a frame since the flag is
    // context state and the transform stack below does not preserve intent
    ctx.imageSmoothingEnabled = !!Q.smoothing;

    var alt = level.axis === 'y'
      ? M.clamp((level.baseY - cam.y) / level.climb, 0, 1) : 0;
    drawBackground(ctx, view, cam, level, alt);

    var vw = view.w / cam.zoom, vh = view.h / cam.zoom;
    var vis = {
      x0: cam.x - vw * 0.5 - 80, x1: cam.x + vw * 0.5 + 80,
      y0: cam.y - vh * 0.5 - 80, y1: cam.y + vh * 0.5 + 80
    };

    ctx.save();
    ctx.translate(view.w * 0.5, view.h * 0.5);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x + cam.shakeX, -cam.y + cam.shakeY);

    drawSolids(ctx, level, vis);
    drawHazards(ctx, level, vis, time);
    drawBoosts(ctx, level, vis, time);
    drawAnchors(ctx, level, vis, time, world.player, ui.teach);
    if (visible(vis, level.goal)) drawGoal(ctx, level.goal, time);
    if (T.Lab) T.Lab.draw(ctx, world, time);

    for (var i = 0; i < world.enemies.length; i++) {
      var e = world.enemies[i];
      if (!visible(vis, e.box())) continue;
      drawEnemy(ctx, e, time, world);
    }
    drawWebShots(ctx, world, vis);
    drawBullets(ctx, world, time, vis);

    FX.draw(ctx, vis);

    /* Order matters: everyone else first, then the ghost, then you on top.
     * At full opacity over a dimmed crowd, the local body is never the one
     * you lose track of in a pile-up. */
    var me = world.player, i;
    for (i = 0; i < world.players.length; i++) {
      if (world.players[i] !== me) {
        drawOther(ctx, world.players[i], time, alpha, vis, REMOTE_ALPHA,
          world.players[i].name);
      }
    }
    if (ui.ghost && ui.ghost.world !== world) {
      drawOther(ctx, ui.ghost.player(), time, alpha, vis, GHOST_ALPHA,
        ui.teach ? null : ui.ghostLabel, GHOST_TINT);
    }
    /* Dead: you are in pieces, and js/juice.js has them. Out the door: a step
     * into the light and gone. Otherwise, you. */
    if (world.state !== 'dead' && !(ui.exit >= 1)) {
      if (Juice) Juice.drawBack(ctx, Skin.enabled && Skin.has('player.body'));
      drawWeb(ctx, me, time, alpha);
      if (ui.exit > 0) {
        var g = level.goal, ek = 1 - ui.exit;
        ctx.save();
        ctx.translate(g.x + g.w * 0.5, g.y + g.h * 0.62);
        ctx.scale(ek, ek);
        ctx.translate(-(me.cx() + (g.x + g.w * 0.5 - me.cx()) * ui.exit), -(me.cy() + (g.y + g.h * 0.62 - me.cy()) * ui.exit));
        drawPlayer(ctx, me, time, 1);
        ctx.restore();
      } else drawPlayer(ctx, me, time, alpha);
    }
    if (Juice) Juice.drawFront(ctx);
    if (ui.teach) drawTeach(ctx, me, ui.teach, alpha, time, cam, view);
    if (ui.aim && world.state === 'playing' && me.active()) {
      drawReticle(ctx, world, ui.aim, view);
    }

    ctx.restore();

    if (Juice && world.state === 'playing') Juice.drawSpeed(ctx, view, me, time);
    if (!ui.attract && !ui.quiet) {
      var hv = hudView(view);
      ctx.save();
      ctx.scale(hv.u, hv.u);
      drawHud(ctx, hv, world, ui);
      ctx.restore();
      if (T.Lab) T.Lab.hud(ctx, view, world);
    }
  }

  /* ---- being shown how --------------------------------------------------
   * One instruction at a time, over your own head, where you are looking. */
  function drawTeach(ctx, p, t, a, time, cam, view) {
    var x = ix(p, a) + p.w * 0.5, y = iy(p, a) - 40 + Math.sin(time * 5) * 2, i, w = 0, k;
    ctx.font = fontStr(22);
    ctx.textAlign = 'left';
    for (i = 0; i < t.say.length; i++) w += ctx.measureText(t.say[i][0]).width + (t.say[i][1] ? 18 : 0) + 12;
    // never smaller than 16 on the glass, and never off the side of it
    var half = view.w * 0.5 / cam.zoom, big = Math.min(Math.max(1, 16 / 22 / cam.zoom), (half - 8) * 2 / w);
    k = half - w * big * 0.5 - 8;
    x = M.clamp(x, cam.x - k, cam.x + k);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(big, big);
    x = -(w - 12) * 0.5; y = 0;
    for (i = 0; i < t.say.length; i++) {
      k = ctx.measureText(t.say[i][0]).width;
      if (t.say[i][1]) {                                 // a keycap
        ctx.fillStyle = '#06070f'; ctx.fillRect(x - 2, y - 24, k + 22, 36);
        ctx.fillStyle = P.ink; ctx.fillRect(x, y - 22, k + 18, 30);
        ctx.fillStyle = '#06070f'; ctx.fillText(t.say[i][0], x + 9, y + 1);
        x += k + 30;
      } else {
        ctx.fillStyle = '#06070f'; ctx.fillText(t.say[i][0], x + 2, y + 3);
        ctx.fillStyle = t.hot ? P.gold : P.ink; ctx.fillText(t.say[i][0], x, y + 1);
        x += k + 12;
      }
    }
    ctx.restore();
  }

  T.FX = FX;
  T.Render = { draw: draw, resetLayers: function () { layerLevel = -1; } };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/attract.js */
/* attract.js: the game, playing itself behind the menus.
 *
 * The title of a swinging game used to be a black rectangle. This replays the
 * runs in js/demos.js through the real simulation and the real renderer, so
 * the first thing anyone sees is the thing they are about to do. Pointing at a
 * map card shows that map, which makes the level grid a preview as well.
 *
 * Silent, and it owns its own world and camera: nothing here can touch a run. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M;

  var REEL = ['fast/quickstep', 'fast/pendulum', 'classic/gauntlet', 'fast/nightshift', 'fast/halfpipe',
    'fast/overpass', 'fast/cradle', 'classic/rivet', 'fast/slingshot', 'fast/fuse', 'fast/ironlung'];

  var run = null, at = Math.floor(Math.random() * REEL.length), key = '';
  var cam = T.Cam.make(), acc = 0, fade = 0, hold = 0, pinned = false;
  var still = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function open(k, view) {
    var d = T.Demos && T.Demos.all[k], p = k.split('/');
    if (!d) return false;
    run = new T.Ghost.Replay({ seed: d.seed, level: p[1], mode: p[0], time: d.time, log: d.log });
    key = k; acc = 0; fade = 1; hold = 0;
    run.step();
    T.Cam.snap(cam, run.world, view);
    T.Juice.reset();
    T.FX.reset();
    if (still) for (var i = 0; i < 90; i++) run.step();      // one frame, mid-swing, and leave it there
    return true;
  }

  T.Attract = {
    cam: cam,
    world: function () { return run && run.world; },
    // a map card is under the cursor (or, with null, no longer is)
    show: function (modeId, levelId) {
      pinned = !!levelId;
      var k = modeId + '/' + levelId;
      if (pinned && k !== key && T.Demos && T.Demos.all[k]) { key = k; run = null; }
    },
    stop: function () { run = null; pinned = false; },

    /* Returns the world to draw, or null when there is nothing to show. */
    step: function (dt, view, drain) {
      if (!T.Demos) return null;
      if (!run && !open(key && pinned ? key : REEL[at++ % REEL.length], view)) return null;
      fade = Math.max(0, fade - dt * 2.4);
      if (!still) {
        acc = Math.min(0.1, acc + dt);
        while (acc >= C.TICK_DT) { acc -= C.TICK_DT; if (!run.step()) break; }
        drain(run.world);
      }
      if (run.done || run.world.state === 'clear') {
        hold += dt;
        if (hold > 0.7) fade = Math.min(1, fade + dt * 6);
        if (hold > 0.95) { var k = pinned ? key : REEL[at++ % REEL.length]; open(k, view); }
      }
      var alpha = M.clamp(acc / C.TICK_DT, 0, 1);
      T.Cam.follow(cam, run.world, view, alpha, dt);
      return run.world;
    },
    alpha: function () { return M.clamp(acc / C.TICK_DT, 0, 1); },
    fade: function () { return fade; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/teach.js */
/* teach.js: the first ninety seconds.
 *
 * The game used to explain itself in one line of small text at the bottom of
 * the screen, which faded after six seconds and was read by nobody. This shows
 * one instruction at a time over your own head, waits until you have actually
 * done it, and then never comes back.
 *
 * It only watches. Nothing here changes a run, and dying does not reset it. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M;
  var KEY = 'thwip.taught';

  var on = false, at = 0, x0 = null, best = 0, held = 0, out = { say: null, ring: null, hot: false };
  var SAY = {
    run: [['D', 1], ['run', 0]],
    jump: [['SPACE', 1], ['then', 0], ['CLICK', 1], ['the ring', 0]],
    hold: [['hold...', 0]],
    let: [['LET GO!', 0]],
    next: [['now the next one', 0]],
    done: [['that is the whole game', 0]]
  };

  var TAP = {
    run: [['\u2192', 1], ['run', 0]],
    jump: [['JUMP', 1], ['then', 0], ['TAP', 1], ['the ring', 0]]
  };
  function say(k) { return T.touch && TAP[k] || SAY[k]; }

  function store(v) { try { if (v) global.localStorage.setItem(KEY, v); return global.localStorage.getItem(KEY); } catch (e) { return '1'; } }

  // the ring a first-timer should shoot: ahead, above, and really hittable
  function ringFor(w) {
    var p = w.player, bestR = null, bs = 1e9, i, a, dx, dy, d, s, h;
    for (i = 0; i < w.level.anchors.length; i++) {
      a = w.level.anchors[i];
      if (a.solid || a.broken || (p.web && p.web.ref === a)) continue;
      dx = a.x + 17 - p.cx(); dy = a.y + 17 - p.cy(); d = M.len(dx, dy);
      if (dx < 30 || dy > -60 || d > C.WEB_RANGE + 60) continue;
      s = Math.abs(d - 310) - dx * 0.2;
      if (s >= bs) continue;
      h = w.previewShot(a.x + 17, a.y + 17);
      if (d < C.WEB_RANGE && (!h || h.ref !== a)) continue;
      bs = s; bestR = a;
    }
    return bestR;
  }

  T.Teach = {
    /* Only for somebody who has never cleared anything. */
    begin: function (cleared) {
      on = !store() && !cleared;
      at = 0; best = 0; x0 = null; held = 0;
    },
    active: function () { return on; },
    step: function (w, dt) {
      if (!on || w.level.axis === 'y') return;
      var p = w.player;
      if (x0 === null) x0 = p.cx();
      out.hot = false; out.ring = null; out.say = null;

      if (at === 0) {
        out.say = say('run');
        if (p.cx() - x0 > 70) at = 1;
      } else if (at === 1) {
        var r = ringFor(w);
        // nothing to shoot from here: say nothing rather than something wrong
        if (r) { out.say = say('jump'); out.ring = r; }
        if (p.web) { at = 2; held = 0; }
      } else if (at === 2) {
        held += dt;
        if (!p.web) {
          if (held > 0.25 && p.vy < 200) { best++; at = best >= 3 ? 4 : 3; held = 0; } else at = 1;
          return;
        }
        // past the low point and rising: this is the moment, so say so
        var go = p.web.theta * (p.vx >= 0 ? 1 : -1) > 0.22 && Math.abs(p.web.omega) > 0.2;
        out.say = go ? SAY.let : SAY.hold; out.hot = go;
      } else if (at === 3) {
        out.ring = ringFor(w);
        if (out.ring) out.say = SAY.next;
        if (p.web) { at = 2; held = 0; }
        if (p.grounded) at = 1;
      } else {
        held += dt;
        out.say = SAY.done;
        if (held > 1.6) { on = false; store('1'); }
      }
    },
    now: function () { return on && out.say ? out : null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/soundlab.js */
/* soundlab.js: the bottom half of the SOUND settings.
 *
 * Every sound in the game as a pad you can hit, the four tracks with a dial on
 * the intensity, and a microphone. Record a noise over any pad and the game
 * uses yours instead. The best sounds in games like this one were always
 * somebody's mouth. */
(function (global) {
  'use strict';
  var T = global.THWIP, A = T.Audio, Mu = T.Music;

  var busy = null;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function pad(name) {
    var b = A.bank[name], wrap = el('div', 'pad' + (A.isDubbed(name) ? ' dub' : ''));
    var hit = el('button', 'padhit', b.label), rec = el('button', 'padrec'), note = el('span', 'padnote');
    hit.addEventListener('click', function () { A.resume(); A.play(name); });
    function label() {
      var d = A.isDubbed(name);
      wrap.className = 'pad' + (d ? ' dub' : '');
      rec.textContent = d ? 'undo' : 'rec';
      rec.setAttribute('aria-label', (d ? 'Remove your recording of ' : 'Record your own ') + b.label);
      note.textContent = d ? 'yours' : '';
    }
    rec.addEventListener('click', function () {
      if (busy) return;
      if (A.isDubbed(name)) { A.undub(name); label(); A.play(name); return; }
      busy = name;
      wrap.classList.add('live');
      rec.textContent = 'go!';
      Mu.room('hush');              // or you would be recording the band
      A.record(name, 1.4).then(function () {
        label();
        A.play(name);
      }, function (e) {
        label();
        note.textContent = /denied|Permission|NotAllowed/i.test(String(e && (e.name + e.message))) ? 'mic blocked'
          : e && e.message === 'HEARD NOTHING' ? 'heard nothing' : 'no mic';
      }).then(function () { busy = null; wrap.classList.remove('live'); Mu.room('play'); });
    });
    label();
    wrap.appendChild(hit); wrap.appendChild(note); wrap.appendChild(rec);
    return wrap;
  }

  T.SoundLab = {
    build: function (host) {
      var h = el('div', 'sgroup', 'THE BAND');
      host.appendChild(h);
      var row = el('div', 'band');
      Object.keys(Mu.tracks).forEach(function (id) {
        var b = el('button', 'opt' + (Mu.current() === id ? ' on' : ''), Mu.tracks[id].name);
        b.addEventListener('click', function () {
          A.resume(); Mu.play(id);
          [].forEach.call(row.querySelectorAll('.opt'), function (o) { o.classList.toggle('on', o === b); });
        });
        row.appendChild(b);
      });
      var dial = el('label', 'slide dial'), r = document.createElement('input');
      r.type = 'range'; r.min = 0; r.max = 100; r.value = 0; r.setAttribute('aria-label', 'Intensity');
      r.addEventListener('input', function () {
        A.resume();
        r.style.setProperty('--v', r.value + '%');
        // the dial is a hand on the fader, so skip the slow release it has in play
        Mu.setIntensity(r.value / 100, 99);
      });
      dial.appendChild(el('span', 'exp', 'standing still')); dial.appendChild(r); dial.appendChild(el('span', 'exp', 'flying'));
      host.appendChild(row); host.appendChild(dial);

      host.appendChild(el('div', 'sgroup', 'HIT THINGS. RECORD OVER THEM.'));
      var g = el('div', 'pads');
      A.order.forEach(function (n) { if (A.bank[n].label) g.appendChild(pad(n)); });
      host.appendChild(g);
      host.appendChild(el('p', 'exp', 'Recordings stay in this browser and are never sent anywhere.'));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
/* net/code.js */
/* net/code.js — "192.168.1.24:8787" as something you can say out loud.
 *
 * Reading an IP address across a room is a bad time, and typing one is worse.
 * A code is the same address packed down to four or five characters, and it is
 * REVERSIBLE — there is no registry, no lookup, nothing to be up or down. The
 * code IS the address, written in a smaller alphabet.
 *
 * The packing leans on the fact that a LAN address is almost never arbitrary.
 * Three private ranges cover essentially every home and office network, so the
 * prefix costs two bits and the rest is just the host part:
 *
 *   0  192.168.a.b     16 bits
 *   1  10.a.b.c        24 bits
 *   2  172.(16-31).a.b 21 bits
 *   3  anything else   32 bits
 *
 * Plus one bit for "the port is not the default", which almost always leaves
 * 192.168.x.y at four characters. Crockford's base32 is the alphabet: no I, L,
 * O or U, so there is no 1/I or 0/O to mishear and no accidental words.
 *
 * Loaded by the browser as a plain script and by node as a module — the host
 * prints the code, the joiner types it, and both sides agree because it is the
 * same file. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.THWIP = root.THWIP || {};
    root.THWIP.Code = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null),
  function () {
    'use strict';

    var ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    var DEFAULT_PORT = 8787;

    // what a listener types vs what it looks like: I/L -> 1, O -> 0, U -> V
    var FIXUP = { I: '1', L: '1', O: '0', U: 'V' };

    function b32(v, len) {
      var s = '';
      while (v > 0) {
        s = ALPHABET.charAt(v % 32) + s;
        v = Math.floor(v / 32);
      }
      while (s.length < len) s = '0' + s;
      return s;
    }

    function unb32(s) {
      var v = 0, i, c, k;
      for (i = 0; i < s.length; i++) {
        c = s.charAt(i);
        if (FIXUP[c]) c = FIXUP[c];
        k = ALPHABET.indexOf(c);
        if (k < 0) return -1;
        v = v * 32 + k;
      }
      return v;
    }

    function parseIp(ip) {
      var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(ip || '').trim());
      if (!m) return null;
      var o = [+m[1], +m[2], +m[3], +m[4]];
      for (var i = 0; i < 4; i++) if (o[i] > 255) return null;
      return o;
    }

    /* ip + port -> code. Returns null for anything that is not an IPv4 host. */
    function encode(ip, port) {
      var o = parseIp(ip);
      if (!o) return null;
      port = port || DEFAULT_PORT;

      var pre, payload, bits;
      if (o[0] === 192 && o[1] === 168) {
        pre = 0; payload = o[2] * 256 + o[3]; bits = 16;
      } else if (o[0] === 10) {
        pre = 1; payload = (o[1] * 256 + o[2]) * 256 + o[3]; bits = 24;
      } else if (o[0] === 172 && o[1] >= 16 && o[1] <= 31) {
        pre = 2; payload = ((o[1] - 16) * 256 + o[2]) * 256 + o[3]; bits = 21;
      } else {
        pre = 3;
        payload = ((o[0] * 256 + o[1]) * 256 + o[2]) * 256 + o[3];
        bits = 32;
      }

      var hasPort = port !== DEFAULT_PORT ? 1 : 0;
      // value = prefix : hasPort : payload [: port]
      var v = payload;
      if (hasPort) v = v * 65536 + port;
      v += (pre * 2 + hasPort) * Math.pow(2, bits + (hasPort ? 16 : 0));

      var minLen = Math.ceil((bits + 3 + (hasPort ? 16 : 0)) / 5);
      return group(b32(v, minLen));
    }

    /* code -> {ip, port}, or null if it is not one. */
    function decode(code) {
      // canonicalise before anything looks at it, so the round-trip check
      // below compares like with like and a misheard O still resolves
      var s = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '')
        .replace(/[ILOU]/g, function (c) { return FIXUP[c]; });
      if (!s.length) return null;
      var v = unb32(s);
      if (v < 0) return null;

      // try each shape and keep the one whose header round-trips
      var shapes = [
        { pre: 0, bits: 16 }, { pre: 1, bits: 24 },
        { pre: 2, bits: 21 }, { pre: 3, bits: 32 }
      ];
      for (var i = 0; i < shapes.length; i++) {
        for (var hp = 0; hp < 2; hp++) {
          var bits = shapes[i].bits + (hp ? 16 : 0);
          var scale = Math.pow(2, bits);
          var head = Math.floor(v / scale);
          if (head !== shapes[i].pre * 2 + hp) continue;
          var rest = v - head * scale;
          var port = DEFAULT_PORT;
          if (hp) { port = rest % 65536; rest = Math.floor(rest / 65536); }
          if (hp && (port < 1 || port > 65535)) continue;
          var ip = unpackIp(shapes[i].pre, rest);
          if (!ip) continue;
          // a code is only valid if it encodes back to itself
          if (encode(ip, port) !== group(s)) continue;
          return { ip: ip, port: port };
        }
      }
      return null;
    }

    function unpackIp(pre, rest) {
      if (pre === 0) {
        if (rest > 65535) return null;
        return '192.168.' + ((rest >> 8) & 255) + '.' + (rest & 255);
      }
      if (pre === 1) {
        if (rest > 16777215) return null;
        return '10.' + ((rest >> 16) & 255) + '.' + ((rest >> 8) & 255) + '.' + (rest & 255);
      }
      if (pre === 2) {
        if (rest > 1048575 + 1048576) return null;
        return '172.' + (16 + ((rest >> 16) & 15)) + '.' + ((rest >> 8) & 255) + '.' + (rest & 255);
      }
      if (rest > 4294967295) return null;
      return [(rest / 16777216) & 255, (rest >> 16) & 255, (rest >> 8) & 255, rest & 255].join('.');
    }

    // a dash after the third character: five characters read as one lump
    function group(s) {
      return s.length > 4 ? s.slice(0, 3) + '-' + s.slice(3) : s;
    }

    /* What the join box accepts: a code, "1.2.3.4", "1.2.3.4:9000",
     * "ws://host:port" or a bare hostname. Everything ends up as {host, port}
     * for net/client.js to dial. */
    function resolve(text) {
      var s = String(text || '').trim();
      if (!s) return null;

      s = s.replace(/^wss?:\/\//i, '').replace(/^https?:\/\//i, '').replace(/\/.*$/, '');

      var m = /^([^\s:]+)(?::(\d{1,5}))?$/.exec(s);
      if (m && (parseIp(m[1]) || /[a-z]/i.test(m[1]) === false)) {
        if (parseIp(m[1])) {
          return { host: m[1], port: m[2] ? +m[2] : DEFAULT_PORT };
        }
      }
      // a hostname with a dot in it, or localhost
      if (m && /^[a-z0-9.\-]+$/i.test(m[1]) && (m[1].indexOf('.') >= 0 || m[1] === 'localhost')) {
        return { host: m[1], port: m[2] ? +m[2] : DEFAULT_PORT };
      }

      var d = decode(s);
      if (d) return { host: d.ip, port: d.port };
      return null;
    }

    return {
      DEFAULT_PORT: DEFAULT_PORT,
      encode: encode,
      decode: decode,
      resolve: resolve,
      parseIp: parseIp
    };
  });

;
/* net/client.js */
/* net/client.js — the lockstep client. One socket, one rule.
 *
 * The rule: this client may simulate tick N only once it holds every player's
 * input for tick N. Not an estimate, not the last input they sent, not a
 * prediction — the actual set, from the relay. There is no rollback here and
 * nothing to reconcile, because nothing is ever guessed. Every client runs the
 * same deterministic simulation over the same inputs and arrives at the same
 * world, which is the entire design (see tools/dettest.js for the proof, and
 * js/world.js for what "deterministic" cost).
 *
 * The price is that a stall belongs to everybody: if one player's packet is
 * late, every simulation waits. On a LAN that window is a millisecond or two,
 * and NET_DELAY ticks of input buffer swallow it whole — this client is always
 * sending input for a tick a few ahead of the one it is running, so ordinary
 * jitter is absorbed before anyone sees it. What it buys is worth it: nobody
 * is ever wrong, and nothing ever snaps to a corrected position, because there
 * are no corrections.
 *
 * It runs in the browser and in node without changes. tools/nettest.js drives
 * these exact code paths against the real relay over real sockets, which is
 * only meaningful because it is this file and not a test-shaped imitation.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.THWIP = root.THWIP || {};
    root.THWIP.Net = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null),
  function (root) {
    'use strict';

    function T() { return root.THWIP; }

    /* ---- session --------------------------------------------------------
     * handlers: onLobby, onStart, onEnd, onError, onClose, onDesync, onDrop
     */
    function Session(opts) {
      this.opts = opts || {};
      this.name = (this.opts.name || 'PLAYER').toUpperCase().slice(0, 12);
      this.h = this.opts.handlers || {};
      this.id = null;
      this.slot = -1;
      this.host = false;
      this.players = [];
      this.config = null;
      this.address = null;
      this.code = null;

      this.match = null;
      this.tick = 0;            // next tick to simulate
      this.sendTick = 0;        // next tick to send input for
      this.delay = (T().C.NET_DELAY) | 0;
      this.inbox = {};          // tick -> [[b,x,y], ...] in slot order
      this.drops = {};          // tick -> [slot, ...]
      this.stalled = false;     // waiting on somebody
      this.closed = false;
      this.error = null;
      this.desync = null;
      this._in = [];            // reusable input objects, one per slot
      this.keepUpAt = 0;        // wall time the fallback has simulated up to

      var WS = this.opts.WebSocket || root.WebSocket;
      if (!WS) throw new Error('no WebSocket implementation available');
      var self = this;
      this.ws = new WS(this.opts.url);
      /* The fallback's own clock. It must not be the socket: see keepUp. A
       * background tab has this throttled to about 1Hz, which is why keepUp
       * catches up by elapsed time rather than by a tick or two per wake. */
      this.beat = setInterval(function () { self.keepUp(); }, 16);

      this.ws.onopen = function () { self.send({ t: 'hello', name: self.name }); };
      this.ws.onmessage = function (ev) { self.receive(ev.data); };
      this.ws.onerror = function () {
        self.error = self.error || 'could not reach the relay';
        if (self.h.onError) self.h.onError(self.error);
      };
      this.ws.onclose = function () {
        self.closed = true;
        if (self.beat) { clearInterval(self.beat); self.beat = null; }
        if (self.h.onClose) self.h.onClose();
      };
    }

    Session.prototype.send = function (msg) {
      if (this.ws && this.ws.readyState === 1) {
        try { this.ws.send(JSON.stringify(msg)); } catch (e) { /* going away */ }
      }
    };

    /* Leaving means leaving. The match stops here rather than running on
     * through whatever is still in the inbox: those ticks were assembled
     * before the relay knew we were going, and simulating them would take
     * this client somewhere the room never goes — a fork nobody is watching,
     * but one that still reports checksums on the way out and looks exactly
     * like a real desync to everyone else. */
    Session.prototype.close = function () {
      this.send({ t: 'bye' });
      this.match = null;
      this.inbox = {};
      this.drops = {};
      if (this.beat) { clearInterval(this.beat); this.beat = null; }
      try { this.ws.close(); } catch (e) { /* already gone */ }
      this.closed = true;
    };

    Session.prototype.receive = function (raw) {
      var msg;
      try { msg = JSON.parse(String(raw)); } catch (e) { return; }
      var self = this;

      switch (msg.t) {
        case 'welcome':
          this.id = msg.id;
          this.host = !!msg.host;
          this.address = msg.address;
          this.port = msg.port;
          this.code = msg.code;
          break;

        case 'lobby':
          this.players = msg.players || [];
          this.config = msg.config || this.config;
          this.host = msg.host === this.id;
          this.slot = -1;
          this.players.forEach(function (p, i) { if (p.id === self.id) self.slot = i; });
          if (this.h.onLobby) this.h.onLobby(this);
          break;

        case 'start':
          this.beginMatch(msg);
          break;

        case 'in':
          this.inbox[msg.k | 0] = msg.v;
          this.keepUp();
          break;

        case 'drop':
          /* Applied on the tick the relay named, so every client retires the
           * body at the same moment. If that tick is somehow already behind
           * us, retire it now anyway: a body nobody ever retires means a round
           * with a win condition that can never be met, and a checksum
           * mismatch is at least loud. */
          if ((msg.k | 0) > this.tick) {
            (this.drops[msg.k | 0] || (this.drops[msg.k | 0] = [])).push(msg.slot | 0);
          } else {
            this.applyDrop(msg.slot | 0);
          }
          if (this.h.onDrop) this.h.onDrop(msg.slot | 0, msg.why);
          break;

        case 'end':
          this.endMatch(msg.why);
          break;

        case 'busy':
          this.error = msg.reason || 'the relay is busy';
          if (this.h.onError) this.h.onError(this.error);
          break;

        case 'desync':
          /* Should be unreachable: the sim is deterministic and the inputs are
           * identical, so there is nothing left to differ. If it ever fires it
           * is a real bug in the simulation, and the tick number is the whole
           * lead — hand it to tools/dettest.js and reproduce it offline. */
          this.desync = msg;
          if (this.h.onDesync) this.h.onDesync(msg);
          break;
      }
    };

    /* ---- the match ------------------------------------------------------ */

    Session.prototype.beginMatch = function (msg) {
      var cfg = msg.config || {};
      this.players = msg.players || this.players;
      var self = this;
      this.slot = -1;
      this.players.forEach(function (p, i) { if (p.id === self.id) self.slot = i; });
      if (this.slot < 0) this.slot = 0;

      this.delay = (msg.delay != null ? msg.delay : T().C.NET_DELAY) | 0;
      this.tick = 0;
      this.sendTick = 0;
      this.inbox = {};
      this.drops = {};
      this.stalled = false;
      this._in = [];

      this.match = new (T().Match)({
        rules: cfg.rules,
        modeId: cfg.modeId,
        levelId: cfg.levelId,
        rounds: cfg.rounds,
        seed: cfg.seed,
        players: this.players.length,
        localIndex: this.slot,
        names: this.players.map(function (p) { return p.name; })
      });
      this.config = cfg;
      this.reportedOver = false;
      if (this.h.onStart) this.h.onStart(this);

      /* Prime the input buffer here rather than waiting for the first frame.
       * Lockstep starts deadlocked otherwise: the relay cannot assemble tick
       * zero until every client has sent for it, and a client whose driver
       * has not run yet — a tab that is not in front, most obviously — never
       * sends. Once the first ticks are in flight the arriving broadcasts
       * keep the pump turning by themselves (see keepUp). */
      this.pump(0);
    };

    /* `match` means "a match is in progress" and goes null the moment one is
     * not, because that is what the lobby needs to know. The finished object
     * is kept as `lastMatch` — the results screen is read from it, and it is
     * still needed for a while after the relay has moved on. */
    Session.prototype.endMatch = function (why) {
      this.lastMatch = this.match || this.lastMatch;
      this.match = null;
      this.inbox = {};
      this.drops = {};
      if (this.h.onEnd) this.h.onEnd(why);
    };

    Session.prototype.setReady = function (on) { this.send({ t: 'ready', ready: !!on }); };
    Session.prototype.setConfig = function (cfg) { this.send({ t: 'config', config: cfg }); };
    Session.prototype.startMatch = function () { this.send({ t: 'start' }); };

    /* One tick's worth of local input, from whatever the driver is using for a
     * keyboard. Packed here — rounded, bit-masked — so what goes on the wire
     * is exactly what goes into the simulation, with no float left over to
     * differ between machines. */
    Session.prototype.sendInput = function (tick) {
      var inp = this.opts.input ? this.opts.input(tick) : null;
      this.send({ t: 'in', k: tick, v: T().Proto.pack(inp) });
    };

    /* What a frame loop calls: "I am awake, give me up to n ticks."
     *
     * Anything that owns a loop should come through here rather than calling
     * pump() directly, because this is also what tells the fallback timer to
     * stand down. A driver that pumps behind its back gets both of them
     * stepping the same world — still in lockstep, since neither can outrun
     * the inputs, but at a pace nobody chose. */
    Session.prototype.drive = function (maxTicks) {
      this.lastDriverPump = Date.now();
      return this.pump(maxTicks);
    };

    /* Stay `delay` ticks ahead with our own input, so a late packet from
     * anyone else has a few ticks of slack to arrive in. */
    Session.prototype.topUp = function () {
      while (this.sendTick <= this.tick + this.delay) {
        this.sendInput(this.sendTick++);
      }
    };

    /* Advance up to `maxTicks` ticks, and never further than the inputs allow.
     * Returns how many actually ran; the driver uses that to know whether it
     * is keeping up or waiting on the room. */
    Session.prototype.pump = function (maxTicks) {
      if (!this.match) return 0;
      var C = T().C, Proto = T().Proto;

      this.topUp();

      // maxTicks 0 means "send, but do not simulate" — used to prime the
      // buffer at match start, so `|| 1` would be exactly wrong here
      var limit = maxTicks == null ? 1 : maxTicks;
      var ran = 0, i, frame;
      while (ran < limit) {
        frame = this.inbox[this.tick];
        if (!frame) break;                       // the room is not ready

        var leaving = this.drops[this.tick];
        if (leaving) {
          for (i = 0; i < leaving.length; i++) this.applyDrop(leaving[i]);
          delete this.drops[this.tick];
        }

        for (i = 0; i < frame.length; i++) {
          this._in[i] = Proto.unpack(frame[i], this._in[i] || {});
        }
        this._in.length = frame.length;

        this.match.tick(this._in);
        delete this.inbox[this.tick];
        this.tick++;
        ran++;
        /* Every tick simulated moves the send horizon up with it. Topping up
         * only on the way into pump() would cap a single call at delay+1
         * ticks, however much time it was given — and a throttled tab, which
         * gets one wake-up a second, would hold the whole room to four ticks a
         * second no matter how large its catch-up budget was. */
        this.topUp();
        if (this.h.onTick) this.h.onTick(this);

        if (this.tick % C.NET_HASH_EVERY === 0 && this.match.world) {
          this.send({ t: 'hash', k: this.tick, h: this.match.world.hash() });
        }
        if (this.match.done() && !this.reportedOver) {
          this.reportedOver = true;
          this.send({ t: 'over' });
          break;
        }
      }

      /* "Waiting for the room" has to mean waiting, not merely "this call had
       * nothing to do". At 60Hz the driver asks for a tick far more often than
       * ticks arrive, so a per-call flag would sit on permanently and the
       * player would learn to ignore the one message that matters. It only
       * lights after a sustained block. */
      if (ran) this.lastProgress = Date.now();
      else if (!this.lastProgress) this.lastProgress = Date.now();
      this.stalled = !this.match.done() &&
        (Date.now() - this.lastProgress) > 400;
      return ran;
    };

    /* Keep up even when the driver cannot.
     *
     * The game pumps from requestAnimationFrame, and a browser throttles that
     * to a crawl the moment its tab is not the one you are looking at — which
     * in lockstep is not one player's problem, it is everybody's: the room
     * cannot advance past a tick that one client has not sent input for. That
     * is precisely the situation two tabs on one machine are in for the whole
     * match, and the one an alt-tab creates in a real game.
     *
     * So when the driver goes quiet we run the simulation from a timer of our
     * own instead. The world advances; only the drawing stops, which is the
     * correct thing to lose when nobody is watching.
     *
     * Two things here are load-bearing, and each one is a bug in the other
     * direction if you get it wrong.
     *
     * The clock must not be the socket. A message tells us we are alive, not
     * how much time has passed, so pumping a fixed number of ticks per message
     * makes the room's speed a function of its own traffic — and that loop
     * closes on itself, because every tick we run sends an input, which lands
     * on the other client, which runs more ticks, which sends more inputs. Two
     * backgrounded tabs will burn a quarter of an hour of match time in four
     * seconds that way: the round limit expires, everyone takes a DNF, and the
     * clock on the results screen is fiction. So we catch up by ELAPSED TIME,
     * and owe the simulation exactly the ticks real seconds have earned.
     * Reading the wall clock costs us no determinism: it decides WHEN to step,
     * never what a step computes. The tick itself sees only its input frame.
     *
     * And we must send even when we owe nothing. The relay cannot assemble a
     * tick until every client has sent for it, so a client that wakes, finds
     * no time owed and returns without topping up its send window has gone
     * silent — and a silent client stalls the room and is dropped after
     * NET_TIMEOUT. pump(0) sends without simulating, which is exactly the
     * no-time-owed case.
     *
     * The catch-up cap is generous on purpose. A background tab has timers
     * throttled to roughly 1Hz, so a wake may legitimately owe a full second
     * of ticks; capping near a frame's worth would run the room in slow motion
     * instead. It is a bound on a resume-from-suspend lurch, not a rate. */
    Session.prototype.keepUp = function () {
      if (!this.match) return;
      var C = T().C, ms = C.TICK_DT * 1000;
      var now = Date.now();

      /* The driver is awake and pumping on its own. Drop the credit so that
       * going quiet later starts counting from then, not from the last time
       * this tab happened to be in front. */
      if (now - (this.lastDriverPump || 0) < 250) { this.keepUpAt = 0; return; }

      if (!this.keepUpAt) this.keepUpAt = now - ms;
      var owed = Math.floor((now - this.keepUpAt) / ms);
      if (owed < 0) owed = 0;
      if (owed > C.NET_CATCHUP_MAX) owed = C.NET_CATCHUP_MAX;
      this.keepUpAt += owed * ms;   // time past the cap is dropped, not banked
      this.pump(owed);
    };

    /* Somebody left. Their slot stays where it is — the input array is indexed
     * by it and shuffling would rename everybody — and their body is retired
     * where it stands, on the exact tick the relay named, so every remaining
     * client retires it on the same one. */
    Session.prototype.applyDrop = function (slot) {
      var w = this.match && this.match.world;
      if (!w || !w.players[slot]) return;
      var p = w.players[slot];
      p.gone = true;
      if (!p.finished) {
        p.out = true;
        if (p.web) p.detach();
        p.vx = 0; p.vy = 0;
      }
      w.checkRoundOver();
    };

    /* Who we are still waiting on, for the "waiting for BEN" line. */
    Session.prototype.waitingOn = function () {
      if (!this.stalled || !this.players.length) return null;
      var names = [];
      for (var i = 0; i < this.players.length; i++) {
        if (i !== this.slot) names.push(this.players[i].name);
      }
      return names;
    };

    /* ---- discovery ------------------------------------------------------
     * Was this page served by a relay? If so the lobby can offer to host on it
     * directly, and can read out the address to the room without anyone having
     * to find their own IP. Fails quietly on file://, where there is no relay
     * and the answer is "run the server first".
     */
    function probe(cb) {
      if (typeof fetch !== 'function' || !root.location ||
          root.location.protocol === 'file:') {
        cb(null);
        return;
      }
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; cb(null); }
      }, 1500);
      fetch('/net/info', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (info) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cb(info && info.thwip ? info : null);
        })
        .catch(function () {
          if (done) return;
          done = true;
          clearTimeout(timer);
          cb(null);
        });
    }

    function wsUrl(host, port) {
      var scheme = (root.location && root.location.protocol === 'https:') ? 'wss://' : 'ws://';
      return scheme + host + ':' + port;
    }

    return {
      Session: Session,
      probe: probe,
      wsUrl: wsUrl
    };
  });

;
/* net/lobby.js */
/* net/lobby.js — host, join, and the room you wait in.
 *
 * This is the only part of multiplayer that knows what a button is. It owns
 * three panels — the front door, the join box and the lobby — and its entire
 * relationship with the game below it is: build a net/client.js Session, and
 * when the relay says the match has started, hand it to T.Game.playMatch.
 *
 * That seam is deliberately narrow, because it is where the deferred work
 * lands. A future pass that wants a public server list replaces the join box
 * with a list and calls the same connect() with a different address. Nothing
 * in the lockstep, the round runner or the rule sets can tell the difference,
 * and none of it has to be touched.
 *
 * Hosting is worth a note, because a browser tab cannot start a process. The
 * relay is a terminal command — `node net/server.js` — and the page you are
 * reading this on is very likely being served BY that relay, since it serves
 * the game files on the same port. So "HOST" here does not launch anything: it
 * asks the relay you are already talking to for the lobby, and claims the
 * first slot, which is the one that gets to pick the settings. If the page was
 * opened straight off the disk there is no relay to ask, and the panel says so
 * along with the one line you need to type. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, M = T.M;
  var Net = T.Net, Code = T.Code, Audio = T.Audio;

  var session = null;
  var info = null;             // /net/info from the relay that served this page
  var probed = false;
  var pending = null;          // 'host' | 'join' while the socket opens
  var lastError = '';

  function el(id) { return document.getElementById(id); }
  function setText(id, s) { var e = el(id); if (e) e.textContent = s; }
  function setHTML(id, s) { var e = el(id); if (e) e.innerHTML = s; }
  function panel(id, on) { var e = el(id); if (e) e.style.display = on ? '' : 'none'; }

  function myName() {
    var v = '';
    try { v = global.localStorage.getItem('thwip.name') || ''; } catch (e) { /* private */ }
    if (!v) {
      // something typeable and different per tab, so two windows on one
      // machine are not both called PLAYER
      v = 'P' + (1000 + Math.floor(Math.random() * 8999));
    }
    return v;
  }
  function saveName(v) {
    try { global.localStorage.setItem('thwip.name', v); } catch (e) { /* private */ }
  }

  /* ---- screens ----------------------------------------------------------- */

  function show(which) {
    ['netFront', 'netJoin', 'netLobby'].forEach(function (id) {
      panel(id, id === which);
    });
    // the lobby lives inside the title screen, so hide the single-player ones
    ['modePanel', 'levelPanel', 'setPanel'].forEach(function (id) { panel(id, false); });
    var title = el('title');
    if (title) title.classList.add('on');
    var res = el('results');
    if (res) res.classList.remove('on');
    var mr = el('matchResults');
    if (mr) mr.classList.remove('on');
    var cv = el('game');
    if (cv) cv.classList.add('uiMode');
  }

  function open() {
    show('netFront');
    setText('netErr', lastError);
    /* Mid-match this used to stop here, on the front door, with a HOST GAME
     * button that would have opened a second session over the first. The room
     * is still there, so show the room. */
    if (session && !session.closed) { renderLobby(); show('netLobby'); return; }

    var nameBox = el('netName');
    if (nameBox && !nameBox.value) nameBox.value = myName();

    if (probed) { renderFront(); return; }
    setHTML('netHostBox', '<div class="netnote">looking for a relay…</div>');
    Net.probe(function (got) {
      probed = true;
      info = got;
      renderFront();
    });
  }

  function renderFront() {
    var box = el('netHostBox');
    if (!box) return;
    if (info) {
      var addr = info.ip + ':' + info.port;
      box.innerHTML =
        '<div class="netnote">This page is being served by a relay, so you can ' +
        'host on it right now. Read one of these out to the room:</div>' +
        '<div class="addr"><span class="lab">CODE</span><b>' + (info.code || 'none') + '</b></div>' +
        '<div class="addr"><span class="lab">ADDRESS</span><b>' + addr + '</b></div>' +
        '<div class="netnote">Everyone else opens <b>http://' + addr + '</b> in a ' +
        'browser on the same network and picks JOIN.</div>';
      panel('btnHost', true);
    } else {
      box.innerHTML =
        '<div class="netnote">One player has to run the relay, from a terminal in ' +
        'the game folder:</div>' +
        '<pre class="cmd">npm install\nnode net/server.js</pre>' +
        '<div class="netnote">It prints an address and a code. Everyone, ' +
        '<b>including the host</b>, opens that address in a browser. Then come ' +
        'back here and pick HOST or JOIN.</div>';
      panel('btnHost', false);
    }
  }

  /* ---- connecting -------------------------------------------------------- */

  function connect(url, how) {
    lastError = '';
    setText('netErr', '');
    pending = how;
    var name = (el('netName') && el('netName').value) || myName();
    name = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || 'PLAYER';
    saveName(name);

    try {
      session = new Net.Session({
        url: url,
        name: name,
        /* Where a tick's input comes from. The lobby owns the socket but not
         * the keyboard, so this reaches back into the driver for one packed
         * input per tick — the same call the solo loop makes, so both paths
         * put identical bytes into the simulation. */
        input: function () { return T.Game.captureInput(); },
        handlers: {
          onLobby: function () {
            if (pending) { pending = null; show('netLobby'); }
            renderLobby();
          },
          onStart: function (s) { T.Game.playMatch(s); },
          onEnd: function () { T.Game.matchEnded(); renderLobby(); },
          onDrop: function (slot, why) { flash('A PLAYER ' + String(why).toUpperCase()); },
          onDesync: function (m) {
            /* Unreachable in a build where tools/dettest.js is green, and
             * loudly visible if it ever is not. Silence here would mean two
             * people playing different games and neither of them told. */
            flash('DESYNC AT TICK ' + m.k + '. Please report this.');
          },
          onError: function (e) { failed(e); },
          onClose: function () {
            if (pending) { failed('could not reach that address'); return; }
            session = null;
            lastError = 'disconnected from the relay';
            open();
          }
        }
      });
    } catch (e) {
      failed('could not open a socket');
    }
  }

  function failed(msg) {
    pending = null;
    lastError = msg;
    if (session) { try { session.close(); } catch (e) { /* gone */ } }
    session = null;
    show('netFront');
    setText('netErr', msg);
  }

  function flash(msg) {
    setText('netErr', msg);
  }

  /* ---- the lobby --------------------------------------------------------- */

  function currentRules() {
    return (session && session.config && session.config.rules) || 'coop';
  }

  function renderLobby() {
    if (!session) return;
    var cfg = session.config || {};
    var host = session.host;

    setText('lobbyAddr', session.code
      ? 'CODE ' + session.code + '   ·   ' + session.address + ':' + session.port
      : '');

    var html = '';
    (session.players || []).forEach(function (p, i) {
      html += '<div class="prow' + (p.id === session.id ? ' me' : '') + '">' +
        '<span class="dot s' + (i % 8) + '"></span>' +
        '<span class="pn">' + p.name + '</span>' +
        (p.host ? '<span class="tag">HOST</span>' : '') +
        (p.id === session.id ? '<span class="tag you">YOU</span>' : '') +
        '</div>';
    });
    for (var k = (session.players || []).length; k < 2; k++) {
      html += '<div class="prow empty"><span class="dot"></span>' +
        '<span class="pn">waiting…</span></div>';
    }
    setHTML('lobbyPlayers', html);

    // the settings: live controls for the host, a read-only view for everyone.
    // SOLO is a rule set like the others, but it is the one you get by not
    // being here, so it is not offered in a room.
    var rules = T.MatchRules.list().filter(function (r) { return r.maxPlayers > 1; });
    var rhtml = rules.map(function (r) {
      return '<button class="opt' + (cfg.rules === r.id ? ' on' : '') +
        (host ? '' : ' ro') + '" data-rules="' + r.id + '">' + r.name + '</button>';
    }).join('');
    setHTML('lobbyRules', rhtml);

    var chosen = T.MatchRules.get(cfg.rules);
    setText('lobbyRulesBlurb', chosen.blurb);

    var mhtml = T.Modes.list.map(function (m) {
      return '<button class="opt' + (cfg.modeId === m.id ? ' on' : '') +
        (host ? '' : ' ro') + '" data-mode="' + m.id + '">' + m.name + '</button>';
    }).join('');
    setHTML('lobbyModes', mhtml);

    var mode = T.Modes.get(cfg.modeId);
    var lhtml = mode.levels.map(function (id, i) {
      return '<button class="opt' + (cfg.levelId === id ? ' on' : '') +
        (host ? '' : ' ro') + '" data-level="' + id + '">' +
        (i + 1) + '. ' + T.Levels.meta(id).name + '</button>';
    }).join('');
    setHTML('lobbyLevels', lhtml);

    panel('lobbyRoundRow', !!chosen.rounds);
    var rd = [1, 3, 5, 7, 9].map(function (n) {
      return '<button class="opt' + (cfg.rounds === n ? ' on' : '') +
        (host ? '' : ' ro') + '" data-rounds="' + n + '">' + n + '</button>';
    }).join('');
    setHTML('lobbyRounds', rd);

    var start = el('btnLobbyStart');
    if (start) {
      start.style.display = host || session.match ? '' : 'none';
      start.disabled = false;
      start.textContent = session.match ? 'BACK TO THE MATCH' : 'START MATCH';
    }
    setText('lobbyHint', session.match
      ? 'The match is still going, and you are standing still in it.'
      : host
      ? 'You are the host. Pick the rules, and start when everybody is in.'
      : 'Waiting for the host to start. They pick the mode, the map and the ' +
        'round count.');
  }

  /* One delegated listener per group, so re-rendering the lobby never leaves
   * a pile of dead handlers behind it. */
  function wire() {
    function onClick(hostId, attr, apply) {
      var box = el(hostId);
      if (!box) return;
      box.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('[data-' + attr + ']') : null;
        if (!b || !session || !session.host) return;
        Audio.play('ui');
        var cfg = {
          rules: session.config.rules, modeId: session.config.modeId,
          levelId: session.config.levelId, rounds: session.config.rounds
        };
        apply(cfg, b.getAttribute('data-' + attr));
        session.setConfig(cfg);
      });
    }
    onClick('lobbyRules', 'rules', function (cfg, v) { cfg.rules = v; });
    onClick('lobbyModes', 'mode', function (cfg, v) {
      cfg.modeId = v;
      // the map list belongs to the mode, so a mode change picks its first map
      var m = T.Modes.get(v);
      if (m.levels.indexOf(cfg.levelId) < 0) cfg.levelId = m.levels[0];
    });
    onClick('lobbyLevels', 'level', function (cfg, v) { cfg.levelId = v; });
    onClick('lobbyRounds', 'rounds', function (cfg, v) { cfg.rounds = parseInt(v, 10) || 1; });

    var host = el('btnHost');
    if (host) {
      host.addEventListener('click', function () {
        Audio.resume(); Audio.play('ui');
        if (!info) return;
        connect(Net.wsUrl(global.location.hostname || '127.0.0.1', info.port), 'host');
      });
    }
    var join = el('btnJoinOpen');
    if (join) {
      join.addEventListener('click', function () {
        Audio.play('ui');
        show('netJoin');
        var box = el('joinAddr');
        if (box) { box.focus(); box.select(); }
      });
    }
    var go = el('btnJoinGo');
    if (go) go.addEventListener('click', doJoin);
    var addr = el('joinAddr');
    if (addr) {
      addr.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') doJoin();
        ev.stopPropagation();
      });
      addr.addEventListener('input', function () {
        var r = Code.resolve(addr.value);
        setText('joinPreview', r ? '→ ' + r.host + ':' + r.port
          : addr.value ? 'not an address or a code yet' : '');
      });
    }
    var nm = el('netName');
    if (nm) {
      nm.addEventListener('keydown', function (ev) { ev.stopPropagation(); });
      nm.addEventListener('change', function () {
        var v = nm.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
        nm.value = v;
        saveName(v);
        if (session) session.send({ t: 'name', name: v });
      });
    }
    var back = el('btnNetBack');
    if (back) {
      back.addEventListener('click', function () {
        Audio.play('ui');
        close();
        if (T.Game) T.Game.leave();
      });
    }
    var jback = el('btnJoinBack');
    if (jback) jback.addEventListener('click', function () { Audio.play('ui'); show('netFront'); });
    var lback = el('btnLobbyLeave');
    if (lback) {
      lback.addEventListener('click', function () {
        Audio.play('ui');
        close();
        if (T.Game) T.Game.leave();
      });
    }
    var start = el('btnLobbyStart');
    if (start) {
      start.addEventListener('click', function () {
        if (!session) return;
        Audio.resume(); Audio.play('ui');
        if (session.match) { T.Game.playMatch(session); return; }
        if (!session.host) return;
        session.startMatch();
      });
    }
  }

  function doJoin() {
    var box = el('joinAddr');
    var r = Code.resolve(box ? box.value : '');
    if (!r) {
      setText('netErr', 'that is not an address or a code');
      show('netFront');
      return;
    }
    Audio.resume();
    connect(Net.wsUrl(r.host, r.port), 'join');
  }

  function close() {
    if (session) { try { session.close(); } catch (e) { /* gone */ } }
    session = null;
    pending = null;
  }

  T.Lobby = {
    open: open,
    close: close,
    session: function () { return session; }
  };

  if (global.document) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', wire);
    } else {
      wire();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

;
/* js/main.js */
/* main.js — canvas + input + camera + screens.
 *
 * The driver, and the one place real time and simulation time meet. Frames
 * arrive whenever the display feels like it; the simulation advances in whole
 * 1/60 ticks and in nothing else. This file turns the first into the second,
 * renders the state between ticks, and turns the world's event stream into
 * sound and particles.
 *
 * There is exactly one path from "a tick's inputs exist" to "the world moves",
 * and it runs through T.Match. A solo run is one player's inputs; a ghost is a
 * saved log of them; a match is everyone's, arriving from the relay. The
 * difference between those three is where the array of inputs came from, and
 * nothing else. */
(function (global) {
  'use strict';
  var T = global.THWIP, C = T.C, P = T.P, M = T.M, FX = T.FX, Audio = T.Audio;
  var Music = T.Music, Cam = T.Cam, Juice = T.Juice;
  var Proto = T.Proto;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var view = { w: 960, h: 540, dpr: 1 };

  var screens = {
    title: document.getElementById('title'),
    pause: document.getElementById('pause'),
    results: document.getElementById('results')
  };

  var scene = 'title';          // title | play | pause | outro | results | matchend
  var match = null;             // the round runner; world = match.world
  var net = null;               // net/client.js Session while in a match
  var ghost = null;             // input-replay phantom of your best run
  var ghostRec = null;          // recorder for the run in progress
  var curMode = T.Modes.get('classic');
  var levelIndex = 0;           // index into curMode.levels
  var picking = false;          // title screen: mode grid vs level grid
  var inSettings = false;
  var setTab = 'SOUND';
  var demoWorld = null;         // the run playing behind the menus
  var chain = 0;                // thwips since your feet last touched anything
  var outroT = 0;               // seconds since the door
  var lastRun = null;           // what commitRun() worked out, for the results card
  var stepPhase = 0, eepCd = 0, wasSlow = false, wasLocked = false;
  var uiTime = 0;
  var simAcc = 0;               // real seconds owed to the simulation
  var renderAlpha = 1;          // how far through the current tick this frame is
  var soloIn = [null];
  var mouse = { sx: 0, sy: 0, wx: 0, wy: 0, down: false, right: false };
  var pad = { left: false, right: false, jump: false, slow: false };   // the thumb buttons
  var root = document.documentElement;
  var tMove = document.getElementById('tmove'), tJump = document.getElementById('tjump');
  var tSlow = document.getElementById('tslow'), tPause = document.getElementById('tpause');
  /* Where the shot is really going, after assist. `target` is last tick's
   * anchor, handed back to the solver so its choice stays sticky. */
  var aim = { x: 0, y: 0, wx: 0, wy: 0, res: null, target: null };
  var aimStats = null;          // reliance accounting for the run in progress
  var keys = {};
  var cam = Cam.make();

  /* The world being played right now. It is a mirror of match.world rather
   * than the truth, because a versus match builds a NEW world between rounds
   * and anything holding the old reference would quietly keep drawing last
   * round's level. Everything that advances the match calls syncWorld() after
   * it, and that is the only place this is ever assigned. */
  var world = null;
  /* The HUD's BEST line, read once per level instead of once per frame.
   *
   * This used to call getBest() from inside the draw call, which is a
   * localStorage.getItem and a parseFloat sixty times a second for a number
   * that changes at most once a run. Web storage is synchronous and is not
   * guaranteed to be a memory lookup — on some browsers it is backed by a
   * database — so this was the one place the render loop could block on I/O. */
  var uiBest = null;
  var ghostLabel = null;

  function syncWorld() {
    var next = match ? match.world : null;
    if (next === world) return;
    world = next;
    uiBest = world ? getBest(world.mode.id, world.level.id) : null;
    if (world) {
      // a new round is a new level: drop the trails and re-frame the camera
      FX.reset();
      Juice.reset();
      chain = 0;
      Cam.snap(cam, world, view);
      /* Each round is its own run, so it gets its own reliance tally. A match
       * that reported one number for five rounds would let a clean opening
       * round pay for a heavily assisted closing one. */
      aimStats = new T.Aim.Tracker();
      aim.target = null;
    }
  }

  /* ---- persistence ------------------------------------------------------
   * Keyed by mode AND level, because the same three layouts are played under
   * two different rule sets and their times are not comparable. */
  function k(kind, modeId, levelId) { return 'thwip.' + kind + '.' + modeId + '.' + levelId; }
  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function write(key, v) {
    try { localStorage.setItem(key, String(v)); } catch (e) { /* private mode */ }
  }
  function getBest(modeId, levelId) {
    var v = parseFloat(read(k('best', modeId, levelId)));
    return isFinite(v) && v > 0 ? v : null;
  }
  function getGrade(modeId, levelId) { return read(k('grade', modeId, levelId)); }
  function getMedal(modeId, levelId) { return read(k('medal', modeId, levelId)); }

  /* ACE sits above gold and is not derived from anything: it is the time the
   * autopilot actually ran, on tape, in js/demos.js. Gold is about twice that,
   * so it used to run out as a goal on the first clean clear. */
  function aceTime(modeId, levelId) {
    var d = T.Demos && T.Demos.get(modeId, levelId);
    return d ? d.time : null;
  }
  function medalFor(w, t) {
    var ace = aceTime(w.mode.id, w.level.id);
    return ace && t < ace ? 'ACE' : w.medal(t);
  }
  /* The unassisted best, kept apart from the overall one.
   *
   * Two lines rather than one, because collapsing them makes both worse. A
   * single best that assist could take means the honest run is gone forever
   * the first time somebody tries FULL; a single best that assist may NOT take
   * means the player who needs assist has a personal best that never moves.
   * Keeping both, the fast time is always yours and the clean time is always
   * earned, and neither can erase the other. */
  function getCleanBest(modeId, levelId) {
    var v = parseFloat(read(k('cleanbest', modeId, levelId)));
    return isFinite(v) && v > 0 ? v : null;
  }
  function getAlt(levelId) {
    var v = parseFloat(read('thwip.alt.' + levelId));
    return isFinite(v) && v > 0 ? v : 0;
  }
  function saveAlt(levelId, px) {
    if (px > getAlt(levelId)) write('thwip.alt.' + levelId, Math.round(px));
  }
  function clearedCount(mode) {
    var n = 0;
    for (var i = 0; i < mode.levels.length; i++) {
      if (getBest(mode.id, mode.levels[i])) n++;
    }
    return n;
  }
  function unlocked(mode, i) { return T.Modes.isUnlocked(mode, i, clearedCount(mode)); }

  /* The original build kept bests under a bare level index. Carry those over
   * once so nobody loses their times to the mode split. */
  (function migrate() {
    if (read('thwip.migrated.modes')) return;
    ['skyline', 'rivet', 'gauntlet'].forEach(function (id, i) {
      var b = read('thwip.best.' + i);
      if (b && !read(k('best', 'classic', id))) {
        write(k('best', 'classic', id), b);
        var g = read('thwip.grade.' + i);
        if (g) write(k('grade', 'classic', id), g);
      }
    });
    write('thwip.migrated.modes', '1');
  })();

  /* Every best set before aim assist existed was, by definition, set without
   * it. Seeding the clean best from it once keeps a returning player's history
   * intact — otherwise their clean column reads empty on maps they cleared
   * honestly long before the feature shipped, which is the exact opposite of
   * what it is for. */
  (function migrateClean() {
    if (read('thwip.migrated.clean')) return;
    T.Modes.list.forEach(function (mode) {
      mode.levels.forEach(function (id) {
        var b = read(k('best', mode.id, id));
        if (b && !read(k('cleanbest', mode.id, id))) write(k('cleanbest', mode.id, id), b);
      });
    });
    write('thwip.migrated.clean', '1');
  })();

  /* ---- screens ----------------------------------------------------------
   * The DOM helpers tolerate a missing element. index.html has every id, but
   * the dev harnesses under tools/ embed a cut-down shell, and a hard
   * getElementById there throws during init and takes the whole game down. */
  function panel(id, on) {
    var el = document.getElementById(id);
    if (el) el.style.display = on ? '' : 'none';
  }
  function setText(id, s) {
    var el = document.getElementById(id);
    if (el) el.textContent = s;
  }
  function setHTML(id, s) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = s;
  }

  function show(name) {
    scene = name;
    document.documentElement.dataset.scene = name;
    if (name === 'play') measureTouch(); else clearPad();
    screens.title.classList.toggle('on', name === 'title' || inSettings);
    screens.results.classList.toggle('on', name === 'results');
    if (screens.pause) screens.pause.classList.toggle('on', name === 'pause' && !inSettings);
    var mr = document.getElementById('matchResults');
    if (mr) mr.classList.toggle('on', name === 'matchend');
    canvas.classList.toggle('uiMode', name !== 'play' && name !== 'outro');
    if (name === 'title') Music.play('menu');
    Music.room(name === 'pause' && !inSettings ? 'pause' : name === 'results' ? 'results' : 'play');
  }

  var MEDAL = { ACE: '#b892ff', GOLD: P.gold, SILVER: P.silver, BRONZE: P.bronze };
  function medalColor(m) { return MEDAL[m] || null; }

  /* The three rules that actually differ between modes, as chips. A player
   * choosing a mode wants to know what will kill them and what they get to
   * spend — not to infer it from a paragraph. */
  function modeFacts(m) {
    var f = [];
    f.push(m.fail === 'death' ? 'EVERYTHING KILLS'
      : m.fail === 'none' ? 'NOTHING KILLS' : 'A FALL COSTS 2s');
    f.push(m.slowmo === 'meter' ? 'SLOW-MO METER' : 'FREE SLOW-MO');
    if (m.wallJump) f.push('WALL KICK');
    return f.map(function (t) { return '<span class="fact">' + t + '</span>'; }).join('');
  }

  function buildModeList() {
    var host = document.getElementById('modeList');
    host.innerHTML = '';
    T.Modes.list.forEach(function (m) {
      var done = clearedCount(m), total = m.levels.length;
      var b = document.createElement('button');
      b.className = 'card mode ' + m.id;
      b.innerHTML = '<div class="t">' + m.name + '</div>' +
        '<div class="sub">' + m.tagline + '</div>' +
        '<div class="d">' + m.blurb + '</div>' +
        '<div class="facts">' + modeFacts(m) + '</div>' +
        '<div class="prog">' + done + '/' + total + '</div>' +
        '<div class="track"><div class="fill" style="width:' +
        Math.round(done / total * 100) + '%"></div></div>';
      b.addEventListener('click', function () {
        Audio.resume(); Audio.play('ui'); openMode(m.id);
      });
      function peek() {
        Audio.play('hover');
        about(m);
        // and play one of its maps behind the menu
        T.Attract.show(m.id, m.levels[Math.floor(Math.random() * Math.min(8, m.levels.length))]);
      }
      b.addEventListener('mouseenter', peek);
      b.addEventListener('focus', peek);
      host.appendChild(b);
    });
    about(null);
  }
  // the same sentences for people with no mouse
  T.words = function (s) {
    if (!T.touch) return s;
    return s.replace(/is on the right mouse button/, 'is the SLOW button').replace(/RIGHT MOUSE/, 'SLOW')
      .replace(/<b>Space<\/b> to jump/, '<b>JUMP</b> to jump').replace(/\bclick\b/g, 'tap');
  };
  function about(m) {
    aboutNow = m;
    setHTML('modeAbout', m ? T.words(m.blurb) + '<div class="facts">' + modeFacts(m) + '</div>'
      : T.words('Swing from the rings. Reach the door. <b>Space</b> to jump, <b>click</b> to throw a line, let go to fly.'));
  }
  var aboutNow = null;

  /* Controls differ by mode — the meter and the wall kick only exist in two
   * of the three — so the legend is built from the mode rather than being a
   * fixed list that is wrong two thirds of the time. */
  function buildKeys(mode) {
    var k = [['A D', 'move'], ['SPACE', 'jump'], ['LMB', 'thwip / release']];
    if (mode.slowmo === 'meter') k.push(['RMB', 'slow-mo']);
    if (mode.wallJump) k.push(['INTO WALL', 'slide, then JUMP to kick']);
    k.push(['R', 'restart'], ['ESC', 'back'], ['M', 'mute']);
    k = k.filter(function (p) { return p[0] !== 'M' && p[0] !== 'ESC'; });
    if (T.touch) {
      k = [['TAP A RING', 'thwip'], ['HOLD', 'swing'], ['LET GO', 'fly']];
      if (mode.slowmo === 'meter') k.push(['SLOW', 'slow-mo']);
      if (mode.wallJump) k.push(['INTO WALL', 'slide, then JUMP to kick']);
    }
    var kh = document.getElementById('modeKeys');
    if (kh) kh.innerHTML = k.map(function (p) {
      return '<span><b>' + p[0] + '</b>' + p[1] + '</span>';
    }).join('');
  }

  function openMode(id) {
    curMode = T.Modes.get(id);
    picking = true;
    panel('modePanel', false);
    panel('levelPanel', true);
    setText('modeTitle', curMode.name);
    setText('modeSub', '');
    setText('modeHint', '');
    buildKeys(curMode);
    buildLevelList();
  }

  function backToModes() {
    var wasPaused = inSettings && scene === 'pause';
    inSettings = false;
    panel('setPanel', false);
    if (wasPaused) { show('pause'); return; }
    // settings opened from a map list goes back to that list, not to the top
    if (picking && document.getElementById('levelPanel').style.display === 'none' && returnTo === 'levels') {
      returnTo = null;
      panel('levelPanel', true);
      buildLevelList();
      return;
    }
    picking = false;
    T.Attract.show(null, null);
    panel('modePanel', true);
    panel('levelPanel', false);
    buildModeList();
  }
  var returnTo = null;

  /* ---- settings screen --------------------------------------------------
   * Grouped, and every row carries a one-line reason. A settings menu that
   * lists "particles: half" with no explanation makes people guess at what
   * they are trading, so each control says what it costs or protects. */
  var SGROUPS = {
    SOUND: ['volMaster', 'volMusic', 'volSfx', 'volVoice'],
    PLAY: ['aimAssist', 'ghost', 'hints', 'pops'],
    PICTURE: ['resScale', 'adaptive', 'fpsCap', 'fpsShow', 'parallax', 'particles', 'trail',
      'stars', 'facade', 'hatch', 'vignette', 'smoothing'],
    COMFORT: ['shake', 'flashes']
  };

  function slider(key) {
    var S = T.Settings, w = document.createElement('div');
    w.className = 'slide';
    var r = document.createElement('input'), n = document.createElement('output');
    r.type = 'range'; r.min = 0; r.max = 100; r.step = 5; r.value = S.get(key);
    r.setAttribute('aria-label', S.defs[key].label);
    n.textContent = r.value;
    r.style.setProperty('--v', r.value + '%');
    r.addEventListener('input', function () {
      n.textContent = r.value;
      r.style.setProperty('--v', r.value + '%');
      Audio.resume();
      S.set(key, +r.value);
      // let the slider be heard as what it controls
      if (key === 'volSfx' || key === 'volMaster') Audio.play('thwip');
      if (key === 'volVoice') Audio.play('v_yoink');
    });
    w.appendChild(r); w.appendChild(n);
    return w;
  }

  function buildSettings() {
    var S = T.Settings;
    var host = document.getElementById('setList');
    host.innerHTML = '';
    setText('setPreset', setTab === 'PICTURE' ? S.preset() : '');

    var tabs = document.getElementById('setTabs');
    if (tabs) {
      tabs.innerHTML = '';
      Object.keys(SGROUPS).forEach(function (n) {
        var t = document.createElement('button');
        t.className = 'tab' + (n === setTab ? ' on' : '');
        t.textContent = n;
        t.setAttribute('role', 'tab');
        t.setAttribute('aria-selected', n === setTab);
        t.addEventListener('click', function () { Audio.play('ui'); setTab = n; buildSettings(); });
        tabs.appendChild(t);
      });
    }
    // presets are a picture thing, so they only show up with the picture
    panel('presetRow', setTab === 'PICTURE');
    panel('setPerf', setTab === 'PICTURE');

    [setTab].forEach(function (grp) {
      SGROUPS[grp].forEach(function (key) {
        if (key === 'aimAssist' && T.touch) key = 'touchAssist';
        var def = S.defs[key], cur = S.get(key);
        var row = document.createElement('div');
        row.className = 'srow';
        row.innerHTML = '<div class="txt"><div class="lab">' + def.label + '</div>' +
          (def.help ? '<div class="exp">' + def.help + '</div>' : '') + '</div>';
        if (def.kind === 'range') {
          row.appendChild(slider(key));
          host.appendChild(row);
          return;
        }

        var ctl = document.createElement('div');
        ctl.className = 'ctl';
        var opts = def.kind === 'bool' ? [[false, 'OFF'], [true, 'ON']] : def.opts;
        opts.forEach(function (o) {
          var b = document.createElement('button');
          b.className = 'opt' + (cur === o[0] ? ' on' : '');
          b.textContent = o[1];
          b.addEventListener('click', function () {
            Audio.play('ui');
            S.set(key, o[0]);
            buildSettings();
          });
          ctl.appendChild(b);
        });
        row.appendChild(ctl);
        host.appendChild(row);
      });
    });

    if (setTab === 'SOUND' && T.SoundLab) T.SoundLab.build(host);

    var reset = document.createElement('button');
    reset.className = 'preset';
    reset.style.marginTop = '22px';
    reset.textContent = 'RESET TO DEFAULTS';
    reset.addEventListener('click', function () { Audio.play('ui'); S.reset(); buildSettings(); });
    host.appendChild(reset);

    var row2 = document.getElementById('presetRow');
    row2.innerHTML = '';
    S.presetNames.concat(['CUSTOM']).forEach(function (n) {
      var b = document.createElement('button');
      b.className = 'preset' + (S.preset() === n ? ' on' : '');
      b.textContent = n;
      if (n !== 'CUSTOM') {
        b.addEventListener('click', function () {
          Audio.play('ui'); S.usePreset(n); buildSettings();
        });
      } else { b.style.cursor = 'default'; }
      row2.appendChild(b);
    });
  }

  function openSettings() {
    returnTo = picking ? 'levels' : null;
    inSettings = true;
    panel('modePanel', false);
    panel('levelPanel', false);
    panel('setPanel', true);
    setText('setPerf',
      Math.round(view.w) + ' x ' + Math.round(view.h) + '  ·  BUFFER ' +
      canvas.width + ' x ' + canvas.height);
    buildSettings();
    // from a paused run, the settings sit on top and hand you back to it
    show(scene === 'pause' ? 'pause' : 'title');
  }

  function levelCard(mode, id, idx, open) {
    var meta = T.Levels.meta(id);
    var best = getBest(mode.id, id);
    var b = document.createElement('button');
    b.className = 'card' + (open ? '' : ' locked');
    var label = (mode.scoring === 'altitude' ? 'TOWER ' : 'MAP ') +
      (idx + 1 < 10 ? '0' : '') + (idx + 1);

    if (!open) {
      // no per-card lock text: the block header says it once, above
      b.innerHTML = '<div class="top"><span class="n">' + label + '</span></div>' +
        '<div class="t">' + meta.name + '</div>';
      b.insertBefore(minimap(id), b.lastChild);
      b.setAttribute('aria-disabled', 'true');
      b.addEventListener('click', function () { Audio.resume(); Audio.play('denied'); });
      return b;
    }

    var chip, foot;
    if (mode.scoring === 'medals') {
      var md = getMedal(mode.id, id);
      chip = '<span class="chip ' + (md ? md.toLowerCase() : 'none') + '">' +
        (md || 'NO MEDAL') + '</span>';
      var ace = aceTime(mode.id, id), aim = !md || md === 'BRONZE' || md === 'SILVER';
      foot = '<span><b>' + (best ? M.fmtTime(best) : '--:--.--') + '</b></span>' +
        '<span class="goal">' + (aim || !ace ? 'GOLD ' + meta.par[0] + 's' : 'ACE ' + ace.toFixed(2) + 's') + '</span>';
    } else if (mode.scoring === 'altitude') {
      var alt = getAlt(id);
      chip = '<span class="chip ' + (best ? 'ok' : 'none') + '">' +
        (best ? 'SUMMIT' : alt ? M.metres(alt) + 'm' : 'UNCLIMBED') + '</span>';
      foot = '<span><b>' + (best ? M.fmtTime(best) : '--:--.--') + '</b></span>' +
        '<span class="goal">' + M.metres(T.Levels.build(id).climb) + 'm UP</span>';
    } else {
      var g = getGrade(mode.id, id);
      chip = '<span class="grade" style="color:' + (g ? P.goal : 'rgba(233,237,255,0.3)') +
        '">' + (g || '–') + '</span>';
      foot = '<span><b>' + (best ? M.fmtTime(best) : '--:--.--') + '</b></span>' +
        '<span class="goal">BEST</span>';
    }

    /* The clean best earns its own line on the card, but only once the two
     * times differ. Showing "CLEAN 00:07.10" directly under an identical BEST
     * is noise, and for the many players who never turn assist on they would
     * be the same number on every card in the game. */
    var cb = getCleanBest(mode.id, id);
    if (cb && (!best || Math.abs(cb - best) > 0.005)) {
      foot += '<span class="clean" title="your best without leaning on aim assist">' +
        'CLEAN ' + M.fmtTime(cb) + '</span>';
    }

    b.innerHTML = '<div class="top"><span class="n">' + label + '</span>' + chip + '</div>' +
      '<div class="t">' + meta.name + '</div>' +
      '<div class="b">' + foot + '</div>';
    b.insertBefore(minimap(id), b.children[1]);
    b.addEventListener('click', function () {
      Audio.resume(); Audio.play('ui'); startLevel(idx);
    });
    // pointing at a map plays it behind the menu
    function peek() { Audio.play('hover'); T.Attract.show(mode.id, id); }
    b.addEventListener('mouseenter', peek);
    b.addEventListener('focus', peek);
    return b;
  }

  /* The map itself, small. Twenty names in a grid tell you nothing about
   * which one had the big bowl in it; the outline does. Drawn once per map
   * from the real geometry, so it cannot go stale. */
  var minis = {};
  function minimap(id) {
    var c = document.createElement('canvas'), src = minis[id], W = 188, H = 54;
    c.width = W; c.height = H; c.className = 'mini';
    if (!src) {
      src = minis[id] = document.createElement('canvas');
      src.width = W; src.height = H;
      var g = src.getContext('2d'), L = T.Levels.build(id), tall = L.axis === 'y';
      var top = 1e9, bot = -1e9, i, r;
      L.anchors.forEach(function (a) { top = Math.min(top, a.y); });
      top = Math.min(top, L.goal.y) - 60;
      L.solids.forEach(function (o) { if (o.kind === 'ground') bot = Math.max(bot, o.y); });
      bot = Math.max(bot, L.spawn.y) + 130;
      var x0 = L.bounds.minX, x1 = L.bounds.maxX;
      // a tower is laid on its side: up is right, like every other map
      var sx = W / (tall ? bot - top : x1 - x0), sy = H / (tall ? x1 - x0 : bot - top);
      var box = function (o, col, min) {
        g.fillStyle = col;
        if (tall) g.fillRect((bot - o.y - o.h) * sx, (o.x - x0) * sy, Math.max(min, o.h * sx), Math.max(min, o.w * sy));
        else g.fillRect((o.x - x0) * sx, (o.y - top) * sy, Math.max(min, o.w * sx), Math.max(min, o.h * sy));
      };
      for (i = 0; i < L.solids.length; i++) box(L.solids[i], '#33405f', 1);
      for (i = 0; i < L.hazards.length; i++) box(L.hazards[i], P.hazard, 2);
      for (i = 0; i < L.boosts.length; i++) box(L.boosts[i], P.boost, 2);
      for (i = 0; i < L.anchors.length; i++) {
        r = L.anchors[i];
        if (tall && i % 3) continue;
        box({ x: r.x, y: r.y, w: r.solid ? r.w : 0, h: 0 }, r.fuse ? P.fuse : r.move ? P.mover : P.anchor, 2);
      }
      box(L.goal, P.goal, 4);
    }
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  /* Twenty maps in one flat grid is a wall. Grouping by unlock block turns it
   * into "here are your five", and lets the lock rule be stated once in the
   * header instead of stamped on every locked card. */
  function buildLevelList() {
    var host = document.getElementById('levelList');
    var mode = curMode, done = clearedCount(mode);
    host.innerHTML = '';
    if (T.Lab && mode.id === 'lab') { setText('modeTally', ''); T.Lab.list(host, startLevel); return; }

    setText('modeTally', mode.scoring === 'altitude'
      ? done + ' / ' + mode.levels.length + ' TOPPED OUT'
      : done + ' / ' + mode.levels.length + ' CLEARED');

    var size = mode.unlockBlock || mode.levels.length;
    for (var start = 0; start < mode.levels.length; start += size) {
      var end = Math.min(start + size, mode.levels.length);
      var blockOpen = unlocked(mode, start);

      if (mode.unlockBlock) {
        /* A block opens once you have cleared as many maps as precede it, so
         * the shortfall is per-block. Computing it once from `done` told every
         * locked block the same number, which was right for the next one and
         * wrong for all the rest. */
        var short = start - done;
        var h = document.createElement('div');
        h.className = 'block' + (blockOpen ? '' : ' locked');
        h.innerHTML = '<span class="bt">' + (start + 1) + '–' + end + '</span>' +
          '<span class="rule"></span>' +
          (blockOpen
            ? '<span class="bs">OPEN</span>'
            : '<span class="bs' + (short <= 5 ? ' need' : '') + '">CLEAR ' + short +
              ' MORE TO UNLOCK</span>');
        host.appendChild(h);
      }

      var grid = document.createElement('div');
      grid.className = 'levels';
      for (var i = start; i < end; i++) {
        grid.appendChild(levelCard(mode, mode.levels[i], i, unlocked(mode, i)));
      }
      host.appendChild(grid);
    }
  }

  /* A solo run is a one-round, one-player match. Going through the same round
   * runner the network uses is not ceremony: it is what makes the ghost a
   * phantom lockstep player rather than a second, parallel system that has to
   * be kept in step with this one by hand. */
  function startLevel(i) {
    levelIndex = M.clamp(i, 0, curMode.levels.length - 1);
    var levelId = curMode.levels[levelIndex];
    leaveMatch();
    match = new T.Match({
      rules: 'solo', modeId: curMode.id, levelId: levelId, players: 1,
      names: ['YOU']
    });
    world = null;
    syncWorld();
    startRecording();
    pickGhost(levelId);
    if (T.Lab) T.Lab.enter(levelId);
    if (T.Teach && !T.Teach.active()) {
      var any = T.Modes.list.some(function (m) { return clearedCount(m) > 0; });
      T.Teach.begin(any || !T.Settings.get('hints'));
    }
    simAcc = 0;
    inSettings = false;
    T.Attract.stop();
    adaptSettle();
    Music.play(curMode.id);
    show('play');
  }

  /* Who runs beside you. Your best if you have one; otherwise the bot, because
   * the most useful thing a stranger to a map can see is somebody doing it. */
  function pickGhost(levelId) {
    var want = T.Settings ? +T.Settings.get('ghost') : 1;
    ghost = null; ghostLabel = null;
    if (!want || curMode.id === 'lab') return;
    if (want === 1) ghost = T.Ghost.spawn(curMode.id, levelId);
    var d = !ghost && T.Demos && T.Demos.get(curMode.id, levelId);
    if (d) {
      ghost = new T.Ghost.Replay({ seed: d.seed, level: levelId, mode: curMode.id, time: d.time, log: d.log });
      ghost.bot = true;
    }
    // the ghost's time never changes, so neither does its label
    if (ghost) ghostLabel = (ghost.bot ? 'BOT ' : '') + M.fmtTime(ghost.time);
  }

  /* A death rewinds the attempt, so everything that describes "this attempt"
   * has to rewind with it. This was missing, and the result was that a best
   * run set on the fifth try saved all five: the ghost you raced afterwards
   * ran off the first ledge, died, and started again, a whole attempt behind. */
  function attemptRestarted() {
    startRecording();
    if (ghost) ghost.reset();
    chain = 0;
    Juice.restart();
    FX.reset();
  }

  /* ---- pause -----------------------------------------------------------
   * Solo only: nobody can pause a lockstep room. ESC used to drop you
   * straight back at the menu, and O did the same on its way to the settings,
   * which cost you the run. On a five-minute tower that is not a small thing. */
  var heldRope = false;
  function pause() {
    if (scene !== 'play' || net || !world) return;
    Audio.play('back');
    Audio.setSpeed(0);
    setText('pauseMap', world.level.name);
    setText('pauseSub', world.mode.name + '  ' + M.fmtTime(world.displayTime()) +
      (world.deaths ? '  ' + world.deaths + (world.deaths === 1 ? ' DEATH' : ' DEATHS') : ''));
    heldRope = mouse.down;
    keys = {}; mouse.right = false;
    show('pause');
    focusFirst('pause');
  }
  function resume() {
    if (scene !== 'pause') return;
    Audio.resume(); Audio.play('ui');
    simAcc = 0;
    input.jumpPressed = input.firePressed = input.fireReleased = false;
    // the button that was holding the rope may have been let go behind the menu
    if (heldRope && !mouse.down) input.fireReleased = true;
    show('play');
  }
  function focusFirst(id) {
    var b = document.querySelector('#' + id + ' .btn.primary');
    if (b) b.focus({ preventScroll: true });
  }

  /* One attempt's worth of recording. The reliance tally shares the ghost's
   * lifetime exactly: both describe the run in progress and both are wrong the
   * moment it restarts. */
  function startRecording() {
    ghostRec = world ? new T.Ghost.Recorder(world) : null;
    aimStats = world ? new T.Aim.Tracker() : null;
    aim.target = null;
  }

  /* Drop the network session, if there is one. Leaving a match is not a
   * failure state — the relay stays up and the lobby is still there. */
  function leaveMatch() {
    if (net) {
      try { net.close(); } catch (e) { /* already gone */ }
      net = null;
    }
  }

  /* R. Not available in a match: one player cannot restart a level six other
   * people are running, and a client that reset its own world would be a
   * client playing a different game from everyone else. */
  function restart() {
    if (!world || net) return;
    if (scene === 'pause' && inSettings) return;
    // an Only Up run keeps its high-water mark across a manual restart too:
    // the tower is remembering how far you got, not how tidy the attempt was
    if (world.mode.scoring === 'altitude') saveAlt(world.level.id, world.sessionHeight());
    startLevel(levelIndex);
    Audio.play('ui');
  }

  function clearMatch() {
    match = null;
    world = null;
    ghost = null;
    ghostRec = null;
    aimStats = null;
    aim.target = null;
    simAcc = 0;
  }

  /* Back to the lobby, still connected — the match is over or you walked out
   * of it, but the relay is somebody's open terminal window and the room is
   * still there. Only a full quit closes the socket. */
  function toLobby() {
    if (!net || !T.Lobby) return false;
    clearMatch();
    Audio.play('ui');
    T.Lobby.open();
    return true;
  }

  function toMenu() {
    if (world && world.mode.scoring === 'altitude') {
      saveAlt(world.level.id, world.sessionHeight());
    }
    inSettings = false;
    panel('setPanel', false);
    if (picking) { panel('modePanel', false); panel('levelPanel', true); }
    Audio.setSpeed(0); Audio.setSlowmo(0); Music.setLift(0);
    leaveMatch();
    clearMatch();
    Audio.play('ui');
    if (picking) buildLevelList(); else backToModes();
    show('title');
  }

  function row(label, value, color) {
    return '<div class="row"><span>' + label + '</span><span' +
      (color ? ' style="color:' + color + '"' : '') + '>' + value + '</span></div>';
  }

  /* Medal thresholds laid out in space rather than spelled out in text. Where
   * your marker lands against the three bands answers "how did I do" before
   * you have read a single number. */
  function parBar(par, t, ace) {
    var span = Math.max(par[2] * 1.25, t * 1.05);
    function pc(v) { return Math.min(100, v / span * 100); }
    return '<div class="track">' +
      '<div class="seg g" style="left:0;width:' + pc(par[0]) + '%"></div>' +
      '<div class="seg s" style="left:' + pc(par[0]) + '%;width:' + (pc(par[1]) - pc(par[0])) + '%"></div>' +
      '<div class="seg b" style="left:' + pc(par[1]) + '%;width:' + (pc(par[2]) - pc(par[1])) + '%"></div>' +
      (ace ? '<div class="ace" style="left:' + pc(ace) + '%"></div>' : '') +
      '<div class="you" style="left:' + pc(t) + '%"></div></div>';
  }

  /* How much of that run was the game's doing.
   *
   * Only shown once assist has ever been switched on: a player who has never
   * touched it does not need a row on every results screen telling them they
   * did not use a feature they have never heard of. */
  function tierColor(tier) {
    return tier === 'CLEAN' ? P.gold
      : tier === 'SHARP' ? P.goal
        : tier === 'GUIDED' ? P.ink : 'rgba(233,237,255,0.55)';
  }

  function assistRows(a, isCleanPb, cleanBest, best) {
    var out = '';
    if (a && (a.level || a.helped)) {
      out += row('AIM ASSIST', a.tier, tierColor(a.tier));
      if (a.level) {
        out += row('ASSIST RELIANCE', (a.use * 100).toFixed(1) + '%   ' +
          '(' + a.helped + ' of ' + a.shots + ' shots)');
      }
    }
    /* The clean best stands on its own, and deliberately not behind the check
     * above: the run most worth showing it on is a CLEAN one, which reports no
     * assist rows at all and is exactly the run that just moved this number.
     * Hidden while it matches the outright best, since for anyone who has never
     * touched assist that would be the same time twice on every clear. */
    if (cleanBest && (!best || Math.abs(cleanBest - best) > 0.005 || (isCleanPb && a && a.level))) {
      out += row('CLEAN BEST', M.fmtTime(cleanBest), isCleanPb ? P.gold : P.ink);
    }
    return out;
  }

  /* The run is over: decide what it was worth and write it down. Separate from
   * drawing the card, because it happens the instant you touch the door and the
   * card comes up half a second later. Somebody who hits R in between still
   * gets their time. */
  function commitRun() {
    var mode = world.mode, id = world.level.id, t = world.displayTime();
    var prev = getBest(mode.id, id), isPb = !prev || t < prev;
    var g = world.grade(), medal = medalFor(world, t);
    var ace = aceTime(mode.id, id);

    /* CLEAN and SHARP both count as unassisted for the clean best: SHARP means
     * the safety net was switched on and never caught anything. */
    var assist = aimStats ? aimStats.summary() : null;
    var clean = !assist || T.Aim.rank(assist.tier) >= T.Aim.rank('SHARP');
    var prevClean = getCleanBest(mode.id, id);
    var isCleanPb = clean && (!prevClean || t < prevClean);
    if (isCleanPb) write(k('cleanbest', mode.id, id), t);

    if (isPb) {
      uiBest = t;                      // the HUD reads this, not storage
      write(k('best', mode.id, id), t);
      write(k('grade', mode.id, id), g);
      /* The ghost is saved with the personal best, because a ghost is the
       * personal best: the input stream that produced it, ready to run again. */
      if (ghostRec && mode.id !== 'lab') T.Ghost.save(mode.id, id, ghostRec, t);
    }
    // a medal is the best you have ever earned, not the one you just got
    var order = { BRONZE: 1, SILVER: 2, GOLD: 3, ACE: 4 }, had = getMedal(mode.id, id);
    var newMedal = !!medal && (!had || order[medal] > order[had]);
    if (newMedal) write(k('medal', mode.id, id), medal);
    if (mode.scoring === 'altitude') saveAlt(id, world.level.climb);

    lastRun = { t: t, prev: prev, isPb: isPb, grade: g, medal: medal, newMedal: newMedal, ace: ace,
      assist: assist, isCleanPb: isCleanPb, cleanBest: isCleanPb ? t : prevClean };
  }

  var countRaf = 0;
  /* Run the clock up to the number. Half a second, skippable, and it is the
   * difference between being told a time and being given one. */
  function countUp(el, t, done) {
    var t0 = performance.now(), len = 460, lastTick = -1;
    cancelAnimationFrame(countRaf);
    (function tick(now) {
      if (scene !== 'results') { el.textContent = M.fmtTime(t); return; }
      var x = M.clamp((now - t0) / len, 0, 1), e = 1 - Math.pow(1 - x, 3), b = Math.floor(x * 12);
      el.textContent = M.fmtTime(t * e);
      if (b !== lastTick) { lastTick = b; Audio.play('count', { semi: b }); }
      if (x < 1) countRaf = requestAnimationFrame(tick);
      else { el.textContent = M.fmtTime(t); done(); }
    })(t0);
  }

  function showResults() {
    if (!lastRun) commitRun();
    var r = lastRun, mode = world.mode, t = r.t;
    var tower = mode.scoring === 'altitude', medals = mode.scoring === 'medals';

    setText('resTitle', world.level.name);
    var card = screens.results.querySelector('.panel');
    if (card) { card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); }

    /* The one thing to want next. "0.31s off ACE" turns a finished run into
     * the next attempt, and there is always a next rung to name. */
    var dEl = document.getElementById('resDelta'), pEl = document.getElementById('resPar');
    var rungs = medals && world.level.par
      ? [['BRONZE', world.level.par[2]], ['SILVER', world.level.par[1]], ['GOLD', world.level.par[0]]] : [];
    if (r.ace) rungs.push([medals ? 'ACE' : 'THE BOT', r.ace]);
    var next = rungs.filter(function (x) { return t >= x[1]; })[0];
    if (dEl) {
      dEl.innerHTML = next ? '<b>' + Math.max(0.01, t - next[1]).toFixed(2) + 's</b> off ' + next[0]
        : r.ace ? 'You beat the bot by <b>' + (r.ace - t).toFixed(2) + 's</b>' : '';
      dEl.style.color = next ? '' : medalColor('ACE');
    }
    if (pEl) pEl.innerHTML = medals && world.level.par ? parBar(world.level.par, t, r.ace) : '';

    var rows = row('BEST', M.fmtTime(r.isPb ? t : r.prev) +
      (r.isPb && r.prev ? '  <i>-' + (r.prev - t).toFixed(2) + '</i>' : ''));
    rows += assistRows(r.assist, r.isCleanPb, r.cleanBest, r.isPb ? t : r.prev);
    if (medals) rows += row('DEATHS', world.deaths, world.deaths ? P.hazard : P.ink);
    else if (tower) rows += row('CLIMBED', M.metres(world.level.climb) + ' m', P.goal);
    else {
      rows += row('IN THE AIR', Math.round(world.airRatio() * 100) + '%');
      if (world.penalty) rows += row('PENALTIES', '+' + world.penalty.toFixed(0) + 's', P.hazard);
      rows += row('WEBBED', world.stuckCount + ' of ' +
        world.enemies.filter(function (e) { return e.webbable; }).length);
    }
    rows += row('THWIPS', world.thwips);
    setHTML('resRows', rows);

    var stampText = medals ? r.medal || 'NO MEDAL' : tower ? 'SUMMIT' : r.grade;
    var stampCol = medals ? medalColor(r.medal) || 'rgba(233,237,255,0.6)' : tower || r.grade === 'A' ? P.goal
      : r.grade === 'S' ? P.gold : P.ink;
    var st = document.getElementById('resStamp');
    if (st) { st.className = 'stamp'; st.textContent = stampText; st.style.color = stampCol; }
    setText('resPb', r.isPb ? (r.prev ? 'NEW PERSONAL BEST' : 'FIRST CLEAR') : '');

    var nb = document.getElementById('btnNext');
    if (nb) {
      nb.style.display = canNext() ? '' : 'none';
      nb.innerHTML = (tower ? 'NEXT TOWER' : 'NEXT MAP') + '<kbd>ENTER</kbd>';
    }
    show('results');

    var tEl = document.getElementById('resTime');
    if (tEl) {
      tEl.style.color = '';
      countUp(tEl, t, function () {
        if (st) st.classList.add('hit');
        Audio.play('stamp');
        if (r.isPb) Audio.play('best', { at: 0.16 });
        if (r.medal === 'ACE' || r.grade === 'S' && !medals && !tower || tower) Audio.play('v_woo', { at: 0.3 });
        else if (r.newMedal) Audio.play('v_ooh', { at: 0.3 });
      });
    }
  }

  // a locked map stays locked: this used to walk straight through the gate
  function canNext() {
    return levelIndex < curMode.levels.length - 1 && unlocked(curMode, levelIndex + 1);
  }
  function nextLevel() {
    if (canNext()) startLevel(levelIndex + 1);
    else toMenu();
  }

  /* ---- match results ----------------------------------------------------
   * Co-op is judged as one team on one clock; versus is a table of per-round
   * splits and a cumulative total. Both are built from what the round runner
   * recorded, which every client computed for itself — nothing here came off
   * the wire, so nobody's screen can disagree with anybody else's. */
  function showMatchResults() {
    if (scene === 'matchend') return;
    var rules = match.rules;
    var table = match.standings();
    var coop = rules.id === 'coop';
    var mine = net ? net.slot : 0;

    setText('mrTitle', coop ? 'TEAM RUN' : 'FINAL STANDINGS');
    setText('mrSub', rules.name + ' · ' + T.Modes.get(match.modeId).name + ' · ' +
      T.Levels.meta(match.levelId(0)).name +
      (match.roundCount > 1 ? ' · ' + match.roundCount + ' ROUNDS' : ''));

    var html = '', i, r;
    if (coop) {
      var last = match.rounds[match.rounds.length - 1];
      var teamTime = last && last.scores.length ? last.scores[0].team : 0;
      var everyone = last && last.scores.every(function (s) { return !s.dnf; });
      html += '<div class="teamclock">' + M.fmtTime(teamTime) + '</div>' +
        '<div class="teamlabel">' + (everyone ? 'EVERYBODY HOME' : 'RUN ENDED') +
        '</div>';
      html += '<table class="mtable"><tr><th>PLAYER</th><th>ARRIVED</th></tr>';
      // in co-op the order is the order they came through the door
      table.slice().sort(function (a, b) { return a.total - b.total; })
        .forEach(function (row) {
          var s = row.splits[0] || {};
          html += '<tr' + (row.index === mine ? ' class="me"' : '') + '>' +
            '<td>' + row.name + '</td><td>' +
            (s.dnf ? '<span class="dnf">DID NOT FINISH</span>' : M.fmtTime(s.time)) +
            '</td></tr>';
        });
      html += '</table>';
    } else {
      html += '<table class="mtable"><tr><th>#</th><th>PLAYER</th>';
      for (i = 0; i < match.roundCount; i++) html += '<th>R' + (i + 1) + '</th>';
      html += '<th>TOTAL</th></tr>';
      for (i = 0; i < table.length; i++) {
        r = table[i];
        html += '<tr' + (r.index === mine ? ' class="me"' : '') + '>' +
          '<td class="place' + (i === 0 ? ' first' : '') + '">' + r.place + '</td>' +
          '<td>' + r.name + '</td>';
        for (var ri = 0; ri < match.roundCount; ri++) {
          var sp = r.splits[ri];
          html += '<td>' + (!sp ? '–' : sp.dnf
            ? '<span class="dnf">DNF</span>' : M.fmtTime(sp.time)) + '</td>';
        }
        html += '<td class="total">' + M.fmtTime(r.total) + '</td></tr>';
      }
      html += '</table>';
    }
    setHTML('mrBody', html);
    show('matchend');
  }

  /* ---- what the lobby drives -------------------------------------------
   * net/lobby.js owns the host/join screens and hands the session over here
   * when the relay says the match has started. Keeping the seam this narrow
   * is what lets a future pass replace "type the host's address" with "pick a
   * server from a list" without touching a line of the lockstep or the rules
   * underneath it. */
  T.Game = {
    /* One tick of local input, packed. The session pulls this NET_DELAY ticks
     * before the tick it belongs to. */
    captureInput: captureInput,
    /* Take over a connected session and play it. */
    playMatch: function (session) {
      net = session;
      match = session.match;
      ghost = null;
      ghostRec = null;
      world = null;
      simAcc = 0;
      T.Attract.stop();
      Music.play(match.modeId);
      syncWorld();
      var mr = document.getElementById('matchResults');
      if (mr) mr.classList.remove('on');
      show('play');
    },
    /* The relay ended the match under us — usually because everyone else
     * left. If the results are already up, leave them up; if we were still
     * playing, there is nothing to play, so go back to the lobby. */
    matchEnded: function () {
      if (scene === 'play') { clearMatch(); T.Lobby.open(); }
    },
    toLobby: toLobby,
    leave: toMenu,
    inMatch: function () { return !!net; },
    modes: function () { return T.Modes.list; },
    levelName: function (id) { return T.Levels.meta(id).name; }
  };

  /* Bind only if the element exists. index.html has all of these, but the dev
   * harnesses in tools/ embed a cut-down shell — and a hard getElementById
   * here throws during init, which kills the whole module and takes the game
   * down with it. A missing button should cost you that button, nothing more. */
  function on(id, ev, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener(ev, fn);
  }
  on('btnNext', 'click', function () { Audio.play('ui'); nextLevel(); });
  on('btnRetry', 'click', function () { startLevel(levelIndex); });
  on('btnMenu', 'click', toMenu);
  on('btnMatchLobby', 'click', function () { if (!toLobby()) toMenu(); });
  on('btnMatchQuit', 'click', toMenu);
  on('btnMulti', 'click', function () {
    Audio.resume(); Audio.play('ui');
    if (T.Lobby) T.Lobby.open();
  });
  on('btnBack', 'click', function () {
    Audio.play('back');
    if (T.Lab) global.location.search = ''; else backToModes();
  });
  on('btnSetBack', 'click', function () { Audio.play('ui'); backToModes(); });
  on('btnLab', 'click', function () { global.location.search = '?lab'; });
  on('btnSettings', 'click', function () { Audio.resume(); Audio.play('ui'); openSettings(); });
  on('btnResume', 'click', resume);
  on('btnPauseRetry', 'click', restart);
  on('btnPauseSet', 'click', function () { Audio.play('ui'); openSettings(); });
  on('btnPauseQuit', 'click', toMenu);

  /* ---- input ------------------------------------------------------------
   * The three edge flags are set by DOM events and cleared only when a TICK
   * has taken them. A frame that produces no tick — which happens whenever
   * the display is faster than 60Hz, and constantly under heavy slow-mo —
   * must not swallow a click. */
  var input = {
    left: false, right: false, jumpPressed: false, jumpHeld: false,
    firePressed: false, fireReleased: false, slowHeld: false, aimX: 0, aimY: 0
  };

  /* One tick's worth of local input, packed. Packing here rather than at the
   * socket is the point: what the simulation runs is exactly what the wire
   * carries and what the ghost records, rounded the same way, so a replay
   * cannot drift from the run it replays and a client cannot drift from the
   * room. See net/protocol.js. */
  function captureInput() {
    if (scene === 'play') {
      input.left = !!(keys.a || keys.arrowleft || pad.left);
      input.right = !!(keys.d || keys.arrowright || pad.right);
      input.jumpHeld = !!(keys[' '] || keys.w || keys.arrowup || keys.spacebar || pad.jump);
      input.slowHeld = mouse.right || !!keys.shift || pad.slow;
      updateAim();
      /* The assisted point, not the cursor. This is the only place assist
       * enters the game: from here on it is just "where they aimed", and the
       * sim, the wire and the ghost never learn otherwise. */
      input.aimX = aim.x;
      input.aimY = aim.y;

      /* Bill the shot before the edge flag is cleared below. A shot is the
       * only moment assist can have changed an outcome, so it is the only
       * moment worth counting. */
      if (aimStats) {
        aimStats.note(assistLevel());
        if (input.firePressed && T.Aim.wouldFire(world, world.player)) {
          aimStats.shot(aim.res);
        }
      }
    }
    var packed = Proto.pack(input);
    input.jumpPressed = false;
    input.firePressed = false;
    input.fireReleased = false;
    return packed;
  }

  function isJump(kk) { return kk === ' ' || kk === 'w' || kk === 'arrowup' || kk === 'spacebar'; }

  global.addEventListener('keydown', function (ev) {
    var kk = ev.key.toLowerCase();
    Audio.resume();
    if (isJump(kk) || kk === 'arrowdown' || kk === 'arrowup') ev.preventDefault();

    if (!keys[kk]) {
      if (isJump(kk)) input.jumpPressed = true;
      if (kk === 'r' && scene !== 'title' && scene !== 'matchend') { restart(); }
      if (kk === 'escape') {
        // in a match ESC steps back to the lobby, not out of the building
        if (inSettings) { Audio.play('back'); backToModes(); }
        else if (net || scene === 'matchend') { if (!toLobby()) toMenu(); }
        else if (scene === 'play') pause();
        else if (scene === 'pause') resume();
        else if (scene === 'outro') showResults();
        else if (scene === 'results') toMenu();
        else if (backOut()) { /* a multiplayer panel had it */ }
        else if (picking && T.Lab) global.location.search = '';
        else if (picking) { Audio.play('back'); backToModes(); }
      }
      // settings are reachable from anywhere, and never cost you the run
      if (kk === 'o' && !inSettings && !net && !typing(ev)) {
        Audio.play('ui');
        if (scene === 'play') pause();
        if (scene !== 'outro') openSettings();
      }
      if (kk === 'm' && !typing(ev)) Audio.toggleMute();
      if (scene === 'title' && picking && !inSettings && kk >= '1' && kk <= '9') {
        var n = parseInt(kk, 10) - 1;
        if (n < curMode.levels.length && unlocked(curMode, n)) startLevel(n);
      }
      // a focused button already hears Enter; answering it here too would
      // press whatever you were on AND go to the next map
      if (kk === 'enter' && !onButton()) {
        if (scene === 'results') nextLevel();
        else if (scene === 'outro') showResults();
      }
      if (scene !== 'play' && kk.indexOf('arrow') === 0 && !typing(ev)) { roam(kk); ev.preventDefault(); }
    }
    keys[kk] = true;
  });

  // BACK says ESC on it, so ESC has to press it
  function backOut() {
    return ['btnNetBack', 'btnJoinBack'].some(function (id) {
      var b = document.getElementById(id);
      if (!b || !b.offsetParent) return false;
      b.click();
      return true;
    });
  }
  function typing(ev) { return ev.target && ev.target.tagName === 'INPUT' && ev.target.type !== 'range'; }
  function onButton() {
    var a = document.activeElement;
    return !!(a && a.tagName === 'BUTTON' && a.offsetParent);
  }

  /* Arrow keys walk the menus. Nearest thing in that direction, measured from
   * where it actually is on screen, so it needs no hand-kept order. */
  function roam(kk) {
    var a = document.activeElement;
    if (a && a.type === 'range' && (kk === 'arrowleft' || kk === 'arrowright')) return;
    var all = [].filter.call(document.querySelectorAll('.screen.on button, .screen.on input'), function (b) {
      return b.offsetParent && !b.classList.contains('locked');
    });
    if (!all.length) return;
    if (all.indexOf(a) < 0) { all[0].focus(); return; }
    var f = a.getBoundingClientRect(), fx = f.left + f.width / 2, fy = f.top + f.height / 2;
    var dx = kk === 'arrowright' ? 1 : kk === 'arrowleft' ? -1 : 0, dy = kk === 'arrowdown' ? 1 : kk === 'arrowup' ? -1 : 0;
    var best = null, bs = 1e9;
    all.forEach(function (b) {
      if (b === a) return;
      var r = b.getBoundingClientRect(), x = r.left + r.width / 2 - fx, y = r.top + r.height / 2 - fy;
      var along = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx);
      if (along > 6 && along + off * 2.2 < bs) { bs = along + off * 2.2; best = b; }
    });
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
  }

  global.addEventListener('keyup', function (ev) { keys[ev.key.toLowerCase()] = false; });
  global.addEventListener('blur', function () {
    pause();                      // reads the button before it is cleared
    keys = {}; mouse.down = false; mouse.right = false; finger = null; clearPad();
    // alt-tabbing out of a run is not a way to die
  });
  document.addEventListener('visibilitychange', function () {
    if (net) return;
    if (document.hidden) { pause(); Audio.suspend(); } else if (Audio.ready()) Audio.resume();
  });
  // browsers hold audio back until the first real gesture, wherever it lands
  document.addEventListener('pointerdown', function () { Audio.resume(); }, true);
  // a phone only counts the finger coming up again
  document.addEventListener('pointerup', function () { Audio.resume(); }, true);
  Audio.ahead();

  /* Screen cursor to world point, and then through aim assist.
   *
   * Both the reticle and the packed input read `aim` rather than the raw
   * cursor, which is the only way the crosshair can be telling the truth: if
   * assist is going to bend the shot, the line you are shown has to be the
   * bent one. It resolves here, in one place, instead of once for the sim and
   * again for the drawing. */
  function updateAim() {
    mouse.wx = (mouse.sx - view.w * 0.5) / cam.zoom + cam.x - cam.shakeX;
    mouse.wy = (mouse.sy - view.h * 0.5) / cam.zoom + cam.y - cam.shakeY;

    aim.wx = mouse.wx; aim.wy = mouse.wy;   // the cursor, where the hand is
    var lvl = assistLevel();
    if (!lvl || scene !== 'play' || !world || !world.player.active()) {
      aim.x = mouse.wx; aim.y = mouse.wy;
      aim.res = null; aim.target = null;
      return;
    }
    var res = T.Aim.solve(world, world.player, mouse.wx, mouse.wy, lvl, aim.target);
    aim.x = res.x; aim.y = res.y;
    aim.res = res;
    aim.target = res.target;
  }

  function assistLevel() {
    return T.Settings ? (T.Settings.get(T.touch ? 'touchAssist' : 'aimAssist') | 0) : 0;
  }

  canvas.addEventListener('mousemove', function (ev) {
    var r = canvas.getBoundingClientRect();
    mouse.sx = ev.clientX - r.left;
    mouse.sy = ev.clientY - r.top;
    updateAim();
  });
  canvas.addEventListener('mousedown', function (ev) {
    ev.preventDefault();
    Audio.resume();
    if (ev.button === 0) {
      mouse.down = true;
      if (scene === 'play') input.firePressed = true;
    } else if (ev.button === 2) {
      mouse.right = true;         // slow-mo, in the modes that have a meter
    }
  });
  global.addEventListener('mouseup', function (ev) {
    if (ev.button === 0) {
      mouse.down = false;
      if (scene === 'play') input.fireReleased = true;
    } else if (ev.button === 2) {
      mouse.right = false;
    }
  });
  canvas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

  /* ---- touch ------------------------------------------------------------
   * The finger is the mouse: put it on a ring to throw, keep it down to swing,
   * lift it to let go. Running and jumping are buttons for the thumbs. Both
   * feed the same input as the keyboard, so the simulation cannot tell. */
  var finger = null;                       // the one that is holding the line

  function clearPad() {
    pad.left = pad.right = pad.jump = pad.slow = false;
    if (tMove) [tMove, tJump, tSlow].forEach(function (el) { el.classList.remove('on', 'l', 'r'); });
  }
  function setTouch(on) {
    if (T.touch === on) return;
    T.touch = on;
    root.classList.toggle('touch', on);
    clearPad();
    about(aboutNow);
    if (picking && curMode) buildKeys(curMode);
    measureTouch();
  }
  /* How much of the screen the buttons cover, so the HUD can stay out of it. */
  function measureTouch() {
    root.classList.toggle('slowmo', !!(world && world.mode.slowmo === 'meter'));
    if (!T.touch) return;
    var m = tMove.getBoundingClientRect(), j = tJump.getBoundingClientRect(), p = tPause.getBoundingClientRect();
    if (!m.width) return;
    var top = tSlow.offsetWidth ? tSlow.getBoundingClientRect().top : j.top;
    T.keep = { bottom: global.innerHeight - j.top + 4, stack: global.innerHeight - top + 4, left: m.right, right: global.innerWidth - j.left,
      corner: global.innerWidth - p.left - 8 };
  }

  function aimAt(ev) {
    var r = canvas.getBoundingClientRect();
    mouse.sx = ev.clientX - r.left;
    mouse.sy = ev.clientY - r.top;
    updateAim();
  }
  function grab(el, ev) { try { el.setPointerCapture(ev.pointerId); } catch (e) { /* already gone */ } }
  canvas.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'mouse') return;
    ev.preventDefault();
    if (scene !== 'play') return;
    grab(canvas, ev);
    finger = ev.pointerId;                 // the newest finger is the one that counts
    aim.target = null;
    aimAt(ev);
    mouse.down = true;
    input.firePressed = true;
  });
  canvas.addEventListener('pointermove', function (ev) { if (ev.pointerId === finger) aimAt(ev); });
  function lift(ev) {
    if (ev.pointerId !== finger) return;
    finger = null;
    mouse.down = false;
    if (scene === 'play') input.fireReleased = true;
  }
  global.addEventListener('pointerup', lift);
  global.addEventListener('pointercancel', lift);
  // or the browser sends a pretend mouse after every tap
  canvas.addEventListener('touchstart', function (ev) { ev.preventDefault(); }, { passive: false });

  // one bar for both ways, so a thumb can slide across without lifting
  function steer(ev) {
    var r = tMove.getBoundingClientRect(), right = ev.clientX > r.left + r.width * 0.5;
    pad.left = !right; pad.right = right;
    tMove.classList.toggle('r', right); tMove.classList.toggle('l', !right);
  }
  function thumb(el, down, move, up) {
    var id = null;
    el.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      if (scene !== 'play') return;
      id = ev.pointerId; grab(el, ev); down(ev);
    });
    if (move) el.addEventListener('pointermove', function (ev) { if (ev.pointerId === id && scene === 'play') move(ev); });
    function end(ev) { if (ev.pointerId === id) { id = null; up(); } }
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('touchstart', function (ev) { ev.preventDefault(); }, { passive: false });
    el.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  }
  thumb(tMove, steer, steer, function () { pad.left = pad.right = false; tMove.classList.remove('l', 'r'); });
  thumb(tJump, function () { pad.jump = input.jumpPressed = true; tJump.classList.add('on'); }, null,
    function () { pad.jump = false; tJump.classList.remove('on'); });
  thumb(tSlow, function () { pad.slow = true; tSlow.classList.add('on'); }, null,
    function () { pad.slow = false; tSlow.classList.remove('on'); });
  function padPause() { if (net) { if (!toLobby()) toMenu(); } else pause(); }
  tPause.addEventListener('click', padPause);
  // a second finger never makes a click, so with a thumb on the arrows this is the only way in
  tPause.addEventListener('touchend', function (ev) {
    ev.preventDefault();
    var t = ev.changedTouches[0];
    if (scene === 'play' && tPause.contains(document.elementFromPoint(t.clientX, t.clientY))) padPause();
  });

  // whichever hand moved last decides: plenty of laptops have both
  document.addEventListener('pointerdown', function (ev) { setTouch(ev.pointerType !== 'mouse'); }, true);
  document.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse') setTouch(false); }, true);

  // the slow-mo meter is on its button here, since there is no cursor to wear it
  var slowShown = -1;
  function drawSlowKey() {
    if (!T.touch || world.mode.slowmo !== 'meter') return;
    var v = Math.round(world.slowCharge * 50) / 50 + (world.slowLock ? 2 : 0);
    if (v === slowShown) return;
    slowShown = v;
    tSlow.style.setProperty('--left', Math.round(world.slowCharge * 100) + '%');
    tSlow.classList.toggle('dry', !!world.slowLock);
  }

  /* ---- events -> sound, particles, camera -------------------------------
   * Every event carries the body it happened to, so four players make four
   * sets of sparks in four places. `loud` is false for the runs behind the
   * menu: same sparks, no sound. */
  var OUCH = { moon: ['CHOMP!', 'v_wah'], spike: ['OW!', 'v_oof'], pit: ['BYE!', 'v_wah'], enemy: ['BONK!', 'v_bonk'], shot: ['POW!', 'v_oof'] };

  function drain(w, c, loud) {
    var snd = loud ? Audio.play : function () { };
    for (var i = 0; i < w.events.length; i++) {
      var ev = w.events[i], d = ev.data || {}, p = ev.p || w.player, mine = p === w.player;
      var px = p.cx(), py = p.cy(), at = { x: d.x == null ? px : d.x, y: d.y == null ? py : d.y };
      switch (ev.type) {
        case 'thwip':
          at.semi = M.clamp((300 - d.L) / 70, -2.5, 3.5);        // short rope, high snap
          snd('thwip', at);
          FX.burst(d.x, d.y, 12, 230, 0.34, 5, P.web, 'web');
          if (!mine) break;
          chain++;
          var l = d.L || 1;
          Cam.kick(c, (d.x - px) / l * 7, (d.y - py) / l * 7, 0.05);
          if (chain > 1) snd('ping', { semi: Music.chainNote(chain - 2), at: 0.02 });
          if ((chain === 1 && Math.random() < 0.5) || chain % 6 === 0) snd('v_thwip', { at: 0.01 });
          if (chain % 5 === 0) Juice.pop('x' + chain, px, py - 42, chain >= 10 ? P.accent : P.gold, 33);
          Juice.heat(chain / 10);
          break;
        case 'release':
          snd('release', at);
          FX.burst(px, py, 5, 130, 0.24, 4, P.web, 'web');
          if (mine && p.speed() > 950 && Math.random() < 0.3) snd('v_whee');
          break;
        case 'taut': snd('taut', { x: px, y: py, g: 0.5 + (d.r || 0) * 0.6 }); break;
        case 'whiff':
          snd('whiff', at);
          FX.burst(d.x, d.y, 4, 90, 0.2, 3, 'rgba(233,237,255,0.7)', 'web');
          break;
        case 'stick':
          snd('stick', at); snd('v_yoink', at);
          snd('v_mmph', { x: at.x, y: at.y, at: 0.6 });
          if (loud) Audio.duck(0.35, 0.12);
          Cam.kick(c, 0, 0, 0.09);
          Juice.pop('YOINK!', d.x, d.y - 34, P.web, 22);
          FX.burst(d.x, d.y, 26, 300, 0.5, 6, P.cocoon, 'web');
          break;
        case 'clank':
          snd('clank', at); snd('v_bonk', at);
          Juice.pop('BONK', d.x, d.y - 30, P.armor, 22);
          FX.burst(d.x, d.y, 12, 280, 0.3, 4, P.gold);
          break;
        case 'land':
          var hit = +ev.data || 0.35;
          snd('land', { x: px, y: py, g: 0.35 + hit * 0.65, semi: hit < 1 ? 3 : 0 });
          if (mine && hit === 1) {
            Cam.kick(c, 0, -9, 0);
            if (chain >= 4 && Math.random() < 0.5) snd('v_oof', { g: 0.7 });
          }
          FX.cone(px, p.y + p.h, 0, -1, 6 + Math.round(hit * 12), 170 * (0.4 + hit), 0.35, 5, 'rgba(180,200,240,0.8)');
          break;
        case 'scuff':
          snd('scuff', at);
          FX.cone(px, p.y + p.h, -M.sign(p.vx) || -1, -0.4, 7, 240, 0.3, 4, 'rgba(200,215,255,0.7)');
          break;
        case 'jump':
          snd('jump', at);
          if (mine && Math.random() < 0.4) snd('v_hup');
          FX.cone(px, p.y + p.h, 0, 1, 5, 120, 0.25, 4, 'rgba(180,200,240,0.7)');
          break;
        case 'shoot': snd('shoot', at); break;
        case 'telegraph': snd('telegraph', d.cx ? { x: d.cx(), y: d.cy() } : at); break;
        case 'spark':
          snd('spark', at);
          FX.burst(d.x, d.y, 6, 180, 0.25, 4, P.hazard);
          break;
        case 'hurt':
          snd('hurt', at);
          if (mine) { snd('v_oof'); Juice.pop('OOF!', px, py - 34, P.hazard, 22); chain = 0; Juice.heat(0); }
          FX.burst(px, py, 14, 260, 0.4, 5, P.hazard);
          break;
        case 'respawn':
          snd('respawn', at);
          if (mine) { chain = 0; Juice.restart(); }
          FX.burst(px, py, 18, 240, 0.5, 5, P.body);
          break;
        case 'goal':
          snd('goal', at);
          if (loud) Audio.duck(0.7, 0.5);
          var G = w.level.goal, gx = G.x + G.w * 0.5, gy = G.y + G.h * 0.5;
          FX.burst(gx, gy, 60, 480, 1.0, 6, P.goal);
          FX.burst(gx, gy, 34, 340, 1.0, 6, P.gold);
          if (mine) Cam.kick(c, 0, 0, 0.3);
          break;
        case 'walljump':
          snd('walljump', at);
          if (mine) { Cam.kick(c, d.dir * 5, 0, 0); if (Math.random() < 0.35) snd('v_hup'); }
          FX.cone(d.x, d.y, -d.dir, 0.3, 11, 260, 0.32, 4, 'rgba(200,215,255,0.85)');
          break;
        case 'boost':
          snd('boost', at); snd('v_whee', { at: 0.12 });
          if (loud) Audio.duck(0.4, 0.15);
          if (mine) Cam.kick(c, -d.pad.dx * 16, -d.pad.dy * 16, -0.16);
          Juice.pop('BOING!', d.x, d.y - 40, P.boost, 33);
          FX.cone(d.x, d.y, d.pad.dx, d.pad.dy, 26, 620, 0.45, 6, P.boost);
          FX.burst(d.x, d.y, 12, 260, 0.35, 5, '#fff3cf');
          break;
        case 'websho': snd('websho', at); break;
        case 'websplat':
          snd('websplat', at);
          FX.burst(d.x, d.y, 7, 150, 0.3, 4, P.cocoon, 'web');
          break;
        case 'snap':
          snd('snap', at); snd('v_uhoh', { at: 0.05 });
          Juice.pop('SNAP!', d.x, d.y - 26, P.fuse, 22);
          FX.burst(d.x, d.y, 16, 300, 0.45, 5, P.fuse, 'web');
          FX.burst(d.x, d.y, 8, 160, 0.6, 4, P.hazard);
          break;
        case 'die':
          var o = OUCH[d.cause] || OUCH.spike;
          snd('die', at); snd(o[1], { at: 0.02 });
          if (loud) Audio.duck(0.75, 0.22);
          Cam.kick(c, 0, 14, 0.14);
          Juice.shatter(p);
          Juice.pop(o[0], d.x, d.cause === 'pit' ? c.y + 60 : d.y - 40, P.hazard, 33);
          FX.burst(d.x, d.y, 34, 420, 0.7, 6, P.hazard);
          FX.burst(d.x, d.y, 18, 240, 0.9, 5, P.body);
          break;
        default:
          if (T.Lab) T.Lab.event(ev.type, d, p, snd, c);
      }
    }
    w.events.length = 0;
  }
  function drainQuiet(w) { drain(w, T.Attract.cam, false); }

  /* Things that are a condition rather than an event: feet, brick dust, the
   * people you just missed. */
  function ambience(dt) {
    var p = world.player, i, e, dx, dy;
    var ph = Math.floor(p.runPhase / Math.PI);
    if (p.grounded && Math.abs(p.vx) > 60 && ph !== stepPhase) Audio.play('step');
    stepPhase = ph;
    if (p.grounded && !p.web && chain) { chain = 0; Juice.heat(0); }

    if (p.sliding) {
      if (!wasSliding) Audio.play('slide');
      if (Math.random() < 0.5) {
        FX.cone(p.x + (p.wallDir > 0 ? p.w : 0), p.cy() + 8, -p.wallDir, -0.6,
          1, 150, 0.3, 3, 'rgba(200,215,255,0.7)');
      }
    }
    wasSliding = p.sliding;

    eepCd -= dt;
    if (eepCd <= 0 && p.speed() > 460) {
      for (i = 0; i < world.enemies.length; i++) {
        e = world.enemies[i]; dx = e.cx() - p.cx(); dy = e.cy() - p.cy();
        if (dx * dx + dy * dy < 90 * 90) {
          Audio.play(e.stuck ? 'v_mmph' : 'v_eep', { x: e.cx(), y: e.cy() });
          eepCd = 0.8;
          break;
        }
      }
    }

    if (world.slowActive !== wasSlow) Audio.play(world.slowActive ? 'slowin' : 'slowout');
    if (world.slowLock && !wasLocked) Audio.play('denied');
    wasSlow = world.slowActive; wasLocked = world.slowLock;
  }

  /* One number for the band: how fast, how long without touching down, and in
   * a tower how high. The lift walks up a major scale, a step per fifth. */
  var LIFT = [0, 2, 4, 5, 7, 9];
  function conduct(dt) {
    var p = world.player, v = 0.16 + M.clamp(p.speed() / 1000, 0, 1) * 0.56 + Math.min(1, chain / 8) * 0.34;
    if (world.level.axis === 'y') {
      var up = M.clamp(world.height() / world.level.climb, 0, 1);
      v = v * 0.8 + up * 0.35;
      Music.setLift(LIFT[Math.min(5, Math.floor(up * 5.01))]);
    } else Music.setLift(0);
    Music.setIntensity(v, dt);
  }

  /* ---- loop ------------------------------------------------------------- */
  /* Resolution scale is the single biggest lever on a weak device: the canvas
   * backing store is width * height * dpr^2 pixels, so halving the scale is a
   * quarter of the fill cost. The CSS size never changes, so the game still
   * fills the window — it is just rendered smaller and stretched up. */
  /* ---- adaptive resolution ---------------------------------------------
   * The one lever that always works, driven by what the machine is actually
   * doing rather than by what it claims to be.
   *
   * settings.js explains at length why the old startup benchmark was deleted
   * and must not come back in that form: it timed twenty frames during page
   * load, with the webfont and twenty PNGs still decoding, and pinned capable
   * machines to LOW on the strength of it. This is the opposite on every axis
   * that mattered. It measures continuously during PLAY rather than once at the
   * worst possible moment. It acts on a sustained count of missed frames
   * rather than on a sample. It moves one small step at a time and climbs back
   * up as readily as it drops. It never writes a stored setting — RESOLUTION
   * still means exactly what the player set it to, and this only ever scales
   * BELOW that — and it is never remembered across sessions, so a bad
   * afternoon cannot leave the game permanently soft. And it says so: the FPS
   * readout shows the factor whenever it is doing anything at all.
   *
   * Resolution only, deliberately. Toggling detail would pop — a layer or a
   * shadow blinking in and out as the framerate wobbles is far more
   * distracting than the same scene rendered slightly softer. */
  var ADAPT_STEPS = [1, 0.85, 0.72, 0.6, 0.5];
  var adapt = { step: 0, hold: 2000, n: 0, slow: 0, fast: 0, good: 0 };

  /* Ignore the next stretch of frames: a page load, a level start, a resize
   * and a step of its own are all moments when a frame time says nothing about
   * the machine. In MILLISECONDS rather than frames, because a frame count is
   * a longer wall-clock wait the slower the machine is, which is precisely
   * backwards — the struggling machine would be the one kept waiting. */
  function adaptSettle(ms) {
    adapt.hold = ms || 2000;
    adapt.n = adapt.slow = adapt.fast = 0;
  }

  function adaptFrame(ms) {
    var S = T.Settings;
    if (!S || !S.get('adaptive')) {
      if (adapt.step !== 0) { adapt.step = 0; adaptSettle(); resize(); }
      return;
    }
    if (adapt.hold > 0) { adapt.hold -= ms; return; }

    /* The budget is 60fps, or the frame limit if one is set. A display that
     * is simply vsynced at 60 lands ON the budget rather than over it, so a
     * machine coasting at its refresh rate is never mistaken for one that is
     * struggling — this only ever engages when 60 genuinely is not being met. */
    var cap = S.get('fpsCap');
    var budget = 1000 / (cap > 0 ? cap : 60);
    adapt.n++;
    if (ms > budget * 1.15) adapt.slow++;
    else if (ms < budget * 0.75) adapt.fast++;
    if (adapt.n < 45) return;

    var n = adapt.n, slow = adapt.slow, fast = adapt.fast;
    adapt.n = adapt.slow = adapt.fast = 0;

    if (slow > n * 0.5 && adapt.step < ADAPT_STEPS.length - 1) {
      // half the window missed: drop a step now, and judge nothing for a beat
      adapt.step++; adapt.good = 0; adaptSettle(600); resize();
    } else if (fast > n * 0.9 && adapt.step > 0) {
      // climbing back resizes the buffer and re-bakes the sky, so make it earn
      // the trip: four clean windows in a row, not one lucky one
      if (++adapt.good >= 4) { adapt.step--; adapt.good = 0; adaptSettle(600); resize(); }
    } else {
      adapt.good = 0;
    }
  }

  /* Departure Mono is only sharp when its 11px grid lands on whole device
   * pixels. At 125% display scaling nothing in a fixed 11/22/33 scale does, so
   * pick the nearest size that is n x 11 real pixels and hand it to the page.
   * The canvas asks T.crisp() for the same answer.
   *
   * Menus are enlarged by --z on big windows. --vw and --vh are one hundredth
   * of the window measured inside that, so sizes in the page can use them. */
  function typeScale() {
    var d = global.devicePixelRatio || 1, st = document.documentElement.style, z = T.uiScale(view);
    function crisp(want) { return T.crisp(want * z, d) / z; }
    var w = view.w / z, h = view.h / z, upright = view.h > view.w;
    var small = crisp(14), wide = Math.max(0.67, Math.min(1, w / (T.touch || upright ? 700 : 1000)));
    st.setProperty('--z', z); st.setProperty('--vw', w / 100 + 'px'); st.setProperty('--vh', h / 100 + 'px');
    [['micro', small], ['small', small], ['body', small], ['lead', crisp(22)], ['head', crisp(33 * wide)],
      ['display', crisp(44 * wide)], ['clock', crisp(66 * wide)],
      ['mark', crisp(Math.min(132, w * (upright ? 0.2 : 0.13), h * 0.2))]]
      .forEach(function (t) { st.setProperty('--t-' + t[0], t[1] + 'px'); });
  }

  function resize() {
    var S = T.Settings;
    var scale = (S ? S.get('resScale') : 1) * ADAPT_STEPS[adapt.step];
    view.dpr = Math.min(2, global.devicePixelRatio || 1) * scale;
    view.w = canvas.clientWidth || global.innerWidth;
    view.h = canvas.clientHeight || global.innerHeight;
    typeScale();
    canvas.width = Math.max(1, Math.round(view.w * view.dpr));
    canvas.height = Math.max(1, Math.round(view.h * view.dpr));
    // upscaling a low-res buffer should stay crisp for pixel art
    canvas.style.imageRendering = scale < 1 && !(T.Q && T.Q.smoothing)
      ? 'pixelated' : 'auto';
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  }
  global.addEventListener('resize', function () { adaptSettle(1000); resize(); measureTouch(); });
  /* A settings change can alter the backing-store size, so re-fit immediately.
   * It also invalidates whatever the scaler had concluded — the frames it
   * judged were drawn at a different quality — so the measurement restarts.
   * And switching the scaler OFF has to hand the resolution back
   * here rather than on the next play frame, or turning it off from the menu
   * looks like it did nothing until you start a level. */
  var prior = T.onSettingsChange;
  T.onSettingsChange = function () {
    if (prior) prior();
    if (T.Settings && !T.Settings.get('adaptive')) adapt.step = 0;
    adaptSettle();
    resize();
  };

  setTouch(!!(global.matchMedia && global.matchMedia('(hover: none) and (pointer: coarse)').matches));

  var wasSliding = false;
  var ui = { time: 0, alpha: 1, best: null, aim: null, match: null,
    stalled: false, ghost: null, ghostLabel: null, attract: false, ace: null, chain: 0, exit: 0, teach: null };

  /* ---- the driver -------------------------------------------------------
   * Real seconds in, whole ticks out. This is the only place the two clocks
   * touch, and the loop is deliberately the dullest code in the project:
   * accumulate, run whole ticks, keep the remainder for the renderer to
   * interpolate with.
   *
   * The accumulator is capped rather than chased. If the tab was backgrounded
   * for ten seconds, running six hundred catch-up ticks would freeze the page
   * and, in a match, would not help anyway — the relay is the only thing that
   * decides when a tick may run. Dropping the backlog is the honest choice.
   *
   * In a match every tick comes from net/client.js, which will only hand one
   * over when it holds every player's input for it. When it will not, the
   * loop simply does not advance: no prediction, no rollback, nothing to
   * correct later. */
  function advance(dt) {
    if (!match) return;
    simAcc = Math.min(0.25, simAcc + dt);
    /* Claim the drive for this frame up front, not per tick: on a 144Hz screen
     * most frames owe no tick at all, and the session still needs to know
     * somebody is awake down here. */
    if (net) net.lastDriverPump = Date.now();
    var ticks = 0;
    while (simAcc >= C.TICK_DT && ticks < 8) {
      if (net) {
        if (!net.drive(1)) break;            // waiting on the room
      } else {
        var packed = captureInput();
        Proto.unpack(packed, soloIn[0] = soloIn[0] || {});
        var dead = world.state === 'dead';
        // before the tick, not after: the tick that reaches the door ends the
        // match, and asking afterwards dropped the last input of every run
        if (ghostRec && match.state === 'running') ghostRec.push(packed);
        match.tick(soloIn);
        if (dead && world.state === 'playing') attemptRestarted();
        if (world.state === 'clear') { syncWorld(); break; }
      }
      simAcc -= C.TICK_DT;
      ticks++;
      syncWorld();
    }
    if (net) net.drive(0);                   // keep the send window topped up
    renderAlpha = M.clamp(simAcc / C.TICK_DT, 0, 1);
  }

  function step(dt) {
    uiTime += dt;

    if (scene === 'title' || !match || !world) {
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      var aw = T.Attract.step(dt, view, drainQuiet);
      if (!aw) { ctx.fillStyle = '#06070f'; ctx.fillRect(0, 0, view.w, view.h); return; }
      // a new demo starts its own chain: they used to inherit the last one's
      if (aw !== demoWorld || (aw.player.grounded && !aw.player.web)) { demoWorld = aw; chain = 0; Juice.heat(0); }
      FX.update(dt, aw.player);
      Juice.update(dt, aw.player, T.Attract.alpha(), uiTime);
      ui.time = uiTime; ui.alpha = T.Attract.alpha(); ui.aim = ui.match = ui.ghost = ui.teach = null;
      ui.attract = true; ui.exit = 0;
      T.Render.draw(ctx, view, aw, T.Attract.cam, ui);
      if (T.Attract.fade() > 0) {
        ctx.fillStyle = 'rgba(6,7,15,' + T.Attract.fade().toFixed(2) + ')';
        ctx.fillRect(0, 0, view.w, view.h);
      }
      return;
    }

    if (scene === 'play') {
      advance(dt);

      /* The ghost is chased to the live clock rather than to the live tick.
       * Two attempts that both read 4.00 seconds took different numbers of
       * ticks to get there if one spent longer in slow motion, and a race is
       * about the clock. */
      if (ghost && !ghost.done) ghost.advanceTo(world.runTime);

      Audio.listen(cam.x, cam.y, view.w * 0.5 / cam.zoom);
      drain(world, cam, true);
      Cam.follow(cam, world, view, renderAlpha, dt);
      updateAim();
      FX.update(dt, world.player);
      Juice.update(dt, world.player, renderAlpha, uiTime);
      ambience(dt);
      conduct(dt);
      if (T.Teach) T.Teach.step(world, dt);

      Audio.setSpeed(M.clamp((world.player.speed() - 260) / 900, 0, 1));
      Audio.setSlowmo(1 - M.clamp((world.timeScale - C.SLOWMO) / (1 - C.SLOWMO), 0, 1));

      /* A solo run ends the moment the door is touched. A match ends when the
       * round runner says the last round is done, which every client works
       * out for itself off the same tick stream. */
      if (net) {
        if (match.done()) { Audio.setSpeed(0); showMatchResults(); }
      } else if (world.state === 'clear') {
        Audio.setSpeed(0); Audio.setSlowmo(0);
        commitRun();
        outroT = 0;
        show('outro');
      }
    } else if (scene !== 'pause') {
      // the world is over but the sparks are not
      FX.update(dt, world.player);
      Juice.update(dt, world.player, 1, uiTime);
      drain(world, cam, true);
      world.shake = Math.max(0, world.shake - dt * 26);
      Cam.follow(cam, world, view, 1, dt);
      if (scene === 'outro' && (outroT += dt) > 0.62) showResults();
    }

    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    // one object, refilled: this was a fresh literal every frame
    ui.time = uiTime;
    ui.alpha = scene === 'play' ? renderAlpha : 1;
    ui.best = uiBest;
    // on glass the crosshair is only true while a finger is down
    ui.aim = scene === 'play' && world.state === 'playing' && (!T.touch || mouse.down) ? aim : null;
    drawSlowKey();
    ui.match = net ? match : null;
    ui.stalled = !!(net && net.stalled);
    ui.ghost = ghost && !ghost.done ? ghost : null;
    ui.ghostLabel = ghost ? ghostLabel : null;
    ui.attract = false;
    ui.ace = net ? null : aceOf(world);
    ui.chain = chain;
    ui.exit = scene === 'outro' ? M.clamp(outroT / 0.4, 0, 1) : scene === 'results' ? 1 : 0;
    ui.teach = scene === 'play' && T.Teach ? T.Teach.now() : null;
    ui.quiet = scene === 'results' || scene === 'matchend' || scene === 'pause';
    T.Render.draw(ctx, view, world, cam, ui);
  }

  // one lookup per level, not per frame
  var aceW = null, aceV = null;
  function aceOf(w) {
    if (w !== aceW) { aceW = w; aceV = aceTime(w.mode.id, w.level.id); }
    return aceV;
  }

  /* ---- frame pacing + FPS readout ---------------------------------------
   * The limiter skips work rather than sleeping: rAF still fires at the
   * display rate, and we simply return until enough time has passed. A steady
   * 30 reads as far smoother than an unstable 55, and on a laptop it is the
   * difference between warm and roaring. */
  /* A ring rather than a queue. push/shift on a 120-entry array moves every
   * element in it once a frame, forever, for a readout most people never turn
   * on — and it churned a number object per frame while it did. */
  var FPS_N = 120;
  var fpsHist = new Float64Array(FPS_N), fpsAt = 0, fpsFill = 0, fpsSum = 0;
  var last = 0, fpsShown = 0, fpsTimer = 0, nextDue = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    if (T.debug.frozen) return;           // a test is holding the clock

    /* Pace against a running deadline rather than the previous frame's delta.
     * Comparing raw deltas means ordinary vsync jitter — a frame arriving at
     * 15.9ms instead of 16.7 — falls below the threshold and gets thrown
     * away, so a 60Hz display asked for 60fps stutters. A deadline with a
     * couple of milliseconds of tolerance absorbs that, and clamping it
     * forward stops a stall from queueing a burst of catch-up frames. */
    var cap = T.Settings ? T.Settings.get('fpsCap') : 0;
    if (cap > 0) {
      var interval = 1000 / cap;
      if (now < nextDue - 2) return;
      nextDue = Math.max(now + interval * 0.5, nextDue + interval);
    } else {
      nextDue = 0;
    }

    var raw = last ? (now - last) / 1000 : 1 / 60;
    last = now;

    var dt = Math.min(0.05, raw);
    step(dt);

    // frame-time history for the counter, its graph, and the adaptive scaler.
    // The running sum is maintained rather than re-added every quarter second.
    var ms = raw * 1000;
    fpsSum += ms - fpsHist[fpsAt];
    fpsHist[fpsAt] = ms;
    fpsAt = (fpsAt + 1) % FPS_N;
    if (fpsFill < FPS_N) fpsFill++;
    fpsTimer += raw;
    if (fpsTimer > 0.25) {
      fpsTimer = 0;
      fpsShown = fpsSum > 0 ? Math.round(1000 / (fpsSum / fpsFill)) : 0;
    }

    // measured only while playing: a menu frame draws one rect and would tell
    // the scaler this machine is faster than it is
    if (scene === 'play') adaptFrame(ms); else adaptSettle();

    if (T.Q && T.Q.fpsShow) drawFps();
  }

  /* Drawn straight to the canvas after everything else, in screen space, so
   * it survives every camera transform and costs nothing when off. */
  function drawFps() {
    // bottom RIGHT: the bottom-left corner already belongs to the speed bar,
    // and the two were drawing on top of each other
    var mode = T.Q.fpsShow, x = view.w - 12, y = view.h - 12 - (T.touch ? T.keep.bottom : 0);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    if (mode === 2) {
      var w = 120, h = 30, gx = x - w, gy = y - h - 14;
      ctx.fillStyle = 'rgba(6,8,16,0.72)';
      ctx.fillRect(gx, gy, w, h);
      // 16.7ms reference line: above it is a missed frame at 60
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(gx, gy + h - 16.7 / 40 * h, w, 1);
      for (var i = 0; i < fpsFill; i++) {
        // oldest first, so the graph still reads left to right
        var f = fpsHist[(fpsAt + FPS_N - fpsFill + i) % FPS_N];
        var bh = Math.max(1, Math.min(40, f) / 40 * h);
        ctx.fillStyle = f > 33 ? P.hazard : f > 17 ? P.gold : P.goal;
        ctx.fillRect(gx + i, gy + h - bh, 1, bh);
      }
    }
    ctx.font = 'bold 13px ' + T.FONT;
    ctx.textAlign = 'right';
    ctx.fillStyle = fpsShown < 30 ? P.hazard : fpsShown < 55 ? P.gold : P.goal;
    // never let adaptive resolution be a mystery: if it has scaled the buffer
    // down, the readout says by how much
    ctx.fillText(adapt.step > 0
      ? fpsShown + ' FPS · ' + Math.round(ADAPT_STEPS[adapt.step] * 100) + '%'
      : fpsShown + ' FPS', x, y);
    ctx.textAlign = 'left';
  }

  resize();
  backToModes();
  if (T.Lab) openMode('lab');
  show('title');
  requestAnimationFrame(frame);

  /* No startup benchmark. See the note in settings.js: measuring during page
   * load produced false positives and quietly demoted capable machines. */

  // handy for poking at the sim from the console, and for driving the real
  // frame path from a test harness when rAF is throttled
  global.THWIP.debug = {
    get world() { return world; },
    get match() { return match; },
    get net() { return net; },
    get ghost() { return ghost; },
    get scene() { return scene; },
    get mode() { return scene; },        // back-compat with the old harness
    get gameMode() { return curMode; },
    cam: cam,
    view: view,
    mouse: mouse,
    get keys() { return keys; },        // replaced on pause and blur, so never hold on to it
    step: step,
    resize: resize,
    start: startLevel,
    pause: pause,
    resume: resume,
    get ghostRec() { return ghostRec; },
    open: openMode,
    /* start(levelIndex) plays inside whatever mode is open; this jumps
     * straight to a map by id from the console. */
    play: function (levelId, modeId) {
      openMode(modeId || 'fast');
      var i = curMode.levels.indexOf(levelId);
      startLevel(i < 0 ? 0 : i);
    },
    input: input
  };
})(typeof window !== 'undefined' ? window : globalThis);
