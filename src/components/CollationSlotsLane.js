import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch, useStore, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Box from "@mui/material/Box";
import TurnLeftIcon from "@mui/icons-material/TurnLeft";
import TurnRightIcon from "@mui/icons-material/TurnRight";
import Typography from "@mui/material/Typography";
import { selectAllSlotsAH } from "../features/api/slotsAHSlice";
import { useGetSlotsQuery, useGetSlotCurrentQuery, selectSlotCurrentByChain } from "../features/api/slotsSlice";
import { selectAllSlotsPP } from "../features/api/slotsPPSlice";
import { selectAllSlotsBU } from "../features/api/slotsBUSlice";
import {
  selectCollatorByChainAndAddress,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { addressChanged, selectChain } from "../features/chain/chainSlice";
import { pageChanged, chainKeyChanged } from "../features/layout/layoutSlice";
import { isCollationAvailable, getCollationBlocksPerSlot } from "../constants";
import CollationSlotTooltip, { OwnerName } from "./CollationSlotTooltip";

const selectSlots = {
  ah: selectAllSlotsAH,
  pp: selectAllSlotsPP,
  bu: selectAllSlotsBU,
};

export default function CollationSlotsLane({ chainKey, numberSlots = 16, hideTitle = false, hideLabel = false, showTooltip = false, showLabelOnHover = false, fullColor }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const store = useStore();
  const [hoverSlotIx, setHoverSlotIx] = React.useState();
  const selectedChain = useSelector(selectChain);
  const skip = !isCollationAvailable(selectedChain);
  const total = getCollationBlocksPerSlot(selectedChain, chainKey);
  useGetSlotsQuery(
    { chain_key: chainKey, number_last_slots: numberSlots },
    { skip },
  );
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip });
  // the open slot has no blocks yet when it starts, it is not a missed one
  const openIx = useSelector(
    (state) => selectSlotCurrentByChain(state, chainKey)?.ix,
  );
  const stored = useSelector(
    (state) => selectSlots[chainKey]?.(state) ?? [],
    shallowEqual,
  );

  // the slots of the chain are unique and sorted by `ix`
  const bySlot = new Map(stored.map((slot) => [slot.ix, slot]));
  // the current (latest) slot
  const current = stored[stored.length - 1];
  const last = current?.ix;
  const start = last - numberSlots + 1;
  const shown = bySlot.get(hoverSlotIx) ?? current;
  const isLabelVisible = !showLabelOnHover || !isUndefined(hoverSlotIx);
  const isLeftHalf = shown?.ix - start < numberSlots / 2;
  const offset = isLeftHalf ? shown?.ix - start : last - shown?.ix;

  if (isUndefined(total) || isUndefined(current)) {
    return null;
  }

  const colors = {
    full: fullColor ?? theme.palette.grey[300],
    partial: theme.palette.grey[100],
    none: theme.palette.semantics.red,
  };
  const colorOf = (slot) =>
    slot.ab.length >= total || (slot.is_short && slot.ab.length > 0)
      ? colors.full
      : slot.ab.length > 0 || slot.ix === openIx
        ? colors.partial
        : colors.none;

  const handleSlotClick = (slot) => {
    const state = store.getState();
    const isMetanode =
      selectCollatorByChainAndAddress(state, chainKey, slot.address)?.kind ===
      "v";
    const paraId = selectCollatorsSummaryLatest(state, chainKey)?.para_id;
    dispatch(addressChanged(slot.address));
    if (isMetanode) {
      dispatch(pageChanged(`validator/${slot.address}`));
      navigate(
        `/validator/${slot.address}${paraId ? `?para=${paraId}` : ""}`,
      );
    } else {
      dispatch(chainKeyChanged(chainKey));
      dispatch(pageChanged(`collator/${slot.address}`));
      navigate(
        `/collator/${slot.address}${paraId ? `?para=${paraId}` : ""}`,
      );
    }
  };

  const cells = [];
  for (let ix = start; ix <= last; ix++) {
    const slot = bySlot.get(ix);
    const cell = (
      <Box
        key={ix}
        onMouseEnter={() => setHoverSlotIx(ix)}
        onClick={slot?.address ? () => handleSlotClick(slot) : undefined}
        sx={{
          cursor: slot?.address ? "pointer" : undefined,
          height: 16,
          minWidth: 0,
          borderRadius: "2px",
          bgcolor: slot ? colorOf(slot) : theme.palette.grey[100],
          borderLeft:
            ix === start ? `2px solid ${theme.palette.grey[700]}` : undefined,
          boxShadow:
            !hideLabel && isLabelVisible && (ix === hoverSlotIx || ix === shown.ix)
              ? `0 2px 0 0 ${theme.palette.grey[900]}`
              : undefined,
        }}
      />
    );

    cells.push(
      showTooltip && slot ? (
        <CollationSlotTooltip
          key={ix}
          slot={slot}
          total={total}
          isCurrent={slot.ix === openIx}
          placement="top"
          disableInteractive
        >
          {cell}
        </CollationSlotTooltip>
      ) : (
        cell
      ),
    );
  }

  return (
    <Box
      sx={{
        mx: 2,
        flexGrow: 1,
        minWidth: 0,
        my: { xs: 1, lg: 0 },
        display: "flex",
        alignItems: "flex-start",
      }}
    >
      <Box
        onMouseLeave={() => setHoverSlotIx(undefined)}
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          ...(!hideLabel && {
            px: 1,
            mx: -1,
            pb: 2,
            mb: -2,
          }),
          position: "relative",
          zIndex: isUndefined(hoverSlotIx) ? undefined : 1,
        }}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
          }}
        >
          <Typography
            variant="caption1" sx={{ whiteSpace: "nowrap" }}>
            {!hideTitle ?  `last ${numberSlots} slots` : ""}
          </Typography>
          {!hideLabel ? (
            <Typography
              variant="caption1"
              sx={{
                whiteSpace: "nowrap",
                visibility: isLabelVisible ? "visible" : "hidden",
              }}
            >
              {`slot ${shown.ix}`}
            </Typography>
          ) : null}
        </Box>
        <Box
          sx={{
            py: 0.6,
            flexGrow: 1,
            display: "grid",
            gridTemplateColumns: `repeat(${last - start + 1}, 1fr)`,
            gap: "1px",
          }}
        >
          {cells}
        </Box>
        {!hideLabel ? (<Typography
          variant="caption1"
          sx={{
            whiteSpace: "nowrap",
            visibility: isLabelVisible ? "visible" : "hidden",
            display: "flex",
            justifyContent: isLeftHalf ? "flex-start" : "flex-end",
            [isLeftHalf ? "paddingLeft" : "paddingRight"]:
              `${(offset * 100) / numberSlots}%`,
          }}
        >
          <span>
            {isLeftHalf ? (
              <TurnRightIcon
                sx={{
                  fontSize: "inherit",
                  verticalAlign: "middle",
                  mr: 0.5,
                  transform: "rotate(-90deg)",
                }}
              />
            ) : null}
            <OwnerName
              address={shown.address}
              chainKey={chainKey}
              session={shown.session}
              len={12}
            />
            {shown.is_short
              ? ` (${shown.ab.length} blocks)`
              : ` (${shown.ab.length}/${total} blocks)`}
            {isLeftHalf ? null : (
              <TurnLeftIcon
                sx={{
                  fontSize: "inherit",
                  verticalAlign: "middle",
                  ml: 0.5,
                  transform: "rotate(90deg)",
                }}
              />
            )}
          </span>
        </Typography>) : null}
      </Box>
    </Box>
  );
}
