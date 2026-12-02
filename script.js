(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const { create } = window.LentilFootage;

  /* ---------- content ----------
     A video plays a procedural scene (scene: '…') until a real clip exists.
     To use a real clip: put assets/videos/<id>.mp4 and <id>.jpg in place and set file: true. */
  const VIDEOS = [
    { id: 'original', file: { mp4: 'assets/lentils.mp4', poster: 'assets/lentils.png' }, silent: true, title: 'Красная крупным планом: оригинал без монтажа', by: 'LentilHub Original', tags: ['Красная', 'Сырая', 'Крупный план'], kw: 'оригинал', dur: '08:42', views: 12400000, rating: 98, q: '4K', days: 0, temp: 20 },
    { id: 'razneslo', file: true, scene: 'boom', title: 'Её разнесло: скороварка на 2 атмосферы', by: 'Студия «Кастрюля»', tags: ['Хардкор', 'Горячее', 'Готовая'], kw: 'разнесло взрыв скороварка разорвало бабах', dur: '07:30', views: 9800000, rating: 99, q: '4K', days: 1, temp: 120, badge: '💥 SLOW-MO', thumbT: 3.28, pin: 'Скороварку не жалко. Чечевицу — жалко.' },
    { id: 'vsmyatku', file: true, scene: 'mash', title: 'Жёстко всмятку: пресс для пюре не жалеет', by: 'Студия «Кастрюля»', tags: ['Хардкор', 'Готовая'], kw: 'всмятку пюре пресс раздавили', dur: '11:08', views: 8700000, rating: 98, q: 'HD', days: 2, temp: 70, thumbT: 9.6, pin: 'Пюре получилось нежнейшее. Никто не пострадал, кроме чечевицы.' },
    { id: 'povar', file: true, scene: 'chef', title: 'Повар смотрит, как едят его чечевицу', by: 'Шеф Ложкин', tags: ['Повар', 'Готовая', 'POV'], kw: 'повар шеф подглядывает смотрит', dur: '13:13', views: 7600000, rating: 97, q: 'HD', days: 3, temp: 65, thumbT: 14.1, pin: 'Это я, повар. Мне больно, но я не могу перестать смотреть.' },
    { id: 'gotovaya', file: true, scene: 'plated', title: 'Готовая. Подана горячей. Ждёт тебя', by: 'Кухня бабы Нюры', tags: ['Готовая', 'Горячее'], kw: 'готовая блюдо ужин подача тарелка', dur: '06:06', views: 7100000, rating: 99, q: '4K', days: 1, temp: 75, thumbT: 2, pin: 'Подаётся горячей. Остывшую не показываем — это другой сайт.' },
    { id: 'kasting', file: true, scene: 'solo', opts: { variety: 'puy' }, title: 'Кастинг: показала себя со всех сторон', by: 'Мадам Пюи', tags: ['Сырая', 'Крупный план', 'Пюи'], kw: 'кастинг соло одна', dur: '03:33', views: 6400000, rating: 99, q: '4K', days: 5, temp: 20, thumbT: 0.6, pin: 'Спасибо, мы вам перезвоним.' },
    { id: 'gluboko', file: true, scene: 'pour', title: 'Вся пачка в одну кастрюлю. Глубоко', by: 'Марго Красная', tags: ['Красная', 'Сырая'], kw: 'пачка кастрюля глубоко', dur: '05:12', views: 5900000, rating: 97, q: '4K', days: 4, temp: 20, thumbT: 9 },
    { id: 'hardcore', file: true, scene: 'boil', title: 'Хардкор: 100 °C, 25 минут без остановки', by: 'Марго Красная', tags: ['Хардкор', 'Горячее', 'Красная'], kw: 'кипит варка', dur: '25:00', views: 5400000, rating: 98, q: 'HD', days: 6, temp: 100, badge: '100 °C', thumbT: 4 },
    { id: 'pov-lozhka', file: true, scene: 'pov', title: 'POV: ты — ложка', by: 'LentilHub VR', tags: ['POV', 'Готовая'], kw: 'pov ложка от первого лица', dur: '04:20', views: 5100000, rating: 96, q: '4K', days: 2, temp: 70, badge: 'POV', thumbT: 3.2, pin: 'Ложка своя, мытая.' },
    { id: 'bez-sheluhi', file: true, scene: 'split', title: 'Сняла шелуху прямо на камеру', by: 'Коричневая Классика', tags: ['Коричневая', 'Красная', 'Сырая'], kw: 'без шелухи раздетая очищенная', dur: '06:40', views: 4900000, rating: 98, q: '4K', days: 7, temp: 20, thumbT: 1.2, pin: 'Полную версию без шелухи смотрите в Premium.' },
    { id: 'gruppovoe', file: true, scene: 'mix', title: 'Групповое: пять сортов в одной миске', by: 'LentilHub Original', tags: ['Ассорти'], kw: 'группа все сорта', dur: '12:30', views: 4600000, rating: 97, q: '4K', days: 9, temp: 20, thumbT: 3 },
    { id: 'vip-beluga', file: true, scene: 'beluga', title: 'VIP: чёрная белуга на золотой ложке', by: 'Белуга Блэк', tags: ['Чёрная', 'Сырая'], kw: 'белуга икра люкс vip', dur: '07:07', views: 4300000, rating: 98, q: '4K', days: 10, temp: 20, badge: 'VIP', thumbT: 1.4 },
    { id: 'so-slivkami', file: true, scene: 'soup', title: 'Горячая, густая, со сливками', by: 'Кухня бабы Нюры', tags: ['Готовая', 'Горячее', 'Красная'], kw: 'суп пюре сливки', dur: '09:15', views: 4100000, rating: 99, q: 'HD', days: 3, temp: 85, thumbT: 2 },
    { id: 'mokraya', file: true, scene: 'slowmo', title: 'Мокрая: входит в воду на 1000 FPS', by: 'Марго Красная', tags: ['Красная', 'Крупный план', 'Сырая'], kw: 'мокрая брызги вода слоу-мо', dur: '02:10', views: 3900000, rating: 99, q: '4K', days: 8, temp: 20, badge: '1000 FPS', thumbT: 3.5, pin: 'Снимали 9 часов ради 0,02 секунды.' },
    { id: 'massazh', file: true, scene: 'tadka', title: 'Масляный массаж: жёлтая в топлёном масле', by: 'Рани Жёлтая', tags: ['Жёлтая', 'Горячее', 'Готовая'], kw: 'массаж масло специи дал тадка', dur: '11:11', views: 3600000, rating: 97, q: 'HD', days: 12, temp: 180, badge: '180 °C', thumbT: 2.2 },
    { id: 'zapretnaya-svyaz', file: true, scene: 'rice', title: 'Запретная связь: чечевица и рис (домашнее)', by: 'Частное видео', tags: ['Коричневая', 'Готовая', 'Ассорти'], kw: 'рис муджаддара домашнее утекло', dur: '14:20', views: 3300000, rating: 96, q: '480p', days: 15, temp: 95, thumbT: 2 },
    { id: 'zapretnaya-svyaz-2', file: true, scene: 'rice', title: 'Запретная связь 2: снова с рисом, снято на телефон', by: 'Частное видео', tags: ['Коричневая', 'Готовая', 'Ассорти'], kw: 'рис муджаддара домашнее утекло телефон продолжение', dur: '09:47', views: 2900000, rating: 94, q: '480p', days: 2, temp: 95, badge: 'ЧАСТЬ 2', thumbT: 2, pin: 'Мы снова вместе. Только никому не говорите.' },
    { id: 'asmr', file: true, scene: 'asmr', title: 'ASMR: 10 000 чечевиц на противне, шёпот и шуршание', by: 'ASMR Бобы', tags: ['ASMR', 'Коричневая', 'Сырая'], kw: 'асмр звук шуршание', dur: '47:12', views: 3100000, rating: 95, q: 'HD', days: 14, temp: 20, badge: '🎧', thumbT: 9 },
    { id: 'bez-skleek', file: true, scene: 'sprout', title: 'Проросла за 72 часа. Без склеек', by: 'Алтайская Зелёная', tags: ['Зелёная', 'Сырая'], kw: 'проростки таймлапс', dur: '10:00', views: 2800000, rating: 96, q: 'HD', days: 20, temp: 22, badge: 'ТАЙМЛАПС', thumbT: 8.5 },
    { id: 'kazhdaya-pora', file: true, scene: 'macro', title: 'Макро 100×: видна каждая пора', by: 'Мадам Пюи', tags: ['Пюи', 'Крупный план', 'Сырая'], kw: 'макро зерно капля роса', dur: '04:44', views: 2500000, rating: 98, q: '8K', days: 18, temp: 20, thumbT: 1 },
    { id: 'santehnik', file: true, silent: true, scene: 'mash', title: 'Сантехник прочистил пригоревшую кастрюлю', by: 'Студия «Кастрюля»', tags: ['Хардкор', 'Готовая'], kw: 'сантехник вызов прочистил трубы кастрюля пригорела мастер', dur: '16:40', views: 3500000, rating: 96, q: 'HD', days: 2, temp: 40, thumbT: 2, pin: 'Вызывали? Кастрюлю прочистил. Трубы тоже посмотрю.' },
    { id: 'kurer', file: true, scene: 'pour', title: 'Курьер привёз чечевицу, а дома никого', by: 'Доставка 18+', tags: ['Жёлтая', 'Сырая'], kw: 'курьер доставка дверь дома никого посылка', dur: '08:15', views: 3000000, rating: 97, q: 'HD', days: 1, temp: 20, thumbT: 2, pin: 'Чаевые не оставили. Чечевицу забрали.' },
    { id: 'vr-kastrulya', file: true, silent: true, scene: 'pov', title: 'VR 180°: ты внутри кастрюли', by: 'LentilHub VR', tags: ['POV', 'Коричневая', 'Сырая'], kw: 'vr 180 кастрюля внутри погружение', dur: '05:55', views: 2600000, rating: 95, q: '8K', days: 3, temp: 20, badge: 'VR 180°', thumbT: 2, pin: 'Шлем не нужен. Кастрюля нужна.' },
    { id: 'vyderzhannaya', file: true, silent: true, scene: 'solo', title: 'Выдержанная: урожай 2019 года', by: 'Коричневая Классика', tags: ['Коричневая', 'Сырая'], kw: 'выдержанная зрелая старая винтаж погреб 2019', dur: '12:19', views: 2400000, rating: 98, q: '4K', days: 6, temp: 12, badge: '2019', thumbT: 2, pin: 'Пять лет в погребе. Знает, чего хочет.' },
    { id: 'luchshee', file: true, scene: 'compilation', title: 'Лучшее за неделю: нарезка самых горячих моментов', by: 'LentilHub Original', tags: ['Хардкор', 'Готовая'], kw: 'нарезка компиляция лучшее', dur: '19:19', views: 2200000, rating: 97, q: 'HD', days: 0, temp: 100, thumbT: 0.7 },
  ];
  const LIVE = [
    { id: 'vebkam', file: true, scene: 'soak', live: true, title: 'Вебкам: замачивается всю ночь', by: 'Алтайская Зелёная', tags: ['Зелёная', 'Сырая'], kw: 'мокрая вебкам замачивание', viewers: 1284, q: '720p' },
    { id: 'kasting-ceh', file: true, scene: 'conveyor', live: true, title: 'Кастинг-конвейер, Саскачеван: отбор 24/7', by: 'Белуга Блэк', tags: ['Коричневая', 'Сырая'], kw: 'кастинг завод канада', viewers: 5901, q: 'HD' },
    { id: 'skrytaya', file: true, scene: 'nightcam', live: true, title: 'Скрытая камера: кто открывает банку в 3 ночи', by: 'Частное видео', tags: ['Коричневая', 'Сырая'], kw: 'скрытая камера кладовка ночь', viewers: 312, q: '480p' },
  ];
  const ALL = [...VIDEOS, ...LIVE];
  const FILTERS = ['Все', 'Готовая', 'Сырая', 'Горячее', 'Хардкор', 'Крупный план', 'POV', 'Повар', 'ASMR', 'Ассорти', 'Красная', 'Зелёная', 'Коричневая', 'Чёрная', 'Жёлтая'];
  const STARS = [
    { name: 'Марго Красная', variety: 'red', from: 'Турция', size: '4 мм', protein: '24 г', cook: '15 мин', subs: 1840000 },
    { name: 'Белуга Блэк', variety: 'beluga', from: 'Канада', size: '3 мм', protein: '25 г', cook: '25 мин', subs: 1210000 },
    { name: 'Мадам Пюи', variety: 'puy', from: 'Франция, AOC', size: '4 мм', protein: '25 г', cook: '25 мин', subs: 990000 },
    { name: 'Алтайская Зелёная', variety: 'green', from: 'Россия', size: '6 мм', protein: '24 г', cook: '35 мин', subs: 760000 },
    { name: 'Рани Жёлтая', variety: 'yellow', from: 'Индия', size: '4 мм', protein: '24 г', cook: '20 мин', subs: 640000 },
    { name: 'Коричневая Классика', variety: 'brown', from: 'Испания', size: '4 мм', protein: '23 г', cook: '30 мин', subs: 510000 },
  ];
  const ADS = [
    { icon: '🫘', title: 'Одинокие бобы в вашем районе', text: '3 фасолины ищут встречи в 2 км от вас. Без обязательств, только суп.', cta: 'Познакомиться', toast: 'Фасоль печатает… Фасоль передумала.' },
    { icon: '🥣', title: 'Врачи ненавидят этот трюк', text: 'Увеличьте свою порцию в 2,5 раза за одну ночь. Без таблеток.', cta: 'Узнать секрет', toast: 'Секрет: замочите чечевицу на ночь. Она набухает.' },
    { icon: '⚠️', title: 'В вашей кастрюле найдено 3 накипи!', text: 'Срочно очистите кастрюлю, пока чечевица не пригорела.', cta: 'Очистить', toast: 'Проверено: доступа к вашей кастрюле у нас нет.' },
  ];
  const USERS = ['фасоль_вечерняя', 'Нут Петрович', 'Горох Горохович', 'БобрБоб', 'кастрюлька', 'ПроростокЛена', 'veganvasya', 'соевый_соус', 'бабушка_нюра', 'Маш Машевич', 'dal_lover', 'гречка_предатель', 'ТофуТоша', 'Чечевичный Эдик', 'ложка_дёгтя'];
  const COMMENTS = [
    'Смотрел с хлебом. Ни о чём не жалею.',
    'Мама зашла в комнату — сказал, что смотрю кулинарное шоу. Почти не соврал.',
    'Где купить такую же? Спрашиваю для супа.',
    'Бабушка варила лучше, но снимала хуже.',
    'Пересматриваю каждый вечер перед ужином.',
    'Без шелухи смотрится честнее.',
    'Досмотрел до конца и пошёл замачивать.',
    'Мой кот тоже смотрит. Он на кето, ему просто нравится картинка.',
    'Где звук шуршания? Без него не то.',
    'Горох в комментариях, отзовитесь 🫛',
    'Замочил на ночь — утром не узнал.',
    'Неделю ем только её. Соседи просят открыть окно.',
    'Это лучше, чем гречка. ГречкаHub давно скатился.',
    'На 2:17 видно, что она коралловая, а не красная. Отписка.',
    'Оператору премию. Фокус на каждом зёрнышке.',
    'Белка 24 грамма, а эмоций — на все сто.',
    'Кто тоже открыл это вместо рецепта?',
    'Третий раз за день. Я не зависим, я просто люблю бобовые.',
  ];
  const CHAT = [
    'ну когда уже закипит', 'ВОДЫ ДОЛЕЙ', 'привет из Саратова 👋', 'покажи банку ближе', '🫘🫘🫘', 'она набухла или мне кажется?',
    'кто тоже не спит ради этого', 'камера, не моргай', 'го рис добавим', 'лайк, если замачивал тоже', 'это та же чечевица, что вчера?',
    'модератор, забаньте горох', 'смотрю с работы, тсс', '10 из 10 бобов', 'а соль будет?', 'уже 4 часа смотрю, лучше сериала',
    'F за пригоревшую', 'мама сказала спать, но тут прямой эфир',
  ];
  const WHEN = ['3 мин назад', '12 мин назад', '40 мин назад', '2 ч назад', '5 ч назад', 'вчера'];

  /* ---------- helpers ---------- */
  const seeded = (str) => {
    let h = 2166136261;
    for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    let a = h >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const shuffle = (rnd, arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const plural = (n, one, few, many) => {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  };
  const fmtFull = (n) => n.toLocaleString('ru-RU');
  const fmtShort = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} млн` : n >= 1e4 ? `${Math.round(n / 1e3)} тыс.` : fmtFull(n));
  const ago = (d) => {
    if (d === 0) return 'сегодня';
    if (d === 1) return 'вчера';
    if (d < 7) return `${d} ${plural(d, 'день', 'дня', 'дней')} назад`;
    const w = Math.round(d / 7);
    return `${w} ${plural(w, 'неделю', 'недели', 'недель')} назад`;
  };
  const durSec = (s) => s.split(':').reduce((a, x) => a * 60 + Number(x), 0);
  const fmtTime = (sec) => { sec = Math.max(0, Math.floor(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
  const viewersText = (n) => `${fmtFull(n)} ${plural(n, 'зритель', 'зрителя', 'зрителей')}`;
  const media = (v) => (v.file === true ? { mp4: `assets/videos/${v.id}.mp4`, poster: `assets/videos/${v.id}.jpg` } : v.file || null);
  const store = {
    get(k, s = localStorage) { try { return s.getItem(k); } catch { return null; } },
    set(k, val, s = localStorage) { try { s.setItem(k, val); } catch { /* private mode */ } },
  };

  const fxCache = new Map();
  const fxOf = (v) => {
    if (!fxCache.has(v.id)) fxCache.set(v.id, create(v.scene, v.opts || {}, v.id));
    return fxCache.get(v.id);
  };

  /* ---------- canvas sizing and animation ---------- */
  const redraws = new Map();
  const ro = new ResizeObserver((entries) => {
    for (const { target: c } of entries) {
      const cap = Number(c.dataset.cap || 960);
      let w = Math.round(c.clientWidth * DPR), h = Math.round(c.clientHeight * DPR);
      if (!w || !h) continue;
      if (w > cap) { h = Math.round((h * cap) / w); w = cap; }
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const fn = redraws.get(c);
      if (fn) fn();
    }
  });
  const anims = new Map();
  let raf = 0;
  function frame(now) {
    for (const [c, a] of anims) {
      if (a.fps && now - a.last < 1000 / a.fps) continue;
      a.last = now;
      a.fx.draw(c, a.base + (now - a.t0) / 1000);
    }
    raf = anims.size ? requestAnimationFrame(frame) : 0;
  }
  function animate(c, fx, base, { fps = 0, wall = false } = {}) {
    anims.set(c, { fx, base, fps, last: 0, t0: wall ? 0 : performance.now() });
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function watch(c, fn) { redraws.set(c, fn); ro.observe(c); }
  function unwatch(c) { redraws.delete(c); anims.delete(c); ro.unobserve(c); }

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function toast(msg) {
    const host = document.querySelector('dialog[open]') || document.body;
    if (toastEl.parentElement !== host) host.append(toastEl);
    toastEl.textContent = msg;
    toastEl.classList.remove('show');
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3600);
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-toast]');
    if (el) toast(el.dataset.toast);
  });

  /* ---------- thumbnails and cards ---------- */
  function thumb(v, cap = 960) {
    const box = document.createElement('span');
    box.className = 'thumb';
    const m = media(v);
    if (m) {
      const img = new Image();
      img.className = 'thumb-img'; img.alt = ''; img.loading = 'lazy'; img.src = m.poster;
      box.append(img);
      return {
        box,
        start() {
          if (box.querySelector('video')) return;
          const vid = document.createElement('video');
          vid.className = 'thumb-video'; vid.muted = true; vid.loop = true; vid.playsInline = true; vid.src = m.mp4;
          vid.setAttribute('aria-hidden', 'true');
          box.insertBefore(vid, img.nextSibling);
          vid.play().catch(() => {});
        },
        stop() { const vid = box.querySelector('video'); if (vid) { vid.pause(); vid.remove(); } },
      };
    }
    const c = document.createElement('canvas');
    c.dataset.cap = cap; c.setAttribute('aria-hidden', 'true');
    box.append(c);
    const fx = fxOf(v), base = v.thumbT ?? 1;
    watch(c, () => { if (!anims.has(c)) fx.draw(c, base); });
    return {
      box,
      canvas: c,
      start(opts) { animate(c, fx, base, opts); },
      stop() { anims.delete(c); fx.draw(c, base); },
    };
  }

  function card(v) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'video-card'; b.dataset.id = v.id;
    const th = thumb(v);
    th.box.insertAdjacentHTML('beforeend',
      `<span class="play-circle">▶</span>${v.live ? '<span class="live-badge">● LIVE</span>' : `<span class="duration">${v.dur}</span>`}<span class="quality">${v.q}</span>${v.badge ? '<span class="thumb-badge"></span>' : ''}<span class="preview-bar"></span>`);
    if (v.badge) $('.thumb-badge', th.box).textContent = v.badge;
    const title = document.createElement('span');
    title.className = 'card-title'; title.textContent = v.title;
    const channel = document.createElement('span');
    channel.className = 'card-channel'; channel.textContent = v.by;
    const details = document.createElement('span');
    details.className = 'card-details';
    details.innerHTML = v.live
      ? `<span data-viewers="${v.id}">👁 ${viewersText(v.viewers)}</span><span class="live-text">● в эфире</span>`
      : `<span>${fmtShort(v.views)} просмотров · ${ago(v.days)}</span><span>★ ${v.rating}%</span>`;
    b.append(th.box, title, channel, details);
    b.addEventListener('click', () => openPlayer(v));
    if (!v.live && canHover && !reduced) {
      b.addEventListener('pointerenter', () => { b.classList.add('previewing'); th.start(); });
      b.addEventListener('pointerleave', () => { b.classList.remove('previewing'); th.stop(); });
    }
    b.thumbCtl = th;
    return b;
  }

  function adEl(ad) {
    const el = document.createElement('aside');
    el.className = 'ad-row';
    el.setAttribute('aria-label', 'Реклама');
    el.innerHTML = '<span class="ad-label">Реклама</span><span class="ad-icon"></span><div class="ad-copy"><strong></strong><p></p></div><button class="ad-cta" type="button"></button>';
    $('.ad-icon', el).textContent = ad.icon;
    $('strong', el).textContent = ad.title;
    $('p', el).textContent = ad.text;
    const cta = $('.ad-cta', el);
    cta.textContent = ad.cta; cta.dataset.toast = ad.toast;
    return el;
  }

  /* ---------- catalog ---------- */
  let filter = 'Все', query = '', sort = 'popular';
  const grid = $('#video-grid'), search = $('#video-search'), filtersEl = $('#filters');
  const cards = new Map(VIDEOS.map((v) => [v.id, card(v)]));
  const gridAds = [adEl(ADS[0]), adEl(ADS[1])];
  const hay = new Map(ALL.map((v) => [v.id, [v.title, v.by, v.kw || '', ...v.tags].join(' ').toLocaleLowerCase('ru')]));
  const SORTS = {
    popular: (a, b) => b.views - a.views,
    new: (a, b) => a.days - b.days || b.views - a.views,
    hot: (a, b) => b.temp - a.temp || b.views - a.views,
    rating: (a, b) => b.rating - a.rating || b.views - a.views,
    long: (a, b) => durSec(b.dur) - durSec(a.dur),
  };

  for (const f of FILTERS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'filter'; b.dataset.filter = f;
    b.textContent = f === 'Все' ? 'Все видео' : f;
    b.addEventListener('click', () => selectCategory(f));
    filtersEl.append(b);
  }

  function renderGrid() {
    const q = query.trim().toLocaleLowerCase('ru');
    const list = VIDEOS.filter((v) => (filter === 'Все' || v.tags.includes(filter)) && (!q || hay.get(v.id).includes(q))).sort(SORTS[sort]);
    const nodes = [];
    list.forEach((v, i) => {
      nodes.push(cards.get(v.id));
      const ad = gridAds[(i + 1) / 6 - 1];
      if ((i + 1) % 6 === 0 && i + 1 < list.length && ad) nodes.push(ad);
    });
    grid.replaceChildren(...nodes);
    $('#empty-state').hidden = list.length > 0;
    $('#result-count').textContent = `${list.length} ${plural(list.length, 'видео', 'видео', 'видео')}${filter !== 'Все' ? ` · ${filter}` : ''}${q ? ` · «${query.trim()}»` : ''}`;
    $$('.filter', filtersEl).forEach((b) => b.classList.toggle('active', b.dataset.filter === filter));
  }
  function selectCategory(f) { filter = f; query = ''; search.value = ''; renderGrid(); }
  function setQuery(q) { filter = 'Все'; query = q; search.value = q; renderGrid(); }
  function goToCatalog() { $('#videos').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); }

  search.addEventListener('input', () => { query = search.value; renderGrid(); });
  $('#sort').addEventListener('change', (e) => { sort = e.target.value; renderGrid(); });
  $$('.trending [data-q]').forEach((b) => b.addEventListener('click', () => { setQuery(b.dataset.q); goToCatalog(); }));
  $$('[data-category-link]').forEach((a) => a.addEventListener('click', () => selectCategory(a.dataset.categoryLink)));
  renderGrid();

  /* ---------- live ---------- */
  const liveCards = LIVE.map((v) => card(v));
  $('#live-grid').append(...liveCards);
  const liveIO = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const th = e.target.thumbCtl;
      if (e.isIntersecting && !reduced && !dialog.open) th.start({ fps: 24, wall: true });
      else th.stop();
    }
  }, { threshold: 0.2 });
  const pauseLive = () => liveCards.forEach((c) => { liveIO.unobserve(c); c.thumbCtl.stop(); });
  const resumeLive = () => liveCards.forEach((c) => liveIO.observe(c));

  setInterval(() => {
    for (const v of LIVE) {
      v.viewers = Math.max(40, Math.round(v.viewers * (1 + (Math.random() - 0.45) * 0.04)));
      $$(`[data-viewers="${v.id}"]`).forEach((el) => { el.textContent = `👁 ${viewersText(v.viewers)}`; });
    }
    if (P.v && P.v.live) updateMeta();
  }, 2500);

  /* ---------- stars ---------- */
  STARS.forEach((s, i) => {
    const el = document.createElement('article');
    el.className = 'star-card';
    const count = ALL.filter((v) => v.by === s.name).length;
    el.innerHTML = `<span class="star-rank">#${i + 1}</span><div class="star-portrait"><canvas data-cap="320" aria-hidden="true"></canvas></div><h3></h3><p class="star-from"></p>
      <dl class="star-stats"><div><dt>Диаметр</dt><dd>${s.size}</dd></div><div><dt>Белок/100 г</dt><dd>${s.protein}</dd></div><div><dt>Варка</dt><dd>${s.cook}</dd></div><div><dt>Видео</dt><dd>${count}</dd></div></dl>
      <div class="star-actions"><button class="star-watch" type="button">Смотреть видео</button><button class="star-sub" type="button" aria-pressed="false">Подписаться</button></div><p class="star-subs"></p>`;
    $('h3', el).textContent = s.name;
    $('.star-from', el).textContent = s.from;
    const subsEl = $('.star-subs', el);
    let subs = s.subs;
    const showSubs = () => { subsEl.textContent = `${fmtShort(subs)} подписчиков`; };
    showSubs();
    const c = $('canvas', el), fx = create('solo', { variety: s.variety }, `star-${s.variety}`), base = 0.4 + i * 0.9;
    watch(c, () => { if (!anims.has(c)) fx.draw(c, base); });
    if (canHover && !reduced) {
      el.addEventListener('pointerenter', () => animate(c, fx, base));
      el.addEventListener('pointerleave', () => { anims.delete(c); fx.draw(c, base); });
    }
    $('.star-watch', el).addEventListener('click', () => { setQuery(s.name); goToCatalog(); });
    const sub = $('.star-sub', el);
    sub.addEventListener('click', () => {
      const on = sub.getAttribute('aria-pressed') !== 'true';
      sub.setAttribute('aria-pressed', String(on));
      sub.textContent = on ? 'Вы подписаны ✓' : 'Подписаться';
      subs += on ? 1 : -1;
      showSubs();
      if (on) toast(`${s.name} благодарит за подписку.`);
    });
    $('#stars-grid').append(el);
  });

  /* ---------- player ---------- */
  const dialog = $('#player-dialog'), stage = $('#stage'), stageCanvas = $('#stage-canvas'), heroVideo = $('.hero-video');
  const low = document.createElement('canvas');
  low.width = 256; low.height = 144;
  stageCanvas.dataset.cap = 1920;
  const P = { v: null, fx: null, t: 0, playing: true, dirty: false, last: 0, quality: 'hd', raf: 0, vid: null, poster: null, timers: [], reacts: new Map() };
  let soundOn = store.get('lh-sound') !== '0';
  const btnSound = $('#btn-sound');
  function updateSoundBtn() {
    btnSound.hidden = !P.vid || !!P.v.silent;
    const on = P.vid && !P.vid.muted;
    btnSound.textContent = on ? '🔊' : '🔇';
    btnSound.setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук');
  }
  function playVid() {
    P.vid.play().catch(() => {
      if (P.vid && !P.vid.muted) { P.vid.muted = true; updateSoundBtn(); P.vid.play().catch(() => {}); }
    });
  }
  watch(stageCanvas, () => { P.dirty = true; });

  function cover(ctx, src, sw, sh, w, h) {
    const k = Math.max(w / sw, h / sh);
    ctx.drawImage(src, (w - sw * k) / 2, (h - sh * k) / 2, sw * k, sh * k);
  }
  function renderTo(c) {
    if (!P.vid) { P.fx.draw(c, P.t); return; }
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
    if (P.vid.readyState >= 2) cover(ctx, P.vid, P.vid.videoWidth, P.vid.videoHeight, c.width, c.height);
    else if (P.poster.complete && P.poster.naturalWidth) cover(ctx, P.poster, P.poster.naturalWidth, P.poster.naturalHeight, c.width, c.height);
  }
  function drawStage() {
    if (P.quality === '144') {
      renderTo(low);
      const ctx = stageCanvas.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(low, 0, 0, stageCanvas.width, stageCanvas.height);
    } else {
      renderTo(stageCanvas);
    }
    if (!P.v.live) {
      const total = durSec(P.v.dur);
      const f = P.vid ? (P.vid.duration ? P.vid.currentTime / P.vid.duration : 0) : (P.t % total) / total;
      $('#progress-fill').style.width = `${f * 100}%`;
      $('#progress').setAttribute('aria-valuenow', String(Math.round(f * 100)));
      $('#time').textContent = `${fmtTime(f * total)} / ${fmtTime(total)}`;
    }
  }
  function loop(now) {
    if (!dialog.open || !P.v) { P.raf = 0; return; }
    const dt = P.last ? Math.min(0.1, (now - P.last) / 1000) : 0;
    P.last = now;
    if (P.playing) P.t += dt;
    if (P.playing || P.dirty || (P.vid && P.vid.readyState < 2)) { drawStage(); P.dirty = false; }
    P.raf = requestAnimationFrame(loop);
  }
  function setPlaying(on) {
    P.playing = on;
    stage.classList.toggle('paused', !on);
    const btn = $('#btn-play');
    btn.textContent = on ? '❚❚' : '▶';
    btn.setAttribute('aria-label', on ? 'Пауза' : 'Смотреть');
    if (P.vid) { if (on) playVid(); else P.vid.pause(); }
    P.dirty = true;
  }
  function seek(f) {
    f = Math.min(1, Math.max(0, f));
    if (P.vid) { if (P.vid.duration) P.vid.currentTime = f * P.vid.duration; }
    else P.t = f * durSec(P.v.dur);
    P.dirty = true;
  }
  function updateMeta() {
    const v = P.v;
    $('#player-views').textContent = v.live
      ? `● ${viewersText(v.viewers)} смотрят сейчас · ${v.q}`
      : `${fmtFull(v.views)} просмотров · ${ago(v.days)} · ★ ${v.rating}% · ${v.q}`;
  }
  function reactState(v) {
    if (!P.reacts.has(v.id)) P.reacts.set(v.id, { like: false, dislike: false, save: false });
    return P.reacts.get(v.id);
  }
  function renderReactions() {
    const v = P.v, r = reactState(v), rating = v.rating || 97;
    const likes = Math.round((v.views || v.viewers * 40) * 0.012), dislikes = Math.round((likes * (100 - rating)) / rating);
    $('#btn-like span').textContent = fmtFull(likes + (r.like ? 1 : 0));
    $('#btn-dislike span').textContent = fmtFull(dislikes + (r.dislike ? 1 : 0));
    $('#btn-like').setAttribute('aria-pressed', String(r.like));
    $('#btn-dislike').setAttribute('aria-pressed', String(r.dislike));
    $('#btn-save').setAttribute('aria-pressed', String(r.save));
    $('#btn-save').textContent = r.save ? 'В кладовке ✓' : 'В кладовку';
  }
  function commentLi(user, text, when, likes, pinned = false) {
    const li = document.createElement('li');
    if (pinned) li.className = 'pinned';
    const hue = Math.floor(seeded(user)() * 360);
    li.innerHTML = `<span class="avatar" style="background:hsl(${hue} 45% 36%)"></span><div class="c-body">${pinned ? '<span class="c-pin">📌 Закреплено автором</span>' : ''}<b></b><time></time><p></p>${likes == null ? '' : '<button class="c-like" type="button"></button>'}</div>`;
    $('.avatar', li).textContent = user[0].toUpperCase();
    $('b', li).textContent = user;
    $('time', li).textContent = when;
    $('p', li).textContent = text;
    const lb = $('.c-like', li);
    if (lb) {
      let n = likes, liked = false;
      lb.textContent = `👍 ${n}`;
      lb.addEventListener('click', () => { liked = !liked; n += liked ? 1 : -1; lb.textContent = `👍 ${n}`; lb.classList.toggle('on', liked); });
    }
    return li;
  }
  function addChat(user, text) {
    const list = $('#comment-list');
    list.append(commentLi(user, text, '', null));
    while (list.children.length > 40) list.firstElementChild.remove();
    list.scrollTop = list.scrollHeight;
  }
  function renderComments(v) {
    const list = $('#comment-list'), rnd = seeded(v.id);
    list.replaceChildren();
    $('#comments').classList.toggle('chat', !!v.live);
    if (v.live) {
      $('#comments-title').textContent = 'Чат трансляции';
      $('#comment-input').placeholder = 'Написать в чат';
      for (let i = 0; i < 8; i++) addChat(USERS[Math.floor(rnd() * USERS.length)], CHAT[Math.floor(rnd() * CHAT.length)]);
      P.timers.push(setInterval(() => addChat(USERS[Math.floor(Math.random() * USERS.length)], CHAT[Math.floor(Math.random() * CHAT.length)]), 2100));
      return;
    }
    $('#comments-title').textContent = `Комментарии · ${fmtFull(Math.round(v.views / 3700))}`;
    $('#comment-input').placeholder = 'Что вы думаете об этой чечевице?';
    if (v.pin) list.append(commentLi(v.by, v.pin, ago(v.days), Math.floor(v.views / 2100), true));
    const users = shuffle(rnd, USERS), texts = shuffle(rnd, COMMENTS);
    for (let i = 0; i < 5; i++) list.append(commentLi(users[i], texts[i], WHEN[i], 4 + Math.floor(rnd() * 900)));
  }
  function renderTags(v) {
    const box = $('#player-tags');
    box.replaceChildren(...v.tags.map((tg) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = `#${tg}`;
      b.addEventListener('click', () => {
        dialog.close();
        if (FILTERS.includes(tg)) selectCategory(tg); else setQuery(tg);
        goToCatalog();
      });
      return b;
    }));
  }
  function renderSimilar(v) {
    const box = $('#similar');
    $$('canvas', box).forEach(unwatch);
    const pool = (v.live ? [...LIVE, ...VIDEOS] : VIDEOS).filter((x) => x.id !== v.id);
    const picks = pool
      .map((x) => [x, x.tags.filter((tg) => v.tags.includes(tg)).length + (!!x.live === !!v.live ? 0.5 : 0) + (x.views || 0) / 1e9])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([x]) => x);
    box.replaceChildren(...picks.map((x) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'similar-item';
      const th = thumb(x, 360);
      th.box.insertAdjacentHTML('beforeend', x.live ? '<span class="live-badge">● LIVE</span>' : `<span class="duration">${x.dur}</span>`);
      const copy = document.createElement('span');
      copy.className = 'similar-copy';
      copy.innerHTML = '<b></b><span></span>';
      $('b', copy).textContent = x.title;
      $('span', copy).textContent = x.live ? `${x.by} · 👁 ${fmtFull(x.viewers)}` : `${x.by} · ${fmtShort(x.views)}`;
      b.append(th.box, copy);
      b.addEventListener('click', () => openPlayer(x));
      return b;
    }));
  }
  function clearPlayerTimers() { P.timers.forEach(clearInterval); P.timers = []; }

  function openPlayer(v) {
    clearPlayerTimers();
    $$('.video-card.previewing').forEach((b) => b.dispatchEvent(new Event('pointerleave')));
    if (P.vid) { P.vid.pause(); P.vid.removeAttribute('src'); P.vid.load(); P.vid = null; }
    P.v = v; P.t = v.thumbT ?? 0; P.last = 0; P.dirty = true;
    const m = media(v);
    P.fx = m ? null : fxOf(v);
    if (m) {
      P.vid = document.createElement('video');
      P.vid.muted = !soundOn || !!v.silent; P.vid.loop = true; P.vid.playsInline = true; P.vid.src = m.mp4;
      P.vid.addEventListener('loadeddata', () => { P.dirty = true; });
      P.poster = new Image(); P.poster.src = m.poster;
    }
    stage.classList.toggle('live', !!v.live);
    $('#stage-live').hidden = !v.live;
    const badge = $('#stage-badge');
    badge.hidden = !v.badge; badge.textContent = v.badge || '';
    $('#player-channel').textContent = v.by.toUpperCase();
    $('#player-title').textContent = v.title;
    $('#btn-donate').hidden = !v.live;
    updateSoundBtn();
    updateMeta();
    renderReactions();
    renderTags(v);
    renderComments(v);
    renderSimilar(v);
    if (!dialog.open) { pauseLive(); dialog.showModal(); }
    dialog.scrollTop = 0;
    heroVideo.pause();
    setPlaying(!reduced);
    history.replaceState(null, '', `#v=${v.id}`);
    if (!P.raf) P.raf = requestAnimationFrame(loop);
  }

  $('#side-ad').append(adEl(ADS[2]));
  $('.close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    clearPlayerTimers();
    if (P.vid) { P.vid.pause(); P.vid = null; }
    P.v = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    history.replaceState(null, '', location.pathname + location.search);
    heroVideo.play().catch(() => {});
    resumeLive();
    maybePopup();
  });
  const toggle = () => setPlaying(!P.playing);
  btnSound.addEventListener('click', () => {
    if (!P.vid) return;
    P.vid.muted = !P.vid.muted;
    soundOn = !P.vid.muted;
    store.set('lh-sound', soundOn ? '1' : '0');
    if (soundOn && P.playing) playVid();
    updateSoundBtn();
  });
  $('#btn-play').addEventListener('click', toggle);
  $('#stage-big').addEventListener('click', toggle);
  stageCanvas.addEventListener('click', toggle);
  const progress = $('#progress');
  progress.addEventListener('pointerdown', (e) => {
    const r = progress.getBoundingClientRect();
    seek((e.clientX - r.left) / r.width);
  });
  progress.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const cur = Number(progress.getAttribute('aria-valuenow')) / 100;
    seek(cur + (e.key === 'ArrowRight' ? 0.05 : -0.05));
  });
  $('#quality').addEventListener('change', (e) => {
    P.quality = e.target.value; P.dirty = true;
    if (P.quality === '144') toast('144p: как в 2007-м. Чечевица осталась та же.');
  });
  const btnFull = $('#btn-full');
  if (!stage.requestFullscreen) btnFull.hidden = true;
  btnFull.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else stage.requestFullscreen().catch(() => {});
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.target.closest('input, select, textarea')) return;
    if (e.key === ' ' || e.key === 'k') { e.preventDefault(); toggle(); }
    else if (e.key === 'f' && !btnFull.hidden) btnFull.click();
    else if (e.key === 'm' && !btnSound.hidden) btnSound.click();
  });
  $('#btn-like').addEventListener('click', () => { const r = reactState(P.v); r.like = !r.like; if (r.like) r.dislike = false; renderReactions(); });
  $('#btn-dislike').addEventListener('click', () => {
    const r = reactState(P.v); r.dislike = !r.dislike; if (r.dislike) r.like = false; renderReactions();
    if (r.dislike) toast('Чечевица расстроена, но продолжает вариться.');
  });
  $('#btn-save').addEventListener('click', () => { const r = reactState(P.v); r.save = !r.save; renderReactions(); if (r.save) toast('Сохранено в кладовку.'); });
  $('#btn-share').addEventListener('click', () => {
    const url = `${location.origin}${location.pathname}#v=${P.v.id}`;
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Ссылка скопирована. Делитесь чечевицей ответственно.'), () => toast(url));
    else toast(url);
  });
  $('#btn-donate').addEventListener('click', () => { addChat('Вы', 'отправили горошину 🫛'); toast('Стример благодарит за горошину.'); });
  $('#comment-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#comment-input'), text = input.value.trim();
    if (!text || !P.v) return;
    if (P.v.live) addChat('Вы', text);
    else $('#comment-list').prepend(commentLi('Вы', text, 'только что', 0));
    input.value = '';
  });

  /* ---------- page chrome ---------- */
  $('#watch-hero').addEventListener('click', () => openPlayer(VIDEOS[0]));
  $('.search-toggle').addEventListener('click', () => { goToCatalog(); search.focus({ preventScroll: true }); });
  const menuButton = $('.menu-toggle'), mobileNav = $('.mobile-nav');
  menuButton.addEventListener('click', () => {
    mobileNav.hidden = !mobileNav.hidden;
    menuButton.setAttribute('aria-expanded', String(!mobileNav.hidden));
  });
  $$('a', mobileNav).forEach((a) => a.addEventListener('click', () => { mobileNav.hidden = true; menuButton.setAttribute('aria-expanded', 'false'); }));

  let heroViews = 12400000;
  setInterval(() => { heroViews += 3 + Math.floor(Math.random() * 40); $('#hero-views').textContent = fmtFull(heroViews); }, 1400);

  const popup = $('#popup-ad');
  let popupDue = false;
  function maybePopup() {
    if (!popupDue || dialog.open || $('#age-gate').open || store.get('lh-popup', sessionStorage)) return;
    popupDue = false;
    store.set('lh-popup', '1', sessionStorage);
    popup.hidden = false;
  }
  setTimeout(() => { popupDue = true; maybePopup(); }, 30000);
  $('.pa-close', popup).addEventListener('click', () => { popup.hidden = true; });

  function openFromHash() {
    const m = location.hash.match(/^#v=([\w-]+)$/);
    const v = m && ALL.find((x) => x.id === m[1]);
    if (v) openPlayer(v);
  }
  const gate = $('#age-gate');
  gate.addEventListener('cancel', (e) => e.preventDefault());
  $('#age-yes').addEventListener('click', () => { store.set('lh-age', '1'); gate.close(); openFromHash(); maybePopup(); });
  resumeLive();
  if (store.get('lh-age')) openFromHash();
  else gate.showModal();
})();
