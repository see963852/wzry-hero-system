import { NextResponse } from "next/server";
import { loadDataset } from "@/lib/dataset";
import { recommendLineup } from "@/lib/recommend";
import type { RankMode, RecommendRequest } from "@/lib/types";

function normalizeIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((id) => Number(id)).filter((id) => Number.isInteger(id));
}

function normalizeRankMode(value: unknown): RankMode {
  return value === "low" ? "low" : "high";
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RecommendRequest;
    const dataset = await loadDataset();
    const result = recommendLineup(dataset, {
      enemyHeroIds: normalizeIds(body.enemyHeroIds),
      bannedHeroIds: normalizeIds(body.bannedHeroIds),
      preferredHeroIds: normalizeIds(body.preferredHeroIds),
      rankMode: normalizeRankMode(body.rankMode),
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "推薦計算失敗，請檢查輸入格式。" }, { status: 400 });
  }
}
