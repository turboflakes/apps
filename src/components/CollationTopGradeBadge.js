import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { PieChart, Pie, Cell } from "recharts";
import {
  useGetCollatorsQuery,
  selectCollatorsByChainAndSession,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { pageChanged, chainKeyChanged } from "../features/layout/layoutSlice";
import { isCollationAvailable, getCollationChainName } from "../constants";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";

const SIZE = 48;
const GRADES = ["A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"];

export default function CollationTopGradeBadge({ chainKey }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const selectedChain = useSelector(selectChain);
  const skip = !isCollationAvailable(selectedChain);
  useGetCollatorsQuery({ chain_key: chainKey, stats: true }, { skip });
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );
  const collators = useSelector((state) =>
    selectCollatorsByChainAndSession(state, chainKey, summary?.session),
  );

  if (skip) {
    return null;
  }

  const name = getCollationChainName(selectedChain, chainKey);
  const grades = collators
    .map((c) => gradeByRatios(undefined, undefined, calculateMCR(c.eb, c.pb)))
    .filter((g) => g !== "-");
  // the grade with the most collators
  const counts = grades.reduce(
    (acc, g) => ({ ...acc, [g]: (acc[g] ?? 0) + 1 }),
    {},
  );
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

  const handleOnClick = () => {
    dispatch(chainKeyChanged(chainKey));
    dispatch(pageChanged("collators"));
    navigate("/collators");
  };

  return (
    <Box
      onClick={handleOnClick}
      aria-label={`${name} collators`}
      sx={{
        width: SIZE,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        cursor: "pointer",
      }}
    >
      {isUndefined(top) ? (
        <Skeleton variant="circular" width={SIZE} height={SIZE} />
      ) : (
        // a disc with a thin border behind the donut
        <Box
          sx={{
            position: "relative",
            width: SIZE,
            height: SIZE,
            borderRadius: "50%",
            bgcolor: theme.palette.background.paper,
            border: `1px solid ${theme.palette.divider}`,
            boxSizing: "content-box",
          }}
        >
          <PieChart width={SIZE} height={SIZE} style={{ cursor: "pointer" }}>
            <Pie
              isAnimationActive={false}
              style={{ cursor: "pointer" }}
              dataKey="quantity"
              data={GRADES.map((g) => ({
                name: g,
                quantity: counts[g] ?? 0,
              })).filter((d) => d.quantity > 0)}
              cx="50%"
              cy="50%"
              outerRadius={SIZE / 2}
              innerRadius={SIZE / 2 - 10}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              paddingAngle={2}
            >
              {GRADES.filter((g) => counts[g] > 0).map((g) => (
                <Cell key={g} fill={theme.palette.grade[g]} />
              ))}
            </Pie>
          </PieChart>
          <Typography
            variant="caption"
            sx={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              fontSize: 11,
              fontWeight: "bold",
              color: theme.palette.primary.main,
              pointerEvents: "none",
            }}
          >
            {top[0]}
          </Typography>
        </Box>
      )}
      <Typography
        variant="caption"
        sx={{ mt: 0.5, fontSize: 10, fontWeight: "bold", whiteSpace: "nowrap" }}
      >
        {name}
      </Typography>
    </Box>
  );
}
