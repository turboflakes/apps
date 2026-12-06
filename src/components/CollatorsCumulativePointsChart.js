import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import OnetWatermarkBox from "./OnetWatermarkBox";
import {
  useGetSlotsQuery,
  useGetSlotCurrentQuery,
  selectSlotCurrentByChain,
} from "../features/api/slotsSlice";
import { selectAllSlotsAH } from "../features/api/slotsAHSlice";
import { selectAllSlotsPP } from "../features/api/slotsPPSlice";
import { selectAllSlotsBU } from "../features/api/slotsBUSlice";
import { selectCollatorsSummaryLatest } from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable } from "../constants";

// 1200 -> 1.2K
const compact = new Intl.NumberFormat("en", { notation: "compact" });

const selectSlots = {
  ah: selectAllSlotsAH,
  pp: selectAllSlotsPP,
  bu: selectAllSlotsBU,
};

const renderTooltip = (props) => {
  const { active, payload } = props;
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <Box
        sx={{
          bgcolor: "#fff",
          p: 2,
          m: 0,
          minWidth: "160px",
          borderRadius: 1,
          boxShadow:
            "rgba(50, 50, 93, 0.25) 0px 2px 5px -1px, rgba(0, 0, 0, 0.3) 0px 1px 3px -1px",
        }}
      >
        <Typography component="div" variant="caption" color="inherit">
          <b>Slot {data.ix.format()}</b>
        </Typography>
        <Typography component="div" variant="caption" color="inherit" paragraph>
          {data.pt.format()} points
        </Typography>
        <Typography component="div" variant="caption" color="inherit">
          {data.total.format()} points in total
        </Typography>
      </Box>
    );
  }
  return null;
};

export default function CollatorsCumulativePointsChart({ chainKey }) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const skip = !isCollationAvailable(selectedChain);
  useGetSlotCurrentQuery({ chain_key: chainKey }, { skip });
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  const session = summary?.session;
  const openIx = useSelector(
    (state) => selectSlotCurrentByChain(state, chainKey)?.ix,
  );

  const requested = React.useRef({});
  const sslix = summary?.stats?.sslix;
  if (
    (requested.current.session !== session ||
      requested.current.chainKey !== chainKey) &&
    !isUndefined(sslix) &&
    !isUndefined(openIx)
  ) {
    requested.current = { chainKey, session, count: openIx - sslix + 2 };
  }
  useGetSlotsQuery(
    { chain_key: chainKey, number_last_slots: requested.current.count },
    {
      skip:
        skip ||
        isUndefined(session) ||
        requested.current.session !== session ||
        requested.current.chainKey !== chainKey,
    },
  );
  const slots = useSelector(
    (state) => selectSlots[chainKey]?.(state) ?? [],
    shallowEqual,
  );
  // the slots are sorted by `ix`
  let total = 0;
  const data = slots
    .filter((slot) => slot.session === session)
    .map((slot) => {
      total += slot.pt ?? 0;
      return { ix: slot.ix, pt: slot.pt ?? 0, total };
    });

  if (isUndefined(session) || !data.length) {
    return (
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: 320,
          borderRadius: 3,
          boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
        }}
      >
        <OnetWatermarkBox />
      </Box>
    );
  }

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 320,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ px: 1, mb: 1 }}>
        <Typography variant="h6">Cumulative points</Typography>
        <Typography variant="subtitle2" sx={{ height: 16 }}>
          {`${total.format()} points in total from ${slots.length} slots`}
        </Typography>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 24, left: 0, bottom: 8 }}
          >
            <CartesianGrid
              strokeDasharray="1 4"
              vertical={false}
              horizontal={true}
            />
            <XAxis
              style={{ fontSize: "0.8rem" }}
              dataKey="ix"
              type="number"
              domain={["dataMin", "dataMax"]}
              tick={{ fontSize: 10 }}
              tickFormatter={(v) => Number(v).format()}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            <YAxis
              style={{ fontSize: "0.8rem" }}
              allowDecimals={false}
              tickLine={false}
              width={48}
              tickFormatter={(v) => compact.format(v)}
              axisLine={{ stroke: theme.palette.grey[300], strokeWidth: 1 }}
            />
            <Tooltip content={renderTooltip} />
            <Line
              isAnimationActive={false}
              type="monotone"
              dataKey="total"
              stroke={theme.palette.text.primary}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
}
