import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import CollatorMetricBox from "./CollatorMetricBox";
import {
  useGetValidatorsQuery,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import {
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getSessionsPerEra } from "../constants";

export default function ValCollationEraPointsHistoryBox({
  address,
  maxSessions,
}) {
  const currentSession = useSelector(selectSessionCurrent);
  const sessionsPerEra = getSessionsPerEra(useSelector(selectChain));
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
    <CollatorMetricBox
      caption="era collation points (x̅)"
      value={
        isLoading
          ? "-"
          : Math.round(
              collation.pt / (collation.sessions / sessionsPerEra),
            ).format()
      }
    />
  );
}
