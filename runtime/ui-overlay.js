/* Cube Collector 界面文本覆盖层：只改展示文本，不碰任何代码逻辑 */
(function () {
  'use strict';
  /* 排查开关：?safe=1 时完全停用覆盖层（不翻译、不监听） */
  if (/[?&]safe=1(&|$)/.test(location.search)) {
    window.__CCO_OVERLAY = { disabled: true, lastError: null };
    return;
  }

  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  var CJK = /[\u4e00-\u9fff]/;
  var tracked = [];
  var seen = null;
  var stats = window.__CCO_OVERLAY = { runs: 0, tracked: 0, lastError: null };

  /* 组合串规则：版本徽章、系列名、开箱按钮这类由模板拼出来的文本 */
  var RULES = [
    [/\s*\(\s*Release Patch (\d+)\s*\)/g, '（发布补丁 $1）'],
    [/\s*\(\s*Public Testing Patch (\d+)\s*\)/g, '（公开测试补丁 $1）'],
    [/^Cube Series #(\d+) \(SELECTED\)$/, '方块系列 #$1（已选中）'],
    [/^v([\d.]+)\s*-\s*Release Patch (\d+)$/, 'v$1 - 发布补丁 $2'],
    [/^Tier (\d+)$/, '等级 $1'],
    [/^\+(\d+) Tier$/, '+$1 等级'],
    [/^You own x(.+)$/, '你拥有 x$1'],
    [/^Enchantments \((\d+)\)$/, '附魔（$1）'],
    [/^(\d+) Enchantments?$/, '$1 个附魔'],
    [/^this enchantment has a maximum tier of (\d+)$/, '此附魔的最高等级为 $1'],
    [/^Cube Series #(\d+)$/, '方块系列 #$1'],
    [/^Unbox \(x(.+)\)$/, '开箱（x$1）'],
    [/^About 1 in ([\d,]+)$/, '约 $1 分之一'],
    [/^([\d,]+) Cubes$/, '$1 个方块'],
    [/^([\d.,]+)\/([\d.,]+) Opened$/, '已开 $1/$2'],
    [/^(\d+)\/(\d+) Selected$/, '已选 $1/$2'],
    [/^Completion: ([\d.]+%)$/, '完成度：$1'],
    [/^([\d,]+)\/([\d,]+) Owned$/, '已拥有 $1/$2'],
    [/^x([\d,]+) Owned$/, 'x$1 已拥有'],
    [/^Buy x([\d,]+)$/, '购买 x$1'],
    [/^([\d,]+) Messages? Sent$/, '已发送 $1 条消息'],
    [/^([\d,]+) Chat Pulls?$/, '$1 次聊天抽奖'],
    [/^and ([\d,]+) exclusive prefix(?:es)?\.$/, '，以及 $1 个专属前缀。'],
    [/^times?\.$/, '次。'],
    [/^art by (.+)$/, '美术：$1'],
    [/^([\d.]+%) Completion$/, '完成度 $1'],
    [/^Upgrades \((\d+)\/(\d+)\)$/, '升级（$1/$2）'],
    [/^Time: ([\d.]+)s$/, '时间：$1 秒'],
    [/^Select Items \((\d+)\)$/, '已选物品（$1）'],
    [/^Items \((\d+)\):$/, '物品（$1）：'],

    [/^Time: (.+)$/, '时间：$1'],
    [/^Obtained via Opening (.+)$/, '通过开箱 $1 获得'],

    [/^Chat messages must be at least ([\d,]+) characters? long!$/, '聊天消息至少要有 $1 个字符！'],
    [/^Chat messages cannot be more than ([\d,]+) characters? long!$/, '聊天消息不能超过 $1 个字符！'],
    [/^Prefix '(.+?)' \((.+?)\) is unobtainable\. This prefix IS excluded from completion%?\.$/, '前缀「$1」（$2）无法获得。该前缀不计入完成度。'],
    [/^Prefix '(.+?)' \((.+?)\) is unobtainable\.$/, '前缀「$1」（$2）无法获得。'],
    [/^It is currently (\d+)(AM|PM) \((.+)\)\.$/, '当前时间是 $1 $2（$3）。'],
    [/^Item Rarity (I{1,3}|IV|V)$/, '物品稀有度 $1'],
    [/Rarity Upgrade/g, '稀有度升级'],
    [/Inventory Upgrade/g, '库存升级'],
    [/^(.+) Upgrade$/, '$1升级'],
    [/^Cube Series #(\d+):\s*(.*)$/, '方块系列 #$1：$2'],
    [/^Materials \((\d+)\):?$/, '材料（$1）：'],
    [/^Elements \((\d+)\)$/, '元素（$1）'],
    [/^(.+) \(Disabled\)$/, '$1（不可用）'],
    [/^Requires you have ([\d,]+) Cube entries in the Cubepedia\.$/, '需要方块图鉴中有 $1 个方块条目。'],
    [/^You have ([\d,]+) Cube entries in the Cubepedia\.$/, '你目前有 $1 个。'],
    [/^Unbox ([\d,]+) Green Cubes\.$/, '开箱 $1 个绿方块。'],
    [/^Unbox ([\d,]+) Cubes\.$/, '开箱 $1 个方块。'],
    [/^You have unboxed ([\d,]+) Green Cubes\.$/, '你已开箱 $1 个绿方块。'],
    [/^You have unboxed ([\d,]+) Cubes\.$/, '你已开箱 $1 个方块。'],
    [/^Unbox ([\d,]+) ((?:Green )?Cubes)\. You have unboxed ([\d,]+) ((?:Green )?Cubes)\.$/, '开箱 $1 个方块。你已开箱 $3 个。'],
    [/^\+ New Series$/, '新增系列'],
    [/^Achievements: (\d+)\/(\d+)$/, '成就：$1/$2'],
    [/^One in ([\d,]+)$/, '约 $1 分之一'],
    [/^([\d,]+)d\s+([\d,]+)h\s+([\d,]+)m\s+([\d,]+)s$/, '游戏时长 $1 天 $2 小时 $3 分 $4 秒'],
    [/^of Playtime$/, ''],
    [/^Inspect Cube$/, '检视方块'],
    [/^Inspect Stack$/, '检视整叠'],
    [/^Copy Cube UUID$/, '复制方块 UUID'],
    [/^Cube Options$/, '方块选项'],
    [/^Open Profile$/, '打开资料'],
    [/^Copy ID$/, '复制 ID'],
    [/^Save Game$/, '保存游戏'],
    [/^Open Console$/, '打开控制台'],
    [/^Sell (.+) \(([\d,]+) Cubes?\)$/, '出售 $1（$2 个方块）'],
    [/^Smash (.+) \(([\d,]+) Cubes?\)$/, '砸碎 $1（$2 个方块）'],
    [/^([\d,]+) (\S+) Opened$/, '已开 $1 个 $2'],
    [/^Select (Cube|Stack|Cubes)$/, '选中$1'],
    [/^Deselect (Cube|Stack|Cubes)$/, '取消选中$1'],
    [/^Unselect (.+)$/, '取消选中 $1'],
    [/^Select (.+)$/, '选中 $1'],
    [/^Deselect (.+)$/, '取消选中 $1'],
    [/^Collection Slot #(\d+)$/, '收藏位 #$1'],
    [/^Item Rarity (I{1,3}|IV|V)$/, '物品稀有度 $1'],
    [/^Prefixed Cubes (I{1,3}|IV|V)$/, '前缀方块 $1'],
    [/^Dedicated (.+) Spinner$/, '专用$1旋转器'],
    [/^(.+) Unboxer$/, '$1开箱器'],
    [/^Retrieving (.+)'s profile\.\.\.$/, '正在获取 $1 的资料……'],
    [/^Wrote '(.+)' to clipboard\.$/, '已将「$1」写入剪贴板。'],
    [/^opening different Series ([\d,]+) times$/, '开启不同系列 $1 次'],
    [/^([\d,]+)% chance$/, '$1% 概率'],
    [/^Grants ([\d,]+) more inventory slots\.$/, '增加 $1 个库存位。'],
    [/^Reduces the spin animation duration by ([\d,]+)ms\. \(([\d.]+) seconds\)$/, '旋转动画时长缩短 $1 毫秒（$2 秒）。'],
    [/^Increases all Prefix modifier odds by ([\d.]+)%$/, '所有前缀修饰符出现概率提高 $1%'],
    [/^Increases all Tallying modifier odds by ([\d.]+)%$/, '所有计数修饰符出现概率提高 $1%'],
    [/^Allows you to unbox (.+?)\. This series has up to ([\d,]+) cubes(?:s)?$/, '允许你开箱 $1。这个系列最多包含 $2 个方块'],
    [/^Grants access to the '(.+?)' username cosmetic\..*$/, '解锁「$1」用户名外观。可以在资料页「编辑资料」的「名字颜色」里装备。'],
    [/^Grants you x1 (.+?)\. This cube has a base value of (.+?)\. There is a chance.*$/, '赠送 1 个 $1。该方块基础价值 $2。若已解锁相应修饰符，它有几率带前缀、计数、B 面、神圣或预定。'],
    [/^No command '(.+?)' found\.$/, '未找到命令「$1」。'],
    [/^Forces a cloud save with (.+?)\. You really probably shouldn't spam this button\.$/, '强制使用 $1 进行一次云端保存。这按钮最好别乱点。'],
    [/^You like collecting cubes, don't you\?.*?\(([\d,]+) more to be exact\).*$/, '你喜欢收集方块，对吧？那用这块托盘就能多收一把！（准确说是多 $1 个）那可就是最多多 $1 个立方方块！'],
    [/^This pallet is no joke! It allows you to hold ([\d,]+) more cubes!.*$/, '这块托盘可不是开玩笑的！它能让你多容纳 $1 个方块！没错！$1！更！多！方！块！这个价，稳赚。'],
    [/^Allows spun cubes to have the Slated or Divine modifiers\..*?extra ([\d,]+) Prefix(?:es)?\b.*$/, '允许旋转出的方块带有预定或神圣修饰符。两种修饰符都极其稀有且互斥。预定方块初始额外带 $1 个前缀，并按方块稀有度对其前缀倍率取指数；神圣方块则对方块基础价格取指数，若它带前缀，这些前缀会按乘法叠加而非加法叠加。'],
    [/^You own Item Rarity (.+?)\.$/, '你拥有物品稀有度 $1。'],
    [/^You own Prefixed Cubes (.+?)\.$/, '你拥有前缀方块 $1。'],
    [/^You don't own the '(.+?)' upgrade$/, '你还没有「$1」升级'],
    [/^You own (.+?)\.$/, '你拥有 $1。'],
    [/^Unbox (.+?) ([\d,]+) Times$/, '开箱 $1 $2 次'],
    [/^Unbox (?:a|an) (.+?) Cube$/, '开箱一个 $1 方块'],
    [/^Unbox a cube that has a lower than 1 in ([\d,]+) chance to drop\.$/, '开箱一个掉落概率低于 $1 分之一的方块。'],

    [/^Find ([\d.]+)% of the Cube entries in the Cubepedia\.$/, '在方块图鉴中找到 $1% 的方块条目。'],
    [/^Obtain ([\d,]+) (.+?) Cubes\.$/, '获得 $1 个 $2 方块。'],
    [/^Obtain (?:a|an) (.+)$/, '获得一个 $1'],
    [/^Infuse a (.+?) cube\.$/, '注魔一个 $1 方块。'],
    [/^Can only be purchased in (.+?) \((.+)\)\.$/, '只能在 $1 购买（$2）。'],
    [/^Can only be purchased from (.+?) \((.+)\)$/, '只能在 $1 之间购买（$2）'],
    [/^Can only be purchased on (.+?)\. \((.+)\)$/, '只能在 $1 购买。（$2）'],
    [/^You must own Item Rarity (.+?)\.$/, '你需要拥有物品稀有度 $1。'],
    [/^You must own Prefixed Cubes (.+?)\.$/, '你需要拥有前缀方块 $1。'],
    [/^You must own (.+?)\.$/, '你需要拥有 $1。'],
    [/^The current month is (.+?) \((.+)\)\.$/, '当前月份是 $1（$2）。'],
    [/^The current day of the week is (.+?) \((.+)\)\.$/, '当前星期是 $1（$2）。'],
    [/^([\u03d8\u2b21\u03c4])([\d.,kKmMbB]+) Qubits$/, '$1$2 量子位'],
    [/^([\u03d8\u2b21\u03c4])([\d.,kKmMbB]+) Quarks$/, '$1$2 夸克'],
    [/^([\u03d8\u2b21\u03c4])([\d.,kKmMbB]+) Tally Credits$/, '$1$2 计数点']
  ];

  function dict() { return window.__CCO_UI || {}; }
  function lang() { return window.__CCO_LANG ? window.__CCO_LANG() : 'zh'; }

  var MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };

  function zhDate(raw) {
    var t = (raw || '').trim();
    if (/^\d{4}$/.test(t)) return t + ' 年';
    var m = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec(t);
    if (m) return m[3] + ' 年 ' + (MONTHS[m[1].toLowerCase()] || m[1]) + ' 月 ' + parseInt(m[2], 10) + ' 日';
    m = /^([A-Za-z]+)\s+(\d{4})$/.exec(t);
    if (m) return m[2] + ' 年 ' + (MONTHS[m[1].toLowerCase()] || m[1]) + ' 月';
    return t;
  }

  /* 画作署名：翻译“拍摄/绘制 + 日期”，作者名原样保留 */
  function applyCredit(raw) {
    var quoted = /^["']/.test(raw.trim());
    var s = raw.trim().replace(/^["']|["']$/g, '').trim();
    var res = matchCredit(s);
    if (!res) return null;
    return quoted ? '「' + res + '」' : res;
  }

  function matchCredit(s) {
    var m = /^Photograph taken by (.+?) \(Uploaded (.+)\)$/.exec(s);
    if (m) return '摄影：' + m[1] + '（上传于 ' + zhDate(m[2]) + '）';
    m = /^Photograph uploaded to Pexels by (.+?) \(Uploaded (.+)\)$/.exec(s);
    if (m) return '摄影：' + m[1] + '（上传于 Pexels，' + zhDate(m[2]) + '）';
    m = /^Painted by (.+?) \((.+)\)$/.exec(s);
    if (m) return '作者：' + m[1] + '（' + zhDate(m[2]) + '）';
    return null;
  }

  var WD = { sunday: '周日', monday: '周一', tuesday: '周二', wednesday: '周三', thursday: '周四', friday: '周五', saturday: '周六' };

  /* 'Saturday, November 28 2026 at around 6:00 PM' → '2026 年 11 月 28 日 周六 约 18:00' */
  /* 独立日期：'November 27, 2026' → '2026 年 11 月 27 日' */
  function applyBareDate(s) {
    if (!/^[A-Za-z]{3,9}\s+\d{1,2},\s*\d{4}$/.test(s)) return null;
    return zhDate(s);
  }

  function applyDateTime(s) {
    var m = /^([A-Za-z]+),\s+([A-Za-z]+)\s+(\d{1,2})\s+(\d{4})\s+at around\s+(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(s);
    if (!m) return null;
    var hh = parseInt(m[5], 10) % 12;
    if (/PM/i.test(m[7])) hh += 12;
    var hh2 = (hh < 10 ? '0' : '') + hh;
    var wd = WD[m[1].toLowerCase()] || m[1];
    var mon = MONTHS[m[2].toLowerCase()] || m[2];
    return m[4] + ' 年 ' + mon + ' 月 ' + parseInt(m[3], 10) + ' 日 ' + wd + ' 约 ' + hh2 + ':' + m[6];
  }

  var STAT_LABELS = {
    'Cubepedia (Cubes)': '方块图鉴（方块）',
    'Cubepedia (Prefixes)': '方块图鉴（前缀）',
    'Upgrades': '升级',
    'Achievements': '成就'
  };

  var MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

  /* 'Since Sat Nov 28 2026' → '自 2026 年 11 月 28 日起' */
  function applySince(s) {
    var m = /^Since\s+[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{4})$/.exec(s);
    if (!m) return null;
    var mon = MON[m[1].toLowerCase()] || m[1];
    return '自 ' + m[3] + ' 年 ' + mon + ' 月 ' + parseInt(m[2], 10) + ' 日起';
  }

  /* '49d 17h 2m 47s of Playtime' → '游戏时长 49 天 17 小时 2 分 47 秒' */
  function applyPlaytime(s) {
    var m = /^(?:([\d,]+)d\s*)?(?:([\d,]+)h\s*)?(?:([\d,]+)m\s*)?([\d,]+)s of Playtime$/.exec(s);
    if (!m) return null;
    var out = [];
    if (m[1]) out.push(m[1] + ' 天');
    if (m[2]) out.push(m[2] + ' 小时');
    if (m[3]) out.push(m[3] + ' 分');
    if (m[4]) out.push(m[4] + ' 秒');
    return '游戏时长 ' + out.join(' ');
  }

  /* 'Cubepedia (Cubes): 0/1,160 (0.00%)' 这类统计行 */
  function applyStatLine(s) {
    var m = /^(Cubepedia \(Cubes\)|Cubepedia \(Prefixes\)|Upgrades|Achievements):\s*(.+)$/.exec(s);
    if (!m) return null;
    return STAT_LABELS[m[1]] + '：' + m[2];
  }

  /* 材料获得方式：源码是模板字符串，中英混在一个节点里 */
  function applyObtain(s) {
    var m = /^Obtained by smashing (.+?) Cubes of (.+?) rarity\.$/.exec(s);
    if (m) {
      var any = /^any$/i.test(m[2].trim());
      var el = z(m[1].trim());
      var rar = z(m[2].trim());
      return '通过砸碎' + (any ? '' : rar + '的') + el + '方块获得。';
    }
    m = /^Obtained by smashing (.+?) Cubes\. Prefixed (.+?) Cubes grant more when smashed\.$/.exec(s);
    if (m) return '通过砸碎' + z(m[1].trim()) + '方块获得。带前缀的' + z(m[2].trim()) + '方块砸碎时收益更高。';
    if (/^Obtained by smashing prefixed cubes\.$/.test(s)) return '通过砸碎带前缀的方块获得。';
    if (/^Obtained by smashing tallying cubes\.$/.test(s)) return '通过砸碎带计数的方块获得。';
    return null;
  }

  /* 零碎点等按稀有度生成的材质名/描述 */
  function z(s) { var d = dict()[s]; return d || s; }
  /* 大小写不敏感：'common' 也要能查到 'Common' */
  function zc(s) {
    var t = (s || '').trim();
    var d = dict()[t];
    if (d) return d;
    var cap = t.charAt(0).toUpperCase() + t.slice(1);
    return dict()[cap] || t;
  }
  function applyMaterialName(s) {
    /* 形如 '0/5 Exotic Oddment'：先摘掉数量前缀 */
    var q = /^([\d,]+\/[\d,]+ )(.+)$/.exec(s);
    if (q) {
      var inner = applyMaterialName(q[2]);
      if (inner) return q[1] + inner;
    }
    var m = /^(.+) Oddment$/.exec(s);
    if (m) return z(m[1].trim()) + '零碎点';
    m = /^(.+) (Oddment|Shard|Fragment|Dregs|Remnant)$/.exec(s);
    if (m) return z(m[1].trim()) + ({ Oddment: '零碎点', Shard: '碎片', Fragment: '碎块', Dregs: '残渣', Remnant: '残余' })[m[2]];
    m = /^The remains of (?:an? )?(.+?) cube\.$/.exec(s);
    if (m) return '一块' + z(m[1].trim()) + '方块的残渣。';
    return null;
  }

  var UNIT = {
    'Quarks': '夸克', 'Qubits': '量子位', 'tallies': '计数', 'cubes': '方块',
    'materials': '材料', 'randomized materials': '随机材料', 'more materials': '材料',
    'Quark Value': '夸克价值', 'smash drop multiplier': '砸碎掉落倍率',
    'random element': '个随机元素', 'random elements': '个随机元素', 'Collections in progress': '个进行中的收藏'
  };

  /* '+5 Quarks' / 'x3 tallies' / '12 materials' 这类「数字+英文单位」 */
  function applyUnit(s) {
    var m = /^([+x]?)\s*([\d.,]+[kKmMbB]?) (.+)$/.exec(s);
    if (!m) return null;
    var u = UNIT[m[3].trim()];
    if (!u) return null;
    return m[1] + m[2] + ' ' + u;
  }

  function to24(h, ap) {
    var n = parseInt(h, 10) % 12;
    if (/pm/i.test(ap)) n += 12;
    return (n < 10 ? '0' : '') + n + ':00';
  }

  /* 购买时段：Can only be purchased from 8PM through 4AM (UTC+0000) */
  function applyBuyWindow(s) {
    var m = /^Can only be purchased from (\d+)(AM|PM) through (\d+)(AM|PM) \((.+)\)$/i.exec(s);
    if (!m) return null;
    return '只能在 ' + to24(m[1], m[2]) + ' 到 ' + to24(m[3], m[4]) + ' 之间购买（' + m[5] + '）';
  }

  /* 购买需求/进度：句子骨架 + 升级名，升级名要过一次词典 */
  function applyRequire(s) {
    var m = /^You must own Item Rarity (.+?)\.$/.exec(s);
    if (m) return '你需要拥有物品稀有度 ' + m[1].trim() + '。';
    m = /^You must own Prefixed Cubes (.+?)\.$/.exec(s);
    if (m) return '你需要拥有前缀方块 ' + m[1].trim() + '。';
    m = /^You own Item Rarity (.+?)\.$/.exec(s);
    if (m) return '你拥有物品稀有度 ' + m[1].trim() + '。';
    m = /^You own Prefixed Cubes (.+?)\.$/.exec(s);
    if (m) return '你拥有前缀方块 ' + m[1].trim() + '。';
    m = /^You must own (.+?)\.$/.exec(s);
    if (m) return '你需要拥有 ' + z(m[1].trim()) + '。';
    m = /^You own (.+?)\.$/.exec(s);
    if (m) return '你拥有 ' + z(m[1].trim()) + '。';
    m = /^You don't own the '(.+?)' upgrade$/.exec(s);
    if (m) return '你还没有「' + z(m[1].trim()) + '」升级';
    return null;
  }

  /* 聊天时间戳：'10:20 PM' → '22:20' */
  function applyClock(s) {
    var m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(s);
    if (!m) return null;
    var h = parseInt(m[1], 10) % 12;
    if (/pm/i.test(m[3])) h += 12;
    return (h < 10 ? '0' : '') + h + ':' + m[2];
  }

  /* 系列商品说明：Allows you to unbox X. This series has up to N cubes and M exclusive prefixes. */
  function zhSeriesName(name) {
    var n = name.trim();
    var hit = dict()[n];
    if (hit) return hit;
    var m = /^Cube Series #(\d+)$/.exec(n);
    if (m) return '方块系列 #' + m[1];
    m = /^(.+?) Series$/.exec(n);
    if (m) { var b2 = dict()[m[1].trim()]; if (b2) return b2 + '系列'; }
    return n;
  }

  function applySeriesBlurb(s) {
    var m = /^Allows you to unbox (.+?)\. This series has up to ([\d,]+) cubes?s?(?: and ([\d,]+) exclusive prefix(?:es)?)?\.$/.exec(s);
    if (!m) return null;
    var nm = zhSeriesName(m[1]);
    var out = '允许你开箱' + (/^[A-Za-z]/.test(nm) ? ' ' : '') + nm + '。这个系列最多包含 ' + m[2] + ' 个方块';
    if (m[3]) out += '，以及 ' + m[3] + ' 个专属前缀';
    return out + '。';
  }

  /* 外观说明：'Grants access to the \'Omega\' username cosmetic. …' 名称要过词典 */
  function applyCosmeticDesc(s) {
    var m = /^Grants access to the '(.+?)' username cosmetic\.[\s\S]*$/.exec(s);
    if (!m) return null;
    return '解锁「' + z(m[1].trim()) + '」用户名外观。可以在资料页「编辑资料」的「名字颜色」里装备。';
  }

  /* 句子里嵌专名的规则：名字统一过词典 */
  function applyNamed(s) {
    var m = /^Unbox (?:a|an) (.+?) Cube$/.exec(s);
    if (m) return '开箱一个' + zc(m[1]) + '方块';
    m = /^Obtain (?:a|an) (.+)$/.exec(s);
    if (m) return '获得一个' + zc(m[1]);
    m = /^Infuse a (.+?) cube\.$/.exec(s);
    if (m) return '注魔一个' + zc(m[1]) + '方块。';
    m = /^Auto-Spin \((ENABLED|DISABLED)\)$/.exec(s);
    if (m) return '自动旋转（' + (m[1] === 'ENABLED' ? '已启用' : '已关闭') + '）';
    m = /^(Open|Close) Series Selector(?: \((Disabled)\))?$/.exec(s);
    if (m) return (m[1] === 'Open' ? '打开' : '关闭') + '系列选择器' + (m[2] ? '（不可用）' : '');
    m = /^Unbox (?:a|an) (.+?) or rarer cube with a special pattern\.$/.exec(s);
    if (m) return '开箱一个' + zc(m[1]) + '或更稀有、带特殊花纹的方块。';
    m = /^(.+?) \(Prefix\)$/.exec(s);
    if (m) return z(m[1].trim()) + '（前缀）';
    m = /^Select (.+)$/.exec(s);
    if (m && !/^Select Items/.test(s)) return '选中' + z(m[1].trim());
    m = /^Deselect (.+)$/.exec(s);
    if (m && !/^Deselect Items/.test(s)) return '取消选中' + z(m[1].trim());
    return null;
  }

  /* 所有「骨架 + 专名」规则统一过词典 */
  function applyCaptures(s) {
    var m;
    m = /^Prefix '(.+?)' \((.+?)\) is unobtainable\.\s*(?:This prefix IS excluded from completion%?\.)?$/.exec(s);
    if (m) {
      var tail = /excluded/.test(s) ? '该前缀不计入完成度。' : '';
      return '前缀「' + z(m[1].trim()) + '」（' + m[2].trim() + '）无法获得。' + tail;
    }
    m = /^Dedicated (.+) Spinner$/.exec(s);
    if (m) return '专用' + z(m[1].trim()) + '旋转器';
    m = /^(.+) Unboxer$/.exec(s);
    if (m) return z(m[1].trim()) + '开箱器';
    m = /^(Sell|Smash) (.+?) \(([\d,]+) Cubes?\)$/.exec(s);
    if (m) return (m[1] === 'Sell' ? '出售' : '砸碎') + z(m[2].trim()) + '（共 ' + m[3] + ' 个）';
    m = /^([\d,]+) (.+?) Opened$/.exec(s);
    if (m) return '已开 ' + m[1] + ' 个 ' + zhSeriesName(m[2]);
    m = /^Obtain ([\d,]+) (.+?) Cubes\.$/.exec(s);
    if (m) return '获得 ' + m[1] + ' 个 ' + z(m[2].trim()) + '方块。';
    m = /^Unbox (.+?) ([\d,]+) Times$/.exec(s);
    if (m) return '开箱' + zhSeriesName(m[1].trim()) + ' ' + m[2] + ' 次';
    m = /^Can only be purchased in ([A-Za-z]+) \((.+)\)\.$/.exec(s);
    if (m) return '只能在 ' + (MONTHS[m[1].toLowerCase()] || m[1]) + ' 月购买（' + m[2] + '）。';
    m = /^Can only be purchased on ([A-Za-z]+)\. \((.+)\)$/.exec(s);
    if (m) return '只能在' + (WD[m[1].toLowerCase()] || m[1]) + '购买。（' + m[2] + '）';
    m = /^The current month is ([A-Za-z]+) \((.+)\)\.$/.exec(s);
    if (m) return '当前月份是 ' + (MONTHS[m[1].toLowerCase()] || m[1]) + ' 月（' + m[2] + '）。';
    m = /^The current day of the week is ([A-Za-z]+) \((.+)\)\.$/.exec(s);
    if (m) return '当前星期是' + (WD[m[1].toLowerCase()] || m[1]) + '（' + m[2] + '）。';
    return null;
  }

  function applyObtainedVia(s) {
    var m = /^Obtained via Opening (.+)$/.exec(s);
    if (!m) return null;
    return '通过开箱「' + zhSeriesName(m[1].trim()) + '」获得';
  }

  /* '7h 57m 26s' / '3d 4h' / '500ms' → 中文单位 */
  var DUR_UNIT = { y: '年', d: '天', h: '小时', m: '分', s: '秒', ms: '毫秒' };
  function applyDuration(s) {
    if (!/^\d+\s*(ms|y|d|h|m|s)( \d+\s*(ms|y|d|h|m|s))*$/.test(s)) return null;
    return s.replace(/(\d+)\s*(ms|y|d|h|m|s)\b/g, function (_, n, u) { return n + ' ' + DUR_UNIT[u]; }).trim();
  }

  /* 'Items in Cube Series #1 (33)' */
  function applyItemsIn(s) {
    var m = /^Items in (.+?) \((\d+)\)$/.exec(s);
    if (!m) return null;
    return zhSeriesName(m[1].trim()) + ' 的物品（' + m[2] + '）';
  }

  function applyRules(raw) {
    /* 统一各种不间断空格 / 细空格，避免 '49d\u00a017h…' 匹配失败 */
    var s = raw.replace(/[\u00a0\u2007\u2009\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
    /* 工具提示里的整句常被英文引号包住，先剥掉再匹配，命中后用「」还原 */
    var quoted = /^["']/.test(s) && /["']$/.test(s) && s.length > 3;
    var core = quoted ? s.slice(1, -1).trim() : s;
    var r = matchRules(core);
    if (r === null || r === undefined) return null;
    return quoted ? '「' + r + '」' : r;
  }

  function matchRules(core) {
    var s = core;
    var mat = applyMaterialName(s);
    if (mat) return mat;
    var ob = applyObtain(s);
    if (ob) return ob;
    var un = applyUnit(s);
    if (un) return un;
    var bw = applyBuyWindow(s);
    if (bw) return bw;
    var ck = applyClock(s);
    if (ck) return ck;
    var rq = applyRequire(s);
    if (rq) return rq;
    var sb = applySeriesBlurb(s);
    if (sb) return sb;
    var cd = applyCosmeticDesc(s);
    if (cd) return cd;
    var nm2 = applyNamed(s);
    if (nm2) return nm2;
    var cap = applyCaptures(s);
    if (cap) return cap;
    var ov = applyObtainedVia(s);
    if (ov) return ov;
    var ii = applyItemsIn(s);
    if (ii) return ii;
    var du = applyDuration(s);
    if (du) return du;
    var since = applySince(s);
    if (since) return since;
    var pt = applyPlaytime(s);
    if (pt) return pt;
    var stat = applyStatLine(s);
    if (stat) return stat;
    var dt = applyDateTime(s);
    if (dt) return dt;
    var bd = applyBareDate(s);
    if (bd && bd !== s) return bd;
    var credit = applyCredit(s);
    if (credit) return credit;
    var out = s, hit = false;
    for (var i = 0; i < RULES.length; i++) {
      var nx = out.replace(RULES[i][0], RULES[i][1]);
      if (nx !== out) { out = nx; hit = true; }
    }
    return hit ? out : null;
  }

  var written = null;   /* WeakMap: 节点 → 我们写过的值，防止二次翻译形成链式循环 */

  function applyText(node, remember) {
    var s = node.nodeValue;
    if (!s) return;
    if (written && written.get(node) === s) return;
    var t = s.trim();
    /* 只跳过完全没有拉丁字母的节点：中英混排节点（如「Obtained by smashing 磁性 Cubes…」）必须继续处理 */
    if (!t || !/[A-Za-z]/.test(t)) return;

    /* 数量后缀 ' (x3)' 先摘下来，翻译完再拼回去 */
    var tail = '';
    var base = t.replace(/\s\((x[\d,]+)\)$/, function (_, k) { tail = ' (' + k + ')'; return ''; });
    /* 属性条目的 '+' 前缀先摘下来，翻完再接回去 */
    var head = '';
    if (/^\+ /.test(base)) { head = '+ '; base = base.slice(2); }
    /* 图标/符号前缀（如 '✖️ Show Filters'）也先摘下来 */
    var si = 0;
    var mays = /^["'\u300c(\uff08]/.test(base) ? 0 : 1;
    while (mays && si < base.length) {
      var cc = base.charCodeAt(si);
      var ch = base.charAt(si);
      if (cc < 128 || /[0-9A-Za-z\u4e00-\u9fff]/.test(ch)) break;
      si++;
    }
    if (si > 0 && si < base.length) {
      var cut = base.slice(0, si);
      var rest = base.slice(si);
      var sp = /^\s*/.exec(rest)[0];
      head += cut + sp;
      base = rest.slice(sp.length);
    }

    var v = dict()[base];
    if (v === undefined && /:$/.test(base)) {
      var bare = dict()[base.slice(0, -1).trim()];
      if (bare) v = bare + '：';
    }
    if (v === undefined) {
      var qm = /^["']([\s\S]+)["']$/.exec(base);
      if (qm) { var inner = dict()[qm[1].trim()]; if (inner) v = '「' + inner + '」'; }
    }
    /* 'The Octacube' 这类带冠词的专名：冠词去掉，名字本身已有译名 */
    if (v === undefined && /^The /.test(base)) {
      var noThe = dict()[base.slice(4)];
      if (noThe) v = noThe;
    }
    var out = null;
    /* 词典优先；词典没有再用规则（'Unbox (x1)' 这类需要整串匹配） */
    var rFull = (dict()[t] === undefined) ? applyRules(t) : null;
    if (rFull !== null && rFull !== undefined) {
      out = (s !== t) ? s.replace(t, rFull) : rFull;
    } else if (v !== undefined && v !== null && v !== t) {
      out = (base !== t || head) ? head + v + tail : s.replace(t, v);
    } else {
      var r = applyRules(base);
      if (r !== null && r !== undefined) {
        out = (base !== t || head) ? head + r + tail : ((s !== t) ? s.replace(t, r) : r);
      }
    }
    if (out === null || out === undefined) return;
    node.nodeValue = out;
    if (!written) { try { written = new WeakMap(); } catch (e) { written = null; } }
    if (written) written.set(node, out);
    if (remember && tracked.length < 3000 && !(seen && seen.has(node))) {
      if (!seen) { try { seen = new WeakSet(); } catch (e) { seen = null; } }
      if (seen) { seen.add(node); tracked.push(node); stats.tracked = tracked.length; }
    }
  }

  function applyAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      var raw = el.getAttribute(a);
      if (!raw) continue;
      var t = raw.trim();
      var hit = dict()[t];
      if (hit && hit !== t) { el.setAttribute(a, hit); continue; }
      var r = applyRules(raw);
      if (r) el.setAttribute(a, r);
    }
  }

  function walk(root, remember) {
    if (!root) return;
    if (root.nodeType === 3) { applyText(root, remember); return; }
    if (root.nodeType !== 1) return;
    applyAttrs(root);
    for (var c = root.firstChild; c; c = c.nextSibling) walk(c, remember);
  }

  function full() {
    if (lang() === 'en') return;
    try { walk(document.body, true); } catch (e) { stats.lastError = String(e && e.message); }
    translateWordSpans();
  }

  function onMutations(muts) {
    if (lang() === 'en') return;
    try {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'characterData') { applyText(m.target, true); continue; }
        var add = m.addedNodes;
        for (var j = 0; j < add.length; j++) walk(add[j], true);
      }
      stats.runs++;
    } catch (e) { stats.lastError = String(e && e.message); }
  }

  function tick() {
    if (lang() !== 'en' && !document.hidden) {
      var live = [];
      for (var i = 0; i < tracked.length; i++) {
        var n = tracked[i];
        if (!n || !n.isConnected) continue;
        applyText(n, false);
        live.push(n);
      }
      if (live.length !== tracked.length) { tracked = live; stats.tracked = live.length; }
    }
    translateWordSpans();
  }

  /* 富文本高亮词是「每个字母一个 span」（.swrd > .sltr），整词词典命中时把整词换掉 */
  function translateWordSpans() {
    var hits = 0;
    var els = document.querySelectorAll('.swrd');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-cco-zh')) continue;
      var t = (el.textContent || '').trim();
      if (!t || !/[A-Za-z]/.test(t)) continue;
      var v = dict()[t];
      if (v === undefined) v = zc(t);
      if (v === undefined || v === null) continue;
      el.textContent = v;
      el.setAttribute('data-cco-zh', '1');
      hits++;
    }
    if (hits) stats.words = (stats.words || 0) + hits;
  }

  window.__CCO_TRANSLATE = full;
  var pending = 0;
  function schedule() {
    if (pending) return;
    pending = setTimeout(function () { pending = 0; if (!document.hidden) full(); }, 120);
  }
  ['click', 'pointerup', 'keydown', 'wheel', 'input'].forEach(function (ev) {
    document.addEventListener(ev, schedule, true);
  });

  var mo = new MutationObserver(onMutations);
  function start() {
    stats.started = true;
    full();
    try { mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true }); stats.attached = true; } catch (e) {}
    setInterval(function () { if (lang() !== 'en' && !document.hidden) full(); }, 1200);
    setInterval(tick, 400);
  }
  /* 教程遮罩卡死时的逃生阀：存档界面存在、但教程文本连续 8 秒缺失 → 放行点击 */
  var stuckSince = 0;
  setInterval(function () {
    var onSaveScreen = !!document.querySelector('.localsavefilecontainer');
    var bg = document.querySelector('.tutorialbackground');
    var boxEl = document.querySelector('.tutorialtextboxcontent');
    var hasText = boxEl && (boxEl.innerText || '').trim().length > 0;
    if (onSaveScreen && bg && !hasText) {
      if (!stuckSince) stuckSince = Date.now();
      else if (Date.now() - stuckSince > 8000) {
        bg.style.pointerEvents = 'none';
        document.querySelectorAll('[class*="tutorial"]').forEach(function (e) {
          if (e.style) e.style.pointerEvents = 'none';
        });
        if (!stats.escape) { stats.escape = true; console.warn('[CCO] 教程遮罩卡死，已放行点击'); }
      }
    } else {
      stuckSince = 0;
    }
  }, 1000);

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();