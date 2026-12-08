// app/components/DisplayDebug.tsx
"use client";

import { useEffect } from "react";

export function DisplayDebug() {
  useEffect(() => {
    const displayInfo = {
      devicePixelRatio: window.devicePixelRatio,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      rootFontSize: window.getComputedStyle(document.documentElement).fontSize,
    };
    console.log("Display Settings:", displayInfo);
  }, []);

  return null;
}
