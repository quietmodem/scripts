/*
 * Duolingo Max 解锁（核心脚本，增强版）
 * 原作者：Takagivegeta（TAKAGIVEGETA）
 * 来源：https://github.com/TAKAGIVEGETA/MyScripts/tree/main/lingoDuo 中的 lingoDuo-xaM-enhanced.js
 * 本文件为移植到 quietmodem/scripts 的自托管副本，脚本逻辑未改动；
 * 改写用户数据响应，注入 gold/premium_subscription 并置 subscriberLevel=GOLD（v21 改回，PREMIUM 可能不认）。
 * Quantumult X 无插件参数机制，经验加倍/解锁关卡在本平台默认关闭（Loon 版可开关）。
 */
try {
    const obj = JSON.parse($response.body);
    const _bodyLen = String($response.body || '').length;
    // v18 诊断：阈值降至 >10000 且含 experimentsForAppVersion/responses 时发 keys+fields，定位后移除
    if (_bodyLen > 10000 && obj && typeof obj === 'object' && (obj.experimentsForAppVersion !== undefined || obj.responses !== undefined)) {
        try {
            $notification.post('duo-diag keys', '', ('bodyLen=' + _bodyLen + ' keys=' + Object.keys(obj).join(',')).slice(0, 900));
            const _b = String($response.body || '');
            const _parts = ['subscriberLevel', 'energyConfig', 'shopItems', 'hasPlus'].map(k => {
                const i = _b.indexOf(k);
                return i >= 0 ? k + '@' + i + ': ' + _b.slice(Math.max(0, i - 30), i + 170) : k + ': absent';
            });
            $notification.post('duo-diag fields', '', _parts.join(' | ').slice(0, 900));
        } catch (e) {}
    }
    const now = Math.floor(Date.now() / 1000);
    const args = (typeof $argument !== 'undefined' && $argument) ? $argument : {};

    const applyGold = (userdata) => {
        if (!userdata.shopItems) userdata.shopItems = [];
        const hasGold = userdata.shopItems.some(item => item.id === 'gold_subscription');
        if (!hasGold) {
            userdata.shopItems.push({
                id: 'gold_subscription',
                purchaseDate: now - 172800,
                purchasePrice: 0,
                subscriptionInfo: {
                    expectedExpiration: now + 31536000,
                    productId: "com.duolingo.DuolingoMobile.subscription.Gold.TwelveMonth.24Q2Max.168",
                    renewer: 'APPLE',
                    renewing: true,
                    tier: 'twelve_month',
                    type: 'gold'
                }
            });
        }
        // v8: Max 停售并入 Super，新版 App 认 premium_subscription + hasPlus，一并注入（gold 保留）
        const hasPremium = userdata.shopItems.some(item => item.id === 'premium_subscription');
        if (!hasPremium) {
            userdata.shopItems.push({
                id: 'premium_subscription',
                purchaseDate: now - 172800,
                purchasePrice: 0,
                subscriptionInfo: {
                    expectedExpiration: now + 31536000,
                    productId: "com.duolingo.DuolingoMobile.subscription.Premium.TwelveMonth.24Q2Super.84",
                    renewer: 'APPLE',
                    renewing: true,
                    tier: 'twelve_month',
                    type: 'premium'
                }
            });
        }
        userdata.hasPlus = true;
        if (typeof userdata.unlimitedHeartsAvailable === 'boolean') userdata.unlimitedHeartsAvailable = true;
        ['energy', 'maxEnergy', 'hearts', 'health'].forEach(k => {
            if (typeof userdata[k] === 'number') userdata[k] = 999;
        });
        userdata.subscriberLevel = 'GOLD';
        // v22: 实测 energyConfig={maxEnergy:25,...}，直接改写能量配置
        if (!userdata.energyConfig || typeof userdata.energyConfig !== 'object') userdata.energyConfig = {};
        userdata.energyConfig.maxEnergy = 999;
        ['capacityItem', 'energy', 'currentEnergy'].forEach(k => {
            if (typeof userdata.energyConfig[k] === 'number') userdata.energyConfig[k] = 999;
        });
        userdata.energyConfig.isUnlimitedEnergy = true;
        userdata.energyConfig.unlimitedEnergy = true;
        // v11: 好友接口 fields 含 subscriptionTenure{startDate,itemType}，主 userdata 若无则补；
        // startDate 单位未确认，按秒（与 purchaseDate 一致）推测
        if (!userdata.subscriptionTenure) {
            userdata.subscriptionTenure = { startDate: now - 172800, itemType: 'premium_subscription' };
        }
        if (!userdata.trackingProperties) userdata.trackingProperties = {};
        [
            "has_item_immersive_subscription",
            "has_item_premium_subscription",
            "has_item_live_subscription",
            "has_item_gold_subscription",
            "has_item_max_subscription"
        ].forEach(p => userdata.trackingProperties[p] = true);
    };

    const applyXpBoost = (userdata) => {
        if (!args.xp_boost) return;
        const xpMultiplier = parseInt(args.multiplier);
        if (!userdata.shopItems) userdata.shopItems = [];
        let foundXpBoost = false;
        for (let i = 0; i < userdata.shopItems.length; i++) {
            if (userdata.shopItems[i].id === 'xp_boost_stackable') {
                userdata.shopItems[i].purchaseDate = now;
                userdata.shopItems[i].expectedExpirationDate = now + 3600;
                userdata.shopItems[i].xpBoostMultiplier = xpMultiplier;
                foundXpBoost = true;
                break;
            }
        }
        if (!foundXpBoost) {
            userdata.shopItems.push({
                id: 'xp_boost_stackable',
                purchaseDate: now,
                expectedExpirationDate: now + 3600,
                purchasePrice: 0,
                xpBoostMultiplier: xpMultiplier
            });
        }
    };

    const applyUnlockAll = (userdata) => {
        if (!args.unlock_all) return;
        if (userdata.currentCourse && Array.isArray(userdata.currentCourse.pathSectioned)) {
            userdata.currentCourse.pathSectioned.forEach(section => {
                if (Array.isArray(section.units)) {
                    section.units.forEach(unit => {
                        if (Array.isArray(unit.levels)) {
                            unit.levels.forEach(level => {
                                if (level.state === 'locked') level.state = 'active';
                            });
                        }
                    });
                }
            });
        }
    };

    const applyAll = (userdata) => {
        applyGold(userdata);
        applyXpBoost(userdata);
        applyUnlockAll(userdata);
    };


    // v24: energy-rewards / plus-promotions 接口——App 可能忽略未请求字段，能量改走这些接口
    const _url = (typeof $request !== 'undefined' && $request && $request.url) || '';
    const _isEnergyEp = /energy-rewards|plus-promotions/.test(_url);
    const _hasEnergyKey = (o, d) => {
        if (!o || typeof o !== 'object' || d > 6) return false;
        return Object.keys(o).some(k =>
            /^(energy|maxEnergy|remaining|remainingEnergy|currentEnergy|capacityItem)$/.test(k) ||
            _hasEnergyKey(o[k], d + 1));
    };
    const _isMainUserdata = obj && typeof obj === 'object' &&
        (obj.experimentsForAppVersion !== undefined || obj.responses !== undefined || obj.subscriberLevel !== undefined);
    if (obj && typeof obj === 'object' && (_isEnergyEp || (!_isMainUserdata && _hasEnergyKey(obj, 0)))) {
        try {
            $notification.post('duo-diag energy', '', String($response.body || '').slice(0, 900));
        } catch (e) {}
        const _walk = (o, d) => {
            if (!o || typeof o !== 'object' || d > 8) return;
            Object.keys(o).forEach(k => {
                if (/^(energy|maxEnergy|remaining|remainingEnergy|currentEnergy|capacityItem|hearts|health)$/.test(k) && typeof o[k] === 'number') {
                    o[k] = 999;
                } else if (/unlimited/i.test(k) && typeof o[k] === 'boolean') {
                    o[k] = true;
                } else {
                    _walk(o[k], d + 1);
                }
            });
        };
        _walk(obj, 0);
        obj.isUnlimitedEnergy = true;
        obj.unlimitedEnergy = true;
        $done({ body: JSON.stringify(obj) });
    } else if (obj.responses && obj.responses.length >= 2) {
        if (obj.responses[0].headers && 'etag' in obj.responses[0].headers) {
            $done({});
        } else {
            const b0 = obj.responses[0].body;
            if (typeof b0 === 'string') {
                const userdata = JSON.parse(b0);
                applyAll(userdata);
                obj.responses[0].body = JSON.stringify(userdata);
            } else {
                applyAll(b0);
                obj.responses[0].body = b0;
            }
            $done({ body: JSON.stringify(obj) });
        }
    } else if (obj && typeof obj === 'object' &&
               ((_bodyLen > 10000 && obj.experimentsForAppVersion !== undefined) ||
                obj.shopItems !== undefined || obj.subscriberLevel !== undefined ||
                (obj.id && obj.trackingProperties))) {
        applyAll(obj);
        $done({ body: JSON.stringify(obj) });
    } else {
        $done({});
    }
} catch (e) {
    $done({});
}
