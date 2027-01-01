import { OpenAIEmbeddingProvider } from "../src/integrations/embeddings/embedding.provider.js";
import { loadAllRagDocuments } from "../src/modules/ai/rag/rag.document-loader.js";
import { indexRagDocuments } from "../src/modules/ai/rag/rag.indexer.js";
import { ragVectorStore } from "../src/modules/ai/rag/rag.vector-store.js";

const documents = await loadAllRagDocuments();
const results = await indexRagDocuments(documents, {
  embeddingProvider: new OpenAIEmbeddingProvider(),
  vectorStore: ragVectorStore
});

const totalChunks = results.reduce(
  (total, result) => total + result.chunkCount,
  0
);

console.log(
  `Indexed ${results.length} RAG documents and ${totalChunks} chunks.`
);

for (const result of results) {
  console.log(
    `- ${result.sourceId} v${result.sourceVersion}: ${result.chunkCount} chunks, ${result.embeddingDimensions} dimensions`
  );
}
