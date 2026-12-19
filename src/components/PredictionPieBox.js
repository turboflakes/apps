import * as React from "react";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Skeleton from "@mui/material/Skeleton";
import { PieChart, Pie, Tooltip, Cell } from "recharts";

// `slices` is a list of `{ name, value, color, display }`, where `display` is the
// formatted value presented in the tooltip. The percentage of the first slice is
// presented in the center of the pie.
const renderTooltip = (props) => {
  const { active, payload } = props;
  if (active && payload && payload.length) {
    const data = payload[0] && payload[0].payload;
    return (
      <Box
        sx={{
          bgcolor: "#fff",
          p: 2,
          m: 0,
          borderRadius: 1,
          boxShadow:
            "rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px",
          minWidth: "176px",
        }}
      >
        <Typography component="div" variant="caption" color="inherit">
          <span style={{ marginRight: "8px", color: data.fill }}>●</span>
          {data.payload.name}: <b>{data.payload.display}</b> (
          {Math.round((data.payload.value / data.payload.total) * 100)}%)
        </Typography>
      </Box>
    );
  }
  return null;
};

export default function PredictionPieBox({
  label,
  value,
  subtitle,
  slices,
  isLoading,
}) {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down("xxl"));
  const height = isCompact ? 80 : 96;
  const pieSize = isCompact ? 48 : 64;

  if (isLoading) {
    return (
      <Skeleton
        variant="rounded"
        sx={{
          width: "100%",
          height,
          borderRadius: 3,
          boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
          bgcolor: "white",
        }}
      />
    );
  }

  const total = slices.map((s) => s.value).reduce((a, b) => a + b, 0);
  const pieData = slices.map((s) => ({ ...s, total }));

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ px: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Typography variant="caption" noWrap>
          {label}
        </Typography>
        <Typography variant={isCompact ? "h6" : "h5"} noWrap>
          {value}
        </Typography>
        <Typography
          variant="subtitle2"
          noWrap
          title={subtitle}
          sx={isCompact ? { lineHeight: 0.875 } : undefined}
        >
          {subtitle}
        </Typography>
      </Box>
      <Box sx={{ px: 1, flexShrink: 0, display: "flex", justifyContent: "flex-end" }}>
        <PieChart width={pieSize} height={pieSize}>
          <Pie
            isAnimationActive={false}
            dataKey="value"
            data={pieData}
            cx="50%"
            cy="50%"
            outerRadius={pieSize / 2}
            innerRadius={pieSize * 0.3125}
            startAngle={90}
            endAngle={-360}
            labelLine={false}
          >
            {pieData.map((entry) => (
              <Cell
                key={entry.name}
                fill={entry.color}
                stroke={theme.palette.background.paper}
                strokeWidth={1}
              />
            ))}
          </Pie>
          {total > 0 ? (
            <text
              x="50%"
              y="50%"
              fill={theme.palette.grey[800]}
              style={{
                fontFamily: theme.typography.caption.fontFamily,
                fontSize: theme.typography.caption.fontSize,
                fontWeight: "bold",
              }}
              textAnchor="middle"
              dominantBaseline="central"
            >
              {`${Math.round((pieData[0].value / total) * 100)}%`}
            </text>
          ) : null}
          <Tooltip
            cursor={{ fill: "transparent" }}
            wrapperStyle={{ zIndex: 100 }}
            content={renderTooltip}
          />
        </PieChart>
      </Box>
    </Paper>
  );
}
