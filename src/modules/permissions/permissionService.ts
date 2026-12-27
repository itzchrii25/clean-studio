import {
  type CleanStudioBridgeClient,
  type PhotoPermissionStatus,
} from '../contracts';

/**
 * Modulo Gestione Autorizzazioni.
 * Espone solo lo stato reale restituito da PhotoKit; su browser web restituisce `'unavailable'`.
 */

export function canScanPhotos(status: PhotoPermissionStatus): boolean {
  return status === 'authorized' || status === 'limited';
}

export function getPermissionMessageIt(status: PhotoPermissionStatus): string {
  switch (status) {
    case 'authorized':
      return 'Accesso completo alla libreria foto attivo.';
    case 'limited':
      return 'Accesso limitato: verranno analizzate solo le foto che hai selezionato.';
    case 'denied':
      return 'Accesso alle foto negato. Puoi abilitarlo nelle Impostazioni di iPhone.';
    case 'restricted':
      return 'Accesso alla libreria foto limitato da controlli di sistema o Tempo di utilizzo.';
    case 'not_determined':
      return 'Clean Studio chiederà il permesso di accedere alle tue foto prima della prima scansione.';
    case 'unavailable':
      return 'Libreria fotografica iOS non collegata: sei in modalità demo nel browser.';
  }
}

export async function getPhotoPermissionStatus(
  bridge: CleanStudioBridgeClient
): Promise<PhotoPermissionStatus> {
  if (!bridge.isAvailable()) return 'unavailable';
  const res = await bridge.call('getAuthorizationStatus', {});
  return res.status;
}

export async function requestPhotoLibraryPermission(
  bridge: CleanStudioBridgeClient
): Promise<PhotoPermissionStatus> {
  if (!bridge.isAvailable()) return 'unavailable';
  const res = await bridge.call('requestPhotoAccess', {});
  return res.status;
}

export async function openPhotoPermissionSettings(
  bridge: CleanStudioBridgeClient
): Promise<boolean> {
  if (!bridge.isAvailable()) return false;
  const res = await bridge.call('openSystemSettings', {});
  return res.opened;
}
