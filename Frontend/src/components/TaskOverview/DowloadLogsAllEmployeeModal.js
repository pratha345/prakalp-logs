import { useState, useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { exportToExcel } from "../../utils/excelUtil";
import { fetchLogsDataToDownload } from "../../services/redux/taskOverviewSlice";
import { Buffer } from "buffer";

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
} from "@mui/material";

const DownloadLogsAllEmployee = ({ isOpen, onClose, projectName }) => {
  const dispatch = useDispatch();
  const isDownloadingRef = useRef(false);
  const previousLogsDataRef = useRef();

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

  const {
    allEmployees = [],
    allProjects = [],
    employeeLogsDataToDownload,
  } = useSelector((state) => state.task_overview);

  const isDateRangeValid = new Date(fromDate) <= new Date(toDate);
  const isFormValid =
    employee && project && fromDate && toDate && isDateRangeValid;

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      try {
        const encodedToken = localStorage.getItem("token");
        if (encodedToken) {
          const tokenDecoded = Buffer.from(encodedToken, "base64").toString(
            "utf-8"
          );
          const tokenObject = JSON.parse(tokenDecoded);
          const emp = tokenObject[0]?.Name;
          setEmployee(emp || "");
        }
      } catch (error) {
        console.error("Error decoding token:", error);
        setEmployee("");
      }

      // Set project name from prop if provided and exists in available projects
      if (projectName && allProjects.includes(projectName)) {
        setProject(projectName);
      } else {
        setProject("");
      }

      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      isDownloadingRef.current = false;

      // Reset the previous logs data reference
      previousLogsDataRef.current = undefined;
    }
  }, [isOpen, projectName, allProjects]);

  const handleFetchLogs = async () => {
    if (isDownloadingRef.current) return;

    if (!isDateRangeValid) {
      toast.error("To date cannot be before from date");
      return;
    }

    if (isFormValid) {
      isDownloadingRef.current = true;
      setIsDownloading(true);
      try {
        // Clear previous data before fetching new one
        previousLogsDataRef.current = employeeLogsDataToDownload;

        await dispatch(
          fetchLogsDataToDownload({
            from_date: fromDate,
            to_date: toDate,
            employeeName: employee,
            projectName: project,
          })
        );
      } catch (error) {
        console.error("Error fetching logs:", error);
        toast.error("Failed to download logs");
        setIsDownloading(false);
        isDownloadingRef.current = false;
      }
    } else {
      toast.warn("Please fill all fields correctly");
    }
  };

  // Handle download when data is ready - FIXED VERSION
  useEffect(() => {
    // Only proceed if we're currently downloading and we have new data
    if (
      isDownloading &&
      employeeLogsDataToDownload !== undefined &&
      employeeLogsDataToDownload !== previousLogsDataRef.current
    ) {
      console.log("Processing download:", employeeLogsDataToDownload);

      // Update the ref to track this data as processed
      previousLogsDataRef.current = employeeLogsDataToDownload;

      if (employeeLogsDataToDownload?.length > 0) {
        try {
          const fileName = `$Prakalp_{employee}Logs_${fromDate}_to_${toDate}`;
          exportToExcel(employeeLogsDataToDownload, fileName);
          toast.success("Logs downloaded successfully");
        } catch (error) {
          console.error("Error exporting to Excel:", error);
          toast.error("Failed to export logs to Excel");
        }
      } else {
        toast.info("No logs found for the selected criteria");
      }

      // Reset downloading state after a short delay to ensure UI updates
      setTimeout(() => {
        setIsDownloading(false);
        isDownloadingRef.current = false;
      }, 100);
    }
  }, [employeeLogsDataToDownload, isDownloading, employee, fromDate, toDate]);

  const handleClose = useCallback(() => {
    // Don't reset if we're in the middle of downloading
    if (!isDownloading) {
      setEmployee("");
      setProject("");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      isDownloadingRef.current = false;
      onClose();
    }
  }, [onClose, isDownloading]);

  return (
    <Dialog open={isOpen} onClose={handleClose} fullWidth maxWidth="sm">
      <DialogTitle>Download Logs</DialogTitle>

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

          {/* Project Dropdown */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth variant="outlined" margin="normal">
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
            />
          </Grid>

          <Grid item xs={12}>
            <Typography sx={{ color: "red", marginLeft: 1 }}>
              This logs file will be downloaded in Excel format.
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
          Close
        </Button>
        <Button
          onClick={handleFetchLogs}
          variant="contained"
          color="primary"
          disabled={!isFormValid || isDownloading}
        >
          {isDownloading ? "Downloading..." : "Download"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default DownloadLogsAllEmployee;
