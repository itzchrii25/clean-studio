import {
  NativeBridgeError,
  type CleanStudioBridgeClient,
  type NativeMediaAsset,
} from '../contracts';
import { canScanPhotos, getPhotoPermissionStatus } from '../permissions/permissionService';

export interface FetchPhotosOptions {
  limit?: number;
  includeThumbnails?: boolean;
}

/**
 * Modulo Accesso alle Fotografie.
 * Legge gli asset reali tramite PhotoKit verificando prima l'autorizzazione.
 * Non restituisce mai dati simulati come se fossero foto dell'utente.
 */
export async function fetchDevicePhotos(
  bridge: CleanStudioBridgeClient,
  options: FetchPhotosOptions = {}
): Promise<{ assets: NativeMediaAsset[]; totalAvailable: number }> {
  const status = await getPhotoPermissionStatus(bridge);
  if (!bridge.isAvailable()) {
    throw new NativeBridgeError(
      'BRIDGE_UNAVAILABLE',
      'Nessun collegamento PhotoKit attivo in questo ambiente web.'
    );
  }
  if (status === 'restricted') {
    throw new NativeBridgeError(
      'PERMISSION_RESTRICTED',
      'L’accesso alla libreria foto è soggetto a restrizioni di sistema.'
    );
  }
  if (!canScanPhotos(status)) {
    throw new NativeBridgeError(
      'PERMISSION_DENIED',
      'È necessario autorizzare l’accesso alla libreria fotografica prima di avviare la scansione.'
    );
  }

  return bridge.call('fetchPhotoAssets', {
    limit: options.limit,
    includeThumbnails: options.includeThumbnails ?? true,
  });
}
