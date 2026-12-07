import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { useTheme } from "@mui/material/styles";
import ValCollationMetricBox from "./ValCollationMetricBox";
import {
  useGetValidatorsQuery,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import {
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import {
  useGetCollatorsQuery,
  selectAverageMcrByAddress,
} from "../features/api/collatorsSlice";
import { calculateMCR } from "../util/math";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationChainAvailable } from "../constants";

export default function ValCollationMcrBox({ address, maxSessions }) {
  const theme = useTheme();
  const isHistory = !isUndefined(maxSessions);
  const currentSession = useSelector(selectSessionCurrent);
  const selectedChain = useSelector(selectChain);

  // subscribes to the updates of the chains (the collators to compare to)
  useGetCollatorsQuery(
    { chain_key: "ah", stats: true },
    { skip: isHistory || !isCollationChainAvailable(selectedChain, "ah") },
  );
  useGetCollatorsQuery(
    { chain_key: "pp", stats: true },
    { skip: isHistory || !isCollationChainAvailable(selectedChain, "pp") },
  );
  useGetCollatorsQuery(
    { chain_key: "bu", stats: true },
    { skip: isHistory || !isCollationChainAvailable(selectedChain, "bu") },
  );
  // same request as the other history boxes of the validator
  useGetValidatorsQuery(
    {
      address,
      number_last_sessions: maxSessions,
      summary: true,
      stats: false,
      fetch_peers: true,
    },
    { skip: !isHistory },
  );

  const sessionIds = isHistory
    ? buildSessionIdsArrayHelper(currentSession - 1, maxSessions)
    : [currentSession];
  const collation = useSelector(
    (state) =>
      selectCollationSummaryByAddressAndSessions(state, address, sessionIds),
    shallowEqual,
  );
  const avg = useSelector((state) =>
    isHistory ? 0 : selectAverageMcrByAddress(state, address),
  );

  if (isUndefined(collation)) {
    return null;
  }

  const mcr = calculateMCR(collation.eb, collation.pb);
  // difference (%) of the MCR to the average MCR of the collators
  const diff =
    !isHistory && !!avg && !!mcr
      ? Math.round(((mcr * 100) / avg - 100) * 10) / 10
      : undefined;

  return (
    <ValCollationMetricBox
      caption="missed collation ratio"
      value={isUndefined(mcr) ? "-" : mcr !== 0 ? mcr.toFixed(4) : 0}
      subtitle={
        isHistory
          ? `last ${maxSessions.format()} sessions`
          : `since session ${currentSession.format()} started`
      }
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
    </ValCollationMetricBox>
  );
}
