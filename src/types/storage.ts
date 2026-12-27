export type NavTab = 'home' | 'scan' | 'photos' | 'results' | 'profile';

export type StorageCategoryId = 'photos' | 'videos' | 'apps' | 'documents' | 'other';

export type PhotoCategoryId = 'duplicates' | 'similar' | 'screenshots' | 'blurry';

export type PhotoFilterId = 'all' | PhotoCategoryId;

export type ReportCategoryId = 'similar_photos' | 'screenshots' | 'large_videos' | 'other_files';

export interface StorageCategory {
  id: StorageCategoryId;
  label: string;
  sizeGb: number;
  itemCount: number;
  itemUnit: string;
  color: string;
  accentBg: string;
  description: string;
  highlights: string[];
}

export interface GalleryPhotoItem {
  id: string;
  category: PhotoCategoryId;
  title: string;
  sizeMb: number;
  dateLabel: string;
  gradient: string;
  isBlurry?: boolean;
  isScreenshot?: boolean;
}

export interface PhotoCategory {
  id: PhotoCategoryId;
  label: string;
  count: number;
  sizeGb: number;
  color: string;
  accentBg: string;
  subtitle: string;
  description: string;
  previewGradients: string[];
}

export interface ScanReviewItem {
  id: string;
  title: string;
  subtitle: string;
  count: number;
  countLabel: string;
  sizeGb: number;
  category: ReportCategoryId;
  color: string;
  defaultSelected: boolean;
}

export interface ScanPhase {
  id: number;
  label: string;
  message: string;
  minProgress: number;
  maxProgress: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeAgo: string;
  unread: boolean;
}

export interface SmartSuggestion {
  id: string;
  title: string;
  subtitle: string;
  targetTab: NavTab;
  metric: string;
}

export interface LastScanRecord {
  completedAtIso: string;
  recoverableGb: number;
  itemsFound: number;
  cleaningScore: number;
}

export interface IPhoneDemoData {
  deviceName: string;
  iosVersion: string;
  modelCode: string;
  totalGb: number;
  recoverableGb: number;
  baseCleaningScore: number;
  categories: StorageCategory[];
  photoCategories: PhotoCategory[];
  galleryItems: GalleryPhotoItem[];
  reviewItems: ScanReviewItem[];
  smartSuggestions: SmartSuggestion[];
  notifications: NotificationItem[];
}

export interface ScanPreferences {
  autoCheckEnabled: boolean;
  includeScreenshots: boolean;
  includeLargeFiles: boolean;
  notificationsEnabled: boolean;
}

export type ScanState = 'idle' | 'scanning' | 'complete';

export interface DonutSegment {
  id: StorageCategoryId;
  label: string;
  sizeGb: number;
  percentage: number;
  color: string;
  dashLength: number;
  dashGap: number;
  offset: number;
}

export type ReportSortBy = 'size' | 'date';

export type OtherFileSubCategory = 'Caches' | 'Downloads' | 'Documents' | 'Message Media';

export type AnalysisFindingKind =
  | 'duplicate_photo'
  | 'similar_photo'
  | 'old_screenshot'
  | 'large_video'
  | 'similar_video'
  | 'blurry_image'
  | 'unnecessary_photo'
  | 'large_file';

export interface ReportItem {
  id: string;
  category: ReportCategoryId;
  title: string;
  subtitle: string;
  sizeMb: number;
  dateLabel: string;
  sortDateMs: number;
  gradient: string;
  groupId?: string;
  groupLabel?: string;
  isBestShot?: boolean;
  resolution?: string;
  durationLabel?: string;
  subCategory?: OtherFileSubCategory;
  sourceApp?: string;
  representsCount: number;
  findingKind?: AnalysisFindingKind;
  reason?: string;
}


