"use client";

import { useEffect, useMemo, useState } from "react";
import type { RecommendResponse } from "@/lib/types";

type HeroOption = {
  heroId: number;
  heroName: string;
  title: string;
  primaryRole: string;
  normalLanes: string;
  tier: string;
  versionScore: number;
};

const LANES = ["對抗路", "打野", "中路", "發育路", "遊走"];

function parseIds(value: string) {
  return value
    .split(/[,\s，、]+/)
    .map((item) => Number(item.trim()))
    .filter((id) => Number.isInteger(id));
}

export default function Home() {
  const [heroes, setHeroes] = useState<HeroOption[]>([]);
  const [metadata, setMetadata] = useState<{ hero_count?: number; public_stats_date?: string } | null>(null);
  const [enemyHeroIds, setEnemyHeroIds] = useState<string[]>(["", "", "", "", ""]);
  const [bannedInput, setBannedInput] = useState("");
  const [preferredInput, setPreferredInput] = useState("");
  const [rankMode, setRankMode] = useState<"high" | "low">("high");
  const [result, setResult] = useState<RecommendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/heroes")
      .then((response) => response.json())
      .then((data) => {
        setHeroes(data.heroes ?? []);
        setMetadata(data.metadata ?? null);
      })
      .catch(() => setError("英雄資料載入失敗。"));
  }, []);

  const sortedHeroes = useMemo(
    () => [...heroes].sort((a, b) => a.heroName.localeCompare(b.heroName, "zh-Hant")),
    [heroes],
  );

  const selectedEnemyIds = enemyHeroIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0);

  async function submitRecommendation() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enemyHeroIds: selectedEnemyIds,
          bannedHeroIds: parseIds(bannedInput),
          preferredHeroIds: parseIds(preferredInput),
          rankMode,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "推薦失敗");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "推薦失敗。");
    } finally {
      setLoading(false);
    }
  }

  function fillSample() {
    const sample = heroes.slice(0, 5).map((hero) => String(hero.heroId));
    setEnemyHeroIds(sample.length === 5 ? sample : ["105", "106", "107", "108", "109"]);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <h1>王者榮耀陣容智能克制推薦系統</h1>
            <p>官方英雄資料 + 公開版本數據 + 派生對位矩陣，輸出五位置推薦。</p>
          </div>
          <div className="meta">
            <span className="pill">英雄 {metadata?.hero_count ?? heroes.length}</span>
            <span className="pill">版本 {metadata?.public_stats_date ?? "載入中"}</span>
            <span className="pill">MVP</span>
          </div>
        </div>
      </header>

      <div className="container">
        <div className="grid">
          <section className="panel">
            <div className="panel-header">
              <h2>敵方陣容</h2>
              <button className="secondary" type="button" onClick={fillSample}>
                填入範例
              </button>
            </div>
            <div className="panel-body">
              <div className="form-grid">
                {LANES.map((lane, index) => (
                  <div className="field" key={lane}>
                    <label>{lane}</label>
                    <select
                      value={enemyHeroIds[index]}
                      onChange={(event) => {
                        const next = [...enemyHeroIds];
                        next[index] = event.target.value;
                        setEnemyHeroIds(next);
                      }}
                    >
                      <option value="">未選</option>
                      {sortedHeroes.map((hero) => (
                        <option key={hero.heroId} value={hero.heroId}>
                          {hero.heroName}｜{hero.primaryRole}｜{hero.tier}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}

                <div className="inline">
                  <div className="field">
                    <label>禁用英雄 ID</label>
                    <input
                      value={bannedInput}
                      onChange={(event) => setBannedInput(event.target.value)}
                      placeholder="例：519, 518"
                    />
                  </div>
                  <div className="field">
                    <label>本命英雄 ID</label>
                    <input
                      value={preferredInput}
                      onChange={(event) => setPreferredInput(event.target.value)}
                      placeholder="例：106, 111"
                    />
                  </div>
                </div>

                <div className="field">
                  <label>分段模式</label>
                  <select value={rankMode} onChange={(event) => setRankMode(event.target.value as "high" | "low")}>
                    <option value="high">巔峰/高分段</option>
                    <option value="low">低中分段容錯優先</option>
                  </select>
                </div>

                <div className="actions">
                  <button className="primary" type="button" onClick={submitRecommendation} disabled={loading}>
                    {loading ? "演算中" : "生成克制陣容"}
                  </button>
                  <span className="status">已選 {selectedEnemyIds.length}/5</span>
                </div>
                {error ? <div className="error">{error}</div> : null}
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>推薦結果</h2>
              <span className="status">五位置強制補位</span>
            </div>
            <div className="panel-body">
              {result ? (
                <>
                  <div className="score-row">
                    <div className="metric">
                      <span>隊伍總分</span>
                      <strong>{result.scoreBreakdown.teamScore}</strong>
                    </div>
                    <div className="metric">
                      <span>分段模式</span>
                      <strong>{result.scoreBreakdown.rankMode === "high" ? "高分段" : "容錯"}</strong>
                    </div>
                    <div className="metric">
                      <span>短板</span>
                      <strong>{result.teamWeaknesses.length}</strong>
                    </div>
                  </div>

                  <div className="chips">
                    {result.teamWeaknesses.map((weakness) => (
                      <span className="chip" key={weakness}>
                        {weakness}
                      </span>
                    ))}
                  </div>

                  <div className="lineup">
                    {result.bestLineup.map((pick) => (
                      <article className="pick" key={`${pick.lane}-${pick.heroId}`}>
                        <div className="pick-head">
                          <div>
                            <h3>
                              {pick.lane}｜{pick.heroName}
                            </h3>
                            <small>
                              {pick.role}｜{pick.tier}｜克制 {pick.counters[0]?.enemyHeroName ?? "敵方陣容"}
                            </small>
                          </div>
                          <span className="score">{pick.score}</span>
                        </div>
                        <div className="breakdown">
                          <span>對位 {pick.scoreBreakdown.matchup}</span>
                          <span>版本 {pick.scoreBreakdown.version}</span>
                          <span>互補 {pick.scoreBreakdown.complement}</span>
                          <span>適配 {pick.scoreBreakdown.roleFit}</span>
                          <span>聯動 {pick.scoreBreakdown.synergy}</span>
                          <span>容錯 {pick.scoreBreakdown.tolerance}</span>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              ) : (
                <div className="empty">選擇敵方英雄後產生推薦。</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
