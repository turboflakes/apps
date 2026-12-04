import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinkIcon from "@mui/icons-material/Link";
import Typography from "@mui/material/Typography";
import isUndefined from "lodash/isUndefined";
import Grid from "@mui/material/Grid";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Identicon from "@polkadot/react-identicon";
import CollationSlotsLane from "./CollationSlotsLane";
import CollationSlotTooltip from "./CollationSlotTooltip";
import { selectSlotCurrentByChain } from "../features/api/slotsSlice";
import {
  selectValProfileByAddress,
  useGetValidatorProfileByAddressQuery,
} from "../features/api/valProfilesSlice";
import {
  selectCollatorByChainSessionAndAddress,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import {
  addressChanged,
  selectChain,
  selectChainInfo,
} from "../features/chain/chainSlice";
import {
  pageChanged,
  chainKeyChanged,
  collationHiddenChanged,
} from "../features/layout/layoutSlice";
import {
  isCollationAvailable,
  getCollationChainName,
  getCollationBlocksPerSlot,
} from "../constants";
import { stashDisplay, nameDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";

const CHAIN_KEYS = ["ah", "pp", "bu"];

function NowAuthoring({ chainKey }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const selectedChain = useSelector(selectChain);
  const chainInfo = useSelector(selectChainInfo);
  const total = getCollationBlocksPerSlot(selectedChain, chainKey);
  const slot = useSelector((state) =>
    selectSlotCurrentByChain(state, chainKey),
  );
  useGetValidatorProfileByAddressQuery(slot?.address, {
    skip: isUndefined(slot),
  });
  const profile = useSelector((state) =>
    selectValProfileByAddress(state, slot?.address),
  );
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  const collator = useSelector((state) =>
    selectCollatorByChainSessionAndAddress(
      state,
      chainKey,
      slot?.session,
      slot?.address,
    ),
  );

  if (isUndefined(slot)) {
    return null;
  }

  const address = chainAddress(slot.address, chainInfo?.ss58Format);
  const grade = gradeByRatios(
    undefined,
    undefined,
    calculateMCR(collator?.eb, collator?.pb),
  );

  const isMetanode = collator?.kind === "v";

  const handleClick = () => {
    dispatch(addressChanged(slot.address));
    dispatch(chainKeyChanged(chainKey));
    dispatch(pageChanged(`validator/${slot.address}`));
    const query = summary?.para_id ? `?para=${summary.para_id}` : "";
    navigate(`/validator/${slot.address}${query}`);
  };

  return (
    <ListItemButton
      dense
      disableRipple
      onClick={isMetanode ? handleClick : undefined}
      sx={{
        cursor: isMetanode ? "pointer" : "default",
      }}
    >
      <ListItemIcon
        sx={{ minWidth: 0, mr: 1, display: "flex", alignItems: "center" }}
      >
        <span
          style={{
            width: "4px",
            height: "4px",
            marginLeft: "-4px",
            marginRight: "8px",
            borderRadius: "50%",
            backgroundColor: theme.palette.grade[grade],
            display: "inline-block",
          }}
        ></span>
        <Identicon value={address} size={24} theme={"polkadot"} />
      </ListItemIcon>
      <ListItemText
        sx={{ whiteSpace: "nowrap" }}
        primary={nameDisplay(
          profile?.identity ? profile._identity : stashDisplay(address, 4),
          24,
        )}
      />
      <CollationSlotTooltip
        slot={slot}
        total={total}
        isCurrent
        disableFocusListener
        placement="top-end"
      >
        <ListItemText
          align="right"
          sx={{ whiteSpace: "nowrap" }}
          primary={
            slot.is_short ? `${slot.ab.length}` : `${slot.ab.length}/${total}`
          }
        />
      </CollationSlotTooltip>
    </ListItemButton>
  );
}

function ChainLane({ chainKey }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedChain = useSelector(selectChain);
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );

  const handleClick = () => {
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

  return (
    <Grid container spacing={2} alignItems="center">
      <Grid item xs={8}>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Button
            variant="text"
            color="inherit"
            onClick={handleClick}
            disableRipple
            sx={{
              width: 144,
              flexShrink: 0,
              justifyContent: "flex-start",
              whiteSpace: "nowrap",
            }}
            startIcon={<LinkIcon />}
          >
            {getCollationChainName(selectedChain, chainKey)}
          </Button>
          <CollationSlotsLane
            chainKey={chainKey}
            numberSlots={64}
            hideTitle={true}
            hideCurrentLabel={true}
          />
        </Box>
      </Grid>
      <Grid item xs={4}>
        <NowAuthoring chainKey={chainKey} />
      </Grid>
    </Grid>
  );
}

export default function CollationChainsSlotsLane() {
  const selectedChain = useSelector(selectChain);

  if (!isCollationAvailable(selectedChain)) {
    return null;
  }

  return (
    <Box>
      <Grid container spacing={2}>
        <Grid item xs={8}>
          <Box sx={{ mr: 2, display: "flex", justifyContent: "flex-end" }}>
            <Typography variant="caption">latest slot by chain ⤵</Typography>
          </Box>
        </Grid>
        <Grid item xs={4}>
          <Box sx={{ mx: 2, display: "flex", justifyContent: "flex-end" }}>
            <Typography variant="caption">current slot owner</Typography>
          </Box>
        </Grid>
      </Grid>
      {CHAIN_KEYS.map((chainKey) => (
        <ChainLane key={chainKey} chainKey={chainKey} />
      ))}
    </Box>
  );
}
