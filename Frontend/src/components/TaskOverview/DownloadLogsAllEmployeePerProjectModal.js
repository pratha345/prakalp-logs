import { useState, useCallback, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { exportToExcel } from "../../utils/excelUtil";
import { Buffer } from "buffer";
import { setAllProjectsLogs } from "../../services/redux/downloadLogsSlice";
import axios from "axios";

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
} from "@mui/material";

const API = process.env.REACT_APP_API_BASE_URL;

const DownloadLogsAllEmployeePerProjectModal = ({
  isOpen,
  onClose,
  projectName,
}) => {
  const isDownloadingRef = useRef(false);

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
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await axios.get(`${API}/getAllEmployees`);
        const data = response.data?.results || [];
        console.log("Employee data is ", data);
        setEmployees([{ id: 0, Name: "All" }, ...data]);
      } catch (error) {
        console.error("Error fetching employees:", error);
        toast.error("Failed to load employees");
        onClose();
      }
    };

    if (isOpen) {
      fetchEmployees();
    }
  }, [isOpen, onClose]);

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

      setProject(projectName || "");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      isDownloadingRef.current = false;
    }
  }, [isOpen, projectName, getFirstDateOfCurrentMonth, getCurrentDate]);

  const fetchLogsData = async (
    from_date,
    to_date,
    employeeName,
    projectName
  ) => {
    try {
      const response = await axios.get(`${API}/getLogsData`, {
        params: {
          from_date,
          to_date,
          employeeName,
          projectName,
        },
      });
      return response.data.data;
    } catch (error) {
      console.error("Error fetching logs:", error);
      toast.error("Failed to fetch logs data");
      throw error; // Re-throw to handle in the main function
    }
  };

  const handleFetchLogs = async () => {

    if (isDownloadingRef.current) {
      console.log("Download already in progress");
      return;
    }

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
      console.log("Fetching logs data...");

      console.log("handleFetchLogs");
      console.log("employee", employee);

      const data = await fetchLogsData(fromDate, toDate, employee, project);

      if (data && data.length > 0) {
        const fileName = `${project}_${employee}Logs_${fromDate}_to_${toDate}`;

        // Direct export after fetching data
        try {
          await exportToExcel(data, fileName);
          console.log("Excel export completed successfully");
          toast.success("Logs downloaded successfully");

          setAllProjectsLogs([]);
        } catch (exportError) {
          console.error("Error in exportToExcel:", exportError);

          // Debug the data structure
          if (data[0]) {
            console.log("Data structure keys:", Object.keys(data[0]));
            console.log("First row sample:", data[0]);
          }

          toast.error("Failed to export to Excel format");
        }
      } else {
        console.log("No logs data found");
        toast.info("No logs found for the selected criteria");
      }
    } catch (error) {
      console.error("Error in handleFetchLogs:", error);
      toast.error("Failed to download logs");
    } finally {
      console.log("Download process completed");
      setIsDownloading(false);
      isDownloadingRef.current = false;
    }
  };

  const handleClose = useCallback(() => {
    if (!isDownloading) {
      setEmployee("");
      setProject("");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      isDownloadingRef.current = false;
      setAllProjectsLogs([]);
      onClose();
    }
  }, [onClose, isDownloading, getFirstDateOfCurrentMonth, getCurrentDate]);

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
        {isDownloading && <CircularProgress size={20} sx={{ ml: 2 }} />}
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
                {employees.map((emp) => (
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
                mt: 1,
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
