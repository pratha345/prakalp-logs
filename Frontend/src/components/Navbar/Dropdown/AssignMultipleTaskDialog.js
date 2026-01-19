import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  InputAdornment,
} from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import axios from "axios";
import { toast } from "react-toastify";

const theme = createTheme({
  typography: { fontFamily: "Nunito, sans-serif" },
});

const AssignMultipleTaskDialog = ({
  open,
  onClose,
  projectData,
  taskData,
  empid,
  onSaveFetchProjects,
}) => {
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedTask, setSelectedTask] = useState("");
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [sendEmail, setSendEmail] = useState(false);
  const [taskGroups, setTaskGroups] = useState([
    { date: "", activity: "", employeeId: "", hours: 0, minutes: 0 },
  ]);

  useEffect(() => {
    fetchProjects();
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      axios
        .get(`${process.env.REACT_APP_API_BASE_URL}/task`, {
          params: { projectName: selectedProject },
        })
        .then((res) => Array.isArray(res.data) && setTasks(res.data))
        .catch(() => toast.error("Error fetching tasks"));
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const res = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/getProjectNames`
      );
      setProjects(res.data);
    } catch {
      toast.error("Failed to load projects");
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/empDropdown`,
        {
          token: localStorage.getItem("token"),
        }
      );
      setEmployees(res.data);
    } catch {
      toast.error("Failed to load employees");
    }
  };

  const handleSave = async () => {
    if (!selectedProject || !selectedTask) {
      toast.error("Project and Task must be selected");
      return;
    }

    const taskObj = tasks.find((t) => t.id === selectedTask);
    if (!taskObj) {
      toast.error("Invalid task selection");
      return;
    }

    // Check if any row is missing required fields
    for (let i = 0; i < taskGroups.length; i++) {
      const group = taskGroups[i];
      if (!group.date || !group.activity || !group.employeeId) {
        toast.error(`Please complete all fields for row ${i + 1}`);
        return;
      }
      if (parseInt(group.hours) === 0 && parseInt(group.minutes) === 0) {
        toast.error(`Hours and minutes cannot both be zero in row ${i + 1}`);
        return;
      }
    }

    try {
      const payload = taskGroups.map((group, index) => {
        const { date, activity, employeeId, hours, minutes } = group;

        return {
          valuetask: selectedTask,
          taskName: taskObj.TaskName,
          projectName: selectedProject,
          employeeId: employeeId,
          sendEmail,
          newAssignDate: `${date} 00:00:01`,
          newActivity: activity,
          newTiming: parseInt(hours, 10) * 3600 + parseInt(minutes, 10) * 60,
          token: localStorage.getItem("token"),
        };
      });

      await Promise.all(
        payload.map((data) =>
          axios.post(`${process.env.REACT_APP_API_BASE_URL}/assignTask`, data)
        )
      );

      toast.success("Tasks assigned successfully");
      setSelectedProject("");
      setSelectedTask("");
      setSendEmail(false);
      setTaskGroups([{ date: "", activity: "", employeeId: "", hours: 0, minutes: 0 }]);
      onSaveFetchProjects();
    } catch (err) {
      toast.error(err.message || "Failed to assign tasks");
    }
  };

  const handleAddGroup = () => {
    setTaskGroups((prev) => [
      ...prev,
      { date: "", activity: "", employeeId: "", hours: 0, minutes: 0 },
    ]);
  };

  const handleGroupChange = (index, field, value) => {
    setTaskGroups((prev) => {
      const updated = [...prev];
      updated[index][field] = value;
      return updated;
    });
  };

  const handleClose = () => {
    setSelectedProject("");
    setSelectedTask("");
    setSendEmail(false);
    setTaskGroups([{ date: "", activity: "", employeeId: "", hours: 0, minutes: 0 }]);
    onClose();
  };

  const handleRemoveGroup = (indexToRemove) => {
    setTaskGroups((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  return (
    <ThemeProvider theme={theme}>
      <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
        <DialogTitle
          style={{
            fontFamily: "Nunito",
            fontWeight: 700,
            fontSize: 30,
            color: "#4e73df",
            textAlign: "center",
          }}
        >
          Assign Many Subtasks at Once
        </DialogTitle>

        <DialogContent>
          {/* Project and Task Selection */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              margin: "1rem 0 2rem 0",
              justifyContent: "center",
            }}
          >
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel id="project-label">Project</InputLabel>
              <Select
                labelId="project-label"
                label="Project"
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                disabled={!!projectData}
              >
                {projects.map(p => (
                  <MenuItem key={p} value={p}>{p}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" style={{ minWidth: 200 }}>
              <InputLabel sx={{ backgroundColor: "white" }}>Task</InputLabel>
              <Select
                value={selectedTask}
                onChange={(e) => setSelectedTask(e.target.value)}
                disabled={!!taskData}
                fullWidth
              >
                {tasks.map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    {t.TaskName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>

          {/* Task Groups - Each row has: Date, Activity, Employee, Hours, Minutes */}
          {taskGroups.map((group, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: "1rem",
                paddingBottom: "1rem",
                display: "grid",
                gridTemplateColumns: "1.5fr 2fr 2fr 1fr 1fr auto",
                alignItems: "center",
                gap: "1rem",
                borderBottom: idx < taskGroups.length - 1 ? "1px solid #eee" : "none",
              }}
            >
              {/* Date Field */}
              <TextField
                type="date"
                value={group.date}
                size="small"
                onChange={(e) => handleGroupChange(idx, "date", e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{
                  '& .MuiOutlinedInput-input': {
                    padding: '10px 14px'
                  }
                }}
              />

              {/* Activity Field */}
              <TextField
                size="small"
                label="Activity"
                value={group.activity}
                onChange={(e) =>
                  handleGroupChange(idx, "activity", e.target.value)
                }
                sx={{
                  '& .MuiOutlinedInput-input': {
                    padding: '10px 14px'
                  }
                }}
              />

              {/* Employee Field */}
              <FormControl size="small" fullWidth>
                <InputLabel>Employee</InputLabel>
                <Select
                  value={group.employeeId}
                  onChange={(e) => handleGroupChange(idx, "employeeId", e.target.value)}
                  label="Employee"
                  sx={{
                    '& .MuiOutlinedInput-input': {
                      padding: '10px 14px'
                    }
                  }}
                >
                  {employees
                    .slice() // Create a copy to avoid mutating original array
                    .sort((a, b) => a.Name.localeCompare(b.Name)) // Sort by name ascending
                    .map((emp) => (
                      <MenuItem key={emp.id} value={emp.id}>
                        {emp.Name}
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>

              <TextField
                type="number"
                size="small"
                value={group.hours}
                onChange={(e) => handleGroupChange(idx, "hours", e.target.value)}
                InputProps={{
                  inputProps: { min: 0, style: { textAlign: 'center' } },
                  endAdornment: (
                    <InputAdornment position="end">Hr</InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      border: 'none',
                    },
                  },
                  '& .MuiOutlinedInput-input': {
                    padding: '10px 8px',
                    textAlign: 'center'
                  }
                }}
              />

              {/* Minutes Field */}
              <TextField
                type="number"
                size="small"
                value={group.minutes}
                onChange={(e) => handleGroupChange(idx, "minutes", e.target.value)}
                InputProps={{
                  inputProps: { min: 0, max: 59, style: { textAlign: 'center' } },
                  endAdornment: (
                    <InputAdornment position="end">Min</InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      border: 'none',
                    },
                  },
                  '& .MuiOutlinedInput-input': {
                    padding: '10px 8px',
                    textAlign: 'center'
                  }
                }}
              />
              {/* Remove Button */}
              {taskGroups.length > 1 && (
                <Button
                  onClick={() => handleRemoveGroup(idx)}
                  color="error"
                  variant="outlined"
                  size="small"
                  sx={{
                    height: "40px",
                    minWidth: '100px',
                  }}
                >
                  Remove
                </Button>
              )}
            </div>
          ))}

          <div style={{ textAlign: "center", marginTop: "1rem" }}>
            <Button
              onClick={handleAddGroup}
              variant="outlined"
              color="primary"
              style={{ marginBottom: "1rem" }}
            >
              + Add More
            </Button>
          </div>
        </DialogContent>

        <DialogActions
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "1rem",
          }}
        >
          <Button
            onClick={handleClose}
            style={{ backgroundColor: "red", color: "white" }}
          >
            Close
          </Button>
          <Button
            onClick={handleSave}
            style={{ backgroundColor: "#1cc88a", color: "white" }}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default AssignMultipleTaskDialog;