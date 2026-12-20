import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import {
  selectMaxHistoryEras,
  maxHistoryErasChanged,
} from "../features/layout/layoutSlice";

const OPTIONS = [32, 16, 8, 4];

export default function HistoryErasToggle() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const maxHistoryEras = useSelector(selectMaxHistoryEras);
  const isBelowLg = useMediaQuery(theme.breakpoints.down("lg"));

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
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.5,
          ...(isBelowLg && {
            "&&& .MuiToggleButton-root": {
              width: 40,
              height: 40,
              minWidth: 0,
              p: 0,
              m: 0,
              border: 0,
              borderRadius: "50%",
            },
          }),
        }}
      >
        {OPTIONS.map((o) => (
          <ToggleButton
            key={o}
            value={o}
            aria-label={isBelowLg ? `${o}` : `${o} eras`}
            disableRipple
            disableFocusRipple
          >
            {isBelowLg ? `${o}` : `${o} eras`}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}
