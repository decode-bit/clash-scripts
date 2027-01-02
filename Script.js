const prependRules = [
  //S302本地反代直连
  "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",

  //GEO
  "GEOSITE,category-ads-all,REJECT",
  "GEOSITE,category-games@cn,DIRECT",
  "GEOSITE,bing,DIRECT",
  "GEOSITE,microsoft@cn,DIRECT",
  "GEOSITE,apple@cn,DIRECT",

  //其他
  "DOMAIN-SUFFIX,hcfy.ai,DIRECT",
  "DOMAIN-SUFFIX,immersivetranslate.com,DIRECT",
  "DOMAIN-SUFFIX,hhy666.cc,DIRECT",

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
const CHATGPT_HARD_BLOCK_REGEX =
  /香港|澳门|🇭🇰|🇲🇴|hong\s*kong|macao|macau|俄罗斯|🇷🇺|伊朗|朝鲜/i;
const CHATGPT_SUPPORTED_OVERRIDE_REGEX =
  /台湾|台北|新北|彰化|🇹🇼|hinet|taiwan|新加坡|狮城|🇸🇬|singapore|日本|东京|大阪|🇯🇵|japan|韩国|首尔|🇰🇷|korea|美国|洛杉矶|圣何塞|西雅图|硅谷|🇺🇸|america|united\s*states|英国|伦敦|🇬🇧|德国|法兰克福|🇩🇪|法国|🇫🇷|荷兰|🇳🇱|加拿大|🇨🇦|澳大利亚|悉尼|🇦🇺|印度|🇮🇳|印尼|印度尼西亚|🇮🇩|菲律宾|🇵🇭|马来西亚|🇲🇾|泰国|🇹🇭|越南|🇻🇳|土耳其|🇹🇷|(?:^|[^a-z])(?:tw|twn|sg|sgp|jp|jpn|nrt|kix|kr|kor|us|usa|uk|gbr|deu|fra|aus|can)(?:[^a-z]|$)/i;
const CHATGPT_UNSUPPORTED_CODE_REGEX = /(?:^|[^a-z])(?:hk|hkg|mo)(?:[^a-z]|$)/i;
const BUILTIN_TARGETS = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS"]);

function isChatGptUnsupportedNode(name) {
  if (CHATGPT_HARD_BLOCK_REGEX.test(name)) return true;
  if (CHATGPT_SUPPORTED_OVERRIDE_REGEX.test(name)) return false;
  return CHATGPT_UNSUPPORTED_CODE_REGEX.test(name);
}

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

  // 0.1 剔除所有动态信息/公告/到期/官网占位节点（布丁猫订阅额外应用节点黑名单）
  if (Array.isArray(config.proxies)) {
    config.proxies = config.proxies.filter(proxy => {
      if (!proxy) return false;
      const name = String(proxy.name || "").trim();
      return !(isDynamicInfoNode(proxy) || (isBudingCat && BUDINGCAT_BLOCK_NODES.has(name)));
    });
  }
  const survivingProxyNames = Array.isArray(config.proxies)
    ? config.proxies.map(p => p.name).filter(Boolean)
    : [];

  // 0.2 白名单重构策略组：仅保留唯一主代理组（与原有 GLOBAL）+ 🤖 ChatGPT（含隐藏 ⚡ GPT自动），
  // 其余所有子组全部移除，并按原组默认落点（DIRECT / REJECT / 主代理组）自动改写对应规则
  const origGroups = Array.isArray(config["proxy-groups"])
    ? config["proxy-groups"].filter(Boolean)
    : [];
  const groupByName = new Map(origGroups.map(g => [g.name, g]));

  function resolveDefaultAction(name, visited = new Set()) {
    if (BUILTIN_TARGETS.has(name)) return name;
    if (visited.has(name)) return null;
    visited.add(name);
    const g = groupByName.get(name);
    if (!g || !Array.isArray(g.proxies) || g.proxies.length === 0) return null;
    const first = g.proxies[0];
    if (BUILTIN_TARGETS.has(first)) return first;
    if (groupByName.has(first)) return resolveDefaultAction(first, visited);
    return null;
  }

  const matchTargetGroup = Array.isArray(config.rules)
    ? (() => {
        const mr = config.rules.find(
          r => typeof r === "string" && r.trim().toUpperCase().startsWith("MATCH,")
        );
        return mr ? mr.split(",")[1].trim() : "";
      })()
    : "";

  const isSelectCandidate = g =>
    g &&
    g.type === "select" &&
    g.name !== "GLOBAL" &&
    g.name !== CHATGPT_GROUP_NAME &&
    g.name !== CHATGPT_AUTO_GROUP_NAME;

  const isPrimaryCandidate = g =>
    isSelectCandidate(g) &&
    resolveDefaultAction(g.name) === null &&
    !/漏网|final/i.test(String(g.name || ""));

  const matchGroupObj = groupByName.get(matchTargetGroup);
  const matchUnwrappedObj =
    matchGroupObj &&
    Array.isArray(matchGroupObj.proxies) &&
    groupByName.get(matchGroupObj.proxies[0]);

  const primarySelectGroup =
    (isPrimaryCandidate(matchGroupObj) && matchGroupObj) ||
    (isPrimaryCandidate(matchUnwrappedObj) && matchUnwrappedObj) ||
    origGroups.find(isPrimaryCandidate) ||
    origGroups.find(isSelectCandidate) ||
    null;

  const primaryGroupName = (primarySelectGroup && primarySelectGroup.name) || "Proxy";
  const hasProxyProviders = !!(
    config["proxy-providers"] &&
    typeof config["proxy-providers"] === "object" &&
    Object.keys(config["proxy-providers"]).length > 0
  );

  // 记录被移除的旧组应折叠到的目标：REJECT 主导 -> REJECT，DIRECT 主导 -> DIRECT，其余代理子组 -> 主代理组
  const keepGroupNames = new Set([
    primaryGroupName,
    CHATGPT_GROUP_NAME,
    CHATGPT_AUTO_GROUP_NAME,
    "GLOBAL",
  ]);
  const groupRemap = new Map();
  for (const g of origGroups) {
    if (!g.name || keepGroupNames.has(g.name)) continue;
    const defaultAction = resolveDefaultAction(g.name);
    groupRemap.set(g.name, defaultAction || primaryGroupName);
  }

  // 构建唯一主代理组（扁平直出所有存活节点 + DIRECT，兼容 proxy-providers）
  const mainGroup = { name: primaryGroupName, type: "select" };
  if (primarySelectGroup) {
    if (Array.isArray(primarySelectGroup.use) && primarySelectGroup.use.length > 0) {
      mainGroup.use = [...primarySelectGroup.use];
    }
    if (hasProxyProviders) {
      if (primarySelectGroup["include-all"]) mainGroup["include-all"] = true;
      if (primarySelectGroup["include-all-proxies"]) mainGroup["include-all-proxies"] = true;
      if (primarySelectGroup.filter) mainGroup.filter = primarySelectGroup.filter;
      if (primarySelectGroup["exclude-filter"]) {
        mainGroup["exclude-filter"] = primarySelectGroup["exclude-filter"];
      }
    }
  }
  const mainUsesProviders = !!(
    mainGroup.use || mainGroup["include-all"] || mainGroup["include-all-proxies"]
  );
  if (survivingProxyNames.length > 0) {
    mainGroup.proxies = [...survivingProxyNames, "DIRECT"];
  } else if (!mainUsesProviders) {
    mainGroup.proxies = ["DIRECT"];
  }

  // 0.3 构建「手动 + 自动隐藏子组」双层混合 🤖 ChatGPT 专属策略组（仅保留非港澳节点）
  const sortedNonHkNodes = survivingProxyNames
    .map((name, index) => ({ name, score: scoreChatGptNode(name, index) }))
    .filter(item => !isChatGptUnsupportedNode(item.name))
    .sort((a, b) => a.score - b.score)
    .map(item => item.name);

  const lowMultNodes = sortedNonHkNodes.filter(
    name => parseMultiplier(name) <= CHATGPT_MAX_AUTO_MULTIPLIER
  );
  const autoTestNodes = lowMultNodes.length > 0 ? lowMultNodes : sortedNonHkNodes;

  const newGroups = [mainGroup];
  if (sortedNonHkNodes.length > 0) {
    newGroups.push({
      name: CHATGPT_GROUP_NAME,
      type: "select",
      proxies: [CHATGPT_AUTO_GROUP_NAME, primaryGroupName, ...sortedNonHkNodes],
    });
  } else {
    newGroups.push({
      name: CHATGPT_GROUP_NAME,
      type: "select",
      proxies: [primaryGroupName],
    });
  }

  // 仅当原订阅自带 GLOBAL 组时保留（如 netflow），收口其列表避免悬空引用
  const origGlobal = groupByName.get("GLOBAL");
  if (origGlobal) {
    const globalGroup = {
      name: "GLOBAL",
      type: "select",
      proxies: [primaryGroupName, CHATGPT_GROUP_NAME, ...survivingProxyNames, "DIRECT"],
    };
    if (Array.isArray(origGlobal.use) && origGlobal.use.length > 0) {
      globalGroup.use = [...origGlobal.use];
    }
    newGroups.push(globalGroup);
  }

  if (sortedNonHkNodes.length > 0) {
    newGroups.push({
      name: CHATGPT_AUTO_GROUP_NAME,
      type: "url-test",
      proxies: autoTestNodes,
      url: "https://i.ytimg.com/generate_204",
      interval: 600,
      tolerance: 150,
      lazy: true,
      hidden: true,
    });
  }

  config["proxy-groups"] = newGroups;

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

  const googlePlayProxyRules = [
    `DOMAIN-SUFFIX,googleapis.cn,${primaryGroupName}`,
    `DOMAIN-SUFFIX,xn--ngstr-lra8j.com,${primaryGroupName}`,
    `DOMAIN-SUFFIX,xn--ngstr-cn-8za9o.com,${primaryGroupName}`,
    `DOMAIN-SUFFIX,gvt1.com,${primaryGroupName}`,
    `DOMAIN-SUFFIX,gvt2.com,${primaryGroupName}`,
    `DOMAIN-SUFFIX,gvt3.com,${primaryGroupName}`,

    // 自定义强制走代理的域名
    `DOMAIN,www.topcpu.net,${primaryGroupName}`,
  ];

  const otherRules = [];
  const seenRules = new Set([...prependRules, ...chatGptProxyRules, ...googlePlayProxyRules]);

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

    const parts = splitTopLevelCommas(trimmed);
    const head = parts[0].trim().toUpperCase();

    // 2.1 移除被误指向代理组的国内域名 iqiyi.com（交由底部 GEOSITE,cn,DIRECT 直连）
    if (
      head === "DOMAIN-SUFFIX" &&
      parts.length >= 3 &&
      parts[1].trim().toLowerCase() === "iqiyi.com" &&
      !/^(?:DIRECT|REJECT)$|直连/i.test(parts[2].trim())
    ) {
      continue;
    }

    // 2.2 跳过旧的 GEOSITE,openai 规则（统一由顶部 chatGptProxyRules 处理，确保幂等）
    if (head === "GEOSITE" && parts.length >= 3 && parts[1].trim().toLowerCase() === "openai") {
      continue;
    }

    let processedRule = rule;

    // 2.5 将原本指向被移除代理组的规则按其默认行为折叠到 DIRECT / REJECT / 主代理组
    if (groupRemap.size > 0) {
      if (head === "MATCH" && parts.length >= 2 && groupRemap.has(parts[1].trim())) {
        parts[1] = groupRemap.get(parts[1].trim());
        processedRule = parts.join(",");
      } else if (head !== "MATCH" && parts.length >= 3 && groupRemap.has(parts[2].trim())) {
        parts[2] = groupRemap.get(parts[2].trim());
        processedRule = parts.join(",");
      }
    }

    // 3. 为缺少 no-resolve 的 IP / 规则集类规则自动补全 no-resolve（防止 classical 规则集内含 IP-CIDR 触发本地 DNS 泄露）
    let finalRule = processedRule;
    const processedTrimmed =
      typeof processedRule === "string" ? processedRule.trim() : trimmed;
    if (/^(?:IP-CIDR6?|GEOIP|IP-ASN|RULE-SET),/i.test(processedTrimmed)) {
      const hasNoResolve = splitTopLevelCommas(processedTrimmed)
        .slice(3)
        .some(part => part.trim().toLowerCase() === "no-resolve");
      finalRule = hasNoResolve ? processedTrimmed : `${processedTrimmed},no-resolve`;
    }

    const dedupeKey = typeof finalRule === "string" ? finalRule.trim() : finalRule;
    if (seenRules.has(dedupeKey)) {
      continue;
    }
    seenRules.add(dedupeKey);
    otherRules.push(finalRule);
  }

  // 4. 在 MATCH 规则前统一注入 GEOSITE,cn,DIRECT 与 GEOIP,CN,DIRECT,no-resolve
  const matchIndex = otherRules.findIndex(
    rule => typeof rule === "string" && rule.trim().toUpperCase().startsWith("MATCH,")
  );
  if (matchIndex !== -1) {
    otherRules.splice(matchIndex, 0, ...fallbackDirectRules);
  } else {
    otherRules.push(...fallbackDirectRules);
  }

  config.rules = prependRules.concat(chatGptProxyRules, googlePlayProxyRules, otherRules);
  return config;
}
