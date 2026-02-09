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

  /* ================= DATE HELPERS ================= */

  const getFirstDateOfCurrentMonth = useCallback(() => {
    const date = new Date();
    date.setDate(1);
    return date.toISOString().split("T")[0];
  }, []);

  const getCurrentDate = useCallback(() => {
    return new Date().toISOString().split("T")[0];
  }, []);

  /* ================= STATE ================= */

  const [employee, setEmployee] = useState("");
  const [fromDate, setFromDate] = useState(getFirstDateOfCurrentMonth());
  const [toDate, setToDate] = useState(getCurrentDate());
  const [isDownloading, setIsDownloading] = useState(false);
  const [employees, setEmployees] = useState([]);

  /* ================= FETCH PROJECT FROM DATE ================= */

  useEffect(() => {
    if (!projectName || !isOpen) return;

    const fetchDownloadLogsFromDate = async () => {
      try {
        const response = await axios.post(
          `${API}/downloadLogsFromDate`,
          { projectName }
        );

        if (response.status === 200) {
          const data = response.data?.results;

          if (data?.fromDate) {
            setFromDate(data.fromDate); // ✅ API-based fromDate
          }
        }
      } catch (error) {
        console.error("Error fetching download logs from date:", error);
      }
    };

    fetchDownloadLogsFromDate();
  }, [projectName, isOpen]);

  /* ================= FETCH EMPLOYEES ================= */

  useEffect(() => {
    if (!isOpen) return;

    const fetchEmployees = async () => {
      try {
        const response = await axios.get(`${API}/getAllEmployees`);
        const data = response.data?.results || [];
        setEmployees([{ id: 0, Name: "All" }, ...data]);
      } catch (error) {
        console.error("Error fetching employees:", error);
        toast.error("Failed to load employees");
        onClose();
      }
    };

    fetchEmployees();
  }, [isOpen, onClose]);

  /* ================= RESET ON OPEN ================= */

  useEffect(() => {
    if (!isOpen) return;

    try {
      const encodedToken = localStorage.getItem("token");
      if (encodedToken) {
        const decoded = Buffer.from(encodedToken, "base64").toString("utf-8");
        const tokenObj = JSON.parse(decoded);
        setEmployee(tokenObj[0]?.Name || "");
      }
    } catch (error) {
      console.error("Token decode error:", error);
      setEmployee("");
    }

    setToDate(getCurrentDate());
    setIsDownloading(false);
    isDownloadingRef.current = false;
  }, [isOpen, getCurrentDate]);

  /* ================= VALIDATION ================= */

  const isDateRangeValid = new Date(fromDate) <= new Date(toDate);

  const isFormValid =
    employee &&
    projectName &&
    fromDate &&
    toDate &&
    isDateRangeValid;

  /* ================= API FETCH ================= */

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
      return response.data?.data || [];
    } catch (error) {
      console.error("Error fetching logs:", error);
      toast.error("Failed to fetch logs data");
      throw error;
    }
  };

  /* ================= DOWNLOAD HANDLER ================= */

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
      const data = await fetchLogsData(
        fromDate,
        toDate,
        employee,
        projectName
      );

      if (data.length > 0) {
        const fileName = `${projectName}_${employee}_Logs_${fromDate}_to_${toDate}`;
        await exportToExcel(data, fileName);
        toast.success("Logs downloaded successfully");
        setAllProjectsLogs([]);
      } else {
        toast.info("No logs found for selected criteria");
      }
    } catch (error) {
      toast.error("Failed to download logs");
    } finally {
      setIsDownloading(false);
      isDownloadingRef.current = false;
    }
  };

  /* ================= CLOSE ================= */

  const handleClose = useCallback(() => {
    if (isDownloading) return;

    setEmployee("");
    setFromDate(getFirstDateOfCurrentMonth());
    setToDate(getCurrentDate());
    setIsDownloading(false);
    isDownloadingRef.current = false;
    setAllProjectsLogs([]);
    onClose();
  }, [onClose, isDownloading, getFirstDateOfCurrentMonth, getCurrentDate]);

  /* ================= UI ================= */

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
          {/* Employee */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth margin="normal">
              <InputLabel>Select Employee</InputLabel>
              <Select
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

          {/* Project */}
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth margin="normal">
              <InputLabel shrink>Project</InputLabel>
              <OutlinedInput
                value={projectName || "No project selected"}
                readOnly
                disabled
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
              error={!isDateRangeValid}
              helperText={!isDateRangeValid && "To date must be after from date"}
              disabled={isDownloading}
            />
          </Grid>

          <Grid item xs={12}>
            <Typography variant="body2" color="text.secondary" fontStyle="italic">
              Logs will be downloaded in Excel format
            </Typography>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isDownloading}>
          Cancel
        </Button>
        <Button
          onClick={handleFetchLogs}
          variant="contained"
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
