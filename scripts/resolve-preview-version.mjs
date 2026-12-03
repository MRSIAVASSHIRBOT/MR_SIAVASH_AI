const FULL_GIT_COMMIT_SHA = /^[0-9a-f]{40}$/i;
const VERSION_ID = /^[0-9a-f-]{36}$/i;

/**
 * Resolve the just-uploaded Cloudflare Worker version for this exact source
 * commit. Cloudflare returns the list in result.items (not result itself).
 * Repeated workflow attempts can create more than one version with the same
 * commit tag, so choose the uniquely newest matching upload.
 */
export function resolvePreviewVersionId(payload, commitSha) {
  if (typeof commitSha !== "string" || !FULL_GIT_COMMIT_SHA.test(commitSha)) {
    throw new Error("Expected a 40-character Git commit SHA for the Preview release.");
  }

  if (!payload || payload.success !== true) {
    throw new Error("Cloudflare Preview versions API did not report success.");
  }

  const versions = payload.result?.items;
  if (!Array.isArray(versions)) {
    throw new Error("Cloudflare Preview versions response does not contain a result.items array.");
  }

  const matches = versions.filter((version) => {
    const annotations = version?.annotations || version?.metadata?.annotations || {};
    return annotations["workers/tag"] === commitSha;
  });

  if (matches.length === 0) {
    throw new Error("No uploaded Preview Worker version matches this workflow commit.");
  }

  const candidates = matches.map((version) => {
    const id = version?.id || version?.version_id;
    if (typeof id !== "string" || !VERSION_ID.test(id)) {
      throw new Error("Cloudflare returned an invalid Preview Worker version identifier.");
    }
    const createdOn = version?.metadata?.created_on || version?.created_on || null;
    const createdAt = createdOn === null ? null : Date.parse(createdOn);
    if (createdOn !== null && !Number.isFinite(createdAt)) {
      throw new Error("Cloudflare returned an invalid Preview Worker version creation timestamp.");
    }
    return { id, createdAt };
  });

  if (candidates.length === 1) return candidates[0].id;

  if (candidates.some((candidate) => candidate.createdAt === null)) {
    throw new Error("Multiple matching Preview Worker versions cannot be ordered safely.");
  }

  const newestTimestamp = Math.max(...candidates.map((candidate) => candidate.createdAt));
  const newest = candidates.filter((candidate) => candidate.createdAt === newestTimestamp);
  if (newest.length !== 1) {
    throw new Error("Multiple matching Preview Worker versions share the newest creation timestamp.");
  }

  return newest[0].id;
}
