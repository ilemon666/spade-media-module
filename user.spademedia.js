// Rex 模块：MetArt × PikPak v1.2.9
// MetArt 最新影片：目录来自 MetArt 官网，点播走你自己的服务——
// 服务找磁力、转存 PikPak，再出流。服务地址不在文件里写死，装好后在模块设置里
// 的“服务地址”自己填一次（你的 Worker 地址）；填好打开一次列表，地址就记住了，
// 详情页直接用。凭证（PikPak 账号）只存在你自己 Cloudflare 账号的 Secret 里，不进这个模块。
// v1.2.9（2026-12-02）：loadResource 非 ready 不再 throw，返回一条占位流卡
//    （抄 Catpaw：全部线路失败时不抛错，返回带原因+下一步的卡片；url 留空 ""，
//    是 Catpaw 已解密文件里的原样做法）。没下过的片打开详情页时转存其实已经
//    开始了，以前界面上只显示 Rex 自带的“未加载到相关资源”，现在显示
//    “正在转存 · 约 2–5 分钟后可播”。文案按实话写：转存是打开详情页时 Rex
//    调 loadResource 触发的，不写“点播放开始转存”。与 Watch v1.3.2 /
//    X v1.2.5 的 loadResource 逻辑一致。
// v1.2.8（2026-12-02）：loadResource 只认自家编号（metartintimate.com 图集
//    地址）：Rex 开详情页会问遍所有已装流模块，别家链接进来直接拒，不问
//    Worker、不触发任何下载。抄 comet-lite v1.1.2。
// v1.2.7（2026-12-01）：详情页加模特卡 + 她的其他作品，点卡进她的全部作品页
//    （20 部一页，末尾“下一页”）；服务端 /catalog?model= 本来就有，没动。
// v1.2.6（2026-12-02）：
//  - 魔法词诊断：搜索框输“检测”（或“诊断”“访问检测”）就返回一张健康卡——
//    Worker 版本、PikPak 登录状态、库索引数量和更新时间、封面索引数，点卡片进详情
//    看同一份。以后播不了先搜一下，十秒钟定位是 PikPak 掉了还是没磁力。
//    服务同步升到 v1.2.9（/health 加诊断字段；流名带媒体标签）。
// v1.2.5（2026-12-02）：
//  - 失败占位卡：服务端 /stream 现在对非 ready 状态都带 code、message、nextStep，
//    详情页直接拿来显示（状态 + 下一步），不再是干巴巴的“未加载到相关资源”；
//    /stream 报错（比如 PikPak 登录失效）时详情页也显示原因，不再静默吞掉。
//    服务同步升到 v1.2.8（标题归一化 + 统一错误码）。
// v1.2.4（2026-12-01）：
//  - 修“第二天再播显示失效”：PikPak 直链是签名的、约 2 天过期，Rex 播放器会把解析后
//    的直链缓存下来第二天接着用，过期就失效。改法：播放地址每次都挂新鲜时间戳——
//    服务端 /stream 回的 /playback 地址自带时间戳，模块在 loadDetail/loadResource
//    里再挂一次当前时间戳，Rex 每次都认成新地址、重新走 /playback 拿新鲜直链。
//    服务同步升到 v1.2.5（/stream 的地址自带时间戳）。
// v1.2.3（2026-11-30）：
//  - 封面彻底改走服务端：v1.2.1/v1.2.2 想用 Widget.storage 把列表封面带到详情页，
//    但 Rex 的 storage 在这条路上不可靠（完整 URL 当 key 存取失效，安全短 key 也没救回来），
//    图片还是全挂。改法：服务端建目录/搜索时把每部真封面按图集地址存进 KV 封面索引
//    （poster:index），/scene 优先查索引拿封面，查不到才抓图集页。模块不再存封面，
//    详情页直接用 /scene 给的封面。服务同步升到 v1.2.3。
// v1.2.2（2026-11-30）：
//  - 修 v1.2.1 的回归：v1.2.1 把封面按完整 URL 当 key 存进 Widget.storage，
//    但 Rex 的 storage key 不能含 :// 和 /，存取失效，详情页拿不到列表封面，
//    而 /scene 又改成只认双 hash 一致（对不上就返回空封面），两边一空，详情图全挂。
//    改法：用图集地址里的模特+日期+标题拼安全短 key（poster:模特_日期_标题），
//    只含字母数字下划线。列表封面仍优先用。
// v1.2.1（2026-11-30）：
//  - 修封面会变的问题：列表封面（目录 API / 卡片给的真封面）是对的，详情页的 /scene
//    封面是错的——图集页抓取会拿到全站通用图，所有片子都变成同一张。改法：列表生成
//    时把封面按链接存起来，详情页优先用列表那张；/scene 的封面只在列表没存时才用。
// v1.2.0（2026-11-30）：
//  - Top 精选拆成三个真正的排行窗口：评分最高 / 最多观看 / 最多收藏。找到真数据源了——
//    MetArt 新站的 JSON API（metart.com/api/movies，order=RATING/VIEWS/FAVORITES），
//    一页 60 部，总共 2374 部，三个榜是真不同的列表。服务端 /catalog 的 sort 走这个
//    API，不再抓 guest 站（guest 站的 ?by= 根本不排序，三榜返回同一份 32 部）。
//  - 排行列表项带真实数字：评分 / 观看数 / 收藏数显示在简介里。
// v1.1.1（2026-11-30）：按你的要求，服务地址不再写死在文件里，改由你在模块设置里自己填。
// v1.0.3（2026-11-30）：详情页直接给 videoUrl 才是播放键。Rex 的播放资源只认 TMDB/IMDb
// 身份，MetArt 没有，所以按需解析卡和流卡片都出不来。改法：loadDetail 打开详情页时就
// 查 /stream，好了就把直链挂成 videoUrl（Rex 直接给播放键，点就播）；还没好就把状态
// 写进简介，重新打开本页时再查。注意：打开详情页会触发新片的转存（和第一次点播放
// 是一回事），库里已有的片打开就是 ready，一点就播。其余同 v1.0.2。
// 同版还修了一个真 bug：Rex 的存储 API 是 Widget.storage.get/set，不是 getItem/setItem
// （后者在 Rex 里不存在）。loadDetail 里没加 try 的 getItem 一直在抛错，导致详情页
// 在 Rex 里根本没跑完——这才是之前详情页始终出不来播放键的直接原因.

var WidgetMetadata = {
  id: "user.metartpikpak",
  title: "MetArt × PikPak",
  version: "1.2.9",
  requiredVersion: "0.0.7",
  description: "MetArt 最新影片，点播走自己的 PikPak 服务：服务找磁力、转存 PikPak，再出流。",
  globalParams: [
    { name: "serviceBase", title: "服务地址（Worker 地址）", type: "input", value: "" },
  ],
  modules: [
    {
      id: "latest", title: "最新影片", functionName: "loadLatest", cacheDuration: 21600,
      params: [
        { name: "page", title: "页码", type: "page" },
        { name: "kind", title: "类型", type: "enumeration", value: "movie", enumOptions: [
          { title: "影片", value: "movie" },
          { title: "图集", value: "gallery" },
          { title: "全部", value: "all" },
        ] },
        { name: "period", title: "年份", type: "enumeration", value: "latest", enumOptions: [
          { title: "最新", value: "latest" },
          { title: "2026", value: "2026" },
          { title: "2025", value: "2025" },
          { title: "2024", value: "2024" },
          { title: "2023", value: "2023" },
          { title: "2022", value: "2022" },
          { title: "2021", value: "2021" },
          { title: "2020", value: "2020" },
        ] },
      ],
    },
    {
      id: "top_rated", title: "评分最高", functionName: "loadTopRated", cacheDuration: 86400,
      params: [
        { name: "page", title: "页码", type: "page" },
      ],
    },
    {
      id: "most_viewed", title: "最多观看", functionName: "loadMostViewed", cacheDuration: 86400,
      params: [
        { name: "page", title: "页码", type: "page" },
      ],
    },
    {
      id: "most_favorite", title: "最多收藏", functionName: "loadMostFavorite", cacheDuration: 86400,
      params: [
        { name: "page", title: "页码", type: "page" },
      ],
    },
    { id: "loadResource", title: "播放资源", functionName: "loadResource", type: "stream", cacheDuration: 60 },
  ],
  search: {
    id: "search", title: "搜索", functionName: "search",
    params: [
      { name: "keyword", title: "关键词", type: "input", value: "" },
      { name: "page", title: "页码", type: "page" },
    ],
  },
};

function base(params) {
  var b = String((params && params.serviceBase) || "").trim().replace(/\/+$/, "");
  if (!b) throw new Error("先在模块设置里填服务地址（你的 Worker 地址）");
  if (!/^https?:\/\//.test(b)) throw new Error("服务地址要以 http:// 或 https:// 开头");
  return b;
}
function fmtNum(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
// 播放地址每次都挂个新鲜时间戳：PikPak 直链是签名的、会过期（约 2 天），Rex 播放器
// 会把解析后的直链缓存下来第二天接着用，过期就显示失效。地址每次都不一样，Rex 就
// 认成新地址、重新走 /playback 拿新鲜直链，不会用旧的。
function freshPlayUrl(u) {
  u = String(u || "");
  if (!u) return u;
  var sep = u.indexOf("?") >= 0 ? "&" : "?";
  return u + sep + "t=" + Date.now();
}
function toItem(c) {
  var sub = (c.modelName || c.model || "") + (c.date ? " · " + c.date : "");
  // 排行列表项带真实数字（最新/搜索没有这些字段，就只显示模特+日期）。
  var stats = "";
  if (typeof c.rating === "number") stats += "评分 " + c.rating.toFixed(2);
  if (typeof c.views === "number") stats += (stats ? " · " : "") + fmtNum(c.views) + " 次观看";
  if (typeof c.favorites === "number") stats += (stats ? " · " : "") + fmtNum(c.favorites) + " 收藏";
  return {
    id: c.id, type: "url", link: c.url || c.id,
    title: c.title + (c.kind === "gallery" ? "（图集）" : ""),
    subtitle: sub, description: stats || sub,
    posterPath: c.poster || "",
    releaseDate: c.date || "",
  };
}
async function getJson(url) {
  var r = await Widget.http.get(url);
  var d = r && r.data;
  if (typeof d === "string") {
    try { d = JSON.parse(d); } catch (e) { throw new Error("服务返回的不是 JSON"); }
  }
  if (!d || typeof d !== "object") throw new Error("服务返回为空");
  if (d.ok === false) throw new Error(d.error || "服务报错");
  return d;
}

async function loadCatalog(params, sort) {
  var b = base(params);
  try { Widget.storage.set("serviceBase", b); } catch (e) {}
  var page = parseInt(params.page || "1", 10);
  if (isNaN(page) || page < 1) page = 1;
  var kind = String(params.kind || "movie");
  var period = String(params.period || "latest");
  var url = b + "/catalog?kind=" + encodeURIComponent(kind) + "&period=" + encodeURIComponent(period) + "&sort=" + encodeURIComponent(sort) + "&page=" + page;
  var d = await getJson(url);
  if (!Array.isArray(d.items)) throw new Error("服务没给目录");
  return d.items.map(toItem);
}

// 最新影片：period 是 latest 或某个年份（2026、2025……），kind 是影片/图集/全部。
async function loadLatest(params) {
  return loadCatalog(params, "latest");
}

// 评分最高：走新站 API 的 RATING 榜（60 部/页，总共 2374 部）。
async function loadTopRated(params) {
  var p = { page: params.page, kind: "movie", period: "latest", serviceBase: params.serviceBase };
  return loadCatalog(p, "top_rated");
}

// 最多观看：走新站 API 的 VIEWS 榜。
async function loadMostViewed(params) {
  var p = { page: params.page, kind: "movie", period: "latest", serviceBase: params.serviceBase };
  return loadCatalog(p, "most_viewed");
}

// 最多收藏：走新站 API 的 FAVORITES 榜。
async function loadMostFavorite(params) {
  var p = { page: params.page, kind: "movie", period: "latest", serviceBase: params.serviceBase };
  return loadCatalog(p, "most_favorite");
}

// 诊断卡（v1.2.6）：把 /health 的 JSON 翻译成一眼能看懂的卡片。
function diagCard(h) {
  var pik = h.pikpak === "ok" ? "正常"
    : h.pikpak === "auth_failed" ? "已失效（打开 /oauth/start 重新授权）" : "异常";
  var libCount = (h.lib && typeof h.lib.count === "number") ? h.lib.count + " 部" : "未知";
  var upd = "";
  if (h.lib && h.lib.updatedAt) {
    var d = new Date(h.lib.updatedAt);
    upd = "（更新于 " + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
      + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + "）";
  }
  var posters = (typeof h.posters === "number") ? h.posters + " 张" : "未知";
  var lines = "版本：" + (h.version || "?")
    + "\nPikPak 登录：" + pik
    + "\n库索引：" + libCount + upd
    + "\n封面索引：" + posters;
  return {
    id: "diag:health", type: "url", link: "diag:health",
    title: "服务状态" + (h.pikpak === "ok" ? " · 正常" : " · 有问题"),
    subtitle: "PikPak 登录" + (h.pikpak === "ok" ? "正常" : "已失效") + " · 库 " + libCount,
    description: lines, posterPath: "", releaseDate: "",
  };
}

async function search(params) {
  var b = base(params);
  try { Widget.storage.set("serviceBase", b); } catch (e) {}
  var kw = String(params.keyword || "").trim();
  if (!kw) return [];
  // 魔法词：搜“检测”不搜片，直接出健康卡。
  if (kw === "检测" || kw === "诊断" || kw === "访问检测") {
    var h = await getJson(b + "/health");
    return [diagCard(h)];
  }
  var page = parseInt(params.page || "1", 10);
  if (isNaN(page) || page < 1) page = 1;
  var url = b + "/search?q=" + encodeURIComponent(kw) + "&page=" + page;
  var d = await getJson(url);
  if (!Array.isArray(d.items)) throw new Error("服务没给搜索结果");
  return d.items.map(toItem);
}

// 服务端失败占位卡：状态 + 下一步，显示在详情简介最前面。
// 服务端 v1.2.8 起 /stream 的非 ready 状态都带 message 和 nextStep，
// 这里直接用；老服务端没有这两个字段时用本地文案兜底。
function statusCard(s) {
  var msg = String((s && s.message) || "");
  var next = String((s && s.nextStep) || "");
  if (!msg) {
    if (s.status === "downloading") msg = "正在转存 PikPak。";
    else if (s.status === "not_found") msg = "没找到这部的磁力。";
    else if (s.status === "error") msg = "服务出错了。";
    else msg = "暂时没有可播的流。";
  }
  if (!next) {
    if (s.status === "downloading") next = "约 2–5 分钟后重新打开本页就播。";
    else if (s.status === "not_found") next = "可以换个标题再搜，或等种子出现。";
    else if (s.status === "error") next = "重新打开本页再试一次。";
  }
  var out = "状态：" + msg;
  if (next) out += "\n下一步：" + next;
  return out;
}

// 占位流卡（v1.2.9，抄 Catpaw）：loadResource 非 ready 时不抛错，返回一条带
// 原因+下一步的卡片，Rex 的资源区就显示它，而不是自带的“未加载到相关资源”。
// url 留空 ""——Catpaw 已解密文件里的原样做法（{name, description, url:""}），
// 这张卡点不了播，只当状态卡看。没下过的片打开详情页时转存已经开始了，
// 卡片按实际行为写，不写“点播放开始转存”。与 Watch v1.3.2 / X v1.2.5 一致。
function placeholderCard(s) {
  var st = String((s && s.status) || "");
  var code = String((s && s.code) || "");
  if (st === "downloading") {
    return { name: "正在转存 · 约 2–5 分钟后可播", url: "",
      description: "状态：正在转存云端，打开本页时已开始。\n下一步：约 2–5 分钟后重新打开本页就播。" };
  }
  if (st === "not_started") {
    return { name: "还没开始转存", url: "",
      description: "状态：还没开始转存。\n下一步：打开本页时已开始转存，约 2–5 分钟后重新打开本页就播。" };
  }
  if (st === "not_found" && code === "NO_VIDEO") {
    return { name: "这是写真，没有视频", url: "", description: statusCard(s) };
  }
  if (st === "not_found") {
    return { name: "没找到磁力", url: "", description: statusCard(s) };
  }
  if (st === "error") {
    return { name: "服务出错了", url: "", description: statusCard(s) };
  }
  return { name: "暂时没有可播的流", url: "", description: statusCard(s) };
}

async function loadDetail(link) {
  // loadDetail 只收到 link 字符串；服务地址从模块设置里读不到，这里先从缓存里取
  // （打开一次列表时存的）；取不到就提示先打开列表。
  var b = Widget.storage.get("serviceBase") || "";
  if (!b) throw new Error("先打开一次最新影片列表（服务地址存在模块设置里），再点详情");
  b = b.replace(/\/+$/, "");
  // 诊断卡点进来：直接显示健康卡，不走 /scene。
  if (link === "diag:health") {
    var h = await getJson(b + "/health");
    return diagCard(h);
  }
  // 模特作品页：link 形如 model:<slug> 或 model:<slug>:<页码>，点详情页的模特卡进来。
  if (link.indexOf("model:") === 0) {
    return await loadModelPage(b, link);
  }
  var d = await getJson(b + "/scene?u=" + encodeURIComponent(link));
  var item = {
    id: d.id || link, type: "url", link: d.url || link,
    title: d.title || "",
    subtitle: (d.model || "") + (d.date ? " · " + d.date : ""),
    description: d.description || "",
    posterPath: d.poster || "",
    releaseDate: d.date || "",
  };
  // 详情页就是播放入口：查一下这部在 PikPak 里好了没。好了就把直链挂成 videoUrl，
  // Rex 会直接给播放键；还没好就把服务端的失败占位卡（状态 + 下一步）写进简介最前面，
  // 重新打开本页时会再查。注意：打开详情页会触发新片的转存（和第一次点播放是一回事）。
  try {
    var s = await getJson(b + "/stream?u=" + encodeURIComponent(link));
    if (s.status === "ready" && Array.isArray(s.streams) && s.streams.length) {
      var u = String(s.streams[0].url || "");
      if (u.charAt(0) === "/") u = b + u;
      item.videoUrl = freshPlayUrl(u);
      if (s.streams[0].name) item.subtitle = (item.subtitle ? item.subtitle + " · " : "") + s.streams[0].name;
    } else if (s.status) {
      item.description = statusCard(s) + (item.description ? "\n" + item.description : "");
    }
  } catch (e) {
    // 流状态查不到也显示原因，不再静默：比如 PikPak 登录失效，简介里会写清楚。
    item.description = "状态：服务暂时查不到这部的播放状态（" + (e && e.message ? e.message : "未知错误") + "）\n下一步：重新打开本页再试一次。" + (item.description ? "\n" + item.description : "");
  }
  // 模特入口（v1.2.7）：详情页下面挂模特卡 + 她别的作品。点模特卡进她的全部作品。
  // 查不到也不影响详情页本身（try 包住）。
  try {
    var mSlug = String(d.model || "").trim().toLowerCase();
    if (mSlug) {
      var mCat = await getJson(b + "/catalog?model=" + encodeURIComponent(mSlug) + "&page=1");
      if (mCat && Array.isArray(mCat.items) && mCat.items.length) {
        var mTotal = mCat.total || mCat.items.length;
        var mName = (mCat.items[0] && (mCat.items[0].modelName || mCat.items[0].model)) || d.modelName || mSlug;
        var person = {
          id: "model:" + mSlug, type: "person", mediaType: "person",
          link: "model:" + mSlug, title: mName, name: mName,
          subtitle: "全部作品 · " + mTotal + " 部",
          avatar: d.poster || "", avatarUrl: d.poster || "", posterPath: d.poster || "",
        };
        var rel = [person];
        for (var ri = 0; ri < mCat.items.length && rel.length < 10; ri++) {
          var rc = mCat.items[ri];
          if (String(rc.url || rc.id || "") === String(d.url || link)) continue;
          rel.push(toItem(rc));
        }
        item.relatedItems = rel;
      }
    }
  } catch (e) { /* 模特栏失败不影响详情页 */ }
  return item;
}

// 模特作品页（v1.2.7，详情页的模特卡点进来）：返回一个作品列表页，20 部一页，
// 多了在末尾挂一个“下一页”接着翻。link 形如 model:<slug> 或 model:<slug>:<页码>。
async function loadModelPage(b, link) {
  var parts = String(link).split(":");
  var slug = (parts[1] || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  var page = parseInt(parts[2] || "1", 10);
  if (!slug) throw new Error("模特不存在");
  if (isNaN(page) || page < 1) page = 1;
  var d = await getJson(b + "/catalog?model=" + encodeURIComponent(slug) + "&page=" + page);
  if (!Array.isArray(d.items) || !d.items.length) throw new Error("这个模特还没有作品");
  var mName = (d.items[0] && (d.items[0].modelName || d.items[0].model)) || slug;
  var total = d.total || d.items.length;
  var pages = Math.max(1, Math.ceil(total / 20));
  var kids = d.items.map(toItem);
  if (page < pages) {
    kids.push({
      id: "model:" + slug + ":" + (page + 1), type: "url",
      link: "model:" + slug + ":" + (page + 1),
      title: "下一页 ›", subtitle: "第 " + (page + 1) + " 页 / 共 " + pages + " 页",
      posterPath: "", releaseDate: "",
    });
  }
  return {
    id: "model:" + slug, type: "url", mediaType: "albumList", link: link,
    title: mName,
    subtitle: "共 " + total + " 部" + (pages > 1 ? " · 第 " + page + " / " + pages + " 页" : ""),
    posterPath: (d.items[0] && d.items[0].poster) || "",
    releaseDate: "",
    childItems: kids,
  };
}

async function loadResource(params) {
  var b = base(params);
  var link = String(params.link || params.id || "");
  if (!link) throw new Error("没有影片地址");
  // 只认自家编号：Rex 开详情页会问遍所有已装流模块，别家链接进来直接拒，
  // 不问 Worker、不触发任何下载。2026-12-02 串台：X 拿 Watch 的 w: 链接
  // 去问 X Worker 并下了 I'm Filming Myself For You；修法抄 comet-lite v1.1.2。
  if (link.indexOf("https://www.metartintimate.com/") !== 0) throw new Error("这部不是 MetArt 的影片，找不到流");
  // 把服务地址记下来给 loadDetail 用（它收不到 params）
  try { Widget.storage.set("serviceBase", b); } catch (e) {}
  var url = b + "/stream?u=" + encodeURIComponent(link);
  var d = await getJson(url);
  if (d.status === "ready" && Array.isArray(d.streams) && d.streams.length) {
    return d.streams.map(function (s) {
      var u = String(s.url || "");
      if (u.charAt(0) === "/") u = b + u;
      return {
        name: s.name || "PikPak",
        url: freshPlayUrl(u),
        description: s.description || "",
        behaviorHints: s.behaviorHints || {},
      };
    });
  }
  // 非 ready 不抛错（v1.2.9）：返回占位流卡，Rex 资源区显示状态+下一步，
  // 而不是自带的“未加载到相关资源”。url 留空是 Catpaw 的原样做法。
  return [placeholderCard(d)];
}
