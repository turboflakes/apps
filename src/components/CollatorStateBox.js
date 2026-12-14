import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import Grid from "@mui/material/Grid";
import CollatorMetricBox from "./CollatorMetricBox";
import { selectCollatorKindsByAddress } from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainKeys, getCollationChainName } from "../constants";

const KINDS = {
  i: "Invulnerable",
  p: "Permissionless",
  v: "Metanode",
  u: "Unknown",
};

export default function CollatorStateBox({ address, size }) {
  const selectedChain = useSelector(selectChain);
  const chainKeys = getCollationChainKeys(selectedChain);
  const kinds = useSelector(
    (state) => selectCollatorKindsByAddress(state, chainKeys, address),
    shallowEqual,
  );

  const byKind = Object.keys(KINDS)
    .map((kind) => ({
      kind,
      chainNames: chainKeys
        .filter((_, i) => kinds[i] === kind)
        .map((chainKey) => getCollationChainName(selectedChain, chainKey)),
    }))
    .filter(({ chainNames }) => chainNames.length > 0);

  const items = byKind.length ? byKind : [{ kind: undefined, chainNames: [] }];

  return (
    <Grid container spacing={2} justifyContent="flex-end">
      {items.map(
        ({ kind, chainNames }) => (
          <Grid item xs={12} md={items.length === 1 ? 12 : 6} key={kind ?? "none"}>
            <CollatorMetricBox
              size={size}
              caption="collator status"
              value={KINDS[kind] ?? "-"}
              subtitle={
                chainNames.length ? `On ${chainNames.join(", ")}` : "\u00a0"
              }
            />
          </Grid>
        ),
      )}
    </Grid>
  );
}
