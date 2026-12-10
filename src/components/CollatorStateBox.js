import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import uniq from "lodash/uniq";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { selectCollatorKindsByAddress } from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainKeys, getCollationChainName } from "../constants";

const KINDS = {
  i: "Invulnerable",
  p: "Permissionless",
  v: "Metanode",
  u: "Unknown",
};

export default function CollatorStateBox({ address }) {
  const selectedChain = useSelector(selectChain);
  const chainKeys = getCollationChainKeys(selectedChain);
  const kinds = useSelector(
    (state) => selectCollatorKindsByAddress(state, chainKeys, address),
    shallowEqual,
  );

  const status = uniq(kinds.map((kind) => KINDS[kind]).filter(Boolean));
  const chainNames = chainKeys
    .filter((_, i) => !!kinds[i])
    .map((chainKey) => getCollationChainName(selectedChain, chainKey));

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height: 96,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ px: 1, display: "flex", flexDirection: "column" }}>
        <Typography variant="caption">collator status</Typography>
        <Typography variant="h5" sx={{ whiteSpace: "nowrap" }}>
          {status.length ? status.join(" / ") : "-"}
        </Typography>
        <Typography variant="subtitle2" sx={{ whiteSpace: "nowrap" }}>
          {chainNames.length ? `On ${chainNames.join(", ")}` : "\u00a0"}
        </Typography>
      </Box>
    </Paper>
  );
}
