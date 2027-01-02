export interface UnplaceRackLikeResult {
  headers: Headers;
  data: {
    layout_revisions?: Array<{ room_id: string; revision: number }>;
  };
}

function resolveNextRoomEtag(
  roomId: string,
  result: UnplaceRackLikeResult
): string | null {
  const rev = result.data.layout_revisions?.find(
    (entry) => entry.room_id === roomId
  );
  if (rev !== undefined) {
    return `"${rev.revision}"`;
  }
  const headerEtag =
    result.headers.get('etag') ?? result.headers.get('ETag') ?? null;
  return headerEtag?.trim() || null;
}

/**
 * Unplaces every rack in a room sequentially, chaining the updated strong ETag
 * returned by each DELETE /racks/{rack_id}/location response.
 */
export async function unplaceAllRacksInRoom(options: {
  roomId: string;
  racks: ReadonlyArray<{ rack_id: string; name: string }>;
  resolveInitialEtag: (_roomId: string) => Promise<string>;
  unplaceRack: (_args: {
    rackId: string;
    etag: string;
    roomId: string;
  }) => Promise<UnplaceRackLikeResult>;
  onProgress?: (_message: string) => void;
}): Promise<number> {
  const { roomId, racks, resolveInitialEtag, unplaceRack, onProgress } =
    options;
  if (racks.length === 0) {
    return 0;
  }

  let currentEtag = await resolveInitialEtag(roomId);
  let unplacedCount = 0;

  for (let i = 0; i < racks.length; i += 1) {
    const rack = racks[i];
    onProgress?.(`Unplacing rack ${i + 1}/${racks.length}…`);
    const res = await unplaceRack({
      rackId: rack.rack_id,
      etag: currentEtag,
      roomId,
    });
    unplacedCount += 1;

    if (i < racks.length - 1) {
      const nextEtag = resolveNextRoomEtag(roomId, res);
      currentEtag = nextEtag ?? (await resolveInitialEtag(roomId));
    }
  }

  return unplacedCount;
}

/**
 * Unmaps every asset mounted in a rack sequentially (moves to Archived Store
 * without deleting the asset records).
 */
export async function unmapAllAssetsInRack(options: {
  assets: ReadonlyArray<{ id: string; name: string }>;
  unmapAsset: (_args: { assetId: string }) => Promise<void>;
  onProgress?: (_message: string) => void;
}): Promise<number> {
  const { assets, unmapAsset, onProgress } = options;
  for (let i = 0; i < assets.length; i += 1) {
    const asset = assets[i];
    onProgress?.(`Unmapping node ${i + 1}/${assets.length}…`);
    await unmapAsset({ assetId: asset.id });
  }
  return assets.length;
}
