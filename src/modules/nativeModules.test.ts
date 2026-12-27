import assert from 'node:assert/strict';
import test from 'node:test';
import {
  adaptNativeAnalysisToReportItems,
  analyzeRealMetadata,
  applyRealDeletionToAssets,
  canScanPhotos,
  classifyBlur,
  computeRealStorageStats,
  createCleanStudioNativeBridge,
  createWindowsMockBridge,
  DEFAULT_ANALYSIS_THRESHOLDS,
  detectRuntimeMode,
  fetchDevicePhotos,
  fetchDeviceVideos,
  getPhotoPermissionStatus,
  groupDuplicatePhotos,
  groupSimilarPhotos,
  NativeBridgeError,
  performRealScan,
  requestConfirmedDeletion,
  sortVideosBySizeDesc,
  translatePermissionLabelIt,
  type CleanStudioBridgeClient,
  type NativeMediaAsset,
  type NativeVideoAsset,
} from './index';

function makeMockNativeBridge(
  handlers: Partial<{
    status: 'not_determined' | 'authorized' | 'limited' | 'denied' | 'restricted';
    assets: NativeMediaAsset[];
    videos: NativeVideoAsset[];
    deletedIds: string[];
  }>
): CleanStudioBridgeClient {
  const status = handlers.status ?? 'authorized';
  return {
    mode: 'native_ios',
    isAvailable: () => true,
    async call(method, params) {
      switch (method) {
        case 'getAuthorizationStatus':
          return { status } as never;
        case 'requestPhotoAccess':
          return { status } as never;
        case 'openSystemSettings':
          return { opened: true } as never;
        case 'fetchPhotoAssets':
          return {
            assets: handlers.assets ?? [],
            totalAvailable: handlers.assets?.length ?? 0,
          } as never;
        case 'fetchVideoAssets':
          return {
            videos: handlers.videos ?? [],
            totalAvailable: handlers.videos?.length ?? 0,
          } as never;
        case 'deleteAssets': {
          const p = params as { localIdentifiers: string[] };
          return {
            deletedIdentifiers: handlers.deletedIds ?? p.localIdentifiers,
            freedBytes: 120_000_000,
            cancelledByUser: false,
          } as never;
        }
        case 'analyzePhotoQuality':
          return { scores: [] } as never;
      }
    },
  };
}

const SAMPLE_PHOTOS: NativeMediaAsset[] = [
  {
    localIdentifier: 'ph-1',
    mediaType: 'image',
    filename: 'IMG_0001.PNG',
    byteSize: 2_400_000,
    pixelWidth: 1179,
    pixelHeight: 2556,
    creationDateIso: '2026-10-01T10:00:00Z',
    isScreenshot: true,
    isBurst: false,
    isFavorite: false,
  },
  {
    localIdentifier: 'ph-2',
    mediaType: 'image',
    filename: 'IMG_0002.HEIC',
    byteSize: 4_100_000,
    pixelWidth: 4032,
    pixelHeight: 3024,
    creationDateIso: '2026-12-25T10:00:00Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: true,
    sha256Hash: 'abc123hash',
  },
  {
    localIdentifier: 'ph-3',
    mediaType: 'image',
    filename: 'IMG_0002_dup.HEIC',
    byteSize: 4_100_000,
    pixelWidth: 4032,
    pixelHeight: 3024,
    creationDateIso: '2026-12-25T10:00:01Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: false,
    sha256Hash: 'abc123hash',
  },
  {
    localIdentifier: 'ph-4',
    mediaType: 'image',
    filename: 'IMG_blur.JPG',
    byteSize: 3_000_000,
    pixelWidth: 3000,
    pixelHeight: 2250,
    creationDateIso: '2026-12-20T10:00:00Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: false,
    blurVariance: 12.4,
  },
  {
    localIdentifier: 'ph-5',
    mediaType: 'image',
    filename: 'IMG_sharp.JPG',
    byteSize: 3_200_000,
    pixelWidth: 3000,
    pixelHeight: 2250,
    creationDateIso: '2026-12-20T10:00:00Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: true,
    blurVariance: 85.0,
  },
];

const SAMPLE_VIDEOS: NativeVideoAsset[] = [
  {
    localIdentifier: 'vid-1',
    mediaType: 'video',
    filename: 'VID_0001.MOV',
    byteSize: 450 * 1024 * 1024,
    pixelWidth: 3840,
    pixelHeight: 2160,
    creationDateIso: '2026-12-01T12:00:00Z',
    isScreenshot: false,
    isBurst: false,
    isFavorite: false,
    durationSeconds: 62,
    frameRate: 60,
    is4K: true,
    codecName: 'hvc1',
  },
];

test('detects demo mode in standard browser and rejects fake PhotoKit calls', async () => {
  assert.equal(detectRuntimeMode(null), 'demo');
  const webBridge = createCleanStudioNativeBridge(null);
  assert.equal(webBridge.mode, 'demo');
  assert.equal(webBridge.isAvailable(), false);
  assert.equal(await getPhotoPermissionStatus(webBridge), 'unavailable');

  await assert.rejects(
    () => fetchDevicePhotos(webBridge),
    (err: unknown) => err instanceof NativeBridgeError && err.code === 'BRIDGE_UNAVAILABLE'
  );
});

test('enforces PhotoKit permission gating including limited vs denied/restricted', async () => {
  assert.equal(canScanPhotos('authorized'), true);
  assert.equal(canScanPhotos('limited'), true);
  assert.equal(canScanPhotos('denied'), false);
  assert.equal(canScanPhotos('restricted'), false);
  assert.equal(canScanPhotos('unavailable'), false);

  const deniedBridge = makeMockNativeBridge({ status: 'denied' });
  await assert.rejects(
    () => fetchDevicePhotos(deniedBridge),
    (err: unknown) => err instanceof NativeBridgeError && err.code === 'PERMISSION_DENIED'
  );

  const restrictedBridge = makeMockNativeBridge({ status: 'restricted' });
  await assert.rejects(
    () => fetchDevicePhotos(restrictedBridge),
    (err: unknown) => err instanceof NativeBridgeError && err.code === 'PERMISSION_RESTRICTED'
  );

  const limitedBridge = makeMockNativeBridge({ status: 'limited', assets: SAMPLE_PHOTOS });
  const res = await fetchDevicePhotos(limitedBridge);
  assert.equal(res.assets.length, 5);
});

test('requires explicit user confirmation before deleting any real asset', async () => {
  const bridge = makeMockNativeBridge({ status: 'authorized' });

  await assert.rejects(
    () => requestConfirmedDeletion(bridge, { localIdentifiers: ['ph-1'], userConfirmed: false }),
    (err: unknown) => err instanceof NativeBridgeError && err.code === 'CONFIRMATION_REQUIRED'
  );

  await assert.rejects(
    () => requestConfirmedDeletion(bridge, { localIdentifiers: [], userConfirmed: true }),
    (err: unknown) => err instanceof NativeBridgeError && err.code === 'EMPTY_SELECTION'
  );

  const deleted = await requestConfirmedDeletion(bridge, {
    localIdentifiers: ['ph-1', 'ph-1'],
    userConfirmed: true,
  });
  assert.equal(deleted.requestedCount, 1);
  assert.deepEqual(deleted.deletedIdentifiers, ['ph-1']);
  assert.equal(deleted.movedToRecentlyDeleted, true);
});

test('groups exact duplicates via SHA-256 hashes without simulation', () => {
  const dupGroups = groupDuplicatePhotos(SAMPLE_PHOTOS);
  assert.equal(dupGroups.length, 1);
  assert.equal(dupGroups[0].hash, 'abc123hash');
  assert.equal(dupGroups[0].assets.length, 2);
});

test('classifies blur using laplacian variance and flags missing or unevaluated data correctly', () => {
  const classifications = classifyBlur(SAMPLE_PHOTOS, DEFAULT_ANALYSIS_THRESHOLDS);
  const blurMap = new Map(classifications.map((c) => [c.localIdentifier, c]));
  assert.equal(blurMap.get('ph-1')?.state, 'unevaluated');
  assert.equal(blurMap.get('ph-4')?.state, 'evaluated');
  assert.equal(blurMap.get('ph-4')?.isBlurry, true);
  assert.equal(blurMap.get('ph-5')?.state, 'evaluated');
  assert.equal(blurMap.get('ph-5')?.isBlurry, false);
});

test('analyzes real metadata honestly with duplicate and blur detectors in native_ios mode', () => {
  const nowMs = Date.parse('2026-12-26T12:00:00Z');
  const analysis = analyzeRealMetadata(SAMPLE_PHOTOS, SAMPLE_VIDEOS, DEFAULT_ANALYSIS_THRESHOLDS, nowMs);

  assert.equal(analysis.mode, 'native_ios');
  assert.equal(analysis.isSimulated, false);
  assert.equal(analysis.duplicateGroups.length, 1);
  assert.equal(analysis.blurClassifications.filter((c) => c.isBlurry).length, 1);

  const sortedVideos = sortVideosBySizeDesc(SAMPLE_VIDEOS);
  assert.equal(sortedVideos[0].localIdentifier, 'vid-1');

  const stats = computeRealStorageStats(SAMPLE_PHOTOS, SAMPLE_VIDEOS, analysis);
  assert.equal(stats.photoCount, 5);
  assert.equal(stats.videoCount, 1);
  assert.equal(stats.screenshotCount, 1);
});

test('windowsMockBridge supports offline scenarios (authorized, denied, empty library, deletion)', async () => {
  const mockAuth = createWindowsMockBridge({ scenario: 'authorized_populated', latencyMs: 1 });
  assert.equal(mockAuth.mode, 'native_ios');
  assert.equal(await getPhotoPermissionStatus(mockAuth), 'authorized');
  assert.equal(translatePermissionLabelIt('authorized'), 'Accesso completo autorizzato');

  const photosRes = await fetchDevicePhotos(mockAuth);
  assert.equal(photosRes.assets.length, 4);

  const videosRes = await fetchDeviceVideos(mockAuth);
  assert.equal(videosRes.videos.length, 1);

  const adapted = performRealScan(photosRes.assets, videosRes.videos);
  assert.equal(adapted.reportItems.length > 0, true);

  // Test deletion guard & execution in mock
  const delRes = await requestConfirmedDeletion(mockAuth, {
    localIdentifiers: ['mock_ph_4'],
    userConfirmed: true,
  });
  assert.equal(delRes.deletedIdentifiers.length, 1);
  assert.equal(delRes.movedToRecentlyDeleted, true);

  // Test denied scenario
  const mockDenied = createWindowsMockBridge({ scenario: 'denied', latencyMs: 1 });
  await assert.rejects(
    () => fetchDevicePhotos(mockDenied),
    (err: unknown) => err instanceof NativeBridgeError && err.code === 'PERMISSION_DENIED'
  );

  // Test empty library scenario
  const mockEmpty = createWindowsMockBridge({ scenario: 'empty_library', latencyMs: 1 });
  const emptyRes = await fetchDevicePhotos(mockEmpty);
  assert.equal(emptyRes.assets.length, 0);
});

test('supports multiple bridge instances on the same window without clobbering callbacks', async () => {
  const sent: Array<{ requestId: string; method: string }> = [];
  const fakeWindow = {
    webkit: {
      messageHandlers: {
        cleanStudioPhotoKit: {
          postMessage(msg: unknown) {
            const m = msg as { requestId: string; method: string };
            sent.push(m);
          },
        },
      },
    },
    __CLEAN_STUDIO_NATIVE_CALLBACK__: undefined as
      | ((
          requestId: string,
          payload: { ok: boolean; data?: unknown; error?: { code?: string; message?: string } }
        ) => void)
      | undefined,
  };

  const bridgeA = createCleanStudioNativeBridge(fakeWindow as unknown as Parameters<typeof createCleanStudioNativeBridge>[0]);
  const bridgeB = createCleanStudioNativeBridge(fakeWindow as unknown as Parameters<typeof createCleanStudioNativeBridge>[0]);

  const promiseA = bridgeA.call('getAuthorizationStatus', {});
  const promiseB = bridgeB.call('analyzePhotoQuality', { localIdentifiers: ['ph-4'] });

  assert.equal(sent.length, 2);
  assert.notEqual(sent[0].requestId, sent[1].requestId);
  assert.equal(typeof fakeWindow.__CLEAN_STUDIO_NATIVE_CALLBACK__, 'function');

  fakeWindow.__CLEAN_STUDIO_NATIVE_CALLBACK__?.(sent[1].requestId, {
    ok: true,
    data: { scores: [{ localIdentifier: 'ph-4', blurVariance: 12.4 }] },
  });
  fakeWindow.__CLEAN_STUDIO_NATIVE_CALLBACK__?.(sent[0].requestId, {
    ok: true,
    data: { status: 'authorized' },
  });

  const [resA, resB] = await Promise.all([promiseA, promiseB]);
  assert.deepEqual(resA, { status: 'authorized' });
  assert.deepEqual(resB, { scores: [{ localIdentifier: 'ph-4', blurVariance: 12.4 }] });
});

test('rejects cleanly and cleans up timer if native postMessage throws', async () => {
  const failingWindow = {
    webkit: {
      messageHandlers: {
        cleanStudioPhotoKit: {
          postMessage() {
            throw new Error('Bridge disconnected');
          },
        },
      },
    },
  };
  const bridge = createCleanStudioNativeBridge(
    failingWindow as unknown as Parameters<typeof createCleanStudioNativeBridge>[0]
  );
  await assert.rejects(
    () => bridge.call('getAuthorizationStatus', {}),
    (err: unknown) => err instanceof NativeBridgeError && err.code === 'SYSTEM_ERROR'
  );
});
