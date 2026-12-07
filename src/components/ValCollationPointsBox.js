import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import ValCollationMetricBox from "./ValCollationMetricBox";
import { selectCollationSummaryByAddressAndSessions } from "../features/api/validatorsSlice";
import { selectOpenSlotsPointsByAddress, useGetSlotCurrentQuery } from "../features/api/slotsSlice";
import { selectSessionCurrent } from "../features/api/sessionsSlice";
import { useGetCollatorsQuery } from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationChainAvailable } from "../constants";

export default function ValCollationPointsBox({ address }) {
  const currentSession = useSelector(selectSessionCurrent);
  const selectedChain = useSelector(selectChain);

  // subscribes to the updates of the chains (the open slots)
  useGetCollatorsQuery(
    { chain_key: "ah", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "ah") },
  );
  useGetCollatorsQuery(
    { chain_key: "pp", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "pp") },
  );
  useGetCollatorsQuery(
    { chain_key: "bu", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "bu") },
  );
  useGetSlotCurrentQuery(
    { chain_key: "ah" },
    { skip: !isCollationChainAvailable(selectedChain, "ah") },
  );
  useGetSlotCurrentQuery(
    { chain_key: "pp" },
    { skip: !isCollationChainAvailable(selectedChain, "pp") },
  );
  useGetSlotCurrentQuery(
    { chain_key: "bu" },
    { skip: !isCollationChainAvailable(selectedChain, "bu") },
  );

  const collation = useSelector(
    (state) =>
      selectCollationSummaryByAddressAndSessions(state, address, [
        currentSession,
      ]),
    shallowEqual,
  );
  const openPt = useSelector((state) =>
    selectOpenSlotsPointsByAddress(state, address),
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
  highest.current.points = points;

  return (
    <ValCollationMetricBox
      caption="collation points"
      value={points.format()}
      subtitle={`since session ${currentSession.format()} started`}
    />
  );
}
