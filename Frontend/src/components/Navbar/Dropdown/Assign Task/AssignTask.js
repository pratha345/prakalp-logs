import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  Box,
  Checkbox,
} from "@mui/material";
import "./AssignTask.css";
import axios from "axios";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { toast } from "react-toastify";
import DeleteAssignTask from "./DeleteAssignTask";
import AssignMultipleTaskDialog from "../AssignMultipleTaskDialog";
import { useSelector } from "react-redux";

const theme = createTheme({
  typography: {
    fontFamily: "Nunito, sans-serif",
  },
});

// Move formattedEmployees outside component - it doesn't need to be a hook
const formattedEmployees = (data) => {
  const selectAllObject = {
    id: 0,
    name: "Select All",
    checked: false,
  };

  const employeeNames = data.map(employee => ({
    id: employee.id,
    name: employee.Name,
    checked: false,
  }));

  // Initial sort employees alphabetically
  employeeNames.sort((a, b) => a.name.localeCompare(b.name));

  return [selectAllObject, ...employeeNames];
};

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
  const [selectedEmployeeId, setSelectedEmployeeId] = useState([]);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState("");
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [date, setDate] = useState(new Date().toISOString().substr(0, 10));
  const [activity, setActivity] = useState("");
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [sortedEmployees, setSortedEmployees] = useState([]);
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
  const [allEmployeesSelected, setAllEmployeesSelected] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);
  const [sortedSelectedEmployees, setSortedSelectedEmployees] = useState([]);

  const editAssignTaskMode = useSelector((state) => state.task_overview.editAssignTask);
  const [showAssignSubtaskModal, setAssignSubtaskModal] = useState(false);

  // Determine if we should show single employee view
  // Show single employee field when:
  // 1. There's a default employee (empid) - always show as single disabled field
  // 2. Only one employee selected and not in edit mode
  const shouldShowSingleEmployee = empid ||
    (selectedEmployeeId.length === 1 && !editAssignTaskMode);

  // Memoize sorting functions to prevent recreation on every render
  const sortEmployeesForDisplay = useMemo(() => {
    return (employeesList) => {
      if (!employeesList || employeesList.length === 0) return [];

      // Separate checked and unchecked employees
      const checkedEmployees = employeesList
        .filter(emp => emp.checked && emp.id !== 0)
        .sort((a, b) => a.name.localeCompare(b.name));

      const uncheckedEmployees = employeesList
        .filter(emp => !emp.checked && emp.id !== 0)
        .sort((a, b) => a.name.localeCompare(b.name));

      // Get Select All (always first)
      const selectAll = employeesList.find(emp => emp.id === 0);

      // Return: Select All, then checked employees, then unchecked employees
      return selectAll ? [selectAll, ...checkedEmployees, ...uncheckedEmployees] : [...checkedEmployees, ...uncheckedEmployees];
    };
  }, []);

  // Memoize sort selected employees function
  const sortSelectedEmployees = useMemo(() => {
    return (employeesList) => {
      return employeesList
        .filter(emp => emp.checked && emp.id !== 0)
        .sort((a, b) => a.name.localeCompare(b.name));
    };
  }, []);

  const handleMoveExistingTask = useCallback(() => {
    // Only check for employee selection if there's no default employee (empid)
    if (!empid) {
      const checkEmployeeSelected = employees.every((element) => element.checked === false);

      if (checkEmployeeSelected === true && employees.length > 2) {
        toast.warn("Please select some of the employees");
        return;
      }
    }

    if (!selectedTask) {
      toast.error("Please select a task.");
      return;
    }
    if (!selectedEmployeeId || selectedEmployeeId.length === 0) {
      toast.error("Please select an employee.");
      return;
    }
    if (!activity.trim()) {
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

    const payload = {
      valuetask: selectedTask,
      taskName,
      projectName: selectedProject,
      employeeId: selectedEmployeeId,
      sendEmail,
      updateTask: true,
      oldTiming: timingId,
      newTiming: newTimingSeconds,
      oldAssignDate: tasktimeemp,
      newAssignDate: date,
      oldActivity: Activity,
      newActivity: activity,
      token: localStorage.getItem("token"),
    };

    axios
      .post(`${process.env.REACT_APP_API_BASE_URL}/assignTask`, payload)
      .then((response) => {
        onSaveFetchProjects();
        toast.success(response.data);
      })
      .catch((error) => {
        console.error("Error assigning task:", error);
        toast.error("Failed to assign task. Please try again.");
      })
      .finally(() => {
        setSelectedProject([]);
        setSelectedEmployeeId([]);
        setSelectedEmployeeName("");
        setHours(0);
        setMinutes(0);
        setNewAssignDate(new Date().toISOString().substr(0, 10));
        setNewActivity("");
        setActivity("");
        setSelectedTask("");
        setSendEmail(false);
        setUpdateTask(false);
        onSaveFetchProjects();
        onClose();
      });
  }, [empid, employees, selectedTask, activity, hours, minutes, tasks, selectedProject, selectedEmployeeId, sendEmail, timingId, tasktimeemp, date, Activity, onSaveFetchProjects, onClose]);

  const handleSave = useCallback(() => {
    // Only check for employee selection if there's no default employee (empid)

    if (tasktimeemp === date) {
      handleMoveExistingTask();
      return;
    }


    if (!empid) {
      const checkEmployeeSelected = employees.every((element) => element.checked === false);

      if (checkEmployeeSelected === true && employees.length > 2) {
        toast.warn("Please select some of the employees");
        return;
      }
    }

    if (!selectedTask) {
      toast.error("Please select a task.");
      return;
    }
    if (!selectedEmployeeId || selectedEmployeeId.length === 0) {
      toast.error("Please select an employee.");
      return;
    }
    if (!activity.trim()) {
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

    const payload = {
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
      .post(`${process.env.REACT_APP_API_BASE_URL}/assignTask`, payload)
      .then((response) => {
        onSaveFetchProjects();
        toast.success(response.data);
      })
      .catch((error) => {
        console.error("Error assigning task:", error);
        toast.error("Failed to assign task. Please try again.");
      })
      .finally(() => {
        setSelectedProject([]);
        setSelectedEmployeeId([]);
        setSelectedEmployeeName("");
        setHours(0);
        setMinutes(0);
        setNewAssignDate(new Date().toISOString().substr(0, 10));
        setNewActivity("");
        setActivity("");
        setSelectedTask("");
        setSendEmail(false);
        setUpdateTask(false);
        onSaveFetchProjects();
        onClose();
      });
  }, [empid, employees, selectedTask, activity, hours, minutes, tasks, selectedProject, selectedEmployeeId, sendEmail, updateTask, timingId, tasktimeemp, date, Activity, onSaveFetchProjects, onClose]);

  const handleClose = useCallback(() => {
    setSelectedProject("");
    setSelectedEmployeeId([]);
    setSelectedEmployeeName("");
    setHours(0);
    setMinutes(0);
    setDate(new Date().toISOString().substr(0, 10));
    setActivity("");
    setSelectedTask("");
    setSendEmail(false);
    setUpdateTask(false);
    onClose();
  }, [onClose]);

  // Fetch projects and employees only once on mount
  useEffect(() => {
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

    const fetchEmployees = async () => {
      try {
        const response = await axios.post(
          `${process.env.REACT_APP_API_BASE_URL}/empDropdown`,
          {
            token: localStorage.getItem("token"),
          }
        );

        const data = formattedEmployees(response.data);

        if (data.length === 2) {
          setSelectedEmployeeId([data[1].id]);
          setSelectedEmployeeName(data[1].name);
        }

        setEmployees(data);
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };

    fetchProjects();
    fetchEmployees();
  }, []);

  // Handle initial data population - optimized to prevent infinite loops
  useEffect(() => {
    if (projectData) {
      setSelectedProject(projectData);
      setRemoveTask(true);
    }
    if (taskData) {
      setSelectedTask(taskData);
    }
    if (tasktimeemp) {
      setOldAssignDate(tasktimeemp);
      setDate(tasktimeemp);
      setNewAssignDate(tasktimeemp);
    }
    if (Activity) {
      setActivity(Activity);
      setOldActivity(Activity);
      setNewActivity(Activity);
    }
    if (timingId) {
      const h = Math.floor(timingId / 3600);
      const m = Math.floor((timingId % 3600) / 60);

      const formattedH = h < 10 ? "0" + h : h;
      const formattedM = m < 10 ? "0" + m : m;

      setHours(formattedH);
      setMinutes(formattedM);
    }
  }, [projectData, taskData, tasktimeemp, Activity, timingId]);

  // Handle empid separately to avoid infinite loops with employees
  useEffect(() => {
    if (empid && employees.length > 0) {
      const selectedEmployee = employees.find(
        (emp) => String(emp.id) === String(empid)
      );
      if (selectedEmployee) {
        setSelectedEmployeeId([empid]);
        setSelectedEmployeeName(selectedEmployee.name);

        // Mark the employee as checked in the employees array
        setEmployees(prev =>
          prev.map(emp =>
            String(emp.id) === String(empid)
              ? { ...emp, checked: true }
              : emp
          )
        );
      }
    }
  }, [empid, employees.length]); // Only depend on empid and length, not entire employees array

  // Fetch tasks when project changes
  useEffect(() => {
    if (selectedProject) {
      axios
        .get(`${process.env.REACT_APP_API_BASE_URL}/task`, {
          params: {
            projectName: selectedProject,
          },
        })
        .then((response) => {
          if (Array.isArray(response.data)) {
            setTasks(response.data);
          } else {
            console.error("Received data is not an array:", response.data);
          }
        })
        .catch((error) => {
          console.error("Error fetching tasks:", error);
        });
    }
  }, [selectedProject]);

  // Update sorted employees display whenever employees change
  // Optimized to prevent unnecessary updates
  useEffect(() => {
    const sorted = sortEmployeesForDisplay(employees);
    const sortedSelected = sortSelectedEmployees(employees);

    setSortedEmployees(prev => {
      // Only update if actually different
      if (JSON.stringify(prev) === JSON.stringify(sorted)) return prev;
      return sorted;
    });

    setSortedSelectedEmployees(prev => {
      // Only update if actually different
      if (JSON.stringify(prev) === JSON.stringify(sortedSelected)) return prev;
      return sortedSelected;
    });
  }, [employees, sortEmployeesForDisplay, sortSelectedEmployees]);

  const handleOpenDeleteAssignTask = useCallback(() => {
    setDeleteAssignTaskOpen(true);
  }, []);

  const handleCloseDeleteAssignTask = useCallback(() => {
    setDeleteAssignTaskOpen(false);
  }, []);

  // Optimized checkEmployeeHandler with batched state updates
  const checkEmployeeHandler = useCallback((id, event) => {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }

    setEmployees(prev => {
      let updated;

      // Select / Deselect All
      if (id === 0) {
        const allChecked = prev.every(emp => emp.checked);
        updated = prev.map(emp => ({
          ...emp,
          checked: !allChecked
        }));
      }
      // Single employee toggle
      else {
        updated = prev.map(emp =>
          emp.id === id
            ? { ...emp, checked: !emp.checked }
            : emp
        );
      }

      // Calculate derived state
      const selectedEmployeeIds = updated
        .filter(emp => emp.checked && emp.id !== 0)
        .map(emp => emp.id);

      const allSelected =
        updated.length > 0 &&
        updated.filter(emp => emp.id !== 0).every(emp => emp.checked);

      // Batch state updates
      requestAnimationFrame(() => {
        setSelectedEmployeeId(selectedEmployeeIds);
        setAllEmployeesSelected(allSelected);
      });

      return updated;
    });
  }, []);

  // Custom render value for the Select component
  const renderValue = useCallback(() => {
    if (allEmployeesSelected) {
      return "All Employees Selected";
    }

    const selectedEmployees = sortedSelectedEmployees.map(emp => emp.name);

    if (selectedEmployees.length === 0) {
      return "Select Employees";
    }

    // Show first 3 names and count for more
    if (selectedEmployees.length > 3) {
      return `${selectedEmployees.slice(0, 3).join(", ")} + ${selectedEmployees.length - 3} more`;
    }

    return selectedEmployees.join(", ");
  }, [allEmployeesSelected, sortedSelectedEmployees]);

  // Handle click on MenuItem to prevent dropdown from closing
  const handleMenuItemClick = useCallback((employeeId, event) => {
    event.preventDefault();
    event.stopPropagation();
    checkEmployeeHandler(employeeId, event);
  }, [checkEmployeeHandler]);

  // Handle checkbox click
  const handleCheckboxClick = useCallback((employeeId, event) => {
    event.stopPropagation();
    checkEmployeeHandler(employeeId, event);
  }, [checkEmployeeHandler]);

  // Get the employee name to display in single employee view
  const getSingleEmployeeName = useCallback(() => {
    if (selectedEmployeeName) {
      return selectedEmployeeName;
    }

    if (selectedEmployeeId.length === 1) {
      const employee = employees.find(emp => emp.id === selectedEmployeeId[0]);
      return employee ? employee.name : '';
    }

    if (empid && employees.length) {
      const employee = employees.find(emp => String(emp.id) === String(empid));
      return employee ? employee.name : '';
    }

    return '';
  }, [selectedEmployeeName, selectedEmployeeId, employees, empid]);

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
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: 3,
            pt: 2,
          }}
        >
          <DialogTitle
            id="assigntask"
            sx={{
              textAlign: "left",
              fontFamily: "Nunito",
              color: "#4e73df",
              fontWeight: 700,
              fontSize: "2rem",
              p: 0,
            }}
          >
            {editAssignTaskMode === true ? (
              <span>Edit Assign Task</span>
            ) : (
              <span>Assign Task</span>
            )}
          </DialogTitle>

          <Button
            sx={{
              backgroundColor: "orange",
              color: "white",
              "&:hover": {
                backgroundColor: "#e69500",
              },
            }}
            onClick={() => setAssignSubtaskModal(true)}
          >
            Assign multiple subtask
          </Button>
        </Box>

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
                style={{ fontFamily: "Nunito", width: "100%" }}
              >
                {tasks.map((task, index) => (
                  <MenuItem key={index} value={task.id}>
                    {task.TaskName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Employee Selection - Show single employee TextField when editing or when only one employee */}
            {shouldShowSingleEmployee ? (
              <TextField
                label="Selected Employee"
                size="small"
                value={getSingleEmployeeName()}
                style={{ fontFamily: "Nunito", width: "100%", minWidth: "200px", flex: "1" }}
                disabled
              />
            ) : (
              <FormControl style={{ minWidth: "200px", flex: "1" }}>
                <Select
                  size="small"
                  displayEmpty
                  multiple
                  open={selectOpen}
                  onOpen={() => setSelectOpen(true)}
                  onClose={() => setSelectOpen(false)}
                  value={sortedSelectedEmployees.map(emp => emp.id)}
                  renderValue={renderValue}
                  MenuProps={{
                    disableAutoFocusItem: true,
                    PaperProps: {
                      style: {
                        maxHeight: 300,
                      },
                    },
                    onClick: (e) => e.stopPropagation(),
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectOpen(true);
                  }}
                >
                  {sortedEmployees.map(employee => (
                    <MenuItem
                      key={employee.id}
                      value={employee.id}
                      dense
                      sx={{ padding: "2px 8px" }}
                      onClick={(e) => handleMenuItemClick(employee.id, e)}
                    >
                      <Checkbox
                        size="small"
                        checked={employee.checked}
                        onClick={(e) => handleCheckboxClick(employee.id, e)}
                        sx={{ padding: "4px" }}
                      />
                      <span style={{ marginLeft: "4px" }}>{employee.name}</span>
                      {employee.id === 0 && sortedSelectedEmployees.length > 0 && (
                        <span style={{
                          marginLeft: "8px",
                          fontSize: "0.75rem",
                          color: "#666",
                          fontStyle: "italic"
                        }}>
                          ({sortedSelectedEmployees.length} selected)
                        </span>
                      )}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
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

          {(selectedEmployeeId.length > 0 || selectedEmployeeName || empid) && (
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
                    minWidth: "150px",
                  }}
                >
                  Time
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
                  display: 'flex',
                  flexWrap: 'wrap',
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
              </div>
            </>
          )}
        </DialogContent>
        <DialogActions
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            paddingBottom: '1rem',
            paddingRight: '1rem',
            paddingLeft: '1rem'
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

          {editAssignTaskMode && (
            <Button
              style={{
                fontFamily: "Nunito",
                backgroundColor: "#7C3AED",
                color: "#FFFFFF",
                textTransform: "none",
              }}
              onClick={handleMoveExistingTask}
            >
              Move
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

      {showAssignSubtaskModal && (
        <AssignMultipleTaskDialog
          open={showAssignSubtaskModal}
          onClose={() => setAssignSubtaskModal(false)}
          onSaveFetchProjects={onSaveFetchProjects}
        />
      )}
    </ThemeProvider>
  );
};

// Wrap with React.memo to prevent unnecessary rerenders from parent
export default React.memo(AssignTaskDialog);