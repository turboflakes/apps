import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { useTheme } from "@mui/material/styles";
import CollatorMetricBox from "./CollatorMetricBox";
import {
  selectAverageMcrByAddress,
  selectCollatorLatestByChainAndAddress,
} from "../features/api/collatorsSlice";
import { calculateMCR } from "../util/math";

export default function CollatorMcrBox({ address, chainKeys, size }) {
  const theme = useTheme();
  const collators = useSelector(
    (state) =>
      chainKeys.map((chainKey) =>
        selectCollatorLatestByChainAndAddress(state, chainKey, address),
      ),
    shallowEqual,
  );
  const avg = useSelector((state) => selectAverageMcrByAddress(state, address));

  // NOTE: the open slot is not part of the expected blocks yet
  const { eb, pb } = collators.reduce(
    (acc, collator) => ({
      eb: acc.eb + (collator?.eb ?? 0),
      pb: acc.pb + (collator?.pb ?? 0),
    }),
    { eb: 0, pb: 0 },
  );
  const mcr = calculateMCR(eb, pb);
  // difference (%) of the MCR to the average MCR of the collators
  const diff =
    !!avg && !!mcr
      ? Math.round(((mcr * 100) / avg - 100) * 10) / 10
      : undefined;

  return (
    <CollatorMetricBox
      caption="missed collation ratio"
      value={isUndefined(mcr) ? "-" : mcr !== 0 ? mcr.toFixed(4) : 0}
      subtitle="current sessions"
      size={size}
    >
      {!isUndefined(diff) ? (
        <Tooltip
          title={
            diff === 0
              ? "Same as the average of MCR of all collators of the chain."
              : `${Math.abs(diff)}% ${diff > 0 ? "more" : "less"} than the average of MCR of all collators of the chain in the current session.`
          }
          arrow
        >
          <Typography
            variant="subtitle2"
            sx={{
              lineHeight: 0.875,
              whiteSpace: "nowrap",
              width: "fit-content",
              color:
                diff > 0
                  ? theme.palette.semantics.red
                  : theme.palette.semantics.green,
            }}
          >
            <b style={{ whiteSpace: "pre" }}>
              {diff !== 0
                ? diff > 0
                  ? `+${diff}%`
                  : `-${Math.abs(diff)}%`
                : " "}
            </b>
          </Typography>
        </Tooltip>
      ) : undefined}
    </CollatorMetricBox>
  );
}
