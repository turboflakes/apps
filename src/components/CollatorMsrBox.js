import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { useTheme } from "@mui/material/styles";
import CollatorMetricBox from "./CollatorMetricBox";
import {
  selectAverageMsrByAddress,
  selectCollatorLatestByChainAndAddress,
} from "../features/api/collatorsSlice";
import { calculateMSR } from "../util/math";

export default function CollatorMsrBox({ address, chainKeys }) {
  const theme = useTheme();
  const collators = useSelector(
    (state) =>
      chainKeys.map((chainKey) =>
        selectCollatorLatestByChainAndAddress(state, chainKey, address),
      ),
    shallowEqual,
  );
  const avg = useSelector((state) => selectAverageMsrByAddress(state, address));

  // NOTE: the open slot is not part of the owned slots yet
  const { os, ms } = collators.reduce(
    (acc, collator) => ({
      os: acc.os + (collator?.os ?? 0),
      ms: acc.ms + (collator?.ms ?? 0),
    }),
    { os: 0, ms: 0 },
  );
  const msr = calculateMSR(os, ms);
  // difference (%) of the MSR to the average MSR of the collators
  const diff =
    !!avg && !!msr
      ? Math.round(((msr * 100) / avg - 100) * 10) / 10
      : undefined;

  return (
    <CollatorMetricBox
      caption="missed slot ratio"
      value={isUndefined(msr) ? "-" : msr !== 0 ? msr.toFixed(4) : 0}
      subtitle="current sessions"
    >
      {!isUndefined(diff) ? (
        <Tooltip
          title={
            diff === 0
              ? "Same as the average of MSR of all collators of the chain."
              : `${Math.abs(diff)}% ${diff > 0 ? "more" : "less"} than the average of MSR of all collators of the chain in the current session.`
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
