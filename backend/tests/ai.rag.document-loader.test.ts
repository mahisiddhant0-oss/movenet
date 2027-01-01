import { describe, expect, it } from "vitest";

import {
  loadAllRagDocuments,
  loadRagDocument
} from "../src/modules/ai/rag/rag.document-loader.js";

describe("RAG document loader", () => {
  it("loads a registered document with its metadata", async () => {
    const document = await loadRagDocument(
      "shipper-guide"
    );

    expect(document.metadata).toEqual({
      sourceId: "shipper-guide",
      version: 1,
      title: "MoveNet Shipper Guide",
      audience: "SHIPPER",
      contentType: "HELP",
      status: "ACTIVE"
    });

    expect(document.content).toContain(
      "# MoveNet Shipper Guide"
    );
  });

  it("loads every registered knowledge document", async () => {
    const documents = await loadAllRagDocuments();

    expect(documents).toHaveLength(5);
    expect(
      documents.map((document) => document.metadata.sourceId)
    ).toEqual([
      "shipper-guide",
      "agency-guide",
      "booking-guide",
      "logistics-glossary",
      "assistant-safety"
    ]);

    for (const document of documents) {
      expect(document.content.trim().length).toBeGreaterThan(0);
    }
  });

  it("rejects an unknown source ID", async () => {
    await expect(
      loadRagDocument("unknown-source")
    ).rejects.toThrow(
      'RAG source "unknown-source" is not registered.'
    );
  });
});
