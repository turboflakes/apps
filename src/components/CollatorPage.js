import * as React from "react";
import { useSelector, useDispatch, shallowEqual } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CollatorAddressProfile from "./CollatorAddressProfile";
import CollatorStateBox from "./CollatorStateBox";
import CollatorStatsHistoryBox from "./CollatorStatsHistoryBox";
import CollatorCollationHeader from "./CollatorCollationHeader";
import ValCollatorSection from "./ValCollatorSection";
import CollatorSessionHistoryTimelineChart from "./CollatorSessionHistoryTimelineChart";
import SectionDivider from "./SectionDivider";
import OverviewNavTabs from "./OverviewNavTabs";
import LiveHistoryToggle from "./LiveHistoryToggle";
import HistoryErasToggle from "./HistoryErasToggle";
import {
  chainKeyChanged,
  pageChanged,
  selectChainKey,
  selectIsLiveMode,
  selectIsHistoryMode,
  selectMaxHistorySessions,
} from "../features/layout/layoutSlice";
import {
  selectSessionHistory,
  selectSessionCurrent,
} from "../features/api/sessionsSlice";
import { selectIsSocketConnected } from "../features/api/socketSlice";
import {
  useGetCollatorsQuery,
  useGetCollatorGradeByAddressQuery,
  selectCollatorKindsByAddress,
} from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { getCollationChainKeys, isCollationChainAvailable } from "../constants";
import { isValidAddress, addressSS58 } from "../util/crypto";

export default function CollatorPage() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { stash } = useParams();
  const isValid = isValidAddress(stash);
  const address = isValid ? addressSS58(stash) : undefined;
  const selectedChain = useSelector(selectChain);
  const chainKeys = getCollationChainKeys(selectedChain);
  const chainKey = useSelector(selectChainKey);
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const isLiveMode = useSelector(selectIsLiveMode);
  const isHistoryMode = useSelector(selectIsHistoryMode);
  const maxHistorySessions = useSelector(selectMaxHistorySessions);
  const historySession = useSelector(selectSessionHistory);
  const currentSession = useSelector(selectSessionCurrent);
  const sessionIndex =
    !isLiveMode && !!historySession ? historySession : currentSession;

  // the collators of each system chain, to find where the address collates
  useGetCollatorsQuery(
    { chain_key: "ah", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "ah") },
  );
  useGetCollatorsQuery(
    { chain_key: "pp", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "pp") },
  );
  useGetCollatorsQuery(
    { chain_key: "bu", stats: true },
    { skip: !isCollationChainAvailable(selectedChain, "bu") },
  );
  const kinds = useSelector(
    (state) => selectCollatorKindsByAddress(state, chainKeys, address),
    shallowEqual,
  );

  const isMetanode = kinds.includes("v");

  // the grade of the address in each chain where it collates
  useGetCollatorGradeByAddressQuery(
    { address, chain_key: "ah", number_last_sessions: maxHistorySessions },
    { skip: !address || isMetanode || !kinds[chainKeys.indexOf("ah")] },
  );
  useGetCollatorGradeByAddressQuery(
    { address, chain_key: "pp", number_last_sessions: maxHistorySessions },
    { skip: !address || isMetanode || !kinds[chainKeys.indexOf("pp")] },
  );
  useGetCollatorGradeByAddressQuery(
    { address, chain_key: "bu", number_last_sessions: maxHistorySessions },
    { skip: !address || isMetanode || !kinds[chainKeys.indexOf("bu")] },
  );

  // Note: redirect metanodes to the validator page
  React.useEffect(() => {
    if (isMetanode && address) {
      dispatch(pageChanged(`validator/${address}`));
      navigate(`/validator/${address}`, { replace: true });
    }
  }, [dispatch, navigate, isMetanode, address]);

  // the page starts in a chain where the address collates
  const collatingKey = chainKeys.find((_, i) => !!kinds[i]);
  const appliedAddress = React.useRef();
  React.useEffect(() => {
    if (collatingKey && appliedAddress.current !== address) {
      appliedAddress.current = address;
      if (!kinds[chainKeys.indexOf(chainKey)]) {
        dispatch(chainKeyChanged(collatingKey));
      }
    }
  }, [dispatch, address, collatingKey, chainKey, chainKeys, kinds]);

  if (!isValid || !isSocketConnected) {
    return (
      <Box sx={{ m: 2, minHeight: "100vh", textAlign: "center" }}>
        <Typography
          variant="h6"
          sx={{ mt: 16, color: theme.palette.grey[300] }}
        >
          {!isValid ? "The collator address was not found." : "loading..."}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ m: 2, mt: 2, pt: 1, minHeight: "100vh" }}>
      <Grid container spacing={2}>
        <Grid item xs={12} md={5}>
          <CollatorAddressProfile
            address={address}
            chainKeys={chainKeys.filter((_, i) => !!kinds[i])}
            maxSessions={maxHistorySessions}
          />
        </Grid>
        <Grid item xs={12} md={7}>
          <Grid container spacing={2}>
            {isLiveMode ? (
              <Grid item xs={12} md={6}>
                <CollatorStateBox address={address} />
              </Grid>
            ) : (
              <Grid item xs={12} md={6}>
                <CollatorStatsHistoryBox maxSessions={maxHistorySessions} />
              </Grid>
            )}
          </Grid>
        </Grid>
        <CollatorCollationHeader
          address={address}
          chainKeys={chainKeys.filter((_, i) => !!kinds[i])}
          isLiveMode={isLiveMode}
          maxSessions={maxHistorySessions}
        />
        <Grid item xs={12}>
          <SectionDivider sx={{ my: 0 }} />
        </Grid>
        <Grid item xs={12}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <OverviewNavTabs tab={6} isProfile profileLabel="Col. Profile" />
            <Box sx={{ display: "flex", alignItems: "center" }}>
              {isHistoryMode ? <HistoryErasToggle /> : null}
              <LiveHistoryToggle />
            </Box>
          </Box>
        </Grid>
      </Grid>
      <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
        {isHistoryMode && chainKeys.includes(chainKey) ? (
          <CollatorSessionHistoryTimelineChart
            address={address}
            chainKey={chainKey}
          />
        ) : null}
        {chainKeys.includes(chainKey) ? (
          <ValCollatorSection
            address={address}
            sessionIndex={sessionIndex}
            kind={kinds[chainKeys.indexOf(chainKey)]}
            isCollatorProfile
          />
        ) : null}
      </Box>
    </Box>
  );
}
