import {
  NativeBridgeError,
  type CleanStudioBridgeClient,
  type NativeVideoAsset,
} from '../contracts';
import { canScanPhotos, getPhotoPermissionStatus } from '../permissions/permissionService';

export interface FetchVideosOptions {
  limit?: number;
  minBytes?: number;
}

/**
 * Modulo Gestione Video.
 * Recupera i metadati reali dei video tramite PhotoKit + AVFoundation.
 */
export async function fetchDeviceVideos(
  bridge: CleanStudioBridgeClient,
  options: FetchVideosOptions = {}
): Promise<{ videos: NativeVideoAsset[]; totalAvailable: number }> {
  const status = await getPhotoPermissionStatus(bridge);
  if (!bridge.isAvailable()) {
    throw new NativeBridgeError(
      'BRIDGE_UNAVAILABLE',
      'Nessun collegamento PhotoKit/AVFoundation attivo in questo ambiente web.'
    );
  }
  if (!canScanPhotos(status)) {
    throw new NativeBridgeError(
      'PERMISSION_DENIED',
      'È necessario autorizzare l’accesso alla libreria fotografica per leggere i video.'
    );
  }

  return bridge.call('fetchVideoAssets', {
    limit: options.limit,
    minBytes: options.minBytes ?? 0,
  });
}

export function sortVideosBySizeDesc(videos: NativeVideoAsset[]): NativeVideoAsset[] {
  return [...videos].sort((a, b) => b.byteSize - a.byteSize);
}
