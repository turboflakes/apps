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

export default function ValCollationPointsHistoryBox({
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

  if (isUndefined(collation) && !isFetching) {
    return null;
  }

  return (
    <ValCollationMetricBox
      caption="collation points (x̅)"
      value={
        isFetching || isUndefined(collation)
          ? "-"
          : Math.round(collation.pt / collation.sessions).format()
      }
    />
  );
}
