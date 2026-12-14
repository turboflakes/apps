import * as React from "react";
import { useSelector } from "react-redux";
import Box from "@mui/material/Box";
import { useOnetIdenticon } from "./OnetIdenticon";
import {
  selectAuthorDisplayByAddress,
  useGetValidatorProfileByAddressQuery,
} from "../features/api/valProfilesSlice";
import { selectBestBlock } from "../features/api/blocksSlice";

// the circles around the center of the identicon, the center one is left out
const DOTS = 19;
const DOT_RADIUS = 5;

// the identicon of the best block author unrolled in an arc: its circles one
// after the other, clockwise from `startAngle` (degrees, clockwise from 3
// o'clock), on the left side. The rest of the circle has the author and the
// number of its block. The arc is centred on the position of its parent
export default function BestBlockAuthorArc({
  radius = 78,
  startAngle = 45,
  step = 9,
}) {
  // the author and number of the best block
  const best = useSelector(selectBestBlock);
  const address = best?.author;
  const { dots } = useOnetIdenticon(address);
  useGetValidatorProfileByAddressQuery(address, { skip: !address });
  const author = useSelector((state) =>
    selectAuthorDisplayByAddress(state, address),
  );

  if (!author) {
    return null;
  }

  const size = (radius + DOT_RADIUS) * 2;
  const center = size / 2;

  return (
    <Box
      component="svg"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={address}
      sx={{
        position: "absolute",
        left: -center,
        top: -center,
        pointerEvents: "none",
      }}
    >
      {dots.slice(0, DOTS).map(({ fill }, i) => {
        const angle = ((startAngle + i * step) * Math.PI) / 180;
        return (
          <circle
            key={i}
            cx={center + radius * Math.cos(angle)}
            cy={center + radius * Math.sin(angle)}
            r={DOT_RADIUS}
            fill={fill}
          />
        );
      })}
    </Box>
  );
}
