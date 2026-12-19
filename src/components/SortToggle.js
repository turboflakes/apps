import * as React from "react";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowDownWideShort,
  faArrowUpWideShort,
} from "@fortawesome/free-solid-svg-icons";
import { initialsDisplay } from "../util/display";

export default function SortToggle({ options, value, orderBy, onChange }) {
  const theme = useTheme();
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));

  return (
    <ToggleButtonGroup
      value={value}
      size="small"
      exclusive
      onChange={onChange}
      sx={{
        display: "flex",
        alignItems: "center",
        minWidth: 0,
      }}
    >
      {options.map(({ value: optionValue, label }, i) => (
        <ToggleButton
          key={optionValue}
          value={optionValue}
          aria-label={`Sort by ${label}`}
          title={`Sort by ${label}`}
          disableRipple
          disableFocusRipple
          sx={{
            px: 2,
            minWidth: 0,
            mr: i < options.length - 1 ? 1 : 0,
            border: 0,
            "&.Mui-selected": { borderRadius: 16 },
            // rounded on the sides that do not touch another button
            [i === 0
              ? "&.MuiToggleButtonGroup-grouped:not(:last-of-type)"
              : "&.MuiToggleButtonGroup-grouped:not(:first-of-type)"]: {
              borderRadius: 16,
            },
          }}
        >
          <Box
            sx={{
              mr: isBelowMd ? 0.5 : 1,
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {isBelowMd ? initialsDisplay(label) : `Sort by ${label}`}
          </Box>
          <FontAwesomeIcon
            icon={orderBy ? faArrowDownWideShort : faArrowUpWideShort}
            style={{ flexShrink: 0 }}
          />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
