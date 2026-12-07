/* Mock data for the AfterParty prototype.
   Everything is generated fresh by MOCK.build() so "Reset demo data" always returns to the same story.
   Dates are relative to "now" so countdowns and "past/upcoming" labels always make sense. */
(function () {
  const H = 3600e3, D = 24 * H;

  const NAMES = [
    'Kabir Malhotra', 'Ishita Rao', 'Aarav Mehta', 'Zoya Merchant', 'Ananya Iyer', "Rohan D'Souza",
    'Meher Gill', 'Dev Banerjee', 'Sana Qureshi', 'Tenzin Dorji', 'Priya Nair', 'Arjun Reddy',
    'Fatima Sheikh', 'Nikhil Joshi', 'Lauren Kim', 'Mateo García', 'Aisha Bello', 'Yuki Tanaka',
    'Chloé Martin', 'Olu Adeyemi', 'Harpreet Kaur', 'Vikram Singh', 'Neha Kapoor', 'Karan Bhatia',
    'Diya Chatterjee', 'Sameer Khan', 'Ritu Agarwal', 'Omar Farooq', 'Sofia Rossi', 'Ethan Wong',
    'Maya Fernandes', 'Ira Kulkarni', 'Parth Shah', 'Leela Menon', 'Jai Thakur', 'Noor Ahmed',
    'Tara Bose', 'Aditya Pillai', 'Ruhi Sethi', 'Kunal Verma', 'Ana Lima', 'Ben Carter',
    'Simran Dhillon', 'Rahul Ghosh', 'Anika Das', 'Zara Ali', 'Hiro Sato', 'Gauri Patil',
    'Imran Siddiqui', 'Esha Bhatt', 'Lucas Müller', 'Nandini Rao', 'Kiara Dsouza', 'Vivaan Saxena',
    'Mira Jain', 'Samuel Okafor', 'Tanvi Desai', 'Rhea Kapur', 'Aryan Chopra', 'Pallavi Nambiar'
  ];

  const EMOJI = ['💃', '🕺', '🎉', '🥂', '🪔', '🌸', '🎂', '📸', '🌙', '✨', '🍰', '🎶', '🌼', '💍', '🫶', '🥳', '🎈', '🍹', '🌺', '🎊', '😂', '🤳', '🍕', '🌅'];

  // Small deterministic random so every reset looks identical
  function rng(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

  function phoneFor(i) { return '98' + String(10000000 + i * 7919).slice(0, 8); }

  function build() {
    const now = Date.now();
    const r = rng(42);
    const people = {};
    const me = { id: 'u_me', name: 'Riya Sharma', phone: '9876543210', hue: 18 };
    people.u_me = me;
    NAMES.forEach((name, i) => {
      const id = 'p_' + (i + 1);
      people[id] = { id, name, phone: phoneFor(i + 1), hue: Math.floor(r() * 360) };
    });
    const P = i => 'p_' + i; // person id by 1-based index

    let pc = 0;
    const photos = {};
    function addPhoto(eventId, by, extra) {
      pc++;
      const id = 'ph_' + String(pc).padStart(3, '0');
      const h1 = Math.floor(r() * 360);
      photos[id] = Object.assign({
        id, eventId, by,
        h1, h2: (h1 + 30 + Math.floor(r() * 60)) % 360,
        emoji: EMOJI[Math.floor(r() * EMOJI.length)],
        kind: 'photo', duration: 0, private: false, favBy: [], likes: Math.floor(r() * 24),
        reactions: { '🔥': Math.floor(r() * 6), '😂': Math.floor(r() * 4), '😍': Math.floor(r() * 8) },
        broken: false, ts: now - Math.floor(r() * 5 * H), sizeMb: +(2 + r() * 4).toFixed(1)
      }, extra || {});
      return id;
    }

    function guestList(indices, rsvps) {
      return indices.map((i, k) => ({ id: P(i), rsvp: rsvps[k % rsvps.length], addedAt: now - (10 - (k % 10)) * D }));
    }

    const events = {};

    // 1. The host's upcoming wedding (scenario 1, 5)
    events.evt_01 = {
      id: 'evt_01', type: 'wedding', name: "Riya & Kabir's Wedding", hostId: 'u_me',
      date: new Date(now + 12 * D).setHours(19, 0, 0, 0), venue: { name: 'The Leela Palace', area: 'Udaipur' },
      theme: 'desi-glam', cover: { h1: 340, h2: 20, emoji: '💍' }, plan: 'free', archived: false,
      guests: guestList([1, 2, 3, 5, 7, 8, 9, 11, 13, 15, 17, 21], ['going', 'going', 'maybe', null, 'going', 'no', null, 'going', 'maybe', 'going', null, 'going']),
      invite: { template: 'marigold', title: "Riya & Kabir are getting married!", message: 'Three days of haldi, dancing and too much food. Come celebrate with us in Udaipur 💛', sent: 0, design: null },
      reveal: { enabled: false, at: null, changedAt: null },
      menu: null, timeline: [], checklist: null
    };
    addPhoto('evt_01', 'u_me', { emoji: '💍', ts: now - 2 * D });
    addPhoto('evt_01', 'u_me', { emoji: '🌼', ts: now - 2 * D });
    addPhoto('evt_01', P(1), { emoji: '🫶' });
    addPhoto('evt_01', P(2), { emoji: '💃' });
    addPhoto('evt_01', P(3), { emoji: '🎶', kind: 'video', duration: 18 });
    addPhoto('evt_01', P(5), { emoji: '🌸' });
    addPhoto('evt_01', P(5), { emoji: '🥂', private: true });
    addPhoto('evt_01', P(2), { emoji: '🌙', private: true });   // visible only when "View as guest" (Ishita)
    addPhoto('evt_01', P(7), { emoji: '✨' });
    addPhoto('evt_01', P(9), { emoji: '🎊' });
    addPhoto('evt_01', P(12), { emoji: '🍰' });

    // 2. A past birthday the host threw: archived, full album, recap ready
    events.evt_02 = {
      id: 'evt_02', type: 'birthday', name: 'Aanya turns 25 🎂', hostId: 'u_me',
      date: now - 58 * D, venue: { name: 'Bombay Canteen', area: 'Lower Parel, Mumbai' },
      theme: 'y2k', cover: { h1: 190, h2: 300, emoji: '🎂' }, plan: 'party', archived: true,
      guests: guestList([4, 6, 10, 14, 16, 18, 19, 20, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31],
        ['going', 'going', 'going', 'no', 'going', 'maybe']),
      invite: { template: 'y2k', title: 'Aanya turns 25!', message: "Y2K fits only. Glitter mandatory.", sent: 18, design: { source: 'ai', tpl: 'y2k', emoji: '🎂', name: 'Y2K sparkle', hue: 0 } },
      reveal: { enabled: true, at: now - 57 * D, changedAt: null },
      menu: null, timeline: [], checklist: null
    };
    const evt2Uploaders = ['u_me', P(4), P(6), P(10), P(16), P(18), P(19), P(20), P(22)];
    for (let i = 0; i < 36; i++) addPhoto('evt_02', evt2Uploaders[i % evt2Uploaders.length], { ts: now - 58 * D + i * 600e3 });

    // 3. Tonight: the user is a guest. Live album, used for the guest upload scenarios
    events.evt_03 = {
      id: 'evt_03', type: 'party', name: "Diwali Night at Zoya's", hostId: P(4),
      date: now - 1.5 * H, venue: { name: "Zoya's terrace", area: 'Bandra West, Mumbai' },
      theme: 'bollywood', cover: { h1: 30, h2: 330, emoji: '🪔' }, plan: 'free', archived: false,
      guests: guestList([1, 2, 6, 8, 10, 12, 14, 16, 33, 34, 35, 36, 37, 38], ['going', 'going', 'maybe', 'going', null, 'no']).concat([{ id: 'u_me', rsvp: null, addedAt: now - 3 * D }]),
      invite: { template: 'marigold', title: 'Diwali Night 🪔', message: 'Diyas, cards, mithai. Wear something sparkly!', sent: 15, design: { source: 'ai', tpl: 'marigold', emoji: '🪔', name: 'Marigold glow', hue: 0 } },
      reveal: { enabled: false, at: null, changedAt: null },
      menu: null, timeline: [], checklist: null
    };
    const evt3Uploaders = [P(4), P(4), P(1), P(2), P(6), P(8), P(12), P(14), P(33), P(34), P(35), P(4), P(16), P(36)];
    evt3Uploaders.forEach(by => addPhoto('evt_03', by, {}));
    addPhoto('evt_03', 'u_me', { emoji: '🪔' });
    addPhoto('evt_03', 'u_me', { emoji: '🤳' });
    addPhoto('evt_03', 'u_me', { emoji: '🍰' });
    addPhoto('evt_03', 'u_me', { emoji: '🎇' });
    addPhoto('evt_03', P(12), { private: true, emoji: '🍹' });   // someone else's private photo: never shown to the user
    addPhoto('evt_03', P(37), { private: true, emoji: '😂' });
    addPhoto('evt_03', P(38), { broken: true });                  // fails to load, has retry
    addPhoto('evt_03', P(34), { kind: 'video', duration: 12, emoji: '🎶' });
    addPhoto('evt_03', P(2), { private: true, emoji: '🌙' });       // "View as guest" persona (Ishita)'s own private photo

    // 4. Upcoming sangeet: user is a guest who already RSVPd, reveal is locked
    events.evt_04 = {
      id: 'evt_04', type: 'wedding', name: "Meher & Dev's Sangeet", hostId: P(7),
      date: now + 20 * D, venue: { name: 'Taj Lands End', area: 'Bandra, Mumbai' },
      theme: 'bollywood', cover: { h1: 300, h2: 350, emoji: '💃' }, plan: 'wedding', archived: false,
      guests: guestList([8, 3, 11, 19, 21, 39, 40], ['going', 'going', 'maybe']).concat([{ id: 'u_me', rsvp: 'going', addedAt: now - 6 * D }]),
      invite: { template: 'neon', title: 'Sangeet Night', message: 'Practice your steps. We will be judging.', sent: 60, design: { source: 'upload', sample: true, h1: 300, h2: 350, emoji: '💃', name: 'Uploaded design' } },
      reveal: { enabled: true, at: now + 21 * D, changedAt: null },
      menu: null, timeline: [], checklist: null
    };
    [P(7), P(8), P(7), P(3), P(11), P(7), 'u_me', P(19)].forEach(by => addPhoto('evt_04', by, {}));

    // 5. Planner Pro client event: no theme yet, only 3 photos (short reel warning)
    events.evt_05 = {
      id: 'evt_05', type: 'wedding', name: 'Mehta–Shah Sangeet', hostId: 'u_me', clientName: 'Pooja Mehta',
      date: now + 34 * D, venue: null, theme: null, cover: { h1: 160, h2: 40, emoji: '🎶' }, plan: 'wedding', archived: false,
      guests: guestList([41, 42, 43, 44, 45, 46], ['going', null, 'maybe']),
      invite: { template: 'minimal', title: 'Mehta–Shah Sangeet', message: 'Save the date!', sent: 0, design: null },
      reveal: { enabled: false, at: null, changedAt: null },
      menu: null, timeline: [], checklist: null, isClient: true
    };
    addPhoto('evt_05', 'u_me', { emoji: '🎶' });
    addPhoto('evt_05', 'u_me', { emoji: '🌺' });
    addPhoto('evt_05', P(41), { emoji: '🫶' });

    // Phone gallery for the upload picker (special files flagged)
    const gallery = [];
    for (let i = 0; i < 40; i++) {
      const h1 = Math.floor(r() * 360);
      const g = { id: 'g_' + i, h1, h2: (h1 + 50) % 360, emoji: EMOJI[(i * 7) % EMOJI.length], kind: 'photo', ext: 'JPG', sizeMb: +(1.5 + r() * 5).toFixed(1), duration: 0 };
      if (i === 3) { g.ext = 'HEIC'; }
      if (i === 7) { g.sizeMb = 28.4; }
      if (i === 10) { g.kind = 'video'; g.ext = 'MP4'; g.duration = 14; g.sizeMb = 22; }
      if (i === 16) { g.kind = 'video'; g.ext = 'MP4'; g.duration = 31; g.sizeMb = 41; }
      gallery.push(g);
    }

    // Phone contacts for "Import from contacts" (two collide with existing guests' numbers)
    const contacts = [];
    for (let i = 13; i <= 60; i++) {
      if ([13, 15, 17, 21].includes(i)) continue; // already on evt_01
      contacts.push({ id: 'c_' + i, name: people[P(i)].name, phone: people[P(i)].phone, personId: P(i) });
    }
    contacts.splice(4, 0, { id: 'c_dup', name: 'Ishu (new number?)', phone: people[P(2)].phone, personId: null });
    contacts.splice(9, 0, { id: 'c_noname', name: '', phone: '9820011223', personId: null });

    return {
      v: 3,
      theme: 'dark',
      onboarded: false,
      session: { loggedIn: false },
      me: Object.assign({}, me, { defaultPrivacy: 'shared', notif: { rsvp: true, uploads: true, reveal: true, tips: false } }),
      people,
      events,
      eventOrder: ['evt_03', 'evt_01', 'evt_04', 'evt_05', 'evt_02'],
      photos,
      gallery,
      contacts,
      uploads: [],
      lastEventId: 'evt_03',
      revealSeen: {},
      planner: { status: 'trial', daysLeft: 3 },
      proto: { offline: false, forceFail: false, payOutcome: 'success', viewAs: 'me', persist: false }
    };
  }

  /* ---------- Suggestion libraries ---------- */
  const THEMES = [
    { id: 'boho', label: 'Boho', emoji: '🌾' },
    { id: 'bollywood', label: 'Bollywood', emoji: '🎬' },
    { id: 'y2k', label: 'Y2K', emoji: '💿' },
    { id: 'minimal', label: 'Minimal', emoji: '🤍' },
    { id: 'desi-glam', label: 'Desi Glam', emoji: '✨' },
    { id: 'beach', label: 'Beach', emoji: '🏖️' }
  ];

  const DECOR = {
    boho: [
      { title: 'Pampas & macramé arch', text: 'Dried grass, cream macramé and fairy lights behind the couple.', sw: ['#E9D8C4', '#C8A27A', '#8A6A4A'] },
      { title: 'Low floor seating', text: 'Rugs, jute mats and big cushions around a low table.', sw: ['#B5651D', '#E3C9A8', '#6B4F3A'] },
      { title: 'Terracotta candle clusters', text: 'Mismatched clay pots with tealights on every table.', sw: ['#C0603B', '#F2D0A9', '#3E2B20'] }
    ],
    bollywood: [
      { title: 'Filmy poster wall', text: 'Hand-painted movie posters starring the hosts. Instant photo spot.', sw: ['#E63946', '#FFB703', '#1D3557'] },
      { title: 'Marquee light letters', text: 'Giant light-up initials at the dance floor entrance.', sw: ['#FFD166', '#EF476F', '#2B2D42'] },
      { title: 'Red carpet entry', text: 'A short red carpet with paparazzi-style flash props.', sw: ['#9D0208', '#F48C06', '#FAF3DD'] }
    ],
    y2k: [
      { title: 'Chrome & holo balloons', text: 'Iridescent balloons, silver streamers and butterfly clips.', sw: ['#C0C0C0', '#FFB3EC', '#9FF3FF'] },
      { title: 'Flip-phone photo booth', text: 'Oversized flip phone frame for selfies.', sw: ['#FF6EC7', '#7DF9FF', '#FFF6A8'] },
      { title: 'Lava lamp corners', text: 'Lava lamps and inflatable chairs in every corner.', sw: ['#FF5E78', '#B388EB', '#FFD6E0'] }
    ],
    minimal: [
      { title: 'White florals, one colour pop', text: 'All-white flowers with one accent colour in the napkins.', sw: ['#FFFFFF', '#E8E2D9', '#C2410C'] },
      { title: 'Linen & candlelight', text: 'Natural linen runners and tall taper candles.', sw: ['#F5F0E8', '#D6CFC4', '#3A3530'] },
      { title: 'Typographic signage', text: 'Clean black-on-cream signs for menu, seating and hashtags.', sw: ['#111111', '#F7EFE6', '#9C8D80'] }
    ],
    'desi-glam': [
      { title: 'Marigold canopy', text: 'Strings of genda phool overhead with brass urlis below.', sw: ['#FF9F1C', '#FFBF69', '#8C1C13'] },
      { title: 'Mirror-work lounge', text: 'Embroidered bolsters, mirror-work drapes and low diwans.', sw: ['#B5179E', '#F72585', '#FFD60A'] },
      { title: 'Brass & rose petals', text: 'Brass lamps and petal rangoli at every entrance.', sw: ['#B08D57', '#E5383B', '#FFF3E0'] }
    ],
    beach: [
      { title: 'Driftwood aisle', text: 'Driftwood markers, shells and white chiffon in the breeze.', sw: ['#F4E1C1', '#7FB7BE', '#2A6F97'] },
      { title: 'Sunset tiki bar', text: 'Coconut drinks, tiki torches and a golden-hour playlist.', sw: ['#FF9E00', '#FF5400', '#00A6A6'] },
      { title: 'Lantern walkway', text: 'Paper lanterns in the sand leading to the stage.', sw: ['#FFE8A3', '#F28482', '#84A59D'] }
    ]
  };

  const GAMES = {
    icebreakers: [
      { id: 'g1', name: 'Two truths & a shaadi lie', text: 'Guess the made-up story about the couple.', mins: 15 },
      { id: 'g2', name: 'Find the guest', text: 'Bingo cards: "has been to Goa 5 times", "can do the naagin dance".', mins: 20 },
      { id: 'g3', name: 'Emoji movie charades', text: 'Act out Bollywood titles using only emojis on a phone.', mins: 20 }
    ],
    dance: [
      { id: 'g4', name: 'Dance-off by family side', text: "Bride's side vs groom's side, three songs each.", mins: 25 },
      { id: 'g5', name: 'Freeze dance', text: 'Music stops, everyone freezes. Last one moving is out.', mins: 10 },
      { id: 'g6', name: 'Hook-step relay', text: 'Each team learns one viral hook step and passes it on.', mins: 15 }
    ],
    'drinking-free': [
      { id: 'g7', name: 'Mocktail mixology', text: 'Teams invent a mocktail and name it after the hosts.', mins: 30 },
      { id: 'g8', name: 'Antakshari', text: 'The classic. Split into teams, sing from the last letter.', mins: 30 },
      { id: 'g9', name: 'Who said it?', text: 'Read out famous quotes from the hosts. Guess who.', mins: 15 }
    ],
    board: [
      { id: 'g10', name: 'Tambola', text: 'Housie with a prize table. Works for every age.', mins: 40 },
      { id: 'g11', name: 'Codenames: party edition', text: 'Team word-guessing with inside jokes as clues.', mins: 30 },
      { id: 'g12', name: 'Teen patti (chips only)', text: 'Card table with chocolate coins as chips.', mins: 45 }
    ],
    outdoor: [
      { id: 'g13', name: 'Lawn games corner', text: 'Giant Jenga, ring toss, gilli-danda.', mins: 60 },
      { id: 'g14', name: 'Treasure hunt', text: 'Clues hidden around the venue, finale at the cake.', mins: 30 },
      { id: 'g15', name: 'Sack race', text: 'Uncles vs cousins. Someone always falls.', mins: 15 }
    ],
    kids: [
      { id: 'g16', name: 'Musical chairs', text: 'Bollywood soundtrack, small prizes.', mins: 15 },
      { id: 'g17', name: 'Face-painting station', text: 'One artist, a queue of tiny tigers.', mins: 60 },
      { id: 'g18', name: 'Balloon pop hunt', text: 'Notes inside balloons with small gifts.', mins: 20 }
    ]
  };
  const GAME_CATS = [
    { id: 'icebreakers', label: 'Icebreakers', emoji: '🧊' }, { id: 'dance', label: 'Dance', emoji: '🪩' },
    { id: 'drinking-free', label: 'Drinking-free', emoji: '🧃' }, { id: 'board', label: 'Board', emoji: '🎲' },
    { id: 'outdoor', label: 'Outdoor', emoji: '🌳' }, { id: 'kids', label: 'Kids', emoji: '🧸' }
  ];

  const MENU_STARTER = {
    snacks: [{ name: 'Paneer tikka', tags: ['veg'] }, { name: 'Masala peanuts', tags: ['veg', 'vegan', 'nuts'] }, { name: 'Dahi puri', tags: ['veg', 'jain'] }],
    mains: [{ name: 'Dal makhani', tags: ['veg'] }, { name: 'Chicken biryani', tags: [] }, { name: 'Jeera rice', tags: ['veg', 'vegan', 'jain'] }],
    desserts: [{ name: 'Gulab jamun', tags: ['veg'] }, { name: 'Kaju katli', tags: ['veg', 'nuts', 'jain'] }],
    mocktails: [{ name: 'Kokum fizz', tags: ['na', 'vegan'] }, { name: 'Nimbu soda', tags: ['na', 'vegan'] }],
    bar: [{ name: 'Sangria', tags: ['alc'] }, { name: 'Craft beer', tags: ['alc'] }],
    hot: [{ name: 'Masala chai', tags: ['na'] }, { name: 'Filter coffee', tags: ['na'] }]
  };

  /** Run-of-show starter, as minutes after the start time. */
  const SCHEDULE_STARTER = {
    wedding: [[0, 'Guests arrive · welcome drinks'], [45, 'Baraat & varmala'], [120, 'Pheras'], [180, 'Dinner opens'], [240, 'Sangeet performances'], [300, 'Dance floor opens'], [390, 'Vidaai']],
    birthday: [[0, 'Guests arrive · welcome drinks'], [40, 'Icebreaker game'], [90, 'Dinner'], [150, 'Cake cutting & toast'], [180, 'Dance floor opens'], [270, 'Wrap up']],
    party: [[0, 'Guests arrive'], [30, 'Snacks & drinks'], [90, 'Games'], [150, 'Dinner'], [210, 'Music & dancing'], [270, 'Wrap up']],
    other: [[0, 'Guests arrive'], [45, 'Main moment'], [120, 'Food'], [210, 'Wrap up']]
  };

  const GIFT_STARTER = {
    returns: [{ name: 'Mini mithai box', qty: 60, cost: 120 }, { name: 'Personalised diya', qty: 60, cost: 80 }],
    received: [{ from: 'Kabir\'s parents', item: 'Silver dinner set', thanked: true }, { from: 'College gang', item: 'Weekend trip voucher', thanked: false }]
  };

  function checklistStarter(eventDate) {
    const now = Date.now();
    return [
      { phase: 'before', title: 'Book photographer & DJ', assignee: 'Riya', due: now - 2 * D, done: false },
      { phase: 'before', title: 'Order marigold garlands', assignee: 'Kabir', due: now + 3 * D, done: false },
      { phase: 'before', title: 'Print QR code standees for tables', assignee: 'Ishita', due: now + 5 * D, done: true },
      { phase: 'before', title: 'Props: photo booth frames & signs', assignee: 'Aarav', due: now + 6 * D, done: false },
      { phase: 'during', title: 'Put QR standees on every table', assignee: 'Ishita', due: eventDate - 2 * H, done: false },
      { phase: 'during', title: 'Remind guests to upload before reveal', assignee: 'Riya', due: eventDate + 3 * H, done: false },
      { phase: 'after', title: 'Return rented decor', assignee: 'Kabir', due: eventDate + 2 * D, done: false },
      { phase: 'after', title: 'Share recap reel with family', assignee: 'Riya', due: eventDate + 3 * D, done: false }
    ];
  }

  const MUSIC = [
    { id: 'm1', title: 'Golden Hour Dhol', artist: 'Mock Beats', bpm: 112 },
    { id: 'm2', title: 'Sangeet Bounce', artist: 'Studio Mehfil', bpm: 124 },
    { id: 'm3', title: 'Lo-fi Diyas', artist: 'Night Chai', bpm: 84 },
    { id: 'm4', title: 'Y2K Sparkle Pop', artist: 'Gloss Club', bpm: 128 }
  ];

  const HASHTAGS = {
    wedding: ['#RiKaShaadi', '#ShaadiSeason', '#BandBaajaBaraat', '#DesiWedding', '#AfterPartyReel', '#WeddingDiaries'],
    birthday: ['#Aanya25', '#BirthdayDump', '#Y2KParty', '#AfterPartyReel', '#PhotoDump'],
    party: ['#DiwaliNight', '#HappyDiwali', '#FestiveDump', '#AfterPartyReel', '#TerraceParty'],
    other: ['#AfterPartyReel', '#PhotoDump', '#GoodTimes']
  };

  const VENUES = [
    { name: 'The Leela Palace', area: 'Udaipur' }, { name: 'Taj Lands End', area: 'Bandra, Mumbai' },
    { name: 'Olive Bar & Kitchen', area: 'Mehrauli, Delhi' }, { name: 'Soho House', area: 'Juhu, Mumbai' },
    { name: 'ITC Gardenia', area: 'Bengaluru' }, { name: 'Thalassa', area: 'Vagator, Goa' },
    { name: 'The Bombay Canteen', area: 'Lower Parel, Mumbai' }, { name: 'Farmhouse 27', area: 'Chhatarpur, Delhi' },
    { name: 'Rooftop at Hauz Khas Social', area: 'Delhi' }, { name: 'Taj Falaknuma', area: 'Hyderabad' }
  ];

  const PLANS = [
    { id: 'party', name: 'Party Pass', price: 299, per: 'per event', emoji: '🎈', features: ['Up to 150 guests', 'Original-quality downloads', 'No watermark on reels', 'Album kept for 1 year'] },
    { id: 'wedding', name: 'Wedding Pass', price: 1499, per: 'per event', emoji: '💍', popular: true, features: ['Unlimited guests & uploads', 'Originals + full-length reel', 'No watermark', 'Printed photobook (₹999 off)', 'Album kept forever'] },
    { id: 'planner', name: 'Planner Pro', price: 2999, per: 'per month', emoji: '🗂️', features: ['Unlimited client events', 'Your branding on invites', 'Client dashboard', 'Everything in Wedding Pass'] }
  ];

  const LIMITS = { guests: 50, uploadsPerGuest: 30 };

  window.MOCK = { build, THEMES, DECOR, GAMES, GAME_CATS, MENU_STARTER, SCHEDULE_STARTER, GIFT_STARTER, checklistStarter, MUSIC, HASHTAGS, VENUES, PLANS, LIMITS, EMOJI };
})();
