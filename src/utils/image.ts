export function resolveQuestionImage(
  gambar: string | undefined,
  uploadedImages: Record<string, string>
): string | null {
  if (!gambar || !gambar.trim()) return null;
  const trimmed = gambar.trim();

  // Check exact match or filename match in uploadedImages
  if (uploadedImages[trimmed]) {
    return uploadedImages[trimmed];
  }
  const lower = trimmed.toLowerCase();
  const matchedKey = Object.keys(uploadedImages).find(
    (k) => k.toLowerCase() === lower
  );
  if (matchedKey) {
    return uploadedImages[matchedKey];
  }

  // External URL, Data URL, or absolute path
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  // Fallback to public/images/<filename>
  return `/images/${trimmed}`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
