import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  selectCollatorByChainSessionAndAddress,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectCollatorIdentityByAddress } from "../features/api/collatorProfilesSlice";
import { useGetSlotCurrentQuery, selectSlotCurrentByChain } from "../features/api/slotsSlice";
import { selectCollationStatsBySessionAndPid } from "../features/api/collationStatsSlice";
import { selectChain, addressChanged } from "../features/chain/chainSlice";
import { pageChanged } from "../features/layout/layoutSlice";
import { isCollationAvailable, getNetworkSS58Format } from "../constants";
import { nameDisplayMiddle, stashDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import CollationEmptyBox from "./CollationEmptyBox";

export default function CollationBlocksBox({ chainKey, name, showAuthor = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const selectedChain = useSelector(selectChain);
  const isReady = isCollationAvailable(selectedChain);

  // latest session of the system chain (not the relay chain session)
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  const stats = useSelector((state) =>
    selectCollationStatsBySessionAndPid(
      state,
      summary?.session,
      summary?.para_id,
      chainKey,
    ),
  );
  // open slot of the chain
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip: !isReady });
  const slot = useSelector((state) => selectSlotCurrentByChain(state, chainKey));

  const identity = useSelector((state) =>
    selectCollatorIdentityByAddress(state, slot?.address),
  );
  const kind = useSelector((state) =>
    selectCollatorByChainSessionAndAddress(
      state,
      chainKey,
      summary?.session,
      slot?.address,
    ),
  )?.kind;
  const page =
    kind === "v" ? "validator" : kind === "i" || kind === "p" ? "collator" : undefined;
  const handleAddressClick = (address) => {
    dispatch(addressChanged(address));
    dispatch(pageChanged(`${page}/${address}`));
    navigate(`/${page}/${address}`);
  };

  const author = showAuthor && slot?.address
    ? identity
      ? nameDisplayMiddle(identity, 18)
      : stashDisplay(
          chainAddress(slot.address, getNetworkSS58Format(selectedChain)),
          4,
        )
    : undefined;

  if (!isReady || isUndefined(stats)) {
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
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          px: 1,
          width: "100%",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
        }}
      >
        <Typography variant="caption" noWrap title={`${name} authored blocks`}>
          {name} authored blocks
        </Typography>
        <Typography variant="h6">
          {(stats.pb + (slot?.ab?.length ?? 0)).format()}
        </Typography>
        {!isUndefined(slot) && slot.ab?.length ? (
          <Typography
            variant="subtitle2"
            noWrap
            sx={{ lineHeight: 0.875, pb: "3px", mb: "-3px" }}
            title={`last #${Math.max(...slot.ab)}${author ? ` by ${author}` : ""}`}
          >
            {`last #${Math.max(...slot.ab)}`}
            {author ? (
              <React.Fragment>
                {" by "}
                <Box
                  component="span"
                  onClick={page ? () => handleAddressClick(slot.address) : undefined}
                  sx={
                    page
                      ? { cursor: "pointer", "&:hover": { textDecoration: "underline" } }
                      : undefined
                  }
                >
                  {author}
                </Box>
              </React.Fragment>
            ) : null}
          </Typography>
        ) : (
          <Typography
            variant="subtitle2"
            sx={{ whiteSpace: "nowrap", lineHeight: 0.875 }}
          >
            -
          </Typography>
        )}
      </Box>
    </Paper>
  );
}
