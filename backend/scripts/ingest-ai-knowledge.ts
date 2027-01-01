import { ingestRegisteredRagDocuments } from "../src/modules/ai/rag/rag.ingestion.js";

const results = await ingestRegisteredRagDocuments();

const totalChunks = results.reduce(
  (total, result) => total + result.chunkCount,
  0
);

console.log(
  `Loaded ${results.length} RAG documents and produced ${totalChunks} chunks.`
);

for (const result of results) {
  console.log(
    `- ${result.sourceId} v${result.sourceVersion}: ${result.chunkCount} chunks (${result.sourceStatus})`
  );
}
