import * as React from "react";
import { useSelector, useDispatch, useStore, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import { DataGrid } from "@mui/x-data-grid";
import {
  useGetValidatorsQuery,
  selectValidatorBySessionAndAddress,
} from "../features/api/validatorsSlice";
import {
  useGetSessionsQuery,
  selectSessionByIndex,
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { selectAllSessionsAH } from "../features/api/sessionsAHSlice";
import { selectAllSessionsPP } from "../features/api/sessionsPPSlice";
import { selectAllSessionsBU } from "../features/api/sessionsBUSlice";
import {
  extendedApi,
  selectCollatorByChainSessionAndAddress,
  selectCollatorsSummaryByChainAndSession,
  selectCollatorsSummaryLatest,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable, getCollationChainName } from "../constants";
import { gradeByRatios } from "../util/grade";
import { calculateMCR } from "../util/math";
import { useChainOpenSlot } from "./ValChainPointsChart";

const SELECT_ALL = {
  ah: selectAllSessionsAH,
  pp: selectAllSessionsPP,
  bu: selectAllSessionsBU,
};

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
    width: 144,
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
        os: stats.os,
        pb: stats.pb + open.pb,
        mb: stats.eb - stats.pb,
        ms: stats.ms,
        pt: stats.pt + open.pt,
      };

export default function ValChainDataGrid({ address, chainKey }) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const store = useStore();
  const selectedChain = useSelector(selectChain);
  const currentSession = useSelector(selectSessionCurrent);
  const session = useSelector((state) =>
    selectSessionByIndex(state, currentSession),
  );
  const [scope, setScope] = React.useState("relay");
  const highestByRow = React.useRef({});
  const skip = !isCollationAvailable(selectedChain);

  const previousSessions = Math.max((session?.esix ?? 1) - 1, 0);
  const relayIds = [
    ...buildSessionIdsArrayHelper(currentSession - 1, previousSessions),
    currentSession,
  ];
  useGetValidatorsQuery(
    {
      address,
      number_last_sessions: previousSessions,
      stats: true,
      summary: false,
      fetch_peers: true,
    },
    { skip: skip || previousSessions < 1 },
  );
  const relayValidators = useSelector(
    (state) =>
      relayIds.map((id) =>
        selectValidatorBySessionAndAddress(state, id, address),
      ),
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
    { chain_key: chainKey, number_last_sessions: 8, stats: true },
    { skip },
  );
  const chainSessions = useSelector(SELECT_ALL[chainKey], shallowEqual);
  const chainIds = chainSessions
    .filter((s) => s.eix === session?.eix)
    .map((s) => s.six);
  if (
    summary?.stats?.eix === session?.eix &&
    !chainIds.includes(summary.session)
  ) {
    chainIds.push(summary.session);
  }
  chainIds.sort((a, b) => a - b);
  const chainIdsKey = chainIds.join();

  // loads the stash of the sessions of the chain that are not loaded yet
  React.useEffect(() => {
    if (skip || !chainIdsKey) {
      return;
    }
    chainIdsKey.split(",").forEach((id) => {
      const six = Number(id);
      if (
        !selectCollatorsSummaryByChainAndSession(store.getState(), chainKey, six)
      ) {
        dispatch(
          extendedApi.endpoints.getCollators.initiate(
            { chain_key: chainKey, session: six, stats: true },
            { subscribe: false },
          ),
        );
      }
    });
  }, [skip, chainKey, chainIdsKey, dispatch, store]);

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
    ...relayIds.map((six, i) =>
      buildRow(
        `relay_${six}`,
        six,
        "Relay",
        relaySbix[i],
        relayValidators[i]?.collation_stats?.[open.paraId],
        six === currentSession ? open : none,
        six === currentSession && open.isOwner,
      ),
    ),
  ];
  const chainRows = [
    ...chainIds.map((six, i) =>
      buildRow(
        `chain_${six}`,
        six,
        getCollationChainName(selectedChain, chainKey),
        chainSessions.find((c) => c.six === six)?.sbix ??
          (six === summary?.session ? summary?.stats?.sbix : undefined),
        chainStash[i],
        six === summary?.session ? open : none,
        six === summary?.session && open.isOwner,
      ),
    ),
  ];

  const rows = (scope === "relay" ? relayRows : chainRows).map((row) => {
    if (isUndefined(row.pt)) {
      return row;
    }
    const key = `${address}_${chainKey}_${row.id}`;
    const highest = highestByRow.current[key] ?? { pb: 0, pt: 0 };
    const pb = Math.max(row.pb, highest.pb);
    const pt = Math.max(row.pt, highest.pt);
    highestByRow.current[key] = { pb, pt };
    return { ...row, pb, pt };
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
            {`At ${scope === "relay" ? "Relay" : getCollationChainName(selectedChain, chainKey)} since era ${session.eix.format()} started`}
          </Typography>
        </Box>
      </Box>
      <DataGrid
        autoHeight
        hideFooter
        sx={{
          mt: 1,
          bgcolor: "#FFF",
          width: "100%",
          borderRadius: 0,
          border: 0,
          "& .MuiDataGrid-cell:focus": { border: 0 },
          "& .MuiDataGrid-row.open-slot": {
            bgcolor: theme.palette.neutrals[200],
          },
        }}
        getRowClassName={(params) => (params.row.isOpen ? "open-slot" : "")}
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
