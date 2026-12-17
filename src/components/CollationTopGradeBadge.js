import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { renderGradeTooltip } from "./GradesPieChart";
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

const SIZE = 58;
const GRADES = ["A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"];

export default function CollationTopGradeBadge({
  chainKey,
  showGrade = false,
  scale = 1,
}) {
  const theme = useTheme();
  const size = SIZE * scale;
  const fontSize = `calc(${theme.typography.caption.fontSize} * ${scale})`;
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
  const counts = grades.reduce(
    (acc, g) => ({ ...acc, [g]: (acc[g] ?? 0) + 1 }),
    {},
  );
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

  const handleOnClick = (event) => {
    event.stopPropagation();
    dispatch(chainKeyChanged(chainKey));
    dispatch(pageChanged("collators"));
    navigate("/collators");
  };

  return (
    <Box
      onClick={handleOnClick}
      aria-label={`${name} collators`}
      sx={{
        width: size,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        cursor: "pointer",
      }}
    >
      {isUndefined(top) ? (
        <Skeleton
          variant="circular"
          animation={false}
          width={size + 4}
          height={size + 4}
          sx={{ bgcolor: theme.palette.grey[100] }}
        />
      ) : (
        <Box
          sx={{
            position: "relative",
            width: size,
            height: size,
            borderRadius: "50%",
            border: `2px solid ${theme.palette.background.paper}`,
            background: `radial-gradient(circle closest-side, ${theme.palette.background.paper} 20%, ${theme.palette.grey[200]} 72%)`,
            boxShadow:
              "rgba(255, 255, 255, 0.1) 0px 1px 1px 0px inset, rgba(50, 50, 93, 0.25) 0px 50px 100px -20px, rgba(0, 0, 0, 0.3) 0px 30px 60px -30px",
            boxSizing: "content-box",
          }}
        >
          <PieChart width={size} height={size} style={{ cursor: "pointer" }}>
            <Pie
              isAnimationActive={false}
              style={{ cursor: "pointer" }}
              dataKey="quantity"
              data={GRADES.map((g) => ({
                name: g,
                quantity: counts[g] ?? 0,
                value: ((counts[g] ?? 0) * 100) / grades.length,
              })).filter((d) => d.quantity > 0)}
              cx="50%"
              cy="50%"
              outerRadius={size / 2}
              innerRadius={size / 2 - 14 * scale}
              startAngle={90}
              endAngle={-270}
              stroke="none"
              paddingAngle={2}
            >
              {GRADES.filter((g) => counts[g] > 0).map((g) => (
                <Cell key={g} fill={theme.palette.grade[g]} />
              ))}
            </Pie>
            <Tooltip
              allowEscapeViewBox={{ x: true, y: true }}
              wrapperStyle={{ zIndex: 100 }}
              content={(props) => renderGradeTooltip(props, "collators", name)}
            />
          </PieChart>
          {showGrade ? (
            <Typography
              variant="caption"
              sx={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                color: theme.palette.primary.main,
                pointerEvents: "none",
                "&&": { fontSize },
              }}
            >
              {top[0]}
            </Typography>
          ) : null}
        </Box>
      )}
      <Typography
        variant="caption"
        sx={{ mt: 0.5, whiteSpace: "nowrap", "&&": { fontSize } }}
      >
        {name}
      </Typography>
    </Box>
  );
}
