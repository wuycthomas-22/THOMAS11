/**
 * Compresses an image client-side to WebP format, max width 1200px, target size <= 400KB
 */
export async function compressImageToWebP(file: File, maxWidth = 1200, targetSizeKB = 400): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('請選擇圖片檔案。');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片檔案失敗。'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('載入圖片失敗。'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          let { width, height } = img;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('無法初始化圖片畫布。'));
            return;
          }

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.85;
          let dataUrl = canvas.toDataURL('image/webp', quality);

          // If larger than target size, step down quality
          while (dataUrl.length > targetSizeKB * 1024 * 1.33 && quality > 0.2) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/webp', quality);
          }

          // If still excessively large (> 600KB base64), reject to protect Firestore 1MB doc limit
          if (dataUrl.length > 600 * 1024) {
            reject(new Error('圖片檔案太大，請選擇較小的圖片或降低解析度。'));
            return;
          }

          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}
