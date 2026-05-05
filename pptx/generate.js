const pptxgen = require('pptxgenjs');

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9';
pres.title = 'SOS Яаралтай Тусламжийн Модуль — Багийн Ажил №8';

// ── Color palette: Dark navy + cyan accent (security/tech feel)
const C = {
  navy: '0B1F3A',
  navyMid: '132844',
  blue: '1F4E79',
  cyan: '00C2CB',
  cyanDim: '028090',
  white: 'FFFFFF',
  offWhite: 'E8F4F8',
  gray: '8FA8BE',
  grayLight: 'D5E8F0',
  green: '22C55E',
  red: 'EF4444',
  orange: 'F59E0B',
};

const makeShadow = () => ({
  type: 'outer',
  blur: 8,
  offset: 3,
  angle: 135,
  color: '000000',
  opacity: 0.18,
});

// ════════════════════════════════════════════════════════
// SLIDE 1 — COVER
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  // Left accent bar
  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });

  // Top label
  s.addText('МОНГОЛ УЛСЫН ИХ СУРГУУЛЬ  ·  МУИС-КУМС', {
    x: 0.35,
    y: 0.25,
    w: 9.3,
    h: 0.35,
    fontSize: 11,
    color: C.gray,
    fontFace: 'Calibri',
    align: 'left',
  });

  // Main title
  s.addText('SOS ЯАРАЛТАЙ\nТУСЛАМЖИЙН МОДУЛЬ', {
    x: 0.35,
    y: 1.0,
    w: 6.5,
    h: 2.1,
    fontSize: 44,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
    align: 'left',
  });

  // Subtitle
  s.addText(
    'Хүчирхийллийн илрүүлгийн системийн\nаюулгүй байдлын бүрэлдэхүүн хэсэг',
    {
      x: 0.35,
      y: 3.1,
      w: 6.2,
      h: 0.8,
      fontSize: 15,
      color: C.cyan,
      fontFace: 'Calibri',
      align: 'left',
    },
  );

  // Info box (right side)
  s.addShape(pres.shapes.RECTANGLE, {
    x: 7.0,
    y: 1.0,
    w: 2.7,
    h: 3.3,
    fill: { color: C.navyMid },
    line: { color: C.cyan, pt: 1 },
    shadow: makeShadow(),
  });
  const infoItems = [
    ['ХИЧЭЭЛ', 'Программ хангамжийн\nзохиомж ба архитектур'],
    ['АЖИЛ №', 'Багийн ажил №8'],
    ['ХАМГААЛАЛТ', '15-р долоо хоног'],
    ['ОН', '2025'],
  ];
  infoItems.forEach(([label, val], i) => {
    s.addText(label, {
      x: 7.15,
      y: 1.1 + i * 0.78,
      w: 2.4,
      h: 0.22,
      fontSize: 8,
      color: C.cyan,
      fontFace: 'Calibri',
      bold: true,
    });
    s.addText(val, {
      x: 7.15,
      y: 1.3 + i * 0.78,
      w: 2.4,
      h: 0.38,
      fontSize: 11,
      color: C.white,
      fontFace: 'Calibri',
    });
  });

  // Bottom tag
  s.addText('БАГИЙН АЖИЛ №8   |   NestJS · TypeScript · Prisma · JWT · OTP', {
    x: 0.35,
    y: 5.1,
    w: 9.3,
    h: 0.3,
    fontSize: 9,
    color: C.gray,
    fontFace: 'Calibri',
    align: 'left',
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 2 — AGENDA
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('АГУУЛГА', {
    x: 0.35,
    y: 0.25,
    w: 9,
    h: 0.55,
    fontSize: 32,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.82,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  const items = [
    ['01', 'Модулын тодорхойлолт ба шаардлагууд'],
    ['02', 'Ашигласан технологи ба архитектур'],
    ['03', '15 API Endpoint'],
    ['04', 'SOS урсгал ба статусын мөчлөг'],
    ['05', '9 Аюулгүй байдлын тактик'],
    ['06', 'Тест үр дүн ба дүгнэлт'],
  ];
  items.forEach(([num, title], i) => {
    const col = i < 3 ? 0 : 1;
    const row = i % 3;
    const x = col === 0 ? 0.35 : 5.2;
    const y = 1.05 + row * 1.35;

    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 4.5,
      h: 1.1,
      fill: { color: C.navyMid },
      line: { color: C.cyanDim, pt: 1 },
      shadow: makeShadow(),
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 0.55,
      h: 1.1,
      fill: { color: C.cyan },
      line: { color: C.cyan },
    });
    s.addText(num, {
      x: x + 0.04,
      y: y + 0.28,
      w: 0.47,
      h: 0.5,
      fontSize: 18,
      bold: true,
      color: C.navy,
      fontFace: 'Calibri',
      align: 'center',
      margin: 0,
    });
    s.addText(title, {
      x: x + 0.65,
      y: y + 0.1,
      w: 3.75,
      h: 0.9,
      fontSize: 13,
      color: C.white,
      fontFace: 'Calibri',
      valign: 'middle',
    });
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 3 — MODULE OVERVIEW
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('01  МОДУЛЫН ТОДОРХОЙЛОЛТ', {
    x: 0.35,
    y: 0.2,
    w: 9,
    h: 0.5,
    fontSize: 26,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.72,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  // Description box
  s.addShape(pres.shapes.RECTANGLE, {
    x: 0.35,
    y: 0.85,
    w: 9.3,
    h: 0.9,
    fill: { color: C.navyMid },
    line: { color: C.cyanDim, pt: 1 },
  });
  s.addText(
    'Камерын хамрах хүрээнд ороогүй газарт байгаа оюутнууд аюулд орсон тохиолдолд утасны дугаараараа нэвтэрч SOS дохио илгээх боломжтой систем',
    {
      x: 0.5,
      y: 0.9,
      w: 9.0,
      h: 0.8,
      fontSize: 13,
      color: C.offWhite,
      fontFace: 'Calibri',
      valign: 'middle',
    },
  );

  // 3 actors
  const actors = [
    {
      label: 'СУРАГЧ',
      desc: 'GPS байршлаа дамжуулж\nSOS дохио илгээнэ',
      color: C.cyan,
    },
    {
      label: 'ХАМГААЛАГЧ / БАГШ',
      desc: 'Мэдэгдэл хүлээн авч\nхариу өгнө',
      color: C.orange,
    },
    { label: 'АДМИН', desc: 'Бүх audit log-ийг\nхянана', color: C.green },
  ];
  actors.forEach((a, i) => {
    const x = 0.35 + i * 3.2;
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 1.9,
      w: 3.0,
      h: 1.5,
      fill: { color: C.navyMid },
      line: { color: a.color, pt: 2 },
      shadow: makeShadow(),
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 1.9,
      w: 3.0,
      h: 0.35,
      fill: { color: a.color },
      line: { color: a.color },
    });
    s.addText(a.label, {
      x: x + 0.05,
      y: 1.9,
      w: 2.9,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: C.navy,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    s.addText(a.desc, {
      x: x + 0.1,
      y: 2.3,
      w: 2.8,
      h: 1.0,
      fontSize: 12,
      color: C.white,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
    });
  });

  // Key stats
  const stats = [
    ['15', 'API Endpoint'],
    ['9', 'Аюулгүй байдлын тактик'],
    ['5', 'Өгөгдлийн загвар'],
    ['4', 'Хэрэглэгчийн роль'],
  ];
  stats.forEach((st, i) => {
    const x = 0.35 + i * 2.4;
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 3.65,
      w: 2.15,
      h: 1.6,
      fill: { color: C.navyMid },
      line: { color: C.cyan, pt: 1 },
      shadow: makeShadow(),
    });
    s.addText(st[0], {
      x,
      y: 3.75,
      w: 2.15,
      h: 0.8,
      fontSize: 40,
      bold: true,
      color: C.cyan,
      fontFace: 'Calibri',
      align: 'center',
    });
    s.addText(st[1], {
      x,
      y: 4.55,
      w: 2.15,
      h: 0.55,
      fontSize: 10,
      color: C.gray,
      fontFace: 'Calibri',
      align: 'center',
    });
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 4 — TECH STACK
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('02  ТЕХНОЛОГИЙН СТЕК', {
    x: 0.35,
    y: 0.2,
    w: 9,
    h: 0.5,
    fontSize: 26,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.72,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  const techs = [
    {
      layer: 'Backend',
      tech: 'NestJS 9 + TypeScript 5',
      desc: 'Модульчлагдсан архитектур, DI',
    },
    {
      layer: 'Database',
      tech: 'SQLite (dev) / PostgreSQL (prod)',
      desc: 'Prisma 5 ORM, автомат migration',
    },
    {
      layer: 'Нэвтрэлт',
      tech: 'JWT + OTP + bcrypt',
      desc: 'Нууц үгийн шаардлагагүй',
    },
    {
      layer: 'Аюулгүй байдал',
      tech: 'Helmet · CORS · ValidationPipe',
      desc: 'Олон давхаргат хамгаалалт',
    },
    {
      layer: 'Геолокац',
      tech: 'Haversine алгоритм',
      desc: '1 км радиусын шүүлтүүр',
    },
    {
      layer: 'Frontend (ирээдүй)',
      tech: 'Flutter (Dart)',
      desc: 'iOS / Android мобайл апп',
    },
  ];

  techs.forEach((t, i) => {
    const col = i < 3 ? 0 : 1;
    const row = i % 3;
    const x = col === 0 ? 0.35 : 5.25;
    const y = 0.9 + row * 1.52;

    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 4.55,
      h: 1.3,
      fill: { color: C.navyMid },
      line: { color: C.cyanDim, pt: 1 },
      shadow: makeShadow(),
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 0.08,
      h: 1.3,
      fill: { color: C.cyan },
      line: { color: C.cyan },
    });
    s.addText(t.layer, {
      x: x + 0.18,
      y: y + 0.08,
      w: 4.2,
      h: 0.28,
      fontSize: 9,
      color: C.cyan,
      fontFace: 'Calibri',
      bold: true,
      margin: 0,
    });
    s.addText(t.tech, {
      x: x + 0.18,
      y: y + 0.33,
      w: 4.2,
      h: 0.38,
      fontSize: 14,
      color: C.white,
      fontFace: 'Calibri',
      bold: true,
      margin: 0,
    });
    s.addText(t.desc, {
      x: x + 0.18,
      y: y + 0.7,
      w: 4.2,
      h: 0.5,
      fontSize: 11,
      color: C.gray,
      fontFace: 'Calibri',
      margin: 0,
    });
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 5 — API ENDPOINTS
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('03  15 API ENDPOINT-ҮҮД', {
    x: 0.35,
    y: 0.2,
    w: 9,
    h: 0.5,
    fontSize: 26,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.72,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  const groups = [
    {
      name: 'AUTH',
      color: C.cyan,
      endpoints: [
        '/auth/request-otp POST',
        '/auth/verify-otp POST',
        '/auth/refresh POST',
        '/auth/logout POST',
      ],
    },
    {
      name: 'USERS',
      color: C.orange,
      endpoints: [
        '/users/me GET',
        '/users/me/location PATCH',
        '/users/me/fcm-token PATCH',
      ],
    },
    {
      name: 'SOS',
      color: C.green,
      endpoints: [
        '/sos/trigger POST',
        '/sos/active GET',
        '/sos/history GET',
        '/sos/:id/respond PATCH',
        '/sos/:id/resolve PATCH',
      ],
    },
    {
      name: 'AUDIT',
      color: '#EF4444',
      endpoints: ['/audit-logs GET (ADMIN only)'],
    },
  ];

  const colX = [0.35, 2.9, 5.45, 7.95];
  const colW = [2.3, 2.3, 2.3, 1.8];

  groups.forEach((g, ci) => {
    const x = colX[ci];
    const w = colW[ci];

    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 0.87,
      w,
      h: 0.38,
      fill: { color: g.color === '#EF4444' ? 'EF4444' : g.color },
      line: { color: g.color === '#EF4444' ? 'EF4444' : g.color },
    });
    s.addText(g.name, {
      x: x + 0.05,
      y: 0.87,
      w: w - 0.1,
      h: 0.38,
      fontSize: 13,
      bold: true,
      color: C.navy,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });

    const boxH = 0.95 * g.endpoints.length + 0.2;
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 1.25,
      w,
      h: boxH,
      fill: { color: C.navyMid },
      line: { color: C.cyanDim, pt: 1 },
      shadow: makeShadow(),
    });

    g.endpoints.forEach((ep, ei) => {
      const parts = ep.split(' ');
      const method = parts[parts.length - 1];
      const path = parts.slice(0, -1).join(' ');
      const methodColor =
        method === 'POST' ? '3B82F6' : method === 'GET' ? C.green : C.orange;

      s.addText(
        [
          {
            text: method + ' ',
            options: { color: methodColor, bold: true, fontSize: 9 },
          },
          { text: path, options: { color: C.white, fontSize: 9 } },
        ],
        {
          x: x + 0.1,
          y: 1.35 + ei * 0.95,
          w: w - 0.2,
          h: 0.75,
          fontFace: 'Calibri',
          valign: 'middle',
        },
      );

      if (ei < g.endpoints.length - 1) {
        s.addShape(pres.shapes.LINE, {
          x: x + 0.1,
          y: 1.35 + (ei + 1) * 0.95,
          w: w - 0.2,
          h: 0,
          line: { color: '1E3A5F', pt: 0.5 },
        });
      }
    });
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 6 — SOS FLOW
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('04  SOS ДОХИОНЫ УРСГАЛ', {
    x: 0.35,
    y: 0.2,
    w: 9,
    h: 0.5,
    fontSize: 26,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.72,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  // Flow steps
  const steps = [
    { n: '1', text: 'OTP код хүсэх', sub: 'Утасны дугаараар нэвтрэх' },
    { n: '2', text: 'JWT авах', sub: 'Access + Refresh token' },
    { n: '3', text: 'GPS шинэчлэх', sub: 'Байршил backend-д' },
    { n: '4', text: 'SOS илгээх', sub: 'Дохио + байршил' },
    { n: '5', text: 'Мэдэгдэл', sub: '1км радиуст хариу өгөгч' },
  ];

  steps.forEach((st, i) => {
    const x = 0.35 + i * 1.92;
    s.addShape(pres.shapes.OVAL, {
      x: x + 0.55,
      y: 0.9,
      w: 0.65,
      h: 0.65,
      fill: { color: C.cyan },
      line: { color: C.cyan },
    });
    s.addText(st.n, {
      x: x + 0.55,
      y: 0.9,
      w: 0.65,
      h: 0.65,
      fontSize: 16,
      bold: true,
      color: C.navy,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 1.7,
      w: 1.75,
      h: 0.9,
      fill: { color: C.navyMid },
      line: { color: C.cyanDim, pt: 1 },
    });
    s.addText(st.text, {
      x,
      y: 1.75,
      w: 1.75,
      h: 0.4,
      fontSize: 11,
      bold: true,
      color: C.white,
      fontFace: 'Calibri',
      align: 'center',
    });
    s.addText(st.sub, {
      x,
      y: 2.1,
      w: 1.75,
      h: 0.45,
      fontSize: 9,
      color: C.gray,
      fontFace: 'Calibri',
      align: 'center',
    });
    if (i < steps.length - 1) {
      s.addShape(pres.shapes.LINE, {
        x: x + 1.75,
        y: 0.9 + 0.32,
        w: 0.17,
        h: 0,
        line: { color: C.cyan, pt: 2 },
      });
    }
  });

  // Status lifecycle
  s.addText('СТАТУСЫН МӨЧЛӨГ', {
    x: 0.35,
    y: 3.0,
    w: 9,
    h: 0.35,
    fontSize: 14,
    bold: true,
    color: C.cyan,
    fontFace: 'Calibri',
  });

  const statuses = [
    { name: 'PENDING', color: '3B82F6', desc: 'Хариу хүлээж байна' },
    { name: 'RESPONDING', color: C.orange, desc: 'Хамгаалагч ажиллаж байна' },
    { name: 'RESOLVED', color: C.green, desc: 'Асуудал шийдвэрлэгдсэн' },
    { name: 'CANCELLED', color: '6B7280', desc: 'Сурагч цуцалсан' },
  ];

  statuses.forEach((st, i) => {
    const x = 0.35 + i * 2.4;
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 3.45,
      w: 2.2,
      h: 1.7,
      fill: { color: C.navyMid },
      line: { color: st.color, pt: 2 },
      shadow: makeShadow(),
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 3.45,
      w: 2.2,
      h: 0.38,
      fill: { color: st.color },
      line: { color: st.color },
    });
    s.addText(st.name, {
      x: x + 0.05,
      y: 3.45,
      w: 2.1,
      h: 0.38,
      fontSize: 11,
      bold: true,
      color: C.white,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    s.addText(st.desc, {
      x: x + 0.1,
      y: 3.9,
      w: 2.0,
      h: 1.1,
      fontSize: 11,
      color: C.white,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
    });
    if (i < 2) {
      s.addShape(pres.shapes.LINE, {
        x: x + 2.2,
        y: 4.3,
        w: 0.2,
        h: 0,
        line: { color: C.cyan, pt: 2 },
      });
    }
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 7 — SECURITY TACTICS (overview)
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('05  АЮУЛГҮЙ БАЙДЛЫН 9 ТАКТИК', {
    x: 0.35,
    y: 0.2,
    w: 9,
    h: 0.5,
    fontSize: 26,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.72,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  const tactics = [
    { n: '#1', name: 'OTP нэвтрэлт', risk: 'Нууц үгийн хулгай' },
    { n: '#2', name: 'JWT + Refresh Rotation', risk: 'Сессийн хулгай' },
    { n: '#3', name: 'bcrypt хэш (12 rounds)', risk: 'Rainbow table' },
    { n: '#4', name: 'RBAC хандалтын хяналт', risk: 'Давуу эрхийн хэтрэлт' },
    { n: '#5', name: 'Rate Limiting', risk: 'Brute force, DDoS' },
    { n: '#6', name: 'Дансны түгжилт', risk: 'OTP brute force' },
    { n: '#7', name: 'Input Validation', risk: 'Injection халдлага' },
    { n: '#8', name: 'Audit Logging', risk: 'Хариуцлагын дутагдал' },
    { n: '#9', name: 'Secrets Management', risk: 'Нууц мэдээлэл задрах' },
  ];

  tactics.forEach((t, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 0.35 + col * 3.25;
    const y = 0.88 + row * 1.55;

    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 3.0,
      h: 1.35,
      fill: { color: C.navyMid },
      line: { color: C.cyanDim, pt: 1 },
      shadow: makeShadow(),
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 0.55,
      h: 1.35,
      fill: { color: C.cyan },
      line: { color: C.cyan },
    });
    s.addText(t.n, {
      x: x + 0.02,
      y: y + 0.38,
      w: 0.51,
      h: 0.5,
      fontSize: 13,
      bold: true,
      color: C.navy,
      fontFace: 'Calibri',
      align: 'center',
      margin: 0,
    });
    s.addText(t.name, {
      x: x + 0.65,
      y: y + 0.1,
      w: 2.25,
      h: 0.55,
      fontSize: 12,
      bold: true,
      color: C.white,
      fontFace: 'Calibri',
      valign: 'middle',
    });
    s.addText('Эрсдэл: ' + t.risk, {
      x: x + 0.65,
      y: y + 0.68,
      w: 2.25,
      h: 0.55,
      fontSize: 9.5,
      color: C.gray,
      fontFace: 'Calibri',
      valign: 'middle',
    });
    // Checkmark
    s.addText('✓', {
      x: x + 2.55,
      y: y + 0.08,
      w: 0.35,
      h: 0.35,
      fontSize: 14,
      bold: true,
      color: C.green,
      fontFace: 'Calibri',
      align: 'center',
    });
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 8 — SECURITY DETAIL (key 4 tactics)
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('05  ТАКТИКУУДЫН ДЭЛГЭРЭНГҮЙ', {
    x: 0.35,
    y: 0.2,
    w: 9,
    h: 0.5,
    fontSize: 26,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.72,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  const details = [
    {
      title: '#1 OTP нэвтрэлт',
      color: C.cyan,
      points: [
        '6 оронтой случайн OTP код',
        'bcrypt.hash(code, 12) хэшлэлт',
        '5 минутын хугацаа, нэг удаа',
        'Twilio SMS → prod',
      ],
    },
    {
      title: '#2 JWT Rotation',
      color: C.orange,
      points: [
        'Access token: 15 минут',
        'Refresh token: 7 хоног',
        'Rotate при каждом обновлении',
        'bcrypt хэшлэгдэн хадгалагдана',
      ],
    },
    {
      title: '#5 Rate Limiting',
      color: C.green,
      points: [
        'OTP хүсэх: 3 / 10 мин',
        'OTP verify: 5 / 15 мин',
        'SOS дохио: 1 / 30 сек',
        'Глобал: 30 / 60 сек',
      ],
    },
    {
      title: '#4 RBAC Хандалт',
      color: 'A78BFA',
      points: [
        'STUDENT | TEACHER',
        'SECURITY_GUARD | ADMIN',
        '@Roles() decorator',
        'RolesGuard автоматаар шалгана',
      ],
    },
  ];

  details.forEach((d, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 0.35 + col * 4.9;
    const y = 0.88 + row * 2.3;

    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 4.55,
      h: 2.1,
      fill: { color: C.navyMid },
      line: { color: d.color, pt: 2 },
      shadow: makeShadow(),
    });
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y,
      w: 4.55,
      h: 0.38,
      fill: { color: d.color },
      line: { color: d.color },
    });
    s.addText(d.title, {
      x: x + 0.1,
      y: y,
      w: 4.35,
      h: 0.38,
      fontSize: 13,
      bold: true,
      color: C.navy,
      fontFace: 'Calibri',
      valign: 'middle',
      margin: 0,
    });

    d.points.forEach((pt, pi) => {
      s.addText(
        [
          { text: '▸ ', options: { color: d.color, bold: true } },
          { text: pt, options: { color: C.white } },
        ],
        {
          x: x + 0.15,
          y: y + 0.45 + pi * 0.4,
          w: 4.2,
          h: 0.35,
          fontSize: 11,
          fontFace: 'Calibri',
        },
      );
    });
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 9 — TEST RESULTS
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('06  ТЕСТ ҮР ДҮНГҮҮД', {
    x: 0.35,
    y: 0.2,
    w: 9,
    h: 0.5,
    fontSize: 26,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.72,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  // Summary stats
  const summStats = [
    { val: '12', label: 'Нийт тест' },
    { val: '9', label: '200/201 ✓' },
    { val: '3', label: '4xx Error ✓' },
    { val: '100%', label: 'Амжилт' },
  ];
  summStats.forEach((st, i) => {
    const x = 0.35 + i * 2.4;
    s.addShape(pres.shapes.RECTANGLE, {
      x,
      y: 0.82,
      w: 2.15,
      h: 1.0,
      fill: { color: C.navyMid },
      line: { color: C.cyan, pt: 1 },
      shadow: makeShadow(),
    });
    s.addText(st.val, {
      x,
      y: 0.85,
      w: 2.15,
      h: 0.55,
      fontSize: 28,
      bold: true,
      color: C.cyan,
      fontFace: 'Calibri',
      align: 'center',
    });
    s.addText(st.label, {
      x,
      y: 1.38,
      w: 2.15,
      h: 0.3,
      fontSize: 10,
      color: C.gray,
      fontFace: 'Calibri',
      align: 'center',
    });
  });

  // Test table
  const tests = [
    {
      name: 'OTP хүсэх',
      code: '200',
      result: '6 оронтой код үүссэн',
      ok: true,
    },
    {
      name: 'OTP баталгаажуулах',
      code: '200',
      result: 'JWT token олгогдсон',
      ok: true,
    },
    {
      name: 'SOS дохио илгээх',
      code: '201',
      result: 'Ойролцоо хариу өгөгч олдсон',
      ok: true,
    },
    {
      name: 'Очлоо (respond)',
      code: '200',
      result: 'RESPONDING болсон',
      ok: true,
    },
    {
      name: 'Шийдвэрлэх (resolve)',
      code: '200',
      result: 'RESOLVED болсон',
      ok: true,
    },
    {
      name: 'Rate limit (SOS x2)',
      code: '429',
      result: '2-р хүсэлт блоклогдсон',
      ok: false,
    },
    {
      name: 'RBAC (сурагч → active)',
      code: '403',
      result: 'Хандалт хаагдсан',
      ok: false,
    },
    {
      name: '5 удаа буруу OTP',
      code: '401',
      result: 'isLocked=true, 15мин',
      ok: false,
    },
  ];

  // Header
  s.addShape(pres.shapes.RECTANGLE, {
    x: 0.35,
    y: 1.97,
    w: 9.3,
    h: 0.32,
    fill: { color: C.blue },
    line: { color: C.blue },
  });
  s.addText('Тест', {
    x: 0.45,
    y: 1.97,
    w: 4.5,
    h: 0.32,
    fontSize: 10,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
    valign: 'middle',
    margin: 0,
  });
  s.addText('HTTP', {
    x: 4.95,
    y: 1.97,
    w: 0.8,
    h: 0.32,
    fontSize: 10,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
  s.addText('Үр дүн', {
    x: 5.8,
    y: 1.97,
    w: 3.75,
    h: 0.32,
    fontSize: 10,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
    valign: 'middle',
    margin: 0,
  });

  tests.forEach((t, i) => {
    const y = 2.31 + i * 0.39;
    const bg = i % 2 === 0 ? C.navyMid : '0E2540';
    const codeColor = t.ok ? C.green : C.red;
    s.addShape(pres.shapes.RECTANGLE, {
      x: 0.35,
      y,
      w: 9.3,
      h: 0.37,
      fill: { color: bg },
      line: { color: '1E3A5F', pt: 0.5 },
    });
    s.addText(t.name, {
      x: 0.45,
      y,
      w: 4.5,
      h: 0.37,
      fontSize: 10,
      color: C.white,
      fontFace: 'Calibri',
      valign: 'middle',
      margin: 0,
    });
    s.addText(t.code, {
      x: 4.95,
      y,
      w: 0.8,
      h: 0.37,
      fontSize: 10,
      bold: true,
      color: codeColor,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
      margin: 0,
    });
    s.addText(t.result, {
      x: 5.8,
      y,
      w: 3.75,
      h: 0.37,
      fontSize: 10,
      color: C.gray,
      fontFace: 'Calibri',
      valign: 'middle',
      margin: 0,
    });
  });
}

// ════════════════════════════════════════════════════════
// SLIDE 10 — CONCLUSION
// ════════════════════════════════════════════════════════
{
  const s = pres.addSlide();
  s.background = { color: C.navy };

  s.addShape(pres.shapes.RECTANGLE, {
    x: 0,
    y: 0,
    w: 0.12,
    h: 5.625,
    fill: { color: C.cyan },
    line: { color: C.cyan },
  });
  s.addText('ДҮГНЭЛТ', {
    x: 0.35,
    y: 0.22,
    w: 9,
    h: 0.52,
    fontSize: 32,
    bold: true,
    color: C.white,
    fontFace: 'Calibri',
  });
  s.addShape(pres.shapes.LINE, {
    x: 0.35,
    y: 0.76,
    w: 9.3,
    h: 0,
    line: { color: C.cyan, pt: 1 },
  });

  // Highlight banner
  s.addShape(pres.shapes.RECTANGLE, {
    x: 0.35,
    y: 0.88,
    w: 9.3,
    h: 0.7,
    fill: { color: '0D2E4E' },
    line: { color: C.cyan, pt: 1 },
  });
  s.addText(
    'Бүх 9 аюулгүй байдлын тактик хэрэгжиж, бодит тестээр баталгаажсан',
    {
      x: 0.5,
      y: 0.88,
      w: 9.0,
      h: 0.7,
      fontSize: 14,
      bold: true,
      color: C.cyan,
      fontFace: 'Calibri',
      align: 'center',
      valign: 'middle',
    },
  );

  const achievements = [
    { icon: '✅', text: '15 API endpoint амжилттай тестэлсэн' },
    { icon: '✅', text: '9 аюулгүй байдлын тактик бүгдийг хэрэгжүүлсэн' },
    { icon: '✅', text: 'Haversine алгоритмаар 1 км радиусын шүүлтүүр' },
    { icon: '✅', text: 'Flutter мобайл апп-ийн суурь бэлтгэсэн' },
    { icon: '✅', text: 'Бүрэн documentation, Postman collection бэлтгэсэн' },
  ];

  achievements.forEach((a, i) => {
    s.addText(
      [
        {
          text: a.icon + ' ',
          options: { color: C.green, bold: true, fontSize: 13 },
        },
        { text: a.text, options: { color: C.white, fontSize: 13 } },
      ],
      { x: 0.5, y: 1.72 + i * 0.46, w: 4.5, h: 0.42, fontFace: 'Calibri' },
    );
  });

  // Future work
  s.addShape(pres.shapes.RECTANGLE, {
    x: 5.3,
    y: 1.6,
    w: 4.35,
    h: 3.55,
    fill: { color: C.navyMid },
    line: { color: C.cyanDim, pt: 1 },
    shadow: makeShadow(),
  });
  s.addText('ИРЭЭДҮЙН ХӨГЖҮҮЛЭЛТ', {
    x: 5.4,
    y: 1.65,
    w: 4.1,
    h: 0.35,
    fontSize: 11,
    bold: true,
    color: C.cyan,
    fontFace: 'Calibri',
  });
  const future = [
    'Firebase FCM push notification',
    'Flutter апп бүрэн дуусгах',
    'Admin dashboard (веб UI)',
    'Real-time WebSocket мэдэгдэл',
    'PostgreSQL + Docker Compose',
  ];
  future.forEach((f, i) => {
    s.addText(
      [
        { text: '→ ', options: { color: C.cyan, bold: true } },
        { text: f, options: { color: C.white } },
      ],
      {
        x: 5.45,
        y: 2.1 + i * 0.56,
        w: 4.1,
        h: 0.5,
        fontSize: 11,
        fontFace: 'Calibri',
      },
    );
  });

  // Bottom
  s.addText('github.com/[баг]-sos-emergency-component', {
    x: 0.35,
    y: 5.15,
    w: 9.3,
    h: 0.3,
    fontSize: 10,
    color: C.gray,
    fontFace: 'Calibri',
    align: 'center',
  });
}

// ════════════════════════════════════════════════════════
// WRITE FILE
// ════════════════════════════════════════════════════════
pres
  pres
    .writeFile({ fileName: 'Bag8_SOS_Presentation.pptx' })
    .then(() => console.log('Done!'))
    .catch(e => {
      console.error(e);
      process.exit(1);
    });
