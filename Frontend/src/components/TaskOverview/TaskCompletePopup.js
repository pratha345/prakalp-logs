import React, { useState, useEffect } from "react";
import axios from "axios";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  TextField,
  Button,
  Checkbox,
  FormControlLabel,
  Box,
  InputLabel,
  InputAdornment,
} from "@mui/material";
import { toast } from "react-toastify";

const TaskCompletePopup = ({
  open,
  task,
  handleClose,
  completionTime,
  timingId,
  completionLog,
  completionStatus,
  fetchTaskTimings,
  onSaveFetchProjects
}) => {
  const [taskComplete, setTaskComplete] = useState(false);
  const [taskInProgress, setTaskInProgress] = useState(false);
  const [taskNotComplete, setTaskNotComplete] = useState(false);
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [log, setLog] = useState("");




  useEffect(() => {
    if (completionTime) {
      const seconds2hrmin = (ss) => {
        const h = Math.floor(ss / 3600); // Total hours
        const m = Math.floor((ss % 3600) / 60); // Remaining minutes

        const formattedH = h < 10 ? "0" + h : h;
        const formattedM = m < 10 ? "0" + m : m;

        setHours(formattedH);
        setMinutes(formattedM);
      };
      seconds2hrmin(completionTime);
    }
    if (completionLog) {
      setLog(completionLog);
    }
    if (completionStatus == "1") {
      setTaskComplete(true);
    }
    if (completionStatus == "2") {
      setTaskInProgress(true);
    }
  }, [completionTime, completionLog, completionStatus]);

  const theme = createTheme({
    typography: {
      fontFamily: "Nunito, sans-serif",
    },
  });

  const handleTaskCompleteChange = () => {
    setTaskComplete(!taskComplete);
    setTaskInProgress(false);
    setTaskNotComplete(false);
  };

  const handleTaskInProgressChange = () => {
    setTaskInProgress(!taskInProgress);
    setTaskComplete(false);
    setTaskNotComplete(false);
  };

  const handleTaskNotCompleteChange = () => {
    setTaskNotComplete(!taskNotComplete);
    setTaskComplete(false);
    setTaskInProgress(false);
  };

  const handleSaveClick = async () => {
    const token = localStorage.getItem("token");
    const taskCompleteData = {
      id: timingId,
      min: minutes,
      hr: hours,
      msg: log,
      tid: Number(task.taskId) || task.id,
      isChecked: taskComplete,
      isChecked2: taskInProgress,
      isChecked3: taskNotComplete,
      token: token,
    };

    if (
      (hours === "" && minutes === "") ||
      (hours == 0 && minutes == 0) ||
      hours > 8 ||
      minutes > 59
    ) {
      toast.error(
        "Please cpheck time format (hr less than 8 and min less than 59)"
      );
      return;
    } else if (log === "") {
      toast.error("Please enter log with no special character");
      return;
    } else if (taskComplete === false && taskInProgress === false) {
      toast.error("Please select a task status.");
      return;
    } else {
      try {
        const response = await axios.post(
          `${process.env.REACT_APP_API_BASE_URL}/completeTask`,
          taskCompleteData
        );
        if (response.data === "Success") {
          fetchTaskTimings();
          toast.success("Changes saved successfully.");
          onSaveFetchProjects();
          setTimeout(handleClose, 2500);
        } else {
          toast.error("Error saving task data");
        }
      } catch (error) {
        toast.error("Error saving task data");
      }
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="time-complete-title"
        maxWidth="sm"
        fullWidth
        sx={{
          top: "0%",
          "& .MuiDialog-paper": {
            width: "90vw",
            maxWidth: "500px",
          },
        }}
      >
        <DialogTitle
          id="time-complete-title"
          style={{
            textAlign: "left",
            fontFamily: "Nunito",
            color: "#4e73df",
            fontWeight: 700,
            fontSize: "2rem",
            padding: 0,
            marginTop: "1rem",
            marginLeft: "1rem",
          }}
        >
          Time taken To Complete Task
          <hr style={{ margin: "0.3rem 0" }} />
        </DialogTitle>
        <DialogContent>
          <Grid container>
            <Grid item xs={12}>
              <InputLabel
                style={{
                  fontFamily: "Nunito",
                  color: "black",
                  fontWeight: 700,
                  fontSize: "1rem",
                }}
              >
                Time Taken
              </InputLabel>
            </Grid>
            <Box
              display="flex"
              flexWrap="wrap"
              alignItems="center"
              justifyContent="flex-start"
              style={{ width: "100%", gap: "0.5rem", marginTop: "0.5rem" }}
            >
              <input type="hidden" id="inputidhide" />
              <TextField
                style={{
                  flex: "1 1 40%",
                  minWidth: "100px",
                  maxWidth: "150px",
                }}
                margin="dense"
                id="addprojhr"
                size="small"
                type="number"
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end" style={{ outline: "none" }}>
                      Hr
                    </InputAdornment>
                  ),
                  style: {
                    fontFamily: "Nunito",
                    color: "black",
                    fontWeight: 700,
                    fontSize: "1rem",
                  },
                  inputProps: {
                    min: 0,
                    max: 12,
                    style: { padding: "1rem" },
                  },
                }}
              />
              <TextField
                style={{
                  flex: "1 1 40%",
                  minWidth: "100px",
                  maxWidth: "150px",
                }}
                margin="dense"
                id="addprojmin"
                type="number"
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end" style={{ outline: "none" }}>
                      Min
                    </InputAdornment>
                  ),
                  style: {
                    fontFamily: "Nunito",
                    color: "black",
                    fontWeight: 700,
                    fontSize: "1rem",
                  },
                  inputProps: {
                    min: 0,
                    max: 59,
                    style: { padding: "1rem" },
                  },
                }}
              />
            </Box>

            <Grid item xs={12} style={{ marginTop: "1rem" }}>
              <Box
                display="flex"
                flexWrap="wrap"
                justifyContent="flex-start"
                alignItems="center"
                style={{ gap: "0.5rem" }}
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={taskComplete}
                      onChange={handleTaskCompleteChange}
                      name="taskComplete"
                      color="primary"
                    />
                  }
                  label="Task Complete"
                  style={{
                    backgroundColor: "#04FF00",
                    borderRadius: "2rem",
                    padding: "0.2rem 0.8rem",
                    fontFamily: "Nunito, sans-serif",
                  }}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={taskInProgress}
                      onChange={handleTaskInProgressChange}
                      name="taskInProgress"
                      color="primary"
                    />
                  }
                  label="Task in Progress"
                  style={{
                    backgroundColor: "#FFFF00",
                    borderRadius: "2rem",
                    padding: "0.2rem 0.8rem",
                    fontFamily: "Nunito, sans-serif",
                  }}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={taskNotComplete}
                      onChange={handleTaskNotCompleteChange}
                      name="taskNotComplete"
                      color="primary"
                    />
                  }
                  label="Task not Complete"
                  style={{
                    backgroundColor: "#FF0000",
                    borderRadius: "2rem",
                    padding: "0.2rem 0.8rem",
                    fontFamily: "Nunito, sans-serif",
                    display: "none",
                  }}
                />
              </Box>
            </Grid>

            <Grid item xs={12} style={{ marginTop: "1rem" }}>
              <TextField
                margin="dense"
                variant="outlined"
                label="Logs"
                placeholder="Data logs and part number issue"
                value={log}
                onChange={(e) => setLog(e.target.value)}
                multiline
                fullWidth
                InputProps={{
                  style: {
                    fontFamily: "Nunito, sans-serif",
                    fontSize: "1rem",
                  },
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button
            style={{
              fontFamily: "Nunito",
              backgroundColor: "red",
              color: "white",
              minWidth: "80px",
              fontSize: "0.9rem",
            }}
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            style={{
              fontFamily: "Nunito",
              backgroundColor: "#1cc88a",
              color: "white",
              minWidth: "80px",
              fontSize: "0.9rem",
            }}
            onClick={handleSaveClick}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default TaskCompletePopup;
