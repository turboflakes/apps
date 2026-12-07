import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import ValCollationMetricBox from "./ValCollationMetricBox";
import { useAvgBlockTime } from "./AvgBlockTime";
import { SELECT_BEST_BLOCK } from "./SessionElapsed";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName, isCollationChainAvailable } from "../constants";
import {
  useGetValidatorsQuery,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import { selectOpenSlotsBlocksByAddress, useGetSlotCurrentQuery } from "../features/api/slotsSlice";
import {
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import {
  useGetCollatorsQuery,
  selectLastAuthoredBlockByChainAndAddress,
} from "../features/api/collatorsSlice";

// The chain where the last block was authored most recently (the block
// numbers of different chains are not comparable, so it is by time)
const mostRecent = (chains) =>
  chains
    .filter(({ lab }) => !isUndefined(lab))
    .map((chain) => ({
      ...chain,
      age:
        !isUndefined(chain.best) && !isUndefined(chain.avgBlockTime)
          ? Math.max(chain.best.block_number - chain.lab, 0) *
            chain.avgBlockTime
          : Number.MAX_SAFE_INTEGER,
    }))
    .sort((a, b) => a.age - b.age)[0];

// Blocks authored by the validator in the system chains, the open slot included
export default function ValCollationBlocksBox({ address, maxSessions }) {
  const isHistory = !isUndefined(maxSessions);
  const selectedChain = useSelector(selectChain);
  const currentSession = useSelector(selectSessionCurrent);

  // subscribes to the updates of the chains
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
  // the blocks of the open slot (history sessions are closed)
  const open = useSelector((state) =>
    isHistory
      ? 0
      : selectOpenSlotsBlocksByAddress(state, address),
  );

  // last block authored in each chain
  const labAH = useSelector((state) =>
    selectLastAuthoredBlockByChainAndAddress(state, "ah", address),
  );
  const labPP = useSelector((state) =>
    selectLastAuthoredBlockByChainAndAddress(state, "pp", address),
  );
  const labBU = useSelector((state) =>
    selectLastAuthoredBlockByChainAndAddress(state, "bu", address),
  );
  const bestAH = useSelector(SELECT_BEST_BLOCK.ah);
  const bestPP = useSelector(SELECT_BEST_BLOCK.pp);
  const bestBU = useSelector(SELECT_BEST_BLOCK.bu);
  const avgAH = useAvgBlockTime("ah");
  const avgPP = useAvgBlockTime("pp");
  const avgBU = useAvgBlockTime("bu");
  const last = mostRecent([
    { chainKey: "ah", lab: labAH, best: bestAH, avgBlockTime: avgAH },
    { chainKey: "pp", lab: labPP, best: bestPP, avgBlockTime: avgPP },
    { chainKey: "bu", lab: labBU, best: bestBU, avgBlockTime: avgBU },
  ]);

  const highest = React.useRef({ key: undefined, total: 0 });

  if (isUndefined(collation)) {
    return null;
  }

  const key = `${address}-${currentSession}`;
  if (highest.current.key !== key) {
    highest.current = { key, total: 0 };
  }
  const total = Math.max(collation.pb + open, highest.current.total);
  highest.current.total = isHistory ? 0 : total;

  return (
    <ValCollationMetricBox
      caption="collation blocks"
      value={(isHistory ? collation.pb : total).format()}
      subtitle={
        !isUndefined(last)
          ? `last #${last.lab} on ${getCollationChainName(selectedChain, last.chainKey)}`
          : "-"
      }
    />
  );
}
