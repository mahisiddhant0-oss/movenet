import type { RagSourceMetadata } from "./rag.types.js";

export const MOVENET_RAG_SOURCES: readonly RagSourceMetadata[] = [
  {
    sourceId: "shipper-guide",
    version: 1,
    title: "MoveNet Shipper Guide",
    audience: "SHIPPER",
    contentType: "HELP",
    status: "DRAFT"
  },
  {
    sourceId: "agency-guide",
    version: 1,
    title: "MoveNet Truck Agency Guide",
    audience: "AGENCY",
    contentType: "HELP",
    status: "DRAFT"
  },
  {
    sourceId: "booking-guide",
    version: 1,
    title: "MoveNet Booking Guide",
    audience: "ALL",
    contentType: "WORKFLOW",
    status: "DRAFT"
  },
  {
    sourceId: "logistics-glossary",
    version: 1,
    title: "MoveNet Logistics Glossary",
    audience: "ALL",
    contentType: "GLOSSARY",
    status: "DRAFT"
  },
  {
    sourceId: "assistant-safety",
    version: 1,
    title: "MoveNet Assistant Safety Rules",
    audience: "ALL",
    contentType: "POLICY",
    status: "DRAFT"
  }
];

export const getRagSourceById = (
  sourceId: string
): RagSourceMetadata | undefined =>
  MOVENET_RAG_SOURCES.find(
    (source) => source.sourceId === sourceId
  );

export const getActiveRagSources = (): readonly RagSourceMetadata[] =>
  MOVENET_RAG_SOURCES.filter(
    (source) => source.status === "ACTIVE"
  );