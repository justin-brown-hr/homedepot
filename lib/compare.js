import { extractItemId } from "./scrapeFbt.js";

export function itemIdsFromUrls(urls) {
  return urls.map((u) => extractItemId(u)).filter(Boolean);
}

/**
 * Compare scraped FBT URLs to detail.md expected list (by item id, order matters).
 */
export function compareToExpected(actualFbtUrls, expectedFbtUrls) {
  const expectedIds = itemIdsFromUrls(expectedFbtUrls);
  const actualIds = itemIdsFromUrls(actualFbtUrls);

  const details = expectedIds.map((id, index) => {
    const actualId = actualIds[index];
    const match = actualId === id;
    return {
      position: index + 1,
      expectedId: id,
      actualId: actualId ?? null,
      match,
    };
  });

  const extraActual = actualIds.slice(expectedIds.length);
  const matchedCount = details.filter((d) => d.match).length;
  const pass =
    matchedCount === expectedIds.length &&
    actualIds.length >= expectedIds.length &&
    extraActual.length === 0;

  return {
    pass,
    matchedCount,
    expectedCount: expectedIds.length,
    actualCount: actualIds.length,
    expectedIds,
    actualIds,
    details,
    extraActual,
    message: pass
      ? "All expected FBT item IDs match (detail.md sample)."
      : `Matched ${matchedCount}/${expectedIds.length} expected item IDs.`,
  };
}
