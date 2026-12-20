import * as React from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { useTheme } from "@mui/material/styles";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import Link from "@mui/material/Link";
import NetworkPulseChart from "./NetworkPulseChart";
import NetTotalStakedBox from "./NetTotalStakedBox";
import NetLastRewardBox from "./NetLastRewardBox";
import HistoryErasMenu from "./HistoryErasMenu";
import ValidatorsRankingBox from "./ValidatorsRankingBox";
import PoolsValidatorsRankingBox from "./PoolsValidatorsRankingBox";
import NetVerticalTabs from "./NetVerticalTabs";
import CollationChainsSlotsLane from "./CollationChainsSlotsLane";
import DashboardGradesChart from "./DashboardGradesChart";
import NetPoolHistoryBox from "./NetPoolHistoryBox";
import onetSVG from "../assets/onet.svg";
import { selectSessionCurrent } from "../features/api/sessionsSlice";
import {
  selectMaxHistorySessions,
  pageChanged,
  chainKeyChanged,
} from "../features/layout/layoutSlice";
import { selectIsSocketConnected } from "../features/api/socketSlice";
import { selectChain } from "../features/chain/chainSlice";
import {
  getNetworkName,
  getNetworkURL,
  isCollationAvailable,
  isCollationSessionRelayDefault,
} from "../constants";

const SKILLS = [
  "explorer",
  "indexer",
  "reporter",
  "nominator",
  "matrix",
  "rust",
];

export default function DashboardPage() {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [index, setIndex] = React.useState(0);
  const selectedChain = useSelector(selectChain);
  const isSocketConnected = useSelector(selectIsSocketConnected);
  const maxHistorySessions = useSelector(selectMaxHistorySessions);
  const currentSession = useSelector(selectSessionCurrent);

  React.useEffect(() => {
    const interval = setInterval(() => {
      if (index === SKILLS.length - 1) {
        setIndex(0);
      }
      setIndex((index) => index + 1);
    }, 6000);
    return () => clearInterval(interval);
  }, [index]);

  const handleGradesClick = () => {
    dispatch(chainKeyChanged("rc"));
    dispatch(pageChanged("insights"));
    navigate("/insights");
  };

  const introLinkSx = {
    fontWeight: 600,
    textDecoration: "underline",
    textDecorationThickness: 4,
    textDecorationColor: theme.palette.background.secondary,
    "&:hover": {
      textDecorationThickness: 5,
    },
  };

  if (!isSocketConnected) {
    // TODO websocket/network disconnected page
    return <Box sx={{ m: 2, minHeight: "100vh" }}></Box>;
  }

  return (
    <Box sx={{ mb: 10, display: "flex", justifyContent: "center" }}>
      <Container>
        <Grid container spacing={2} justifyContent="center">
          <Grid sx={{ mt: 18 }} item xs={12} md={8} lg={7}>
            <Box
              sx={{
                ml: { xs: 0, sm: 4, lg: 0 },
                display: "flex",
                justifyContent: "center",
                alignItems: "flex-end",
              }}
            >
              <Box
                sx={{
                  minHeight: 288,
                  width: "100%",
                  minWidth: 0,
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: { xs: "center", md: "flex-start" },
                    mb: { xs: 4, sm: 0 },
                  }}
                >
                  <Box
                    sx={{
                      mt: -4,
                      width: 144,
                      height: 144,
                      flexShrink: 0,
                      position: "relative",
                      // boxShadow: 'rgba(255, 255, 255, 0.1) 0px 1px 1px 0px inset, rgba(50, 50, 93, 0.25) 0px 50px 100px -20px, rgba(0, 0, 0, 0.3) 0px 30px 60px -30px',
                      // boxShadow: 'rgba(240, 46, 170, 0.4) 5px 5px, rgba(240, 46, 170, 0.3) 10px 10px, rgba(240, 46, 170, 0.2) 15px 15px, rgba(240, 46, 170, 0.1) 20px 20px, rgba(240, 46, 170, 0.05) 25px 25px;',
                      // boxShadow: 'rgba(50, 50, 93, 0.25) 0px 30px 60px -12px inset, rgba(0, 0, 0, 0.3) 0px 18px 36px -18px inset',
                      // boxShadow: 'rgb(204, 219, 232) 3px 3px 6px 0px inset, rgba(255, 255, 255, 0.5) -3px -3px 6px 1px inset',
                      zIndex: 30,
                      "&:before": {
                        content: '" "',
                        display: "block",
                        position: "absolute",
                        left: 0,
                        top: 0,
                        width: "100%",
                        height: "100%",
                        backgroundImage: `url(${onetSVG})`,
                        backgroundRepeat: "no-repeat",
                        backgroundPosition: "50% 50%",
                        backgroundSize: "100% 100%",
                      },
                    }}
                  ></Box>
                  <Box
                    sx={{
                      flex: { xs: "0 1 auto", md: 1 },
                      minWidth: 0,
                      maxWidth: 544,
                      ml: 2,
                    }}
                  >
                    <Box
                      sx={{
                        display: "inline-flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                      }}
                    >
                      <Box sx={{ width: 0, minWidth: "100%" }}>
                        <svg width="100%" height={16}>
                          <text
                            x="0"
                            y="12"
                            textLength="100%"
                            lengthAdjust="spacingAndGlyphs"
                            fill={theme.typography.caption.color}
                            style={{
                              fontFamily: theme.typography.caption.fontFamily,
                              fontSize: theme.typography.caption.fontSize,
                            }}
                          >
                            substrate blockchain analytics
                          </text>
                        </svg>
                      </Box>
                      <Typography
                        variant="h2"
                        component="h1"
                        sx={{
                          "&&": { fontSize: { xs: "3.5rem", sm: "4.5rem" } },
                          fontWeight: 900,
                          lineHeight: 1,
                          whiteSpace: "nowrap",
                        }}
                      >
                        ONE-T
                      </Typography>
                      <Typography
                        component="div"
                        variant="subtitle"
                        sx={{ "&&": { fontSize: "1.1rem" } }}
                      >
                        by{" "}
                        <Link
                          href="https://turboflakes.io"
                          target="_blank"
                          rel="noreferrer"
                          color="inherit"
                          underline="hover"
                        >
                          Turboflakes
                        </Link>
                      </Typography>
                    </Box>
                  </Box>
                </Box>
                <Typography
                  sx={{
                    my: {xs: 0, sm: 4},
                    px: {xs: 0, sm: 8, md: 0},
                    lineHeight: 1.6,
                    "&&": { fontSize: "1.25rem" },
                    textAlign: {xs: "justify", md: "left"},
                  }}
                  variant="subtitle1"
                >
                  {`Explore the `}
                  <Link
                    sx={introLinkSx}
                    href={getNetworkURL(selectedChain)}
                    target="_blank"
                    rel="noreferrer"
                    color="inherit"
                  >
                    {getNetworkName(selectedChain)}
                  </Link>
                  {` network. Discover ${isCollationAvailable(selectedChain) && isCollationSessionRelayDefault(selectedChain) ? "Metanodes, Validators and Collators" : "Validators, Collators and Pools"}, monitor their performance, and explore historical and real-time analytics.`}
                  {` `}
                  <Link
                    component="button"
                    onClick={handleGradesClick}
                    sx={{
                      ...introLinkSx,
                      font: "inherit",
                      fontWeight: 600,
                      verticalAlign: "baseline",
                    }}
                    color="inherit"
                  >
                    View insights →
                  </Link>
                </Typography>
              </Box>
            </Box>
          </Grid>
          <Grid sx={{ mt: { xs: 8, md: 12 }, mb: { xs: 10, md: 0 } }} item xs={4} md={4} lg={5}>
            <Box sx={{ display: "flex", justifyContent: "flex-end", mr: { xs: 4, lg: 0 } }}>
              <DashboardGradesChart
                sessionIndex={currentSession}
                onClick={handleGradesClick}
              />
            </Box>
          </Grid>

          <Grid item xs={12} sx={{ my: 2 }}>
            <NetworkPulseChart
              sessionIndex={currentSession}
              skip={isNaN(currentSession)}
            />
          </Grid>

          {isCollationAvailable(selectedChain) ? (
            <Grid item xs={12}>
              <CollationChainsSlotsLane />
            </Grid>
          ) : null}

          {/* with the grid spacing, 64px of clear space above */}
          <Grid item xs={12} sx={{ mt: 6 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Box
                  sx={{
                    mb: -1,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography sx={{ ml: 2, mb: 0 }} variant="h6">
                    Staking
                  </Typography>
                  <Box>
                    <HistoryErasMenu />
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={12} md={8}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <NetTotalStakedBox
                      sessionIndex={currentSession}
                      maxSessions={maxHistorySessions}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <NetLastRewardBox
                      sessionIndex={currentSession}
                      maxSessions={maxHistorySessions}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <NetVerticalTabs
                      sessionIndex={currentSession}
                      maxSessions={maxHistorySessions}
                    />
                  </Grid>
                </Grid>
              </Grid>

              <Grid item xs={12} md={4}>
                <ValidatorsRankingBox
                  sessionIndex={currentSession}
                  maxSessions={maxHistorySessions}
                  skip={isNaN(currentSession)}
                />
              </Grid>
            </Grid>
          </Grid>

          {selectedChain !== "paseo" ? (
            <Grid item xs={12}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Typography sx={{ ml: 2 }} variant="h6">
                    Nomination Pools
                  </Typography>
                </Grid>
                <Grid item xs={12} md={4}>
                  <PoolsValidatorsRankingBox
                    sessionIndex={currentSession}
                    maxSessions={maxHistorySessions}
                    skip={isNaN(currentSession)}
                  />
                </Grid>
                <Grid item xs={12} md={8}>
                  <NetPoolHistoryBox
                    sessionIndex={currentSession}
                    skip={isNaN(currentSession)}
                  />
                </Grid>
              </Grid>
            </Grid>
          ) : null}
        </Grid>
      </Container>
    </Box>
  );
}
