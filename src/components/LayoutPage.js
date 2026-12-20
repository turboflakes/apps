import * as React from "react";
import { useNavigate, useLocation, useSearchParams, Outlet } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { styled, useTheme } from "@mui/material/styles";
import Box from "@mui/material/Box";
import MuiDrawer from "@mui/material/Drawer";
import useMediaQuery from "@mui/material/useMediaQuery";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListSubheader from "@mui/material/ListSubheader";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import DashboardIcon from "@mui/icons-material/Dashboard";
import HubIcon from "@mui/icons-material/Hub";
import LanOutlinedIcon from "@mui/icons-material/LanOutlined";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLink,
  faWaterLadder,
  faServer,
} from "@fortawesome/free-solid-svg-icons";
// import Footer from "./Footer";
import HeaderAppBar from "./HeaderAppBar";
import PageBreadcrumbs from "./PageBreadcrumbs";
import ListItemButtonChain from "./ListItemButtonChain";
// import CoreUsageHeader from "./CoreUsageHeader";
import RightDrawer from "./nomi/RightDrawer";
import SocialIcons from "./SocialIcons";
import VersionsBox from "./VersionsBox";
import onetSVG from "../assets/onet.svg";
import nomiSVG from "../assets/nomi.svg";
import crunchWEBP from "../assets/crunchbot.webp";
// import scoutySVG from "../assets/scouty.svg";
// import claimitSVG from "../assets/claimit_logo.svg";
import sunoWEBP from "../assets/suno_logo_dark.webp";
// import corematchWEBP from "../assets/corematch_logo_border.webp";
// import polkadotSVG from "../assets/polkadot_icon.svg";
// import kusamaSVG from "../assets/kusama_icon.svg";
import turboflakesSVG from "../assets/logo/logo_mark_black_subtract_turboflakes_.svg";
import apiSlice from "../features/api/apiSlice";
import { getTurboValidators } from "../constants/index";
// import Identicon from "@polkadot/react-identicon";
import { pageChanged, selectPage } from "../features/layout/layoutSlice";
import { selectApp } from "../features/app/appSlice";
import {
  chainInfoChanged,
  addressChanged,
  selectChain,
} from "../features/chain/chainSlice";
import { modeChanged } from "../features/layout/layoutSlice";
import {
  selectSessionCurrent,
  sessionHistoryChanged,
} from "../features/api/sessionsSlice";
import {
  getNetworkIcon,
  isTestNetwork,
  isCollationAvailable,
} from "../constants";
import { addressSS58 } from "../util/crypto";

function useWeb3ChainInfo(api, setLoading) {
  const dispatch = useDispatch();

  React.useEffect(() => {
    const fetchWeb3ChainInfo = async (api) => {
      return await api.registry.getChainProperties();
    };

    if (api) {
      fetchWeb3ChainInfo(api)
        .then((info) => {
          setLoading(false);
          dispatch(chainInfoChanged(info.toHuman()));
        })
        .catch((e) => {
          console.log("error: ", e);
        });
    }
  }, [api, dispatch, setLoading]);

  return [];
}

function useScrollTop(ref, selectedPage) {
  // the page of the last render, to scroll to the top only when it changes
  const page = React.useRef(selectedPage);
  React.useEffect(() => {
    if (selectedPage !== page.current) {
      page.current = selectedPage;
      if (ref.current) {
        ref.current.scrollTop = 0;
      }
    }
  }, [ref, selectedPage]);

  return [];
}

const leftDrawerWidth = 210;
const leftDrawerWidthClosed = 56;
const rightDrawerWidth = 296;
const leftDrawerHeaderHeight = 176;

const LeftDrawer = styled(MuiDrawer, {
  shouldForwardProp: (prop) => prop !== "open",
})(({ theme, open }) => ({
  "& .MuiListItemButton-root": {
    borderRadius: 0,
  },
  "& .MuiDrawer-paper": {
    position: "relative",
    whiteSpace: "nowrap",
    width: leftDrawerWidth,
    borderRight: 0,
    borderTop: `4px solid ${theme.palette.primary.main}`,
    transition: theme.transitions.create("width", {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
    boxSizing: "border-box",
    ...(!open && {
      overflowX: "hidden",
      transition: theme.transitions.create("width", {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
      }),
      width: theme.spacing(5),
      [theme.breakpoints.up("sm")]: {
        width: theme.spacing(7),
      },
    }),
  },
}));

function AppsOptions({ openLeftDrawer, onToolClicked, onAppChanged }) {
  const theme = useTheme();
  const selectedApp = useSelector(selectApp);
  const selectedChain = useSelector(selectChain);

  return (
    <React.Fragment>
      <ListSubheader
        sx={{
          m: 0,
          p: 0,
          pl: theme.spacing(3 / 2),
          color: theme.palette.grey[700],
        }}
      >
        {openLeftDrawer ? `Other Apps & Tools` : `Apps`}
      </ListSubheader>

      <ListItemButton
        onClick={() => onToolClicked("suno", selectedChain)}
        disableRipple
      >
        <ListItemIcon
          sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(1 / 2) }}
        >
          <img
            src={sunoWEBP}
            style={{
              width: 32,
              height: 32,
              objectFit: "contain",
            }}
            alt={"suno"}
          />
        </ListItemIcon>
        <ListItemText
          primary="SUNO"
          sx={{
            "> .MuiTypography-root": { fontSize: "0.875rem", fontWeight: 600 },
          }}
        />
      </ListItemButton>

      {/*
      <ListItemButton
        onClick={() => onToolClicked("suno", selectedChain)}
        disableRipple
      >
        <ListItemIcon
          sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(1 / 2) }}
        >
          <img
            src={claimitSVG}
            style={{
              width: 32,
              height: 32,
            }}
            alt={"claimit"}
          />
        </ListItemIcon>
        <ListItemText
          primary="CLAIMIT"
          sx={{
            "> .MuiTypography-root": { fontSize: "0.875rem", fontWeight: 600 },
          }}
        />
      </ListItemButton>
      */}

      <ListItemButton onClick={() => onToolClicked("crunch")} disableRipple>
        <ListItemIcon
          sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(1 / 2) }}
        >
          <img
            src={crunchWEBP}
            style={{
              width: 32,
              height: 32,
              objectFit: "contain",
            }}
            alt={"crunch"}
          />
        </ListItemIcon>
        <ListItemText
          primary="CRUNCH"
          sx={{
            "> .MuiTypography-root": { fontSize: "0.875rem", fontWeight: 600 },
          }}
        />
      </ListItemButton>

      {/*
      {selectedApp !== "nomi" ? (
        <ListItemButton onClick={() => onAppChanged("nomi")} disableRipple>
          <ListItemIcon
            sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(1 / 2) }}
          >
            <img
              src={nomiSVG}
              style={{
                width: 32,
                height: 32,
              }}
              alt={"nomi"}
            />
          </ListItemIcon>
          <ListItemText
            primary="NOMI"
            sx={{
              "> .MuiTypography-root": {
                fontSize: "0.875rem",
                fontWeight: 600,
              },
            }}
          />
        </ListItemButton>
      ) : null}
      */}

      {selectedApp !== "onet" ? (
        <ListItemButton onClick={() => onAppChanged("onet")} disableRipple>
          <ListItemIcon
            sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(1 / 2) }}
          >
            <img
              src={onetSVG}
              style={{
                width: 32,
                height: 32,
              }}
              alt={"one-t"}
            />
          </ListItemIcon>
          <ListItemText
            primary="ONE-T"
            sx={{
              "> .MuiTypography-root": {
                fontSize: "0.875rem",
                fontWeight: 600,
              },
            }}
          />
        </ListItemButton>
      ) : null}

      {/*
      <ListItemButton
        onClick={() => onToolClicked("corematch", selectedChain)}
        disableRipple
      >
        <ListItemIcon
          sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(1 / 2) }}
        >
          <img
            src={corematchWEBP}
            style={{
              width: 32,
              height: 32,
              objectFit: "contain",
            }}
            alt={"corematch"}
          />
        </ListItemIcon>
        <ListItemText
          primary="COREMATCH"
          sx={{
            "> .MuiTypography-root": { fontSize: "0.875rem", fontWeight: 600 },
          }}
        />
      </ListItemButton>
      */}

      {/*
      <ListItemButton onClick={() => onToolClicked("scouty")} disableRipple>
        <ListItemIcon
          sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(1 / 2) }}
        >
          <img
            src={scoutySVG}
            style={{
              width: 32,
              height: 32,
            }}
            alt={"scouty"}
          />
        </ListItemIcon>
        <ListItemText
          primary="SCOUTY"
          sx={{
            "> .MuiTypography-root": { fontSize: "0.875rem", fontWeight: 600 },
          }}
        />
      </ListItemButton>
      */}
    </React.Fragment>
  );
}

function ValidatorOptions({ openLeftDrawer, onValidatorClicked }) {
  const theme = useTheme();
  const selectedChain = useSelector(selectChain);

  return (
    <React.Fragment>
      <ListSubheader
        sx={{
          m: 0,
          p: 0,
          pl: theme.spacing(3 / 2),
          color: theme.palette.grey[700],
        }}
      >
        {openLeftDrawer ? `Turboflakes Validators` : `Vals`}
      </ListSubheader>

      {getTurboValidators(selectedChain).map((v, i) => (
        <ListItemButton
          key={i}
          onClick={() => onValidatorClicked(v.stash)}
          disableRipple
        >
          <ListItemIcon
            sx={{
              ml: theme.spacing(-1 / 2),
              py: theme.spacing(0),
              display: "flex",
              alignItems: "center",
            }}
          >
            <img
              src={v.image}
              style={{
                width: 32,
                height: 32,
                objectFit: "contain",
              }}
              alt={v.name}
            />
          </ListItemIcon>
          <ListItemText
            primary={v.name}
            sx={{
              "> .MuiTypography-root": {
                fontSize: "0.875rem",
                fontWeight: 600,
              },
            }}
          />
        </ListItemButton>
      ))}

      {/* {getTurboValidators(selectedChain).map((v, i) => (
        <ListItemButton key={i} onClick={() => onValidatorClicked(v.stash)}>
          <ListItemIcon sx={{
            ml: theme.spacing(-1/2), py: theme.spacing(0),
            display: 'flex', alignItems: 'center' }}>
            <Box sx={{ position: 'relative'}}>
              <img src={selectedChain === 'polkadot' ? polkadotSVG : kusamaSVG }
                style={{
                  position: 'absolute',
                  border: '1px solid #FFF', borderRadius: '50%',
                  height: 20, right: -8, bottom: 2 }} alt={"github"}/>
              <Identicon
                value={v.stash}
                size={28}
                theme={'polkadot'} />
            </Box>
          </ListItemIcon>
          <ListItemText primary={v.name} sx={{ '> .MuiTypography-root': {fontSize: '0.875rem', fontWeight: 600 } }} />
        </ListItemButton>
      ))} */}
    </React.Fragment>
  );
}

function OnetOptions({
  openLeftDrawer,
  onOptionChanged,
  onChainChanged,
  onAppChanged,
  onToolClicked,
  onValidatorClicked,
}) {
  const theme = useTheme();
  const selectedApp = useSelector(selectApp);
  const selectedChain = useSelector(selectChain);
  const selectedPage = useSelector(selectPage);

  if (selectedApp !== "onet") {
    return null;
  }

  return (
    <Box component="span">
      <Divider />

      {selectedChain === "polkadot" ? (
        <React.Fragment>
          <ListItemButtonChain onChainChanged={onChainChanged} chain="kusama" />
          <ListItemButtonChain onChainChanged={onChainChanged} chain="paseo" />
          <ListItemButtonChain
            onChainChanged={onChainChanged}
            chain="westend"
          />
        </React.Fragment>
      ) : null}

      {selectedChain === "kusama" ? (
        <React.Fragment>
          <ListItemButtonChain
            onChainChanged={onChainChanged}
            chain="polkadot"
          />
          <ListItemButtonChain onChainChanged={onChainChanged} chain="paseo" />
          <ListItemButtonChain
            onChainChanged={onChainChanged}
            chain="westend"
          />
        </React.Fragment>
      ) : null}

      {selectedChain === "paseo" ? (
        <React.Fragment>
          <ListItemButtonChain
            onChainChanged={onChainChanged}
            chain="polkadot"
          />
          <ListItemButtonChain onChainChanged={onChainChanged} chain="kusama" />
          <ListItemButtonChain
            onChainChanged={onChainChanged}
            chain="westend"
          />
        </React.Fragment>
      ) : null}

      {selectedChain === "westend" ? (
        <React.Fragment>
          <ListItemButtonChain
            onChainChanged={onChainChanged}
            chain="polkadot"
          />
          <ListItemButtonChain onChainChanged={onChainChanged} chain="kusama" />
          <ListItemButtonChain onChainChanged={onChainChanged} chain="paseo" />
        </React.Fragment>
      ) : null}

      <Divider />

      <ListSubheader
        sx={{
          m: 0,
          p: 0,
          pl: theme.spacing(3 / 2),
          color: theme.palette.grey[700],
        }}
      >
        {openLeftDrawer ? `Pages` : `Page`}
      </ListSubheader>

      <ListItemButton
        selected={selectedPage === "dashboard"}
        disableRipple
        onClick={() => onOptionChanged("dashboard")}
      >
        <ListItemIcon>
          <DashboardIcon sx={{ color: theme.palette.text.primary }} />
        </ListItemIcon>
        <ListItemText
          primary="Dashboard"
          sx={{ "> .MuiTypography-root": { fontSize: "0.875rem" } }}
        />
      </ListItemButton>

      <ListItemButton
        selected={selectedPage === "insights"}
        disableRipple
        onClick={() => onOptionChanged("insights")}
      >
        <ListItemIcon sx={{ ml: "2px" }}>
          <Box>
            <FontAwesomeIcon
              icon={faServer}
              style={{ color: theme.palette.text.primary }}
            />
          </Box>
        </ListItemIcon>
        <ListItemText
          primary="Validator Insights"
          sx={{ "> .MuiTypography-root": { fontSize: "0.875rem" } }}
        />
      </ListItemButton>

      {isCollationAvailable(selectedChain) ? (
        <ListItemButton
          selected={selectedPage === "collators"}
          disableRipple
          onClick={() => onOptionChanged("collators")}
        >
          <ListItemIcon>
            <LanOutlinedIcon sx={{ color: theme.palette.text.primary }} />
          </ListItemIcon>
          <ListItemText
            primary="Collators"
            sx={{ "> .MuiTypography-root": { fontSize: "0.875rem" } }}
          />
        </ListItemButton>
      ) : null}

      <ListItemButton
        selected={selectedPage === "parachains"}
        disableRipple
        onClick={() => onOptionChanged("parachains")}
      >
        <ListItemIcon>
          <Box>
            <FontAwesomeIcon
              icon={faLink}
              style={{ color: theme.palette.text.primary }}
            />
          </Box>
        </ListItemIcon>
        <ListItemText
          primary="Parachains"
          sx={{ "> .MuiTypography-root": { fontSize: "0.875rem" } }}
        />
      </ListItemButton>

      <ListItemButton
        selected={selectedPage === "val-groups"}
        disableRipple
        onClick={() => onOptionChanged("val-groups")}
      >
        <ListItemIcon>
          <HubIcon sx={{ color: theme.palette.text.primary }} />
        </ListItemIcon>
        <ListItemText
          primary="Validator Groups"
          sx={{ "> .MuiTypography-root": { fontSize: "0.875rem" } }}
        />
      </ListItemButton>

      {/* TODO: link to core usage page
      <ListItemButton selected={selectedPage === 'cores'} disableRipple
        onClick={() => onOptionChanged('cores')}>
        <ListItemIcon>
          <AppsIcon sx={{ color: theme.palette.text.primary }} />
        </ListItemIcon>
        <ListItemText primary="Cores"
          sx={{ '> .MuiTypography-root': {fontSize: '0.875rem'} }} />
      </ListItemButton> */}

      {selectedChain !== "paseo" ? (
        <ListItemButton
          selected={selectedPage === "pools"}
          disableRipple
          onClick={() => onOptionChanged("pools")}
        >
          <ListItemIcon>
            <Box>
              <FontAwesomeIcon
                icon={faWaterLadder}
                style={{ color: theme.palette.text.primary }}
              />
            </Box>
          </ListItemIcon>
          <ListItemText
            primary="Nomination Pools"
            sx={{ "> .MuiTypography-root": { fontSize: "0.875rem" } }}
          />
        </ListItemButton>
      ) : null}

      <Divider />

      <Box
        sx={{
          overflowY: "auto",
          overflowX: "hidden",
          // the height left by the buttons above (45px each, one more with the collators)
          height: `calc(${window.innerHeight}px - ${leftDrawerHeaderHeight + 160 + 45 * (9 + (isCollationAvailable(selectedChain) ? 1 : 0))}px)`,
        }}
      >
        <AppsOptions
          openLeftDrawer={openLeftDrawer}
          onAppChanged={onAppChanged}
          onToolClicked={onToolClicked}
        />

        {!isTestNetwork(selectedChain) ? <Divider /> : null}

        {!isTestNetwork(selectedChain) ? (
          <ValidatorOptions
            openLeftDrawer={openLeftDrawer}
            onValidatorClicked={onValidatorClicked}
          />
        ) : null}
      </Box>
    </Box>
  );
}

function NomiOptions({
  openLeftDrawer,
  onChainChanged,
  onAppChanged,
  onToolClicked,
  onValidatorClicked,
}) {
  const theme = useTheme();
  const selectedApp = useSelector(selectApp);
  const selectedChain = useSelector(selectChain);

  if (selectedApp !== "nomi") {
    return null;
  }

  return (
    <Box component="span">
      <Divider />

      {selectedChain === "kusama" ? (
        <ListItemButton
          onClick={() => onChainChanged("polkadot")}
          disableRipple
        >
          <ListItemIcon
            sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(2) }}
          >
            <img
              src={getNetworkIcon("polkadot")}
              style={{
                width: 28,
                height: 28,
              }}
              alt={"polkadot"}
            />
          </ListItemIcon>
          <ListItemText
            primary="POLKADOT"
            sx={{
              "> .MuiTypography-root": {
                fontSize: "0.875rem",
                fontWeight: 600,
              },
            }}
          />
        </ListItemButton>
      ) : null}

      {selectedChain === "polkadot" ? (
        <ListItemButton onClick={() => onChainChanged("kusama")} disableRipple>
          <ListItemIcon
            sx={{ ml: theme.spacing(-1 / 2), py: theme.spacing(2) }}
          >
            <img
              src={getNetworkIcon("kusama")}
              style={{
                width: 28,
                height: 28,
              }}
              alt={"kusama"}
            />
          </ListItemIcon>
          <ListItemText
            primary="KUSAMA"
            sx={{
              "> .MuiTypography-root": {
                fontSize: "0.875rem",
                fontWeight: 600,
              },
            }}
          />
        </ListItemButton>
      ) : null}

      <Divider />

      <Box sx={{}}>
        <AppsOptions
          openLeftDrawer={openLeftDrawer}
          onAppChanged={onAppChanged}
          onToolClicked={onToolClicked}
        />

        <Divider />

        <ValidatorOptions
          openLeftDrawer={openLeftDrawer}
          onValidatorClicked={onValidatorClicked}
        />
      </Box>

      {/* {selectedChain === "polkadot" ?
        <ListItemButton onClick={() => onValidatorClicked('raiden')} disableRipple>
          <ListItemIcon sx={{ ml: theme.spacing(-1/2), py: theme.spacing(1) }}>
            <img src={raidenSVG} style={{
              width: 28,
              height: 28 }} alt={"raiden"}/>
          </ListItemIcon>
          <ListItemText primary="RAIDEN" sx={{ '> .MuiTypography-root': {fontSize: '0.875rem', fontWeight: 600 } }} />
        </ListItemButton> : null } */}
    </Box>
  );
}

function FooterLeftDrawer({ openLeftDrawer }) {
  const theme = useTheme();

  const handleOnClick = () => {
    window.open(`https://www.turboflakes.io`, "_blank");
  };

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "flex-end",
      }}
    >
      <Divider />

      <ListItem>
        <ListItemIcon
          sx={{
            py: 0,
            "&:hover": {
              cursor: "pointer",
            },
          }}
          onClick={handleOnClick}
        >
          <img
            src={turboflakesSVG}
            style={{
              width: 24,
              height: 24,
            }}
            alt={"turboflakes"}
          />
        </ListItemIcon>
        <ListItemText
          primary={`© ${new Date().getFullYear()} turboflakes.io`}
          secondary={
            <Box component="span">
              <a
                style={{
                  marginRight: 8,
                  textDecoration: "none",
                  color: "inherit",
                }}
                href="https://www.turboflakes.io/#/terms"
                target="_blank"
                rel="noreferrer"
              >
                {"terms"}
              </a>
              <a
                style={{ textDecoration: "none", color: "inherit" }}
                href="https://www.turboflakes.io/#/privacy"
                target="_blank"
                rel="noreferrer"
              >
                privacy
              </a>
            </Box>
          }
          variant="caption"
          sx={{
            ml: theme.spacing(-2),
            visibility: openLeftDrawer ? "visible" : "hidden",
            "> .MuiTypography-root": {
              ...theme.typography.caption,
              fontSize: "0.625rem",
            },
            "> .MuiListItemText-secondary": {
              ...theme.typography.caption,
              fontSize: "0.625rem",
            },
          }}
        />
      </ListItem>
    </Box>
  );
}

function useInitSearchParams() {
  const currentSession = useSelector(selectSessionCurrent);
  const [searchParams] = useSearchParams();
  const dispatch = useDispatch();
  const urlMode = searchParams.get("mode");
  React.useEffect(() => {
    if (urlMode === "live") {
      dispatch(modeChanged("Live"));
    } else if (urlMode === "history" && !isNaN(currentSession)) {
      dispatch(modeChanged("History"));
      dispatch(sessionHistoryChanged(currentSession - 1));
    }
  }, [dispatch, urlMode, currentSession]);

  return [];
}

export default function LayoutPage({ api }) {
  const ref = React.useRef();
  const theme = useTheme();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [openLeftDrawer, setOpenLeftDrawer] = React.useState(false);
  const [openRightDrawer, setOpenRightDrawer] = React.useState(false);
  const selectedApp = useSelector(selectApp);
  // ONE-T below the `xl` breakpoint: the left drawer is hidden and opens over
  // the content from a button in the app bar
  const isBelowXl = useMediaQuery(theme.breakpoints.down("xl"));
  const isOverlay = selectedApp === "onet" && isBelowXl;
  const [openOverlay, setOpenOverlay] = React.useState(false);
  const location = useLocation();
  React.useEffect(() => {
    setOpenOverlay(false);
  }, [location.pathname, isOverlay]);
  // the drawer content is always the open one in the overlay
  const drawerOpen = isOverlay ? true : openLeftDrawer;
  const selectedPage = useSelector(selectPage);
  const [loading, setLoading] = React.useState(true);
  let [searchParams, setSearchParams] = useSearchParams();
  useWeb3ChainInfo(api, setLoading);
  useScrollTop(ref, selectedPage);
  useInitSearchParams();

  const toggleDrawer = () => {
    setOpenLeftDrawer(!openLeftDrawer);
  };

  const onRightDrawerToggle = () => {
    setOpenRightDrawer(!openRightDrawer);
  };

  const handleAppSelection = (appName) => {
    if (appName === null) {
      return;
    }

    // change path to dashboard and delete app specific query params
    for (const key of searchParams.keys()) {
      searchParams.delete(key);
    }
    setSearchParams(searchParams);
    dispatch(pageChanged("dashboard"));
    navigate(`/dashboard`);

    // hard reload
    var urlSearchParams = new URLSearchParams(document.location.search);
    urlSearchParams.set("app", appName);
    document.location.search = urlSearchParams.toString();

    // Invalidate cache
    dispatch(apiSlice.util.invalidateTags(["Pools"]));
    dispatch(apiSlice.util.invalidateTags(["Validators"]));
    dispatch(apiSlice.util.invalidateTags(["ValProfiles"]));
    dispatch(apiSlice.util.invalidateTags(["Blocks"]));
    dispatch(apiSlice.util.invalidateTags(["Parachains"]));
    dispatch(apiSlice.util.invalidateTags(["Sessions"]));
  };

  const handleChainSelection = (chain) => {
    if (chain === null) {
      return;
    }
    var urlSearchParams = new URLSearchParams(document.location.search);
    urlSearchParams.set("chain", chain);
    document.location.search = urlSearchParams.toString();

    // Invalidate cache
    dispatch(apiSlice.util.invalidateTags(["Pools"]));
    dispatch(apiSlice.util.invalidateTags(["Validators"]));
    dispatch(apiSlice.util.invalidateTags(["ValProfiles"]));
    dispatch(apiSlice.util.invalidateTags(["Blocks"]));
    dispatch(apiSlice.util.invalidateTags(["Parachains"]));
    dispatch(apiSlice.util.invalidateTags(["Sessions"]));

    // dispatch(chainChanged(chain));
  };

  const handlePageSelection = (page) => {
    dispatch(pageChanged(page));
    navigate(`/${page}`);
  };

  const handleToolClicked = (tool, chain) => {
    switch (tool) {
      case "crunch":
        window.open("https://github.com/turboflakes/crunch", "_blank");
        break;
      case "scouty":
        window.open("https://github.com/turboflakes/scouty", "_blank");
        break;
      case "claimit":
        window.open(
          `https://www.goclaimit.app/?chain=${chain}&lc=false`,
          "_blank",
        );
        break;
      case "suno":
        window.open(`https://github.com/turboflakes/suno`, "_blank");
        break;
      case "corematch":
        window.open(`https://www.corematch.xyz/?chain=${chain}`, "_blank");
        break;
      default:
        break;
    }
  };

  // const handleValidatorClicked = (name) => {
  //   if (name === null) {
  // 		return;
  // 	}
  //   window.open(`https://www.turboflakes.io/#/${name}`, '_blank')
  // }

  const handleValidatorClicked = (stash) => {
    const defaultSS58 = addressSS58(stash);
    dispatch(addressChanged(defaultSS58));
    if (selectedApp === "onet") {
      dispatch(addressChanged(defaultSS58));
      dispatch(pageChanged(`validator/${defaultSS58}`));
      navigate(`/validator/${stash}`);
    }
  };

  // wait for api to be ready
  if (loading) {
    return null;
  }

  const handleLogoClick = () =>
    isOverlay ? setOpenOverlay(false) : toggleDrawer();

  const drawerContent = (
    <React.Fragment>
    <Box
      sx={{
        my: 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      {/* app logo/name */}
      {drawerOpen ? (
        <Box
          sx={{
            width: "100%",
            height: leftDrawerHeaderHeight,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            cursor: "pointer",
          }}
          onClick={handleLogoClick}
        >
          {selectedApp === "onet" ? (
            <img
              src={onetSVG}
              style={{
                width: 96,
                height: 96,
                transform: "translateX(3px)",
              }}
              alt={"one-t"}
            />
          ) : null}
          {selectedApp === "nomi" ? (
            <img
              src={nomiSVG}
              style={{
                width: 96,
                height: 96,
              }}
              alt={"nomi"}
            />
          ) : null}
          <Typography
            sx={{ mt: 0.5, fontWeight: 900 }}
            variant="h4"
            color="textPrimary"

          >
            {selectedApp === "onet" ? `ONE-T` : ""}
            {selectedApp === "nomi" ? `NOMI` : ""}
          </Typography>
          <SocialIcons />
          <VersionsBox />
        </Box>
      ) : (
        <Box
          sx={{
            width: "100%",
            height: leftDrawerHeaderHeight,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            cursor: "pointer",
          }}
          onClick={handleLogoClick}
        >
          {selectedApp === "onet" ? (
            <React.Fragment>
              <Typography variant="h5" sx={{ fontWeight: 900 }}>O</Typography>
              <Typography variant="h5" sx={{ fontWeight: 900 }}>N</Typography>
              <Typography variant="h5" sx={{ fontWeight: 900 }}>E</Typography>
              <Typography variant="h5" sx={{ fontWeight: 900 }}>·</Typography>
              <Typography variant="h5" sx={{ fontWeight: 900 }} gutterBottom>
                T
              </Typography>
            </React.Fragment>
          ) : null}
          {selectedApp === "nomi" ? (
            <React.Fragment>
              <Typography variant="h5">N</Typography>
              <Typography variant="h5">O</Typography>
              <Typography variant="h5">M</Typography>
              <Typography variant="h5">I</Typography>
            </React.Fragment>
          ) : null}
        </Box>
      )}
    </Box>

    {/* menu */}
    <List
      component="nav"
      sx={{
        m: 0,
        p: 0,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        height: "100%",
        "> .MuiListItemButton-root.Mui-selected": {
          bgcolor: "rgba(0, 0, 0, 0.12)",
        },
        "> .MuiListItemButton-root.Mui-selected:hover": {
          bgcolor: "rgba(0, 0, 0, 0.18)",
        },
      }}
    >
      <OnetOptions
        openLeftDrawer={drawerOpen}
        onOptionChanged={handlePageSelection}
        onChainChanged={handleChainSelection}
        onAppChanged={handleAppSelection}
        onToolClicked={handleToolClicked}
        onValidatorClicked={handleValidatorClicked}
      />

      <NomiOptions
        openLeftDrawer={drawerOpen}
        onChainChanged={handleChainSelection}
        onAppChanged={handleAppSelection}
        onToolClicked={handleToolClicked}
        onValidatorClicked={handleValidatorClicked}
      />

      <FooterLeftDrawer openLeftDrawer={drawerOpen} />
    </List>
    </React.Fragment>
  );

  return (
    <Box sx={{ display: "flex" }}>
      <HeaderAppBar
        openLeftDrawer={isOverlay ? false : openLeftDrawer}
        leftDrawerWidth={isOverlay ? 0 : leftDrawerWidth}
        leftDrawerWidthClosed={isOverlay ? 0 : leftDrawerWidthClosed}
        showMenuButton={isOverlay}
        onMenuClick={() => setOpenOverlay(true)}
      />
      {isOverlay ? (
        <MuiDrawer
          variant="temporary"
          open={openOverlay}
          onClose={() => setOpenOverlay(false)}
          sx={{
            zIndex: theme.zIndex.drawer + 2,
            "& .MuiListItemButton-root": { borderRadius: 0 },
            "& .MuiDrawer-paper": {
              width: leftDrawerWidth,
              whiteSpace: "nowrap",
              boxSizing: "border-box",
              borderTop: `4px solid ${theme.palette.primary.main}`,
            },
          }}
        >
          {drawerContent}
        </MuiDrawer>
      ) : (
        <LeftDrawer variant="permanent" open={openLeftDrawer}>
          {drawerContent}
        </LeftDrawer>
      )}
      {selectedApp === "nomi" ? (
        <RightDrawer
          open={openRightDrawer}
          width={rightDrawerWidth}
          showDark={true}
        />
      ) : null}
      <Box
        component="main"
        sx={{
          // backgroundColor: (theme) =>
          //   theme.palette.mode === 'light'
          //     ? theme.palette.grey[100]
          //     : theme.palette.grey[900],
          background: theme.palette.gradients.light180,
          flexGrow: 1,
          height: "100vh",
          width: "100%",
          overflow: "auto",
          scrollBehavior: "smooth",
        }}
        ref={ref}
      >
        {/*  hidden toolbar */}
        <Toolbar sx={{ height: 72 }} />
        <Outlet
          context={{
            api,
            leftDrawerWidth: isOverlay ? 0 : leftDrawerWidth,
            leftDrawerWidthClosed: isOverlay ? 0 : leftDrawerWidthClosed,
            openLeftDrawer: isOverlay ? false : openLeftDrawer,
            rightDrawerWidth,
            openRightDrawer,
            onRightDrawerToggle,
          }}
        />
        <Box sx={{ px: 2, py: 2, "&:empty": { display: "none" } }}>
          <PageBreadcrumbs />
        </Box>
        {/* TODO move footer to left drawer */}
        {/* <Footer small /> */}
      </Box>
    </Box>
  );
}
