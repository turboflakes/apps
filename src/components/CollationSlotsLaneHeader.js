import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import { selectAllSlotsAH } from "../features/api/slotsAHSlice";
import { useGetSlotsQuery, useGetSlotCurrentQuery, selectSlotCurrentByChain } from "../features/api/slotsSlice";
import { selectAllSlotsPP } from "../features/api/slotsPPSlice";
import { selectAllSlotsBU } from "../features/api/slotsBUSlice";
import { selectCollatorByChainSessionAndAddress } from "../features/api/collatorsSlice";
import {
  selectChain,
  selectChainInfo,
  addressChanged,
} from "../features/chain/chainSlice";
import { pageChanged } from "../features/layout/layoutSlice";
import { selectValProfileByAddress } from "../features/api/valProfilesSlice";
import { isCollationAvailable, getCollationBlocksPerSlot } from "../constants";
import { nameDisplayMiddle } from "../util/display";
import { chainAddress } from "../util/crypto";

const selectSlots = {
  ah: selectAllSlotsAH,
  pp: selectAllSlotsPP,
  bu: selectAllSlotsBU,
};

function OwnerName({ address, chainKey, session, len = 16 }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const chainInfo = useSelector(selectChainInfo);
  const valProfile = useSelector((state) =>
    selectValProfileByAddress(state, address),
  );
  const isMetanode = useSelector(
    (state) =>
      selectCollatorByChainSessionAndAddress(state, chainKey, session, address)
        ?.kind === "v",
  );
  const name = nameDisplayMiddle(
    valProfile?.identity
      ? valProfile._identity
      : (chainAddress(address, chainInfo?.ss58Format) ?? "-"),
    len,
  );

  const handleClick = () => {
    dispatch(addressChanged(address));
    dispatch(pageChanged(`validator/${address}`));
    navigate(`/validator/${address}`);
  };

  return (
    <Box
      component="span"
      onClick={isMetanode ? handleClick : undefined}
      sx={
        isMetanode
          ? { cursor: "pointer", "&:hover": { textDecoration: "underline" } }
          : undefined
      }
    >
      {name}
    </Box>
  );
}

const renderTooltip = (slot, total, theme, isCurrent) => (
  <Box>
    <Typography component="div" variant="caption" color="inherit">
      <b>{isCurrent ? `Current Slot ${slot.ix}` :
        (slot.is_short ? `Shorter Slot ${slot.ix}` : `Slot ${slot.ix}`)}</b>
    </Typography>
    <Typography
      component="div"
      variant="caption"
      color="inherit"
      paragraph
    >
      owned by{" "}
      <OwnerName
        address={slot.address}
        chainKey={slot.chain_key}
        session={slot.session}
      />
    </Typography>
    <Divider sx={{ my: 1 }} />
    <Typography component="div" variant="caption" color="inherit">
      <b>
        {slot.is_short ? `${slot.ab.length.format()} blocks authored` :
          `${slot.ab.length.format()} of ${total} blocks authored`}
      </b>
    </Typography>
    {slot.ab.length > 0 ? (
      <Typography component="div" variant="caption" color="inherit">
        {`#${slot.ab[0]} to #${slot.ab[slot.ab.length - 1]}`}
      </Typography>
    ) : null}
    {!isCurrent &&
    !(slot.is_short && slot.ab.length > 0) &&
    slot.ab.length < total ? (
      <Typography component="div" variant="caption" color="inherit">
        <span
          style={{
            marginRight: "8px",
            color: theme.palette.semantics.red,
          }}
        >
          ●
        </span>
        {(total - slot.ab.length).format()} blocks missed
      </Typography>
    ) : null}
  </Box>
);

export default function CollationSlotsLaneHeader({ chainKey, numberSlots = 16, hideTitle = false, hideCurrentLabel = false }) {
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
    full: theme.palette.neutrals[200],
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
        <Tooltip
          key={ix}
          arrow
          componentsProps={{
            tooltip: {
              sx: {
                bgcolor: "#fff",
                color: "inherit",
                p: 2,
                m: 0,
                borderRadius: 1,
                boxShadow:
                  "rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px",
              },
            },
            arrow: { sx: { color: "#fff" } },
          }}
          title={renderTooltip(slot, total, theme, slot.ix === openIx)}
        >
          {cell}
        </Tooltip>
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
