import * as React from "react";
import { useLocation, useMatch, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import Breadcrumbs from "@mui/material/Breadcrumbs";
import Typography from "@mui/material/Typography";
import DashboardIcon from "@mui/icons-material/Dashboard";
import { isValidAddress, addressSS58 } from "../util/crypto";
import { stashDisplay } from "../util/display";
import { pageChanged } from "../features/layout/layoutSlice";
import { selectValProfileByAddress } from "../features/api/valProfilesSlice";

const PAGE_LABELS = {
  insights: "INSIGHTS",
  collators: "COLLATORS",
  parachains: "PARACHAINS",
  "val-groups": "VAL. GROUPS",
  "val-waiting": "VAL. WAITING",
  "staking-prediction": "PREDICTIONS",
  pools: "NOMINATION POOLS",
};

export default function PageBreadcrumbs() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const match = useMatch("/validator/:stash");
  const stash = match?.params?.stash;
  const address = isValidAddress(stash) ? addressSS58(stash) : undefined;
  const valProfile = useSelector((state) =>
    selectValProfileByAddress(state, address),
  );
  const currentPageLabel = PAGE_LABELS[pathname.replace("/", "")];

  // not shown in the dashboard
  if (pathname === "/dashboard") {
    return null;
  }

  return (
    <Breadcrumbs aria-label="breadcrumb">
      <DashboardIcon
        aria-label="dashboard"
        onClick={() => {
          dispatch(pageChanged("dashboard"));
          navigate("/dashboard");
        }}
        sx={{
          display: "block",
          fontSize: 16,
          color: theme.palette.neutrals[200],
          cursor: "pointer",
        }}
      />
      {match ? (
        <Typography variant="caption" color={theme.palette.neutrals[200]}>
          VAL. PROFILE
        </Typography>
      ) : null}
      {match ? (
        <Typography variant="caption" color={theme.palette.neutrals[300]}>
          {valProfile?.identity ? valProfile._identity : stashDisplay(stash, 6)}
        </Typography>
      ) : currentPageLabel ? (
        <Typography variant="caption" color={theme.palette.neutrals[300]}>
          {currentPageLabel}
        </Typography>
      ) : null}
    </Breadcrumbs>
  );
}
