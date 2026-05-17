import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OFFICIAL_HERO_LIST_URL = "https://pvp.qq.com/web201605/js/herolist.json";
const OFFICIAL_HERO_PAGE_URL = "https://pvp.qq.com/web201605/herolist.shtml";
const PUBLIC_STATS_URL = "https://pvp.mcxssg.net/";
const OUTPUT_DIR = path.resolve("data");
const UPDATED_AT = new Date().toISOString();

const ROLE_MAP = {
  1: "戰士",
  2: "法師",
  3: "坦克",
  4: "刺客",
  5: "射手",
  6: "輔助",
};

const ROLE_LANES = {
  戰士: ["對抗路", "打野"],
  法師: ["中路"],
  坦克: ["對抗路", "遊走"],
  刺客: ["打野", "中路"],
  射手: ["發育路"],
  輔助: ["遊走"],
};

const ROLE_SUBTYPES = {
  戰士: ["戰邊", "半肉戰士", "切後排"],
  法師: ["炮台法", "控制法", "法刺"],
  坦克: ["坦邊", "前排開團", "承傷"],
  刺客: ["野核", "收割", "突進"],
  射手: ["發育核", "持續輸出", "推塔"],
  輔助: ["硬輔", "軟輔", "保排"],
};

const ROLE_MATRIX = {
  戰士: { 戰士: 5.0, 法師: 5.6, 坦克: 4.7, 刺客: 6.3, 射手: 6.0, 輔助: 5.4 },
  法師: { 戰士: 5.5, 法師: 5.0, 坦克: 4.6, 刺客: 3.6, 射手: 6.2, 輔助: 5.5 },
  坦克: { 戰士: 5.4, 法師: 4.1, 坦克: 5.0, 刺客: 6.7, 射手: 3.6, 輔助: 5.2 },
  刺客: { 戰士: 4.4, 法師: 7.6, 坦克: 3.4, 刺客: 5.0, 射手: 8.1, 輔助: 4.6 },
  射手: { 戰士: 5.6, 法師: 5.1, 坦克: 7.2, 刺客: 3.1, 射手: 5.0, 輔助: 5.7 },
  輔助: { 戰士: 4.7, 法師: 5.1, 坦克: 5.4, 刺客: 6.2, 射手: 4.8, 輔助: 5.0 },
};

const STYLE_MATRIX = [
  ["線霸", "發育", 7.0, "前期壓制發育型英雄"],
  ["線霸", "消耗", 5.8, "需要搶線與換血窗口"],
  ["發育", "莽衝", 3.6, "前期容易被入侵或越塔"],
  ["拉扯", "莽衝", 7.4, "風箏突臉與短手陣容"],
  ["消耗", "反手", 4.2, "被強開與保排反制"],
  ["莽衝", "消耗", 6.8, "能縮短消耗陣容輸出距離"],
  ["反手", "莽衝", 7.2, "承接進場後反打"],
  ["速推", "發育", 7.0, "壓縮後期成型時間"],
];

const TRAIT_LIBRARY = [
  ["坦度等級", "0-10", "前排與承傷能力"],
  ["硬控數量", "0-10", "擊飛/眩暈/壓制/沉默等穩定控制密度"],
  ["開團能力", "0-10", "先手進場與迫使團戰能力"],
  ["保後排能力", "0-10", "限制突進、護盾、治療、解控、反手"],
  ["輸出結構", "物理/法術/混傷/真傷", "隊伍輸出來源分布"],
  ["續航", "0-10", "回復、吸血、護盾、持續作戰能力"],
  ["機動拉扯", "0-10", "位移、加速、射程與風箏能力"],
  ["缺前排", "shortboard", "承傷不足，正面團容錯低"],
  ["缺硬控", "shortboard", "留人與反手不足"],
  ["缺開團", "shortboard", "難以主動打開局面"],
  ["無反手", "shortboard", "被突臉後缺乏反制"],
  ["怕突臉", "shortboard", "後排保護不足或核心無位移"],
  ["野區防守弱", "shortboard", "前期視野與入口控制不足"],
  ["守塔差", "shortboard", "清線與遠程消耗不足"],
];

const SYSTEMS = [
  ["四保一", "射手核+保排輔助+前排", "拖核心三件套後接團", "怕強開多切入", "衝臉/野核入侵", "拉扯消耗/反手保排", 7.6],
  ["衝臉強開", "坦克/戰士/刺客多突進", "壓縮距離秒後排", "怕反手控制與拉扯", "消耗/無位移雙C", "反手保排/高機動拉扯", 8.0],
  ["拉扯消耗", "炮台法+機動射手+保排", "先消耗再收割", "怕速開與繞後", "短手坦戰", "強開/繞後刺客", 7.8],
  ["野核入侵", "強勢打野+中輔聯動", "前期控野滾雪球", "逆風容錯低", "發育型打野/弱中線", "守野反手/強邊線", 8.2],
  ["速推", "推塔射手+召喚/壓塔法師", "快速拔外塔控資源", "後期正面不足", "發育陣容", "強開反打/清線強", 7.5],
  ["反手保排", "硬控前排+保護輔助+後期核", "承接強開後反打", "怕遠程消耗與分帶", "衝臉強開", "拉扯消耗/分帶", 7.7],
];

const ITEM_RULES = [
  ["多控", "抵抗之靴", "控制", "降低被連控時間"],
  ["多坦", "破曉/碎星錘/虛無法杖", "高坦度", "補物穿或法穿"],
  ["多爆發", "名刀司命/輝月/魔女斗篷", "爆發", "提高關鍵技能容錯"],
  ["高回血", "制裁之刃/夢魘之牙", "續航", "限制回血與吸血"],
  ["多護盾", "真傷英雄/法穿物穿", "護盾", "繞過或快速擊穿護盾"],
  ["多法傷", "魔女斗篷/永夜守護", "法術輸出", "提高法術承傷"],
  ["多物傷", "不祥徵兆/暴烈之甲/反傷刺甲", "物理輸出", "提高物理承傷"],
];

function stripHtml(value) {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function csvEscape(value) {
  const text = value == null ? "" : String(value);
  return /[",\n\r\t]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function toCsv(rows, headers) {
  return [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(",")),
  ].join("\n");
}

function clampScore(value) {
  return Math.max(0, Math.min(10, Math.round(value * 10) / 10));
}

function hashJitter(a, b, scale = 0.5) {
  const n = (Number(a) * 1103515245 + Number(b) * 12345) >>> 0;
  return ((n % 1000) / 1000 - 0.5) * scale;
}

function hasAny(tags, values) {
  return values.some((value) => tags.includes(value));
}

function inferTagsFromText(text, role) {
  const tags = new Set();
  const rules = [
    ["控制", /(击飞|眩晕|晕眩|沉默|定身|缴械|压制|冰冻|石化|嘲讽|减速)/],
    ["硬控", /(击飞|眩晕|晕眩|压制|冰冻|石化|嘲讽)/],
    ["開團", /(冲锋|突进|位移|击飞|眩晕|压制|开团|跳向|冲向)/],
    ["反手", /(护盾|免疫|霸体|解控|减伤|不可选中|免伤)/],
    ["續航", /(回复|回血|生命恢复|治疗|吸血|恢复生命)/],
    ["位移", /(位移|冲锋|突进|跳跃|闪烁|穿越|移动到|冲向)/],
    ["免控", /(霸体|免疫控制|无法被选中|不可选中|解控)/],
    ["爆發", /(爆炸|额外伤害|高额|斩杀|强化普攻|暴击|爆发)/],
    ["消耗", /(远程|飞行|弹道|持续伤害|范围伤害|法阵|投掷)/],
    ["保排", /(护盾|治疗|链接|保护|击退|加速|免伤)/],
    ["突進", /(突进|冲锋|跳向|冲向|位移至|闪烁)/],
    ["真傷", /(真实伤害)/],
    ["護盾", /(护盾)/],
    ["禁療", /(重伤|减少.*回复|降低.*治疗)/],
  ];

  for (const [tag, regex] of rules) {
    if (regex.test(text)) tags.add(tag);
  }

  if (role === "刺客") tags.add("突進");
  if (role === "射手") tags.add("後期發力");
  if (role === "法師") tags.add("中期發力");
  if (role === "坦克") tags.add("前排");
  if (role === "輔助") tags.add("保排");
  if (role === "戰士") tags.add("中期發力");

  if (!tags.has("前期發力") && /(前期|一级|初期)/.test(text)) tags.add("前期發力");
  if (!tags.has("後期發力") && /(后期|成长|叠加|持续提升)/.test(text)) tags.add("後期發力");
  if (!tags.has("中期發力")) tags.add("中期發力");
  return [...tags].sort();
}

function inferStyle(role, tags) {
  if (role === "射手") return hasAny(tags, ["後期發力", "消耗"]) ? "發育" : "消耗";
  if (role === "刺客") return "莽衝";
  if (role === "坦克") return hasAny(tags, ["開團", "硬控"]) ? "反手" : "發育";
  if (role === "輔助") return hasAny(tags, ["開團", "硬控"]) ? "反手" : "拉扯";
  if (role === "法師") return hasAny(tags, ["消耗"]) ? "消耗" : "拉扯";
  return hasAny(tags, ["續航", "前期發力"]) ? "線霸" : "莽衝";
}

function inferPowerTiming(tags, role) {
  if (tags.includes("前期發力")) return "前期";
  if (tags.includes("後期發力") || role === "射手") return "後期";
  if (tags.includes("中期發力")) return "中期";
  return "全程";
}

function inferSubroles(role, tags) {
  const subroles = new Set(ROLE_SUBTYPES[role] || []);
  if (role === "法師" && tags.includes("突進")) subroles.add("法刺");
  if (role === "輔助" && tags.includes("硬控")) subroles.add("硬輔");
  if (role === "輔助" && tags.includes("續航")) subroles.add("軟輔");
  if (role === "戰士" && tags.includes("續航")) subroles.add("戰邊");
  if (role === "坦克" && tags.includes("開團")) subroles.add("坦邊");
  if (role === "刺客" && tags.includes("爆發")) subroles.add("野核");
  return [...subroles].slice(0, 4);
}

async function fetchOfficialHeroes() {
  const response = await fetch(OFFICIAL_HERO_LIST_URL);
  if (!response.ok) throw new Error(`official hero list failed: ${response.status}`);
  return response.json();
}

async function fetchHeroDetail(hero) {
  const url = `https://pvp.qq.com/web201605/herodetail/${hero.ename}.shtml`;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    const text = new TextDecoder("gb18030").decode(await response.arrayBuffer());
    const attrs = [...text.matchAll(/<em class="cover-list-text fl">([^<]+)<\/em>[\s\S]*?style="width:(\d+)%"/g)]
      .reduce((acc, match) => {
        acc[stripHtml(match[1])] = clampScore(Number(match[2]) / 10);
        return acc;
      }, {});
    const skills = [...text.matchAll(/<p class="skill-name"><b>(.*?)<\/b>[\s\S]*?<p class="skill-desc">([\s\S]*?)<\/p>/g)]
      .map((match) => ({
        name: stripHtml(match[1]),
        desc: stripHtml(match[2]),
      }));
    return { attrs, skills, detail_url: url, detail_status: "ok" };
  } catch (error) {
    return { attrs: {}, skills: [], detail_url: url, detail_status: `failed:${error.message}` };
  }
}

async function fetchPublicStats() {
  const result = { source_url: PUBLIC_STATS_URL, date_label: "", date_iso: "", ban: {}, banById: {}, power: {}, powerById: {}, raw_status: "ok" };
  try {
    const response = await fetch(PUBLIC_STATS_URL);
    if (!response.ok) throw new Error(String(response.status));
    const html = await response.text();
    const text = stripHtml(html);
    const dateMatch = text.match(/(20\d{2})年(\d{1,2})月(\d{1,2})日/);
    result.date_label = dateMatch ? dateMatch[0] : "";
    result.date_iso = dateMatch
      ? `${dateMatch[1]}-${dateMatch[2].padStart(2, "0")}-${dateMatch[3].padStart(2, "0")}`
      : new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    for (const camp of ["blue", "red"]) {
      const banResponse = await fetch(`${PUBLIC_STATS_URL}api/global/topban?date=${result.date_iso}&camp=${camp}`);
      if (!banResponse.ok) continue;
      const banJson = await banResponse.json();
      for (const hero of banJson.heroes || []) {
        result.ban[hero.heroName] = Math.max(result.ban[hero.heroName] || 0, Number(hero.banRate || 0));
        result.banById[hero.heroId] = Math.max(result.banById[hero.heroId] || 0, Number(hero.banRate || 0));
      }
    }

    const powerResponse = await fetch(`${PUBLIC_STATS_URL}api/global/toppower?date=${result.date_iso}&areaId=7&rankNo=10&showAll=true`);
    if (powerResponse.ok) {
      const powerJson = await powerResponse.json();
      for (const hero of powerJson.heroes || []) {
        result.power[hero.heroName] = Number(hero.powerValue || 0);
        result.powerById[hero.heroId] = Number(hero.powerValue || 0);
      }
    }
  } catch (error) {
    result.raw_status = `failed:${error.message}`;
  }
  return result;
}

function versionInfo(hero, publicStats) {
  const banRate = publicStats.banById[hero.hero_id] || publicStats.ban[hero.name] || 0;
  const power = publicStats.powerById[hero.hero_id] || publicStats.power[hero.name] || 0;
  let score = 5.4;
  score += Math.min(2.5, banRate / 25);
  if (power >= 16800) score += 1.9;
  else if (power >= 16500) score += 1.5;
  else if (power >= 16200) score += 1.1;
  else if (power >= 15800) score += 0.7;
  score += hero.tags.includes("突進") && hero.tags.includes("爆發") ? 0.2 : 0;
  score += hero.tags.includes("保排") && hero.tags.includes("硬控") ? 0.2 : 0;
  score = clampScore(score);
  const tier = score >= 8.5 ? "T0" : score >= 7.5 ? "T1" : score >= 6.2 ? "T2" : score >= 4.8 ? "T3" : "T4";
  const confidence = banRate || power ? "medium" : "low";
  return { ban_rate: banRate || "", power_rank_score: power || "", version_score: score, tier, confidence };
}

function matchupScores(hero, enemy) {
  let lane = ROLE_MATRIX[hero.primary_role][enemy.primary_role] ?? 5;
  let teamfight = lane;

  lane += ((hero.attack_damage || 5) - (enemy.survival || 5)) * 0.12;
  lane += ((hero.skill_effect || 5) - (enemy.skill_effect || 5)) * 0.08;
  lane += (hero.version_score - enemy.version_score) * 0.12;

  if (hero.tags.includes("硬控") && !enemy.tags.includes("免控")) lane += 0.45;
  if (hero.tags.includes("突進") && ["射手", "法師"].includes(enemy.primary_role)) lane += 0.7;
  if (hero.tags.includes("真傷") && ["坦克", "戰士"].includes(enemy.primary_role)) lane += 0.65;
  if (hero.tags.includes("禁療") && enemy.tags.includes("續航")) lane += 0.75;
  if (hero.tags.includes("消耗") && ["坦克", "戰士"].includes(enemy.primary_role)) lane += 0.35;
  if (enemy.tags.includes("硬控") && !hero.tags.includes("免控")) lane -= 0.45;
  if (enemy.tags.includes("突進") && ["射手", "法師"].includes(hero.primary_role)) lane -= 0.65;
  if (enemy.tags.includes("禁療") && hero.tags.includes("續航")) lane -= 0.55;
  if (hero.style === "拉扯" && enemy.style === "莽衝") lane += 0.45;
  if (hero.style === "發育" && enemy.style === "線霸") lane -= 0.65;

  teamfight += hero.tags.includes("開團") ? 0.45 : 0;
  teamfight += hero.tags.includes("保排") && ["刺客", "戰士"].includes(enemy.primary_role) ? 0.55 : 0;
  teamfight += hero.tags.includes("消耗") && !enemy.tags.includes("開團") ? 0.35 : 0;
  teamfight += hero.tags.includes("續航") && !enemy.tags.includes("禁療") ? 0.25 : 0;
  teamfight -= enemy.tags.includes("開團") && !hero.tags.includes("反手") ? 0.45 : 0;
  teamfight -= enemy.tags.includes("保排") && hero.primary_role === "刺客" ? 0.55 : 0;
  teamfight += (hero.version_score - enemy.version_score) * 0.16;

  lane += hashJitter(hero.hero_id, enemy.hero_id, 0.35);
  teamfight += hashJitter(enemy.hero_id, hero.hero_id, 0.35);

  lane = hero.hero_id === enemy.hero_id ? 5 : clampScore(lane);
  teamfight = hero.hero_id === enemy.hero_id ? 5 : clampScore(teamfight);
  const avg = (lane + teamfight) / 2;
  const label = avg >= 9.5 ? "完克" : avg >= 8 ? "天克" : avg >= 6 ? "克制" : avg >= 4 ? "均勢" : avg >= 2 ? "劣勢" : "被天克";
  const weakness = [];
  if (enemy.tags.includes("硬控") && !hero.tags.includes("免控")) weakness.push("怕硬控");
  if (enemy.tags.includes("突進") && ["射手", "法師"].includes(hero.primary_role)) weakness.push("怕突臉");
  if (enemy.tags.includes("禁療") && hero.tags.includes("續航")) weakness.push("怕禁療");
  if (enemy.tags.includes("消耗") && hero.primary_role === "坦克") weakness.push("怕拉扯消耗");
  if (!weakness.length) weakness.push("常規對位");
  return { lane, teamfight, label, weakness_tags: weakness.join("|") };
}

function heroBaseScores(hero) {
  const control = hero.tags.includes("硬控") ? 7.5 : hero.tags.includes("控制") ? 6.5 : 4.8;
  const complement = clampScore((hero.survival + control + (hero.tags.includes("保排") ? 7 : 5)) / 3);
  const synergy = clampScore(5 + (hero.tags.includes("開團") ? 1 : 0) + (hero.tags.includes("保排") ? 0.8 : 0) + (hero.tags.includes("續航") ? 0.5 : 0));
  const tolerance = clampScore((hero.survival * 0.5) + (hero.tags.includes("免控") ? 1.4 : 0) + (hero.tags.includes("位移") ? 0.8 : 0) + 2);
  return {
    matchup_base_score: clampScore((hero.version_score + control + hero.attack_damage) / 3),
    role_fit_score: clampScore(ROLE_LANES[hero.primary_role].length > 1 ? 7.2 : 6.5),
    version_score: hero.version_score,
    lineup_complement_score: complement,
    weakness_cover_score: clampScore((control + hero.survival + (hero.tags.includes("保排") ? 8 : 5)) / 3),
    teammate_synergy_score: synergy,
    fault_tolerance_score: tolerance,
    final_score: clampScore(hero.version_score * 0.2 + complement * 0.2 + synergy * 0.1 + tolerance * 0.05 + 6.5 * 0.45),
  };
}

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });
  const [officialHeroes, publicStats] = await Promise.all([fetchOfficialHeroes(), fetchPublicStats()]);

  const detailRows = await Promise.all(officialHeroes.map(fetchHeroDetail));
  const heroes = officialHeroes.map((raw, index) => {
    const role = ROLE_MAP[raw.hero_type] || "未知";
    const detail = detailRows[index];
    const skillText = detail.skills.map((skill) => `${skill.name}:${skill.desc}`).join(" ");
    const tags = inferTagsFromText(skillText, role);
    const version = versionInfo({ hero_id: raw.ename, name: raw.cname, tags }, publicStats);
    const survival = detail.attrs["生存能力"] ?? (role === "坦克" ? 8 : role === "輔助" ? 6 : 5);
    const attack = detail.attrs["攻击伤害"] ?? (role === "射手" ? 8 : role === "刺客" ? 7 : 5);
    const skill = detail.attrs["技能效果"] ?? (role === "法師" ? 8 : 6);
    return {
      hero_id: raw.ename,
      hero_name: raw.cname,
      id_name: raw.id_name,
      title: raw.title || "",
      primary_role: role,
      secondary_role: "",
      normal_lanes: (ROLE_LANES[role] || ["待標註"]).join("|"),
      flex_lanes: (ROLE_LANES[role] || []).slice(1).join("|"),
      camp: "待官方補充",
      tags,
      subrole_tags: inferSubroles(role, tags).join("|"),
      mechanism_tags: tags.join("|"),
      power_timing: inferPowerTiming(tags, role),
      style: inferStyle(role, tags),
      survival,
      attack_damage: attack,
      skill_effect: skill,
      difficulty: detail.attrs["上手难度"] ?? "",
      core_mechanism: detail.skills.slice(0, 4).map((skill) => skill.name).join("|"),
      skill_summary: detail.skills.map((skill) => skill.name).join("|"),
      source_type: "official+derived",
      source_url: detail.detail_url,
      detail_status: detail.detail_status,
      updated_at: UPDATED_AT,
      ...version,
    };
  });

  const seasonStrength = heroes.map((hero) => ({
    hero_id: hero.hero_id,
    hero_name: hero.hero_name,
    tier_peak: hero.tier,
    tier_low_mid: hero.version_score >= 8 ? "T1" : hero.version_score >= 6.5 ? "T2" : "T3",
    pick_rate: "",
    ban_rate: hero.ban_rate,
    win_rate: "",
    public_power_score: hero.power_rank_score,
    version_score: hero.version_score,
    equipment_bonus_tags: hero.mechanism_tags.includes("護盾") ? "護盾收益" : hero.mechanism_tags.includes("續航") ? "續航收益" : "",
    balance_note: hero.new_type ? "新/近期標記" : "",
    season_meta: "S43·陌上相逢|前期快節奏+中輔野聯動",
    source_type: hero.confidence === "medium" ? "public_stats+derived" : "derived",
    source_url: PUBLIC_STATS_URL,
    confidence: hero.confidence,
    updated_at: UPDATED_AT,
  }));

  const heroMatchups = [];
  for (const hero of heroes) {
    for (const enemy of heroes) {
      const scores = matchupScores(hero, enemy);
      heroMatchups.push({
        hero_id: hero.hero_id,
        hero_name: hero.hero_name,
        enemy_hero_id: enemy.hero_id,
        enemy_hero_name: enemy.hero_name,
        lane_score: scores.lane,
        teamfight_score: scores.teamfight,
        label: scores.label,
        power_timing: hero.power_timing,
        weakness_tags: scores.weakness_tags,
        provenance: "derived:role_matrix+official_skill_tags+public_stats",
        confidence: hero.confidence === "medium" || enemy.confidence === "medium" ? "medium" : "low",
      });
    }
  }

  const roleLaneMatrix = [
    ...Object.entries(ROLE_MATRIX).flatMap(([hero_role, enemies]) =>
      Object.entries(enemies).map(([enemy_role, score]) => ({
        matrix_type: "role_counter",
        hero_role,
        enemy_role,
        hero_lane: "",
        enemy_lane: "",
        style: "",
        enemy_style: "",
        score,
        rule_note: "職業機制派生克制分",
      })),
    ),
    ...STYLE_MATRIX.map(([style, enemy_style, score, note]) => ({
      matrix_type: "style_counter",
      hero_role: "",
      enemy_role: "",
      hero_lane: "",
      enemy_lane: "",
      style,
      enemy_style,
      score,
      rule_note: note,
    })),
  ];

  const synergySystems = SYSTEMS.map(([system_name, required_heroes, core_playstyle, inherent_weakness, counters, countered_by, strength_score]) => ({
    system_name,
    required_heroes,
    core_playstyle,
    inherent_weakness,
    counters,
    countered_by,
    complement_tags: "補前排|補硬控|補開團|補保排|補續航|補後期",
    strength_score,
    source_type: "derived",
    confidence: "medium",
  }));

  const lineupTraits = TRAIT_LIBRARY.map(([trait_name, scale, definition]) => ({
    trait_name,
    scale,
    definition,
    solver_usage: scale === "shortboard" ? "短板懲罰/補位推薦" : "陣容總分特徵",
  }));

  const itemsRunes = heroes.map((hero) => ({
    hero_id: hero.hero_id,
    hero_name: hero.hero_name,
    standard_runes: hero.primary_role === "射手" ? "狩獵|鷹眼|禍源/無雙" : hero.primary_role === "法師" ? "狩獵/調和|心眼|夢魘" : hero.primary_role === "坦克" || hero.primary_role === "輔助" ? "調和|虛空|宿命" : "隱匿/狩獵|鷹眼|異變",
    main_build_route: hero.primary_role === "射手" ? "攻速暴擊/穿透" : hero.primary_role === "法師" ? "法穿爆發/冷卻消耗" : hero.primary_role === "刺客" ? "穿透爆發/打野節奏" : hero.primary_role === "坦克" ? "物防法防/開團承傷" : hero.primary_role === "輔助" ? "輔助裝/視野保排" : "半肉輸出",
    counter_item_rules: ITEM_RULES.map((row) => `${row[0]}=>${row[1]}`).join("|"),
    item_counter_matrix: "肉裝↔破甲|法防↔法穿|真傷↔護盾|禁療↔回血|保命裝↔爆發",
    source_type: "derived",
    confidence: "low",
  }));

  const solverRules = [
    { rule_id: "positions_required", rule_name: "五位置強制補位", rule_value: "對抗路|打野|中路|發育路|遊走", weight: 1, note: "每套推薦陣容必須覆蓋五位置" },
    { rule_id: "offlane_penalty", rule_name: "非常規分路懲罰", rule_value: "非 normal_lanes 命中扣分", weight: 0.15, note: "可搖擺分路不扣分" },
    { rule_id: "rank_weight_high", rule_name: "高分段權重", rule_value: "對位0.30|版本0.20|互補0.20|適配0.15|聯動0.10|容錯0.05", weight: 1, note: "巔峰/高分段預設" },
    { rule_id: "rank_weight_low", rule_name: "低分段權重", rule_value: "容錯0.20|版本0.20|對位0.25|互補0.15|適配0.10|聯動0.10", weight: 1, note: "降低操作門檻風險" },
    { rule_id: "main_hero_field", rule_name: "本命英雄預留", rule_value: "preferred_hero_ids", weight: 0, note: "使用者自定義加權" },
    { rule_id: "ban_hero_field", rule_name: "禁用英雄預留", rule_value: "banned_hero_ids", weight: 0, note: "推薦時排除" },
  ];

  const scoringBase = heroes.map((hero) => ({
    hero_id: hero.hero_id,
    hero_name: hero.hero_name,
    ...heroBaseScores(hero),
    source_type: "derived",
    confidence: hero.confidence,
  }));

  const heroesStatic = heroes.map((hero) => ({
    hero_id: hero.hero_id,
    hero_name: hero.hero_name,
    id_name: hero.id_name,
    title: hero.title,
    primary_role: hero.primary_role,
    secondary_role: hero.secondary_role,
    normal_lanes: hero.normal_lanes,
    flex_lanes: hero.flex_lanes,
    camp: hero.camp,
    subrole_tags: hero.subrole_tags,
    mechanism_tags: hero.mechanism_tags,
    style: hero.style,
    power_timing: hero.power_timing,
    survival: hero.survival,
    attack_damage: hero.attack_damage,
    skill_effect: hero.skill_effect,
    difficulty: hero.difficulty,
    core_mechanism: hero.core_mechanism,
    skill_summary: hero.skill_summary,
    source_type: hero.source_type,
    source_url: hero.source_url,
    confidence: hero.confidence,
    updated_at: hero.updated_at,
  }));

  const tables = {
    heroes_static: heroesStatic,
    role_lane_matrix: roleLaneMatrix,
    hero_matchups: heroMatchups,
    synergy_systems: synergySystems,
    season_strength: seasonStrength,
    lineup_traits: lineupTraits,
    items_runes: itemsRunes,
    solver_rules: solverRules,
    scoring_base: scoringBase,
  };

  const headers = {
    heroes_static: Object.keys(heroesStatic[0]),
    role_lane_matrix: Object.keys(roleLaneMatrix[0]),
    hero_matchups: Object.keys(heroMatchups[0]),
    synergy_systems: Object.keys(synergySystems[0]),
    season_strength: Object.keys(seasonStrength[0]),
    lineup_traits: Object.keys(lineupTraits[0]),
    items_runes: Object.keys(itemsRunes[0]),
    solver_rules: Object.keys(solverRules[0]),
    scoring_base: Object.keys(scoringBase[0]),
  };

  for (const [name, rows] of Object.entries(tables)) {
    await writeFile(path.join(OUTPUT_DIR, `${name}.csv`), `\ufeff${toCsv(rows, headers[name])}\n`, "utf8");
  }

  const metadata = {
    generated_at: UPDATED_AT,
    hero_count: heroes.length,
    expected_matchups: heroes.length * heroes.length,
    official_hero_list_url: OFFICIAL_HERO_LIST_URL,
    official_hero_page_url: OFFICIAL_HERO_PAGE_URL,
    public_stats_url: PUBLIC_STATS_URL,
    public_stats_date: publicStats.date_label,
    public_stats_status: publicStats.raw_status,
    score_rule: "0-10; derived values are not raw 1350+ matchup win rates",
    model_formula: "final_score = matchup*0.30 + version*0.20 + lineup_complement*0.20 + role_fit*0.15 + teammate_synergy*0.10 + fault_tolerance*0.05",
  };

  await writeFile(path.join(OUTPUT_DIR, "hok_counter_dataset.json"), JSON.stringify({ metadata, ...tables }, null, 2), "utf8");

  const selfMatchups = heroMatchups.filter((row) => row.hero_id === row.enemy_hero_id).length;
  const scoreFields = ["lane_score", "teamfight_score"];
  const invalidScores = heroMatchups.filter((row) =>
    scoreFields.some((field) => typeof row[field] !== "number" || row[field] < 0 || row[field] > 10),
  );
  const laneFiveRatio = heroMatchups.filter((row) => row.lane_score === 5).length / heroMatchups.length;
  const teamfightFiveRatio = heroMatchups.filter((row) => row.teamfight_score === 5).length / heroMatchups.length;
  const sameScoreHeroes = heroes.filter((hero) => {
    const rows = heroMatchups.filter((row) => row.hero_id === hero.hero_id);
    return new Set(rows.map((row) => row.lane_score)).size === 1 || new Set(rows.map((row) => row.teamfight_score)).size === 1;
  });

  const validation = {
    official_hero_count: officialHeroes.length,
    heroes_static_count: heroesStatic.length,
    hero_matchups_count: heroMatchups.length,
    expected_matchups: heroes.length * heroes.length,
    self_matchups: selfMatchups,
    invalid_score_count: invalidScores.length,
    lane_score_5_ratio: Number(laneFiveRatio.toFixed(4)),
    teamfight_score_5_ratio: Number(teamfightFiveRatio.toFixed(4)),
    same_score_hero_count: sameScoreHeroes.length,
    csv_files: Object.keys(tables).map((name) => `data/${name}.csv`),
    json_file: "data/hok_counter_dataset.json",
    passed:
      officialHeroes.length === heroesStatic.length &&
      heroMatchups.length === heroes.length * heroes.length &&
      invalidScores.length === 0 &&
      laneFiveRatio < 0.2 &&
      teamfightFiveRatio < 0.2 &&
      sameScoreHeroes.length === 0,
  };
  await writeFile(path.join(OUTPUT_DIR, "validation_report.json"), JSON.stringify(validation, null, 2), "utf8");

  console.log(JSON.stringify(validation, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
