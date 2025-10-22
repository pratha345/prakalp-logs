import { useState, useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { exportToExcel } from "../../utils/excelUtil";
import { fetchLogsDataToDownload } from "../../services/redux/taskOverviewSlice";
import { downloadFetchAllProjectLogsResponse } from "../../services/redux/downloadLogsSlice";
import { setAllProjectsLogs } from "../../services/redux/downloadLogsSlice";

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
  FormControlLabel,
  Checkbox,
  CircularProgress,
  Box,
} from "@mui/material";

const DownloadLogsPerEmployeeAllProjectModal = ({
  isOpen,
  onClose,
  empName,
}) => {
  const dispatch = useDispatch();
  const isDownloadingRef = useRef(false);
  const downloadTypeRef = useRef(""); // "single" or "all"
  const apiCallMadeRef = useRef(false);

  const getFirstDateOfCurrentMonth = useCallback(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString()
      .split("T")[0];
  }, []);

  const getCurrentDate = useCallback(() => {
    return new Date().toISOString().split("T")[0];
  }, []);

  const [employee, setEmployee] = useState("");
  const [project, setProject] = useState("");
  const [fromDate, setFromDate] = useState(getFirstDateOfCurrentMonth());
  const [toDate, setToDate] = useState(getCurrentDate());
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadAllProjects, setDownloadAllProjects] = useState(false);

  const { allProjects = [], employeeLogsDataToDownload } = useSelector(
    (state) => state.task_overview
  );

  const { allProjectLogs, logsDataLoading, logsDataError } = useSelector(
    (state) => state.downloadLogsReducer
  );

  const isDateRangeValid = new Date(fromDate) <= new Date(toDate);
  const isFormValid = downloadAllProjects
    ? employee && fromDate && toDate && isDateRangeValid
    : employee && project && fromDate && toDate && isDateRangeValid;

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      try {
        setEmployee(empName);
      } catch (error) {
        console.error("Error decoding token:", error);
        setEmployee("");
      }

      setProject("");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      setDownloadAllProjects(false);
      isDownloadingRef.current = false;
      downloadTypeRef.current = "";
      apiCallMadeRef.current = false;

      // Reset the Redux state when modal opens
      dispatch(setAllProjectsLogs([]));
    }
  }, [isOpen, empName, dispatch, getFirstDateOfCurrentMonth, getCurrentDate]);

  const handleDownloadComplete = useCallback(() => {
    setIsDownloading(false);
    isDownloadingRef.current = false;
    downloadTypeRef.current = "";
    apiCallMadeRef.current = false;
  }, []);

  const handleFetchLogs = async () => {
    if (isDownloadingRef.current) return;

    if (!isDateRangeValid) {
      toast.error("To date cannot be before from date");
      return;
    }

    if (isFormValid) {
      isDownloadingRef.current = true;
      apiCallMadeRef.current = true;
      setIsDownloading(true);

      try {
        if (downloadAllProjects) {
          downloadTypeRef.current = "all";
          dispatch(
            downloadFetchAllProjectLogsResponse({
              from_date: fromDate,
              to_date: toDate,
              employeeName: employee,
            })
          );
        } else {
          downloadTypeRef.current = "single";
          dispatch(
            fetchLogsDataToDownload({
              from_date: fromDate,
              to_date: toDate,
              employeeName: employee,
              projectName: project,
            })
          );
        }
      } catch (error) {
        console.error("Error fetching logs:", error);
        toast.error("Failed to download logs");
        handleDownloadComplete();
      }
    } else {
      toast.warn("Please fill all fields correctly");
    }
  };

  // Handle download for single project logs
  useEffect(() => {
    // Only process if we're downloading for single project and API call was made
    if (
      isDownloading &&
      downloadTypeRef.current === "single" &&
      apiCallMadeRef.current &&
      employeeLogsDataToDownload !== undefined
    ) {

      if (employeeLogsDataToDownload?.length > 0) {
        try {
          const fileName = `Prakalp_${employee}_${project}_Logs_${fromDate}_to_${toDate}`;
          exportToExcel(employeeLogsDataToDownload, fileName);
          toast.success("Logs downloaded successfully");
        } catch (error) {
          console.error("Error exporting to Excel:", error);
          toast.error("Failed to export logs to Excel");
        }
      } else {
        toast.info("No logs found for the selected criteria");
      }

      handleDownloadComplete();
    }
  }, [
    employeeLogsDataToDownload,
    isDownloading,
    employee,
    project,
    fromDate,
    toDate,
    handleDownloadComplete,
  ]);

  // Handle download for all project logs
  useEffect(() => {
    // Only process if we're downloading for all projects and API call was made
    if (
      isDownloading &&
      downloadTypeRef.current === "all" &&
      apiCallMadeRef.current &&
      allProjectLogs !== undefined &&
      !logsDataLoading // Ensure the API call is complete
    ) {

      if (logsDataError) {
        // Handle API error
        toast.error("Failed to fetch logs data");
        handleDownloadComplete();
        return;
      }

      if (allProjectLogs.length > 0) {
        try {
          const fileName = `Prakalp_${employee}_AllProjects_Logs_${fromDate}_to_${toDate}`;
          exportToExcel(allProjectLogs, fileName);
          toast.success("All project logs downloaded successfully");
        } catch (error) {
          console.error("Error exporting to Excel:", error);
          toast.error("Failed to export logs to Excel");
        }
      } else {
        toast.info("No logs found for the selected criteria");
      }

      // Reset the data after download
      dispatch(setAllProjectsLogs([]));
      handleDownloadComplete();
    }
  }, [
    allProjectLogs,
    isDownloading,
    employee,
    fromDate,
    toDate,
    logsDataLoading,
    logsDataError,
    handleDownloadComplete,
    dispatch,
  ]);

  // Handle case where API returns empty data but we're still in downloading state
  useEffect(() => {
    const timer = setTimeout(() => {
      if (isDownloading && apiCallMadeRef.current) {
        // If we've been downloading for more than 10 seconds without data, show error
        toast.info("No logs found for the selected criteria");
        handleDownloadComplete();
      }
    }, 10000); // 10 second timeout

    return () => clearTimeout(timer);
  }, [isDownloading, handleDownloadComplete]);

  const handleClose = useCallback(() => {
    if (!isDownloading) {
      setEmployee("");
      setProject("");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      setDownloadAllProjects(false);
      isDownloadingRef.current = false;
      downloadTypeRef.current = "";
      apiCallMadeRef.current = false;

      // Reset the Redux state when modal closes
      dispatch(setAllProjectsLogs([]));
      onClose();
    }
  }, [onClose, isDownloading, dispatch, getFirstDateOfCurrentMonth, getCurrentDate]);

  // Handle checkbox change
  const handleCheckboxChange = (event) => {
    setDownloadAllProjects(event.target.checked);
    if (event.target.checked) {
      setProject("");
    }
  };

  // Handle backdrop click (clicking outside the modal)
  const handleBackdropClick = useCallback(() => {
    if (!isDownloading) {
      handleClose();
    }
  }, [isDownloading, handleClose]);


  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      onBackdropClick={handleBackdropClick}
      fullWidth
      maxWidth="sm"
      disableEscapeKeyDown={isDownloading}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center">
          Download Logs
          {isDownloading && (
            <CircularProgress size={20} sx={{ ml: 2 }} />
          )}
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2}>
          {/* Employee Display (Read-only) */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth margin="normal">
              <InputLabel shrink>Employee</InputLabel>
              <OutlinedInput
                value={empName || "No employee selected"}
                label="Employee"
                readOnly
                disabled={isDownloading}
              />
            </FormControl>
          </Grid>

          {/* Project Dropdown */}
          <Grid item xs={12} sm={6}>
            <FormControl
              fullWidth
              variant="outlined"
              margin="normal"
              disabled={downloadAllProjects || isDownloading}
            >
              <InputLabel id="projectSelect">Select Project</InputLabel>
              <Select
                labelId="projectSelect"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                label="Select Project"
              >
                <MenuItem value="">
                  <em>-- Select Project --</em>
                </MenuItem>
                {allProjects.map((proj) => (
                  <MenuItem key={proj} value={proj}>
                    {proj}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={downloadAllProjects}
                  onChange={handleCheckboxChange}
                  color="primary"
                  disabled={isDownloading}
                />
              }
              label="Download All Project Logs"
            />
          </Grid>

          {/* From Date */}
          <Grid item xs={12} sm={6}>
            <TextField
              label="From Date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
              margin="normal"
              error={!isDateRangeValid}
              disabled={isDownloading}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              label="To Date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
              margin="normal"
              error={!isDateRangeValid}
              helperText={
                !isDateRangeValid && "To date must be after from date"
              }
              disabled={isDownloading}
            />
          </Grid>

          <Grid item xs={12}>
            <Typography sx={{ color: "red", marginLeft: 1 }}>
              This logs file will be downloaded in Excel format.
            </Typography>
            {downloadAllProjects && (
              <Typography
                sx={{ color: "info.main", marginLeft: 1, marginTop: 1 }}
              >
                Downloading logs for all projects. The project dropdown is
                disabled.
              </Typography>
            )}
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button
          onClick={handleClose}
          color="secondary"
          disabled={isDownloading}
        >
          Close
        </Button>
        <Button
          onClick={handleFetchLogs}
          variant="contained"
          color="primary"
          disabled={!isFormValid || isDownloading}
          startIcon={isDownloading ? <CircularProgress size={16} /> : null}
        >
          {isDownloading ? "Downloading..." : "Download"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DownloadLogsPerEmployeeAllProjectModal;