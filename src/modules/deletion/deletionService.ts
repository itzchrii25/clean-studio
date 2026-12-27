import {
  NativeBridgeError,
  type CleanStudioBridgeClient,
  type DeletionRequest,
  type DeletionResult,
} from '../contracts';

/**
 * Modulo Gestione Eliminazioni.
 * Impone una doppia protezione:
 *  1. Richiede esplicitamente `userConfirmed: true` prima di invocare il bridge.
 *  2. Su iOS `PHAssetChangeRequest.deleteAssets` mostra sempre il foglio di conferma
 *     nativo di sistema e sposta i file in "Eliminati di recente" (recuperabili per 30 giorni).
 */
export async function requestConfirmedDeletion(
  bridge: CleanStudioBridgeClient,
  request: DeletionRequest
): Promise<DeletionResult> {
  if (!request.userConfirmed) {
    throw new NativeBridgeError(
      'CONFIRMATION_REQUIRED',
      'Nessun elemento può essere eliminato senza conferma esplicita dell’utente.'
    );
  }

  const uniqueIds = Array.from(new Set(request.localIdentifiers.filter(Boolean)));
  if (uniqueIds.length === 0) {
    throw new NativeBridgeError(
      'EMPTY_SELECTION',
      'Seleziona almeno un elemento prima di procedere con l’eliminazione.'
    );
  }

  if (!bridge.isAvailable()) {
    throw new NativeBridgeError(
      'BRIDGE_UNAVAILABLE',
      'Eliminazione reale disponibile solo su iPhone con PhotoKit attivo.'
    );
  }

  const response = await bridge.call('deleteAssets', {
    localIdentifiers: uniqueIds,
  });

  return {
    mode: 'native_ios',
    requestedCount: uniqueIds.length,
    deletedIdentifiers: response.deletedIdentifiers,
    freedBytes: response.freedBytes,
    movedToRecentlyDeleted: response.deletedIdentifiers.length > 0,
    cancelledByUser: response.cancelledByUser,
  };
}
