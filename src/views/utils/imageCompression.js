/**
 * Client-side image resizer & compressor so high-res PNG/JPEG assets
 * fit cleanly within standard 1MB Nginx reverse-proxy body limits.
 */
export async function compressImageForUpload(
  file,
  { maxSizeBytes = 750 * 1024, maxDimension = 1600 } = {}
) {
  if (!file || typeof file !== "object") return file;

  const mime = (file.type || "").toLowerCase();
  const isStandardWebImage = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/avif",
  ].includes(mime);

  if (isStandardWebImage && file.size <= maxSizeBytes) {
    return file;
  }

  if (typeof document === "undefined" || typeof URL === "undefined") {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image for compression"));
      el.src = objectUrl;
    });

    let width = img.naturalWidth || img.width || maxDimension;
    let height = img.naturalHeight || img.height || maxDimension;

    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    const outputMime = "image/jpeg";
    const qualities = [0.85, 0.72, 0.58, 0.45];

    let currentWidth = width;
    let currentHeight = height;
    let finalBlob = null;

    for (let pass = 0; pass < 3; pass += 1) {
      canvas.width = currentWidth;
      canvas.height = currentHeight;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, currentWidth, currentHeight);
      ctx.drawImage(img, 0, 0, currentWidth, currentHeight);

      for (const quality of qualities) {
        // eslint-disable-next-line no-await-in-loop
        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, outputMime, quality)
        );
        if (blob) {
          finalBlob = blob;
          if (blob.size <= maxSizeBytes) {
            const baseName = (file.name || "upload").replace(/\.[^.]+$/, "");
            return new File([blob], `${baseName}.jpg`, {
              type: outputMime,
              lastModified: Date.now(),
            });
          }
        }
      }

      currentWidth = Math.max(320, Math.round(currentWidth * 0.7));
      currentHeight = Math.max(320, Math.round(currentHeight * 0.7));
    }

    if (finalBlob && finalBlob.size < file.size) {
      const baseName = (file.name || "upload").replace(/\.[^.]+$/, "");
      return new File([finalBlob], `${baseName}.jpg`, {
        type: outputMime,
        lastModified: Date.now(),
      });
    }

    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
