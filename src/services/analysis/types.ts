import type { AnalysisFindingKind, ReportCategoryId } from '../../types/storage';

/**
 * Modular local-only analysis interfaces designed to swap demo detectors
 * with on-device iOS engines in future versions:
 *  - PhotoKit (PHAsset library enumeration)
 *  - Perceptual / SHA-256 local hashing (duplicate detection)
 *  - CoreML / Vision feature prints (visual similarity & blur scoring)
 *  - AVAsset metadata inspection (video duration, bitrate, and size)
 *
 * Privacy guarantee: no personal media leaves the device.
 */
export interface AnalysisFinding {
  id: string;
  itemId: string;
  kind: AnalysisFindingKind;
  category: ReportCategoryId;
  sizeMb: number;
  count: number;
  reason: string;
  /** Identifies future native detector responsible for this signal */
  engineSource: 'photokit_hash' | 'vision_similarity' | 'vision_blur' | 'avasset_size' | 'files_cache';
}

export interface StorageHealthFactor {
  id: 'usage' | 'duplicates' | 'large_files' | 'review_queue';
  label: string;
  penalty: number;
  maxPenalty: number;
  detail: string;
}

export interface StorageHealthScore {
  score: number;
  label: 'Ottimo' | 'Buono' | 'Discreto' | 'Insufficiente';
  explanation: string;
  disclaimer: string;
  factors: StorageHealthFactor[];
}

export interface SmartRecommendation {
  id: string;
  title: string;
  subtitle: string;
  targetCategory: ReportCategoryId;
  metric: string;
  kind: AnalysisFindingKind;
}

export interface AIInsight {
  id: string;
  title: string;
  explanation: string;
  sizeMb: number;
  targetCategory: ReportCategoryId;
  badge: string;
}

export interface ScanPhaseDetail {
  id: number;
  title: string;
  description: string;
  counterTarget: number;
  counterDecimals: number;
  counterSuffix: string;
  minProgress: number;
  maxProgress: number;
  iconKey: 'photos' | 'similar' | 'videos' | 'screenshots' | 'storage';
}

export interface AnalysisReport {
  isSimulated: true;
  findings: AnalysisFinding[];
  findingKindsPresent: AnalysisFindingKind[];
  health: StorageHealthScore;
  recommendations: SmartRecommendation[];
  insights: AIInsight[];
  totalRecoverableMb: number;
  totalRecoverableGb: number;
  totalItemsCount: number;
}
