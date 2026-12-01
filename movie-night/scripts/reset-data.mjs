// Stand-in for the reset script of the session 4 lab-files.
// Copies data/seed/*.json over data/: run it after your tests fill the files.
import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
const seedDir = path.join(dataDir, "seed");

for (const file of await readdir(seedDir)) {
  if (file.endsWith(".json")) await copyFile(path.join(seedDir, file), path.join(dataDir, file));
}
console.log("data/ restored from data/seed/");
