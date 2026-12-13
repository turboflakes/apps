import * as React from "react";
import CollatorMetricBox from "./CollatorMetricBox";
import { useCollatorHistoryTotals } from "./CollatorChainDataGrid";

export default function CollatorSlotsHistoryBox({
  address,
  chainKeys,
  maxSessions,
}) {
  const { os } = useCollatorHistoryTotals(address, chainKeys, maxSessions);

  return (
    <CollatorMetricBox
      caption="collation slots"
      value={os.format()}
      subtitle={`previous ${maxSessions.format()} sessions`}
    />
  );
}
