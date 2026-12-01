import React, { createContext, useContext } from "react";
import type { DeviceMode } from "../../types/builder";

export interface SnapGuideLine {
  axis: "x" | "y";
  /** Coordinate relative to the root canvas container */
  pos: number;
  start: number;
  end: number;
  distanceLabel?: string;
}

interface BuilderCanvasContextValue {
  canvasRootRef: React.RefObject<HTMLDivElement | null>;
  setSnapGuides: (guides: SnapGuideLine[]) => void;
  setActiveHud: (hud: { text: string; x: number; y: number } | null) => void;
  deviceMode: DeviceMode;
  viewportWidth: number;
  desktopReferenceWidth: number;
  fitScale: number;
}

const BuilderCanvasContext = createContext<BuilderCanvasContextValue | null>(null);

export const BuilderCanvasProvider = BuilderCanvasContext.Provider;

export function useBuilderCanvasContext() {
  return useContext(BuilderCanvasContext);
}
