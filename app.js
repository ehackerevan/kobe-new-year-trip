'use strict';
const data = window.TRIP_DATA;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const map = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const outside = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const queries = Object.fromEntries(data.transport_timetable.queries.map(q => [q.id, q]));
const legs = Object.fromEntries(data.transport_timetable.legs.map(l => [l.id, l]));

let selected = 0;
let tab = 'schedule';
let mobileView = 'schedule';
let shopFilter = 'all';

const days = [
  {
    short: '神戶夜景',
    title: '神戶，從山上看夜景',
    intro: '抵達三宮，寄放行李，再搭車上摩耶山。晚餐後先買好明天的早餐。',
    focus: '14:50 到巴士站 · 17:30 開始下山排隊',
    detail: '15:00 巴士是主選；15:30 還沒離開三宮，就改市區。21:30 前回飯店。',
    main: ['A01', 'A03', 'A07', 'A08', 'A11', 'A12', 'A13', 'A14'],
    backup: ['A02', 'A05', 'A06', 'A09', 'A10'],
    places: ['摩耶山 掬星台', '神戶 舊居留地', '相鉄フレッサイン 神戸三宮'],
    notes: '虹の駅下山轉纜車僅 5 分鐘，屬條件接續；錯過 18:00 纜車也可能趕不上 18:15 巴士。',
    backups: [
      ['入境慢了，改經灘站', '趕不上 15:00 直達巴士，可搭三ノ宮 15:13→灘 15:15，至北口轉 15:27→15:46 的 102 系統；接 16:00 纜車、16:20 空中纜車，16:25 到山頂。15:30 仍未離開三宮就取消上山。'],
      ['強風停駛，留在神戶', '15:30 南京町／元町，16:30 舊居留地，17:15 港邊，之後晚餐。風雨大刪港邊，提早回房。北野各館晚間入場未確認，不列必達。'],
      ['想看 TOTTEI，取代港邊行程', '只在取消摩耶山時，把港邊改成日落後的 TOTTEI PARK JEWELGLOW，不疊加另一處港邊。最晚 20:30 離園，步行暫留 35–45 分，目標 21:15 回房。12/31 14:00 後一般遊客不得入園。'],
      ['下山排隊，刪掉晚間散步', '錯過纜車／巴士先看現場下一班，不硬追 5 分鐘轉乘。取消舊居留地，優先晚餐、買早餐與回飯店；首日先寄行李，當晚才辦入住。']
    ]
  },
  {
    short: '京都宇治',
    title: '清水寺早晨，宇治午後',
    intro: '05:45–05:50 出門，約 08:25–08:35 到寺前。早餐先在房內吃，保留安靜的早晨。',
    focus: '06:09 三ノ宮出發 · 16:30 前到 JR 宇治站',
    detail: '06:09 快速 → 07:31 奈良線 → 07:52 京阪。19:30 神戶牛僅為預留，尚未訂位。',
    main: ['B05', 'B06', 'B07', 'B11', 'B12', 'B13', 'B14'],
    backup: ['B08', 'B09', 'B10'],
    places: ['清水寺 京都', '伊藤久右衛門 宇治本店', 'JR 宇治駅'],
    notes: '京都轉乘 18 分、東福寺轉乘 18 分，中書島轉乘 9 分；JR 宇治與京阪宇治是不同車站。',
    backups: [
      ['錯過 06:09，縮短老街', '先看現場下一班；已核對的較晚組合是 07:20→京都 08:14、08:23→東福寺 08:26、08:43→清水五条 08:47，不宣稱它是緊接的下一班。約 09:15–09:25 到寺前，09:25–10:20 參拜，10:20–11:00 老街，仍搭 11:45 往宇治。'],
      ['宇治候位過久，換外帶', '14:00 還要長等，就換可入座店或外帶。15:15 收尾，先刪宇治上神社與額外購物；16:00 起往 JR 宇治，16:30 前已在站內。'],
      ['錯過 16:37，重查再聯絡餐廳', '不要用未核實的後班推算晚餐。即時查回神戶列車，縮短休息或聯絡餐廳。19:30 牛肉餐廳候選 Misono／八坐和，需先確認營業及訂位。'],
      ['首班方案只供參考', '05:02 三ノ宮出發是先前比較用的更早方案，並非本次主案。主案保留您選定的 05:45–05:50 離飯店，不為清晨吃飯店早餐而延後。']
    ]
  },
  {
    short: '勝尾寺大阪',
    title: '勝尾寺祈願，大阪散步',
    intro: '早上到勝尾寺，午後逛日本橋與道頓堀，傍晚回神戶休息。跨年參拜依體力決定。',
    focus: '09:00 巴士上山 · 12:00 巴士下山',
    detail: '11:15 開始排下山車。17:17 大阪難波直通神戶三宮，17:58 抵達。',
    main: ['C01', 'C02', 'C05', 'C07', 'C10', 'C12'],
    backup: ['C03', 'C04', 'C06', 'C08', 'C11', 'C13', 'C14'],
    places: ['勝尾寺', '日本橋 大阪', '法善寺 大阪', '生田神社'],
    notes: '箕面萱野站 8 號乘車處，30 系統成人單程 ¥800。IC 先加值；信用卡購專用票，不是上車直接感應。',
    backups: [
      ['09:00 沒搭上，改 09:20', '09:20→09:42 為上山備班。下山主選 12:00→12:21，備班 12:30→12:51。12:10 的 29 系統不是 30 直行，另列參考，避免上錯車。'],
      ['改 12:30 下山，壓縮大阪行程', '接 13:07→13:41 到地鐵なんば；14:00–14:40 午餐、14:40–15:30 日本橋，其後沿用主線。12:30 仍沒上車先刪心齋橋與部分動漫購物。'],
      ['山區停駛，不走山路', '上山前停駛，或 10:00 還沒搭車，改難波八阪神社（現場看開門）、午餐、日本橋、法善寺／道頓堀。沒有安全返程就不上山，不徒步追巴士。'],
      ['17:01 是提早備案，不是後班', '17:01→尼崎 17:21，轉 17:28→神戶三宮 17:51。主案 17:17 直通車若錯過須重新查，不把提早方案當後班。御堂筋約 17:00 點燈，留拍需另查晚班並縮短休息，尚未列入主案。'],
      ['跨年與元旦清晨，只選一個', '深夜方案：22:45 離飯店，生田神社 00:00 開門，入口正面第二鳥居、出口西門；00:40 最晚離開周邊，01:00 前回房。即使深夜未參拜成功，元旦也不再跑清晨。沒深夜外出才考慮元旦清晨方案。']
    ]
  },
  {
    short: '元旦返台',
    title: '慢慢收心，準時返台',
    intro: '早餐後退房，搭 Port Liner 到神戶機場。若有退稅購物，先完成海關確認再托運。',
    focus: '09:00 離飯店 · 11:45 完成托運',
    detail: '09:20 列車主選，09:30 備班。10:15 到 T2，12:45 前到登機門。',
    main: ['D01'],
    backup: ['D02'],
    places: ['相鉄フレッサイン 神戸三宮', '神戸空港 第2ターミナル'],
    notes: '09:30 備班 09:48 到機場鐵路站；另留 15–20 分前往 T2，不把到站當成到櫃檯。',
    backups: [
      ['元旦清晨參拜，07:35 就撤退', '只適用前晚未深夜外出且精神足：06:50 離飯店、約 07:10 到生田神社、07:35 最晚離開、07:55 回飯店。沒排到也撤退，不拖延早餐與退房。'],
      ['09:20 錯過，搭 09:30', '09:30→09:48 是已核對備班，保守仍抓 10:15 前到 T2。09:00 退房目標，最晚 09:15 離飯店。Port Liner 中斷就立即問直達巴士或計程車，不等到報到截止。'],
      ['退稅查驗先做，商品不要先交托運', '10:15–10:45 預留海關確認，所有退稅商品須可供查驗；UKB 設備位置及等候未確認，抵達即問海關。無退稅則整理文件。先完成海關確認，10:45–11:45 依開櫃時間報到與托運。'],
      ['機場排隊變長，取消購物', '11:45 完成托運、11:45–12:20 安檢出境、12:45 前到門。一般底線托運 12:30／到門 12:50，登機證若要求更早則依其規定。查驗過久先聯絡航空公司，不延後到機場。']
    ]
  }
];

const shoppingItems = [
  {
    id: 'shop-1',
    area: 'kobe',
    areaLabel: '神戶三宮',
    name: 'Essential Parfums Nice Bergamote 10ml',
    location: 'NOSE SHOP 神戶阪急新館 2F',
    howToGo: '飯店走路到三宮站旁神戶阪急，約 5–8 分鐘',
    price: '¥4,400',
    mapQuery: 'NOSE SHOP 神戸阪急'
  },
  {
    id: 'shop-2',
    area: 'kobe',
    areaLabel: '神戶三宮（大阪亦有）',
    name: 'BDK Bouquet de Hongrie 10ml',
    location: 'NOSE SHOP 神戶阪急新館 2F（大阪 LUCUA 1100 4F 也有）',
    howToGo: '飯店走路到三宮站旁神戶阪急，約 5–8 分鐘；大阪店 JR 三宮→大阪約 21 分鐘，車站直結',
    price: '¥7,150',
    mapQuery: 'NOSE SHOP 神戸阪急'
  },
  {
    id: 'shop-3',
    area: 'umeda',
    areaLabel: '大阪梅田',
    name: 'J-Scent Yuzu 柚子 50ml',
    location: '梅田蔦屋書店，LUCUA 1100 9F',
    howToGo: 'JR 大阪站直結，搭電梯上 9F',
    price: '¥4,950，另有 2ml ¥1,210、香氛油 ¥2,530',
    mapQuery: '梅田 蔦屋書店 LUCUA 1100'
  },
  {
    id: 'shop-4',
    area: 'umeda',
    areaLabel: '大阪梅田',
    name: 'J-Scent Roasted Green Tea 焙茶 50ml',
    location: '梅田蔦屋書店，LUCUA 1100 9F',
    howToGo: 'JR 大阪站直結，搭電梯上 9F',
    price: '¥4,950，2ml ¥1,210、香氛油 ¥2,530',
    mapQuery: '梅田 蔦屋書店 LUCUA 1100'
  },
  {
    id: 'shop-5',
    area: 'shinsaibashi',
    areaLabel: '大阪心齋橋（12/31 順路）',
    name: 'BAUM Woodland Winds 10ml／60ml',
    location: '心齋橋 PARCO 內 BAUM',
    howToGo: '御堂筋線心齋橋站直結，12/31 道頓堀順路',
    price: '¥5,500／¥14,850',
    mapQuery: 'BAUM 心斎橋PARCO'
  },
  {
    id: 'shop-6',
    area: 'umeda',
    areaLabel: '大阪梅田',
    name: 'Annick Goutal 哈德良之水 50ml',
    location: '阪急梅田 3F Fragrance Selection',
    howToGo: 'JR 大阪站走路約 5 分鐘',
    price: '定價 EDT ¥20,130–22,330、EDP ¥23,760–25,850；網路平行輸入 ¥10,100–16,830',
    mapQuery: '阪急うめだ本店 3F Fragrance Selection'
  },
  {
    id: 'shop-7',
    area: 'umeda',
    areaLabel: '大阪梅田',
    name: 'Miller Harris Tea Tonique 50ml',
    location: '阪急梅田 3F Fragrance Selection',
    howToGo: 'JR 大阪站走路約 5 分鐘',
    price: '定價 ¥19,800，10ml 約 ¥5,280；網路 ¥13,937–15,125',
    mapQuery: '阪急うめだ本店 3F Fragrance Selection'
  },
  {
    id: 'shop-8',
    area: 'umeda',
    areaLabel: '大阪梅田',
    name: 'Acqua di Parma Colonia Essenza 50ml',
    location: '阪急梅田 3F Fragrance Selection',
    howToGo: 'JR 大阪站走路約 5 分鐘',
    price: '網路 ¥11,330–21,793，國內正規品約 ¥23,595，專櫃預估落在 ¥20,000 上下',
    mapQuery: '阪急うめだ本店 3F Fragrance Selection'
  }
];

function setMobileView(view, updateHash = true) {
  mobileView = view;
  document.body.dataset.mobileView = view;
  document.querySelectorAll('[data-mobile-nav]').forEach(btn => {
    const active = btn.dataset.mobileNav === view;
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  if (['schedule', 'transport', 'backup'].includes(view)) {
    tab = view;
    syncTabDom();
    if (updateHash) history.replaceState(null, '', `#day-${selected + 1}/${tab}`);
  } else if (updateHash) {
    history.replaceState(null, '', `#${view}`);
  }
}

function syncTabDom() {
  document.querySelectorAll('[data-tab]').forEach(b => {
    const active = b.dataset.tab === tab;
    b.setAttribute('aria-selected', String(active));
    b.tabIndex = active ? 0 : -1;
    const panel = $('#panel-' + b.dataset.tab);
    if (panel) {
      panel.hidden = !active;
      panel.tabIndex = active ? 0 : -1;
    }
  });
}

function legList(ids) {
  return `<ul class="leg-list">${ids.map(id => {
    const l = legs[id];
    const mins = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    return `<li class="leg" data-leg="${id}">
      <div class="leg-top">
        <span class="leg-time">${esc(l.departure)} → ${esc(l.arrival)}</span>
        <span class="duration">乘車 ${mins(l.arrival) - mins(l.departure)} 分</span>
      </div>
      <div class="leg-route">${esc(l.from)} → ${esc(l.to)}</div>
      <p class="leg-line">${esc(l.line)}</p>
      <div class="leg-actions">
        ${outside(map(l.from), '找上車站')}
        ${outside(queries[l.query].url, '班次查詢')}
      </div>
    </li>`;
  }).join('')}</ul>`;
}

function render() {
  const d = days[selected];
  const source = data.days[selected];

  $('#dates').innerHTML = days.map((x, i) =>
    `<a class="date-link" href="#day-${i + 1}/${tab}" data-day-index="${i}" ${i === selected ? 'aria-current="date"' : ''}>
      <span class="date-number">${['12/29', '12/30', '12/31', '1/1'][i]}</span>
      <span>${esc(x.short)}</span>
    </a>`
  ).join('');

  $('#dates').querySelectorAll('a').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const idx = Number(link.dataset.dayIndex);
      selected = idx;
      if (!['schedule', 'transport', 'backup'].includes(mobileView)) {
        mobileView = tab;
      }
      render();
      setMobileView(tab, true);
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  });

  const used = [...d.main, ...d.backup];
  const other = data.transport_timetable.legs
    .filter(l => l.date === source.date && !used.includes(l.id))
    .map(l => l.id);

  $('#day-view').innerHTML = `
    <div class="day-meta">
      <span>${['12 月 29 日，星期二', '12 月 30 日，星期三', '12 月 31 日，星期四', '1 月 1 日，星期五'][selected]}</span>
      <span>第 ${selected + 1} 天 / 共 4 天</span>
    </div>
    <h1 id="day-title">${d.title}</h1>
    <p class="day-intro">${d.intro}</p>

    <div class="priority">
      <h2>${d.focus}</h2>
      <p>${d.detail}</p>
    </div>

    <div class="tabs" role="tablist" aria-label="當日資訊">
      ${[['schedule', '行程'], ['transport', '交通班次'], ['backup', '備案']].map(([id, label]) =>
        `<button type="button" role="tab" id="tab-${id}" aria-selected="${tab === id}" tabindex="${tab === id ? 0 : -1}" data-tab="${id}">${label}</button>`
      ).join('')}
    </div>

    <section id="panel-schedule" role="tabpanel" aria-labelledby="tab-schedule" ${tab !== 'schedule' ? 'hidden' : ''} tabindex="${tab === 'schedule' ? 0 : -1}">
      <div class="surface-sheet">
        <h2 class="small">今天的路線</h2>
        <ol class="timeline">
          ${source.events.map(e => `
            <li class="event">
              <div class="event-time">${esc(e.time_label)}</div>
              <div class="event-body">
                <h3>${esc(e.activity)}</h3>
                <p>${esc(e.qualification)}</p>
              </div>
            </li>
          `).join('')}
        </ol>
        <details>
          <summary>找景點與車站</summary>
          <div class="detail-body">
            <div class="place-links">
              ${d.places.map(x => outside(map(x), x)).join('')}
            </div>
          </div>
        </details>
      </div>
    </section>

    <section id="panel-transport" role="tabpanel" aria-labelledby="tab-transport" ${tab !== 'transport' ? 'hidden' : ''} tabindex="${tab === 'transport' ? 0 : -1}">
      <div class="surface-sheet">
        <h2>照這組班次走</h2>
        <p class="small">${source.date} · 日本時間。以下為 2026/12/26 查詢所列計畫班次，請在出發前再查運行公告。</p>
        ${legList(d.main)}
        <div class="notice"><p>${d.notes}</p></div>
        <h2 class="transport-heading">已核對的備用組合</h2>
        <p class="small">備用交通須依「備案」分頁成組採用；不一定是錯過主選後的下一班。</p>
        ${legList(d.backup)}
        ${other.length ? `
          <details>
            <summary>其他比較班次（非主案） · ${other.length} 段</summary>
            <div class="detail-body">
              <p class="small">保留原計畫比較資料，不自動接入主線。首班、太晚班次及其他系統先看備案限制，再決定是否使用。</p>
              ${legList(other)}
            </div>
          </details>
        ` : ''}
      </div>
    </section>

    <section id="panel-backup" role="tabpanel" aria-labelledby="tab-backup" ${tab !== 'backup' ? 'hidden' : ''} tabindex="${tab === 'backup' ? 0 : -1}">
      <div class="surface-sheet">
        <h2>行程不順，這樣調整</h2>
        ${d.backups.map(([h, p]) => `
          <article class="backup-item">
            <h2>${h}</h2>
            <p>${p}</p>
          </article>
        `).join('')}
        <div class="notice"><p>山區天候、道路與滿載仍有變數；查詢有班次，不代表當日一定能搭上。</p></div>
      </div>
    </section>

    <nav class="day-end" aria-label="前後日期">
      ${selected > 0 ? `<a href="#day-${selected}/${tab}">← 前一天</a>` : '<span></span>'}
      ${selected < 3 ? `<a href="#day-${selected + 2}/${tab}">下一天：${days[selected + 1].short} →</a>` : '<a href="#shopping">香氛購物清單 ↓</a>'}
    </nav>
  `;

  document.querySelectorAll('[data-tab]').forEach(b => {
    b.addEventListener('click', () => switchTab(b.dataset.tab));
    b.addEventListener('keydown', e => {
      const names = ['schedule', 'transport', 'backup'];
      const i = names.indexOf(tab);
      if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? 2 : (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3;
        switchTab(names[next]);
        $('#tab-' + names[next]).focus();
      }
    });
  });
}

function switchTab(name) {
  tab = name;
  setMobileView(name, true);
}

function route(scroll = true) {
  const hash = location.hash;
  if (hash === '#shopping' || hash === '#guide') {
    if (!$('#day-title')) render();
    setMobileView(hash.slice(1), false);
    if (window.innerWidth <= 760) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    return;
  }
  const m = hash.match(/^#day-([1-4])(?:\/(schedule|transport|backup))?$/);
  if (m) {
    selected = Number(m[1]) - 1;
    tab = m[2] || 'schedule';
    render();
    setMobileView(tab, false);
    if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (!$('#day-title')) {
    render();
    setMobileView(tab, false);
  }
}

/* Mobile Bottom Navigation */
document.querySelectorAll('[data-mobile-nav]').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.mobileNav;
    setMobileView(target, true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
});

/* Touch Swipe between days on mobile (schedule / transport / backup) */
let touchStartX = 0;
let touchStartY = 0;
let touchValid = false;
$('#content').addEventListener('touchstart', e => {
  if (window.innerWidth > 760 || !['schedule', 'transport', 'backup'].includes(mobileView)) return;
  if (e.target.closest('.filter-chips, .table-wrapper, a, button, input')) {
    touchValid = false;
    return;
  }
  touchStartX = e.changedTouches[0].clientX;
  touchStartY = e.changedTouches[0].clientY;
  touchValid = true;
}, { passive: true });

$('#content').addEventListener('touchend', e => {
  if (!touchValid) return;
  touchValid = false;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    if (dx < 0 && selected < 3) {
      selected += 1;
      render();
      setMobileView(tab, true);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (dx > 0 && selected > 0) {
      selected -= 1;
      render();
      setMobileView(tab, true);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }
}, { passive: true });

/* Shopping List State & Rendering */
let shopSaved = {};
function loadShopSaved() {
  try {
    shopSaved = JSON.parse(localStorage.getItem('kobe-shopping-v1') || '{}');
  } catch {
    shopSaved = {};
    $('#shop-storage').textContent = '瀏覽器無法讀取保存資料，本次仍可勾選。';
  }
}

function saveShopSaved() {
  try {
    localStorage.setItem('kobe-shopping-v1', JSON.stringify(shopSaved));
  } catch {
    $('#shop-storage').textContent = '無法儲存，重新整理後不保留已購勾選。';
  }
}

function updateShopProgress() {
  const bought = shoppingItems.filter(item => !!shopSaved[item.id]).length;
  const total = shoppingItems.length;
  $('#shop-progress').textContent = `已購 ${bought} / ${total} 項`;
  const railCount = $('#rail-shop-count');
  if (railCount) railCount.textContent = `${bought}/${total}`;
  const mobileBadge = $('#mobile-shop-badge');
  if (mobileBadge) mobileBadge.textContent = `${bought}/${total}`;
}

function renderShopping() {
  const filterDefs = [
    ['all', `全部 (${shoppingItems.length})`],
    ['kobe', `神戶三宮 (${shoppingItems.filter(i => i.area === 'kobe').length})`],
    ['umeda', `大阪梅田 (${shoppingItems.filter(i => i.area === 'umeda').length})`],
    ['shinsaibashi', `大阪心齋橋 (${shoppingItems.filter(i => i.area === 'shinsaibashi').length})`]
  ];

  $('#shop-filters').innerHTML = filterDefs.map(([key, label]) =>
    `<button type="button" data-shop-filter="${key}" aria-pressed="${shopFilter === key}">${label}</button>`
  ).join('');

  document.querySelectorAll('[data-shop-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      shopFilter = btn.dataset.shopFilter;
      renderShopping();
    });
  });

  const visible = shopFilter === 'all'
    ? shoppingItems
    : shoppingItems.filter(item => item.area === shopFilter);

  $('#shop-body').innerHTML = visible.map(item => {
    const checked = !!shopSaved[item.id];
    return `
      <tr data-shop-row="${item.id}" class="${checked ? 'is-bought' : ''}">
        <td class="col-check">
          <label class="shop-check-label" aria-label="已購 ${esc(item.name)}">
            <input type="checkbox" data-shop-check="${item.id}" ${checked ? 'checked' : ''}>
            <span class="shop-check-text">${checked ? '已購入' : '標記已購'}</span>
          </label>
        </td>
        <th scope="row">
          <span class="shop-name">${esc(item.name)}</span>
          <span class="shop-area">${esc(item.areaLabel)}</span>
        </th>
        <td>
          <div>${esc(item.location)}</div>
          <a class="shop-map-link" href="${esc(map(item.mapQuery))}" target="_blank" rel="noopener noreferrer">查看地圖 ↗</a>
        </td>
        <td>${esc(item.howToGo)}</td>
        <td class="col-price">${esc(item.price)}</td>
      </tr>
    `;
  }).join('');

  document.querySelectorAll('[data-shop-check]').forEach(cb => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.shopCheck;
      shopSaved[id] = cb.checked;
      saveShopSaved();
      const row = document.querySelector(`[data-shop-row="${id}"]`);
      if (row) {
        row.classList.toggle('is-bought', cb.checked);
        const txt = row.querySelector('.shop-check-text');
        if (txt) txt.textContent = cb.checked ? '已購入' : '標記已購';
      }
      updateShopProgress();
    });
  });

  updateShopProgress();
}

$('#clear-shop').addEventListener('click', () => {
  shopSaved = {};
  try {
    localStorage.removeItem('kobe-shopping-v1');
  } catch {
    /* ignore */
  }
  $('#shop-storage').textContent = '已清除購物勾選。';
  renderShopping();
});

/* Guide Section */
function detail(title, body) {
  return `<details><summary>${title}</summary><div class="detail-body">${body}</div></details>`;
}

const checks = [
  '護照、機票與飯店確認信（含離線副本）',
  'Visit Japan Web、eSIM 與保險資料',
  '日圓現金、信用卡與已儲值 IC 卡',
  '最多 2 顆行動電源，隨身攜帶不托運',
  '厚外套、圍巾、毛帽、手套、防滑鞋',
  '12/29 晚間買好隔日早餐與飲水',
  '退稅商品與單據備齊，查驗完成再托運',
  '核對航班、雪況、巴士與纜車運行'
];

function renderGuide() {
  const m = data.integrated_supplement;
  $('#guide-content').innerHTML =
    detail('航班與三晚住宿', `<dl class="facts"><dt>去程</dt><dd>12/29 JX306 · 台中 09:00（台灣）→ 神戶 12:30（日本）；07:00 到台中機場。</dd><dt>回程</dt><dd>1/1 JX307 · 神戶 13:30（日本）→ 台中 16:00（台灣）。神戶預計 T2，當日憑證優先。</dd><dt>飯店</dt><dd>相鐵 FRESA INN 神戶三宮<br>旭通 5-2-3<br>${outside(map('相鉄フレッサイン 神戸三宮'), '飯店地圖')}</dd><dt>早餐</dt><dd>常態 06:30–10:00，最後入店 09:30。12/30 早出不吃飯店早餐；年末變更另確認。</dd><dt>原件摘要</dt><dd>機票 NT$16,991（含 1,400 哩折抵）、住宿 NT$6,364；托運 23kg／手提 7kg，未重讀訂購憑證。15:00 入住／11:00 退房；取消期限原件寫 12/27 日本 12:00，以訂單為準。</dd></dl>`) +
    detail('預算：NT$34,555–37,886', `<dl class="facts"><dt>已列固定費</dt><dd>機票＋住宿 NT$23,355</dd><dt>交通門票</dt><dd>NT$3,000–3,500</dd><dt>餐飲</dt><dd>NT$5,500–7,000</dd><dt>購物等</dt><dd>eSIM／保險／購物／備用 NT$2,700–4,031</dd></dl><div class="notice"><p>高估情境比 NT$36,000 原上限多 NT$1,886，須縮減支出。4.0 原件加總誤差已修正；參考匯率 ¥1＝NT$0.204，非即時換匯報價。</p></div>`) +
    detail('11 間美食候選', `<p>營業時間、價格與訂位未確認。宇治兩家選一間，神戶牛兩家選一間；不為候位犧牲回程。</p>${m.foods.map(([area, name, item]) => `<div class="food"><span class="small">${esc(area)}</span><div><h3>${esc(name)}</h3><p>${esc(item)}</p>${outside(map(name + ' ' + area), '查看地點')}</div></div>`).join('')}`) +
    detail('點燈與選配景點', `<p>舊居留地：公告 2026/10/2–2027/2/28（預定），17:00–22:00。下山順利才短逛。</p><p>TOTTEI：12/26–2/28，日落後至 23:00，免費。只作取消摩耶山時的市區替代；12/31 14:00 後一般遊客不得入園。</p><p>御堂筋：至 12/31，約 17:00–翌日 01:00。17:17 回神戶主案不加拍燈，留下須另查晚班。</p><p>伏見稻荷、平等院、黑門市場已取消；難波八阪神社是山區取消備案，心齋橋與 Harborland 非必達。</p>`) +
    detail('隨身檢查清單', `<p class="small">勾選只儲存在這個瀏覽器，不會上傳。</p>${checks.map((t, i) => `<label class="check"><input type="checkbox" data-check="${i}"><span>${t}</span></label>`).join('')}<button type="button" class="text-btn" id="clear-checks">清除勾選</button><p id="check-storage" class="small" role="status"></p>`) +
    detail('四天穿搭與衣物', `<p>防風防水連帽厚外套 1 件；深藍或灰毛衣 1 件、藍長袖襯衫 1 件；發熱內搭 4 件（含跨年備用）；黑褲與卡其／深灰褲各 1，不穿寬版錐形。</p><p>圍巾、毛帽、手套、暖暖包 4–6 個、折疊傘、厚襪 4 雙、防滑防水鞋 1 雙、SHIRO 白茶香水小瓶。液體與電池容量依承運人規定。</p><ul class="outfit-list"><li>12/29：發熱衣＋毛衣＋厚外套＋黑褲，山頂圍巾手套。</li><li>12/30：發熱衣＋襯衫＋厚外套＋卡其褲。</li><li>12/31：發熱衣＋毛衣＋厚外套＋黑褲，備傘與暖暖包。</li><li>1/1：發熱衣＋襯衫＋厚外套＋卡其褲。</li></ul>`) +
    detail('退稅、證件與攜帶規則', `<p>以下沿用 4.1 的 2026/12/26 查核結果，出發前仍以官方最新規定為準。</p><p>日本退稅：2026/11/1 起先付含稅價，出境海關確認後依店家／平台退款；原則同店同日未稅合計 ¥5,000 以上，購後 90 日內攜出。先備齊全部退稅商品供查驗，再交托運；不保證機場現金退稅。神戶機場設備位置與等候未確認。</p><p>日本一般要求護照涵蓋停留期間，不是一律須 6 個月；另確認航空公司與轉機條件。行動電源最多 2 顆、只放隨身、不托運、不放頭頂行李櫃；機上不使用也不充電。</p><p>台灣一般行李物品免稅額 NT$35,000，超額申報；18 歲以上酒 1.5 公升，20 歲以上捲菸 200 支為免稅額。現鈔超過 NT$100,000、人民幣 20,000 或外幣合計等值 US$10,000 須申報，另有攜帶限額。</p><p>不要帶肉品、新鮮水果；其他植物與蔬菜先查檢疫；電子煙與組件不得攜入。</p>`) +
    detail('緊急聯絡與日文求助', `${[['日本警察', '110', '110', '緊急事件'], ['消防／救護車', '119', '119', '日本境內'], ['駐大阪辦事處急難', '09087944568', '090-8794-4568', '日本境內；辦公 +81-6-6227-8623'], ['星宇航空', '+886227911199', '+886-2-2791-1199', '台灣 08:00–20:00；日本 09:00–21:00'], ['飯店', '+81785702031', '+81-78-570-2031', '相鐵 FRESA INN 神戶三宮']].map(([n, t, l, note]) => `<div class="contact"><div><h3>${n}</h3><p>${note}</p></div><a href="tel:${t}">${l}</a></div>`).join('')}<p>駐大阪辦事處：大阪市北區中之島 2-3-18，17F／19F；星宇另一支客服 +886-3-383-1199。護照遺失先向警方與辦事處求助，再聯絡航空公司和保險。</p><p>パスポートを紛失しました。（護照遺失）<br>警察署に行きたいです。（想去警察署）<br>この住所までお願いします。（請到這個地址）<br>電車は動いていますか？（電車有運行嗎）<br>助けを呼んでください。（請幫我求援）</p>`) +
    detail('資料來源與仍待確認', `<p>沿用 4.1 整合版與 21 組指定日查詢。交通不是即時資料；私人訂單、餐廳營業與訂位、勝尾寺年末專用臨時服務細節、雪況／滿載、機場退稅設備位置未驗證。</p><ul class="source-list">${m.official_sources.map(([label, url]) => `<li>${outside(url, label)}</li>`).join('')}${[['摩耶山公告', 'https://koberope.jp/news/maya/post-6339'], ['阪急巴士年末公告', 'https://www.hankyubus.co.jp/news/2026-2027.html'], ['勝尾寺交通', 'https://katsuo-ji-temple.or.jp/access/index.php'], ['生田神社新年', 'https://ikutajinja.or.jp/newyear']].map(([label, url]) => `<li>${outside(url, label)}</li>`).join('')}</ul>`);

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem('kobe-checks-v1') || '{}');
  } catch {
    saved = {};
    $('#check-storage').textContent = '瀏覽器無法讀取保存資料，本次仍可勾選。';
  }

  document.querySelectorAll('[data-check]').forEach(c => {
    c.checked = !!saved[c.dataset.check];
    c.addEventListener('change', () => {
      saved[c.dataset.check] = c.checked;
      try {
        localStorage.setItem('kobe-checks-v1', JSON.stringify(saved));
      } catch {
        $('#check-storage').textContent = '無法儲存，重新整理後不保留勾選。';
      }
    });
  });

  $('#clear-checks').addEventListener('click', () => {
    saved = {};
    document.querySelectorAll('[data-check]').forEach(c => (c.checked = false));
    try {
      localStorage.removeItem('kobe-checks-v1');
    } catch {
      /* ignore */
    }
    $('#check-storage').textContent = '已清除勾選。';
  });
}

window.addEventListener('hashchange', () => route());
loadShopSaved();
renderShopping();
renderGuide();
route(false);
