import type { EmbeddingProvider } from "../../../integrations/embeddings/embedding.types.js";
import type {
  RagRetrievalResult,
  RagSearchQuery
} from "./rag.types.js";
import type { RagVectorStore } from "./rag.vector-store.types.js";

const DEFAULT_TOP_K = 5;
const MAX_TOP_K = 20;
const DEFAULT_MIN_SIMILARITY = 0.2;

const validateQuery = (query: RagSearchQuery): void => {
  if (!query.text.trim()) {
    throw new Error("RAG search text cannot be empty.");
  }

  if (
    !Number.isSafeInteger(query.topK) ||
    query.topK < 1 ||
    query.topK > MAX_TOP_K
  ) {
    throw new Error(
      `RAG topK must be an integer between 1 and ${MAX_TOP_K}.`
    );
  }

  if (
    !Number.isFinite(query.minSimilarity) ||
    query.minSimilarity < -1 ||
    query.minSimilarity > 1
  ) {
    throw new Error("RAG minSimilarity must be between -1 and 1.");
  }
};

const cosineSimilarity = (
  left: readonly number[],
  right: readonly number[]
): number | undefined => {
  if (left.length === 0 || left.length !== right.length) {
    return undefined;
  }

  let dotProduct = 0;
  let leftMagnitudeSquared = 0;
  let rightMagnitudeSquared = 0;

  for (let index = 0; index < left.length; index += 1) {
    const leftValue = left[index];
    const rightValue = right[index];

    if (
      leftValue === undefined ||
      rightValue === undefined ||
      !Number.isFinite(leftValue) ||
      !Number.isFinite(rightValue)
    ) {
      return undefined;
    }

    dotProduct += leftValue * rightValue;
    leftMagnitudeSquared += leftValue * leftValue;
    rightMagnitudeSquared += rightValue * rightValue;
  }

  if (leftMagnitudeSquared === 0 || rightMagnitudeSquared === 0) {
    return undefined;
  }

  return dotProduct / Math.sqrt(
    leftMagnitudeSquared * rightMagnitudeSquared
  );
};

export type RagRetrieverDependencies = Readonly<{
  embeddingProvider: EmbeddingProvider;
  vectorStore: RagVectorStore;
}>;

export class RagRetriever {
  private readonly embeddingProvider: EmbeddingProvider;
  private readonly vectorStore: RagVectorStore;

  constructor(dependencies: RagRetrieverDependencies) {
    this.embeddingProvider = dependencies.embeddingProvider;
    this.vectorStore = dependencies.vectorStore;
  }

  async retrieve(
    query: RagSearchQuery,
    signal?: AbortSignal
  ): Promise<readonly RagRetrievalResult[]> {
    validateQuery(query);

    const embeddingResponse = await this.embeddingProvider.embed(
      { inputs: [query.text] },
      signal
    );
    const queryVector = embeddingResponse.vectors[0];

    if (!queryVector) {
      throw new Error("RAG query embedding was not returned.");
    }

    const candidates = await this.vectorStore.findActiveCandidates(
      query.audience
    );

    return candidates
      .map((candidate) => {
        const similarity = cosineSimilarity(
          queryVector,
          candidate.embedding
        );

        return similarity === undefined
          ? undefined
          : { candidate, similarity };
      })
      .filter(
        (
          item
        ): item is {
          candidate: (typeof candidates)[number];
          similarity: number;
        } => item !== undefined && item.similarity >= query.minSimilarity
      )
      .sort((left, right) => {
        const similarityDifference =
          right.similarity - left.similarity;

        return similarityDifference !== 0
          ? similarityDifference
          : left.candidate.chunkId.localeCompare(
              right.candidate.chunkId
            );
      })
      .slice(0, query.topK)
      .map(({ candidate, similarity }) => ({
        chunk: {
          chunkId: candidate.chunkId,
          sourceId: candidate.sourceId,
          sourceVersion: candidate.sourceVersion,
          title: candidate.title,
          sectionPath: candidate.sectionPath,
          audience: candidate.audience,
          content: candidate.content,
          ordinal: candidate.ordinal
        },
        similarity
      }));
  }
}

export const createDefaultRagSearchQuery = (
  text: string,
  audience: RagSearchQuery["audience"]
): RagSearchQuery => ({
  text,
  audience,
  topK: DEFAULT_TOP_K,
  minSimilarity: DEFAULT_MIN_SIMILARITY
});
