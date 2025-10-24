import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  InputAdornment,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import "./AssignTask.css";
import axios from "axios";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { toast } from "react-toastify";
import DeleteAssignTask from "./DeleteAssignTask";
import { ConnectingAirportsOutlined } from "@mui/icons-material";

const theme = createTheme({
  typography: {
    fontFamily: "Nunito, sans-serif",
  },
});

const AssignTaskDialog = ({
  open,
  onClose,
  projectData,
  taskData,
  empid,
  tasktimeemp,
  Activity,
  timingId,
  onSaveFetchProjects,
  task,
}) => {


  const [selectedProject, setSelectedProject] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [selectedEmployeeName, setSelectedEmployeeName] = useState("");
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [date, setDate] = useState(new Date().toISOString().substr(0, 10));
  const [activity, setActivity] = useState("");
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [sendEmail, setSendEmail] = useState(false);
  const [updateTask, setUpdateTask] = useState(false);
  const [selectedTask, setSelectedTask] = useState("");
  const [deleteAssignTaskOpen, setDeleteAssignTaskOpen] = useState(false);
  const [removeTask, setRemoveTask] = useState(false);
  const [oldAssignDate, setOldAssignDate] = useState("");
  const [newAssignDate, setNewAssignDate] = useState(
    new Date().toISOString().substr(0, 10)
  );
  const [oldActivity, setOldActivity] = useState("");
  const [newActivity, setNewActivity] = useState("");

  const handleSave = () => {

    if (!selectedTask) {
      toast.error("Please select a task.");
      return;
    }
    if (!selectedEmployeeId) {
      toast.error("Please select an employee.");
      return;
    }
    if (!activity.trim()) {
      // Ensure activity is not empty
      toast.error("Please enter activity details.");
      return;
    }
    if (hours < 0 || hours > 8 || minutes < 0 || minutes > 59) {
      toast.error("Expected time range: hour (0 - 8); minutes (0 - 59)");
      return;
    }
    if (!hours && !minutes) {
      toast.error("Time is required.");
      return;
    }

    const taskObj = tasks.find((task) => task.id == selectedTask);
    const taskName = taskObj ? taskObj.TaskName : "";
    if (!taskName) {
      toast.error("Selected task name is not available.");
      return;
    }

    const newTimingSeconds =
      parseInt(hours, 10) * 3600 + parseInt(minutes, 10) * 60;
    const newAssignedDatetime = `${newAssignDate} 00:00:01`;

    const data = {
      valuetask: selectedTask,
      taskName,
      projectName: selectedProject,
      employeeId: selectedEmployeeId,
      sendEmail,
      updateTask,
      oldTiming: timingId,
      newTiming: newTimingSeconds,
      oldAssignDate: tasktimeemp,
      newAssignDate: date,
      oldActivity: Activity,
      newActivity: activity,
      token: localStorage.getItem("token"),
    };

    

    axios
      .post(`${process.env.REACT_APP_API_BASE_URL}/assignTask`, data)
      .then((response) => {
        onSaveFetchProjects();
        toast.success(response.data);
      })
      .catch((error) => {
        console.error("Error assigning task:", error);
        toast.error("Failed to assign task. Please try again.");
      })
      .finally(() => {
        setSelectedProject("");
        setSelectedEmployeeId("");
        setSelectedEmployeeName("");
        setHours(0);
        setMinutes(0);
        setNewAssignDate(new Date().toISOString().substr(0, 10));
        setNewActivity("");
        setActivity("");
        setSelectedTask("");
        setSendEmail(false);
        setUpdateTask(false);
      });
  };

  const handleClose = () => {
    setSelectedProject("");
    setSelectedEmployeeId("");
    setSelectedEmployeeName("");
    setHours(0);
    setMinutes(0);
    setDate(new Date().toISOString().substr(0, 10));
    setActivity("");
    setSelectedTask("");
    setSendEmail(false);
    setUpdateTask(false);
    onClose();
  };

  // Select project API
  useEffect(() => {
    fetchProjects();
    fetchEmployees();
  }, []);

  useEffect(() => {
    if (projectData) {
      setSelectedProject(projectData);
      setRemoveTask(true);
    }
    if (taskData) {
      setSelectedTask(taskData);
    }
    if (empid && employees.length) {
      // Ensure employees are loaded before matching
      const selectedEmployee = employees.find(
        (emp) => String(emp.id) === String(empid)
      );
      if (selectedEmployee) {
        setSelectedEmployeeId(empid);
        setSelectedEmployeeName(selectedEmployee.Name);
      }
    }
    if (tasktimeemp) {
      setOldAssignDate(tasktimeemp);
      setDate(tasktimeemp);
      setNewAssignDate(tasktimeemp);
    }
    if (Activity) {
      setActivity(Activity);
      setOldActivity(Activity);
      setNewActivity(Activity); // Default to same value initially
    }
    if (timingId) {
      const seconds2hrmin = (ss) => {
        const h = Math.floor(ss / 3600); // Total hours
        const m = Math.floor((ss % 3600) / 60); // Remaining minutes

        const formattedH = h < 10 ? "0" + h : h;
        const formattedM = m < 10 ? "0" + m : m;

        setHours(formattedH);
        setMinutes(formattedM);
      };
      seconds2hrmin(timingId);
    }
  }, [employees, tasktimeemp, Activity]); // Make sure the effect depends on the 'employees' list

  useEffect(() => {
    if (selectedProject) {
      axios
        .get(`${process.env.REACT_APP_API_BASE_URL}/task`, {
          params: {
            projectName: selectedProject, // Automatically handles encoding
          },
        })
        .then((response) => {
          if (Array.isArray(response.data)) {
            setTasks(response.data); // Populate tasks state with the response data
          } else {
            console.error("Received data is not an array:", response.data);
          }
        })
        .catch((error) => {
          console.error("Error fetching tasks:", error);
        });
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/getProjectNames`
      );
      setProjects(response.data);
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  };

  // API to fetch employees
  const fetchEmployees = async () => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/empDropdown`,
        {
          token: localStorage.getItem("token"),
        }
      );
      setSelectedEmployeeId("");
      setSelectedEmployeeName("");
      setEmployees(response.data);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const handleEmployeeChange = (e) => {
    const selectedId = e.target.value;
    const employee = employees.find((emp) => emp.id === selectedId);
    setSelectedEmployeeId(selectedId);
    setSelectedEmployeeName(employee ? employee.Name : "");
  };

  const handleOpenDeleteAssignTask = () => {
    setDeleteAssignTaskOpen(true); // Open the DeleteAssignTask popup immediately
  };

  const handleCloseDeleteAssignTask = () => {
    setDeleteAssignTaskOpen(false); // Close the DeleteAssignTask popup
  };

  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={onClose}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          style: {
            width: "90vw",
            maxWidth: "900px",
            boxSizing: "border-box",
          },
        }}
      >
        <DialogTitle
          id="assigntask"
          style={{
            textAlign: "left",
            fontFamily: "Nunito",
            color: "#4e73df",
            fontWeight: "700",
            fontSize: "2rem",
          }}
        >
          Assign Task
        </DialogTitle>
        <hr style={{ margin: 0, backgroundColor: "#b2babb" }} />
        <DialogContent>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              marginBottom: "1rem",
            }}
          >
            <FormControl style={{ minWidth: "200px", flex: "1" }}>
              <InputLabel>Select Project</InputLabel>
              <Select
                label="Select Project"
                id="addprojdrop"
                size="small"
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                style={{ fontFamily: "Nunito", width: "100%" }}
              >
                {projects.map((project, index) => (
                  <MenuItem key={index} value={project} dense>
                    {project}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl style={{ minWidth: "200px", flex: "1" }}>
              <InputLabel>Select Task</InputLabel>
              <Select
                label="Select Task"
                id="taskdrop"
                size="small"
                value={selectedTask}
                onChange={(e) => setSelectedTask(e.target.value)}
                disabled={!!taskData}
                style={{ width: "100%" }}
              >
                {tasks.map((task, index) => (
                  <MenuItem key={index} value={task.id}>
                    {task.TaskName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl style={{ minWidth: "200px", flex: "1" }}>
              <InputLabel>Select Employee</InputLabel>
              <Select
                id="selempdrop"
                label="Select Employee"
                size="small"
                value={selectedEmployeeId}
                onChange={handleEmployeeChange}
                disabled={!!empid}
                style={{ fontFamily: "Nunito", width: "100%" }}
              >
                {employees.map((employee) => (
                  <MenuItem key={employee.id} value={employee.id} dense>
                    {employee.Name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>

          <InputLabel
            style={{
              fontFamily: "Nunito",
              color: "#4e73df",
              fontWeight: "700",
              fontSize: "18px",
              marginBottom: "1rem",
              display: "block",
            }}
          >
            Task Details
          </InputLabel>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
              marginBottom: "1rem",
              alignItems: "center",
            }}
          >
            <InputLabel
              style={{
                fontFamily: "Nunito",
                fontWeight: "700",
                fontSize: "18px",
                marginRight: "1rem",
              }}
            >
              Date
            </InputLabel>
            <TextField
              type="date"
              value={date}
              size="small"
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              style={{ flex: "1", minWidth: "200px" }}
            />
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              marginBottom: "1rem",
            }}
          >
            <InputLabel
              style={{
                fontFamily: "Nunito",
                fontWeight: "700",
                fontSize: "18px",
                marginBottom: "0.5rem",
              }}
            >
              Activity
            </InputLabel>
            <TextField
              id="activitytxtfield"
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              placeholder="Enter Activity Name"
              multiline
              rows={2}
              style={{ width: "100%" }}
            />
          </div>

          {selectedEmployeeName && (
            <>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "1rem",
                  alignItems: "center",
                  marginBottom: "1rem",
                }}
              >
                <InputLabel
                  style={{
                    fontFamily: "Nunito",
                    fontWeight: "700",
                    fontSize: "18px",
                  }}
                >
                  {selectedEmployeeName}
                </InputLabel>
                <TextField
                  margin="dense"
                  id="addprojhr"
                  type="number"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">Hr</InputAdornment>
                    ),
                    inputProps: { min: 0, max: 12 },
                    style: {
                      fontFamily: "Nunito",
                      fontWeight: "700",
                      fontSize: "18px",
                    },
                  }}
                  style={{ flex: "1", minWidth: "100px" }}
                />
                <TextField
                  margin="dense"
                  id="addprojmin"
                  type="number"
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">Min</InputAdornment>
                    ),
                    inputProps: { min: 0, max: 59 },
                    style: {
                      fontFamily: "Nunito",
                      fontWeight: "700",
                      fontSize: "18px",
                    },
                  }}
                  style={{ flex: "1", minWidth: "100px" }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "2rem",
                  marginBottom: "1rem",
                }}
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={sendEmail}
                      onChange={(e) => setSendEmail(e.target.checked)}
                      id="send-email-checkbox"
                    />
                  }
                  label="Send Email Notification"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={updateTask}
                      onChange={(e) => setUpdateTask(e.target.checked)}
                    />
                  }
                  label="Update subtask details"
                />
              </div>
            </>
          )}
        </DialogContent>
        <DialogActions
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            padding: "1rem",
          }}
        >
          <Button
            style={{
              fontFamily: "Nunito",
              backgroundColor: "red",
              color: "white",
            }}
            onClick={handleClose}
          >
            Close
          </Button>
          {removeTask && (
            <Button
              style={{
                fontFamily: "Nunito",
                backgroundColor: "#f69000",
                color: "white",
              }}
              onClick={handleOpenDeleteAssignTask}
            >
              Remove
            </Button>
          )}
          {selectedTask && (
            <Button
              style={{
                fontFamily: "Nunito",
                backgroundColor: "#1cc88a",
                color: "white",
              }}
              onClick={handleSave}
            >
              {updateTask ? "Update Task" : "Save Task"}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {deleteAssignTaskOpen && (
        <DeleteAssignTask
          open={deleteAssignTaskOpen}
          handleClose={handleCloseDeleteAssignTask}
          projectData={projectData}
          taskData={taskData}
          empid={empid}
          tasktimeemp={tasktimeemp}
          Activity={Activity}
          timingId={timingId}
          onSaveFetchProjects={onSaveFetchProjects}
          task={task}
        />
      )}
    </ThemeProvider>
  );
};

export default AssignTaskDialog;
