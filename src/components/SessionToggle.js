import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import {
  selectPerRelaySession,
  perRelaySessionChanged,
} from "../features/layout/layoutSlice";

const buttonSx = {
  px: 2,
  border: 0,
  "&.Mui-selected": { borderRadius: 16 },
  "&.MuiToggleButtonGroup-grouped:not(:first-of-type)": { borderRadius: 16 },
  "&.MuiToggleButtonGroup-grouped:not(:last-of-type)": { borderRadius: 16 },
};

export default function SessionToggle() {
  const dispatch = useDispatch();
  const perRelaySession = useSelector(selectPerRelaySession);

  const handleChange = (event, value) => {
    if (value !== null) {
      dispatch(perRelaySessionChanged(value));
    }
  };

  return (
    <ToggleButtonGroup
      value={perRelaySession}
      size="small"
      exclusive
      onChange={handleChange}
      sx={{ display: "flex", alignItems: "center" }}
    >
      <ToggleButton
        value={true}
        aria-label="Per relay session"
        disableRipple
        disableFocusRipple
        sx={{ ...buttonSx, mr: 1 }}
      >
        Per Relay session
      </ToggleButton>
      <ToggleButton
        value={false}
        aria-label="Per chain session"
        disableRipple
        disableFocusRipple
        sx={buttonSx}
      >
        Per Chain session
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
