import * as FileSystem from 'expo-file-system/legacy';

import { apiRequest } from '@/core/api';
import type { RegionManifest, RegionManifestFile, RegionSummary } from '@/core/types';
import { getSetting, setSetting } from '@/db/repos/settingsRepo';

const PACKS_DIR = `${FileSystem.documentDirectory ?? ''}packs/`;

export interface DownloadProgress {
  fileName: string;
  bytesWritten: number;
  bytesExpected: number;
  fraction: number;
}

export async function fetchRegions(): Promise<RegionSummary[]> {
  return apiRequest<RegionSummary[]>('/v1/regions');
}

export async function fetchRegionManifest(regionId: string): Promise<RegionManifest> {
  return apiRequest<RegionManifest>(
    `/v1/regions/${encodeURIComponent(regionId)}/manifest`
  );
}

export function getRegionDir(regionId: string): string {
  return `${PACKS_DIR}${regionId}/`;
}

export async function downloadRegionFileResumable(
  regionId: string,
  file: RegionManifestFile,
  onProgress?: (progress: DownloadProgress) => void
): Promise<string> {
  const dir = getRegionDir(regionId);
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  const destination = `${dir}${file.name}`;
  const resumeKey = `dl_resume_${regionId}_${file.name}`;
  const savedResumeData = getSetting(resumeKey);

  const callback: FileSystem.DownloadProgressCallback = (data) => {
    const expected = data.totalBytesExpectedToWrite > 0 ? data.totalBytesExpectedToWrite : file.bytes;
    onProgress?.({
      fileName: file.name,
      bytesWritten: data.totalBytesWritten,
      bytesExpected: expected,
      fraction: expected > 0 ? Math.min(1, data.totalBytesWritten / expected) : 0,
    });
  };

  const downloadResumable = FileSystem.createDownloadResumable(
    file.url,
    destination,
    {},
    callback,
    savedResumeData ?? undefined
  );

  try {
    const result = savedResumeData
      ? await downloadResumable.resumeAsync()
      : await downloadResumable.downloadAsync();
    if (!result?.uri) {
      throw new Error(`Download failed for ${file.name}`);
    }
    setSetting(resumeKey, '');
    return result.uri;
  } catch (err) {
    try {
      const savable = downloadResumable.savable();
      if (savable.resumeData) {
        setSetting(resumeKey, savable.resumeData);
      }
    } catch {
      // Ignore resume snapshot errors.
    }
    throw err;
  }
}

export async function isRegionDownloaded(regionId: string): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(getRegionDir(regionId));
  return info.exists;
}

export function markRegionDownloaded(regionId: string, version: string): void {
  const raw = getSetting('downloaded_regions');
  let map: Record<string, string> = {};
  if (raw) {
    try {
      map = JSON.parse(raw) as Record<string, string>;
    } catch {
      map = {};
    }
  }
  map[regionId] = version;
  setSetting('downloaded_regions', JSON.stringify(map));
}

export function getDownloadedRegions(): Record<string, string> {
  const raw = getSetting('downloaded_regions');
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}
