// components/Spinner.tsx
import { Box, CircularProgress } from "@mui/material";

const Spinner = () => {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh", // full screen
      }}
    >
      <CircularProgress />
    </Box>
  );
};

export default Spinner;
