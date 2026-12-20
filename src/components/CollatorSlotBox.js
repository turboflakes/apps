import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import AlertTooltip from "./Tooltip";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { selectSessionCurrent } from "../features/api/sessionsSlice";
import {
  useGetSlotsQuery,
  useGetSlotCurrentQuery,
  selectSlotCurrentByChain,
  selectSlotPreviousByChainAndAddress,
} from "../features/api/slotsSlice";
import {
  useGetCollatorsQuery,
  selectCollatorsByChainAndSession,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import {
  pageChanged,
  chainKeyChanged,
  collationHiddenChanged,
} from "../features/layout/layoutSlice";
import { isCollationAvailable, getCollationBlocksPerSlot } from "../constants";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";
import { useAvgBlockTime } from "./AvgBlockTime";

// Time as `N secs`, `N min(s)` or `Xh Ym`
const timeDisplay = (seconds) => {
  if (seconds < 60) {
    const secs = Math.max(1, Math.ceil(seconds));
    return `${secs} ${secs > 1 ? "secs" : "sec"}`;
  }
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) {
    return `${minutes} ${minutes > 1 ? "mins" : "min"}`;
  }
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

export default function CollatorSlotBox({ address, chainKey, name }) {
  const theme = useTheme();
  const dotSize = useMediaQuery(theme.breakpoints.down("xl")) ? 6 : 8;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedChain = useSelector(selectChain);
  const currentSession = useSelector(selectSessionCurrent);
  const isReady = isCollationAvailable(selectedChain) && !isNaN(currentSession);
  // also subscribes to the updates of the chain
  useGetCollatorsQuery(
    { chain_key: chainKey, stats: true },
    { skip: !isReady },
  );
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  const collators = useSelector((state) =>
    selectCollatorsByChainAndSession(state, chainKey, summary?.session),
  );
  // open slot of the chain
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip: !isReady });
  const slot = useSelector((state) =>
    selectSlotCurrentByChain(state, chainKey),
  );
  useGetSlotsQuery(
    { chain_key: chainKey, number_last_slots: collators.length + 1 },
    { skip: !isReady || !collators.length },
  );
  const previousSlot = useSelector((state) =>
    selectSlotPreviousByChainAndAddress(state, chainKey, address),
  );
  const avgBlockTime = useAvgBlockTime(chainKey);
  const blocksPerSlot = getCollationBlocksPerSlot(selectedChain, chainKey);

  const collator = collators.find((c) => c.address === address);

  if (!isReady || isUndefined(collator)) {
    return null;
  }

  // opens the collators page with the chain selected
  const handleOnClick = () => {
    dispatch(chainKeyChanged(chainKey));
    dispatch(collationHiddenChanged(false));
    dispatch(pageChanged("collators"));
    const params = new URLSearchParams(searchParams);
    params.set("para", summary.para_id);
    navigate(`/collators?${params.toString()}`);
  };

  const mcr = calculateMCR(collator.eb, collator.pb);
  const grade = gradeByRatios(undefined, undefined, mcr);
  const previousAuthored = previousSlot?.ab?.length ?? 0;
  const isOwner = !isUndefined(slot) && slot.cix === collator.cix;
  const showAlert =
    !isOwner &&
    !isUndefined(previousSlot) &&
    !(previousSlot.is_short && previousAuthored > 0) &&
    previousAuthored < blocksPerSlot;
  const missedBlocks = blocksPerSlot - previousAuthored;

  const total = Math.max(...collators.map((c) => c.cix)) + 1;
  const slotsAhead = !isUndefined(slot)
    ? (collator.cix - slot.cix + total) % total
    : undefined;
  // the rest of the open slot plus the slots in between
  const seconds =
    !isUndefined(slotsAhead) && !isUndefined(avgBlockTime)
      ? ((blocksPerSlot - (slot.ab?.length ?? 0)) +
          (slotsAhead - 1) * blocksPerSlot) *
        avgBlockTime
      : undefined;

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
        bgcolor: isOwner ? (theme) => theme.palette.grey[300] : "default",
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
        <Box
          sx={{
            minWidth: 0,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography
            variant="caption"
            noWrap
            title={isOwner ? `${name} current slot ${slot.ix.format()}` : name}
            onClick={isOwner ? undefined : handleOnClick}
            sx={{
              minWidth: 0,
              width: "fit-content",
              ...(!isOwner && {
                cursor: "pointer",
                "&:hover": { textDecoration: "underline" },
              }),
            }}
          >
            {isOwner ? `${name} current slot ${slot.ix.format()}` : `${name}`}
          </Typography>
          {grade !== "-" ? (
            <Box
              sx={{ ml: 1, flexShrink: 0, display: "flex", alignItems: "center" }}
            >
              <Box
                sx={{
                  width: "8px",
                  height: "8px",
                  flexShrink: 0,
                  borderRadius: "50%",
                  bgcolor: theme.palette.grade[grade],
                }}
              />
              <Typography variant="caption" sx={{ ml: 1 }}>
                <b>{grade}</b>
              </Typography>
            </Box>
          ) : null}
        </Box>
        <Typography variant="h6" noWrap>
          {isOwner
            ? `${(slot.ab?.length ?? 0).format()} of ${blocksPerSlot} blocks`
            : !isUndefined(seconds)
              ? `Slot in ~${timeDisplay(seconds)}`
              : "-"}
        </Typography>
        <Tooltip
          title={
            isOwner
              ? `${(slot.ab?.length ?? 0).format()} of ${blocksPerSlot} blocks produced · ${slot.pt.format()} points`
              : `${blocksPerSlot} blocks per slot`
          }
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
                  bgcolor: (theme) =>
                    isOwner
                      ? i < (slot.ab?.length ?? 0)
                        ? theme.palette.grey[700]
                        : theme.palette.grey[100]
                      : theme.palette.grey[300],
                }}
              />
            ))}
          </Box>
        </Tooltip>
      </Box>
      {showAlert ? (
        <Box
          sx={{
            px: 1,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            justifyContent: "flex-start",
          }}
        >
          <AlertTooltip
            disableFocusListener
            placement="bottom-start"
            bgcolor={theme.palette.semantics.red}
            title={
              <Box sx={{ p: 1, minWidth: "144px" }}>
                <Typography variant="h6" color="textSecondary" gutterBottom>
                  <b>The collator might need attention!</b>
                </Typography>
                <Typography
                  component="div"
                  variant="caption"
                  color="textSecondary"
                >
                  previous slot {previousSlot.ix.format()}
                </Typography>
                <Typography
                  component="div"
                  variant="caption"
                  color="textSecondary"
                >
                  <b>
                    {missedBlocks.format()} of {blocksPerSlot} blocks missed
                  </b>
                </Typography>
              </Box>
            }
          >
            {/* NOTE: the tooltip passes its bgcolor to this child, so it is reset */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                bgcolor: "transparent",
                cursor: "pointer",
              }}
            >
              <Box sx={{ width: "16px", height: "16px", flexShrink: 0 }}>
                <Box
                  sx={{
                    width: "16px",
                    height: "16px",
                    animation: "pulse 1s infinite ease-in-out alternate",
                    borderRadius: "50%",
                    boxShadow: "rgba(223, 35, 38, 0.8) 0px 0px 16px",
                  }}
                >
                  <Box
                    sx={{
                      width: "16px",
                      height: "16px",
                      bgcolor: theme.palette.semantics.red,
                      borderRadius: "50%",
                    }}
                  ></Box>
                </Box>
              </Box>
              <Typography
                sx={{ ml: 1 }}
                variant="h6"
                color={theme.palette.semantics.red}
              >
                {missedBlocks.format()}
              </Typography>
            </Box>
          </AlertTooltip>
        </Box>
      ) : null}
    </Paper>
  );
}
