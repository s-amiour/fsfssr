import "server-only";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");

export interface ReadOptions {
  delay?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function readJson<T>(file: string, { delay = 0 }: ReadOptions = {}): Promise<T> {
  if (delay > 0) await sleep(delay);
  const raw = await readFile(path.join(DATA_DIR, file), "utf8");
  return JSON.parse(raw) as T;
}

async function writeJson<T>(file: string, data: T): Promise<void> {
  const target = path.join(DATA_DIR, file);
  const temp = `${target}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temp, target);
}

let queue: Promise<unknown> = Promise.resolve();

export function mutate<T, R>(file: string, change: (rows: T[]) => R | Promise<R>): Promise<R> {
  const run = queue.then(async () => {
    const rows = await readJson<T[]>(file);
    const result = await change(rows);
    await writeJson(file, rows);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export const nextId = (rows: { id: number }[]) => rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
