import React from "react";
import { useSelector, useDispatch, useStore } from "react-redux";
import {
  HashRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
  useParams,
} from "react-router-dom";
import { ApiPromise, WsProvider } from "@polkadot/api";
import useMediaQuery from "@mui/material/useMediaQuery";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { getNetworkExternalWSS } from "./constants";
import LayoutPage from "./components/LayoutPage";
// import UnderMaintenancePage from "./components/UnderMaintenancePage";
// ONE-T Pages
import DashboardPage from "./components/DashboardPage";
import GradesChartPage from "./components/GradesChartPage";
import OverviewPage from "./components/OverviewPage";
import ValidatorPage from "./components/ValidatorPage";
import CollatorPage from "./components/CollatorPage";
import PoolsOverviewPage from "./components/PoolsOverviewPage";
// NOMI Pages
import NomiDashboardPage from "./components/nomi/DashboardPage";
// TODO: (StakePage)
// import StakePage from './components/stake/StakePage'
// import {
//   selectBestBlock,
//   selectFinalizedBlock,
// } from "./features/api/blocksSlice";
import withTheme from "./theme/withTheme";
import { selectApp } from "./features/app/appSlice";
import { selectChain } from "./features/chain/chainSlice";
import {
  selectChainKey,
  chainKeyChanged,
} from "./features/layout/layoutSlice";
import { useGetPkgQuery } from "./features/api/apiSlice";
import { useGetPointsSharesQuery } from "./features/api/pointsSharesSlice";
import { isNetworkSupported, isCollationAvailable } from "./constants";
import onetSVG from "./assets/onet.svg";
import nomiSVG from "./assets/nomi.svg";

function CollatorsRoute() {
  const dispatch = useDispatch();
  const store = useStore();
  React.useLayoutEffect(() => {
    if (selectChainKey(store.getState()) === "rc") {
      dispatch(chainKeyChanged("ah"));
    }
  }, [dispatch, store]);
  return <OverviewPage tab={1} />;
}

function useWeb3Api(chain) {
  const [api, setApi] = React.useState();

  React.useEffect(() => {
    const createWeb3Api = async (provider) => {
      const api = await ApiPromise.create({
        provider,
        noInitWarn: true,
        throwOnConnect: true,
      });
      await api.isReady;
      setApi(api);
    };

    if (chain) {
      const wsProvider = new WsProvider(getNetworkExternalWSS(chain));
      createWeb3Api(wsProvider).catch(console.error);
    }

    return function cleanup() {
      if (api) {
        api.disconnect();
      }
    };
  }, [chain]);

  return [api];
}

const ValidateChain = () => {
  let { chainName } = useParams();
  if (isNetworkSupported(chainName)) {
    return <Outlet />;
  }
  return <Navigate to="/dashboard" />;
};

// The keys that zoom the page out in the browser of the visitor (`⌘ −` on
// macOS, `Ctrl −` on the other desktops), undefined where there are none
// (phones and tablets)
const zoomOutKeys = () => {
  const platform =
    navigator.userAgentData?.platform ?? navigator.platform ?? "";
  const agent = navigator.userAgent ?? "";
  // NOTE: iPads report themselves as a Mac, with a touch screen
  const isTouch =
    /Android|iPhone|iPad|iPod|Mobi/i.test(agent) || navigator.maxTouchPoints > 1;
  if (isTouch) {
    return undefined;
  }
  return /Mac/i.test(platform) ? "⌘ −" : "Ctrl −";
};

const App = () => {
  useGetPkgQuery();
  useGetPointsSharesQuery();
  const selectedApp = useSelector(selectApp);
  const selectedChain = useSelector(selectChain);
  // const best_block = useSelector(selectBestBlock);
  // const finalized_block = useSelector(selectFinalizedBlock);
  const [api] = useWeb3Api(selectedChain);

  const matches = useMediaQuery(
    selectedApp === "onet" ? "(max-width: 1440px)" : "(max-width: 1024px)",
  );

  if (matches) {
    return (
      <Box
        sx={{
          p: 2,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          {selectedApp === "onet" ? (
            <React.Fragment>
              <img
                src={onetSVG}
                style={{
                  margin: "32px",
                  opacity: 0.2,
                  width: 128,
                  height: 128,
                }}
                alt={"ONE-T"}
              />
              <Typography sx={{
                color: (theme) => theme.palette.grey[300],
              }} variant="h6" align="center">
                Reach a BIGGER screen :)
              </Typography>
              <Typography sx={{
                color: (theme) => theme.palette.grey[300],
              }} variant="caption" align="center">
                {`ONE-T works from 1440 pixels wide.${
                  zoomOutKeys()
                    ? ` Zooming out with ${zoomOutKeys()} can help.`
                    : ""
                }`}
              </Typography>
            </React.Fragment>
          ) : null}
          {/* TODO: Deprecate NOMI */}
          {selectedApp === "nomi" ? (
            <React.Fragment>
              <img
                src={nomiSVG}
                style={{
                  margin: "32px",
                  opacity: 0.1,
                  width: 128,
                  height: 128,
                }}
                alt={"NOMI"}
              />
              <Typography variant="h6" color="secondary" align="center">
                Reach a BIGGER screen :)
              </Typography>
              <Typography variant="caption" color="secondary" align="center">
                NOMI is currently optimized for screens with a width of 1024
                pixels or greater.
              </Typography>
            </React.Fragment>
          ) : null}
        </Box>
      </Box>
    );
  }

  // Show under maintenance if indexer is syncing
  // TODO: it needs to be set as a flag from the indexer backend - disabled for now
  // if (best_block?.block_number - finalized_block?.block_number > 100) {
  //   return (
  //     <Router>
  //       <Routes>
  //         <Route path="/" element={<UnderMaintenancePage />} />
  //         <Route path="*" element={<Navigate to="/" />} />
  //       </Routes>
  //     </Router>
  //   )
  // }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LayoutPage api={api} />}>
          {selectedApp === "onet" ? (
            <React.Fragment>
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="grades" element={<GradesChartPage />} />
              <Route path="insights" element={<OverviewPage tab={0} />} />
              <Route path="parachains" element={<OverviewPage tab={2} />} />
              <Route path="val-groups" element={<OverviewPage tab={3} />} />
              <Route path="val-waiting" element={<OverviewPage tab={4} />} />
              {isCollationAvailable(selectedChain) ? (
                <Route path="collators" element={<CollatorsRoute />} />
              ) : null}
              {selectedChain === "polkadot" ? (
                <Route
                  path="staking-prediction"
                  element={<OverviewPage tab={5} />}
                />
              ) : null}
              {/* TODO: cores usage page
                  <Route path="cores" element={<OverviewPage tab={3} />} />
                */}
              <Route path="pools" element={<PoolsOverviewPage />} />
              {isCollationAvailable(selectedChain) ? (
                <Route path="collator/:stash" element={<CollatorPage />} />
              ) : null}
              <Route path="validator" element={<ValidatorPage />}>
                <Route path=":stash" element={<ValidatorPage />} />
              </Route>
            </React.Fragment>
          ) : null}
          {selectedApp === "nomi" ? (
            <React.Fragment>
              <Route index element={<Navigate to="/dashboard" />} />
              <Route path="dashboard" element={<NomiDashboardPage />} />
            </React.Fragment>
          ) : null}
          {/* <Route path="stake" >
              <Route path=":name" element={<StakePage />} />
            </Route> */}
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
};

export default withTheme(App);
