import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Dataset } from "./types";

let datasetCache: Promise<Dataset> | null = null;

export function loadDataset() {
  datasetCache ??= readFile(path.join(process.cwd(), "data", "hok_counter_dataset.json"), "utf8").then(
    (content) => JSON.parse(content) as Dataset,
  );
  return datasetCache;
}

export function splitTags(value: string) {
  return value
    .split("|")
    .map((tag) => tag.trim())
    .filter(Boolean);
}
