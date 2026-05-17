import { NextResponse } from "next/server";
import { loadDataset } from "@/lib/dataset";

export async function GET() {
  const dataset = await loadDataset();
  const seasonById = new Map(dataset.season_strength.map((row) => [row.hero_id, row]));

  return NextResponse.json({
    metadata: dataset.metadata,
    heroes: dataset.heroes_static.map((hero) => {
      const season = seasonById.get(hero.hero_id);
      return {
        heroId: hero.hero_id,
        heroName: hero.hero_name,
        title: hero.title,
        primaryRole: hero.primary_role,
        normalLanes: hero.normal_lanes,
        flexLanes: hero.flex_lanes,
        mechanismTags: hero.mechanism_tags,
        tier: season?.tier_peak ?? "T3",
        versionScore: season?.version_score ?? 5,
      };
    }),
  });
}
