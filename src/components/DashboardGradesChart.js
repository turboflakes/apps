import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import GradesBox from "./GradesBox";
import BestBlockAuthorArc from "./BestBlockAuthorArc";
import CollationTopGradeBadge from "./CollationTopGradeBadge";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainKeys } from "../constants";

const CHART_CENTER = 136;
const BADGE_CENTER = 132;
const BADGE_RADIUS = 140;
const BADGE_START_ANGLE = 90;
const BADGE_SPAN = 72;
const ROCKET_RADIUS = 138;
const ROCKET_ANGLE = BADGE_START_ANGLE + BADGE_SPAN / 2;
const FIN_SPREAD = 62;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export default function DashboardGradesChart({
  sessionIndex,
  onClick,
  showLegend = true,
}) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const badgeKeys = getCollationChainKeys(selectedChain).reverse();
  const badgeStep =
    badgeKeys.length > 1 ? BADGE_SPAN / (badgeKeys.length - 1) : 0;
  const badgePosition = (i) => {
    const angle = toRadians(BADGE_START_ANGLE + i * badgeStep);
    return {
      left: BADGE_CENTER + BADGE_RADIUS * Math.cos(angle),
      top: BADGE_CENTER + BADGE_RADIUS * Math.sin(angle),
    };
  };
  const parts = !badgeKeys.length
    ? []
    : [
        {
          key: "nose",
          angle: toRadians(ROCKET_ANGLE + 180),
          width: 9,
          height: 15,
        },
        ...[-1, 1].map((side) => ({
          key: `fin-${side}`,
          angle: toRadians(ROCKET_ANGLE + side * FIN_SPREAD),
          width: 7,
          height: 12,
        })),
      ];

  return (
    <GradesBox
      sessionIndex={sessionIndex}
      size="lg"
      onClick={onClick}
      showLegend={showLegend}
    >
      <Box sx={{ position: "absolute", left: CHART_CENTER, top: CHART_CENTER }}>
        <BestBlockAuthorArc />
      </Box>
      {parts.map(({ key, angle, width, height }) => (
        <Box
          key={key}
          sx={{
            position: "absolute",
            left: CHART_CENTER + ROCKET_RADIUS * Math.cos(angle),
            top: CHART_CENTER + ROCKET_RADIUS * Math.sin(angle),
            width: 0,
            height: 0,
            borderLeft: `${width}px solid transparent`,
            borderRight: `${width}px solid transparent`,
            borderBottom: `${height}px solid ${theme.palette.primary.main}`,
            transform: `translate(-50%, -50%) rotate(${angle + Math.PI / 2}rad)`,
            pointerEvents: "none",
          }}
        />
      ))}
      {badgeKeys.map((chainKey, i) => {
        const { left, top } = badgePosition(i);
        return (
          <Box
            key={chainKey}
            sx={{
              position: "absolute",
              left,
              top,
              transform: "translate(-50%, -24px)",
            }}
          >
            <CollationTopGradeBadge chainKey={chainKey} />
          </Box>
        );
      })}
    </GradesBox>
  );
}
