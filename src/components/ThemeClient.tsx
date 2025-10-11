"use client";

import { useEffect } from "react";

export default function ThemeClient() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const theme = localStorage.getItem("climetrics:theme") || "default";
    document.documentElement.setAttribute("data-theme", theme);
  }, []);
  return null;
}

