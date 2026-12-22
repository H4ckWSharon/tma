import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

export interface UploadHandle {
  promise: Promise<void>;
  cancel: () => Promise<void>;
}

/**
 * Streams a local file URI directly to a private Supabase Storage signed upload URL
 * with real-time progress and cancellation support.
 */
export function uploadToPresignedUrl(
  signedUploadUrl: string,
  fileUri: string,
  contentType: string,
  onProgress?: (percent: number) => void
): UploadHandle {
  const task = FileSystem.createUploadTask(
    signedUploadUrl,
    fileUri,
    {
      httpMethod: 'PUT',
      uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
      headers: {
        'Content-Type': contentType,
      },
    },
    (data) => {
      if (data.totalBytesExpectedToSend > 0 && onProgress) {
        const pct = Math.min(
          99,
          Math.round((data.totalBytesSent / data.totalBytesExpectedToSend) * 100)
        );
        onProgress(pct);
      }
    }
  );

  const promise = task.uploadAsync().then((res) => {
    if (!res || res.status < 200 || res.status >= 300) {
      throw new Error(`Supabase Storage upload failed (${res?.status ?? 'network error'})`);
    }
    onProgress?.(100);
  });

  return {
    promise,
    cancel: async () => {
      try {
        await task.cancelAsync();
      } catch {}
    },
  };
}

/**
 * Downloads a short-lived Supabase Storage signed material / PDF to local storage
 * and opens the native share/save sheet.
 */
export async function downloadAndShareMaterial(
  signedUrl: string,
  filename: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'tma-material.pdf';
  const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory || '';
  const targetUri = `${baseDir}${Date.now()}-${safeName}`;

  const resumable = FileSystem.createDownloadResumable(
    signedUrl,
    targetUri,
    {},
    (prog) => {
      if (prog.totalBytesExpectedToWrite > 0 && onProgress) {
        onProgress(
          Math.round((prog.totalBytesWritten / prog.totalBytesExpectedToWrite) * 100)
        );
      }
    }
  );

  const result = await resumable.downloadAsync();
  if (!result || result.status < 200 || result.status >= 300) {
    throw new Error('Failed to download resource file.');
  }

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(result.uri);
  }
  return result.uri;
}
