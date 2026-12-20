import * as React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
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
import { selectCollatorIdentityByAddress } from "../features/api/collatorProfilesSlice";
import {
  selectCollatorByChainSessionAndAddress,
  selectCollatorsSummaryLatest,
  selectIsCollationRelay,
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
  getCollationChainKeys,
} from "../constants";
import { stashDisplay, nameDisplay, initialsDisplay } from "../util/display";
import { chainAddress } from "../util/crypto";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";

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
  const identity = useSelector((state) =>
    selectCollatorIdentityByAddress(state, slot?.address),
  );
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  // the collators of a relay session network are by relay session, and the
  // session of the slot is of the system chain
  const isRelay = useSelector(selectIsCollationRelay);
  const collator = useSelector((state) =>
    selectCollatorByChainSessionAndAddress(
      state,
      chainKey,
      isRelay ? summary?.session : slot?.session,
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

  // metanodes go to the validator page, the other collators to the collator one
  const handleClick = () => {
    dispatch(addressChanged(slot.address));
    dispatch(chainKeyChanged(chainKey));
    const query = summary?.para_id ? `?para=${summary.para_id}` : "";
    if (isMetanode) {
      dispatch(pageChanged(`validator/${slot.address}`));
      navigate(`/validator/${slot.address}${query}`);
    } else {
      dispatch(pageChanged(`collator/${slot.address}`));
      navigate(`/collator/${slot.address}${query}`);
    }
  };

  return (
    <ListItemButton
      dense
      disableRipple
      onClick={handleClick}
      sx={{ cursor: "pointer" }}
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
          identity ?? stashDisplay(address, 4),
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
  const theme = useTheme();
  const isBelowSm = useMediaQuery(theme.breakpoints.down("sm"));
  const isBelowLg = useMediaQuery(theme.breakpoints.down("lg"));
  const numberSlots = isBelowLg ? (isBelowSm ? 32 : 64) : 92;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedChain = useSelector(selectChain);
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );

  const chainName = getCollationChainName(selectedChain, chainKey);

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
      <Grid item xs={12} lg={9}>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Button
            variant="text"
            color="inherit"
            onClick={handleClick}
            disableRipple
            title={chainName}
            sx={
              isBelowSm
                ? {
                    width: 40,
                    minWidth: 40,
                    height: 40,
                    p: 0,
                    mr: 1,
                    flexShrink: 0,
                    borderRadius: "50%",
                  }
                : {
                    width: 144,
                    flexShrink: 0,
                    justifyContent: "flex-start",
                    whiteSpace: "nowrap",
                  }
            }
            startIcon={isBelowSm ? null : <LinkIcon />}
          >
            {isBelowSm ? initialsDisplay(chainName) : chainName}
          </Button>
          <CollationSlotsLane
            chainKey={chainKey}
            numberSlots={numberSlots}
            hideTitle={false}
            showLabelOnHover={isBelowLg ? false : true}
          />
        </Box>
      </Grid>
      <Grid item lg={3} sx={{ display: { xs: "none", lg: "block" } }}>
        <NowAuthoring chainKey={chainKey} />
      </Grid>
    </Grid>
  );
}

export default function CollationChainsSlotsLane() {
  const theme = useTheme();
  const isBelowLg = useMediaQuery(theme.breakpoints.down("lg"));
  const selectedChain = useSelector(selectChain);

  if (!isCollationAvailable(selectedChain)) {
    return null;
  }

  return (
    <Box>
      {!isBelowLg && (<Grid container spacing={2} justifyContent="flex-end">
        <Grid item xs={4}>
          <Box sx={{ mx: 2, display: "flex", justifyContent: "flex-end" }}>
            <Typography variant="caption">current slot owner</Typography>
          </Box>
        </Grid>
      </Grid>)}
      {getCollationChainKeys(selectedChain).map((chainKey) => (
        <ChainLane key={chainKey} chainKey={chainKey} />
      ))}
    </Box>
  );
}
