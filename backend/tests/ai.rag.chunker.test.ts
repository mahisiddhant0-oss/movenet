import { describe, expect, it } from "vitest";

import { chunkRagDocument } from "../src/modules/ai/rag/rag.chunker.js";
import type { RagDocument } from "../src/modules/ai/rag/rag.types.js";

const document: RagDocument = {
  metadata: {
    sourceId: "shipper-guide",
    version: 1,
    title: "MoveNet Shipper Guide",
    audience: "SHIPPER",
    contentType: "HELP",
    status: "DRAFT"
  },
  content: `# MoveNet Shipper Guide

## Creating a load

A shipper can create and publish a load.

The load contains pickup and delivery information.

## Reviewing offers

A shipper can review offers submitted by truck agencies.

The shipper should compare price, vehicle capacity, and availability.`
};

describe("RAG document chunker", () => {
  it("creates deterministic chunks with source metadata", () => {
    const firstRun = chunkRagDocument(document);
    const secondRun = chunkRagDocument(document);

    expect(firstRun).toEqual(secondRun);
    expect(firstRun.length).toBeGreaterThan(0);

    expect(firstRun[0]).toMatchObject({
      chunkId: "shipper-guide:v1:chunk-001",
      sourceId: "shipper-guide",
      sourceVersion: 1,
      title: "MoveNet Shipper Guide",
      audience: "SHIPPER",
      ordinal: 0
    });
  });

  it("preserves the markdown section path", () => {
    const chunks = chunkRagDocument(document);

    const creatingLoadChunk = chunks.find((chunk) =>
      chunk.content.includes("A shipper can create")
    );

    const reviewingOffersChunk = chunks.find((chunk) =>
      chunk.content.includes("A shipper can review")
    );

    expect(creatingLoadChunk?.sectionPath).toEqual([
      "MoveNet Shipper Guide",
      "Creating a load"
    ]);

    expect(reviewingOffersChunk?.sectionPath).toEqual([
      "MoveNet Shipper Guide",
      "Reviewing offers"
    ]);
  });

  it("keeps chunks within the configured character limit", () => {
    const chunks = chunkRagDocument(document, {
      maxCharacters: 120,
      overlapCharacters: 20
    });

    expect(chunks.length).toBeGreaterThan(1);

    for (const chunk of chunks) {
      expect(chunk.content.length).toBeLessThanOrEqual(120);
    }
  });

  it("rejects invalid chunking options", () => {
    expect(() =>
      chunkRagDocument(document, {
        maxCharacters: 0
      })
    ).toThrow("maxCharacters");

    expect(() =>
      chunkRagDocument(document, {
        maxCharacters: 100,
        overlapCharacters: 100
      })
    ).toThrow("overlapCharacters");

    expect(() =>
      chunkRagDocument(document, {
        maxCharacters: 100,
        overlapCharacters: -1
      })
    ).toThrow("overlapCharacters");
  });

  it("returns no chunks for an empty document", () => {
    const emptyDocument: RagDocument = {
      ...document,
      content: ""
    };

    expect(chunkRagDocument(emptyDocument)).toEqual([]);
  });
});