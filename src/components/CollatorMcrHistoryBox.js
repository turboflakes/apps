import * as React from "react";
import CollatorMetricBox from "./CollatorMetricBox";
import { useCollatorHistoryTotals } from "./CollatorChainDataGrid";
import { calculateMCR } from "../util/math";

export default function CollatorMcrHistoryBox({
  address,
  chainKeys,
  maxSessions,
  size,
}) {
  const { eb, pb } = useCollatorHistoryTotals(address, chainKeys, maxSessions);
  const mcr = calculateMCR(eb, pb);

  return (
    <CollatorMetricBox
      caption="missed collation ratio"
      value={mcr === undefined ? "-" : mcr !== 0 ? mcr.toFixed(4) : 0}
      subtitle={`previous ${maxSessions.format()} sessions`}
      size={size}
    />
  );
}
