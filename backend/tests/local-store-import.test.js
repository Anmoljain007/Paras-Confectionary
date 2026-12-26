import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readReviewedExport } from "../scripts/import-local-store.js";

let directory;

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = undefined;
});

async function writeExport(value) {
  directory = await mkdtemp(join(tmpdir(), "paras-local-import-"));
  const filePath = join(directory, "export.json");
  await writeFile(filePath, JSON.stringify(value), "utf8");
  return filePath;
}

describe("reviewed local-store import", () => {
  it("refuses an export until a human explicitly marks it reviewed", async () => {
    const filePath = await writeExport({
      format: "paras-local-store-export",
      version: 1,
      review: { approved: false },
      records: {},
    });
    await expect(readReviewedExport(filePath)).rejects.toThrow("set review.approved to true");
  });

  it("accepts only the supported reviewed export format", async () => {
    const filePath = await writeExport({
      format: "paras-local-store-export",
      version: 1,
      review: { approved: true },
      records: { "paras-products-v4": { value: [] } },
    });
    await expect(readReviewedExport(filePath)).resolves.toMatchObject({
      review: { approved: true },
      records: { "paras-products-v4": { value: [] } },
    });
  });

  it("rejects unsupported or malformed exports", async () => {
    const filePath = await writeExport({ format: "other", version: 99, review: { approved: true }, records: {} });
    await expect(readReviewedExport(filePath)).rejects.toThrow("Unsupported local-store export format");
  });
});
