import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  useGetCollatorsQuery,
  selectCollatorsSummaryLatest,
  selectIsCollationRelay,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import {
  pageChanged,
  chainKeyChanged,
  collationHiddenChanged,
} from "../features/layout/layoutSlice";
import {
  isCollationAvailable,
  getCollationChainKeys,
  getCollationMaximumSlotsNumber,
} from "../constants";
import SessionBoxHeader from "./SessionBoxHeader";
import FinalizedBlockBoxHeader from "./FinalizedBlockBoxHeader";
import FinalityLagBoxHeader from "./FinalityLagBoxHeader";
import AvgBlockTimeBoxHeader from "./AvgBlockTimeBoxHeader";
import CollationSlotsLane from "./CollationSlotsLane";

export default function CollationHeader({ chainKey, name, isCollatorsTab }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedChain = useSelector(selectChain);
  const isReady = isCollationAvailable(selectedChain);
  const isRelay = useSelector(selectIsCollationRelay);
  const isBelowXxl = useMediaQuery(theme.breakpoints.down("xxl"));
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));
  const isBelowLg = useMediaQuery(theme.breakpoints.down("lg"));
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));

  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );

  useGetCollatorsQuery(
    { chain_key: chainKey, kind_counter: true, stats: true },
    { skip: !isReady },
  );

  if (!isReady) {
    return null;
  }

  const handleOnClick = () => {
    dispatch(chainKeyChanged(chainKey));
    dispatch(collationHiddenChanged(false));
    dispatch(pageChanged("collators"));
    const params = new URLSearchParams(searchParams);
    if (summary?.para_id) {
      params.set("para", summary.para_id);
    }
    const query = params.toString();
    navigate(query ? `/collators?${query}` : "/collators");
  };

  const title = (
    <Typography
      ml={2}
      variant="h6"
      onClick={isCollatorsTab ? undefined : handleOnClick}
      sx={{
        alignSelf: "flex-start",
        ...(isCollatorsTab
          ? {}
          : { cursor: "pointer", "&:hover": { textDecoration: "underline" } }),
      }}
    >
      {name}
    </Typography>
  );
  const maximumSlots = getCollationMaximumSlotsNumber(selectedChain);
  const numberSlots = isCollatorsTab
    ? (isBelowXl ? (isBelowLg ? (isBelowMd ? 32: 64) : 96) : maximumSlots)
    : Math.min(
        maximumSlots,
        Math.floor(
          (isBelowXxl ? 96 : 144) / getCollationChainKeys(selectedChain).length,
        ),
    );

  const lane = (
    <CollationSlotsLane
      chainKey={chainKey}
      numberSlots={numberSlots}
      hideTitle={false}
    />
  );
  const boxes = (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      {isCollatorsTab && !isBelowXxl ? (
        <SessionBoxHeader chain_key={isRelay ? "rc" : chainKey} />
      ) : null}
      {!isBelowLg || (isCollatorsTab && !isBelowMd) ? (
        <FinalizedBlockBoxHeader chain_key={chainKey} />
      ) : null}
      {!isBelowXxl ? <FinalityLagBoxHeader chain_key={chainKey} /> : null}
      {isCollatorsTab && !isBelowXxl ? (
        <AvgBlockTimeBoxHeader chain_key={chainKey} />
      ) : null}
    </Box>
  );

  // the slots lane is below the name, in the same row of the boxes
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) auto",
        alignItems: "center",
        width: "100%",
        mb: 0,
      }}
    >
      <Box sx={{ gridColumn: 1, gridRow: 1, display: "flex" }}>{title}</Box>
      <Box sx={{ gridColumn: 1, gridRow: 2, minWidth: 0, display: "flex" }}>
        {lane}
      </Box>
      <Box sx={{ gridColumn: 2, gridRow: 2 }}>{boxes}</Box>
    </Box>
  );
}
