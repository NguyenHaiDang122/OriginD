import type { DeviceMode, ElementStyles, ElementType } from "../types/builder";

function parsePxValue(val?: string): number | null {
  if (!val) return null;
  const match = String(val).trim().match(/^(-?\d+(?:\.\d+)?)px$/i);
  return match ? parseFloat(match[1]) : null;
}

export function getDeviceModeForWidth(width: number): DeviceMode {
  if (width < 640) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

export interface ResponsiveAbsoluteBox {
  left: string;
  top: string;
  width?: string;
  height?: string;
  maxWidth?: string;
  numericTop: number;
  numericHeight: number;
}

export function getResponsiveAbsoluteBox(
  styles: ElementStyles,
  type: ElementType,
  deviceMode: DeviceMode,
  viewportWidth: number,
  desktopReferenceWidth = 960
): ResponsiveAbsoluteBox {
  const rawLeft = parseFloat(styles.left || "40") || 0;
  const rawTop = parseFloat(styles.top || "40") || 0;
  const rawW = parsePxValue(styles.width);
  const rawH = parsePxValue(styles.height);

  if (deviceMode === "desktop" || viewportWidth >= desktopReferenceWidth) {
    return {
      left: styles.left || "40px",
      top: styles.top || "40px",
      width: styles.width,
      height: styles.height,
      numericTop: rawTop,
      numericHeight: rawH ?? 160,
    };
  }

  const refW = Math.max(768, desktopReferenceWidth);
  const posScale = Math.max(0.32, Math.min(1, viewportWidth / refW));
  const maxAvailableW = Math.max(200, viewportWidth - 16);

  let resolvedWidth: string | undefined = styles.width;
  let numericWidth = maxAvailableW;

  if (styles.width === "100%") {
    resolvedWidth = "100%";
    numericWidth = viewportWidth;
  } else if (!styles.width || styles.width === "fit-content") {
    resolvedWidth = styles.width;
    numericWidth = Math.min(220, maxAvailableW);
  } else if (rawW !== null) {
    const widthScale =
      rawW >= 520
        ? Math.max(posScale, deviceMode === "mobile" ? 0.85 : 0.9)
        : Math.max(posScale, deviceMode === "mobile" ? 0.68 : 0.85);
    const scaledW = Math.min(
      maxAvailableW,
      Math.max(Math.min(rawW, 120), Math.round(rawW * widthScale))
    );
    resolvedWidth = `${scaledW}px`;
    numericWidth = scaledW;
  }

  let resolvedLeft = 0;
  if (styles.width !== "100%") {
    const scaledLeft = Math.max(0, Math.round(rawLeft * posScale));
    const maxLeft = Math.max(0, viewportWidth - numericWidth - 8);
    resolvedLeft = Math.min(scaledLeft, maxLeft);
  }

  const resolvedTop = Math.max(0, Math.round(rawTop * posScale));

  let resolvedHeight = styles.height;
  let numericHeight = rawH ?? 160;
  if (rawH !== null) {
    if (type === "image" || type === "video") {
      const ratioScale = rawW ? numericWidth / rawW : posScale;
      numericHeight = Math.max(40, Math.round(rawH * ratioScale));
      resolvedHeight = `${numericHeight}px`;
    } else if (type === "heading" || type === "text" || type === "button") {
      // Allow text-based elements to grow naturally if text wraps on narrow screens
      resolvedHeight = undefined;
      numericHeight = Math.max(40, Math.round(rawH * posScale));
    } else {
      numericHeight = Math.max(40, Math.round(rawH * Math.max(posScale, 0.7)));
      resolvedHeight = undefined;
    }
  }

  return {
    left: `${resolvedLeft}px`,
    top: `${resolvedTop}px`,
    width: resolvedWidth,
    height: resolvedHeight,
    maxWidth: `${viewportWidth}px`,
    numericTop: resolvedTop,
    numericHeight,
  };
}

export function getResponsiveElementStyles(
  styles: ElementStyles,
  type: ElementType,
  deviceMode: DeviceMode,
  viewportWidth: number,
  desktopReferenceWidth = 960
): ElementStyles {
  if (deviceMode === "desktop" || viewportWidth >= desktopReferenceWidth) {
    return styles;
  }

  const isMobile = deviceMode === "mobile";
  const next: ElementStyles = { ...styles };

  // Scale large padding values so narrow viewports keep clean breathing room
  const maxPadX = isMobile ? 20 : 28;
  const padYFactor = isMobile ? 0.6 : 0.8;

  for (const side of ["paddingLeft", "paddingRight"] as const) {
    const px = parsePxValue(styles[side]);
    if (px !== null && px > maxPadX) {
      next[side] = `${maxPadX}px`;
    }
  }
  for (const side of ["paddingTop", "paddingBottom"] as const) {
    const px = parsePxValue(styles[side]);
    if (px !== null && px > 24) {
      next[side] = `${Math.max(16, Math.round(px * padYFactor))}px`;
    }
  }

  // Scale minHeight for hero/CTA blocks on mobile
  const minH = parsePxValue(styles.minHeight);
  if (minH !== null && minH > 220) {
    next.minHeight = `${Math.round(minH * (isMobile ? 0.65 : 0.82))}px`;
  }

  // Scale oversized font sizes proportionally on mobile/tablet
  const fs = parsePxValue(styles.fontSize);
  if (fs !== null && fs > 18) {
    const fontScale = isMobile ? 0.68 : 0.85;
    next.fontSize = `${Math.max(15, Math.round(fs * fontScale))}px`;
  }

  // Stack horizontal containers automatically on mobile
  if (isMobile && (type === "section" || type === "container") && styles.flexDirection === "row") {
    next.flexDirection = "column";
  }

  return next;
}
