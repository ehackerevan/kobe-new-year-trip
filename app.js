'use strict';
const data = window.TRIP_DATA;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const map = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const imgSearch = q => 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(q);
const outside = (url, label, ariaLabel) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"${ariaLabel ? ` aria-label="${esc(ariaLabel)}"` : ''}>${esc(label)} ↗</a>`;
const queries = Object.fromEntries(data.transport_timetable.queries.map(q => [q.id, q]));
const legs = Object.fromEntries(data.transport_timetable.legs.map(l => [l.id, l]));
const soloFoods = data.integrated_supplement.solo_foods || [];
const soloFoodById = Object.fromEntries(soloFoods.map(f => [f.id, f]));

let selected = 0;
let tab = 'schedule';
let mobileView = 'schedule';
let shopFilter = 'all';
let foodFilter = 'all';

const cleanMap = q => map(String(q ?? '').replace(/（[^）]*）/g, '').trim());

function splitToBullets(text) {
  const s = String(text ?? '').trim();
  if (!s) return [];
  const out = [];
  let buf = '';
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '（' || ch === '(') depth++;
    else if ((ch === '）' || ch === ')') && depth > 0) depth--;
    if (depth === 0 && ch === '【' && buf.trim()) {
      out.push(buf.trim());
      buf = ch;
      continue;
    }
    if (depth === 0 && (ch === '。' || ch === '；' || ch === '！')) {
      const piece = (ch === '！' ? buf + ch : buf).trim();
      if (piece) out.push(piece);
      buf = '';
      continue;
    }
    buf += ch;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

function formatBulletHtml(str) {
  const safe = esc(str);
  if (/^【[^】]+】/.test(safe)) {
    return safe.replace(/^【([^】]+)】/, '<strong>【$1】</strong>');
  }
  return safe.replace(/^([^：，、。（）()\d]{2,12}：)/, '<strong>$1</strong>');
}

function renderBullets(input, cls = 'bullet-list') {
  const items = Array.isArray(input) ? input.filter(Boolean) : splitToBullets(input);
  if (!items.length) return '';
  return `<ul class="${cls}">${items.map(it => `<li>${formatBulletHtml(it)}</li>`).join('')}</ul>`;
}

const days = [
  {
    short: '神戶夜景',
    dateLabel: '12 月 29 日（二）',
    title: '神戶 · 摩耶山夜景',
    focus: '15:00 入住放行李 · 15:15 出發（方案 A／B）· 16:57 日落看夜景',
    detail: [
      '抵三宮先寄行李、吃簡餐（有空可先逛 UNIQLO 或神戶阪急香水；時間緊改晚餐後補逛）。',
      '15:00 準時 Check-in 放行李、換穿保暖衣物後輕裝上山。',
      '15:15–15:20 出發二選一：方案 A（JR 灘轉坂巴士，16:25 到山頂）或方案 B（計程車直達纜車站，16:05 到山頂）。',
      '17:50 下山回三宮吃晚餐，接續舊居留地與 TOTTEI PARK 雙夜拍。'
    ],
    main: ['A01', 'A15', 'A16', 'A09', 'A10', 'A11', 'A12', 'A13', 'A14'],
    backup: ['A02', 'A07', 'A08', 'A04', 'A05', 'A06'],
    places: ['摩耶山 掬星台', '摩耶ケーブル駅（摩耶纜車站）', 'ユニクロ 神戸三宮店（UNIQLO 神戶三宮店）', 'NOSE SHOP 神戸阪急（神戶阪急）', '神戶 舊居留地 明石町筋', 'TOTTEI PARK 神戸市中央区新港町2-1', '神戶港 Harborland', '相鉄フレッサイン 神戸三宮（相鐵 FRESA INN 神戶三宮）'],
    notes: '12/29 摩耶山實施年末夜間特別運行（最終下山星の駅／星之站 19:50）。方案 A（JR 灘轉坂巴士，約 ¥370）與下山皆搭「坂巴士」（¥230）：不可嗶 Suica／ICOCA！前門上車先付，用 Apple Pay／Google Pay／實體感應信用卡，或直接投 ¥230 零錢。方案 B（飯店搭計程車直達摩耶纜車站，約 12–15 分、¥1,600–2,000）可早 20 分上山。若改搭三宮市營 18 系統（¥230）則為後門上車免刷、前門下車嗶 Suica／ICOCA。',
    groups: [
      {
        label: '出發、抵達神戶與 15:00 入住',
        items: [
          ['07:00 台灣', '抵達台中國際機場報到', '航廈與櫃檯以機票公告為準。'],
          ['09:00 台灣 → 12:30 日本', 'JX306 台中 → 神戶', '飛行時間 2 小時 30 分。'],
          ['12:30–14:25', '入境領行李 → 搭車至三宮先寄放行李', '抵 T2 後步行 5–6 分至「神戶空港站」，搭 Port Liner（港灣人工島線）往三宮（約 18 分、¥340），再步行 3–5 分至飯店寄放行李。', '機場免費聯絡巴士：T2 ⇄ T1 連通道可免費搭乘（約 2–3 分，直接上車免刷卡）。若 Port Liner 停駛，T2 外改搭神姬巴士往三宮（¥340、可嗶 Suica／ICOCA）。', null, null, ['A01'], [['神戶空港站', '神戸空港駅'], ['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮']]],
          ['14:25–15:00', '外帶簡餐、UNIQLO 神戶三宮店採買（選配 NOSE SHOP）', '趁入住前空檔外帶麵包墊胃，並順路至三宮センター街（三宮中心街）「UNIQLO 神戸三宮店」（11:00–21:00，兵庫最大 5 層樓、滿 ¥5,000 可免稅；若要當場穿保暖衣物請勿辦免稅），15:00 連戰利品一起帶回房間放！時間充裕亦可順買神戶阪急 NOSE SHOP。', '', { title: 'Tabelog 一人外帶簡餐（兼隔日早餐）', ids: ['kobe-comme-chinois', 'kobe-isuzu'] }, null, null, [['UNIQLO 神戶三宮店', 'ユニクロ 神戸三宮店'], ['NOSE SHOP 神戶阪急', 'NOSE SHOP 神戸阪急']]],
          ['15:00–15:15', '飯店 Check-in 放行李、換保暖衣物', '15:00 準時入住相鐵 FRESA INN 神戶三宮，放下大行李與 UNIQLO 戰利品，換穿發熱衣、厚外套、圍巾與手套，輕裝上山。', '', null, null, null, [['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮']]]
        ]
      },
      {
        label: '摩耶山夜景（16:57 日落 · 方案 A／B 二選一）',
        items: [
          ['15:15–16:25', '前往摩耶纜車站接兩段纜車上山（方案 A／B）', '【方案 A｜JR 灘轉坂巴士・¥370】15:20 出門走至 JR 三ノ宮（三宮）→灘（2 分、¥140），轉 15:40 坂巴士（11 分、¥230）抵摩耶ケーブル下（摩耶纜車下站），接 16:00 纜車＋16:20 空中纜車，16:25 抵山頂。【方案 B｜計程車直達・¥1,600–2,000】15:15 飯店門口搭計程車直達摩耶纜車站（約 12–15 分），接 15:40 纜車＋16:00 空中纜車，16:05 抵山頂。', '方案 A 搭乘「坂巴士」（みなと観光バス／港灣觀光巴士 51 系統，¥230）：不支援 Suica／ICOCA！前門上車先付，用 Apple Pay／Google Pay（綁信用卡）、實體感應信用卡或直接投 ¥230 零錢（12/29 實際班次請依現場／NAVITIME 公告為準）。12/29 摩耶山夜間特別運行，最終下山星の駅（星之站）延長至 19:50。', null, null, ['A15', 'A16'], [['摩耶纜車站（摩耶ケーブル駅）', '摩耶ケーブル駅']]],
          ['16:05–17:30', '掬星台夕陽、藍調與百萬夜景', '16:57 日落；不論選方案 A（16:25 到）或方案 B（16:05 到）皆可一次拍齊黃昏、藍調與百萬夜景；強風停駛則改市區行程。', '', null, null, null, [['摩耶山 掬星台', '摩耶山 掬星台']]],
          ['17:30–18:55', '排隊搭纜車與坂巴士下山回三宮', '目標 17:50 空中纜車 → 18:00 纜車 → 18:15 坂巴士 → 18:39 JR（順利 18:41 到三宮，預留至 18:55）。', '下山「坂巴士」（みなと観光バス／港灣觀光巴士，¥230）：不支援 Suica／ICOCA！採前門上車先付費，像在台灣超商結帳一樣用 Apple Pay／Google Pay（綁信用卡）或實體感應信用卡嗶司機旁機台，或直接投 ¥230 零錢，到 JR 灘站直接下車。', null, null, ['A13', 'A14']]
        ]
      },
      {
        label: '晚餐與神戶雙夜拍景點',
        items: [
          ['18:55–19:45', '三宮晚餐（兼補逛 UNIQLO／買隔日早餐）', '飯後先在超商或五十鈴麵包店（Isuzu Bakery）買明天清晨早餐與飲水；若下午尚未逛完 UNIQLO 神戶三宮店（開到 21:00，位於往舊居留地順路上）或神戶阪急 NOSE SHOP（開到 20:00），可趁晚間補買（記得帶護照正本辦免稅）。', '', { title: 'Tabelog 一人晚餐前 2 名（12/29 週二營業）', ids: ['kobe-ippei', 'kobe-marutaka'] }, null, null, [['UNIQLO 神戶三宮店', 'ユニクロ 神戸三宮店'], ['五十鈴麵包店 生田路店', 'イスズベーカリー 生田ロード店 神戸']]],
          ['19:45–20:15', '舊居留地イルミネーション（點燈・明石町筋）', '三宮步行約 8 分抵達；17:00–22:00 歐風建築配樹燈，20:00 後人少好拍。', '', { title: '順路一人熱食點心', ids: ['kobe-ikkanro'] }, {
            title: '動漫聖地對照（Fate 系列）',
            spots: [
              { work: 'Fate/stay night [UBW]・Fate/Zero', spot: '舊居留地・明石町筋（冬木市新都歐風街景氛圍）', scene: '冬木市原型為神戶；若 12/31 走北野異人館雨備，風見雞館與魚鱗之家分別為遠坂邸、間桐邸原型。', imgQuery: 'Fate 聖地巡礼 神戸 旧居留地 北野異人館 比較', mapQuery: '神戶 舊居留地 明石町筋' }
            ]
          }, null, [['舊居留地 明石町筋', '神戸 旧居留地 明石町筋'], ['大丸神戶店', '大丸神戸店']]],
          ['20:15–20:30', '步行前往 TOTTEI PARK', '從舊居留地一路往海邊新港町 2-1 走，預留 12–15 分鐘移動。', '', null, null, null, [['TOTTEI PARK', 'TOTTEI PARK 神戸市中央区新港町2-1']]],
          ['20:30–21:00', 'TOTTEI PARK イルミナイト（夜間點燈）- JEWEL GLOW -（最推薦）', '免費入場（日沒～23:00），主打「緑の丘（綠之丘）」階梯燈海與神戶港夜景；12/31 14:00 後管制，今晚拍最順。', '', null, {
            title: '動漫聖地對照（Fate 系列）',
            spots: [
              { work: 'Fate/stay night・Fate/Zero', spot: '神戶大橋（冬木大橋原型）', scene: '港邊即可遠眺紅色雙層拱橋，搭 Port Liner 進三宮時也會直接從橋上經過。', imgQuery: 'Fate 神戸大橋 冬木大橋 アニメ 比較', mapQuery: '神戸大橋' }
            ]
          }, null, [['TOTTEI PARK', 'TOTTEI PARK 神戸市中央区新港町2-1']]],
          ['21:00–21:25', '返回飯店直接休息', '已於 15:00 完成入住，回房直接洗漱休息確保 21:30 前就緒（若下山延誤至 19:30，舊居留地與 TOTTEI 二選一，優先 TOTTEI）。', '回飯店交通：步行約 20–23 分；累了建議搭計程車約 5 分，或於「アリーナ前（體育館前）」搭 Port Loop 巴士往「三宮駅前（三宮站前）」（約 10 分、¥230，後門上、前門下車嗶 Suica／ICOCA；晚間末班參考約 21:07）。', null, null, null, [['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮']]]
        ]
      }
    ],
    backups: [
      ['15:00 入住排隊延遲，趕不上 15:40 坂巴士', [
        '直接改採方案 B 在飯店門口搭計程車直達摩耶纜車站（約 12–15 分、¥1,600–2,000），最省時。',
        '若搭公車則改搭 16:00 坂巴士（16:11 到）或 16:00 三宮 18 系統（16:29 到）接 16:40／17:00 纜車上山，雖錯過 16:57 日落瞬間仍可賞藍調與夜景（12/29 最終下山 19:50）。',
        '若 16:00 仍未離開三宮且不想太晚回房，直接改逛神戶市區備案。'
      ]],
      ['強風或纜車停駛，改逛神戶市區', [
        '北野異人館街區（西村珈琲本店歇腳）→ 三宮明石燒 たちばな（橘明石燒）→ 南京町（老祥記）→ 舊居留地點燈 → 神戶港 Harborland 夜景。',
        '也可把港邊改為 TOTTEI PARK JEWEL GLOW 拍燈海，最晚 20:30 離園、21:15 回房。',
        '風雨過大則略過港邊提早回飯店。'
      ]],
      ['下山排隊延遲', [
        '不硬追 5 分鐘轉乘，直接搭現場下一班。',
        '取消舊居留地散步，優先吃晚餐（丸高中華そば／丸高中華拉麵營業至凌晨）、買隔日早餐與回飯店。'
      ]]
    ],
    foodBackups: [
      {
        title: '三宮晚餐備案（主選客滿或想快速完食）',
        note: '皆位於三宮步行 3–5 分圈內、適合一人用餐。',
        ids: ['kobe-akaman', 'kobe-yoshibei', 'kobe-honjoken']
      },
      {
        title: '神戶市區備案小吃（若摩耶山停駛改逛市區）',
        note: '串聯北野、三宮地下街與南京町的一人點心與喫茶選擇。',
        ids: ['kobe-roshoki', 'kobe-tachibana', 'kobe-nishimura']
      }
    ]
  },
  {
    short: '京都宇治',
    dateLabel: '12 月 30 日（三）',
    title: '清水寺 · 宇治 · 神戶牛',
    focus: '15:07 JR 宇治回神戶（16:37 到三宮）· 19:30 モーリヤ凛',
    detail: [
      '宇治雙抹茶與伴手禮已完成，提前搭 15:07 JR 宇治返程',
      '15:07 宇治 → 15:25 京都 → 15:45（或 15:30）新快速 → 16:37（或 16:22）抵三宮',
      '16:40–19:15 逛神戶阪急 NOSE SHOP＋回飯店放伴手禮充電休息',
      '19:30 已預約 モーリヤ凛（Mouriya Lin）神戶牛晚餐'
    ],
    main: ['B05', 'B06', 'B07', 'B11', 'B12', 'B13', 'B14'],
    backup: ['B08', 'B09', 'B10'],
    places: ['清水寺 京都', '伊藤久右衛門 宇治本店', '平等院 宇治', '辻利兵衛本店 宇治本店（茶寮）', '通圓 宇治本店', '三星園 上林三入本店', '中村藤吉本店 宇治本店', 'JR 宇治駅（JR 宇治站）', 'モーリヤ凛（Mouriya Lin）神戸市中央区北長狭通1-9-8'],
    notes: '14:50 已前往 JR 宇治站（⚠️ 非京阪宇治站），搭 15:07 みやこ路快速 → 京都轉 15:30／15:45 新快速回三宮（16:22／16:37 到）。19:30 已訂妥「モーリヤ凛（Mouriya Lin）」（遲到超過 15 分將視同取消，電話 078-325-5182）。',
    groups: [
      {
        label: '清晨出發與清水寺',
        items: [
          ['05:15–05:35', '房內吃早餐、整理隨身物品', '吃前晚買好的餐點，本日不吃飯店早餐。', '', null, null, null, [['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮']]],
          ['05:45–08:35', '三ノ宮（三宮）→ 京都 → 東福寺 → 清水五条', '06:00 前到 JR 三ノ宮月台；12/30 JR 走平日班表（準時搭 06:09），京阪電車改假日班表（07:52 班次可能差 1–5 分，進站看即時看板即可）；抵清水五条後步行上山約 25–30 分抵寺前。', '', null, null, ['B05', 'B06', 'B07']],
          ['08:35–09:35', '清水寺參拜', '預留約 1 小時參拜與拍照。', '', null, {
            title: '動漫聖地對照（名偵探柯南）',
            spots: [
              { work: '名偵探柯南《紅之校外旅行》', spot: '清水舞台', scene: '工藤新一與毛利蘭世紀之吻的經典名場面就在清水舞台拍攝。', imgQuery: '名探偵コナン 紅の修学旅行 清水寺 清水の舞台 比較', mapQuery: '清水寺 清水の舞台' }
            ]
          }, null, [['清水寺', '清水寺 京都']]],
          ['09:35–11:00', '產寧坂、二年坂、八坂之塔散步', '已於藤菜美享用抹茶並提早前往宇治。', '', { title: 'Tabelog 清水坂～八坂之塔前 2 名（週三上午營業）', ids: ['kyoto-arabica', 'kyoto-fujinami'] }, {
            title: '動漫聖地對照（名偵探柯南）',
            spots: [
              { work: '名偵探柯南《迷宮的十字路》', spot: '產寧坂・二年坂・八坂之塔', scene: '服部平次、和葉與柯南在京都老街散步的經典畫面。', imgQuery: '名探偵コナン 迷宮の十字路 産寧坂 二年坂 八坂の塔 聖地', mapQuery: '八坂の塔 産寧坂' }
            ]
          }, null, [['產寧坂（三年坂）', '産寧坂 京都'], ['二年坂', '二寧坂 京都'], ['八坂之塔（法觀寺）', '法観寺 八坂の塔 京都']]]
        ]
      },
      {
        label: '宇治抹茶午後（已完成）',
        items: [
          ['11:55–13:05', '伊藤久右衛門 宇治本店（午餐＋抹茶聖代＋買禮盒）', '先進去抽茶房號碼牌，享用抹茶午餐／特選貪心聖代，並順手在賣店買齊常溫伴手禮。若候位過久可改吃「備案」分頁的しゅばく（酒蕎）手打蕎麥麵。', '', { title: '宇治抹茶甜點第 1 站（12/30 週三營業）', ids: ['uji-itohkyuemon'] }, null, null, [['伊藤久右衛門 宇治本店', '伊藤久右衛門 宇治本店']]],
          ['13:05–14:20', '宇治橋散步 → 平等院表參道掃貨（選配逛平等院）', '順向不折返走法（全平路）：過宇治橋 → 橋頭通圓 → 平等院表參道（三星園；若有興趣可順路入平等院參觀 30–40 分、¥700，不想走太多就略過）→ 中村藤吉本店賣店買常溫伴手禮（7 項常溫伴手禮見下方「購物清單」）。', '', { title: '往 JR 宇治站順路茶屋＆伴手禮賣店', ids: ['uji-tsuen', 'uji-nakamura'] }, {
            title: '動漫聖地對照（吹響吧！上低音號）',
            spots: [
              { work: '吹響吧！上低音號（響け！ユーフォニアム）', spot: '宇治橋', scene: '久美子放學狂奔、與麗奈對話的最經典名場面（過橋買伴手禮必經）。', imgQuery: '響けユーフォニアム 宇治橋 聖地 比較', mapQuery: '宇治橋 京都' },
              { work: '吹響吧！上低音號（響け！ユーフォニアム）', spot: '久美子ベンチ（久美子長椅・井川用水機場前）', scene: '久美子最常坐著吹風聊天的河畔長椅，從宇治橋步行約 5 分鐘。', imgQuery: '響けユーフォニアム 久美子ベンチ アニメ 比較', mapQuery: '久美子ベンチ 宇治' },
              { work: '吹響吧！上低音號（響け！ユーフォニアム）', spot: '朝霧橋・JR 宇治站前茶壺郵筒', scene: '平等院對岸的朝霧橋與回程 JR 宇治站前的茶壺造型郵筒皆為劇中常客。', imgQuery: '響けユーフォニアム 朝霧橋 JR宇治駅 茶壺ポスト 比較', mapQuery: '朝霧橋 宇治' }
            ]
          }, null, [['宇治橋', '宇治橋 京都'], ['通圓 宇治本店', '通圓 宇治本店'], ['三星園 上林三入本店', '三星園 上林三入本店 宇治'], ['平等院（選配）', '平等院 宇治'], ['中村藤吉本店', '中村藤吉本店 宇治']]],
          ['14:20–14:50', '辻利兵衛本店（茶寮）濃茶聖代〈宇治之譽〉', '距 JR 宇治站步行僅 5 分鐘，享用濃茶聖代後步行前往 JR 宇治站。', '', { title: '宇治抹茶甜點第 2 站（12/30 週三營業）', ids: ['uji-tsujirihei'] }, null, null, [['辻利兵衛本店（茶寮）', '辻利兵衛本店 宇治']]]
        ]
      },
      {
        label: '返回神戶、香氛採買與神戶牛（即時更新）',
        items: [
          ['14:50–15:05', '步行至 JR 宇治站候車', '確認前往「JR 宇治站」（⚠️ 非京阪宇治站），直接刷 Suica／ICOCA 進站搭 15:07 列車。', '', null, null, null, [['JR 宇治站（勿走錯到京阪宇治站）', 'JR 宇治駅']]],
          ['15:07–16:37', 'JR 宇治 → 京都 → 三ノ宮（三宮）', '12/30 JR 走平日班表；京都站往大阪／三ノ宮新快速通常在 5 號月台（每 15 分一班）。趕得上可接 15:30 新快速（16:22 到三宮），慢慢走就搭 15:45（16:37 到三宮）。', '', null, null, [
            { dep: '15:07', arr: '15:25', from: '宇治（JR 奈良線）', to: '京都', line: 'JR 奈良線 みやこ路快速 往京都（18 分）', badge: '第 1 段' },
            { dep: '15:45', arr: '16:37', from: '京都', to: '三ノ宮（三宮）', line: 'JR 京都・神戶線新快速 往姬路（趕得上可搭 15:30 → 16:22）', badge: '第 2 段' },
            { dep: '15:10', arr: '15:32', from: '宇治（JR 奈良線）', to: '京都', line: 'JR 奈良線 普通 往京都（一樣輕鬆接 15:45 新快速 16:37 抵三宮）', badge: '備班' }
          ]],
          ['16:40–19:15', '買神戶阪急 NOSE SHOP 香水、回飯店放東西休息', '三宮站旁神戶阪急新館 2F（NOSE SHOP，開到 20:00）可買 Essential Parfums 與 BDK；買完走 5 分回飯店放宇治伴手禮、充電歇腳，19:15 再從容出門吃神戶牛。', '', null, null, null, [['NOSE SHOP 神戶阪急新館 2F', 'NOSE SHOP 神戸阪急'], ['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮']]],
          ['19:30–20:45', '神戶牛晚餐（✅ 已預約 モーリヤ凛 / Mouriya Lin）', '【預約確認】12/30 19:30・1 名・神戶牛後臀肉牛排套裝 A（150g・附開胃菜與烤蔬菜・¥9,850 現場付款，可刷卡）。【地點】北長狭通 1-9-8 クイーンズコーストビル（Queen\'s Coast Building）2F（全吧台位，電話 078-325-5182）。【提醒】遲到超過 15 分未聯絡將視同取消；用餐限時 1 小時 50 分；確認頁 https://tblc.hk/rFNKP3U。', '', { title: 'Tabelog 單人友善神戶牛參考', ids: ['kobe-mouriya', 'kobe-steakland'] }, null, null, [['モーリヤ凛（Mouriya Lin）', 'モーリヤ凛 神戸市中央区北長狭通1-9-8']]]
        ]
      }
    ],
    backups: [
      ['錯過 06:09 列車', [
        '改搭較晚班次組合：07:20 三ノ宮（三宮）→ 08:14 京都 → 08:23 東福寺 → 08:43 清水五条。',
        '約 09:20 到寺前，縮短老街停留至 11:00，仍搭 11:45 前往宇治。'
      ]],
      ['宇治候位太久', [
        '若 14:00 仍需久候，改吃しゅばく（酒蕎／Tabelog 3.67 手打蕎麥）或直接前往排隊較少的辻利兵衛本店茶寮。',
        '15:15 準時收尾，16:00 起往 JR 宇治站移動。'
      ]],
      ['錯過 16:37 回程列車', [
        '立即查詢下一班往京都與三ノ宮（三宮）列車，縮短飯店休息時間。',
        '已預約 19:30 モーリヤ凛（Mouriya Lin），若可能晚於 19:45 務必先致電 078-325-5182 告知。'
      ]]
    ],
    foodBackups: [
      {
        title: '宇治午餐鹹食備案（候位過久時）',
        note: '宇治川東岸高分一人手打蕎麥名店。',
        ids: ['uji-shubaku']
      },
      {
        title: '清水坂～產寧坂散步小吃備案',
        note: '週三上午 10:00 營業；想多吃泡芙或熱呼呼鹹食點心可順路加點。',
        ids: ['kyoto-kyoami', 'kyoto-yubacheese']
      },
      {
        title: '神戶牛晚餐備案（線上單人預約／燒肉／元祖老店）',
        note: '若 Mouriya 與 Steak Land 訂位客滿，或想改吃神戶牛燒肉時的替代選擇。',
        ids: ['kobe-toramatsu', 'kobe-yazawa-yakiniku', 'kobe-misono']
      }
    ]
  },
  {
    short: '勝尾寺大阪',
    dateLabel: '12 月 31 日（四）',
    title: '勝尾寺 · 大阪採買 · 跨年',
    focus: '09:00 上山 · 12:00 下山 · 15:30 梅田採買（香水＋嚕嚕米）· 17:00 御堂筋點燈',
    detail: [
      '天氣預報（12/30 晚最新）：上午勝尾寺陰天 0 mm 乾爽（山區體感 2–6°C）；12–13 點起轉小雨、傍晚弱雨、23 點起雨停，務必帶摺疊傘',
      '上午搭 09:00 巴士上勝尾寺祈願，12:00 下山回大阪（12/31 達摩集章活動暫停；若大雨見「備案」分頁）',
      '午後難波／心齋橋順買：Bic Camera 難波店（12/31 10:00–19:00，芝麻明 EX）→ 心齋橋 PARCO（10:00–18:00，BAUM）',
      '15:30 梅田採買：LUCUA 1100（10:30–18:00，2F KALDI ほりにし香料粉＋9F J-Scent）、LUCUA 8F（MOOMIN SHOP）與阪急梅田 3F 香水（10:00–18:00）；17:00 拍御堂筋點燈再搭 JR 回三宮'
    ],
    main: ['C01', 'C02', 'C05', 'C07', 'C10'],
    backup: ['C03', 'C04', 'C06', 'C08', 'C11', 'C12', 'C13', 'C14'],
    places: ['勝尾寺', '日本橋 大阪', 'ビックカメラ なんば店（Bic Camera 難波店）', 'BAUM 心斎橋PARCO（心齋橋 PARCO）', 'カルディ ルクアイーレ（KALDI LUCUA 1100 2F）', '梅田 蔦屋書店 LUCUA 1100', 'MOOMIN SHOP ルクア大阪（嚕嚕米專賣店 大阪／LUCUA 8F）', '阪急うめだ本店（阪急梅田本店）3F Fragrance Selection', '石井スポーツ リンクス梅田（石井運動用品 LINKS 梅田 6F）', '御堂筋 大阪', '生田神社'],
    notes: '12/31 JR／地鐵／阪急巴士皆走土休日ダイヤ（假日時刻表）。箕面萱野站 8 號乘車處搭阪急巴士 30 系統（成人單程 ¥800，全面無現金，白天照常運行；免費正月專用巴士為 21:30 起跨年用）：Suica／ICOCA（實體或 iPhone Apple Pay）請先在車站加值足額（來回至少 ¥1,600）；若用信用卡須在 8 號站牌找工作人員買專用券。傍晚從梅田返神戶時，JR 大阪 → 三ノ宮（三宮）新快速每 15 分一班（17:30／17:45／18:00，約 21 分、¥420）。',
    groups: [
      {
        label: '上午勝尾寺祈願',
        items: [
          ['06:30–07:00', '飯店早餐', '補足體力再出發；今天山區體感 2–6°C 且午後轉雨，出門穿防風外套並帶摺疊傘。', '', null, null, null, [['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮']]],
          ['07:05–08:40', '三ノ宮（三宮）→ 大阪／梅田 → 箕面萱野', '依序搭下方 2 班車（梅田往箕面萱野假日直通車有 07:53／07:59／08:05，⚠️ 避開 07:56／08:02 只到新大阪的列車），抵箕面萱野站後往 1 樓巴士總站「8 號乘車處」排隊。', '', null, null, ['C01', 'C02']],
          ['08:40–09:25', '排隊搭 09:00 巴士上山', '主選 09:00（09:22 抵勝尾寺）；沒搭上改搭備班 09:20（09:42 到）。', '阪急巴士 30 系統（單程 ¥800，全面無現金）：車上不收現金、無法儲值！請先在車站存夠 Suica／ICOCA（實體或 iPhone Apple Pay，來回至少 ¥1,600）依現場引導嗶卡；若用信用卡，須先在 8 號乘車處找工作人員刷卡買專用乘車券再上車。', null, null, ['C05', { id: 'C06', badge: '備班' }]],
          ['09:30–11:15', '勝尾寺參觀', '12/31 白天 08:00–17:00 正常開放（入山料 ¥500；富久笹・吉兆品 12/31 起開始授與；⚠️ 達摩六站集章スタンプラリー 12/31–1/5 休止）。上午預報陰天 0 mm 乾爽；若 10:00 仍未搭上山巴士直接改大阪備案。', '', null, null, null, [['勝尾寺', '勝尾寺 大阪府箕面市']]],
          ['11:15–12:21', '排隊搭 12:00 巴士下山', '主選 12:00（12:21 回箕面萱野）；備班 12:30（12:51 到）。預報 13:00 起才飄小雨，12:00 下山剛好完美避雨。', '下山搭車提醒：認明 30 系統直行車（勿誤搭 12:10 的 29 系統）；同樣僅收已儲值 Suica／ICOCA 或專用乘車券，不收現金。', null, null, ['C07', { id: 'C08', badge: '備班' }]]
        ]
      },
      {
        label: '午後難波、日本橋與心齋橋',
        items: [
          ['12:35–13:20', '箕面萱野 → 地鐵難波站', '直通車免換車，主選 12:35（13:09 抵難波）；若搭 12:30 下山改搭備班 13:07。', '', null, null, ['C10', { id: 'C11', badge: '備班' }]],
          ['13:20–14:05', '難波午餐', '先用餐補充體力再逛街；12/31 大晦日（除夕）獨立名店易售完或休假，若丈六／千とせ本店撲空，可先看 NGK 1F 千とせ べっかん（別館）或直接吃已確認營業的「道頓堀 今井 本店（11:30–21:00 L.O.）」。', '', { title: 'Tabelog 難波一人午餐前 2 名（12/31 穩開備案：道頓堀今井）', ids: ['osaka-joroku', 'osaka-chitose'] }, null, null, [['難波站周邊', '大阪メトロ なんば駅']]],
          ['14:05–14:40', '日本橋電電街／オタロード（宅男路動漫街）＋ Bic Camera 難波店採買', '跨年日店家可能提早打烊，精簡逛重點；順路進「ビックカメラ なんば店（Bic Camera 難波店，12/31 確認 10:00–19:00）」藥妝保健區找「サントリー セサミンEX オリザプラス（三得利 芝麻明EX 90粒，⚠️ 認明 EX＋オリザプラス，勿買成セサミンE）」。❌ KALDI 難波丸井店 12/31 公休，免繞過去，ほりにし香料粉留待 15:30 梅田買。', '', null, null, null, [['Bic Camera 難波店（芝麻明EX・開至19:00）', 'ビックカメラ なんば店'], ['日本橋電電街', '日本橋 でんでんタウン 大阪'], ['オタロード（宅男路）', '日本橋 オタロード 大阪']]],
          ['14:40–15:15', '法善寺橫丁 → 道頓堀 → 心齋橋 PARCO', '由南往北一路逛不折返；順路在心齋橋 PARCO（12/31 確認 10:00–18:00，1/1–1/2 休館）買 BAUM，若 Bic Camera 缺芝麻明 EX 可順看沿途「ツルハドラッグ（鶴羽藥妝）心齋橋」；逛完即在御堂筋線心齋橋站旁。', '', { title: '沿線 Tabelog 一人小吃前 2 名（わなか 12/31 至 19:00）', ids: ['osaka-meoto', 'osaka-wanaka'] }, {
            title: '動漫＆遊戲聖地對照（人中之龍・柯南）',
            spots: [
              { work: '人中之龍（龍が如く）系列', spot: '法善寺橫丁 → 道頓堀（蒼天堀 1:1 還原）', scene: '遊戲中的蒼天堀與水掛不動尊小巷正是這條散步路線。', imgQuery: '龍が如く 蒼天堀 道頓堀 法善寺横丁 比較', mapQuery: '法善寺横丁 大阪' },
              { work: '名偵探柯南', spot: '道頓堀・戎橋（固力果看板）', scene: '服部平次大阪主場必出現的經典地標。', imgQuery: '名探偵コナン 道頓堀 戎橋 服部平次 聖地', mapQuery: '道頓堀 戎橋' }
            ]
          }, null, [['法善寺橫丁', '法善寺横丁 大阪'], ['道頓堀 戎橋', '道頓堀 戎橋 大阪'], ['鶴羽藥妝 心齋橋（芝麻明EX備案）', 'ツルハドラッグ 心斎橋'], ['心齋橋 PARCO（BAUM・開至18:00）', '心斎橋PARCO 大阪']]]
        ]
      },
      {
        label: '梅田香氛＆嚕嚕米＆香料採買、御堂筋點燈與跨年',
        items: [
          ['15:15–15:30', '地鐵御堂筋線：心齋橋 → 梅田', '北行車程僅 6–8 分，車站直結 LUCUA 1100，留足進站與轉走時間。', '', null, null, [{ dep: '15:15', arr: '15:23', from: '心齋橋', to: '梅田', line: 'Osaka Metro 御堂筋線 往江坂／箕面萱野（約 3–5 分一班）' }]],
          ['15:30–17:00', '梅田採買：5 瓶香水 ＋ MOOMIN SHOP ＋ ほりにし香料粉（12/31 百貨 18:00 打烊）', '預留 90 分鐘同棟順路採買（建議 16:40 前結完帳辦退稅，避開跨年櫃檯排隊）：① LUCUA 1100 2F「KALDI カルディ（12/31 確認 10:30–18:00）」買「アウトドアスパイス ほりにし（Horinishi 萬用香料粉 100g・白標原味，玻璃瓶請托運）」（若缺貨可去對面 LINKS 梅田 6F「石井スポーツ」，12/31 開至 19:00）；② 同棟 9F 梅田蔦屋書店買 J-Scent（柚子、焙茶）；③ 走連通道 2 分到隔壁 LUCUA 8F「MOOMIN SHOP OSAKA（嚕嚕米專賣店，10:30–18:00）」；④ 走 5 分到阪急梅田 3F Fragrance Selection（12/31 確認 10:00–18:00，同層亦有 BYREDO）買其餘 3 款香水並掃 QR Code 登錄退稅（1/1–1/2 休館，務必今天買完）。', '', null, null, null, [['KALDI（LUCUA 1100 2F・開至18:00）', 'カルディ ルクアイーレ'], ['石井スポーツ（LINKS 梅田 6F・開至19:00）', '石井スポーツ リンクス梅田'], ['梅田蔦屋書店（LUCUA 1100 9F・開至18:00）', '梅田 蔦屋書店 LUCUA 1100'], ['MOOMIN SHOP OSAKA（LUCUA 8F・開至18:00）', 'MOOMIN SHOP ルクア大阪'], ['阪急梅田本店 3F（開至18:00）', '阪急うめだ本店 大阪']]],
          ['17:00–17:30', '御堂筋イルミネーション（點燈）2026（藍調黃金時段）', '12/31 最後一晚 17:00 準時亮燈（至 25:00）。預報傍晚有弱雨（1–2 mm/h），撐傘快拍 10–15 分即可；若雨勢不舒服可提前搭 17:30 JR 新快速回三宮。', '', null, null, null, [['御堂筋點燈（梅田南側）', '御堂筋 梅田 阪神前交差点']]],
          ['17:30–18:15', 'JR 大阪站搭新快速直回三ノ宮（三宮）', '預留 15 分走回 JR 大阪站（往姬路／網干方向，每 15 分一班：17:30／17:45／18:00），21 分直達三ノ宮（三宮，¥420）。', '', null, null, [{ dep: '17:45', arr: '18:06', from: 'JR 大阪', to: 'JR 三ノ宮（三宮）', line: 'JR 神戶線新快速 往姬路／網干方向（17:30／17:45／18:00）' }]],
          ['18:15–22:30', '三宮晚餐、整理與休息', '仍有逾 4 小時休息空檔；跨年夜獨立店與三宮中心廣場易提早收攤，若前 2 名未開直接轉飯店步行 3 分的保底「第一旭 三宮本店（歷年 12/31 營業至 02:00）」。', '', { title: 'Tabelog 三宮跨年夜一人晚餐前 2 名（沒開直轉備案：第一旭）', ids: ['kobe-saba', 'kobe-yazawa-ramen'] }, null, null, [['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮']]],
          ['22:45–01:00', '生田神社跨年初詣（新年參拜・選配）', '官方令和九年公告：1/1 00:00 準時開門，全天單向管制「正面第二鳥居進、西門出」（御守 00:00–20:40、屋台 23:00 起開在生田新道；⚠️ 境內全面禁飲食、生田之森水占卜深夜無開放）。預報 23:00 起雨停轉陰；最晚 00:40 離開、01:00 前回房。', '', null, null, null, [['生田神社', '生田神社 神戸']]]
        ]
      }
    ],
    backups: [
      ['沒搭上 09:00 上山或 12:00 下山巴士', [
        '上山備班 09:20→09:42；下山備班 12:30→12:51（勿搭錯 12:10 的 29 系統）。',
        '若搭 12:30 下山，接 13:07 地鐵到難波，縮減日本橋時間，仍於 16:00 前抵梅田採買（百貨 18:00 打烊）。'
      ]],
      ['下雨太大、山區停駛或 10:00 仍未上車（勝尾寺雨備替代）', [
        '【全室內首選｜大阪海遊館（12/31 08:30–20:30 照常營業）】飯店吃早餐後 08:15 從三宮搭阪神／JR 經弁天町轉地鐵中央線至「大阪港站」（約 50 分），09:15–11:30 逛海遊館（建議先在官網買 15 分鐘指定入場電子票）→ 12:00 搭地鐵回難波吃午餐，無縫銜接下午日本橋、心齋橋與 15:30 梅田採買。',
        '【人文洋館｜神戶北野異人館街（12/31 無休照常營業）】萌黃之館（09:00–17:00）與うろこの家（魚鱗之家）洋館群（10:00–17:00）皆正常開放，從三宮飯店步行約 15 分即達（館間短程撐傘步行 2–5 分、館內全室內），中午回三宮用餐後搭阪急／JR 約 30 分直達梅田。',
        '【世界遺產名城｜姬路城 ＋ 好古園（12/29–30 休、12/31 恢復開城）】09:00 開城（16:00 最後入城）。從 JR 三ノ宮（三宮）搭「新快速」40 分直達姬路，大天守內部全室內（木梯須脫鞋提鞋袋，建議穿厚襪），逛完搭「新快速」60 分直達大阪／梅田銜接 15:30 採買。',
        '【寺社巡禮｜大阪天滿宮／四天王寺／住吉大社／難波八阪神社】12/31 寺社皆正常開放、大晦日（除夕）氛圍濃厚。最推「大阪天滿宮 ＋ 全室內有頂棚的天神橋筋商店街」遮雨吃午餐再搭地鐵 1 站回梅田；亦可選四天王寺（中心伽藍有迴廊遮雨）、住吉大社，或在難波午餐前順走 6 分快拍難波八阪神社（獅子殿）。',
        '避雷：大阪城天守閣、大阪歷史博物館、大阪生活今昔館、萬博紀念公園太陽之塔 12/31 皆休館；切勿徒步走勝尾寺山路追車。'
      ]],
      ['不想去梅田，想從難波直接回神戶', [
        '可在難波西口拍完 17:00 御堂筋點燈，改搭 17:35–18:00 的阪神快速急行直通神戶三宮；若不拍點燈則可搭 17:17 阪神直通車（17:58 到三宮）。'
      ]],
      ['深夜跨年與元旦清晨擇一', [
        '若跨年夜已外出，元旦早上就好好睡覺，不再跑清晨參拜。'
      ]]
    ],
    foodBackups: [
      {
        title: '難波午餐備案（12/31 主選售完或排隊過長時）',
        note: '大晦日（除夕）熱呼呼烏龍麵與經典浪花洋食備案。',
        ids: ['osaka-imai', 'osaka-jyutei']
      },
      {
        title: '道頓堀～心齋橋小吃＆大阪燒備案',
        note: '若時間充裕想吃百名店大阪燒，或戎橋筋順手外帶熱豬肉包。',
        ids: ['osaka-ajinoya', 'osaka-551', 'osaka-chibo']
      },
      {
        title: '三宮跨年夜晚餐保底備案（獨立店休館時）',
        note: 'JR 三宮東口與地下街的高翻桌率保底選項，距飯店步行 3–5 分。',
        ids: ['kobe-daiichiasahi', 'kobe-honjoken']
      }
    ]
  },
  {
    short: '元旦返台',
    dateLabel: '1 月 1 日（五）',
    title: '退房 · 神戶機場返台',
    focus: '09:00 退房 · 10:15 到 T2 · 11:45 完成托運',
    detail: [
      '09:00 退房搭 Port Liner 往神戶機場 T2（10:15 抵達）',
      '有退稅商品務必先辦海關查驗再托運（11:45 前完成托運）',
      '12:45 前抵達登機門，搭 13:30 JX307 返台'
    ],
    main: ['D01'],
    backup: ['D02'],
    places: ['相鉄フレッサイン 神戸三宮（相鐵 FRESA INN 神戶三宮）', '神戸空港 第2ターミナル（神戶機場第二航廈）'],
    notes: '09:20 主選、09:30 備班（09:48 到機場站）；下車站走至 T2 預留 15–20 分。',
    groups: [
      {
        label: '清晨與退房',
        items: [
          ['06:50–07:55', '生田神社清晨初詣（新年參拜・選配）', '僅限前晚未跨年且精神充足；最晚 07:35 離開、07:55 回房。', '', null, null, null, [['生田神社', '生田神社 神戸']]],
          ['08:00–08:45', '早餐、整理行李、確認航班', '留意飯店元旦早餐開放時間。'],
          ['09:00', '退房出發', '最晚 09:15 離開飯店。', '', null, null, null, [['相鐵 FRESA INN 神戶三宮', '相鉄フレッサイン 神戸三宮'], ['Port Liner 三宮站', 'ポートライナー 三宮駅']]]
        ]
      },
      {
        label: '前往神戶機場與退稅托運',
        items: [
          ['09:00–10:15', 'Port Liner（港灣人工島線）三宮 → 神戶空港站 → T2', '認明終點「神戸空港（神戶機場）」（勿搭北埠頭），約 10:15 抵 T2。', '機場免費聯絡巴士：抵神戶空港站後可步行 5–6 分或搭航廈免費聯絡巴士至 T2（約 2–3 分，直接上車免刷卡）。若 Port Liner 停駛立即改搭直達巴士或計程車。', null, null, ['D01', { id: 'D02', badge: '備班' }], [['神戶機場第二航廈（T2）', '神戸空港 第2ターミナル']]],
          ['10:15–10:45', '海關退稅確認', '退稅商品須先供海關查驗再托運；無退稅則直接準備報到。', '', null, null, null, [['神戶機場第二航廈（T2）', '神戸空港 第2ターミナル']]],
          ['10:45–11:45', '航空櫃檯報到、托運行李', '目標 11:45 前完成（12:30 托運截止）。']
        ]
      },
      {
        label: '出境與返台',
        items: [
          ['11:45–12:20', '安檢與出境審查', '人多時直接往登機門走，不逗留購物。'],
          ['12:20–12:45', '前往登機門候機', '目標 12:45 前抵達（以登機證時間為準）。'],
          ['13:30 日本 → 16:00 台灣', 'JX307 神戶 → 台中', '飛行時間 3 小時 30 分，平安返家。']
        ]
      }
    ],
    backups: [
      ['錯過 09:20 Port Liner', [
        '改搭 09:30→09:48 備班，步行至 T2 仍可於 10:15 前抵達。',
        '若 Port Liner 故障中斷，立即改搭直達巴士或計程車，切勿乾等。'
      ]],
      ['退稅或安檢排隊時間拉長', [
        '抵達 T2 立即詢問海關退稅位置，所有退稅品務必先查驗再托運。',
        '若查驗耗時過長，主動通知航空公司地勤協助，並取消免稅店購物。'
      ]]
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
    areaLabel: '大阪心齋橋 · 12/31 順路',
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
  },
  {
    id: 'shop-9',
    area: 'uji',
    areaLabel: '京都宇治 · 常溫伴手禮',
    name: '伊藤久右衛門 宇治彩菓（抹茶和菓子綜合禮盒）／抹茶ラングドシャ（抹茶貓舌餅）／宇治抹茶卡布奇諾即溶包',
    location: '伊藤久右衛門 宇治本店',
    howToGo: '12/30 京阪三室戶站步行 5 分，午餐吃聖代時順路在賣店結帳（皆常溫耐放）',
    price: '約 ¥1,000–3,000（依盒裝規格）',
    mapQuery: '伊藤久右衛門 宇治本店'
  },
  {
    id: 'shop-10',
    area: 'uji',
    areaLabel: '京都宇治 · 常溫伴手禮',
    name: '伊藤久右衛門 宇治抹茶カレー（宇治抹茶咖哩調理包）',
    location: '伊藤久右衛門 宇治本店',
    howToGo: '12/30 伊藤久右衛門宇治本店賣店順買，常溫好帶',
    price: '約 ¥540–600／盒',
    mapQuery: '伊藤久右衛門 宇治本店'
  },
  {
    id: 'shop-11',
    area: 'uji',
    areaLabel: '京都宇治 · 常溫伴手禮',
    name: '通圓 宇治煎茶／純宇治抹茶粉',
    location: '通圓 宇治本店（宇治橋東詰）',
    howToGo: '12/30 過宇治橋往 JR 宇治站必經，創業 1160 年老舖',
    price: '約 ¥1,000–2,500（依等級與克數）',
    mapQuery: '通圓 宇治本店'
  },
  {
    id: 'shop-12',
    area: 'uji',
    areaLabel: '京都宇治 · 常溫伴手禮',
    name: '三星園 上林三入本店 石臼宇治抹茶粉',
    location: '三星園 上林三入本店（平等院表參道）',
    howToGo: '12/30 平等院表參道散步順路買（09:00–18:00 無休）',
    price: '約 ¥1,200–3,000（依茶粉等級）',
    mapQuery: '三星園 上林三入本店 宇治'
  },
  {
    id: 'shop-13',
    area: 'uji',
    areaLabel: '京都宇治 · 常溫伴手禮',
    name: '中村藤吉 マルトベイク（抹茶／焙茶燒菓子）＆ まるとバウム［濃茶塩］（濃茶鹽年輪蛋糕）',
    location: '中村藤吉本店 宇治本店賣店',
    howToGo: '12/30 JR 宇治站南口步行 2 分，搭車回神戶前賣店直接買（常溫約 2 週）',
    price: '約 ¥1,200–2,800（單入或禮盒）',
    mapQuery: '中村藤吉本店 宇治本店'
  },
  {
    id: 'shop-14',
    area: 'uji',
    areaLabel: '京都宇治 · 常溫伴手禮',
    name: '中村藤吉 濃いめの抹茶チョコレート（濃郁抹茶巧克力）＆ 茶葉／茶包（中村茶、煎茶藤吉）',
    location: '中村藤吉本店 宇治本店賣店',
    howToGo: '12/30 JR 宇治站南口步行 2 分，常溫長效期（約 1–3 個月以上）',
    price: '約 ¥800–2,000',
    mapQuery: '中村藤吉本店 宇治本店'
  },
  {
    id: 'shop-15',
    area: 'uji',
    areaLabel: '京都宇治 · 常溫伴手禮',
    name: '辻利兵衛本店 常溫抹茶燒菓子（茶福餅／抹茶年輪／抹茶脆餅）',
    location: '辻利兵衛本店 宇治本店',
    howToGo: '12/30 JR 宇治站步行約 5 分，內用濃茶聖代時順路買常溫禮盒',
    price: '約 ¥1,200–2,500',
    mapQuery: '辻利兵衛本店 宇治本店'
  },
  {
    id: 'shop-16',
    area: 'umeda',
    areaLabel: '大阪梅田 · 12/31 順路',
    name: 'MOOMIN SHOP OSAKA（ムーミンショップ 大阪／嚕嚕米專賣店）周邊採買',
    location: 'LUCUA 8F（大阪梅田，12/31 18:00 打烊）',
    howToGo: 'JR 大阪站直結；從 LUCUA 1100 9F 梅田蔦屋書店走連通道 2 分鐘即達',
    price: '依現場挑選（單店未稅滿 ¥5,000 可確認免稅）',
    mapQuery: 'MOOMIN SHOP ルクア大阪'
  },
  {
    id: 'shop-17',
    area: 'shinsaibashi',
    areaLabel: '大阪難波・心齋橋 · 12/31 順路',
    name: 'サントリー セサミンEX オリザプラス（三得利 芝麻明EX 90 粒）',
    location: 'ビックカメラ なんば店（Bic Camera 難波店，12/31 10:00–19:00）／備案：ツルハドラッグ（鶴羽藥妝）心齋橋',
    howToGo: '12/31 難波午餐後或道頓堀→心齋橋順路買；⚠️ 務必核對包裝為「セサミンEX」＋「オリザプラス」（勿買成セサミンE）',
    price: '約 ¥3,996（90 粒裝）',
    mapQuery: 'ビックカメラ なんば店'
  },
  {
    id: 'shop-18',
    area: 'umeda',
    areaLabel: '大阪梅田 · 12/31 順路',
    name: 'アウトドアスパイス ほりにし（Horinishi 萬用香料粉 100g・白標原味）',
    location: 'KALDI カルディ ルクアイーレ店（LUCUA 1100 2F，12/31 10:30–18:00）／備案：石井スポーツ LINKS 梅田 6F（12/31 10:00–19:00）',
    howToGo: '12/31 15:30 逛 LUCUA 1100 買 J-Scent 時同棟 2F 順買（❌ KALDI 難波丸井 12/31 公休勿白跑；玻璃瓶請包好放托運行李）',
    price: '約 ¥842',
    mapQuery: 'カルディ ルクアイーレ'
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

const STATION_MAP_QUERIES = {
  '神戸空港': '神戸空港駅',
  '三宮': 'ポートライナー 三宮駅',
  '三宮駅ターミナル前': '三宮駅ターミナル前 バス停',
  '摩耶ケーブル下': '摩耶ケーブル下 バス停',
  '三ノ宮': 'JR 三ノ宮駅',
  'JR 三ノ宮': 'JR 三ノ宮駅',
  '灘': 'JR 灘駅',
  'JR 灘北口': 'JR 灘駅 北口',
  'JR 灘駅前': 'JR 灘駅前 バス停',
  '摩耶ケーブル': '摩耶ケーブル駅',
  '虹の駅': 'まやビューライン 虹の駅',
  '星の駅': 'まやビューライン 星の駅',
  '京都': 'JR 京都駅',
  '京都駅前': '京都駅前 バスターミナル',
  '清水道': '清水道 バス停 京都',
  '東福寺': '東福寺駅 京都',
  '清水五条': '清水五条駅 京阪',
  '中書島': '中書島駅 京阪',
  '三室戸': '三室戸駅 京阪',
  '宇治': 'JR 宇治駅',
  '大阪': 'JR 大阪駅',
  'JR 大阪': 'JR 大阪駅',
  '梅田': '大阪メトロ 梅田駅',
  '箕面萱野': '箕面萱野駅',
  '箕面萱野駅': '箕面萱野駅 バスターミナル 8番のりば',
  '勝尾寺': '勝尾寺 大阪府箕面市',
  'なんば': '大阪メトロ なんば駅',
  '大阪難波': '大阪難波駅 阪神',
  '心齋橋': '大阪メトロ 心斎橋駅',
  '神戶三宮': '阪神 神戸三宮駅',
  '尼崎': '阪神 尼崎駅'
};

function stationMapQuery(name) {
  const cleaned = String(name ?? '').replace(/（[^）]*）/g, '').trim();
  return map(STATION_MAP_QUERIES[cleaned] || cleaned);
}

function legList(ids) {
  return `<ul class="card-stack">${ids.map(id => {
    const l = legs[id];
    const mins = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    return `<li class="leg-card" data-leg="${id}">
      <div class="leg-top">
        <span class="leg-time">${esc(l.departure)} → ${esc(l.arrival)}</span>
        <span class="duration">${mins(l.arrival) - mins(l.departure)} 分</span>
      </div>
      <div class="leg-route">${esc(l.from)} → ${esc(l.to)}</div>
      <p class="leg-line">${esc(l.line)}</p>
      <div class="leg-actions">
        ${outside(stationMapQuery(l.from), `📍 上車：${l.from}`, `Google Maps 上車站：${l.from}`)}
        ${outside(stationMapQuery(l.to), `📍 下車／換站：${l.to}`, `Google Maps 下車或換車站：${l.to}`)}
        ${outside(queries[l.query].url, '查班次')}
      </div>
    </li>`;
  }).join('')}</ul>`;
}

const primaryFoodIds = new Set(
  days.flatMap(d => d.groups.flatMap(g => g.items.flatMap(it => (it[4] && it[4].ids) || [])))
);

function renderFoodPickItems(ids) {
  const items = (ids || []).map(id => soloFoodById[id]).filter(Boolean);
  if (!items.length) return '';
  return `<ul class="food-pick-list">
    ${items.map(f => `
      <li class="food-pick-item">
        <div class="food-pick-head">
          <span class="food-pick-name">${esc(f.name)}</span>
          ${f.score ? `<span class="tabelog-score" aria-label="Tabelog 評分 ${esc(f.score)}">★ ${esc(f.score)}</span>` : ''}
          ${f.award ? `<span class="award-badge">${esc(f.award)}</span>` : ''}
        </div>
        <ul class="bullet-list food-bullets">
          <li><strong>招牌：</strong>${esc(f.signature)}</li>
          <li><strong>一人亮點：</strong>${esc(f.soloTip)}</li>
          <li><strong>預算／營業：</strong>${esc(f.budget)} · ${esc(f.hours)}</li>
        </ul>
        <div class="food-pick-actions">
          ${outside(map(f.mapQuery), '地圖', `地圖：${f.name}`)}
          ${outside(f.tabelogUrl, 'Tabelog', `Tabelog：${f.name}`)}
        </div>
      </li>
    `).join('')}
  </ul>`;
}

function renderFoodPick(foodPick, hasBackups) {
  if (!foodPick || !foodPick.ids || !foodPick.ids.length) return '';
  const items = foodPick.ids.map(id => soloFoodById[id]).filter(Boolean);
  if (!items.length) return '';
  return `
    <details class="food-tip" open>
      <summary>
        <span class="food-tip-summary-text">
          <span>${esc(foodPick.title)}</span>
          <span class="food-tip-count">${items.length} 家</span>
        </span>
      </summary>
      ${renderFoodPickItems(foodPick.ids)}
      ${hasBackups ? `<button type="button" class="food-backup-jump" data-jump-backup>更多備選餐廳與小吃（見「備案」分頁）→</button>` : ''}
    </details>
  `;
}

function renderAnimePick(animePick) {
  if (!animePick || !animePick.spots || !animePick.spots.length) return '';
  return `
    <details class="anime-tip">
      <summary>
        <span class="food-tip-summary-text">
          <span>🎬 ${esc(animePick.title)}</span>
          <span class="anime-tip-count">${animePick.spots.length} 處</span>
        </span>
      </summary>
      <ul class="food-pick-list">
        ${animePick.spots.map(s => `
          <li class="food-pick-item">
            <div class="food-pick-head">
              <span class="food-pick-name">${esc(s.spot)}</span>
              <span class="anime-work-badge">${esc(s.work)}</span>
            </div>
            <ul class="bullet-list food-bullets">
              <li><strong>對應場景：</strong>${esc(s.scene)}</li>
            </ul>
            <div class="food-pick-actions">
              ${outside(imgSearch(s.imgQuery), '看動漫截圖對照', `看動漫截圖對照：${s.spot}`)}
              ${s.mapQuery ? outside(map(s.mapQuery), '打卡點地圖', `打卡點地圖：${s.spot}`) : ''}
            </div>
          </li>
        `).join('')}
      </ul>
    </details>
  `;
}

function renderBackupFoods(foodBackups) {
  if (!foodBackups || !foodBackups.length) return '';
  return `
    <h2 class="transport-group-title" id="backup-foods">備用餐廳與小吃</h2>
    <p class="transport-group-sub">主選客滿、公休或行程調整時的一人替代名單</p>
    <div class="card-stack">
      ${foodBackups.map(group => `
        <article class="backup-food-card">
          <h3>${esc(group.title)}</h3>
          ${group.note ? `<p class="backup-food-note">${esc(group.note)}</p>` : ''}
          ${renderFoodPickItems(group.ids)}
        </article>
      `).join('')}
    </div>
  `;
}

function renderInlineLegs(legRefs) {
  if (!legRefs || !legRefs.length) return '';
  const rows = legRefs.map((ref, idx) => {
    const isStr = typeof ref === 'string';
    const leg = isStr ? legs[ref] : (ref.id ? legs[ref.id] : null);
    const dep = leg ? leg.departure : ref.dep;
    const arr = leg ? leg.arrival : ref.arr;
    const from = leg ? leg.from : ref.from;
    const to = leg ? leg.to : ref.to;
    const line = leg ? leg.line : ref.line;
    const badge = (!isStr && ref.badge) ? ref.badge : (legRefs.length > 1 && !legRefs.some(r => typeof r === 'object' && r.badge) ? `第 ${idx + 1} 段` : '主選');
    const isBackup = badge === '備班';
    const isLast = idx === legRefs.length - 1 || isBackup;
    const toLabel = isLast ? `📍 下車：${to}` : `📍 換站：${to}`;
    return `
      <li class="inline-leg-item${isBackup ? ' is-backup' : ''}">
        <div class="inline-leg-head">
          <span class="inline-leg-badge${isBackup ? ' is-backup' : ''}">${esc(badge)}</span>
          <span class="inline-leg-time">${esc(dep)} → ${esc(arr)}</span>
        </div>
        <div class="inline-leg-route">${esc(from)} → ${esc(to)}</div>
        <div class="inline-leg-line">${esc(line)}</div>
        <div class="inline-leg-maps">
          ${outside(stationMapQuery(from), `📍 上車：${from}`, `Google Maps 上車站：${from}`)}
          ${outside(stationMapQuery(to), toLabel, `Google Maps 下車或換車站：${to}`)}
        </div>
      </li>
    `;
  }).join('');
  return `
    <div class="inline-legs">
      <div class="inline-legs-title">🚆 搭乘班次與換站地圖（照順序搭）</div>
      <ol class="inline-legs-list">${rows}</ol>
    </div>
  `;
}

function renderEventMaps(mapLinks) {
  if (!mapLinks || !mapLinks.length) return '';
  return `
    <div class="event-maps" aria-label="目的地 Google Maps 連結">
      ${mapLinks.map(([label, query]) => outside(map(query), `📍 ${label}`, `在 Google Maps 開啟 ${label}`)).join('')}
    </div>
  `;
}

function render() {
  const d = days[selected];
  const source = data.days[selected];
  const hasFoodBackups = Boolean(d.foodBackups && d.foodBackups.length);

  $('#dates').innerHTML = days.map((x, i) =>
    `<a class="date-link" href="#day-${i + 1}/${tab}" data-day-index="${i}" ${i === selected ? 'aria-current="date"' : ''}>
      <span class="date-number">${['12/29', '12/30', '12/31', '1/1'][i]}</span>
      <span>${esc(x.short)}</span>
    </a>`
  ).join('');

  $('#dates').querySelectorAll('a').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      selected = Number(link.dataset.dayIndex);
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
      <span>${d.dateLabel}</span>
      <span>Day ${selected + 1} / 4</span>
    </div>
    <h1 id="day-title">${d.title}</h1>

    <div class="priority">
      <h2>${d.focus}</h2>
      ${renderBullets(d.detail, 'bullet-list priority-bullets')}
    </div>

    <div id="live-weather-slot" aria-live="polite"></div>

    <div class="tabs" role="tablist" aria-label="當日資訊">
      ${[['schedule', '行程'], ['transport', '交通班次'], ['backup', '備案']].map(([id, label]) =>
        `<button type="button" role="tab" id="tab-${id}" aria-selected="${tab === id}" tabindex="${tab === id ? 0 : -1}" data-tab="${id}">${label}</button>`
      ).join('')}
    </div>

    <section id="panel-schedule" role="tabpanel" aria-labelledby="tab-schedule" ${tab !== 'schedule' ? 'hidden' : ''} tabindex="${tab === 'schedule' ? 0 : -1}">
      ${d.groups.map(g => `
        <div class="period-group">
          <h2 class="period-label">${esc(g.label)}</h2>
          <ol class="card-stack">
            ${g.items.map(([time, act, note, busTip, foodPick, animePick, legRefs, mapLinks]) => `
              <li class="event-card">
                <div class="event-time">${esc(time)}</div>
                <div class="event-body">
                  <h3>${esc(act)}</h3>
                  ${renderBullets(note, 'bullet-list event-bullets')}
                  ${renderEventMaps(mapLinks)}
                  ${renderInlineLegs(legRefs)}
                  ${busTip ? `<div class="bus-tip"><strong>公車／巴士搭法</strong>${renderBullets(busTip, 'bullet-list tip-bullets')}</div>` : ''}
                  ${renderFoodPick(foodPick, hasFoodBackups)}
                  ${renderAnimePick(animePick)}
                </div>
              </li>
            `).join('')}
          </ol>
        </div>
      `).join('')}

      <div class="sub-card">
        <details>
          <summary>常用景點與車站地圖</summary>
          <div class="detail-body">
            <div class="place-links">
              ${d.places.map(x => outside(cleanMap(x), x)).join('')}
            </div>
          </div>
        </details>
      </div>
    </section>

    <section id="panel-transport" role="tabpanel" aria-labelledby="tab-transport" ${tab !== 'transport' ? 'hidden' : ''} tabindex="${tab === 'transport' ? 0 : -1}">
      <div class="section-kicker-head">
        <h2>主選班次</h2>
        <p>日本時間 · 實際發車以現場公告為準</p>
      </div>
      ${legList(d.main)}
      ${selected === 0 ? `
        <h2 class="transport-group-title">方案 B：飯店計程車直達摩耶纜車站（最輕鬆）</h2>
        <p class="transport-group-sub">15:00 Check-in 放行李後 15:15 飯店門口出發，免轉車早 20 分抵山頂</p>
        <ul class="card-stack">
          <li class="leg-card">
            <div class="leg-top"><span class="leg-time">15:15 → 15:30</span><span class="duration">約 12–15 分</span></div>
            <div class="leg-route">相鐵 FRESA INN 神戶三宮 → 摩耶ケーブル駅（摩耶纜車站）</div>
            <p class="leg-line">計程車直達（約 4 km、預估 ¥1,600–2,000，可接 15:40 纜車＋16:00 空中纜車，16:05 抵山頂）</p>
            <div class="leg-actions">${outside(map('摩耶ケーブル駅'), '給司機看目的地地圖', '給司機看目的地地圖：摩耶ケーブル駅')}</div>
          </li>
        </ul>
      ` : ''}
      ${selected === 2 ? `
        <h2 class="transport-group-title">梅田採買後返三宮（推薦接續）</h2>
        <p class="transport-group-sub">12/31 拍完 17:00 御堂筋點燈後，直接從 JR 大阪站回神戶</p>
        <ul class="card-stack">
          <li class="leg-card">
            <div class="leg-top"><span class="leg-time">15:15 → 15:23</span><span class="duration">約 8 分</span></div>
            <div class="leg-route">心齋橋 → 梅田</div>
            <p class="leg-line">Osaka Metro 御堂筋線（北行往江坂／箕面萱野，班距約 3–5 分）</p>
            <div class="leg-actions">${outside(map('心斎橋駅'), '找上車站')}</div>
          </li>
          <li class="leg-card">
            <div class="leg-top"><span class="leg-time">17:45 → 18:06</span><span class="duration">約 21 分</span></div>
            <div class="leg-route">JR 大阪 → JR 三ノ宮（三宮）</div>
            <p class="leg-line">JR 神戶線新快速（土休日 17–18 時每 15 分發車：17:30／17:45／18:00，¥420）</p>
            <div class="leg-actions">${outside(map('JR 大阪駅'), '找上車站')}${outside('https://www.westjr.co.jp/', 'JR 西日本')}</div>
          </li>
        </ul>
      ` : ''}
      <div class="notice">${renderBullets(d.notes, 'bullet-list notice-bullets')}</div>

      <h2 class="transport-group-title">備用班次</h2>
      <p class="transport-group-sub">錯過主選時搭配備案使用</p>
      ${legList(d.backup)}

      ${other.length ? `
        <div class="sub-card">
          <details>
            <summary>其他參考班次（${other.length} 段）</summary>
            <div class="detail-body">
              ${legList(other)}
            </div>
          </details>
        </div>
      ` : ''}
    </section>

    <section id="panel-backup" role="tabpanel" aria-labelledby="tab-backup" ${tab !== 'backup' ? 'hidden' : ''} tabindex="${tab === 'backup' ? 0 : -1}">
      <div class="section-kicker-head">
        <h2>應變備案</h2>
        <p>天候、排隊或錯過班次時的替代方案</p>
      </div>
      <div class="card-stack">
        ${d.backups.map(([h, points]) => `
          <article class="backup-card">
            <h2>${h}</h2>
            <ul class="backup-points">
              ${points.map(pt => `<li>${formatBulletHtml(pt)}</li>`).join('')}
            </ul>
          </article>
        `).join('')}
      </div>
      ${renderBackupFoods(d.foodBackups)}
    </section>

    <nav class="day-end" aria-label="前後日期">
      ${selected > 0 ? `<a href="#day-${selected}/${tab}">← 前一天</a>` : '<span></span>'}
      ${selected < 3 ? `<a href="#day-${selected + 2}/${tab}">下一天：${days[selected + 1].short} →</a>` : '<a href="#shopping">前往購物清單 →</a>'}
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

  document.querySelectorAll('[data-jump-backup]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab('backup');
      const target = $('#backup-foods');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  renderWeatherSlot();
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
    setMobileView(btn.dataset.mobileNav, true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
});

/* Touch Swipe between days on mobile */
let touchStartX = 0;
let touchStartY = 0;
let touchValid = false;
$('#content').addEventListener('touchstart', e => {
  if (window.innerWidth > 760 || !['schedule', 'transport', 'backup'].includes(mobileView)) return;
  if (e.target.closest('.filter-chips, .table-wrapper, a, button, input, summary')) {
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

/* Shopping List */
let shopSaved = {};
function loadShopSaved() {
  try {
    shopSaved = JSON.parse(localStorage.getItem('kobe-shopping-v1') || '{}');
  } catch {
    shopSaved = {};
  }
}

function saveShopSaved() {
  try {
    localStorage.setItem('kobe-shopping-v1', JSON.stringify(shopSaved));
  } catch {
    /* ignore */
  }
}

function updateShopProgress() {
  const bought = shoppingItems.filter(item => !!shopSaved[item.id]).length;
  const total = shoppingItems.length;
  $('#shop-progress').textContent = `已購 ${bought} / ${total}`;
  const railCount = $('#rail-shop-count');
  if (railCount) railCount.textContent = `${bought}/${total}`;
  const mobileBadge = $('#mobile-shop-badge');
  if (mobileBadge) mobileBadge.textContent = `${bought}/${total}`;
}

function renderShopping() {
  const filterDefs = [
    ['all', `全部 (${shoppingItems.length})`],
    ['kobe', `神戶三宮 (${shoppingItems.filter(i => i.area === 'kobe').length})`],
    ['uji', `京都宇治 (${shoppingItems.filter(i => i.area === 'uji').length})`],
    ['umeda', `大阪梅田 (${shoppingItems.filter(i => i.area === 'umeda').length})`],
    ['shinsaibashi', `大阪難波・心齋橋 (${shoppingItems.filter(i => i.area === 'shinsaibashi').length})`]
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
          <a class="shop-map-link" href="${esc(map(item.mapQuery))}" target="_blank" rel="noopener noreferrer">開啟 Google 地圖 ↗</a>
        </td>
        <td>${esc(item.howToGo)}</td>
        <td class="col-price">${esc(item.price)}${formatYenToTwd(item.price)}</td>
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
  renderFxBar();
}

$('#clear-shop').addEventListener('click', () => {
  shopSaved = {};
  try {
    localStorage.removeItem('kobe-shopping-v1');
  } catch {
    /* ignore */
  }
  renderShopping();
});

/* Guide Section (Clean, Practical Travel Info Only) */
function detail(title, body) {
  return `<details><summary>${title}</summary><div class="detail-body">${body}</div></details>`;
}

const packingGroups = [
  {
    title: '一、隨身登機包（必帶・不可托運）',
    items: [
      ['p-passport', '護照正本（UNIQLO、香水、伴手禮免稅必備）'],
      ['p-booking', '機票與飯店確認信（手機離線截圖＋紙本備份）'],
      ['p-vjw', 'Visit Japan Web QR Code 截圖、旅平險／不便險保單'],
      ['p-esim', 'eSIM（出發前先安裝好，落地切換即可）'],
      ['p-cash', '日圓現金（坂巴士 ¥230 與老店僅收現金，多備 ¥1,000 鈔票與零錢）'],
      ['p-cards', '實體感應信用卡 2 張（坂巴士感應、勝尾寺巴士買券、百貨退稅）'],
      ['p-ic', '交通 IC 卡 Suica／ICOCA（先儲值至少 ¥2,000–3,000；勝尾寺巴士車上不能儲值）'],
      ['p-powerbank', '行動電源最多 2 顆（星宇規定：限隨身、不可托運、不可放頭頂櫃、機上禁用與禁充）'],
      ['p-charger', '手機充電線與快充頭（日本 100V 兩孔扁插與台灣通用）'],
      ['p-lipbalm', '護唇膏、隨身護手霜、口罩（日本冬天與室內暖氣極乾）']
    ]
  },
  {
    title: '二、衣物與保暖雨具（摩耶山 -1°C ＋ 12/31 降雨 99%）',
    items: [
      ['p-coat', '防風防水厚外套 × 1'],
      ['p-heattech', '發熱衣 × 4（若 Day 1 在 UNIQLO 現買可少帶 1–2 件；當場穿的切勿辦免稅）'],
      ['p-tops', '毛衣／大學 T × 1–2、長袖襯衫 × 1'],
      ['p-pants', '長褲 × 2（黑褲、卡其褲各 1）'],
      ['p-socks', '內衣褲 × 4 套、厚襪 × 5 雙（多備 1 雙防 12/31 下雨濕腳）'],
      ['p-warmacc', '保暖配件：圍巾、毛帽、觸控手套、暖暖包 4–6 個'],
      ['p-shoes', '防滑防水鞋 × 1 雙（12/31 下雨＋摩耶山殘雪路面）'],
      ['p-umbrella', '抗風折疊傘 × 1 把（12/31 下雨＋1/1 強風）']
    ]
  },
  {
    title: '三、個人用品與常備藥',
    items: [
      ['p-toiletries', '洗面乳、高保濕乳液、個人習慣用牙刷／梳子／隱形眼鏡備品'],
      ['p-meds', '常備藥（感冒藥、止痛藥、腸胃藥、OK 繃、防磨腳貼／休足時間）']
    ]
  },
  {
    title: '四、採買與回程托運道具',
    items: [
      ['p-luggage', '行李箱預留 40–50% 空間（星宇托運 23kg）'],
      ['p-bubble', '氣泡紙／防撞袋或厚衣襪（包 6–8 瓶玻璃香水放托運行李防摔）'],
      ['p-ecobag', '折疊環保購物袋 × 1–2 個、透明夾鏈袋（統一收免稅收據供 1/1 海關查驗）']
    ]
  }
];

function renderGuideFoods() {
  const filtersEl = $('#food-filters');
  const listEl = $('#guide-food-list');
  if (!filtersEl || !listEl) return;

  const filterDefs = [
    ['all', `全部 (${soloFoods.length})`],
    ['kobe', `神戶三宮 (${soloFoods.filter(f => f.areaKey === 'kobe').length})`],
    ['kobe-beef', `神戶牛 (${soloFoods.filter(f => f.areaKey === 'kobe-beef').length})`],
    ['kyoto', `京都清水寺 (${soloFoods.filter(f => f.areaKey === 'kyoto').length})`],
    ['uji', `宇治 (${soloFoods.filter(f => f.areaKey === 'uji').length})`],
    ['osaka', `大阪難波・道頓堀 (${soloFoods.filter(f => f.areaKey === 'osaka').length})`]
  ];

  filtersEl.innerHTML = filterDefs.map(([key, label]) =>
    `<button type="button" data-food-filter="${key}" aria-pressed="${foodFilter === key}">${label}</button>`
  ).join('');

  filtersEl.querySelectorAll('[data-food-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      foodFilter = btn.dataset.foodFilter;
      renderGuideFoods();
    });
  });

  const visible = foodFilter === 'all'
    ? soloFoods
    : soloFoods.filter(f => f.areaKey === foodFilter);

  listEl.innerHTML = visible.map(f => {
    const isPrimary = primaryFoodIds.has(f.id);
    return `
    <article class="food">
      <div class="food-top-meta">
        <span class="food-area">${esc(f.area)}</span>
        <span class="role-badge ${isPrimary ? 'is-primary' : 'is-backup'}">${isPrimary ? '行程主選' : '備案'}</span>
        <span class="food-day-tag">${esc(f.day)} · ${esc(f.slot)}</span>
      </div>
      <div class="food-heading-row">
        <h3>${esc(f.name)}</h3>
        ${f.score ? `<span class="tabelog-score" aria-label="Tabelog 評分 ${esc(f.score)}">★ ${esc(f.score)}</span>` : ''}
        ${f.award ? `<span class="award-badge">${esc(f.award)}</span>` : ''}
      </div>
      <ul class="bullet-list food-bullets">
        <li><strong>招牌：</strong>${esc(f.signature)}</li>
        <li><strong>一人亮點：</strong>${esc(f.soloTip)}</li>
        <li><strong>類別／地點：</strong>${esc(f.kind)} · ${esc(f.location)}</li>
        <li><strong>預算／營業：</strong>${esc(f.budget)} · ${esc(f.hours)}</li>
      </ul>
      <div class="food-pick-actions">
        ${outside(map(f.mapQuery), '地圖', `地圖：${f.name}`)}
        ${outside(f.tabelogUrl, 'Tabelog', `Tabelog：${f.name}`)}
      </div>
    </article>
  `;
  }).join('');
}

function renderGuide() {
  $('#guide-content').innerHTML =
    detail('航班與住宿', `<dl class="facts">
      <dt>去程 JX306</dt><dd>12/29 台中 09:00（台灣）→ 神戶 12:30（日本），07:00 抵達台中機場。</dd>
      <dt>回程 JX307</dt><dd>1/1 神戶 13:30（日本）→ 台中 16:00（台灣），神戶機場 T2。</dd>
      <dt>行李額度</dt><dd>托運 23kg ／ 手提 7kg。</dd>
      <dt>住宿飯店</dt><dd>相鐵 FRESA INN 神戶三宮（旭通 5-2-3）<br>15:00 入住 ／ 11:00 退房<br>${outside(map('相鉄フレッサイン 神戸三宮'), '開啟飯店地圖')}</dd>
      <dt>飯店早餐</dt><dd>06:30–10:00（最後入店 09:30）；12/30 早出不吃飯店早餐。</dd>
    </dl>`) +
    detail('預算參考', `<dl class="facts">
      <dt>總計預估</dt><dd>NT$34,555–37,886（<span id="guide-fx-rate">參考匯率 ¥1 ≈ NT$0.204</span>）</dd>
      <dt>機票＋住宿</dt><dd>NT$23,355（機票 NT$16,991 ＋ 住宿 NT$6,364）</dd>
      <dt>交通門票</dt><dd>NT$3,000–3,500</dd>
      <dt>餐飲</dt><dd>NT$5,500–7,000</dd>
      <dt>購物與雜支</dt><dd>NT$2,700–4,031（含 eSIM、保險與備用金）</dd>
    </dl>`) +
    detail(`Tabelog 一人美食與小吃（${soloFoods.length} 間）`, `
      <ul class="bullet-list guide-bullets">
        <li>依 4 天動線與星期公休日篩選的獨旅友善餐廳與小吃（吧台座、快速外帶或單人可預約）。</li>
        <li>12/29–12/31 適逢日本年末年始，出發前建議點 Tabelog 或店方社群確認臨時營業時間。</li>
      </ul>
      <div class="filter-chips food-filters" id="food-filters" role="group" aria-label="篩選美食地區"></div>
      <div id="guide-food-list" class="guide-food-list"></div>
    `) +
    detail('公車與巴士搭乘方式總整理', `
      <div class="detail-section">
        <h3>什麼是「交通 IC 卡」？</h3>
        <ul class="bullet-list guide-bullets">
          <li>日本全國互通的 <strong>Suica（西瓜卡）、ICOCA、PASMO</strong>（支援實體卡，或 iPhone Apple Pay 錢包）。</li>
          <li>非日本版 Android 無法在 Google Pay 加 Suica，請備實體卡。</li>
          <li>關西所有 JR、地鐵、私鐵與大多數公車皆通用。</li>
        </ul>
      </div>
      <div class="detail-section">
        <h3>神戶市營巴士 18／102 系統（上摩耶山・¥230）</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>上車：</strong>後門上車（免刷卡、無整理券）。</li>
          <li><strong>下車：</strong>快到站按下車鈴 → 前門下車嗶 Suica／ICOCA 或投幣 ¥230。</li>
        </ul>
      </div>
      <div class="detail-section">
        <h3>坂巴士 みなと観光バス（港灣觀光巴士・往返摩耶山與 JR 灘・¥230）</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>不可使用 Suica／ICOCA！</strong>採前門上車先付費。</li>
          <li><strong>感應付款：</strong>可用 Apple Pay／Google Pay（綁信用卡）或實體感應信用卡（Visa／Master／JCB／AMEX）嗶司機旁機台。</li>
          <li><strong>現金付款：</strong>直接投 ¥230 零錢，到站直接下車。</li>
        </ul>
      </div>
      <div class="detail-section">
        <h3>神戶 Port Loop（TOTTEI アリーナ前／體育館前 → 三宮駅前／三宮站前・¥230）</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>搭法：</strong>後門上車免刷 → 前門下車嗶 Suica／ICOCA 或投幣 ¥230。</li>
          <li><strong>班次：</strong>車程約 10 分；晚間班次少，末班參考約 21:07。</li>
        </ul>
      </div>
      <div class="detail-section">
        <h3>阪急巴士 30 系統（箕面萱野 ⇄ 勝尾寺・單程 ¥800）</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>全面無現金：</strong>車上不收現金，也無法儲值。</li>
          <li><strong>IC 卡：</strong>優先嗶已存足餘額的 Suica／ICOCA（來回至少 ¥1,600）。</li>
          <li><strong>信用卡：</strong>須先在 8 號乘車處向工作人員刷卡購買專用乘車券再上車。</li>
        </ul>
      </div>
      <div class="detail-section">
        <h3>神戶機場免費聯絡巴士（T2 ⇄ T1／神戶空港站）</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>免費搭乘：</strong>直接上車免刷卡，車程約 2–3 分。</li>
          <li><strong>步行替代：</strong>亦可走連通道步行約 5–6 分。</li>
        </ul>
      </div>
    `) +
    detail('三個都市拍照景點', `
      <div class="detail-section">
        <h3>神戶｜TOTTEI PARK イルミナイト（夜間點燈）- JEWEL GLOW -（最推薦）</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>地點：</strong>神戸市中央区新港町2-1（免費入場）</li>
          <li><strong>期間：</strong>2026/12/26–2027/02/28（日沒～23:00）</li>
          <li><strong>亮點：</strong>可走上去的「緑の丘（綠之丘）」階梯燈海與神戶港夜景</li>
          <li><strong>注意：</strong>12/31 14:00 後因露營活動禁止非參加者入場，建議排 Day 1（12/29）晚上；元旦 05:00 後重開</li>
        </ul>
        ${outside(map('TOTTEI PARK 神戸市中央区新港町2-1'), '開啟 Google 地圖', '開啟 Google 地圖：TOTTEI PARK')}
      </div>
      <div class="detail-section">
        <h3>神戶｜舊居留地イルミネーション（點燈・明石町筋）</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>地點：</strong>明石町筋（JR 元町站或地下鐵舊居留地・大丸前站出來即是）</li>
          <li><strong>期間：</strong>2026/10/02–2027/02/28（17:00–22:00）</li>
          <li><strong>亮點：</strong>就在 Day 1 散步路線上，歐風建築配樹燈很好拍</li>
        </ul>
        ${outside(map('神戶 舊居留地 明石町筋'), '開啟 Google 地圖', '開啟 Google 地圖：神戶舊居留地')}
      </div>
      <div class="detail-section">
        <h3>大阪｜御堂筋イルミネーション（點燈）2026</h3>
        <ul class="bullet-list guide-bullets">
          <li><strong>地點：</strong>梅田一路延伸到難波西口</li>
          <li><strong>期間：</strong>2026/11/03–12/31（17:00 左右～25:00）</li>
          <li><strong>亮點：</strong>Day 3（12/31）17:00 梅田採買結束、從 JR 大阪站回神戶前，剛好趕上最後一晚剛點燈</li>
        </ul>
        ${outside(map('御堂筋 梅田 大阪'), '開啟 Google 地圖', '開啟 Google 地圖：御堂筋')}
      </div>
    `) +
    detail('出發前與行李準備清單（可勾選）', `
      <p class="small" id="packing-progress" aria-live="polite">已備 0 / ${packingGroups.reduce((n, g) => n + g.items.length, 0)}</p>
      ${packingGroups.map(g => `
        <div class="detail-section">
          <h3>${esc(g.title)}</h3>
          ${g.items.map(([id, text]) => `<label class="check"><input type="checkbox" data-check="${id}"><span>${esc(text)}</span></label>`).join('')}
        </div>
      `).join('')}
      <div class="info-banner">
        <p><strong>⚠️ 打包＆返台海關提醒</strong></p>
        <ul class="clean-list">
          <li><strong>免稅品先查驗再托運：</strong>1/1 抵神戶機場 T2 先完成海關查驗，再將裝有香水／免稅品的行李箱交給櫃檯托運。</li>
          <li><strong>肉品檢疫紅線：</strong>豬肉包務必在日本吃完；<strong>伊藤久右衛門「宇治抹茶咖哩」若成分含肉類萃取物不可帶回台灣</strong>，購買前請先確認包裝標示。</li>
        </ul>
      </div>
      <button type="button" class="text-btn" id="clear-checks">清除勾選</button>
    `) +
    detail('四天每日穿搭參考', `
      <div class="detail-section">
        <h3>每日搭配</h3>
        <ul class="outfit-list">
          <li><strong>12/29：</strong>發熱衣＋毛衣＋防風防水厚外套＋黑褲（摩耶山備圍巾手套）</li>
          <li><strong>12/30：</strong>發熱衣＋襯衫＋防風防水厚外套＋卡其褲</li>
          <li><strong>12/31：</strong>發熱衣＋毛衣＋防風防水厚外套＋黑褲（降雨 99%，備抗風傘、防滑防水鞋與暖暖包）</li>
          <li><strong>1/1：</strong>發熱衣＋襯衫＋防風防水厚外套＋卡其褲（強風注意）</li>
        </ul>
      </div>
    `) +
    detail('退稅與出入境須知', `
      <div class="detail-section">
        <h3>日本退稅</h3>
        <ul class="bullet-list guide-bullets">
          <li>同店同日未稅滿 ¥5,000 可退稅（先付含稅價，出境海關查驗後退款）。</li>
          <li>退稅商品務必先完成海關查驗，再交給航空公司托運。</li>
        </ul>
      </div>
      <div class="detail-section">
        <h3>行動電源規定（星宇航空）</h3>
        <ul class="bullet-list guide-bullets">
          <li>每人最多 2 顆，限隨身攜帶、不可托運。</li>
          <li>機上不可放置頭頂行李櫃，且全程禁止使用與充電。</li>
        </ul>
      </div>
      <div class="detail-section">
        <h3>返台免稅與禁帶物品</h3>
        <ul class="bullet-list guide-bullets">
          <li>一般物品免稅額 NT$35,000；酒 1.5 公升、捲菸 200 支。</li>
          <li>嚴禁攜帶肉品（含含肉調理包）、新鮮水果與電子煙。</li>
        </ul>
      </div>
    `) +
    detail('緊急聯絡與日文求助', `
      ${[
        ['日本警察', '110', '110', '緊急報案'],
        ['消防／救護車', '119', '119', '醫療急救'],
        ['駐大阪辦事處急難', '09087944568', '090-8794-4568', '日本境內急難救助（辦公 +81-6-6227-8623）'],
        ['星宇航空客服', '+886227911199', '+886-2-2791-1199', '台灣 08:00–20:00 ／ 日本 09:00–21:00'],
        ['飯店櫃檯', '+81785702031', '+81-78-570-2031', '相鐵 FRESA INN 神戶三宮']
      ].map(([n, t, l, note]) => `
        <div class="contact">
          <div><h3>${n}</h3><p>${note}</p></div>
          <a href="tel:${t}">${l}</a>
        </div>
      `).join('')}
      <div class="jp-phrases">
        <div class="jp-phrase"><strong>パスポートを紛失しました。</strong><span>我遺失了護照。</span></div>
        <div class="jp-phrase"><strong>警察署に行きたいです。</strong><span>我想去警察局。</span></div>
        <div class="jp-phrase"><strong>この住所までお願いします。</strong><span>請載我到這個地址。</span></div>
        <div class="jp-phrase"><strong>電車は動いていますか？</strong><span>電車現在有運行嗎？</span></div>
        <div class="jp-phrase"><strong>助けを呼んでください。</strong><span>請幫我叫人協助。</span></div>
      </div>
    `) +
    detail('官方運行公告連結', `
      <ul class="source-list">
        ${[
          ['摩耶山纜車運行公告', 'https://koberope.jp/news/maya/post-6339'],
          ['阪急巴士年末時刻公告', 'https://www.hankyubus.co.jp/news/2026-2027.html'],
          ['勝尾寺交通指南', 'https://katsuo-ji-temple.or.jp/access/index.php'],
          ['大阪海遊館官網與購票（雨備）', 'https://www.kaiyukan.com/info/hours/'],
          ['生田神社新年參拜資訊', 'https://ikutajinja.or.jp/newyear']
        ].map(([label, url]) => `<li>${outside(url, label)}</li>`).join('')}
      </ul>
    `);

  renderGuideFoods();

  const totalChecks = packingGroups.reduce((n, g) => n + g.items.length, 0);
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem('kobe-packing-v2') || '{}');
  } catch {
    saved = {};
  }

  function updatePackingProgress() {
    const el = $('#packing-progress');
    if (!el) return;
    const done = packingGroups.reduce((n, g) => n + g.items.filter(([id]) => !!saved[id]).length, 0);
    el.textContent = `已備 ${done} / ${totalChecks}`;
  }

  document.querySelectorAll('[data-check]').forEach(c => {
    c.checked = !!saved[c.dataset.check];
    c.addEventListener('change', () => {
      saved[c.dataset.check] = c.checked;
      updatePackingProgress();
      try {
        localStorage.setItem('kobe-packing-v2', JSON.stringify(saved));
      } catch {
        /* ignore */
      }
    });
  });
  updatePackingProgress();

  $('#clear-checks').addEventListener('click', () => {
    saved = {};
    document.querySelectorAll('[data-check]').forEach(c => (c.checked = false));
    updatePackingProgress();
    try {
      localStorage.removeItem('kobe-packing-v2');
    } catch {
      /* ignore */
    }
  });
}

/* Live Auto-Updating APIs (Free, No API Key, CORS-Enabled) */
const WEATHER_CACHE_KEY = 'kobe-live-weather-v1';
const FX_CACHE_KEY = 'kobe-live-fx-v1';
const CACHE_TTL_MS = 30 * 60 * 1000;

const dayWeatherTargets = [
  { date: '2026-12-29', key: 'kobe', label: '神戶三宮', jmaCode: '280000', hasMaya: true },
  { date: '2026-12-30', key: 'kyoto', label: '京都・宇治', jmaCode: '260000', hasMaya: false },
  { date: '2026-12-31', key: 'osaka', label: '大阪・勝尾寺', jmaCode: '270000', hasMaya: false },
  { date: '2027-01-01', key: 'kobe', label: '神戶三宮・機場', jmaCode: '280000', hasMaya: false }
];

let liveWeather = { status: 'idle', fetchedAt: 0, spots: {} };
let liveFx = { status: 'idle', fetchedAt: 0, rate: 0.204, sourceDate: '' };

function wmoToZh(code) {
  if (code === 0) return ['☀️', '晴朗'];
  if (code === 1) return ['🌤️', '大致晴朗'];
  if (code === 2) return ['⛅', '晴時多雲'];
  if (code === 3) return ['☁️', '多雲陰天'];
  if (code === 45 || code === 48) return ['🌫️', '有霧'];
  if (code >= 51 && code <= 57) return ['🌦️', '毛毛雨'];
  if (code >= 61 && code <= 67) return ['🌧️', '降雨'];
  if (code >= 71 && code <= 77) return ['❄️', '降雪'];
  if (code >= 80 && code <= 82) return ['🌧️', '陣雨'];
  if (code === 85 || code === 86) return ['🌨️', '陣雪'];
  if (code >= 95) return ['⛈️', '雷雨'];
  return ['🌤️', '多雲'];
}

function fmtClock(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatYenToTwd(priceStr) {
  const rate = liveFx.rate || 0.204;
  const src = String(priceStr || '');
  // Match first range like ¥1,000–3,000 or two slash options ¥5,500／¥14,850 or single ¥4,400
  const rangeMatch = src.match(/¥([\d,]+)\s*[–\-~～]\s*¥?([\d,]+)/);
  if (rangeMatch) {
    const lo = Math.round(Number(rangeMatch[1].replace(/,/g, '')) * rate);
    const hi = Math.round(Number(rangeMatch[2].replace(/,/g, '')) * rate);
    return `<span class="price-twd">≈ NT$${lo.toLocaleString()}–${hi.toLocaleString()}</span>`;
  }
  const slashMatch = src.match(/¥([\d,]+)\s*／\s*¥([\d,]+)/);
  if (slashMatch) {
    const a = Math.round(Number(slashMatch[1].replace(/,/g, '')) * rate);
    const b = Math.round(Number(slashMatch[2].replace(/,/g, '')) * rate);
    return `<span class="price-twd">≈ NT$${a.toLocaleString()}／NT$${b.toLocaleString()}</span>`;
  }
  const singleMatch = src.match(/¥([\d,]+)/);
  if (singleMatch && !src.includes('滿 ¥5,000')) {
    const v = Math.round(Number(singleMatch[1].replace(/,/g, '')) * rate);
    return `<span class="price-twd">≈ NT$${v.toLocaleString()}</span>`;
  }
  return '';
}

function loadLiveCaches() {
  try {
    const w = JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY) || 'null');
    if (w && w.spots) liveWeather = { ...w, status: 'ready' };
  } catch { /* ignore */ }
  try {
    const f = JSON.parse(localStorage.getItem(FX_CACHE_KEY) || 'null');
    if (f && typeof f.rate === 'number') liveFx = { ...f, status: 'ready' };
  } catch { /* ignore */ }
}

function renderWeatherSlot() {
  const slot = $('#live-weather-slot');
  if (!slot) return;
  const target = dayWeatherTargets[selected];
  if (!target) return;

  const spotData = liveWeather.spots[target.key];
  const dayRec = spotData && spotData[target.date];
  const mayaRec = target.hasMaya && liveWeather.spots.maya && liveWeather.spots.maya[target.date];
  const jmaUrl = `https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=${target.jmaCode}`;

  if (!dayRec) {
    const loading = liveWeather.status === 'loading';
    slot.innerHTML = `
      <div class="live-weather-card">
        <div class="live-weather-head">
          <span class="live-weather-title">
            <span class="live-dot ${loading ? 'is-loading' : 'is-offline'}"></span>
            即時天氣與日落 · ${esc(target.label)}（${esc(target.date.slice(5).replace('-', '/'))}）
          </span>
          <button type="button" class="live-refresh-btn" id="refresh-live-weather">${loading ? '更新中…' : '重新整理'}</button>
        </div>
        <p class="small">${loading ? '正在從 Open-Meteo 取得最新預報…' : '目前為離線狀態或暫無預報資料，請點擊重新整理或查看官方預報。'}</p>
        <div class="live-weather-foot">
          <span>資料來源：Open-Meteo（免費公開 API）</span>
          ${outside(jmaUrl, '日本氣象廳官方預報')}
        </div>
      </div>
    `;
  } else {
    const [icon, desc] = wmoToZh(dayRec.code);
    const windWarn = mayaRec && Number(mayaRec.windMax) >= 12;
    slot.innerHTML = `
      <div class="live-weather-card">
        <div class="live-weather-head">
          <span class="live-weather-title">
            <span class="live-dot ${liveWeather.status === 'loading' ? 'is-loading' : ''}"></span>
            即時預報 · ${esc(target.label)}（${esc(target.date.slice(5).replace('-', '/'))}）
          </span>
          <button type="button" class="live-refresh-btn" id="refresh-live-weather">${liveWeather.status === 'loading' ? '更新中…' : '重新整理'}</button>
        </div>
        <div class="live-weather-metrics">
          <span class="weather-chip">${icon} <strong>${esc(desc)}</strong></span>
          <span class="weather-chip">🌡️ <strong>${esc(dayRec.tMin)}°C – ${esc(dayRec.tMax)}°C</strong></span>
          <span class="weather-chip">💧 降雨機率 <strong>${esc(dayRec.pop)}%</strong></span>
          <span class="weather-chip">💨 最大風速 <strong>${esc(dayRec.windMax)} m/s</strong></span>
          <span class="weather-chip">🌅 ${esc(dayRec.sunrise)} · 🌇 ${esc(dayRec.sunset)}</span>
        </div>
        ${mayaRec ? `
          <div class="maya-summit-row ${windWarn ? 'is-wind-warn' : ''}">
            <span>⛰️ <strong>摩耶山掬星台（海拔 700m）</strong>：${esc(mayaRec.tMin)}°C – ${esc(mayaRec.tMax)}°C · 最大風速 <strong>${esc(mayaRec.windMax)} m/s</strong></span>
            <span>${windWarn ? '⚠️ 山頂風勢偏強，上山前請確認纜車運行公告' : '✅ 風速平穩（仍以現場纜車公告為準）'}</span>
          </div>
        ` : ''}
        <div class="live-weather-foot">
          <span>資料來源：Open-Meteo（免 Key 自動更新）${liveWeather.fetchedAt ? ` · 更新於 ${fmtClock(liveWeather.fetchedAt)}` : ''}</span>
          ${outside(jmaUrl, '日本氣象廳官方預報')}
        </div>
      </div>
    `;
  }

  const btn = $('#refresh-live-weather');
  if (btn) btn.addEventListener('click', () => fetchLiveWeather(true));
}

function renderFxBar() {
  const bar = $('#live-fx-bar');
  const rateText = `¥1 ≈ NT$${liveFx.rate.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')}`;
  const guideRateEl = $('#guide-fx-rate');
  if (guideRateEl) {
    guideRateEl.textContent = liveFx.fetchedAt
      ? `即時匯率 ${rateText}（自動更新）`
      : `參考匯率 ${rateText}`;
  }
  if (!bar) return;

  const isLive = Boolean(liveFx.fetchedAt);
  bar.innerHTML = `
    <span>
      <span class="live-dot ${liveFx.status === 'loading' ? 'is-loading' : isLive ? '' : 'is-offline'}"></span>
      <strong>${isLive ? '即時匯率' : '參考匯率'}：${esc(rateText)}</strong>
      ${isLive ? `（更新於 ${fmtClock(liveFx.fetchedAt)} · 下表已自動換算台幣）` : '（離線預設值 · 連線後自動更新）'}
    </span>
    <button type="button" class="live-refresh-btn" id="refresh-live-fx">${liveFx.status === 'loading' ? '更新中…' : '更新匯率'}</button>
  `;

  const btn = $('#refresh-live-fx');
  if (btn) btn.addEventListener('click', () => fetchLiveFx(true));
}

async function fetchLiveWeather(force = false) {
  if (!force && liveWeather.fetchedAt && (Date.now() - liveWeather.fetchedAt < CACHE_TTL_MS)) {
    renderWeatherSlot();
    return;
  }
  liveWeather.status = 'loading';
  renderWeatherSlot();

  const locs = [
    ['kobe', 34.6937, 135.1955, null],
    ['maya', 34.7327, 135.2063, 700],
    ['kyoto', 34.9400, 135.7900, null],
    ['osaka', 34.6687, 135.5013, null]
  ];

  const baseParams = 'daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset&wind_speed_unit=ms&timezone=Asia%2FTokyo&start_date=2026-12-29&end_date=2027-01-01';

  const results = await Promise.allSettled(locs.map(async ([key, lat, lon, elev]) => {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}${elev ? `&elevation=${elev}` : ''}&${baseParams}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const d = json.daily;
    const byDate = {};
    (d.time || []).forEach((dt, idx) => {
      byDate[dt] = {
        code: d.weather_code[idx],
        tMax: Math.round(d.temperature_2m_max[idx]),
        tMin: Math.round(d.temperature_2m_min[idx]),
        pop: d.precipitation_probability_max[idx] ?? 0,
        windMax: Number(d.wind_speed_10m_max[idx]).toFixed(1),
        sunrise: String(d.sunrise[idx] || '').slice(11, 16),
        sunset: String(d.sunset[idx] || '').slice(11, 16)
      };
    });
    return [key, byDate];
  }));

  let updated = false;
  results.forEach(r => {
    if (r.status === 'fulfilled') {
      const [key, byDate] = r.value;
      liveWeather.spots[key] = byDate;
      updated = true;
    }
  });

  if (updated) {
    liveWeather.fetchedAt = Date.now();
    liveWeather.status = 'ready';
    try {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({
        fetchedAt: liveWeather.fetchedAt,
        spots: liveWeather.spots
      }));
    } catch { /* ignore */ }
  } else {
    liveWeather.status = Object.keys(liveWeather.spots).length ? 'ready' : 'error';
  }
  renderWeatherSlot();
}

async function fetchLiveFx(force = false) {
  if (!force && liveFx.fetchedAt && (Date.now() - liveFx.fetchedAt < CACHE_TTL_MS)) {
    renderFxBar();
    return;
  }
  liveFx.status = 'loading';
  renderFxBar();

  try {
    const res = await fetch('https://open.er-api.com/v6/latest/JPY');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const twd = json && json.rates && Number(json.rates.TWD);
    if (twd && Number.isFinite(twd)) {
      liveFx = {
        status: 'ready',
        fetchedAt: Date.now(),
        rate: twd,
        sourceDate: json.time_last_update_utc || ''
      };
      try {
        localStorage.setItem(FX_CACHE_KEY, JSON.stringify(liveFx));
      } catch { /* ignore */ }
      renderShopping();
      return;
    }
  } catch { /* fallback to cached/default rate */ }

  liveFx.status = liveFx.fetchedAt ? 'ready' : 'error';
  renderFxBar();
}

window.addEventListener('hashchange', () => route());
loadShopSaved();
loadLiveCaches();
renderShopping();
renderGuide();
route(false);
fetchLiveWeather(false);
fetchLiveFx(false);
