/** Fit Ricos image containers to the editor's display bounds without changing source dimensions. */
export const MAX_IMAGE_DISPLAY_WIDTH = 740;
export const MAX_IMAGE_DISPLAY_HEIGHT = 520;

type ImageWidthMode = "SMALL" | "CONTENT" | "ORIGINAL" | "FULL_WIDTH";
type ImageAlignment = "LEFT" | "CENTER" | "RIGHT";

export function fittedImageContainer(
  image: { width: number; height: number },
  widthMode: ImageWidthMode,
  alignment: ImageAlignment,
  textWrap: boolean,
) {
  // Ricos width presets are semantic sizes, so resolve them to the editor's
  // 740px content frame before applying the aspect-ratio height constraint.
  const targetWidth = Math.min(
    image.width,
    widthMode === "SMALL"
      ? Math.floor(MAX_IMAGE_DISPLAY_WIDTH / 2)
      : widthMode === "ORIGINAL"
        ? image.width
        : MAX_IMAGE_DISPLAY_WIDTH,
  );
  const maxWidthForHeight = Math.floor(
    MAX_IMAGE_DISPLAY_HEIGHT * (image.width / image.height),
  );
  const cappedWidth = Math.floor(Math.min(targetWidth, maxWidthForHeight));

  return {
    width: { custom: String(cappedWidth) },
    alignment,
    textWrap,
  };
}
