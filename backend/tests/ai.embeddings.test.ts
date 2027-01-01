import { describe, expect, it } from "vitest";

import { OpenAIEmbeddingProvider } from "../src/integrations/embeddings/embedding.provider.js";

type EmbeddingCreateCall = {
  model: string;
  input: string[];
};

const createFakeClient = (
  response: {
    model: string;
    data: Array<{
      index: number;
      embedding: number[];
    }>;
  }
) => {
  const calls: EmbeddingCreateCall[] = [];

  const client = {
    embeddings: {
      create: async (
        request: EmbeddingCreateCall
      ) => {
        calls.push(request);
        return response;
      }
    }
  };

  return { client, calls };
};

describe("OpenAIEmbeddingProvider", () => {
  it("embeds a batch and restores the input order", async () => {
    const { client, calls } = createFakeClient({
      model: "text-embedding-3-small",
      data: [
        { index: 1, embedding: [0.3, 0.4, 0.5] },
        { index: 0, embedding: [0.1, 0.2, 0.3] }
      ]
    });

    const provider = new OpenAIEmbeddingProvider(
      client as never
    );

    const result = await provider.embed({
      inputs: ["first chunk", "second chunk"]
    });

    expect(calls).toEqual([
      {
        model: "text-embedding-3-small",
        input: ["first chunk", "second chunk"]
      }
    ]);
    expect(result).toEqual({
      model: "text-embedding-3-small",
      vectors: [
        [0.1, 0.2, 0.3],
        [0.3, 0.4, 0.5]
      ],
      dimensions: 3
    });
  });

  it("rejects an empty batch or blank input", async () => {
    const { client } = createFakeClient({
      model: "text-embedding-3-small",
      data: []
    });
    const provider = new OpenAIEmbeddingProvider(
      client as never
    );

    await expect(provider.embed({ inputs: [] })).rejects.toThrow(
      "At least one embedding input is required"
    );

    await expect(provider.embed({ inputs: ["  "] })).rejects.toThrow(
      "Embedding inputs cannot be empty"
    );
  });

  it("rejects malformed or inconsistent provider vectors", async () => {
    const malformed = createFakeClient({
      model: "text-embedding-3-small",
      data: [{ index: 0, embedding: [0.1, Number.NaN] }]
    });

    const malformedProvider = new OpenAIEmbeddingProvider(
      malformed.client as never
    );

    await expect(
      malformedProvider.embed({ inputs: ["chunk"] })
    ).rejects.toThrow("invalid vector");

    const inconsistent = createFakeClient({
      model: "text-embedding-3-small",
      data: [
        { index: 0, embedding: [0.1, 0.2] },
        { index: 1, embedding: [0.3] }
      ]
    });

    const inconsistentProvider = new OpenAIEmbeddingProvider(
      inconsistent.client as never
    );

    await expect(
      inconsistentProvider.embed({ inputs: ["one", "two"] })
    ).rejects.toThrow("different dimensions");
  });

  it("rejects a response with missing vectors", async () => {
    const { client } = createFakeClient({
      model: "text-embedding-3-small",
      data: []
    });
    const provider = new OpenAIEmbeddingProvider(
      client as never
    );

    await expect(
      provider.embed({ inputs: ["chunk"] })
    ).rejects.toThrow("unexpected number of vectors");
  });
});
