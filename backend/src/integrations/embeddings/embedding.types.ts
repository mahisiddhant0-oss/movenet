export type EmbeddingInput = string;

export type EmbeddingVector = readonly number[];

export type EmbeddingRequest = Readonly<{
  inputs: readonly EmbeddingInput[];
}>;

export type EmbeddingResponse = Readonly<{
  model: string;
  vectors: readonly EmbeddingVector[];
  dimensions: number;
}>;

export interface EmbeddingProvider {
  embed(
    request: EmbeddingRequest,
    signal?: AbortSignal
  ): Promise<EmbeddingResponse>;
}
