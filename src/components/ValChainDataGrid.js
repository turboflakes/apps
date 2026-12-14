import * as React from "react";
import { useSelector, useDispatch, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { DataGrid } from "@mui/x-data-grid";
import {
  useGetSessionsQuery,
  useGetSessionByIndexQuery,
  selectSessionByIndex,
  selectSessionCurrent,
} from "../features/api/sessionsSlice";
import {
  selectCollatorByChainSessionAndAddress,
  selectCollatorsSummaryLatest,
  selectEraChainSessionIds,
  loadChainSessions,
  loadEraChainSessions,
  selectIsCollationRelay,
  selectCollationSessions,
  collationSessionsArgs,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable, getCollationChainName } from "../constants";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";
import { useChainOpenSlot } from "./ValChainPointsChart";
import {
  useGetValidatorsQuery,
  selectEraRelayIds,
  selectEraRelayValidators,
} from "../features/api/validatorsSlice";

const SessionScopeSelect = ({ scope, onChange, chainName }) => (
  <Select
    size="small"
    variant="standard"
    disableUnderline
    value={scope}
    onChange={(event) => onChange(event.target.value)}
    onKeyDown={(event) => event.stopPropagation()}
    aria-label="sessions"
  >
    <MenuItem value="relay">Relay Session</MenuItem>
    <MenuItem value="chain">{`${chainName} Session`}</MenuItem>
  </Select>
);

const defineColumns = (theme, scope, onScopeChange, chainName) => [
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
    sortable: false,
    disableColumnMenu: true,
    renderHeader: () => (
      <SessionScopeSelect
        scope={scope}
        onChange={onScopeChange}
        chainName={chainName}
      />
    ),
    // the current session has a chevron as prefix
    renderCell: (params) =>
      params.row.isCurrent ? (
        <Tooltip title="current session" arrow>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <ChevronRightIcon sx={{ fontSize: 18, mr: 0.5 }} />
            <b>{params.row.session.format()}</b>
          </Box>
        </Tooltip>
      ) : (
        params.row.session.format()
      ),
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
    ["pt", "Points"],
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

// Row of a session from its stats (`os`, `eb`, `pb`, `pt`, `ms`) and the
// blocks and points of the slot that is owned now, that are not in the stats
const buildRow = (id, session, kind, sbix, stats, open, isOpen) =>
  isUndefined(stats)
    ? { id, session, kind, sbix, grade: "-", isOpen }
    : {
        id,
        session,
        kind,
        sbix,
        isOpen,
        grade: gradeByRatios(
          undefined,
          undefined,
          calculateMCR(stats.eb, stats.pb),
        ),
        os: stats.os + (isOpen ? 1 : 0),
        pb: stats.pb + open.pb,
        mb: stats.eb - stats.pb,
        ms: stats.ms,
        pt: stats.pt + open.pt,
      };

export default function ValChainDataGrid({ address, chainKey, sessionIndex }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const selectedChain = useSelector(selectChain);
  const currentSession = useSelector(selectSessionCurrent);
  const [scope, setScope] = React.useState("relay");
  const highestByRow = React.useRef({});
  const skip = !isCollationAvailable(selectedChain);
  const isRelay = useSelector(selectIsCollationRelay);

  // relay sessions of the era (of the selected session in the history)
  const { isHistory, session, relayIds, previousSessions } = useSelector(
    (state) => selectEraRelayIds(state, sessionIndex),
  );
  useGetSessionByIndexQuery({ index: sessionIndex }, { skip: !isHistory });
  useGetValidatorsQuery(
    {
      address,
      number_last_sessions: previousSessions,
      stats: true,
      summary: false,
      fetch_peers: true,
    },
    { skip: skip || isUndefined(session) || previousSessions < 1 },
  );
  const relayValidators = useSelector(
    (state) => selectEraRelayValidators(state, address, sessionIndex),
    shallowEqual,
  );

  // first block of the relay sessions
  const relaySbix = useSelector(
    (state) => relayIds.map((id) => selectSessionByIndex(state, id)?.sbix),
    shallowEqual,
  );

  // the para id of the chain and the slot owned in it
  const open = useChainOpenSlot(address, chainKey, skip);
  const summary = useSelector((state) =>
    selectCollatorsSummaryLatest(state, chainKey),
  );

  // own sessions of the chain in the era (the current one included)
  useGetSessionsQuery(
    collationSessionsArgs(isRelay, chainKey, 8),
    { skip: skip || isHistory },
  );
  // in the history only the sessions of the era of the selected session
  const era = session?.eix;
  React.useEffect(() => {
    if (!skip && isHistory && !isUndefined(era)) {
      dispatch(loadEraChainSessions(chainKey, era));
    }
  }, [skip, isHistory, chainKey, era, dispatch]);
  const chainSessions = useSelector(
    (state) => selectCollationSessions(state, chainKey),
    shallowEqual,
  );
  const chainIds = useSelector(
    (state) =>
      selectEraChainSessionIds(state, chainKey, session?.eix, !isHistory),
    shallowEqual,
  );
  // loads the sessions of the chain that are not loaded yet
  const chainIdsKey = chainIds.join();
  React.useEffect(() => {
    if (!skip && chainIdsKey) {
      dispatch(loadChainSessions(chainKey, chainIdsKey.split(",").map(Number)));
    }
  }, [skip, chainKey, chainIdsKey, dispatch]);

  const chainStash = useSelector(
    (state) =>
      chainIds.map((six) =>
        selectCollatorByChainSessionAndAddress(state, chainKey, six, address),
      ),
    shallowEqual,
  );

  if (isUndefined(session)) {
    return null;
  }

  const none = { pb: 0, pt: 0 };
  const relayRows = [
    ...relayIds.map((six, i) => ({
      ...buildRow(
        `relay_${six}`,
        six,
        "Relay",
        relaySbix[i],
        relayValidators[i]?.collation_stats?.[open.paraId],
        !isHistory && six === currentSession ? open : none,
        !isHistory && six === currentSession && open.isOwner,
      ),
      isCurrent: !isHistory && six === currentSession,
    })),
  ];
  const chainRows = [
    ...chainIds.map((six, i) => ({
      ...buildRow(
        `chain_${six}`,
        six,
        getCollationChainName(selectedChain, chainKey),
        chainSessions.find((c) => c.six === six)?.sbix ??
          (six === summary?.session ? summary?.stats?.sbix : undefined),
        chainStash[i],
        !isHistory && six === summary?.session ? open : none,
        !isHistory && six === summary?.session && open.isOwner,
      ),
      isCurrent: !isHistory && six === summary?.session,
    })),
  ];

  const rows = [...(scope === "relay" ? relayRows : chainRows)]
    .reverse()
    .map((row) => {
    if (isUndefined(row.pt)) {
      return row;
    }
    const key = `${address}_${chainKey}_${row.id}`;
    const highest = highestByRow.current[key] ?? { os: 0, pb: 0, pt: 0 };
    const os = Math.max(row.os, highest.os);
    const pb = Math.max(row.pb, highest.pb);
    const pt = Math.max(row.pt, highest.pt);
    highestByRow.current[key] = { os, pb, pt };
    return { ...row, os, pb, pt };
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
      <Box sx={{ px:1, display: "flex", justifyContent: "space-between" }}>
        <Box>
          <Typography variant="h6">Performance per session</Typography>
          <Typography variant="subtitle2">
            {`At ${getCollationChainName(selectedChain, chainKey)} per ${scope === "relay" ? "Relay session" : `${getCollationChainName(selectedChain, chainKey)} session`} ${isHistory ? "during" : "since"} era ${session.eix.format()}${isHistory ? "" : " started"}`}
          </Typography>
        </Box>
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
            : isHistory && scope === "relay" && params.row.session === sessionIndex
              ? "selected-session"
              : ""
        }
        rows={rows}
        columns={defineColumns(
          theme,
          scope,
          setScope,
          getCollationChainName(selectedChain, chainKey),
        )}
        disableSelectionOnClick
      />
    </Paper>
  );
}
