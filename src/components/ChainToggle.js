import * as React from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import isUndefined from "lodash/isUndefined";
import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import LinkIcon from "@mui/icons-material/Link";
import { selectCollatorsSummaryLatest } from "../features/api/collatorsSlice";
import { selectChain } from "../features/chain/chainSlice";
import { initialsDisplay } from "../util/display";
import {
  getCollationChainKeys,
  getCollationChainName,
} from "../constants";
import {
  selectChainKey,
  chainKeyChanged,
  collationHiddenChanged,
  pageChanged,
} from "../features/layout/layoutSlice";

// Selects the system chain of the collators. The para id of the chain is kept
// in the url (`para`) and selects the chain when the page is loaded.
export default function ChainToggle({ hideRelay = false }) {
  const theme = useTheme();
  const isBelowMd = useMediaQuery(theme.breakpoints.down("md"));
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isInsightsPage = pathname === "/insights";
  const isValidatorPage = pathname.startsWith("/validator/");
  const selectedChain = useSelector(selectChain);
  // shared with the overview, where the other chain is collapsed
  const chainKey = useSelector(selectChainKey);

  const paraIds = {
    ah: useSelector((state) => selectCollatorsSummaryLatest(state, "ah"))
      ?.para_id,
    pp: useSelector((state) => selectCollatorsSummaryLatest(state, "pp"))
      ?.para_id,
    bu: useSelector((state) => selectCollatorsSummaryLatest(state, "bu"))
      ?.para_id,
  };
  const [searchParams, setSearchParams] = useSearchParams();

  const para = searchParams.get("para");
  const appliedPara = React.useRef(null);
  const paraChainKey = Object.keys(paraIds).find(
    (k) => !isUndefined(paraIds[k]) && String(paraIds[k]) === para,
  );
  React.useEffect(() => {
    if (!isUndefined(paraChainKey) && appliedPara.current !== para) {
      appliedPara.current = para;
      dispatch(chainKeyChanged(paraChainKey));
    }
  }, [dispatch, para, paraChainKey]);

  const handleChainChange = (event, value) => {
    if (value === "rc" && isValidatorPage) {
      // stays in the validator page, without params
      dispatch(chainKeyChanged(value));
      if (searchParams.toString()) {
        navigate(pathname);
      }
    } else if (value === "rc") {
      dispatch(chainKeyChanged(value));
      const params = new URLSearchParams(searchParams);
      params.delete("para");
      const query = params.toString();
      dispatch(pageChanged("insights"));
      navigate(query ? `/insights?${query}` : "/insights");
    } else if (value !== null) {
      dispatch(chainKeyChanged(value));
      if (isInsightsPage) {
        const params = new URLSearchParams(searchParams);
        if (!isUndefined(paraIds[value])) {
          params.set("para", paraIds[value]);
        }
        const query = params.toString();
        dispatch(collationHiddenChanged(false));
        dispatch(pageChanged("collators"));
        navigate(query ? `/collators?${query}` : "/collators");
      } else if (!isUndefined(paraIds[value])) {
        searchParams.set("para", paraIds[value]);
        setSearchParams(searchParams);
      }
    }
  };

  // the icon and the name, or the initials; the name ends with an ellipsis
  const buttonLabel = (text) =>
    isBelowMd ? (
      initialsDisplay(text)
    ) : (
      <>
        <LinkIcon fontSize="small" sx={{ mr: 1, flexShrink: 0 }} />
        <Box
          component="span"
          sx={{
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {text}
        </Box>
      </>
    );

  return (
    <ToggleButtonGroup
      value={isInsightsPage ? "rc" : chainKey}
      size="small"
      exclusive
      onChange={handleChainChange}
      sx={{
        display: "flex",
        alignItems: "center",
        minWidth: 0,
      }}
    >
      {!hideRelay && (
        <ToggleButton
          value="rc"
          aria-label="Relay"
          title="Relay"
          disableRipple
          disableFocusRipple
          sx={{ mr: 1, minWidth: 0 }}
        >
          {buttonLabel("Relay")}
        </ToggleButton>
      )}
      {/* only the system chains with collation in the network */}
      {getCollationChainKeys(selectedChain)
        .map((key) => {
          const name = getCollationChainName(selectedChain, key);
          return (
            <ToggleButton
              key={key}
              value={key}
              aria-label={name}
              title={name}
              disableRipple
              disableFocusRipple
              sx={{ mr: 1, minWidth: 0 }}
            >
              {buttonLabel(name)}
            </ToggleButton>
          );
        })}
    </ToggleButtonGroup>
  );
}
