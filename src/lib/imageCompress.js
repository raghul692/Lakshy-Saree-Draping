/**
 * Client-side image compression targeting WebP (with JPEG fallback) max 1600px width.
 */
export async function compressImageFile(file, { maxWidth = 1600, quality = 0.85 } = {}) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (WebP, JPG, or PNG).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Source image must be under 10 MB.');
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objUrl);
            if (!blob) {
              resolve(file);
              return;
            }
            const base = file.name.replace(/\.[^.]+$/, '');
            const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
            const outFile = new File([blob], `${base}.${ext}`, { type: blob.type });
            resolve(outFile.size <= file.size ? outFile : file);
          },
          'image/webp',
          quality
        );
      } catch (err) {
        URL.revokeObjectURL(objUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error('Could not decode selected image.'));
    };
    img.src = objUrl;
  });
}
