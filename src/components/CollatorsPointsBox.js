import * as React from "react";
import { useSelector } from "react-redux";
import { useTheme, alpha } from "@mui/material/styles";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import IconButton from "@mui/material/IconButton";
import PieChartIcon from "@mui/icons-material/PieChart";
import ListIcon from "@mui/icons-material/List";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import { PieChart, Pie, Tooltip, Cell } from "recharts";
import { selectChainCollators } from "../features/api/collatorsSlice";

const MAX_BUCKETS = 5;

// Groups the points of the collators in equal width buckets
const toBuckets = (values) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const count = Math.min(MAX_BUCKETS, new Set(values).size);
  const width = Math.max(Math.ceil((max - min + 1) / count), 1);
  return Array.from({ length: count }, (_, i) => {
    const from = min + i * width;
    const to = from + width - 1;
    const quantity = values.filter((v) => v >= from && v <= to).length;
    return {
      key: i,
      label: width > 1 ? `${from.format()} - ${to.format()}` : from.format(),
      quantity,
      value: (quantity * 100) / values.length,
    };
  });
};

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
          minWidth: "192px",
        }}
      >
        <Typography component="div" variant="caption" color="inherit" paragraph>
          <b>{data.label} points</b>
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
          <span style={{ marginRight: "8px", color: data.fill }}>●</span>
          {data.quantity} collators ({Math.round(data.value * 100) / 100}%)
        </Typography>
      </Box>
    );
  }
  return null;
};

// `onSwitch` swaps this box for the other distribution box
export default function CollatorsPointsBox({ chainKey, onSwitch }) {
  const theme = useTheme();
  const [showPie, setShowPie] = React.useState(true);
  const collators = useSelector((state) =>
    selectChainCollators(state, chainKey),
  );

  if (!collators.length) {
    return null;
  }

  const values = collators.map((c) => c.pt ?? 0);
  const average = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  // the more points the darker the bucket
  const buckets = toBuckets(values);
  const data = buckets.map((b, i) => ({
    ...b,
    fill: alpha(
      theme.palette.primary.main,
      Math.min(0.2 + (0.8 * i) / Math.max(buckets.length - 1, 1), 1),
    ),
  }));
  const filled = data.filter((d) => d.quantity > 0);

  return (
    <Paper
      sx={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 320,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          p: 2,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <Typography
          variant="h6"
          sx={{ overflow: "hidden", textOverflow: "ellipsis" }}
          title="Distribution by points"
        >
          Distribution by points
        </Typography>
        <Typography
          variant="subtitle2"
          sx={{ height: 16, overflow: "hidden", textOverflow: "ellipsis" }}
        >
          {`${collators.length.format()} collators`}
        </Typography>
        <Box
          sx={{ display: "flex", justifyContent: "center", alignItems: "center" }}
        >
          {showPie ? (
            <PieChart width={208} height={240}>
              <Pie
                isAnimationActive={false}
                dataKey="value"
                data={filled}
                cx="50%"
                cy="50%"
                outerRadius={96}
                innerRadius={64}
                startAngle={90}
                endAngle={-360}
                labelLine={false}
              >
                {filled.map((entry) => (
                  <Cell
                    key={entry.key}
                    fill={entry.fill}
                    stroke={theme.palette.background.paper}
                    strokeWidth={1}
                  />
                ))}
              </Pie>
              <text
                x="50%"
                y="50%"
                fill={theme.palette.grey[800]}
                style={{
                  fontFamily: theme.typography.h2.fontFamily,
                  fontSize: theme.typography.h2.fontSize,
                }}
                textAnchor="middle"
                dominantBaseline="central"
              >
                {average.format()}
              </text>
              <text
                x="50%"
                y="58%"
                fill={theme.palette.grey[800]}
                style={{
                  fontFamily: theme.typography.caption.fontFamily,
                  fontSize: theme.typography.caption.fontSize,
                }}
                textAnchor="middle"
                dominantBaseline="central"
              >
                avg points
              </text>
              <Tooltip
                cursor={{ fill: "transparent" }}
                wrapperStyle={{ zIndex: 100 }}
                content={renderTooltip}
              />
            </PieChart>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", width: "256px" }}>
              <List dense>
                {data.map((d) => (
                  <ListItem
                    key={d.key}
                    sx={{
                      borderBottom: `1px solid ${theme.palette.divider}`,
                      "+ :last-child": { borderBottom: "none" },
                    }}
                    secondaryAction={
                      <Typography variant="caption">{`${d.quantity} (${Math.round(d.value * 100) / 100}%)`}</Typography>
                    }
                  >
                    <ListItemIcon sx={{ minWidth: "24px" }}>
                      <Box
                        sx={{
                          width: "8px",
                          height: "8px",
                          borderRadius: "50%",
                          bgcolor: d.fill,
                          display: "inline-block",
                        }}
                      />
                    </ListItemIcon>
                    <ListItemText sx={{ m: 0 }} primary={d.label} />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
        </Box>
      </Box>
      {/* top right corner of the box */}
      <Box sx={{ position: "absolute", top: 8, right: 8, display: "flex" }}>
        {onSwitch && (
          <IconButton aria-label="switch-to-kind" onClick={onSwitch}>
            <SwapHorizIcon fontSize="small" />
          </IconButton>
        )}
        <IconButton
          aria-label="points-details"
          onClick={() => setShowPie(!showPie)}
        >
          {!showPie ? (
            <PieChartIcon fontSize="small" />
          ) : (
            <ListIcon fontSize="small" />
          )}
        </IconButton>
      </Box>
    </Paper>
  );
}
