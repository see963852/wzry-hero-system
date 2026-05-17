export type RankMode = "high" | "low";

export type HeroStatic = {
  hero_id: number;
  hero_name: string;
  title: string;
  primary_role: string;
  normal_lanes: string;
  flex_lanes: string;
  subrole_tags: string;
  mechanism_tags: string;
  style: string;
  power_timing: string;
  survival: number;
  attack_damage: number;
  skill_effect: number;
  confidence: string;
};

export type HeroMatchup = {
  hero_id: number;
  hero_name: string;
  enemy_hero_id: number;
  enemy_hero_name: string;
  lane_score: number;
  teamfight_score: number;
  label: string;
  power_timing: string;
  weakness_tags: string;
  confidence: string;
};

export type ScoringBase = {
  hero_id: number;
  hero_name: string;
  matchup_base_score: number;
  role_fit_score: number;
  version_score: number;
  lineup_complement_score: number;
  weakness_cover_score: number;
  teammate_synergy_score: number;
  fault_tolerance_score: number;
  final_score: number;
  confidence: string;
};

export type SeasonStrength = {
  hero_id: number;
  hero_name: string;
  tier_peak: string;
  tier_low_mid: string;
  ban_rate: number | "";
  public_power_score: number | "";
  version_score: number;
  confidence: string;
};

export type Dataset = {
  metadata: {
    hero_count: number;
    public_stats_date: string;
    score_rule: string;
  };
  heroes_static: HeroStatic[];
  hero_matchups: HeroMatchup[];
  scoring_base: ScoringBase[];
  season_strength: SeasonStrength[];
};

export type RecommendRequest = {
  enemyHeroIds?: number[];
  bannedHeroIds?: number[];
  preferredHeroIds?: number[];
  rankMode?: RankMode;
};

export type Recommendation = {
  lane: string;
  heroId: number;
  heroName: string;
  role: string;
  tier: string;
  score: number;
  scoreBreakdown: {
    matchup: number;
    version: number;
    complement: number;
    roleFit: number;
    synergy: number;
    tolerance: number;
    preferredBonus: number;
  };
  counters: Array<{
    enemyHeroId: number;
    enemyHeroName: string;
    laneScore: number;
    teamfightScore: number;
    label: string;
  }>;
};

export type RecommendResponse = {
  bestLineup: Recommendation[];
  laneCounters: Recommendation[];
  teamWeaknesses: string[];
  scoreBreakdown: {
    teamScore: number;
    rankMode: RankMode;
    enemyHeroIds: number[];
    bannedHeroIds: number[];
    preferredHeroIds: number[];
  };
};
