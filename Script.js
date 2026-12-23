const prependRules = [
  //S302本地反代直连
  "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",

  //GEO
  "GEOSITE,category-ads-all,REJECT",
  "GEOSITE,category-games@cn,DIRECT",
  "GEOSITE,bing,DIRECT",
  "GEOSITE,microsoft@cn,DIRECT",

  //其他
  "DOMAIN-SUFFIX,hcfy.ai,DIRECT",
  "DOMAIN-SUFFIX,immersivetranslate.com,DIRECT",

  //进程直连
  "PROCESS-PATH-REGEX,(?i)^C:\\\\Program Files \\(x86\\)\\\\Ubisoft\\\\.*,DIRECT",
  "PROCESS-PATH-REGEX,(?i).*\\\\steamapps\\\\.*,DIRECT",
  "PROCESS-PATH-REGEX,(?i)^C:\\\\Program Files\\\\WindowsApps\\\\.*,DIRECT",
  //"PROCESS-NAME,msedgewebview2.exe,DIRECT",
  //"PROCESS-NAME,steamwebhelper.exe,DIRECT",
  //"PROCESS-NAME,steam.exe,DIRECT",
  "PROCESS-NAME,uTools.exe,DIRECT",
  "PROCESS-NAME,Doubao.exe,DIRECT",
  "PROCESS-NAME,WorkBuddy.exe,DIRECT",
  //"PROCESS-NAME,upc.exe,DIRECT",
  //"PROCESS-NAME,UplayWebCore.exe,DIRECT",
  "PROCESS-NAME,QuarkCloudDrive.exe,DIRECT",
  "PROCESS-NAME,thunder.exe,DIRECT",
  "PROCESS-NAME,QQMusic.exe,DIRECT",

  //steam下载直连
  "DOMAIN,steamcdn-a.akamaihd.net,DIRECT",
  "DOMAIN-SUFFIX,cm.steampowered.com,DIRECT",
  "DOMAIN-SUFFIX,steamserver.net,DIRECT",
  "DOMAIN-SUFFIX,steamcontent.com,DIRECT",

];

const BUDINGCAT_FINGERPRINT_REGEX = /mydreamparadise\.com|budingcat/i;
const BUDINGCAT_TARGET_GROUP = "🤖 AIGC服务";
const BUDINGCAT_BLOCK_NODES = new Set([
  "🇰🇷 韩国0.5倍率",
  "🇭🇰 香港-优选-01",
  "🇭🇰 香港-优选-02",
  "🇭🇰 香港-优选-03",
  "🇸🇬 新加坡-优选-01",
  "🇸🇬 新加坡-优选-02",
  "🇸🇬 新加坡-优选-03",
  "🇸🇬 新加坡-直连-01",
  "🇯🇵 日本-优选-01",
  "🇯🇵 日本-优选-02",
  "🇯🇵 日本-优选-03",
  "🇺🇸 美国-优选-01",
  "🇺🇸 美国-优选-02",
  "🇺🇸 美国-优选-03",
  "🇺🇸 美国-直连-01",
  "🇺🇸 美国-直连-02",
  "🇨🇳 台湾省-优选-02",
  "🇲🇴 澳门-优选",
  "🇮🇩 印度尼西亚-优选",
]);

const CHATGPT_GROUP_NAME = "🤖 ChatGPT";
const CHATGPT_AUTO_GROUP_NAME = "⚡ GPT自动";
const CHATGPT_MAX_AUTO_MULTIPLIER = 8;
const CHATGPT_UNSUPPORTED_REGEX =
  /香港|澳门|🇭🇰|🇲🇴|(?:^|[^a-z])(?:hk|hkg|mo)(?:[^a-z]|$)|hong\s*kong|macao|macau|俄罗斯|🇷🇺|伊朗|朝鲜/i;

function isBudingCatConfig(config, profileName) {
  if (typeof profileName === "string" && /布丁猫|budingcat/i.test(profileName)) {
    return true;
  }
  return (
    Array.isArray(config.proxies) &&
    config.proxies.some(
      p =>
        p &&
        BUDINGCAT_FINGERPRINT_REGEX.test(
          `${String(p.server || "")} ${String(p.name || "")}`
        )
    )
  );
}

function parseMultiplier(name) {
  const m = String(name).match(
    /(?:(\d+(?:\.\d+)?)\s*(?:倍|[x×])(?![a-z0-9])|(?:@|_)[x×](\d+(?:\.\d+)?))/i
  );
  if (!m) return 1;
  const val = parseFloat(m[1] || m[2]);
  return Number.isFinite(val) ? val : 1;
}

function getChatGptRegionRank(name) {
  if (/新加坡|狮城|🇸🇬|(?:^|[^a-z])(?:sg|sgp)(?:[^a-z]|$)|singapore/i.test(name)) return 1;
  if (/日本|东京|大阪|🇯🇵|(?:^|[^a-z])(?:jp|jpn)(?:[^a-z]|$)|japan/i.test(name)) return 2;
  if (/台湾|台北|新北|彰化|🇹🇼|(?:^|[^a-z])(?:tw|twn)(?:[^a-z]|$)|taiwan/i.test(name)) return 3;
  if (/韩国|首尔|🇰🇷|(?:^|[^a-z])(?:kr|kor)(?:[^a-z]|$)|korea/i.test(name)) return 4;
  if (/美国|洛杉矶|圣何塞|西雅图|硅谷|🇺🇸|(?:^|[^a-z])(?:us|usa)(?:[^a-z]|$)|america|united\s*states/i.test(name)) return 5;
  return 6;
}

function scoreChatGptNode(name, index) {
  const mult = parseMultiplier(name);
  const highMultPenalty = mult > CHATGPT_MAX_AUTO_MULTIPLIER ? 1000 : 0;
  const claudeOnlyPenalty = /claude/i.test(name) && !/gpt|openai/i.test(name) ? 50 : 0;
  const gptBonus = /gpt|openai|chatgpt/i.test(name) ? -50 : 0;
  return (
    highMultPenalty +
    claudeOnlyPenalty +
    gptBonus +
    getChatGptRegionRank(name) * 5 +
    index * 0.001
  );
}

const INFO_SERVER_REGEX =
  /^(?:127\.\d+\.\d+\.\d+|0\.0\.0\.0|localhost|::1|(?:www\.)?(?:apple|baidu|bing|google|gstatic|qq)\.com)$/i;

const INFO_NAME_REGEX = new RegExp(
  [
    // 流量 / 额度 / 到账提示
    "剩余流量|永久流量|总流量|已用流量|可用流量|套餐流量|流量重置|流量已用|流量耗尽|流量不足|流量池|新购流量|已到账|下次重置|重置剩余",
    // 到期 / 更新 / 账号 / 套餐状态
    "到期时间|套餐到期|过期时间|有效期限|长期有效|更新时间|更新订阅|失败更新|订阅已过期|套餐已过期|账号信息|登录账号|当前套餐|订阅信息",
    // 官网 / 公告 / 导航 / 客服提示
    "官网|官方网址|网站地址|发布页|防失联|备用网址|最新网址|永久网址|查看公告|前往官网|仅显示此通知|客户端暂不支持|联系客服|提交工单|优惠码|购买套餐|请续费",
    // 分隔线或纯通知图标前缀
    "^[-=—_]{2,}|^(?:🔔|📢|⚠️|🚨|👤|🎁|🔄|📊|🕒|⏰)",
    // 节点名包含日期（如 2026-12-24 / 2027.04.06）
    "20\\d{2}[-/.年]\\d{1,2}[-/.月]\\d{1,2}",
    // 节点名本身是纯网址或纯域名（如 huahaiyun.online）
    "^(?:https?:\\/\\/)?(?:[a-z0-9-]+\\.)+[a-z]{2,15}(?:\\/\\S*)?$",
  ].join("|"),
  "i"
);

function isDynamicInfoNode(proxy) {
  if (!proxy) return true;
  const name = String(proxy.name || "").trim();
  const server = String(proxy.server || "").trim();
  return INFO_SERVER_REGEX.test(server) || INFO_NAME_REGEX.test(name);
}

function isAutoOrFallbackGroup(group) {
  if (!group) return false;
  const type = String(group.type || "").trim().toLowerCase();
  if (type === "url-test" || type === "fallback") return true;
  const name = String(group.name || "").trim();
  return /自动选择|自动测速|故障转移|url-?test|fallback/i.test(name);
}

// 仅在括号外按逗号切分规则，防止破坏 AND,((NETWORK,UDP),(DST-PORT,3478)),REJECT 等复合规则
function splitTopLevelCommas(str) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "(") depth++;
    else if (ch === ")" && depth > 0) depth--;
    else if (ch === "," && depth === 0) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts;
}

function main(config, profileName) {
  // 在过滤节点前先按服务器/节点指纹识别是否为「布丁猫」订阅（兼容不传 profileName 的安卓 FlClash）
  const isBudingCat = isBudingCatConfig(config, profileName);

  // 0. 清理各订阅多余的 DNS 字段，避免触发被墙的海外 DoH/DoT 查询
  if (config.dns) {
    delete config.dns["fallback"];
    delete config.dns["fallback-filter"];
    delete config.dns["nameserver-policy"];
    delete config.dns["respect-rules"];
    delete config.dns["proxy-server-nameserver"];
    delete config.dns["direct-nameserver"];
  }

  // 防止订阅（如花海云、netflow）关闭进程匹配导致 PROCESS-* 直连规则失效
  if (String(config["find-process-mode"] || "").trim().toLowerCase() === "off") {
    delete config["find-process-mode"];
  }

  // 0.1 剔除所有动态信息/公告/到期/官网占位节点（布丁猫订阅额外应用节点黑名单）
  const removedNodes = new Set();
  if (Array.isArray(config.proxies)) {
    config.proxies = config.proxies.filter(proxy => {
      if (!proxy) return false;
      const name = String(proxy.name || "").trim();
      if (isDynamicInfoNode(proxy) || (isBudingCat && BUDINGCAT_BLOCK_NODES.has(name))) {
        if (proxy.name) removedNodes.add(proxy.name);
        return false;
      }
      return true;
    });
  }
  const survivingProxyNames = Array.isArray(config.proxies)
    ? config.proxies.map(p => p.name).filter(Boolean)
    : [];

  // 0.2 剔除自动选择 (url-test)、故障转移 (fallback) 及布丁猫 🤖 AIGC服务 代理组，并清理所有引用
  const removedGroups = new Set();
  if (Array.isArray(config["proxy-groups"])) {
    const survivingGroups = [];
    for (const group of config["proxy-groups"]) {
      if (!group) continue;
      if (
        isAutoOrFallbackGroup(group) ||
        (isBudingCat && group.name === BUDINGCAT_TARGET_GROUP) ||
        group.name === CHATGPT_GROUP_NAME ||
        group.name === CHATGPT_AUTO_GROUP_NAME
      ) {
        if (group.name) removedGroups.add(group.name);
      } else {
        survivingGroups.push(group);
      }
    }

    const builtinTargets = new Set(["DIRECT", "REJECT", "PASS"]);
    config["proxy-groups"] = survivingGroups.map(group => {
      if (survivingProxyNames.length === 0) {
        delete group["include-all"];
        delete group["include-all-proxies"];
      }

      if (Array.isArray(group.proxies)) {
        const originalFirst = group.proxies[0];
        const hadRemovedGroup = group.proxies.some(p => removedGroups.has(p));

        group.proxies = group.proxies.filter(
          p => !removedNodes.has(p) && !removedGroups.has(p)
        );

        const hasRealEntry = group.proxies.some(p => !builtinTargets.has(p));
        if (
          hadRemovedGroup &&
          !hasRealEntry &&
          !group.use &&
          !group["include-all"] &&
          !group["include-all-proxies"] &&
          survivingProxyNames.length > 0
        ) {
          group.proxies.push(...survivingProxyNames);
        }

        // 若因剔除自动选择/故障转移导致 DIRECT 顶到首位，将其移至末尾，避免默认直接直连
        if (
          originalFirst !== "DIRECT" &&
          originalFirst !== "REJECT" &&
          group.proxies.length > 1 &&
          group.proxies[0] === "DIRECT"
        ) {
          group.proxies = group.proxies.slice(1).concat("DIRECT");
        }
      }

      if (
        (!Array.isArray(group.proxies) || group.proxies.length === 0) &&
        !group.use &&
        !group["include-all"] &&
        !group["include-all-proxies"]
      ) {
        group.proxies =
          survivingProxyNames.length > 0 ? [...survivingProxyNames] : ["DIRECT"];
      }

      return group;
    });
  }

  const primarySelectGroup =
    (Array.isArray(config["proxy-groups"]) &&
      (config["proxy-groups"].find(
        g =>
          g &&
          g.type === "select" &&
          !/直连|拦截|广告|direct|reject|adblock/i.test(String(g.name || ""))
      ) ||
        config["proxy-groups"][0])) ||
    null;
  const fallbackGroupTarget = (primarySelectGroup && primarySelectGroup.name) || "DIRECT";

  // 0.3 构建「手动 + 自动隐藏子组」双层混合 🤖 ChatGPT 专属策略组（仅保留非港澳节点）
  const sortedNonHkNodes = survivingProxyNames
    .map((name, index) => ({ name, score: scoreChatGptNode(name, index) }))
    .filter(item => !CHATGPT_UNSUPPORTED_REGEX.test(item.name))
    .sort((a, b) => a.score - b.score)
    .map(item => item.name);

  const lowMultNodes = sortedNonHkNodes.filter(
    name => parseMultiplier(name) <= CHATGPT_MAX_AUTO_MULTIPLIER
  );
  const autoTestNodes = lowMultNodes.length > 0 ? lowMultNodes : sortedNonHkNodes;

  if (!Array.isArray(config["proxy-groups"])) {
    config["proxy-groups"] = [];
  }

  const primaryIdx = primarySelectGroup
    ? config["proxy-groups"].indexOf(primarySelectGroup)
    : -1;
  const insertIdx = primaryIdx !== -1 ? primaryIdx + 1 : 0;

  if (sortedNonHkNodes.length > 0) {
    const manualChatGptProxies =
      primarySelectGroup && primarySelectGroup.name
        ? [CHATGPT_AUTO_GROUP_NAME, primarySelectGroup.name, ...sortedNonHkNodes]
        : [CHATGPT_AUTO_GROUP_NAME, ...sortedNonHkNodes];
    config["proxy-groups"].splice(insertIdx, 0, {
      name: CHATGPT_GROUP_NAME,
      type: "select",
      proxies: manualChatGptProxies,
    });
    config["proxy-groups"].push({
      name: CHATGPT_AUTO_GROUP_NAME,
      type: "url-test",
      proxies: autoTestNodes,
      url: "https://i.ytimg.com/generate_204",
      interval: 600,
      tolerance: 150,
      lazy: true,
      hidden: true,
    });
  } else {
    config["proxy-groups"].splice(insertIdx, 0, {
      name: CHATGPT_GROUP_NAME,
      type: "select",
      proxies: [fallbackGroupTarget],
    });
  }

  const chatGptProxyRules = [
    `GEOSITE,openai,${CHATGPT_GROUP_NAME}`,
  ];

  const fallbackDirectRules = [
    "GEOSITE,cn,DIRECT",
    "GEOIP,CN,DIRECT,no-resolve",
  ];

  if (!Array.isArray(config.rules)) {
    config.rules = prependRules.concat(chatGptProxyRules, fallbackDirectRules);
    return config;
  }

  const otherRules = [];

  for (const rule of config.rules) {
    if (typeof rule !== "string") {
      otherRules.push(rule);
      continue;
    }

    const trimmed = rule.trim();
    const upper = trimmed.toUpperCase();

    // 1. 移除订阅自带的 127.0.0.0/8 规则（统一由 prependRules 第 1 条处理）
    if (trimmed.includes("127.0.0.0/8")) {
      continue;
    }

    // 2. 移除订阅中自带或位置错乱的 GEOSITE,cn 与 GEOIP,CN 规则（稍后统一插回 MATCH 之前）
    if (upper.startsWith("GEOSITE,CN,") || upper.startsWith("GEOIP,CN,")) {
      continue;
    }

    let processedRule = rule;

    // 2.5 将原本直接指向已剔除代理组的规则改写为指向主选择组
    if (removedGroups.size > 0) {
      const parts = splitTopLevelCommas(trimmed);
      const head = parts[0].trim().toUpperCase();
      if (head === "MATCH" && parts.length >= 2 && removedGroups.has(parts[1].trim())) {
        parts[1] = fallbackGroupTarget;
        processedRule = parts.join(",");
      } else if (head !== "MATCH" && parts.length >= 3 && removedGroups.has(parts[2].trim())) {
        parts[2] = fallbackGroupTarget;
        processedRule = parts.join(",");
      }
    }

    // 3. 为缺少 no-resolve 的 IP / 规则集类规则自动补全 no-resolve（防止 classical 规则集内含 IP-CIDR 触发本地 DNS 泄露）
    const processedTrimmed =
      typeof processedRule === "string" ? processedRule.trim() : trimmed;
    if (/^(?:IP-CIDR6?|GEOIP|IP-ASN|RULE-SET),/i.test(processedTrimmed)) {
      const hasNoResolve = splitTopLevelCommas(processedTrimmed)
        .slice(3)
        .some(part => part.trim().toLowerCase() === "no-resolve");
      otherRules.push(hasNoResolve ? processedTrimmed : `${processedTrimmed},no-resolve`);
      continue;
    }

    otherRules.push(processedRule);
  }

  // 4. 自动提取当前订阅的默认代理组，强制 Google Play 调度与下载 CDN 同出口走代理
  // （防止被订阅的 DOMAIN-SUFFIX,cn,DIRECT 截胡，与底部 no-resolve 冲突导致出口撕裂）
  const matchIndex = otherRules.findIndex(
    rule => typeof rule === "string" && rule.trim().toUpperCase().startsWith("MATCH,")
  );
  const proxyGroup =
    matchIndex !== -1
      ? otherRules[matchIndex].split(",")[1].trim()
      : fallbackGroupTarget;

  const googlePlayProxyRules = [
    `DOMAIN-SUFFIX,googleapis.cn,${proxyGroup}`,
    `DOMAIN-SUFFIX,xn--ngstr-lra8j.com,${proxyGroup}`,
    `DOMAIN-SUFFIX,xn--ngstr-cn-8za9o.com,${proxyGroup}`,
    `DOMAIN-SUFFIX,gvt1.com,${proxyGroup}`,
    `DOMAIN-SUFFIX,gvt2.com,${proxyGroup}`,
    `DOMAIN-SUFFIX,gvt3.com,${proxyGroup}`,

    // 自定义强制走代理的域名
    `DOMAIN,www.topcpu.net,${proxyGroup}`,
  ];

  // 5. 在 MATCH 规则前统一注入 GEOSITE,cn,DIRECT 与 GEOIP,CN,DIRECT,no-resolve
  if (matchIndex !== -1) {
    otherRules.splice(matchIndex, 0, ...fallbackDirectRules);
  } else {
    otherRules.push(...fallbackDirectRules);
  }

  config.rules = prependRules.concat(chatGptProxyRules, googlePlayProxyRules, otherRules);
  return config;
}
