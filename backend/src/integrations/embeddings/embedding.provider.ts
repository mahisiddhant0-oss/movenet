import OpenAI from "openai";

import type {
  EmbeddingProvider,
  EmbeddingRequest,
  EmbeddingResponse
} from "./embedding.types.js";
import { createOpenAIClient } from "../llm/llm.provider.js";

type OpenAIEmbeddingClient = Pick<OpenAI, "embeddings">;

const DEFAULT_EMBEDDING_MODEL = "text-embedding-3-small";
const MAX_BATCH_SIZE = 100;

const getEmbeddingModel = (): string => {
  const model = process.env.OPENAI_EMBEDDING_MODEL?.trim();

  return model || DEFAULT_EMBEDDING_MODEL;
};

const validateRequest = (
  request: EmbeddingRequest
): void => {
  if (request.inputs.length === 0) {
    throw new Error("At least one embedding input is required.");
  }

  if (request.inputs.length > MAX_BATCH_SIZE) {
    throw new Error(
      `Embedding batch cannot contain more than ${MAX_BATCH_SIZE} inputs.`
    );
  }

  for (const input of request.inputs) {
    if (!input.trim()) {
      throw new Error("Embedding inputs cannot be empty.");
    }
  }
};

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private readonly client: OpenAIEmbeddingClient;
  private readonly model: string;

  constructor(client: OpenAIEmbeddingClient = createOpenAIClient()) {
    this.client = client;
    this.model = getEmbeddingModel();
  }

  async embed(
    request: EmbeddingRequest,
    signal?: AbortSignal
  ): Promise<EmbeddingResponse> {
    validateRequest(request);

    const response = await this.client.embeddings.create(
      {
        model: this.model,
        input: [...request.inputs]
      },
      { signal }
    );

    const orderedData = [...response.data].sort(
      (left, right) => left.index - right.index
    );

    if (orderedData.length !== request.inputs.length) {
      throw new Error(
        "Embedding provider returned an unexpected number of vectors."
      );
    }

    const vectors = orderedData.map((item) => {
      if (
        !Array.isArray(item.embedding) ||
        item.embedding.length === 0 ||
        item.embedding.some((value) => !Number.isFinite(value))
      ) {
        throw new Error("Embedding provider returned an invalid vector.");
      }

      return [...item.embedding];
    });

    const firstVector = vectors[0];

    if (!firstVector) {
      throw new Error("Embedding provider returned no vectors.");
    }

    const dimensions = firstVector.length;

    if (vectors.some((vector) => vector.length !== dimensions)) {
      throw new Error(
        "Embedding provider returned vectors with different dimensions."
      );
    }

    return {
      model: response.model || this.model,
      vectors,
      dimensions
    };
  }
}
