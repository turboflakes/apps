import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable } from "../constants";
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

export default function OverviewNavTabs({
  tab,
  isProfile = false,
  profileLabel = "Val. Profile",
}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const selectedChain = useSelector(selectChain);
  const chainKey = useSelector(selectChainKey);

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

  return (
    <Tabs
      textColor="inherit"
      value={tab}
      onChange={handleChange}
      aria-label="Overview"
    >
      {isProfile ? (
        <Tab
          label={profileLabel}
          value={PROFILE_TAB}
          disableRipple
          disableFocusRipple
        />
      ) : null}
      <Tab
        label="Insights"
        value={0}
        {...a11yProps(0)}
        disableRipple
        disableFocusRipple
      />
      {isCollationAvailable(selectedChain) ? (
        <Tab
          label="Collators"
          value={1}
          {...a11yProps(1)}
          disableRipple
          disableFocusRipple
        />
      ) : null}
      <Tab
        label="Parachains"
        value={2}
        {...a11yProps(2)}
        disableRipple
        disableFocusRipple
      />
      <Tab
        label="Val. Groups"
        value={3}
        {...a11yProps(3)}
        disableRipple
        disableFocusRipple
      />
      <Tab
        label="Val. Waiting"
        value={4}
        {...a11yProps(4)}
        disableRipple
        disableFocusRipple
      />

      {selectedChain === "polkadot" ? (
        <Tab
          label="Predictions"
          value={5}
          {...a11yProps(5)}
          disableRipple
          disableFocusRipple
        />
      ) : null}
    </Tabs>
  );
}
