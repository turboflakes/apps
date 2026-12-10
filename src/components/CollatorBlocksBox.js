import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import isUndefined from "lodash/isUndefined";
import CollatorMetricBox from "./CollatorMetricBox";
import { mostRecent } from "./ValCollationBlocksBox";
import { useAvgBlockTime } from "./AvgBlockTime";
import { SELECT_BEST_BLOCK } from "./SessionElapsed";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName, isCollationChainAvailable } from "../constants";
import {
  useGetSlotCurrentQuery,
  selectOpenSlotsBlocksByAddress,
} from "../features/api/slotsSlice";
import {
  selectCollatorsSummaryLatest,
  selectCollatorByChainSessionAndAddress,
} from "../features/api/collatorsSlice";

export const useChainCurrent = (address, chainKeys, chainKey) => {
  const selectedChain = useSelector(selectChain);
  const isCollating = chainKeys.includes(chainKey);
  useGetSlotCurrentQuery(
    { chain_key: chainKey },
    {
      skip: !isCollating || !isCollationChainAvailable(selectedChain, chainKey),
    },
  );
  const collator = useSelector((state) => {
    const session = selectCollatorsSummaryLatest(state, chainKey)?.session;
    return isCollating
      ? selectCollatorByChainSessionAndAddress(
          state,
          chainKey,
          session,
          address,
        )
      : undefined;
  }, shallowEqual);
  const best = useSelector(SELECT_BEST_BLOCK[chainKey]);
  const avgBlockTime = useAvgBlockTime(chainKey);
  return { chainKey, collator, lab: collator?.lab, best, avgBlockTime };
};

export default function CollatorBlocksBox({ address, chainKeys }) {
  const selectedChain = useSelector(selectChain);
  const chains = [
    useChainCurrent(address, chainKeys, "ah"),
    useChainCurrent(address, chainKeys, "pp"),
    useChainCurrent(address, chainKeys, "bu"),
  ];
  const open = useSelector((state) =>
    selectOpenSlotsBlocksByAddress(state, address),
  );
  const highest = React.useRef({ key: undefined, total: 0 });

  const key = [address, ...chains.map((c) => c.collator?.session)].join("_");
  if (highest.current.key !== key) {
    highest.current = { key, total: 0 };
  }
  const closed = chains.reduce((acc, c) => acc + (c.collator?.pb ?? 0), 0);
  const total = Math.max(closed + open, highest.current.total);
  highest.current.total = total;

  const last = mostRecent(chains);

  return (
    <CollatorMetricBox
      caption="collation blocks"
      info="Collation blocks are the sum of the blocks authored in each chain where this collator collates, over the current session of each, including any open slot."
      value={total.format()}
      subtitle={
        !isUndefined(last)
          ? `last #${last.lab} on ${getCollationChainName(selectedChain, last.chainKey)}`
          : "-"
      }
    />
  );
}
