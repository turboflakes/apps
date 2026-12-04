import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { selectAllSlotsAH } from "../features/api/slotsAHSlice";
import { useGetSlotsQuery, useGetSlotCurrentQuery, selectSlotCurrentByChain } from "../features/api/slotsSlice";
import { selectAllSlotsPP } from "../features/api/slotsPPSlice";
import { selectAllSlotsBU } from "../features/api/slotsBUSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable, getCollationBlocksPerSlot } from "../constants";
import CollationSlotTooltip, { OwnerName } from "./CollationSlotTooltip";

const selectSlots = {
  ah: selectAllSlotsAH,
  pp: selectAllSlotsPP,
  bu: selectAllSlotsBU,
};

export default function CollationSlotsLane({ chainKey, numberSlots = 16, hideTitle = false, hideCurrentLabel = false, fullColor }) {
  const theme = useTheme();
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

  if (isUndefined(total) || isUndefined(current)) {
    return null;
  }

  const colors = {
    full: fullColor ?? theme.palette.neutrals[200],
    partial: theme.palette.neutrals[100],
    none: theme.palette.semantics.red,
  };
  const colorOf = (slot) =>
    slot.ab.length >= total || (slot.is_short && slot.ab.length > 0)
      ? colors.full
      : slot.ab.length > 0 || slot.ix === openIx
        ? colors.partial
        : colors.none;

  const cells = [];
  for (let ix = start; ix <= last; ix++) {
    const slot = bySlot.get(ix);
    const cell = (
      <Box
        key={ix}
        sx={{
          height: 16,
          minWidth: 0,
          borderRadius: "1px",
          bgcolor: slot ? colorOf(slot) : theme.palette.neutrals[100],
          borderLeft:
            ix === start ? `2px solid ${theme.palette.neutrals[300]}` : undefined,
        }}
      />
    );

    cells.push(
      slot ? (
        <CollationSlotTooltip
          key={ix}
          slot={slot}
          total={total}
          isCurrent={slot.ix === openIx}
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
        display: "flex",
        alignItems: "flex-start",
      }}
    >
      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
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
            {!hideTitle ?  "latest slots" : ""}
          </Typography>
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
        {!hideCurrentLabel ? (<Typography
          variant="caption1"
          sx={{ whiteSpace: "nowrap", textAlign: "right" }}
        >
          <OwnerName
            address={current?.address}
            chainKey={chainKey}
            session={current?.session}
            len={12}
          />{ " ⤴"}
        </Typography>) : null}
      </Box>
    </Box>
  );
}
