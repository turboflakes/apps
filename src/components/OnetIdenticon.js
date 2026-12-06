import * as React from "react";
import { useTheme } from "@mui/material/styles";
import { polkadotIcon } from "@polkadot/ui-shared";

const SHADES = [900, 800, 700, 600, 500, 400, 300, 200, 100, 50];

// the circles of the polkadot identicon of the address `value` in the greys of
// the theme. Each color of the original one is replaced by a shade, so the
// pattern is kept
export function useOnetIdenticon(value) {
  const theme = useTheme();

  const [background, ...dots] = React.useMemo(
    () => polkadotIcon(value || "", { isAlternative: false }),
    [value],
  );
  // the colors in the order they show up
  const colors = [...new Set(dots.map((dot) => dot.fill))];

  return {
    background: { ...background, fill: theme.palette.grey[100] },
    dots: dots.map((dot) => ({
      ...dot,
      fill:
        dot.fill === "transparent"
          ? dot.fill
          : theme.palette.grey[
              SHADES[colors.indexOf(dot.fill) % SHADES.length]
            ],
    })),
  };
}

export default function OnetIdenticon({ value, size = 64 }) {
  const { background, dots } = useOnetIdenticon(value);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={value}
    >
      <circle {...background} />
      {dots.map(({ cx, cy, r, fill }) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={fill} />
      ))}
    </svg>
  );
}
