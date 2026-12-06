import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import {
  selectMaxHistoryEras,
  maxHistoryErasChanged,
} from "../features/layout/layoutSlice";

const OPTIONS = [32, 16, 8, 4];

export default function HistoryErasToggle() {
  const dispatch = useDispatch();
  const maxHistoryEras = useSelector(selectMaxHistoryEras);

  const handleChange = (event, value) => {
    if (value !== null) {
      dispatch(maxHistoryErasChanged(value));
    }
  };

  return (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      <ToggleButtonGroup
        value={maxHistoryEras}
        size="small"
        exclusive
        onChange={handleChange}
        aria-label="history eras"
        sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
      >
        {OPTIONS.map((o) => (
          <ToggleButton
            key={o}
            value={o}
            aria-label={`${o} eras`}
            disableRipple
            disableFocusRipple
          >
            {`${o} eras`}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}
