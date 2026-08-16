/**
 * Parses Google Drive URL and extracts preview embed URL
 */
export function getGoogleDriveEmbedUrl(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    // Match /file/d/FILE_ID
    const fileIdMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileIdMatch && fileIdMatch[1]) {
      return `https://drive.google.com/file/d/${fileIdMatch[1]}/preview`;
    }

    // Match id=FILE_ID or ?id=FILE_ID
    const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (idParamMatch && idParamMatch[1]) {
      return `https://drive.google.com/file/d/${idParamMatch[1]}/preview`;
    }

    // Direct clean file id (25-45 alphanumeric characters and hyphens/underscores)
    if (/^[a-zA-Z0-9_-]{25,45}$/.test(trimmed)) {
      return `https://drive.google.com/file/d/${trimmed}/preview`;
    }
  } catch (e) {
    return null;
  }

  return null;
}
