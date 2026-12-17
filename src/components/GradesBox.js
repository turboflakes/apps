import * as React from "react";
import { useSelector } from "react-redux";
import isUndefined from "lodash/isUndefined";
import isNull from "lodash/isNull";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Skeleton from "@mui/material/Skeleton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import useMediaQuery from "@mui/material/useMediaQuery";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useTheme } from "@mui/material/styles";
import GradesPieChart from "./GradesPieChart";
import Tooltip from "./Tooltip";
import GradesInfoBox from "./GradesInfoBox";
import { useGetValidatorsQuery } from "../features/api/validatorsSlice";
import { selectGradesBySession } from "../features/api/sessionsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getNetworkName } from "../constants";

const grades = ["A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"];

export default function GradesBox({
  sessionIndex,
  size,
  onClick,
  scale = 1,
  children,
}) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  // below the `lg` breakpoint there is no room for the legend: the donut
  // flips to the list of the grades
  const isCompact = useMediaQuery(theme.breakpoints.down("lg"));
  useGetValidatorsQuery(
    {
      session: sessionIndex,
      role: "para_authority",
      summary: true,
    },
    { skip: isNaN(sessionIndex) },
  );
  const rawGrades = useSelector((state) =>
    selectGradesBySession(state, sessionIndex),
  );
  const currentGrades = rawGrades.filter((g) => !isUndefined(g) && !isNull(g));
  const k = (px) => px * scale;
  const boxWidth = k(size === "lg" ? 288 : size === "md" ? 208 : 64);

  if (!rawGrades.length || !currentGrades.length) {
    return (
      <Box
        sx={{
          p: 2,
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: k(320),
        }}
      >
        {isCompact ? (
          <Box sx={{ display: "flex", justifyContent: "center" }}>
            <Skeleton
              variant="circular"
              width={k(size === "lg" ? 256 : 192)}
              height={k(size === "lg" ? 256 : 192)}
            />
          </Box>
        ) : (
          <Box sx={{ display: "flex" }}>
            <Box
              sx={{
                width: boxWidth,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                alignItems: "flex-end",
              }}
            >
              <Skeleton
                variant="circular"
                sx={{ mr: 1, mb: 1 }}
                width={k(size === "lg" ? 256 : 192)}
                height={k(size === "lg" ? 256 : 192)}
              />
            </Box>
            <Box sx={{ ml: 4, width: 144 }} />
          </Box>
        )}
      </Box>
    );
  }

  const gradesData = grades.map((g) => {
    const quantity = currentGrades.filter((cg) => cg === g).length;
    const percentage = (quantity * 100) / currentGrades.length;
    return {
      name: g,
      value: percentage,
      quantity,
    };
  });

  return (
    <Box
      sx={{
        p: 2,
        pr: 0,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: k(320),
      }}
    >
      {isCompact ? (
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Box sx={{ position: "relative", width: boxWidth }}>
            <GradesPieChart
              data={gradesData}
              size={size}
              onClick={onClick}
              showNetworkName
              networkName={getNetworkName(selectedChain)}
              scale={scale}
            >
              {children}
            </GradesPieChart>
          </Box>
        </Box>
      ) : (
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <GradesPieChart
            data={gradesData}
            size={size}
            onClick={onClick}
            showNetworkName
            networkName={getNetworkName(selectedChain)}
            scale={scale}
          >
            {children}
          </GradesPieChart>
          <Box
            sx={{ ml: 4, display: "flex", flexDirection: "column", width: 144 }}
          >
            <Box sx={{ ml: 1, display: "flex" }}>
              <Tooltip
                disableFocusListener
                placement="bottom-end"
                componentsProps={{ tooltip: { sx: { maxWidth: 480 } } }}
                title={<GradesInfoBox />}
              >
                <InfoOutlinedIcon
                  fontSize="small"
                  sx={{ color: theme.palette.action.active }}
                />
              </Tooltip>
            </Box>
            <List dense>
              {gradesData.map((g, i) => (
                <ListItem
                  key={i}
                  sx={{
                    pr: 0,
                    "& .MuiListItemSecondaryAction-root": { right: 0 },
                  }}
                  secondaryAction={
                    <Typography variant="caption">{`${Math.round(g.value * 100) / 100}%`}</Typography>
                  }
                >
                  <ListItemIcon sx={{ minWidth: "24px" }}>
                    <Box
                      sx={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        bgcolor: theme.palette.grade[g.name],
                        display: "inline-block",
                      }}
                    ></Box>
                  </ListItemIcon>
                  <ListItemText sx={{ m: 0 }} primary={`${g.name}`} />
                </ListItem>
              ))}
            </List>
          </Box>
        </Box>
      )}
    </Box>
  );
}
