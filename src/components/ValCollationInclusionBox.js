import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import ValCollationMetricBox from "./ValCollationMetricBox";
import {
  useGetValidatorsQuery,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import {
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";

export default function ValCollationInclusionBox({ address, maxSessions }) {
  const currentSession = useSelector(selectSessionCurrent);
  const { isFetching } = useGetValidatorsQuery({
    address,
    number_last_sessions: maxSessions,
    summary: true,
    stats: false,
    fetch_peers: true,
  });
  const sessionIds = buildSessionIdsArrayHelper(currentSession - 1, maxSessions);
  const collation = useSelector(
    (state) =>
      selectCollationSummaryByAddressAndSessions(state, address, sessionIds),
    shallowEqual,
  );

  if (isFetching) {
    return null;
  }

  const nCollator = isUndefined(collation) ? 0 : collation.sessions;
  const inclusion = Math.round((nCollator / maxSessions) * 100);

  return (
    <ValCollationMetricBox
      caption="collation inclusion"
      value={`${inclusion}%`}
    >
      <Tooltip
        title={`${nCollator} collator sessions out of ${maxSessions} history sessions.`}
        arrow
      >
        <Typography
          variant="subtitle2"
          sx={{ lineHeight: 0.875, whiteSpace: "nowrap", width: "fit-content" }}
        >
          <b style={{ whiteSpace: "pre" }}>{`${nCollator} / ${maxSessions}`}</b>
        </Typography>
      </Tooltip>
    </ValCollationMetricBox>
  );
}
