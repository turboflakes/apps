import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import isUndefined from "lodash/isUndefined";
import { useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { modeChanged, selectIsLiveMode } from "../features/layout/layoutSlice";
import {
  selectSessionCurrent,
  sessionHistoryChanged,
} from "../features/api/sessionsSlice";

function LiveDot({ active }) {
  return (
    <Box
      component="span"
      sx={{
        width: 8,
        height: 8,
        mr: 1,
        borderRadius: "50%",
        bgcolor: (theme) =>
          active ? theme.palette.semantics.green : theme.palette.grey[300],
        animation: active ? "pulse 1s infinite ease-in-out" : "none",
      }}
    />
  );
}

export default function LiveHistoryToggle() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const isLiveMode = useSelector(selectIsLiveMode);
  const currentSession = useSelector(selectSessionCurrent);

  const handleChange = (event, value) => {
    if (value === null) {
      return;
    }
    if (value === "live") {
      dispatch(modeChanged("Live"));
    } else {
      dispatch(modeChanged("History"));
      dispatch(sessionHistoryChanged(currentSession - 1));
    }
    searchParams.set("mode", value);
    setSearchParams(searchParams);
  };

  const transition = "250ms cubic-bezier(0.4, 0, 0.2, 1)";

  const selectedBg = isLiveMode
    ? theme.palette.grey[100]
    : theme.palette.grey[700];
  const selectedColor = isLiveMode
    ? theme.palette.text.primary
    : theme.palette.primary.contrastText;

  return (
    <Box
      sx={{
        position: "relative",
        ml: 0.5,
        p: `2px`,
        borderRadius: "30px",
        bgcolor: theme.palette.grey[50],
        transition: `background-color ${transition}`,
        "&:has(.MuiToggleButton-root:not(.Mui-selected):hover)": {
          bgcolor: theme.palette.grey[100],
          ...(isLiveMode && {
            "& > [aria-hidden]": { bgcolor: theme.palette.grey[200] },
          }),
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          top: 2,
          bottom: 2,
          left: 2,
          width: 84,
          borderRadius: "30px",
          bgcolor: selectedBg,
          transform: `translateX(${isLiveMode ? 0 : 84}px)`,
          transition: `transform ${transition}, background-color ${transition}`,
          "@media (prefers-reduced-motion: reduce)": { transition: "none" },
        }}
      />
      <ToggleButtonGroup
        value={isLiveMode ? "live" : "history"}
        size="small"
        exclusive
        disabled={isUndefined(currentSession)}
        onChange={handleChange}
        aria-label="mode"
        sx={{
          display: "flex",
          alignItems: "center",
          position: "relative",
          "& .MuiToggleButton-root": {
            width: 84,
            py: "6px",
            transition: `color ${transition}`,
          },
          "& .MuiToggleButton-root:not(.Mui-selected):hover": {
            bgcolor: "transparent",
          },
          "& .MuiToggleButton-root.Mui-selected, & .MuiToggleButton-root.Mui-selected:hover":
            {
              bgcolor: "transparent",
              color: selectedColor,
            },
        }}
      >
        <ToggleButton value="live" disableRipple disableFocusRipple>
          <LiveDot active={isLiveMode} />
          Live
        </ToggleButton>
        <ToggleButton value="history" disableRipple disableFocusRipple>
          History
        </ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
}
