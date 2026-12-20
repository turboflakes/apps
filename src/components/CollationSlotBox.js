import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { selectSessionCurrent } from "../features/api/sessionsSlice";
import { useGetSlotCurrentQuery, selectSlotCurrentByChain } from "../features/api/slotsSlice";
import {
  selectCollatorsByChainAndSession,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChain, addressChanged } from "../features/chain/chainSlice";
import { pageChanged } from "../features/layout/layoutSlice";
import { selectCollatorIdentityByAddress } from "../features/api/collatorProfilesSlice";
import {
  isCollationAvailable,
  getCollationBlocksPerSlot,
  getNetworkSS58Format,
} from "../constants";
import { nameDisplay, nameDisplayMiddle, stashDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import CollationEmptyBox from "./CollationEmptyBox";

export default function CollationSlotBox({ chainKey, name }) {
  const theme = useTheme();
  const dotSize = useMediaQuery(theme.breakpoints.down("xl")) ? 6 : 8;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const selectedChain = useSelector(selectChain);
  const blocksPerSlot = getCollationBlocksPerSlot(selectedChain, chainKey);
  const currentSession = useSelector(selectSessionCurrent);
  const isReady = isCollationAvailable(selectedChain) && !isNaN(currentSession);

  // latest session of the system chain (not the relay chain session)
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  // open slot of the chain
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip: !isReady });
  const slot = useSelector((state) =>
    selectSlotCurrentByChain(state, chainKey),
  );

  // identity of the collator that owns the slot
  const identity = useSelector((state) =>
    selectCollatorIdentityByAddress(state, slot?.address),
  );

  const collators = useSelector((state) =>
    selectCollatorsByChainAndSession(state, chainKey, summary?.session),
  );
  const nextOwner = React.useMemo(() => {
    if (isUndefined(slot) || !collators.length) {
      return undefined;
    }
    const total = Math.max(...collators.map((c) => c.cix)) + 1;
    return collators.find((c) => c.cix === (slot.cix + 1) % total)?.address;
  }, [collators, slot]);
  const nextIdentity = useSelector((state) =>
    selectCollatorIdentityByAddress(state, nextOwner),
  );

  // metanodes have a validator page, invulnerable and permissionless
  // collators have the collator page
  const pageOf = (address) => {
    const kind = collators.find((c) => c.address === address)?.kind;
    return kind === "v" ? "validator" : kind === "i" || kind === "p" ? "collator" : undefined;
  };
  const ownerPage = pageOf(slot?.address);
  const nextPage = pageOf(nextOwner);

  const handleAddressClick = (address, page) => {
    dispatch(addressChanged(address));
    dispatch(pageChanged(`${page}/${address}`));
    navigate(`/${page}/${address}`);
  };

  if (!isReady || isUndefined(slot)) {
    return (
      <CollationEmptyBox bgcolor={(theme) => theme.palette.grey[300]} />
    );
  }

  const owner = chainAddress(slot.address, getNetworkSS58Format(selectedChain));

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
        bgcolor: (theme) => theme.palette.grey[300],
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
        <Typography variant="caption" sx={{ whiteSpace: "nowrap" }}>
          {name} current slot
        </Typography>
        <Typography
          variant="h6"
          noWrap
          onClick={
            ownerPage ? () => handleAddressClick(slot.address, ownerPage) : undefined
          }
          sx={
            ownerPage
              ? { cursor: "pointer", "&:hover": { textDecoration: "underline" } }
              : undefined
          }
        >
          {identity ? nameDisplay(identity, 32) : stashDisplay(owner, 4)}
        </Typography>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Tooltip
            title={`${(slot.ab?.length ?? 0).format()} of ${blocksPerSlot} blocks produced · ${slot.pt.format()} points`}
            arrow
          >
            <Box
              sx={{
                display: "flex",
                gap: `${dotSize / 2 + 1}px`,
                alignItems: "center",
                minWidth: 0,
                overflow: "hidden",
              }}
            >
              {Array.from({ length: blocksPerSlot }, (_, i) => (
                <Box
                  key={i}
                  sx={{
                    width: dotSize,
                    height: dotSize,
                    flexShrink: 0,
                    borderRadius: "50%",
                    bgcolor: (theme) => i < (slot.ab?.length ?? 0) ? theme.palette.grey[700] : theme.palette.grey[100],
                  }}
                />
              ))}
            </Box>
          </Tooltip>

        {!isUndefined(nextOwner) && (
            <Typography variant="caption" noWrap
              sx={{ minWidth: 0, ml: 1, display: { xs: "none", xxl: "block" } }}>
              {"→ "}
              <Box
                component="span"
                onClick={
                  nextPage ? () => handleAddressClick(nextOwner, nextPage) : undefined
                }
                sx={
                  nextPage
                    ? {
                        cursor: "pointer",
                        "&:hover": { textDecoration: "underline" },
                      }
                    : undefined
                }
              >
                {nextIdentity
                  ? nameDisplayMiddle(nextIdentity, 20)
                  : stashDisplay(
                      chainAddress(
                        nextOwner,
                        getNetworkSS58Format(selectedChain),
                      ),
                      4,
                    )}
              </Box>
            </Typography>
          )}
        </Box>
      </Box>
    </Paper>
  );
}
