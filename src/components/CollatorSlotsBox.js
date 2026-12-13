import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import CollatorMetricBox from "./CollatorMetricBox";
import { selectCollatorLatestByChainAndAddress } from "../features/api/collatorsSlice";
import {
  selectSlotCurrentByChain,
  selectSlotLastByChainAndAddress,
} from "../features/api/slotsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName } from "../constants";

export default function CollatorSlotsBox({ address, chainKeys }) {
  const collators = useSelector(
    (state) =>
      chainKeys.map((chainKey) =>
        selectCollatorLatestByChainAndAddress(state, chainKey, address),
      ),
    shallowEqual,
  );
  // the open slots owned by the address
  const current = useSelector(
    (state) =>
      chainKeys.filter(
        (chainKey) =>
          selectSlotCurrentByChain(state, chainKey)?.address === address,
      ).length,
  );
  const selectedChain = useSelector(selectChain);
  // the most recent slot of the address of all the chains
  const lastSlots = useSelector(
    (state) =>
      chainKeys.map((chainKey) =>
        selectSlotLastByChainAndAddress(state, chainKey, address),
      ),
    shallowEqual,
  );
  const last = lastSlots.reduce(
    (acc, slot) => (slot && (!acc || slot.ix > acc.ix) ? slot : acc),
    undefined,
  );
  const closed = collators.reduce((acc, c) => acc + (c?.os ?? 0), 0);

  return (
    <CollatorMetricBox
      caption="collation slots"
      value={(closed + current).format()}
      subtitle={
        last
          ? `last #${last.ix} on ${getCollationChainName(selectedChain, last.chain_key)}`
          : "-"
      }
    />
  );
}
