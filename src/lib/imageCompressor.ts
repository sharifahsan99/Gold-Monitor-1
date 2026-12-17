/**
 * Image Compression Utility using HTML5 Canvas
 * Resizes uploaded images to maximum dimensions and compresses quality
 * to dramatically reduce base64 size for local storage & memory.
 */

export interface CompressedImageResult {
  dataUrl: string;
  sizeKb: string;
  dimensions: string;
}

export function compressImageFile(
  file: File,
  maxWidth = 1000,
  maxHeight = 1000,
  quality = 0.75
): Promise<CompressedImageResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const src = e.target?.result as string;
      if (!src) {
        resolve({
          dataUrl: "",
          sizeKb: "0 KB",
          dimensions: "0 x 0",
        });
        return;
      }

      const img = new Image();
      img.onload = () => {
        let { width, height } = img;

        // Calculate aspect ratio scale
        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          // Fallback if canvas context fail
          resolve({
            dataUrl: src,
            sizeKb: `${(file.size / 1024).toFixed(0)} KB`,
            dimensions: `${img.width} x ${img.height}`,
          });
          return;
        }

        // Draw and smooth
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        // Try WebP first for high compression, fallback to JPEG
        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }

        // Estimate byte size from base64 string
        const base64Length = dataUrl.length - (dataUrl.indexOf(",") + 1);
        const bytes = Math.round((base64Length * 3) / 4);
        const sizeKb = (bytes / 1024).toFixed(0);

        resolve({
          dataUrl,
          sizeKb: `${sizeKb} KB`,
          dimensions: `${width} x ${height}`,
        });
      };

      img.onerror = () => {
        resolve({
          dataUrl: src,
          sizeKb: `${(file.size / 1024).toFixed(0)} KB`,
          dimensions: "Unknown",
        });
      };

      img.src = src;
    };

    reader.onerror = () => {
      resolve({
        dataUrl: "",
        sizeKb: "0 KB",
        dimensions: "0 x 0",
      });
    };

    reader.readAsDataURL(file);
  });
}
