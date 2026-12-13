import * as React from "react";
import CollatorMetricBox from "./CollatorMetricBox";
import { useCollatorHistoryTotals } from "./CollatorChainDataGrid";

export default function CollatorBlocksHistoryBox({
  address,
  chainKeys,
  maxSessions,
  size,
}) {
  const { pb } = useCollatorHistoryTotals(address, chainKeys, maxSessions);

  return (
    <CollatorMetricBox
      caption="collation blocks"
      value={pb.format()}
      subtitle={`previous ${maxSessions.format()} sessions`}
      size={size}
    />
  );
}
