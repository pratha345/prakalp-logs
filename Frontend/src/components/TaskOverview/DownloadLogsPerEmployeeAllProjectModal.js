import { useState, useCallback, useEffect } from "react";
import { toast } from "react-toastify";
import axios from "axios";
import { exportToExcel } from "../../utils/excelUtil";

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Typography,
  TextField,
  OutlinedInput,
  CircularProgress,
  Box,
} from "@mui/material";

const API = process.env.REACT_APP_API_BASE_URL;

const DownloadLogsPerEmployeeAllProjectModal = ({
  isOpen,
  onClose,
  empName,
  projects,
}) => {
  /* -------------------- Date Helpers -------------------- */
  const getDefaultFromDate = useCallback(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 1);
    return date.toLocaleDateString("en-CA"); // YYYY-MM-DD
  }, []);

  const getTodayDate = useCallback(() => {
    return new Date().toISOString().split("T")[0];
  }, []);

  /* -------------------- State -------------------- */
  const [employee, setEmployee] = useState("");
  const [project, setProject] = useState("");
  const [fromDate, setFromDate] = useState(getDefaultFromDate());
  const [toDate, setToDate] = useState(getTodayDate());
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState(null);
  const [projectNames, setProjectNames] = useState([]);

  /* -------------------- Validation -------------------- */
  const isDateRangeValid = new Date(fromDate) <= new Date(toDate);

  const isFormValid =
    employee &&
    fromDate &&
    toDate &&
    isDateRangeValid &&
    (project === "All" || project);

  /* -------------------- Effects -------------------- */
  useEffect(() => {
    if (isOpen) {
      setEmployee(empName || "");
      setProject("");
      setFromDate(getDefaultFromDate());
      setToDate(getTodayDate());
      setIsDownloading(false);
      setError(null);
    }
  }, [isOpen, empName, getDefaultFromDate, getTodayDate]);

  useEffect(() => {
    if (projects?.length) {
      const names = projects.map((p) => p.projectName);
      setProjectNames(["All", ...names]);
    } else {
      setProjectNames([]);
    }
  }, [projects]);

  /* Fetch min fromDate for selected project */
  useEffect(() => {
    if (!project || project === "All" || !isOpen) return;

    const fetchFromDate = async () => {
      try {
        const res = await axios.post(`${API}/downloadLogsFromDate`, { projectName: project });

        if (res.status === 200) {

          if (res?.data?.results?.fromDate) {
            setFromDate(res.data.results.fromDate);
          }
        }
      } catch (err) {
        console.error("Failed to fetch from date", err);
      }
    };

    fetchFromDate();
  }, [project, isOpen]);

  /* -------------------- API Calls -------------------- */
  const fetchSingleProjectLogs = async (params) => {
    const res = await axios.get(`${API}/getLogsData`, {
      params,
      timeout: 30000,
    });
    return res.data;
  };

  const fetchAllProjectLogs = async (payload) => {
    const res = await axios.post(
      `${API}/employee_overview/fetchAllProjectLogsPerEmployee`,
      payload,
      { timeout: 30000 }
    );
    return res.data;
  };

  /* -------------------- Download Handler -------------------- */
  const handleFetchLogs = async () => {
    if (isDownloading) return;

    if (!isDateRangeValid) {
      toast.error("To date cannot be before from date");
      return;
    }

    if (!isFormValid) {
      toast.warn("Please fill all fields correctly");
      return;
    }

    setIsDownloading(true);
    setError(null);

    try {
      if (project === "All") {
        const res = await fetchAllProjectLogs({
          employeeName: employee,
          from_date: fromDate,
          to_date: toDate,
        });

        if (res?.results?.length) {
          const fileName = `Prakalp_${employee}_AllProjects_${fromDate}_to_${toDate}`;
          await exportToExcel(res.results, fileName);
          toast.success("All project logs downloaded");
        } else {
          toast.info("No logs found");
        }
      } else {
        const res = await fetchSingleProjectLogs({
          employeeName: employee,
          projectName: project,
          from_date: fromDate,
          to_date: toDate,
        });

        if (res?.data?.length) {
          const fileName = `Prakalp_${employee}_${project}_${fromDate}_to_${toDate}`;
          await exportToExcel(res.data, fileName);
          toast.success("Logs downloaded");
        } else {
          toast.info("No logs found");
        }
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message || "Failed to download logs";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsDownloading(false);
    }
  };

  /* -------------------- Close -------------------- */
  const handleClose = () => {
    if (!isDownloading) onClose();
  };

  /* -------------------- UI -------------------- */
  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      disableEscapeKeyDown={isDownloading}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center">
          Download Logs
          {isDownloading && <CircularProgress size={20} sx={{ ml: 2 }} />}
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2}>
          {/* Employee */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth margin="normal">
              <InputLabel shrink>Employee</InputLabel>
              <OutlinedInput value={employee} readOnly />
            </FormControl>
          </Grid>

          {/* Project */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth margin="normal" disabled={isDownloading}>
              <InputLabel>Select Project</InputLabel>
              <Select
                value={project}
                label="Select Project"
                onChange={(e) => setProject(e.target.value)}
              >
                <MenuItem value="">
                  <em>-- Select Project --</em>
                </MenuItem>
                {projectNames.map((p) => (
                  <MenuItem key={p} value={p}>
                    {p}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Dates */}
          <Grid item xs={12} sm={6}>
            <TextField
              type="date"
              label="From Date"
              fullWidth
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              error={!isDateRangeValid}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              type="date"
              label="To Date"
              fullWidth
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              error={!isDateRangeValid}
              helperText={!isDateRangeValid && "Invalid date range"}
            />
          </Grid>

          {error && (
            <Grid item xs={12}>
              <Typography color="error">Error: {error}</Typography>
            </Grid>
          )}

          <Grid item xs={12}>
            <Typography color="info.main">
              Logs will be downloaded in Excel format.
            </Typography>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isDownloading}>
          Close
        </Button>
        <Button
          variant="contained"
          onClick={handleFetchLogs}
          disabled={!isFormValid || isDownloading}
          startIcon={isDownloading && <CircularProgress size={16} />}
        >
          {isDownloading ? "Downloading..." : "Download"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DownloadLogsPerEmployeeAllProjectModal;
