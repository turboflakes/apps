import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import ValCollationMetricBox from "./ValCollationMetricBox";
import {
  useGetValidatorsQuery,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import {
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";

// sessions of an era
const SESSIONS_PER_ERA = 6;

export default function ValCollationEraPointsHistoryBox({
  address,
  maxSessions,
}) {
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

  const isLoading = isFetching || isUndefined(collation);

  return (
    <ValCollationMetricBox
      caption="era collation points (x̅)"
      value={
        isLoading
          ? "-"
          : Math.round(
              collation.pt / (collation.sessions / SESSIONS_PER_ERA),
            ).format()
      }
    />
  );
}
