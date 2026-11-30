// Rex 模块：MetArt × PikPak v1.2.2
// MetArt 最新影片：目录来自 MetArt 官网，点播走你自己的服务——
// 服务找磁力、转存 PikPak，再出流。服务地址不在文件里写死，装好后在模块设置里
// 的“服务地址”自己填一次（你的 Worker 地址）；填好打开一次列表，地址就记住了，
// 详情页直接用。凭证（PikPak 账号）只存在你自己 Cloudflare 账号的 Secret 里，不进这个模块。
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
  version: "1.2.2",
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
// 详情页只收到 link 字符串，封面要靠 Widget.storage 从列表带过去。
// 注意：storage 的 key 不能用完整 URL（含 :// 和 /，Rex 里存取会失效），
// 用图集地址里的模特+日期+标题拼一个安全的短 key。
function posterKey(link) {
  var m = String(link || "").match(/\/model\/([a-z0-9-]+)\/(?:movie|gallery)\/([0-9]{8})\/([A-Z0-9_]+)/);
  if (!m) return "";
  return "poster:" + m[1] + "_" + m[2] + "_" + m[3];
}
function toItem(c) {
  var sub = (c.modelName || c.model || "") + (c.date ? " · " + c.date : "");
  // 排行列表项带真实数字（最新/搜索没有这些字段，就只显示模特+日期）。
  var stats = "";
  if (typeof c.rating === "number") stats += "评分 " + c.rating.toFixed(2);
  if (typeof c.views === "number") stats += (stats ? " · " : "") + fmtNum(c.views) + " 次观看";
  if (typeof c.favorites === "number") stats += (stats ? " · " : "") + fmtNum(c.favorites) + " 收藏";
  // 列表封面就是对的（目录 API / 卡片给的真封面）。先把它按安全短 key 存起来，
  // 详情页优先用这张，别用 /scene 那边抓来的——/scene 的图集页抓取会拿到全站通用图。
  try { var pk = posterKey(c.url || c.id); if (pk && c.poster) Widget.storage.set(pk, c.poster); } catch (e) {}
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

async function search(params) {
  var b = base(params);
  try { Widget.storage.set("serviceBase", b); } catch (e) {}
  var kw = String(params.keyword || "").trim();
  if (!kw) return [];
  var page = parseInt(params.page || "1", 10);
  if (isNaN(page) || page < 1) page = 1;
  var url = b + "/search?q=" + encodeURIComponent(kw) + "&page=" + page;
  var d = await getJson(url);
  if (!Array.isArray(d.items)) throw new Error("服务没给搜索结果");
  return d.items.map(toItem);
}

async function loadDetail(link) {
  // loadDetail 只收到 link 字符串；服务地址从模块设置里读不到，这里先从缓存里取
  // （打开一次列表时存的）；取不到就提示先打开列表。
  var b = Widget.storage.get("serviceBase") || "";
  if (!b) throw new Error("先打开一次最新影片列表（服务地址存在模块设置里），再点详情");
  b = b.replace(/\/+$/, "");
  var d = await getJson(b + "/scene?u=" + encodeURIComponent(link));
  // 详情封面优先用列表里存的那张（目录给的真封面）；/scene 的封面只在列表没存时才用。
  var listPoster = "";
  try { var pk2 = posterKey(link); if (pk2) listPoster = Widget.storage.get(pk2) || ""; } catch (e) {}
  var item = {
    id: d.id || link, type: "url", link: d.url || link,
    title: d.title || "",
    subtitle: (d.model || "") + (d.date ? " · " + d.date : ""),
    description: d.description || "",
    posterPath: listPoster || d.poster || "",
    releaseDate: d.date || "",
  };
  // 详情页就是播放入口：查一下这部在 PikPak 里好了没。好了就把直链挂成 videoUrl，
  // Rex 会直接给播放键；还没好就把状态写进简介，重新打开本页时会再查。
  // 注意：打开详情页会触发新片的转存（和第一次点播放是一回事）。
  try {
    var s = await getJson(b + "/stream?u=" + encodeURIComponent(link));
    if (s.status === "ready" && Array.isArray(s.streams) && s.streams.length) {
      var u = String(s.streams[0].url || "");
      if (u.charAt(0) === "/") u = b + u;
      item.videoUrl = u;
      if (s.streams[0].name) item.subtitle = (item.subtitle ? item.subtitle + " · " : "") + s.streams[0].name;
    } else if (s.status === "downloading") {
      item.description = "正在转存 PikPak，约 2–5 分钟后重新打开本页就播。" + (item.description ? "\n" + item.description : "");
    } else if (s.status === "not_found") {
      item.description = "没找到这部的磁力。" + (item.description ? "\n" + item.description : "");
    }
  } catch (e) {
    // 流状态查不到也不影响看详情；播放键等下次打开时再试。
  }
  return item;
}

async function loadResource(params) {
  var b = base(params);
  var link = String(params.link || params.id || "");
  if (!link) throw new Error("没有影片地址");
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
        url: u,
        description: s.description || "",
        behaviorHints: s.behaviorHints || {},
      };
    });
  }
  if (d.status === "downloading") {
    throw new Error(d.message || "正在转存 PikPak，约 2–5 分钟后再点一次就播。");
  }
  if (d.status === "not_found") {
    throw new Error(d.message || "没找到这部的磁力。");
  }
  throw new Error((d && d.message) || "服务没给出流。");
}
