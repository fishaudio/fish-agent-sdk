import { createContext, useContext, useState } from "react";
import type { ImageSourcePropType } from "react-native";

/** Host-supplied images: `require("./avatar.png")` or `{ uri }`. */
export interface WidgetImages {
  /** Shown instead of the orb (header, home, call, minimized pill). */
  avatar?: ImageSourcePropType;
  /** Fills the floating button instead of its icon. */
  launcherIcon?: ImageSourcePropType;
}

export const ImagesContext = createContext<WidgetImages>({});

export function useWidgetImages(): WidgetImages {
  return useContext(ImagesContext);
}

function sourceKey(source: ImageSourcePropType | undefined): string | undefined {
  if (source === undefined || source === null) {
    return undefined;
  }
  return typeof source === "number" ? `asset:${source}` : JSON.stringify(source);
}

/**
 * The image to render, or undefined once it failed to load (the caller then
 * shows its default). A different source gets a fresh try.
 */
export function useImageWithFallback(
  source: ImageSourcePropType | undefined,
): [ImageSourcePropType | undefined, () => void] {
  const key = sourceKey(source);
  const [failedKey, setFailedKey] = useState<string | undefined>(undefined);
  return [key !== undefined && failedKey !== key ? source : undefined, () => setFailedKey(key)];
}
