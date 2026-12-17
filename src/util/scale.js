import * as React from "react";
import { useTheme } from "@mui/material/styles";

// Elements that scale with the screen width: this part of the size at the
// `md` breakpoint of the theme, the whole size from the `xl` one
export const SCALE_MIN = 0.75;

// The scale (SCALE_MIN to 1) of a window width
export const screenScale = (theme, width) => {
  const { md, xl } = theme.breakpoints.values;
  const t = Math.min(Math.max((width - md) / (xl - md), 0), 1);
  return SCALE_MIN + (1 - SCALE_MIN) * t;
};

// The current scale, updated when the window is resized
export const useScreenScale = () => {
  const theme = useTheme();
  const [width, setWidth] = React.useState(window.innerWidth);
  React.useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return screenScale(theme, width);
};

// A size in px as a css value that scales with the window width, the same
// scale as `useScreenScale`
export const scaled = (theme, px) => {
  const { md, xl } = theme.breakpoints.values;
  const slope = (px * (1 - SCALE_MIN)) / (xl - md);
  const intercept = px * SCALE_MIN - slope * md;
  return `clamp(${(px * SCALE_MIN).toFixed(2)}px, calc(${intercept.toFixed(2)}px + ${(slope * 100).toFixed(3)}vw), ${px}px)`;
};
