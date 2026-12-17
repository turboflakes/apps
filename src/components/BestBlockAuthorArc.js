import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "./Tooltip";
import { useOnetIdenticon } from "./OnetIdenticon";
import {
  selectAuthorDisplayByAddress,
  useGetValidatorProfileByAddressQuery,
} from "../features/api/valProfilesSlice";
import { selectBestBlock } from "../features/api/blocksSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getNetworkName } from "../constants";

// the circles around the center of the identicon, the center one is left out
const DOTS = 19;
const DOT_RADIUS = 5;

// the identicon of the best block author unrolled in an arc: its circles one
// after the other, clockwise from `startAngle` (degrees, clockwise from 3
// o'clock), on the left side. The rest of the circle has the author and the
// number of its block. The arc is centred on the position of its parent
export default function BestBlockAuthorArc({
  radius: baseRadius = 78,
  startAngle = 45,
  step = 9,
  scale = 1,
}) {
  const radius = baseRadius * scale;
  const dotRadius = DOT_RADIUS * scale;
  // the author and number of the best block
  const best = useSelector(selectBestBlock);
  const address = best?.author;
  const blockNumber = best?.block_number;
  const { dots } = useOnetIdenticon(address);
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  useGetValidatorProfileByAddressQuery(address, { skip: !address });
  const author = useSelector((state) =>
    selectAuthorDisplayByAddress(state, address),
  );

  if (!author) {
    return null;
  }

  const size = (radius + dotRadius) * 2;
  const center = size / 2;

  // the text goes clockwise from the last circle to the first one, so it reads
  // upright on the right side. Its baseline is inside, to be centred on the arc
  const textRadius = radius - 4 * scale;
  const gap = 10;
  const from = startAngle + (DOTS - 1) * step + gap;
  const to = startAngle - gap + 360;
  const point = (degrees) => {
    const angle = (degrees * Math.PI) / 180;
    return `${center + textRadius * Math.cos(angle)} ${center + textRadius * Math.sin(angle)}`;
  };
  const textPath = `M ${point(from)} A ${textRadius} ${textRadius} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;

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
            r={dotRadius}
            fill={fill}
          />
        );
      })}
      <path id="best-block-author-arc" d={textPath} fill="none" />
      <Tooltip
        placement="top"
        title={
          <Box
            sx={{
              p: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "left",
            }}
          >
            <Typography component="div" variant="caption">
              <b>{getNetworkName(selectedChain)} Best Block</b>
            </Typography>
            <Typography component="div" variant="caption" gutterBottom>
              #{blockNumber}
            </Typography>
            <Typography component="div" variant="caption">
              Validator: <b>{author}</b>
            </Typography>
          </Box>
        }
      >
        <text
          fill={theme.typography.caption.color}
          style={{
            pointerEvents: "auto",
            fontFamily: theme.typography.caption.fontFamily,
            fontSize: `${0.75 * scale}rem`,
          }}
        >
          <textPath
            href="#best-block-author-arc"
            startOffset="50%"
            textAnchor="middle"
          >
            #{blockNumber} by {author}
          </textPath>
        </text>
      </Tooltip>
    </Box>
  );
}
