import { splitTags } from "./dataset";
import type { Dataset, HeroMatchup, HeroStatic, RankMode, Recommendation, RecommendResponse } from "./types";

const LANES = ["對抗路", "打野", "中路", "發育路", "遊走"] as const;

const HIGH_RANK_WEIGHTS = {
  matchup: 0.3,
  version: 0.2,
  complement: 0.2,
  roleFit: 0.15,
  synergy: 0.1,
  tolerance: 0.05,
};

const LOW_RANK_WEIGHTS = {
  matchup: 0.25,
  version: 0.2,
  complement: 0.15,
  roleFit: 0.1,
  synergy: 0.1,
  tolerance: 0.2,
};

type Indexes = {
  heroesById: Map<number, HeroStatic>;
  scoringById: Map<number, Dataset["scoring_base"][number]>;
  seasonById: Map<number, Dataset["season_strength"][number]>;
  matchupsByHeroId: Map<number, HeroMatchup[]>;
};

function clampScore(value: number) {
  return Math.max(0, Math.min(10, Math.round(value * 10) / 10));
}

function buildIndexes(dataset: Dataset): Indexes {
  const matchupsByHeroId = new Map<number, HeroMatchup[]>();
  for (const matchup of dataset.hero_matchups) {
    const rows = matchupsByHeroId.get(matchup.hero_id) ?? [];
    rows.push(matchup);
    matchupsByHeroId.set(matchup.hero_id, rows);
  }

  return {
    heroesById: new Map(dataset.heroes_static.map((hero) => [hero.hero_id, hero])),
    scoringById: new Map(dataset.scoring_base.map((score) => [score.hero_id, score])),
    seasonById: new Map(dataset.season_strength.map((row) => [row.hero_id, row])),
    matchupsByHeroId,
  };
}

function heroCanLane(hero: HeroStatic, lane: string) {
  const lanes = `${hero.normal_lanes}|${hero.flex_lanes}`;
  return lanes.includes(lane);
}

function averageMatchup(matchups: HeroMatchup[], enemyHeroIds: number[]) {
  const selected = matchups.filter((row) => enemyHeroIds.includes(row.enemy_hero_id));
  if (!selected.length) return 5;
  const total = selected.reduce((sum, row) => sum + row.lane_score * 0.55 + row.teamfight_score * 0.45, 0);
  return clampScore(total / selected.length);
}

function topCounters(matchups: HeroMatchup[], enemyHeroIds: number[]) {
  return matchups
    .filter((row) => enemyHeroIds.includes(row.enemy_hero_id))
    .map((row) => ({
      enemyHeroId: row.enemy_hero_id,
      enemyHeroName: row.enemy_hero_name,
      laneScore: row.lane_score,
      teamfightScore: row.teamfight_score,
      label: row.label,
    }))
    .sort((a, b) => b.laneScore + b.teamfightScore - (a.laneScore + a.teamfightScore));
}

function scoreHero(params: {
  hero: HeroStatic;
  lane: string;
  enemyHeroIds: number[];
  preferredHeroIds: Set<number>;
  rankMode: RankMode;
  indexes: Indexes;
}) {
  const { hero, lane, enemyHeroIds, preferredHeroIds, rankMode, indexes } = params;
  const scoring = indexes.scoringById.get(hero.hero_id);
  const matchups = indexes.matchupsByHeroId.get(hero.hero_id) ?? [];
  const weights = rankMode === "low" ? LOW_RANK_WEIGHTS : HIGH_RANK_WEIGHTS;
  const matchup = averageMatchup(matchups, enemyHeroIds);
  const version = scoring?.version_score ?? 5;
  const complement = scoring?.lineup_complement_score ?? 5;
  const roleFit = scoring?.role_fit_score ?? 5;
  const synergy = scoring?.teammate_synergy_score ?? 5;
  const tolerance = scoring?.fault_tolerance_score ?? 5;
  const offlanePenalty = heroCanLane(hero, lane) ? 0 : 1.5;
  const preferredBonus = preferredHeroIds.has(hero.hero_id) ? 0.7 : 0;
  const score =
    matchup * weights.matchup +
    version * weights.version +
    complement * weights.complement +
    roleFit * weights.roleFit +
    synergy * weights.synergy +
    tolerance * weights.tolerance -
    offlanePenalty +
    preferredBonus;

  return {
    score: clampScore(score),
    breakdown: {
      matchup,
      version,
      complement,
      roleFit,
      synergy,
      tolerance,
      preferredBonus,
    },
    counters: topCounters(matchups, enemyHeroIds),
  };
}

function inferTeamWeaknesses(lineup: Recommendation[], indexes: Indexes) {
  const tags = lineup.flatMap((item) => splitTags(indexes.heroesById.get(item.heroId)?.mechanism_tags ?? ""));
  const roles = new Set(lineup.map((item) => item.role));
  const count = (tag: string) => tags.filter((value) => value === tag).length;
  const weaknesses = [];

  if (!roles.has("坦克") && count("前排") < 1) weaknesses.push("缺前排");
  if (count("硬控") < 2) weaknesses.push("缺硬控");
  if (count("開團") < 2) weaknesses.push("缺開團");
  if (count("反手") < 1 && count("保排") < 1) weaknesses.push("無反手");
  if (count("保排") < 1) weaknesses.push("怕突臉");
  if (count("消耗") < 1) weaknesses.push("守塔差");

  return weaknesses.length ? weaknesses : ["結構完整"];
}

export function recommendLineup(dataset: Dataset, request: {
  enemyHeroIds: number[];
  bannedHeroIds: number[];
  preferredHeroIds: number[];
  rankMode: RankMode;
}): RecommendResponse {
  const indexes = buildIndexes(dataset);
  const enemyHeroIds = request.enemyHeroIds.filter((id) => indexes.heroesById.has(id)).slice(0, 5);
  const bannedHeroIds = new Set([...request.bannedHeroIds, ...enemyHeroIds]);
  const preferredHeroIds = new Set(request.preferredHeroIds);
  const selected = new Set<number>();
  const bestLineup: Recommendation[] = [];

  for (const lane of LANES) {
    const laneCandidates = dataset.heroes_static
      .filter((hero) => !bannedHeroIds.has(hero.hero_id) && !selected.has(hero.hero_id))
      .filter((hero) => heroCanLane(hero, lane));
    const candidates = laneCandidates.length
      ? laneCandidates
      : dataset.heroes_static.filter((hero) => !bannedHeroIds.has(hero.hero_id) && !selected.has(hero.hero_id));

    const ranked = candidates
      .map((hero) => {
        const result = scoreHero({
          hero,
          lane,
          enemyHeroIds,
          preferredHeroIds,
          rankMode: request.rankMode,
          indexes,
        });
        const season = indexes.seasonById.get(hero.hero_id);
        return {
          lane,
          heroId: hero.hero_id,
          heroName: hero.hero_name,
          role: hero.primary_role,
          tier: season?.tier_peak ?? "T3",
          score: result.score,
          scoreBreakdown: result.breakdown,
          counters: result.counters,
        };
      })
      .sort((a, b) => b.score - a.score);

    const pick = ranked[0];
    if (pick) {
      selected.add(pick.heroId);
      bestLineup.push(pick);
    }
  }

  const laneCounters = [...bestLineup].sort((a, b) => b.score - a.score);
  const teamScore = bestLineup.length
    ? clampScore(bestLineup.reduce((sum, item) => sum + item.score, 0) / bestLineup.length)
    : 0;

  return {
    bestLineup,
    laneCounters,
    teamWeaknesses: inferTeamWeaknesses(bestLineup, indexes),
    scoreBreakdown: {
      teamScore,
      rankMode: request.rankMode,
      enemyHeroIds,
      bannedHeroIds: [...request.bannedHeroIds],
      preferredHeroIds: [...request.preferredHeroIds],
    },
  };
}
