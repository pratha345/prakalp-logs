import { useState, useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { exportToExcel } from "../../utils/excelUtil";
import { fetchLogsDataToDownload } from "../../services/redux/taskOverviewSlice";
import { Buffer } from "buffer";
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
  Box,
  CircularProgress,
} from "@mui/material";

const DownloadLogsAllEmployeePerProjectModal = ({
  isOpen,
  onClose,
  projectName
}) => {


  console.log("👆👆👆👆")
  const dispatch = useDispatch();
  const isDownloadingRef = useRef(false);
  const previousLogsDataRef = useRef();

  // Memoized date functions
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

  const { allEmployees = [], employeeLogsDataToDownload } = useSelector(
    (state) => state.task_overview
  );

  const isDateRangeValid = new Date(fromDate) <= new Date(toDate);
  const isFormValid =
    employee &&
    project &&
    fromDate &&
    toDate &&
    isDateRangeValid;

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      try {
        const encodedToken = localStorage.getItem("token");
        if (encodedToken) {
          const tokenDecoded = Buffer.from(encodedToken, "base64").toString("utf-8");
          const tokenObject = JSON.parse(tokenDecoded);
          const emp = tokenObject[0]?.Name;
          setEmployee(emp || "");
        }
      } catch (error) {
        console.error("Error decoding token:", error);
        setEmployee("");
      }

      setProject(projectName || "");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      isDownloadingRef.current = false;
      previousLogsDataRef.current = undefined;
    }
  }, [isOpen, projectName, getFirstDateOfCurrentMonth, getCurrentDate]);

  const handleFetchLogs = async () => {
    if (isDownloadingRef.current) return;

    if (!isDateRangeValid) {
      toast.error("To date cannot be before from date");
      return;
    }

    if (!isFormValid) {
      toast.warn("Please fill all fields correctly");
      return;
    }

    isDownloadingRef.current = true;
    setIsDownloading(true);

    try {
      // Clear previous data
      previousLogsDataRef.current = employeeLogsDataToDownload;

      await dispatch(
        fetchLogsDataToDownload({
          from_date: fromDate,
          to_date: toDate,
          employeeName: employee,
          projectName: project,
        })
      );

      dispatch(setAllProjectsLogs([]));
    } catch (error) {
      console.error("Error fetching logs:", error);
      toast.error("Failed to download logs");
      handleDownloadComplete();
    }
  };

  const handleDownloadComplete = useCallback(() => {
    setIsDownloading(false);
    isDownloadingRef.current = false;
  }, []);

  // Handle download when data is ready
  useEffect(() => {
    const processDownload = async () => {
      if (
        !isDownloading ||
        employeeLogsDataToDownload === undefined ||
        employeeLogsDataToDownload === previousLogsDataRef.current
      ) {
        return;
      }

      // Update the ref to track this data as processed
      previousLogsDataRef.current = employeeLogsDataToDownload;

      try {
        if (employeeLogsDataToDownload?.length > 0) {
          const fileName = `${project}_${employee}Logs_${fromDate}_to_${toDate}`;
          await exportToExcel(employeeLogsDataToDownload, fileName);
          toast.success("Logs downloaded successfully");
        } else {
          toast.info("No logs found for the selected criteria");
        }
      } catch (error) {
        console.error("Error exporting to Excel:", error);
        toast.error("Failed to export logs to Excel");
      } finally {
        handleDownloadComplete();
      }
    };

    processDownload();
  }, [
    employeeLogsDataToDownload,
    isDownloading,
    employee,
    fromDate,
    toDate,
    project,
    handleDownloadComplete
  ]);

  const handleClose = useCallback(() => {
    if (!isDownloading) {
      setEmployee("");
      setProject("");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      isDownloadingRef.current = false;
      dispatch(setAllProjectsLogs([]));
      onClose();
    }
  }, [onClose, isDownloading, dispatch, getFirstDateOfCurrentMonth, getCurrentDate]);

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      disableEscapeKeyDown={isDownloading}
    >
      <DialogTitle>
        Download Logs
        {isDownloading && (
          <CircularProgress size={20} sx={{ ml: 2 }} />
        )}
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={2}>
          {/* Employee Dropdown */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth variant="outlined" margin="normal">
              <InputLabel id="employeeSelect">Select Employee</InputLabel>
              <Select
                labelId="employeeSelect"
                value={employee}
                onChange={(e) => setEmployee(e.target.value)}
                label="Select Employee"
                disabled={isDownloading}
              >
                <MenuItem value="">
                  <em>-- Select Employee --</em>
                </MenuItem>
                {allEmployees.results?.map((emp) => (
                  <MenuItem key={emp.id} value={emp.Name}>
                    {emp.Name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Project Name Display (Read-only) */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth margin="normal">
              <InputLabel shrink>Project</InputLabel>
              <OutlinedInput
                value={project || "No project selected"}
                label="Project"
                readOnly
                disabled={isDownloading}
              />
            </FormControl>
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

          {/* To Date */}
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
            <Typography
              variant="body2"
              sx={{
                color: "text.secondary",
                fontStyle: "italic",
                mt: 1
              }}
            >
              Logs will be downloaded in Excel format
            </Typography>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button
          onClick={handleClose}
          color="secondary"
          disabled={isDownloading}
        >
          Cancel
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

export default DownloadLogsAllEmployeePerProjectModal;