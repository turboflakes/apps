import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import ValCollationMetricBox from "./ValCollationMetricBox";
import {
  useGetValidatorsQuery,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import { selectOpenSlotsPointsByAddress, useGetSlotCurrentQuery } from "../features/api/slotsSlice";
import {
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { useGetCollatorsQuery } from "../features/api/collatorsSlice";

export default function ValCollationPointsBox({ address, maxSessions }) {
  const isHistory = !isUndefined(maxSessions);
  const currentSession = useSelector(selectSessionCurrent);

  // subscribes to the updates of the chains (the open slots)
  useGetCollatorsQuery(
    { chain_key: "ah", stats: true },
    { skip: isHistory },
  );
  useGetCollatorsQuery(
    { chain_key: "pp", stats: true },
    { skip: isHistory },
  );
  useGetCollatorsQuery(
    { chain_key: "bu", stats: true },
    { skip: isHistory },
  );
  useGetSlotCurrentQuery({ chain_key: "ah" }, { skip: isHistory });
  useGetSlotCurrentQuery({ chain_key: "pp" }, { skip: isHistory });
  useGetSlotCurrentQuery({ chain_key: "bu" }, { skip: isHistory });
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
  const openPt = useSelector((state) =>
    isHistory
      ? 0
      : selectOpenSlotsPointsByAddress(state, address),
  );

  const highest = React.useRef({ key: undefined, points: 0 });

  if (isUndefined(collation)) {
    return null;
  }

  const key = `${address}-${currentSession}`;
  if (highest.current.key !== key) {
    highest.current = { key, points: 0 };
  }
  const points = Math.max(collation.pt + openPt, highest.current.points);
  highest.current.points = isHistory ? 0 : points;

  return (
    <ValCollationMetricBox
      caption="collation points"
      value={(isHistory ? collation.pt : points).format()}
      subtitle={
        isHistory
          ? `last ${maxSessions.format()} sessions`
          : `since session ${currentSession.format()} started`
      }
    />
  );
}
