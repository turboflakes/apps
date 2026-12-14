import * as React from "react";
import { useSelector } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { selectCollatorsSummaryLatest } from "../features/api/collatorsSlice";
import {
  useGetSlotCurrentQuery,
  selectSlotCurrentByChain,
} from "../features/api/slotsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable } from "../constants";
import CollationEmptyBox from "./CollationEmptyBox";
import { useSessionElapsed } from "./SessionElapsed";
import { elapsedDisplay } from "../util/display";

export default function CollationSlotsBox({ chainKey, name, showElapsed = false }) {
  const selectedChain = useSelector(selectChain);
  const isReady = isCollationAvailable(selectedChain);

  // latest session of the system chain (not the relay chain session)
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );

  // open slot of the chain
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip: !isReady });
  const slot = useSelector((state) =>
    selectSlotCurrentByChain(state, chainKey),
  );

  const elapsed = useSessionElapsed(chainKey, summary?.session);

  if (!isReady || isUndefined(summary)) {
    return <CollationEmptyBox />;
  }

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height: 80,
        borderRadius: 3,
        bgcolor: "default",
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          px: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "left",
        }}
      >
        <Typography variant="caption" sx={{ whiteSpace: "nowrap" }}>
          {name} collation slots
        </Typography>
        <Typography variant="h6">
          {((summary.stats?.os ?? 0) + (slot ? 1 : 0)).format()}
        </Typography>
        <Typography
          variant="subtitle2"
          sx={{ whiteSpace: "nowrap", lineHeight: 0.875 }}
        >
          {`since session ${summary.session.format()}${
            showElapsed && !isUndefined(elapsed)
              ? ` (~${elapsedDisplay(elapsed)} ago)`
              : ""
          }`}
        </Typography>
      </Box>
    </Paper>
  );
}
