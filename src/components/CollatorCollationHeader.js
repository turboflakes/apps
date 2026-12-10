import * as React from "react";
import { useSelector } from "react-redux";
import Grid from "@mui/material/Grid";
import CollatorSlotBox from "./CollatorSlotBox";
import CollatorMetricBox from "./CollatorMetricBox";
import CollatorBlocksBox from "./CollatorBlocksBox";
import CollatorMcrBox from "./CollatorMcrBox";
import {
  useCollatorChainSessions,
} from "./CollatorChainDataGrid";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName } from "../constants";
import { calculateMCR } from "../util/math";

// Finished sessions of a system chain in the history window, none when the
// address does not collate in the chain
const useChainHistory = (address, chainKeys, chainKey, maxSessions) => {
  return useCollatorChainSessions(
    chainKeys.includes(chainKey) ? address : undefined,
    chainKey,
    maxSessions,
    true,
  );
};

// Authored blocks and missed collation ratio over the history window, of all the
// chains where the address collates
function CollatorHistoryBoxes({ address, chainKeys, maxSessions }) {
  const ah = useChainHistory(address, chainKeys, "ah", maxSessions);
  const pp = useChainHistory(address, chainKeys, "pp", maxSessions);
  const bu = useChainHistory(address, chainKeys, "bu", maxSessions);
  const { eb, pb } = [...ah, ...pp, ...bu].reduce(
    (acc, c) => ({ eb: acc.eb + (c.eb ?? 0), pb: acc.pb + (c.pb ?? 0) }),
    { eb: 0, pb: 0 },
  );
  const mcr = calculateMCR(eb, pb);
  const subtitle = `previous ${maxSessions.format()} sessions`;

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} md={3}>
        <CollatorMetricBox
          caption="collation blocks"
          value={pb.format()}
          subtitle={subtitle}
        />
      </Grid>
      <Grid item xs={12} md={3}>
        <CollatorMetricBox
          caption="missed collation ratio"
          value={mcr === undefined ? "-" : mcr !== 0 ? mcr.toFixed(4) : 0}
          subtitle={subtitle}
        />
      </Grid>
    </Grid>
  );
}

export default function CollatorCollationHeader({
  address,
  chainKeys,
  isLiveMode,
  maxSessions,
}) {
  const selectedChain = useSelector(selectChain);
  return (
    <React.Fragment>
      {/* the slots of the chains, empty in the history so the boxes of both
      modes are in the same place */}
      <Grid
        item
        xs={12}
        md={5}
        sx={{ display: isLiveMode ? undefined : { xs: "none", md: "block" } }}
      >
        {isLiveMode ? (
          <Grid container spacing={2}>
            {chainKeys.map((chainKey) => (
              <Grid item xs={12} md={12 / chainKeys.length} key={chainKey}>
                <CollatorSlotBox
                  address={address}
                  chainKey={chainKey}
                  name={getCollationChainName(selectedChain, chainKey)}
                />
              </Grid>
            ))}
          </Grid>
        ) : null}
      </Grid>
      <Grid item xs={12} md={7}>
        {!isLiveMode ? (
          <CollatorHistoryBoxes
            address={address}
            chainKeys={chainKeys}
            maxSessions={maxSessions}
          />
        ) : chainKeys.length > 0 ? (
          <Grid container spacing={2}>
            <Grid item xs={12} md={3}>
              <CollatorBlocksBox address={address} chainKeys={chainKeys} />
            </Grid>
            <Grid item xs={12} md={3}>
              <CollatorMcrBox address={address} chainKeys={chainKeys} />
            </Grid>
          </Grid>
        ) : null}
      </Grid>
    </React.Fragment>
  );
}
