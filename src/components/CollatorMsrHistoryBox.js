import * as React from "react";
import CollatorMetricBox from "./CollatorMetricBox";
import { useCollatorHistoryTotals } from "./CollatorChainDataGrid";
import { calculateMSR } from "../util/math";

export default function CollatorMsrHistoryBox({
  address,
  chainKeys,
  maxSessions,
}) {
  const { os, ms } = useCollatorHistoryTotals(address, chainKeys, maxSessions);
  const msr = calculateMSR(os, ms);

  return (
    <CollatorMetricBox
      caption="missed slot ratio"
      value={msr === undefined ? "-" : msr !== 0 ? msr.toFixed(4) : 0}
      subtitle={`previous ${maxSessions.format()} sessions`}
    />
  );
}
