/** Fit the display container while retaining the original media dimensions. */
export function fittedImageContainer(image: { width: number; height: number }, textWrap = false) {
  const scale = Math.min(1, 740 / image.width, 520 / image.height);
  // Round down so the serialized width never exceeds either bound.
  const width = Math.floor(image.width * scale * 1000) / 1000;
  return {
    width: { custom: String(width) },
    alignment: "CENTER" as const,
    textWrap,
  };
}
