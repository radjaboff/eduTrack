import { apiClient } from '@/api/client';

// Content-Disposition sarlavhasidan fayl nomini ajratib oladi
function extractFileName(contentDisposition: string | undefined, fallbackName: string): string {
  if (!contentDisposition) return fallbackName;
  const utfMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utfMatch?.[1]) {
    try {
      return decodeURIComponent(utfMatch[1]);
    } catch {
      return utfMatch[1];
    }
  }
  const simpleMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
  return simpleMatch?.[1] || fallbackName;
}

// Himoyalangan endpointdan Authorization bilan fayl (blob) yuklab oladi (TZ 3.7)
export async function downloadAuthorizedFile(
  url: string,
  fallbackName = 'fayl',
): Promise<void> {
  const response = await apiClient.get<Blob>(url, {
    responseType: 'blob',
  });
  const fileName = extractFileName(
    response.headers['content-disposition'] as string | undefined,
    fallbackName,
  );
  const blobUrl = URL.createObjectURL(response.data);
  const anchor = document.createElement('a');
  anchor.href = blobUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(blobUrl);
}
