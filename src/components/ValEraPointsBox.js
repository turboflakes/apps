import * as React from "react";
import { useSelector, shallowEqual } from "react-redux";
import { useTheme } from "@mui/material/styles";
import isUndefined from "lodash/isUndefined";
import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import Tooltip from "./Tooltip";
import {
  useGetValidatorsQuery,
  selectValidatorBySessionAndAddress,
  selectCollationSummaryByAddressAndSessions,
} from "../features/api/validatorsSlice";
import {
  selectSessionByIndex,
  selectSessionCurrent,
  buildSessionIdsArrayHelper,
} from "../features/api/sessionsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { isCollationAvailable } from "../constants";

export default function ValEraPointsBox({ address }) {
  const theme = useTheme();
  const currentSession = useSelector(selectSessionCurrent);
  const validator = useSelector((state) =>
    selectValidatorBySessionAndAddress(state, currentSession, address),
  );
  const session = useSelector((state) =>
    selectSessionByIndex(state, currentSession),
  );

  const selectedChain = useSelector(selectChain);

  const isCollation =
    isCollationAvailable(selectedChain) && !!validator?.is_collator;
  const previousSessions = Math.max((session?.esix ?? 1) - 1, 0);
  const { isFetching } = useGetValidatorsQuery(
    {
      address,
      number_last_sessions: previousSessions,
      summary: true,
      stats: false,
      fetch_peers: true,
    },
    { skip: !isCollation || previousSessions < 1 },
  );
  const eraSessionIds = [
    ...buildSessionIdsArrayHelper(currentSession - 1, previousSessions),
    currentSession,
  ];
  const collation = useSelector(
    (state) =>
      selectCollationSummaryByAddressAndSessions(state, address, eraSessionIds),
    shallowEqual,
  );

  if (isUndefined(validator) || isUndefined(session)) {
    return null;
  }

  if (!validator.is_auth) {
    return null;
  }

  // unknown while the collation of the era is not loaded
  const total = isCollation
    ? isFetching || isUndefined(collation) || isUndefined(validator.auth.ep)
      ? undefined
      : validator.auth.ep + collation.pt
    : validator.auth.ep;

  return (
    <Paper
      sx={{
        p: 2,
        display: "flex",
        position: "relative",
        // flexDirection: 'column',
        justifyContent: "space-between",
        alignItems: "center",
        width: "100%",
        height: 96,
        borderRadius: 3,
        // bgcolor: theme.palette.grey[300],
        bgcolor: theme.palette.background.secondary,
        boxShadow: "rgba(149, 157, 165, 0.2) 0px 8px 24px",
      }}
    >
      <Box
        sx={{
          px: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "stretch",
        }}
      >
        <Typography
          variant="caption"
          color="textSecondary"
          sx={{ whiteSpace: "nowrap" }}
        >
          era points
        </Typography>
        <Typography variant="h5" color="textSecondary">
          {!isUndefined(total) ? total.format() : "-"}
        </Typography>
        <Typography
          variant="subtitle2"
          color="textSecondary"
          noWrap
          title={`since era ${session.eix.format()} started`}
        >
          {`since era ${session.eix.format()} started`}
        </Typography>
      </Box>
      {/* top right corner of the box */}
      {isCollation && (
        <Box sx={{ position: "absolute", top: 16, right: 16, display: "flex" }}>
          <Tooltip
            disableFocusListener
            placement="bottom"
            componentsProps={{ tooltip: { sx: { maxWidth: 480 } } }}
            title={
              <Box sx={{ p: 1 }}>
                <Typography variant="caption">
                  Era points are the sum of Relay chain points (authored blocks and backing) and system chain collation points (Asset Hub, People and Bulletin), over all sessions of the era so far.
                </Typography>
              </Box>
            }
          >
            <InfoOutlinedIcon
              fontSize="small"
              sx={{ color: theme.palette.common.white }}
            />
          </Tooltip>
        </Box>
      )}
    </Paper>
  );
}
