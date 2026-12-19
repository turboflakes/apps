import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";
import { useSelector, useDispatch } from "react-redux";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable } from "../constants";
import { initialsDisplay } from "../util/display";
import {
  pageChanged,
  chainKeyChanged,
  selectChainKey,
} from "../features/layout/layoutSlice";

function a11yProps(index) {
  return {
    id: `tab-${index}`,
    "aria-controls": `tabpanel-${index}`,
  };
}

// NOTE: the position of each page is the index of its tab
const tabPages = [
  "insights",
  "collators",
  "parachains",
  "val-groups",
  "val-waiting",
  "staking-prediction",
];

const PROFILE_TAB = 6;
const BUTTON_SIZE = 40;

export default function OverviewNavTabs({
  tab,
  isProfile = false,
  profileLabel = "Val. Profile",
}) {
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const selectedChain = useSelector(selectChain);
  const chainKey = useSelector(selectChainKey);
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));

  const handleChange = (event, newValue) => {
    if (newValue === PROFILE_TAB) {
      return;
    }
    if (tabPages[newValue] === "collators" && chainKey === "rc") {
      dispatch(chainKeyChanged("ah"));
    }
    dispatch(pageChanged(tabPages[newValue]));
    navigate(`/${tabPages[newValue]}`);
  };

  const tabProps = (label, value) => ({
    label: isBelowMd ? initialsDisplay(label) : label,
    title: label,
    value,
    disableRipple: true,
    disableFocusRipple: true,
    ...(isBelowMd && {
      sx: {
        mx: 0.5,
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        minWidth: 0,
        minHeight: 0,
        p: 0,
        borderRadius: "50%",
        bgcolor:
          tab === value ? theme.palette.grey[900] : theme.palette.grey[100],
        color:
          tab === value
            ? theme.palette.common.white
            : theme.palette.text.primary,
        "&.Mui-selected": { color: theme.palette.common.white },
      },
    }),
  });

  return (
    <Tabs
      textColor="inherit"
      value={tab}
      onChange={handleChange}
      aria-label="Overview"
      TabIndicatorProps={isBelowMd ? { sx: { display: "none" } } : undefined}
    >
      {isProfile ? <Tab {...tabProps(profileLabel, PROFILE_TAB)} /> : null}
      <Tab {...tabProps("Insights", 0)} {...a11yProps(0)} />
      {isCollationAvailable(selectedChain) ? (
        <Tab {...tabProps("Collators", 1)} {...a11yProps(1)} />
      ) : null}
      <Tab {...tabProps("Parachains", 2)} {...a11yProps(2)} />
      <Tab {...tabProps("Val. Groups", 3)} {...a11yProps(3)} />
      <Tab {...tabProps("Val. Waiting", 4)} {...a11yProps(4)} />

      {selectedChain === "polkadot" ? (
        <Tab {...tabProps("Predictions", 5)} {...a11yProps(5)} />
      ) : null}
    </Tabs>
  );
}
