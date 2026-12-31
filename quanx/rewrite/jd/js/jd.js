// 本地 v2（2026-12-31）：挑入上游 v26 秒送修复（JDCronet 显式关闭+版本号微增）、v28 我的页去「新到券」横条
//      （personInfoAsync 本地回空、资产栏推广项去除、足迹收藏关注买过整排保留）、v31 上滑搜索框去除；
//      资产卡片换模板/收藏关注悬浮窗/种草分栏需扩 MITM 范围，QuanX 收窄版不带
(function () {
  var url = ($request && $request.url) || "";
  var m = url.match(/[?&]functionId=([^&#]+)/);
  var fid = m ? m[1] : "";
  if (!fid && typeof $request === "object" && $request && typeof $request.body === "string") {
    var bm = $request.body.match(/functionId["']?\s*[:=]\s*["']?([A-Za-z0-9_]+)/);
    if (bm) fid = bm[1];
  }

  var args = { popup: true, home_float: true, mine_promo: true, mine_finance: true, mine_game: true, mine_news: true, mine_popup: true };
  if (typeof $argument === "object" && $argument !== null) {
    for (var k in args) {
      if (k in $argument) args[k] = $argument[k] === true || $argument[k] === "true" || $argument[k] === 1;
    }
  }
  if (typeof $response === "undefined") {
    if (/^(?:start|welcomeHome|personinfoBusiness|basicConfig)$/.test(fid) && $request.headers) {
      var h = $request.headers;
      ["j-e-c", "J-E-C", "j-e-h", "J-E-H", "available-dictionary", "Available-Dictionary"].forEach(function (k) { delete h[k]; });
      return $done({ headers: h });
    }
    if (!args.popup) return $done({});
    var LOCAL = [
      [/^(?:queryPagePopWindow|babelGetGuideTips|getWidgetV\d+|stationPullService|pendant|videoRedPacket|hourOrder_entrance_bubble|discoverCorner\w*|bottomNavigationCorner\w*)$/,
        '{"code":"0","subCode":"0","isShow":"0","msg":"success","result":{},"success":true}'],
      [/^cornerCarousel$/, '{"code":"0","bizCode":"0","message":"success","data":{"cornerInfoList":[]}}'],
      [/^getBubbleInfo$/, '{"code":"0","result":[]}'],
      [/^searchBoxWord$/, '{"code":"0","data":[],"list":[]}'],
      [/^personInfoAsync$/, '{"code":0,"data":{},"message":"success"}']
    ];
    for (var i = 0; i < LOCAL.length; i++) {
      if (LOCAL[i][0].test(fid)) {
        if (typeof $task !== "undefined") return $done({ status: "HTTP/1.1 200 OK", headers: { "Content-Type": "application/json" }, body: LOCAL[i][1] });
        return $done({ response: { status: 200, headers: { "Content-Type": "application/json" }, body: LOCAL[i][1] } });
      }
    }
    return $done({});
  }

  var body = typeof $response.body === "string" ? $response.body : "";
  if (!body || body.charAt(0) !== "{") return $done({});
  if (!fid) {
    if (/JDCronet|threeInOneFloorCacheOpt/.test(body)) fid = "basicConfig";
    else if (/threeInOneFloor|behaviorFloor|personinfoBusiness/.test(body)) fid = "personinfoBusiness";
    else if (/showTimesDaily/.test(body)) fid = "start";
    else if (/floatLayer|promotionTabs/.test(body) && /welcomeHome|floorList/.test(body)) fid = "welcomeHome";
    else return $done({});
  }
  if (fid === "welcomeHome" && !/floatLayer|promotionTabs|calender|skinConfig|pullDownFloor|webViewFloorList/.test(body)) return $done({});
  if (fid === "personinfoBusiness" && !/bigSaleFloor|recommendFloor|plusFloor|newUserFloor|joyFloor|gameFloor|loanFloor|financeFloor|newsFloor|noticeFloor|commonPopup|floatLayer|behaviorFloor|threeInOneFloor|walletFloor|simpleCardFloor/.test(body)) return $done({});

  var obj;
  try { obj = JSON.parse(body); } catch (e) { return $done({}); }
  if (!obj || typeof obj !== "object") return $done({});

  var changed = false;
  function del(o, keys) {
    var hit = false;
    if (o && typeof o === "object") {
      for (var i = 0; i < keys.length; i++) {
        if (keys[i] in o) { delete o[keys[i]]; hit = true; }
      }
    }
    return hit;
  }

  if (fid === "basicConfig") {
    var d = obj.data;
    if (d && typeof d === "object") {
      // v26：光删不管用（App 接着用以前存下的），要同时写明「关」
      if (d.JDCronet) {
        if (del(d.JDCronet, ["enc_switch", "enc_businessTask"])) changed = true;
        if (!d.JDCronet.switch || d.JDCronet.switch.enable !== "0") { d.JDCronet.switch = { enable: "0", switch: "0" }; changed = true; }
        if (!d.JDCronet.businessTask || Object.keys(d.JDCronet.businessTask).length) { d.JDCronet.businessTask = {}; changed = true; }
      }
      var ptn = d.JDPersonalTN;
      if (ptn && ptn.TNOtherFloorPerfOptKeys) {
        if (typeof ptn.TNOtherFloorPerfOptKeys === "object") {
          if (ptn.TNOtherFloorPerfOptKeys.threeInOneFloorCacheOpt !== "0") { ptn.TNOtherFloorPerfOptKeys.threeInOneFloorCacheOpt = "0"; changed = true; }
        } else if (typeof ptn.TNOtherFloorPerfOptKeys === "string" && ptn.TNOtherFloorPerfOptKeys.indexOf("threeInOneFloorCacheOpt") >= 0) {
          try {
            var o = JSON.parse(ptn.TNOtherFloorPerfOptKeys);
            if (o && typeof o === "object" && o.threeInOneFloorCacheOpt !== "0") { o.threeInOneFloorCacheOpt = "0"; ptn.TNOtherFloorPerfOptKeys = JSON.stringify(o); changed = true; }
          } catch (e) {}
        }
      }
      if (d.JDMyJd && d.JDMyJd.recommendPreloadSwitchV15110 && d.JDMyJd.recommendPreloadSwitchV15110.value !== "0") {
        d.JDMyJd.recommendPreloadSwitchV15110.value = "0"; changed = true;
      }
    }
  } else if (fid === "start") {
    if (Array.isArray(obj.images) && obj.images.length) { obj.images = []; changed = true; }
    if (Array.isArray(obj.data) && obj.data.length) { obj.data = []; changed = true; }
    if ("showTimesDaily" in obj && obj.showTimesDaily !== 0) { obj.showTimesDaily = 0; changed = true; }
  } else if (fid === "welcomeHome" && args.home_float) {
    if (del(obj, ["promotionTabs", "calender", "floatLayer", "pullDownFloor", "skinConfig"])) changed = true;
    if (Array.isArray(obj.webViewFloorList) && obj.webViewFloorList.length) { obj.webViewFloorList = []; changed = true; }
  } else if (fid === "personinfoBusiness") {
    var DROP = {};
    var GROUPS = {
      mine_promo: ["bigSaleFloor", "conciseBigSaleFloor", "conciseBigSaleTNFloor", "conciseBigSaleFloorTNLarge",
                   "newBigSaleFloor", "newBigSaleFloorTN", "newUserFloor",
                   "plusFloor", "recommendfloor", "recommendFloor", "recommendFloorTN", "actionTNFloor",
                   "behaviorFloor", "behaviorFloor_v26", "conciseBehaviorFloor", "conciseBehaviorFloorTN",
                   "jdmine_behavior_move", "buyOften", "newAttentionCard", "newStyleAttentionCard", "wmAttentionTN", "elder_attention", "iconToolFloor"],
      mine_finance: ["loanFloor", "financeFloor"],
      mine_game: ["joyFloor", "gameFloor"],
      mine_news: ["newsFloor", "noticeFloor"]
    };
    for (var g in GROUPS) {
      if (args[g]) GROUPS[g].forEach(function (k) { DROP[k] = true; });
    }
    var POP = ["commonPopup", "commonPopup_dynamic", "floatLayer", "equityTips", "equityWindows",
               "equityFloatLayer", "page_tips", "page_windows", "vpage_windows",
               "freqCardInfoList", "lottieFatigue", "lottieFatigueInfo",
               "sidebarXview", "dialogXview", "tipsXview",
               "newPlusBlackCard", "plusBlackCard", "studentCard",
               "titleBarIconBubble", "titleBarIconBubbleHeadGp", "serviceStripInfo"];
    var clean = function (floors) {
      if (!Array.isArray(floors)) return floors;
      var out = [];
      floors.forEach(function (f) {
        if (!f || typeof f !== "object") return;
        // v28：足迹/收藏/关注/买过那一排整排保留
        var _td = f.data && f.data.tnData;
        var isAct = !!_td && Array.isArray(_td.behaviorList) && _td.behaviorList.some(function (b) { return b && /^(?:liulanjilu|shangpinguanzhu|dianpuguanzhu)$/.test(String(b.functionId || "")); });
        if (!isAct && (DROP[String(f.mId || "")] || DROP[String(f.refId || "")])) { changed = true; return; }
        if (_td && Array.isArray(_td.equityList) && _td.equityList.length) {
          // v28：资产栏里除了资产本身和「更多」，其他带跳转链接的都是推广
          Object.keys(_td).forEach(function (k) {
            if (k !== "equityList" && k !== "more" && _td[k] && typeof _td[k] === "object" && JSON.stringify(_td[k]).indexOf('"jumpUrl"') >= 0) { delete _td[k]; changed = true; }
          });
        }
        var fd = f.data;
        if (args.mine_finance && /threeInOneFloor|simpleCardFloor|walletFloor/.test(String(f.mId || "") + String(f.refId || "")) && fd && typeof fd === "object") {
          var td = fd.tnData;
          if (td && Array.isArray(td.nodes)) {
            var kept = td.nodes.filter(function (n) {
              if (!n || typeof n !== "object") return false;
              if (Array.isArray(n.walletList)) return false;
              var s = JSON.stringify(n);
              if (/joy|game|互动游戏|赚红包|刮卡/.test(s) && !/京东服务|京东快递|京东互医/.test(s)) return false;
              if (/白条|金条|黄金|钱包/.test(s) && !/京东服务|京东快递|京东互医/.test(s)) return false;
              return true;
            });
            if (kept.length !== td.nodes.length) { td.nodes = kept; changed = true; }
          }
        }
        if (args.mine_popup && fd && typeof fd === "object") {
          if (del(fd, POP)) changed = true;
          if (Array.isArray(fd.commonTips) && fd.commonTips.length) { fd.commonTips = []; changed = true; }
          if (Array.isArray(fd.commonWindows) && fd.commonWindows.length) { fd.commonWindows = []; changed = true; }
          var nav = fd.topNavigationBar;
          if (nav && del(nav, ["searchEntry"])) changed = true; // v31：上滑搜索框
          if (nav && Array.isArray(nav.settingInfos)) {
            nav.settingInfos.forEach(function (s) {
              if (s && s.redDot && s.redDot.bubbleText) { delete s.redDot; changed = true; }
            });
          }
        }
        out.push(f);
      });
      return out;
    };
    if (Array.isArray(obj.floors)) obj.floors = clean(obj.floors);
    if (obj.others && Array.isArray(obj.others.floors)) obj.others.floors = clean(obj.others.floors);
    if (args.mine_popup && del(obj, ["titleBarIconBubble", "titleBarIconBubbleHeadGp", "equityTips", "equityWindows", "equityFloatLayer"])) changed = true;
  }

  // v26：内容改了版本号也要微增，不然 App 可能当成旧的不收
  if (changed && fid === "basicConfig" && /^\d{13}$/.test(String(obj.version || ""))) obj.version = Number(obj.version) + 25;
  $done(changed ? { body: JSON.stringify(obj) } : {});
})();
