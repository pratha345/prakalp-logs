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
  FormControlLabel,
  Checkbox,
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
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedEmployeeName, setSelectedEmployeeName] = useState("");
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [sendEmail, setSendEmail] = useState(false);
  const [taskGroups, setTaskGroups] = useState([
    { date: "", activity: "", hours: 0, minutes: 0 },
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
    if (!selectedProject || !selectedTask || !selectedEmployeeId) {
      toast.error("Project, Task and Employee must be selected");
      return;
    }

    const taskObj = tasks.find((t) => t.id === selectedTask);
    if (!taskObj) {
      toast.error("Invalid task selection");
      return;
    }

    try {
      const payload = taskGroups.map((group, index) => {
        const { date, activity, hours, minutes } = group;

        if (
          !date ||
          !activity ||
          (parseInt(hours) === 0 && parseInt(minutes) === 0)
        ) {
          throw new Error(
            `Please complete all fields for task group #${index + 1}`
          );
        }

        if (parseInt(hours) < 0 || parseInt(minutes) < 0) {
          throw new Error(
            `Hours or minutes cannot be negative in group #${index + 1}`
          );
        }

        return {
          valuetask: selectedTask,
          taskName: taskObj.TaskName,
          projectName: selectedProject,
          employeeId: selectedEmployeeId,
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
      setSelectedEmployeeId("");
      setSelectedEmployeeName("");
      setSendEmail(false);
      setTaskGroups([{ date: "", activity: "", hours: 0, minutes: 0 }]);
      onSaveFetchProjects();
    } catch (err) {
      toast.error(err.message || "Failed to assign tasks");
    }
  };

  const handleAddGroup = () => {
    setTaskGroups((prev) => [
      ...prev,
      { date: "", activity: "", hours: 0, minutes: 0 },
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
    setSelectedEmployeeId("");
    setSelectedEmployeeName("");
    setSendEmail(false);
    setTaskGroups([{ date: "", activity: "", hours: 0, minutes: 0 }]);
    onClose();
  };

  const handleRemoveGroup = (indexToRemove) => {
    setTaskGroups((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  return (
    <ThemeProvider theme={theme}>
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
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
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              margin: "1rem 0",
              justifyContent: "center",
            }}
          >
            <FormControl style={{ minWidth: 200, flex: "1 1 250px" }}>
              <InputLabel sx={{ backgroundColor: "white" }}>Project</InputLabel>
              <Select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                disabled={!!projectData}
                fullWidth
              >
                {projects.map((p, i) => (
                  <MenuItem key={i} value={p}>
                    {p}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl style={{ minWidth: 200, flex: "1 1 250px" }}>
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

            <FormControl style={{ minWidth: 200, flex: "1 1 250px" }}>
              <InputLabel sx={{ backgroundColor: "white" }}>
                Employee
              </InputLabel>
              <Select
                value={selectedEmployeeId}
                onChange={(e) => {
                  const emp = employees.find(
                    (emp) => emp.id === e.target.value
                  );
                  setSelectedEmployeeId(emp?.id || "");
                  setSelectedEmployeeName(emp?.Name || "");
                }}
                disabled={!!empid}
                fullWidth
              >
                {employees.map((emp) => (
                  <MenuItem key={emp.id} value={emp.id}>
                    {emp.Name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>

          {taskGroups.map((group, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: "1rem",
                borderBottom: "1px solid #ccc",
                paddingBottom: "1rem",
                display: "grid",
                gridTemplateColumns:
                  "minmax(150px, 1fr) minmax(200px, 2fr) 120px 120px auto",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <TextField
                type="date"
                value={group.date}
                onChange={(e) => handleGroupChange(idx, "date", e.target.value)}
              />

              <TextField
                label="Activity"
                value={group.activity}
                onChange={(e) =>
                  handleGroupChange(idx, "activity", e.target.value)
                }
              />

              <TextField
                type="number"
                value={group.hours}
                onChange={(e) =>
                  handleGroupChange(idx, "hours", e.target.value)
                }
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">Hr(s)</InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    "& fieldset": { border: "none" },
                  },
                }}
              />

              <TextField
                type="number"
                value={group.minutes}
                onChange={(e) =>
                  handleGroupChange(idx, "minutes", e.target.value)
                }
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">Min(s)</InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    "& fieldset": { border: "none" },
                  },
                }}
              />

              {taskGroups.length > 1 && (
                <Button
                  onClick={() => handleRemoveGroup(idx)}
                  color="error"
                  variant="outlined"
                  style={{ height: "56px" }}
                >
                  Remove
                </Button>
              )}
            </div>
          ))}

          <div style={{ textAlign: "center" }}>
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
