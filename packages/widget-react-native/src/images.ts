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

export function sourceKey(source: ImageSourcePropType | undefined): string | undefined {
  if (source === undefined || source === null) {
    return undefined;
  }
  return typeof source === "number" ? `asset:${source}` : JSON.stringify(source);
}

// Sources that have loaded once; later mounts (reopening the panel) show them right away.
const loadedKeys = new Set<string>();

export interface ImageState {
  /** The image to render, or undefined once it failed to load. */
  source: ImageSourcePropType | undefined;
  /** False until the image has loaded: the caller keeps its default visible meanwhile. */
  loaded: boolean;
  onLoad(): void;
  onError(): void;
}

/**
 * Loads a host image over the caller's default: the default stays until the
 * image has loaded and comes back if it fails. A different source gets a fresh try.
 */
export function useImageWithFallback(source: ImageSourcePropType | undefined): ImageState {
  const key = sourceKey(source);
  const [failedKey, setFailedKey] = useState<string | undefined>(undefined);
  const [loadedKey, setLoadedKey] = useState<string | undefined>(undefined);
  const usable = key !== undefined && failedKey !== key;
  return {
    source: usable ? source : undefined,
    loaded: usable && (loadedKey === key || loadedKeys.has(key)),
    onLoad: () => {
      if (key !== undefined) {
        loadedKeys.add(key);
        setLoadedKey(key);
      }
    },
    onError: () => setFailedKey(key),
  };
}
