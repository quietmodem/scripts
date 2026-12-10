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
      [/^searchBoxWord$/, '{"code":"0","data":[],"list":[]}']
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
      if (d.JDCronet && del(d.JDCronet, ["enc_switch", "enc_businessTask"])) changed = true;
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
        if (DROP[String(f.mId || "")] || DROP[String(f.refId || "")]) { changed = true; return; }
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

  $done(changed ? { body: JSON.stringify(obj) } : {});
})();
