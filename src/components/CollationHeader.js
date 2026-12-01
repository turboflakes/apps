import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  useGetCollatorsQuery,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import {
  selectIsHistoryMode,
  pageChanged,
  chainKeyChanged,
  collationHiddenChanged,
} from "../features/layout/layoutSlice";
import { isCollationAvailable } from "../constants";
import SessionBoxHeader from "./SessionBoxHeader";
import FinalizedBlockBoxHeader from "./FinalizedBlockBoxHeader";
import FinalityLagBoxHeader from "./FinalityLagBoxHeader";
import AvgBlockTimeBoxHeader from "./AvgBlockTimeBoxHeader";
import CollationSlotsLaneHeader from "./CollationSlotsLaneHeader";

export default function CollationHeader({ chainKey, name, isCollatorsTab }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedChain = useSelector(selectChain);
  const isReady = isCollationAvailable(selectedChain);

  const isHistoryMode = useSelector(selectIsHistoryMode);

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

  // the lane is shorter (fewer slots) when there are fewer boxes to its right
  const isLaneFullWidth = !(isCollatorsTab && !isHistoryMode);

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
  const lane = isLaneFullWidth ? (
    <CollationSlotsLaneHeader chainKey={chainKey} numberSlots={48} hideTitle={true} />
  ) : (
    <CollationSlotsLaneHeader chainKey={chainKey} numberSlots={128} hideTitle={true} />
  );
  const boxes = (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      {isCollatorsTab ? <SessionBoxHeader chain_key={chainKey} /> : null}
      <FinalizedBlockBoxHeader chain_key={chainKey} />
      <FinalityLagBoxHeader chain_key={chainKey} />
      {isCollatorsTab ? <AvgBlockTimeBoxHeader chain_key={chainKey} /> : null}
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
