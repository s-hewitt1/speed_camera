import {
  parseStaticArtifact,
  type ParsedStaticArtifact,
  type StaticArtifactPayload,
} from "@speed-camera-nz/core";

import payload from "./static-artifact.json";

/** Bundled Phase-1 CDN mirror (pipeline fixture). No network, no Supabase. */
export const STATIC_ARTIFACT: ParsedStaticArtifact = parseStaticArtifact(
  payload as StaticArtifactPayload,
);
