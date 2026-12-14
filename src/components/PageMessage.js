import * as React from "react";
import Box from "@mui/material/Box";
import onetSVG from "../assets/onet.svg";

// Message of a page (or of a section of it, `inline`), with the ONE-T logo centered above it
export default function PageMessage({ children, inline = false }) {
  return (
    <Box sx={{ m: 2, mt: 2, pt: 1, minHeight: inline ? undefined : '100vh'}}>
      <Box sx={{display: "flex", justifyContent:"center",
        alignItems: "center", height: inline ? "40vh" : "80vh", }}>
        <Box sx={{display: "flex", flexDirection: "column", alignItems: "center"}}>
          <img src={onetSVG} style={{
              margin: "32px",
              opacity: 0.2,
              width: 256,
              height: 256 }} alt={"ONE-T logo"}/>
          {/* the room of two lines, so the logo is in the same place in every message */}
          <Box sx={{display: "flex", flexDirection: "column", alignItems: "center", minHeight: 72}}>
            {children}
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
