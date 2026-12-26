const MAX_SIDE = 1600;

/**
 * Redraws the photo, which drops hidden details such as where it was taken.
 * Also shrinks large ones, so they upload faster.
 */
export async function cleanPhoto(file: File): Promise<File> {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const paint = canvas.getContext("2d")!;
    paint.fillStyle = "#fff"; // JPEG has no transparency
    paint.fillRect(0, 0, canvas.width, canvas.height);
    paint.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (blob) return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    // Fall through: never upload the original, it may say where the donor lives.
  }
  throw new Error("Couldn't read that photo. Try another one.");
}
