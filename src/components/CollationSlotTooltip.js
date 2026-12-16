import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import {
  selectCollatorByChainAndAddress,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChainInfo, addressChanged } from "../features/chain/chainSlice";
import { pageChanged, chainKeyChanged } from "../features/layout/layoutSlice";
import { selectCollatorIdentityByAddress } from "../features/api/collatorProfilesSlice";
import { nameDisplayMiddle } from "../util/display";
import { chainAddress } from "../util/crypto";

export function OwnerName({ address, chainKey, len = 16 }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const chainInfo = useSelector(selectChainInfo);
  const identity = useSelector((state) =>
    selectCollatorIdentityByAddress(state, address),
  );
  const isMetanode = useSelector(
    (state) =>
      selectCollatorByChainAndAddress(state, chainKey, address)?.kind === "v",
  );
  const paraId = useSelector(
    (state) => selectCollatorsSummaryLatest(state, chainKey)?.para_id,
  );
  const name = nameDisplayMiddle(
    identity ?? chainAddress(address, chainInfo?.ss58Format) ?? "-",
    len,
  );

  // metanodes go to the validator page, the other collators to the collator one
  const handleClick = () => {
    dispatch(addressChanged(address));
    if (isMetanode) {
      dispatch(pageChanged(`validator/${address}`));
      navigate(`/validator/${address}${paraId ? `?para=${paraId}` : ""}`);
    } else {
      dispatch(chainKeyChanged(chainKey));
      dispatch(pageChanged(`collator/${address}`));
      navigate(`/collator/${address}${paraId ? `?para=${paraId}` : ""}`);
    }
  };

  return (
    <Box
      component="span"
      onClick={handleClick}
      sx={{ cursor: "pointer", "&:hover": { textDecoration: "underline" } }}
    >
      {name}
    </Box>
  );
}

const renderTooltip = (slot, total, theme, isCurrent) => (
  <Box>
    <Typography component="div" variant="caption" color="inherit">
      <b>
        {isCurrent
          ? `Current slot ${slot.ix}`
          : slot.is_short
            ? `Shorter Slot ${slot.ix}`
            : `Slot ${slot.ix}`}
      </b>
    </Typography>
    <Typography component="div" variant="caption" color="inherit" paragraph>
      owned by{" "}
      <OwnerName
        address={slot.address}
        chainKey={slot.chain_key}
        session={slot.session}
      />
    </Typography>
    <Typography component="div" variant="caption" color="inherit">
      <b>
        {slot.is_short
          ? `${slot.ab.length.format()} blocks authored`
          : `${slot.ab.length.format()} of ${total} blocks authored`}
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

export default function CollationSlotTooltip({
  slot,
  total,
  isCurrent,
  children,
  ...props
}) {
  const theme = useTheme();
  return (
    <Tooltip
      {...props}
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
      title={renderTooltip(slot, total, theme, isCurrent)}
    >
      {children}
    </Tooltip>
  );
}
