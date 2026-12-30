import type { RagSourceMetadata } from "./rag.types.js";

export type RagRegisteredSource = RagSourceMetadata & {
  documentPath: string;
};

export const MOVENET_RAG_SOURCES: readonly RagRegisteredSource[] = [
  {
    sourceId: "shipper-guide",
    version: 1,
    title: "MoveNet Shipper Guide",
    audience: "SHIPPER",
    contentType: "HELP",
    status: "DRAFT",
    documentPath: "shipper-guide.md"
  },
  {
    sourceId: "agency-guide",
    version: 1,
    title: "MoveNet Truck Agency Guide",
    audience: "AGENCY",
    contentType: "HELP",
    status: "DRAFT",
    documentPath: "agency-guide.md"
  },
  {
    sourceId: "booking-guide",
    version: 1,
    title: "MoveNet Booking Guide",
    audience: "ALL",
    contentType: "WORKFLOW",
    status: "DRAFT",
    documentPath: "booking-guide.md"
  },
  {
    sourceId: "logistics-glossary",
    version: 1,
    title: "MoveNet Logistics Glossary",
    audience: "ALL",
    contentType: "GLOSSARY",
    status: "DRAFT",
    documentPath: "logistics-glossary.md"
  },
  {
    sourceId: "assistant-safety",
    version: 1,
    title: "MoveNet Assistant Safety Rules",
    audience: "ALL",
    contentType: "POLICY",
    status: "DRAFT",
    documentPath: "assistant-safety.md"
  }
];

export const getRagSourceById = (
  sourceId: string
): RagRegisteredSource | undefined =>
  MOVENET_RAG_SOURCES.find(
    (source) => source.sourceId === sourceId
  );

export const getActiveRagSources = (): readonly RagRegisteredSource[] =>
  MOVENET_RAG_SOURCES.filter(
    (source) => source.status === "ACTIVE"
  );