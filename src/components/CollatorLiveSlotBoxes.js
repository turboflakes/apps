import * as React from "react";
import { useSelector } from "react-redux";
import Grid from "@mui/material/Grid";
import CollatorSlotBox from "./CollatorSlotBox";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainName } from "../constants";

// The slots of the chains where the address collates
export default function CollatorLiveSlotBoxes({ address, chainKeys }) {
  const selectedChain = useSelector(selectChain);
  return (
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
  );
}
