import { useState, useCallback, useEffect } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { exportToExcel } from "../../utils/excelUtil";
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
  FormControlLabel,
  Checkbox,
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

  const getFirstDateOfCurrentMonth = useCallback(() => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split("T")[0];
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
  const [error, setError] = useState(null);
  const [projectNames, setProjectNames] = useState([]);

  const isDateRangeValid = new Date(fromDate) <= new Date(toDate);
  const isFormValid = downloadAllProjects
    ? employee && fromDate && toDate && isDateRangeValid
    : employee && project && fromDate && toDate && isDateRangeValid;



  // useEffect(()=> {

  //   const fetchFromDate = async () => {
  //     try{

  //       const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/projectAssignFromDate`);

  //           if(response.status === 200)
  //           {
  //             console.log("download logs from date", response);
  //           }
  //     }catch(error)
  //     {
  //       console.error("error fetching from date");
  //     }
  //   }

  //   fetchFromDate()

  // })

  useEffect(() => {
    if (isOpen) {
      setEmployee(empName || "");
      setProject("");
      setFromDate(getFirstDateOfCurrentMonth());
      setToDate(getCurrentDate());
      setIsDownloading(false);
      setDownloadAllProjects(false);
      setError(null);
    }
  }, [isOpen, empName, getFirstDateOfCurrentMonth, getCurrentDate]);

  useEffect(() => {
    if (projects && projects.length > 0) {
      const filterProjectNamesFromProjects = projects.map(
        (element) => element.projectName
      );

      setProjectNames(["All", ...filterProjectNamesFromProjects]);
    } else {
      setProjectNames([]);
    }
  }, [projects]);

  const fetchLogsDataToDownload = useCallback(async (params) => {
    try {
      const response = await axios.get(`${API}/getLogsData`, {
        params,
        timeout: 30000, // 30 second timeout
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching logs data:", error);
      throw new Error(
        error.response?.data?.message ||
        "Failed to fetch logs data. Please try again."
      );
    }
  }, []);

  const downloadFetchAllProjectLogsResponse = useCallback(async (data) => {
    try {
      const response = await axios.post(
        `${API}/employee_overview/fetchAllProjectLogsPerEmployee`,
        data,
        { timeout: 30000 } // 30 second timeout
      );
      return response.data;
    } catch (error) {
      console.error("Error fetching all project logs:", error);
      throw new Error(
        error.response?.data?.message ||
        "Failed to fetch all project logs. Please try again."
      );
    }
  }, []);

  const handleDownloadComplete = useCallback(() => {
    setIsDownloading(false);
    setError(null);
  }, []);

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
      let logsData;

      if (project == "All") {
        // Download logs for all projects
        logsData = await downloadFetchAllProjectLogsResponse({
          from_date: fromDate,
          to_date: toDate,
          employeeName: employee,
        });

        // Process the data immediately
        if (logsData?.results?.length > 0) {
          const fileName = `Prakalp_${employee}_AllProjects_Logs_${fromDate}_to_${toDate}`;
          await exportToExcel(logsData.results, fileName);
          toast.success("All project logs downloaded successfully");
        } else {
          toast.info("No logs found for the selected criteria");
        }
      } else {
        // Download logs for single project
        logsData = await fetchLogsDataToDownload({
          from_date: fromDate,
          to_date: toDate,
          employeeName: employee,
          projectName: project,
        });

        if (logsData?.data?.length > 0) {
          const fileName = `Prakalp_${employee}_${project}_Logs_${fromDate}_to_${toDate}`;
          await exportToExcel(logsData.data, fileName);
          toast.success("Logs downloaded successfully");
        } else {
          toast.info("No logs found for the selected criteria");
        }
      }

      handleDownloadComplete();
    } catch (error) {
      console.error("Error downloading logs:", error);
      const errorMessage = error.message || "Failed to download logs";
      setError(errorMessage);
      toast.error(errorMessage);
      handleDownloadComplete();
    }
  };

  // Safety timeout
  useEffect(() => {
    let timer;
    if (isDownloading) {
      timer = setTimeout(() => {
        if (isDownloading) {
          console.warn("Download timeout - resetting state");
          toast.info("Download taking longer than expected. Please try again.");
          handleDownloadComplete();
        }
      }, 45000); // 45 second timeout
    }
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
      setError(null);
      onClose();
    }
  }, [onClose, isDownloading, getFirstDateOfCurrentMonth, getCurrentDate]);

  // const handleCheckboxChange = (event) => {
  //   setDownloadAllProjects(event.target.checked);
  //   if (event.target.checked) {
  //     setProject("");
  //   }
  // };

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
          {isDownloading && <CircularProgress size={20} sx={{ ml: 2 }} />}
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
                {projectNames?.map((proj) => (
                  <MenuItem key={proj} value={proj}>
                    {proj}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* <Grid item xs={12}>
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
          </Grid> */}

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

          {error && (
            <Grid item xs={12}>
              <Typography sx={{ color: "error.main", marginLeft: 1 }}>
                Error: {error}
              </Typography>
            </Grid>
          )}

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
