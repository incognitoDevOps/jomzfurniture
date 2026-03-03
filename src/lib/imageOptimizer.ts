/**
 * Client-side image optimization utilities.
 * Compresses and resizes images before uploading to storage.
 */

interface OptimizeOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  format?: 'image/jpeg' | 'image/webp';
}

const DEFAULT_OPTIONS: OptimizeOptions = {
  maxWidth: 1200,
  maxHeight: 1200,
  quality: 0.82,
  format: 'image/webp',
};

/**
 * Loads an image file into an HTMLImageElement.
 */
const loadImage = (file: File): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    const url = URL.createObjectURL(file);
    img.src = url;
  });

/**
 * Calculates new dimensions while preserving the aspect ratio.
 */
const calculateDimensions = (
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number
) => {
  if (width <= maxWidth && height <= maxHeight) {
    return { width, height };
  }

  const ratio = Math.min(maxWidth / width, maxHeight / height);
  return {
    width: Math.round(width * ratio),
    height: Math.round(height * ratio),
  };
};

/**
 * Compresses and resizes an image file, returning an optimized File.
 */
export const optimizeImage = async (
  file: File,
  options: OptimizeOptions = {}
): Promise<File> => {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  // Skip non-image files
  if (!file.type.startsWith('image/')) {
    return file;
  }

  // Skip already-small files (under 100KB)
  if (file.size < 100 * 1024) {
    return file;
  }

  try {
    const img = await loadImage(file);
    const { width, height } = calculateDimensions(
      img.width,
      img.height,
      opts.maxWidth!,
      opts.maxHeight!
    );

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    // Use high-quality image smoothing
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    // Clean up the object URL
    URL.revokeObjectURL(img.src);

    // Convert to blob
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, opts.format, opts.quality)
    );

    if (!blob) return file;

    // Only use optimized version if it's actually smaller
    if (blob.size >= file.size) {
      return file;
    }

    const ext = opts.format === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '');
    const optimizedFile = new File([blob], `${baseName}.${ext}`, {
      type: opts.format!,
    });

    console.log(
      `Image optimized: ${(file.size / 1024).toFixed(0)}KB → ${(optimizedFile.size / 1024).toFixed(0)}KB (${Math.round((1 - optimizedFile.size / file.size) * 100)}% reduction)`
    );

    return optimizedFile;
  } catch (error) {
    console.error('Image optimization failed, using original:', error);
    return file;
  }
};

/**
 * Optimizes multiple images in parallel.
 */
export const optimizeImages = async (
  files: File[],
  options?: OptimizeOptions
): Promise<File[]> => {
  return Promise.all(files.map((file) => optimizeImage(file, options)));
};

/**
 * Generate a thumbnail version of an image (smaller, for previews/lists).
 */
export const generateThumbnail = (file: File): Promise<File> =>
  optimizeImage(file, {
    maxWidth: 400,
    maxHeight: 400,
    quality: 0.75,
    format: 'image/webp',
  });
