import { describe, expect, it } from "vitest";

import { PostgresRagVectorStore } from "../src/modules/ai/rag/rag.vector-store.js";
import { toRagVectorRecords } from "../src/modules/ai/rag/rag.vector-store.types.js";
import type { RagStoredEmbedding } from "../src/modules/ai/rag/rag.vector-store.types.js";

const storedEmbedding: RagStoredEmbedding = {
  sourceStatus: "ACTIVE",
  contentType: "HELP",
  embedding: [0.1, 0.2, 0.3],
  chunk: {
    chunkId: "shipper-guide:v1:chunk-001",
    sourceId: "shipper-guide",
    sourceVersion: 1,
    title: "MoveNet Shipper Guide",
    sectionPath: ["Creating a shipment"],
    audience: "SHIPPER",
    content: "Create a shipment with pickup and delivery details.",
    ordinal: 0
  }
};

describe("RAG vector storage", () => {
  it("maps embedded chunks to persistence records", () => {
    expect(toRagVectorRecords([storedEmbedding])).toEqual([
      {
        chunkId: "shipper-guide:v1:chunk-001",
        sourceId: "shipper-guide",
        sourceVersion: 1,
        title: "MoveNet Shipper Guide",
        sectionPath: ["Creating a shipment"],
        audience: "SHIPPER",
        contentType: "HELP",
        sourceStatus: "ACTIVE",
        content: "Create a shipment with pickup and delivery details.",
        ordinal: 0,
        embedding: [0.1, 0.2, 0.3]
      }
    ]);
  });

  it("upserts records with parameterized SQL and stores metadata", async () => {
    const calls: Array<{ text: string; values?: unknown[] }> = [];
    const pool = {
      query: async (
        text: string,
        values?: unknown[]
      ) => {
        calls.push({ text, values });
        return { rows: [] };
      }
    };
    const store = new PostgresRagVectorStore(pool);

    await store.upsert(toRagVectorRecords([storedEmbedding]));

    expect(calls).toHaveLength(1);
    expect(calls[0]?.text).toContain('INSERT INTO "rag_chunk_embeddings"');
    expect(calls[0]?.text).toContain("ON CONFLICT (\"chunk_id\") DO UPDATE");
    expect(calls[0]?.values).toEqual([
      "shipper-guide:v1:chunk-001",
      "shipper-guide",
      1,
      "MoveNet Shipper Guide",
      ["Creating a shipment"],
      "SHIPPER",
      "HELP",
      "ACTIVE",
      "Create a shipment with pickup and delivery details.",
      0,
      [0.1, 0.2, 0.3],
      3
    ]);
  });

  it("rejects invalid vectors before writing to PostgreSQL", async () => {
    const pool = {
      query: async () => ({ rows: [] })
    };
    const store = new PostgresRagVectorStore(pool);

    await expect(
      store.upsert([
        {
          ...toRagVectorRecords([storedEmbedding])[0]!,
          embedding: [Number.NaN]
        }
      ])
    ).rejects.toThrow("invalid embedding");
  });

  it("supports deleting one source version and counting records", async () => {
    const calls: Array<{ text: string; values?: unknown[] }> = [];
    const pool = {
      query: async (
        text: string,
        values?: unknown[]
      ) => {
        calls.push({ text, values });
        return text.includes("COUNT")
          ? { rows: [{ count: "4" }] }
          : { rows: [] };
      }
    };
    const store = new PostgresRagVectorStore(pool);

    await store.deleteSourceVersion("shipper-guide", 1);
    await expect(store.count()).resolves.toBe(4);

    expect(calls[0]?.text).toContain("DELETE FROM");
    expect(calls[0]?.values).toEqual(["shipper-guide", 1]);
  });

  it("filters candidates by active status and audience", async () => {
    const calls: Array<{ text: string; values?: unknown[] }> = [];
    const pool = {
      query: async (
        text: string,
        values?: unknown[]
      ) => {
        calls.push({ text, values });
        return { rows: [] };
      }
    };
    const store = new PostgresRagVectorStore(pool);

    await store.findActiveCandidates("AGENCY");

    expect(calls[0]?.text).toContain('FROM "rag_chunk_embeddings"');
    expect(calls[0]?.text).toContain('"source_status" = \'ACTIVE\'');
    expect(calls[0]?.text).toContain('"audience" IN ($1, \'ALL\')');
    expect(calls[0]?.values).toEqual(["AGENCY"]);
  });
});
