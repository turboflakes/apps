import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { DataGrid } from "@mui/x-data-grid";
import {
  useGetSessionsQuery,
  useGetSessionByIndexQuery,
} from "../features/api/sessionsSlice";
import { selectAllSessionsAH } from "../features/api/sessionsAHSlice";
import { selectAllSessionsPP } from "../features/api/sessionsPPSlice";
import { selectAllSessionsBU } from "../features/api/sessionsBUSlice";
import {
  useGetCollatorsQuery,
  selectCollatorsAll,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import {
  useGetSlotCurrentQuery,
  selectSlotCurrentByChain,
} from "../features/api/slotsSlice";
import { selectChain } from "../features/chain/chainSlice";
import {
  selectMaxHistorySessions,
  selectCollationSessionHistory,
} from "../features/layout/layoutSlice";
import {
  isCollationChainAvailable,
  getCollationChainName,
  getCollationOnlyMaximumSessions,
} from "../constants";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";

const SELECT_ALL = {
  ah: selectAllSessionsAH,
  pp: selectAllSessionsPP,
  bu: selectAllSessionsBU,
};

// for the chains without system chain sessions (relay chain)
const NO_SESSIONS = [];
const selectNone = () => NO_SESSIONS;

const defineColumns = (theme) => [
  {
    field: "sbix",
    headerName: "First Block",
    type: "number",
    width: 128,
    headerAlign: "left",
    align: "left",
    sortable: false,
    disableColumnMenu: true,
    renderCell: (params) =>
      isUndefined(params.row.sbix) ? "-" : params.row.sbix.format(),
  },
  {
    field: "session",
    headerName: "Session",
    type: "number",
    width: 160,
    headerAlign: "right",
    align: "right",
    sortable: true,
    disableColumnMenu: true,
    renderCell: (params) => params.row.session.format(),
  },
  {
    field: "grade",
    headerName: "Grade",
    width: 64,
    headerAlign: "left",
    align: "left",
    sortable: false,
    disableColumnMenu: true,
    renderCell: (params) => {
      const grade = params.row.grade;
      if (grade === "-") {
        return "-";
      }
      return (
        <Box>
          <Box
            sx={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              bgcolor: theme.palette.grade[grade],
              display: "inline-block",
            }}
          ></Box>
          <Box sx={{ ml: 1, display: "inline-block" }}>{grade}</Box>
        </Box>
      );
    },
  },
  ...[
    ["os", "◷ Owned Slots"],
    ["pb", "■ Authored Blocks"],
    ["mb", "✗■ Missed Blocks"],
    ["ms", "✗◷ Missed Slots"],
  ].map(([field, headerName]) => ({
    field,
    headerName,
    type: "number",
    width: 160,
    headerAlign: "right",
    align: "right",
    sortable: true,
    disableColumnMenu: true,
    renderCell: (params) =>
      isUndefined(params.row[field]) ? "-" : params.row[field].format(),
  })),
];

// Sessions of a system chain where the address collated, newest first, with
// the first block of each one
// `count` is the number of sessions, by default the one of the collator views
export const useCollatorChainSessions = (
  address,
  chainKey,
  count,
  finishedOnly = false,
) => {
  const selectedChain = useSelector(selectChain);
  // no requests without an address
  const skip =
    isUndefined(address) ||
    !isCollationChainAvailable(selectedChain, chainKey);
  const maxSessions =
    count ?? getCollationOnlyMaximumSessions(selectedChain);

  useGetCollatorsQuery(
    {
      chain_key: chainKey,
      address,
      number_last_sessions: maxSessions,
      stats: true,
    },
    { skip },
  );
  // Note: the current session of the chain (its first block is not in the last
  // sessions)
  useGetSessionByIndexQuery(
    { index: "current", chain_key: chainKey, stats: true },
    { skip },
  );
  useGetSessionsQuery(
    { chain_key: chainKey, number_last_sessions: maxSessions, stats: true },
    { skip },
  );
  const chainSessions = useSelector(
    SELECT_ALL[chainKey] ?? selectNone,
    shallowEqual,
  );
  const collators = useSelector(
    (state) =>
      selectCollatorsAll(state).filter(
        (c) => c.chain_key === chainKey && c.address === address,
      ),
    shallowEqual,
  );

  // the current session is still open
  const current = useSelector(
    (state) => selectCollatorsSummaryLatest(state, chainKey)?.session,
  );

  // Note: filtered before the slice, so the history keeps `maxSessions`
  return collators
    .filter((c) => !finishedOnly || c.session !== current)
    .sort((a, b) => b.session - a.session)
    .slice(0, maxSessions)
    .map((c) => ({
      ...c,
      sbix: chainSessions.find((s) => s.six === c.session)?.sbix,
    }));
};

// Sessions shown by the collator views, newest first. In the history it is a
// window with 2 sessions after the selected one and the others before it,
// filled with older or newer ones near the ends of the history
export const useCollatorChainSessionsWindow = (
  address,
  chainKey,
  isHistory,
) => {
  const selectedSession = useSelector((state) =>
    selectCollationSessionHistory(state, chainKey),
  );
  const selectedChain = useSelector(selectChain);
  const maxSessions = getCollationOnlyMaximumSessions(selectedChain);
  const maxHistorySessions = useSelector(selectMaxHistorySessions);
  const sessions = useCollatorChainSessions(
    address,
    chainKey,
    isHistory ? maxHistorySessions : undefined,
    isHistory,
  );
  if (!isHistory) {
    return { sessions, maxSessions };
  }
  // the latest session is the selected one until another is picked
  const index = Math.max(
    sessions.findIndex((c) => c.session === selectedSession),
    0,
  );
  const start = Math.max(
    Math.min(index - 2, sessions.length - maxSessions),
    0,
  );
  return {
    sessions: sessions.slice(start, start + maxSessions),
    maxSessions,
    selected: sessions[index]?.session,
  };
};

export default function CollatorChainDataGrid({
  address,
  chainKey,
  isHistory = false,
}) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);
  const chainName = getCollationChainName(selectedChain, chainKey);
  const { sessions, maxSessions, selected } = useCollatorChainSessionsWindow(
    address,
    chainKey,
    isHistory,
  );

  useGetSlotCurrentQuery(
    { chain_key: chainKey },
    {
      skip: isHistory || !isCollationChainAvailable(selectedChain, chainKey),
    },
  );
  const slot = useSelector((state) =>
    selectSlotCurrentByChain(state, chainKey),
  );
  const currentSession = useSelector(
    (state) => selectCollatorsSummaryLatest(state, chainKey)?.session,
  );
  const isOwner = !isHistory && slot?.address === address;
  const highestByRow = React.useRef({});

  const rows = sessions.map((c) => ({
    id: `${chainKey}_${c.session}`,
    session: c.session,
    sbix: c.sbix,
    grade: isUndefined(c.eb)
      ? "-"
      : gradeByRatios(undefined, undefined, calculateMCR(c.eb, c.pb)),
    os: c.os,
    pb: c.pb,
    mb: isUndefined(c.eb) ? undefined : c.eb - c.pb,
    ms: c.ms,
  })).map((row) => {
    if (isHistory || row.session !== currentSession || isUndefined(row.pb)) {
      return row;
    }
    const key = `${address}_${row.id}`;
    const highest = highestByRow.current[key] ?? { os: 0, pb: 0 };
    const os = Math.max(row.os + (isOwner ? 1 : 0), highest.os);
    const pb = Math.max(
      row.pb + (isOwner ? (slot.ab?.length ?? 0) : 0),
      highest.pb,
    );
    highestByRow.current[key] = { os, pb };
    return { ...row, os, pb, isOpen: isOwner };
  });

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: 448,
        borderRadius: 3,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box sx={{ px: 1 }}>
        <Typography variant="h6">Performance per session</Typography>
        <Typography variant="subtitle2">
          {isHistory && !isUndefined(selected)
            ? `At ${chainName} chain per ${chainName} session around session ${selected.format()}`
            : `At ${chainName} chain, current and previous ${maxSessions-1} sessions`}
        </Typography>
      </Box>
      <DataGrid
        autoHeight
        hideFooter
        sx={{
          mt: 1,
          "& .MuiDataGrid-row.open-slot": {
            bgcolor: theme.palette.grey[300],
          },
          "& .MuiDataGrid-row.selected-session": {
            bgcolor: theme.palette.grey[100],
            fontWeight: 600,
          },
        }}
        getRowClassName={(params) =>
          params.row.isOpen
            ? "open-slot"
            : isHistory && params.row.session === selected
              ? "selected-session"
              : ""
        }
        rows={rows}
        columns={defineColumns(theme)}
        disableSelectionOnClick
      />
    </Paper>
  );
}
