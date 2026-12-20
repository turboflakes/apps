import * as React from "react";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "./Tooltip";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTheme } from "@mui/material/styles";

const SIZES = { sm: 80, md: 96 };

export default function CollatorMetricBox({
  caption,
  value,
  subtitle,
  children,
  info,
  // height of the box: sm (80) or md (96)
  size = "sm",
}) {
  const theme = useTheme();
  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        position: "relative",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height: SIZES[size] ?? SIZES.sm,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          px: 1,
          width: "100%",
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
        }}
      >
        <Typography variant="caption" noWrap>
          {caption}
        </Typography>
        <Typography
          variant={size === "md" ? "h5" : "h6"}
          noWrap
          sx={{ width: "fit-content", maxWidth: "100%" }}
        >
          {value}
        </Typography>
        {children ?? (
          <Typography
            variant="subtitle2"
            noWrap
            title={typeof subtitle === "string" ? subtitle : undefined}
            sx={{ lineHeight: 0.875, minHeight: "0.875em" }}
          >
            {subtitle}
          </Typography>
        )}
      </Box>
      {/* top right corner of the box */}
      {info ? (
        <Box sx={{ position: "absolute", top: 16, right: 16, display: "flex" }}>
          <Tooltip
            disableFocusListener
            placement="bottom"
            componentsProps={{ tooltip: { sx: { maxWidth: 480 } } }}
            title={
              <Box sx={{ p: 1 }}>
                <Typography variant="caption">{info}</Typography>
              </Box>
            }
          >
            <InfoOutlinedIcon
              fontSize="small"
              sx={{ color: theme.palette.action.active }}
            />
          </Tooltip>
        </Box>
      ) : null}
    </Paper>
  );
}
