import React, { useState, useEffect, useMemo } from "react";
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
  Checkbox,
  ListItemText,
  Divider,
  FormControlLabel,
  Grid,
  Box,
  Typography,
  Tooltip,
  Paper,
  IconButton
} from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { Add, Close, Delete, Remove } from "@mui/icons-material";
import axios from "axios";
import { toast } from "react-toastify";
import { useSelector } from "react-redux";

const theme = createTheme({
  typography: { fontFamily: "Nunito, sans-serif" },
  palette: {
    primary: { main: "#4e73df" },
    success: { main: "#1cc88a" },
    error: { main: "#e74a3b" },
  },
});

const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
  PaperProps: {
    style: {
      maxHeight: ITEM_HEIGHT * 6 + ITEM_PADDING_TOP,
      width: 300,
    },
  },
  autoFocus: false,
};

const AssignMultipleTaskDialog = ({
  open,
  onClose,
  projectData,
  taskData,
  tasktimeemp,
  empid,
  task,
  onSaveFetchProjects,
}) => {

  const [selectedProject, setSelectedProject] = useState("");
  const [selectedTask, setSelectedTask] = useState("");
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [sendEmail, setSendEmail] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [initialAutoSelectDone, setInitialAutoSelectDone] = useState(false);

  const [date, setDate] = useState(new Date().toISOString().substr(0, 10));

  const userName = useSelector((state) => state.profile?.profileDetails?.[0]?.Name);

  // Initialize with today's date
  const getTodayDate = () => new Date().toISOString().split('T')[0];

  const [taskGroups, setTaskGroups] = useState(() => {
    const today = getTodayDate();
    return [
      {
        date: today,
        activity: "",
        employeeId: [],
        hours: 0,
        minutes: 30,
      },
    ];
  });

  useEffect(() => {
    if (open) {
      fetchProjects();
      fetchEmployees();
      setInitialAutoSelectDone(false);
    }
  }, [open]);


  useEffect(() => {
    if (tasktimeemp && open) {
      setTaskGroups(prev =>
        prev.map(group => ({
          ...group,
          date: tasktimeemp, // must be YYYY-MM-DD
        }))
      );
    }
  }, [tasktimeemp, open]);

  // Auto-select employees whose Name matches userName
  useEffect(() => {
    if (userName && employees.length > 0 && !initialAutoSelectDone && open) {
      const matchingEmployeeIds = employees
        .filter(emp => emp.Name === userName)
        .map(emp => emp.id);

      if (matchingEmployeeIds.length > 0) {
        setTaskGroups(prev => prev.map(group => ({
          ...group,
          employeeId: [...matchingEmployeeIds]
        })));
        setInitialAutoSelectDone(true);
      }
    }
  }, [userName, employees, open, initialAutoSelectDone]);

  // Initialize selectedProject with projectData if provided
  useEffect(() => {
    if (projectData && open) {
      setSelectedProject(projectData);
    }
  }, [projectData, open]);

  // Initialize selectedTask with task if provided
  useEffect(() => {
    if (task && task.taskName && open) {
      const syntheticTask = {
        id: task.taskId || `temp-${Date.now()}`,
        TaskName: task.taskName,
      };
      setTasks([syntheticTask]);
      setSelectedTask(syntheticTask.id);
    }
  }, [task, open]);

  // Fetch tasks when selectedProject changes (only if we don't have task prop)
  useEffect(() => {
    if (selectedProject && selectedProject.trim() !== "" && !task) {
      fetchTasks(selectedProject);
    } else if (!task) {
      setTasks([]);
    }
  }, [selectedProject, task]);

  const fetchTasks = async (projectName) => {
    if (!projectName || projectName.trim() === "" || task) {
      if (!task) setTasks([]);
      return;
    }

    setLoadingTasks(true);
    try {
      const res = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/task`,
        {
          params: { projectName: projectName },
        }
      );
      if (Array.isArray(res.data)) {
        setTasks(res.data);
      } else {
        console.error("Invalid tasks data received:", res.data);
        if (!task) setTasks([]);
        toast.error("Invalid tasks data received");
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
      if (!task) setTasks([]);
      toast.error(`Error fetching tasks: ${error.message}`);
    } finally {
      setLoadingTasks(false);
    }
  };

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
      if (Array.isArray(res.data)) {
        setEmployees(res.data);
      } else {
        console.error("Invalid employees data received:", res.data);
        toast.error("Invalid employees data received");
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
      toast.error("Failed to load employees");
    }
  };

  const handleSave = async () => {
    if (!selectedProject || !selectedTask) {
      toast.error("Project and Task must be selected");
      return;
    }

    let taskObj;
    if (task && task.taskName) {
      taskObj = {
        id: selectedTask,
        TaskName: task.taskName,
      };
    } else {
      taskObj = tasks.find((t) => t.id === selectedTask);
    }

    if (!taskObj) {
      toast.error("Invalid task selection");
      return;
    }

    for (let i = 0; i < taskGroups.length; i++) {
      const group = taskGroups[i];
      if (!group.date || !group.activity || group.employeeId.length === 0) {
        toast.error(`Please complete all fields for row ${i + 1}`);
        return;
      }
      if (parseInt(group.hours) === 0 && parseInt(group.minutes) === 0) {
        toast.error(`Hours and minutes cannot both be zero in row ${i + 1}`);
        return;
      }


      if (group.hours > 8) {
        toast.warn("Hours cannot be greater than 8");
        return;
      }
    }

    try {
      const payload = [];
      taskGroups.forEach((group) => {
        const { date, activity, employeeId, hours, minutes } = group;

        employeeId.forEach((empId) => {
          payload.push({
            valuetask: selectedTask,
            taskName: taskObj.TaskName,
            projectName: selectedProject,
            employeeId: empId,
            sendEmail,
            newAssignDate: `${date} 00:00:01`,
            newActivity: activity,
            newTiming: parseInt(hours, 10) * 3600 + parseInt(minutes, 10) * 60,
            token: localStorage.getItem("token"),
          });
        });
      });

      await Promise.all(
        payload.map((data) =>
          axios.post(`${process.env.REACT_APP_API_BASE_URL}/assignTask`, data)
        )
      );

      toast.success("Tasks assigned successfully");
      handleClose();
      onSaveFetchProjects();
    } catch (err) {
      toast.error(err.message || "Failed to assign tasks");
    }
  };

  const getEmployeeFieldLabel = (employeeCount) => {
    if (employeeCount === 1) {
      return "Employee (auto-selected)";
    }
    return "Select Employee(s)";
  };

  const getSortedEmployees = useMemo(() => {
    return (currentGroupIndex) => {
      const currentGroup = taskGroups[currentGroupIndex];
      const selectedEmployeeIds = currentGroup?.employeeId || [];

      // Create a copy of employees array without sorting the original order
      return [...employees].sort((a, b) => {
        const aSelected = selectedEmployeeIds.includes(a.id);
        const bSelected = selectedEmployeeIds.includes(b.id);

        // Selected employees go on top
        if (aSelected !== bSelected) {
          return aSelected ? -1 : 1;
        }

        // Keep original order for non-selected employees
        // Since we're just sorting selected ones to top, the rest maintain relative order
        return 0;
      });
    };
  }, [employees, taskGroups]);


  const isAllSelected = (groupIndex) => {
    const group = taskGroups[groupIndex];
    if (employees.length === 1) {
      return group.employeeId.length === 1 && group.employeeId[0] === employees[0]?.id;
    }
    return group.employeeId.length === employees.length && employees.length > 0;
  };

  const handleSelectAll = (groupIndex) => {
    setTaskGroups((prev) => {
      const updated = [...prev];
      if (isAllSelected(groupIndex)) {
        updated[groupIndex].employeeId = [];
      } else {
        updated[groupIndex].employeeId = employees.map(emp => emp.id);
      }
      return updated;
    });
  };

  const handleAddGroup = () => {
    const today = getTodayDate();

    // Find employees whose Name matches userName
    const matchingEmployeeIds = employees
      .filter(emp => emp.Name === userName)
      .map(emp => emp.id);

    const newGroup = {
      date: today,
      activity: "",
      employeeId: matchingEmployeeIds.length > 0 ? [...matchingEmployeeIds] : [],
      hours: 0,
      minutes: 30,
    };

    setTaskGroups((prev) => [...prev, newGroup]);
  };

  const handleGroupChange = (index, field, value) => {
    setTaskGroups((prev) => {
      const updated = [...prev];

      if (field === "employeeId") {
        if (employees.length === 1) {
          updated[index].employeeId = Array.isArray(value) ? value : [value];
        } else {
          const filteredValue = value.filter(val => val !== "select-all");

          if (value.includes("select-all")) {
            if (isAllSelected(index)) {
              updated[index].employeeId = [];
            } else {
              updated[index].employeeId = employees.map(emp => emp.id);
            }
          } else {
            updated[index].employeeId = filteredValue;
          }
        }
      } else {
        updated[index][field] = value;
      }

      return updated;
    });
  };

  const handleClose = () => {
    setSelectedProject("");
    setSelectedTask("");
    setTasks([]);
    setSendEmail(false);
    setInitialAutoSelectDone(false);
    const today = getTodayDate();
    setTaskGroups([
      {
        date: today,
        activity: "",
        employeeId: [],
        hours: 0,
        minutes: 30,
      },
    ]);
    onClose();
  };

  const handleRemoveGroup = (indexToRemove) => {
    if (taskGroups.length === 1) {
      toast.error("At least one task group is required");
      return;
    }
    setTaskGroups((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleProjectChange = (value) => {
    setSelectedProject(value);
    setSelectedTask("");
    if (!task) {
      setTasks([]);
    }
  };

  const hasTask = task && task.taskName;
  const shouldDisableTaskSelect = hasTask || !selectedProject || loadingTasks;

  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="xl"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            width: '90%',
            maxWidth: '1200px',
            height: '90vh',
            maxHeight: '800px',
          }
        }}
      >
        <DialogTitle
          sx={{
            fontFamily: "Nunito",
            fontWeight: 700,
            fontSize: 28,
            color: "primary.main",
            textAlign: "center",
            pb: 1,
            borderBottom: '1px solid #e0e0e0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'primary.main' }}>
            Assign Tasks
          </Typography>
          <Button
            onClick={handleClose}
            size="small"
            sx={{ minWidth: 'auto', p: 0.5 }}
          >
            <Close />
          </Button>
        </DialogTitle>


        <DialogContent sx={{ p: 3, overflow: 'auto' }}>
          <Paper elevation={0} sx={{ p: 2, mb: 3, bgcolor: '#f8f9fc', borderRadius: 2 }}>
            <Grid container alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                Project & Task Selection
              </Typography>
              {hasTask && (
                <Typography variant="body2" sx={{ color: 'success.main', fontStyle: 'italic' }}>
                  Pre-filled task from selection
                </Typography>
              )}
            </Grid>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small">
                  <InputLabel id="project-label">Project *</InputLabel>
                  <Select
                    labelId="project-label"
                    label="Project *"
                    value={selectedProject}
                    onChange={(e) => handleProjectChange(e.target.value)}
                    disabled={!!projectData}
                  >
                    {projectData ? (
                      <MenuItem value={projectData}>
                        {projectData}
                      </MenuItem>
                    ) : (
                      projects?.map((p, index) => (
                        <MenuItem key={index} value={p}>
                          {p}
                        </MenuItem>
                      ))
                    )}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} md={6}>
                <FormControl fullWidth size="small">
                  <InputLabel id="task-label">Task *</InputLabel>
                  <Select
                    labelId="task-label"
                    label="Task *"
                    value={selectedTask || ""}
                    onChange={(e) => setSelectedTask(e.target.value)}
                    disabled={shouldDisableTaskSelect}
                  >
                    {hasTask || tasks.length <= 1 ? (
                      <MenuItem value={selectedTask}>
                        {task?.taskName || (tasks[0]?.TaskName || "No task available")}
                      </MenuItem>
                    ) : loadingTasks ? (
                      <MenuItem disabled>Loading tasks...</MenuItem>
                    ) : tasks.length > 0 ? (
                      tasks.map((t) => (
                        <MenuItem key={t.id} value={t.id}>
                          {t.TaskName}
                        </MenuItem>
                      ))
                    ) : (
                      <MenuItem disabled>
                        {selectedProject ? "No tasks available" : "Select a project first"}
                      </MenuItem>
                    )}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
            <Box sx={{ mt: 1 }}>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {hasTask ? (
                  `Pre-filled task: "${task.taskName}"`
                ) : loadingTasks ? (
                  "Loading tasks..."
                ) : selectedProject ? (
                  `Tasks for "${selectedProject}": ${tasks.length} found`
                ) : (
                  "Select a project to see tasks"
                )}
              </Typography>
            </Box>
          </Paper>

          <Box sx={{ mb: 3 }}>
            <Grid container alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
                Task Assignments ({taskGroups.length})
              </Typography>
              {employees.length > 0 && employees.length > 1 && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {employees.length} employees available
                </Typography>
              )}
            </Grid>

            {/* Column Headers */}
            <Grid container spacing={2} sx={{ mb: 1, px: 2 }}>
              <Grid item xs={12} sm={6} md={2.5}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#6c757d' }}>
                  Date *
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#6c757d' }}>
                  Activity *
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={2.5}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#6c757d' }}>
                  Employee(s) *
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3} md={1.25}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#6c757d', textAlign: 'center' }}>
                  Hours
                </Typography>
              </Grid>
              <Grid item xs={6} sm={3} md={1.25}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#6c757d', textAlign: 'center' }}>
                  Minutes
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={1.5}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#6c757d', textAlign: 'center' }}>
                  Actions
                </Typography>
              </Grid>
            </Grid>

            {/* Task Groups */}
            {taskGroups.map((group, idx) => {
              const sortedEmployees = getSortedEmployees(idx);
              const allSelected = isAllSelected(idx);
              const hasSingleEmployee = employees.length === 1;

              return (
                <Paper
                  key={idx}
                  elevation={0}
                  sx={{
                    p: 2,
                    mb: 2,
                    border: '1px solid #e0e0e0',
                    borderRadius: 2,
                    '&:hover': {
                      borderColor: 'primary.main',
                      backgroundColor: '#f8f9fe',
                    },
                  }}
                >
                  <Grid container spacing={2} alignItems="center">
                    {/* Date */}
                    <Grid item xs={12} sm={6} md={2.5}>
                      <TextField
                        type="date"
                        value={group.date}
                        size="small"
                        fullWidth
                        onChange={(e) => handleGroupChange(idx, "date", e.target.value)}
                        InputLabelProps={{
                          shrink: true,
                          sx: { fontSize: '0.875rem' }
                        }}
                        sx={{
                          '& .MuiInputBase-input': {
                            py: 0.5,
                            px: 1,
                            fontSize: '0.875rem',
                          }
                        }}
                      />
                    </Grid>

                    {/* Activity */}
                    <Grid item xs={12} sm={6} md={3}>
                      <TextField
                        size="small"
                        label="Activity *"
                        value={group.activity}
                        onChange={(e) => handleGroupChange(idx, "activity", e.target.value)}
                        placeholder="Enter task description"
                        multiline
                        maxRows={3}
                        fullWidth
                        sx={{
                          '& .MuiInputBase-input': {
                            fontSize: '0.875rem',
                            py: 0.5,
                            px: 1,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          },
                          '& .MuiInputLabel-root': {
                            fontSize: '0.875rem',
                          }
                        }}
                      />
                    </Grid>

                    {/* Employees */}
                    <Grid item xs={12} sm={6} md={2.5}>
                      <FormControl fullWidth size="small">
                        <InputLabel>{getEmployeeFieldLabel(employees.length)}</InputLabel>
                        {hasSingleEmployee ? (
                          <Select
                            value={group.employeeId[0] || ""}
                            onChange={(e) => handleGroupChange(idx, "employeeId", [e.target.value])}
                            label={getEmployeeFieldLabel(employees.length)}
                            sx={{
                              bgcolor: 'action.disabledBackground',
                              '& .MuiSelect-select': {
                                py: 0.5,
                                fontSize: '0.875rem',
                              }
                            }}
                          >
                            {sortedEmployees.map((emp) => (
                              <MenuItem
                                key={emp.id}
                                value={emp.id}
                                sx={{
                                  py: 0.5,
                                  minHeight: 'auto',
                                  fontSize: '0.875rem'
                                }}
                              >
                                {emp.Name}
                              </MenuItem>
                            ))}
                          </Select>
                        ) : (
                          <Select
                            multiple
                            value={group.employeeId}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (value.includes("select-all")) {
                                handleSelectAll(idx);
                              } else {
                                handleGroupChange(idx, "employeeId", value);
                              }
                            }}
                            label={getEmployeeFieldLabel(employees.length)}
                            sx={{
                              '& .MuiSelect-select': {
                                py: 0.5,
                                fontSize: '0.875rem',
                                whiteSpace: 'normal',
                                wordBreak: 'break-word',
                                lineHeight: 1.4,
                              }
                            }}
                            renderValue={(selected) => {
                              if (selected.length === 0) return "Select employees";
                              if (selected.length === employees.length) return "All employees";

                              return employees
                                .filter(emp => selected.includes(emp.id))
                                .map(emp => emp.Name)
                                .join(", ");
                            }}
                            MenuProps={{
                              ...MenuProps,
                              PaperProps: { style: { maxHeight: 300 } }
                            }}
                          >
                            <MenuItem
                              key="select-all"
                              value="select-all"
                              sx={{
                                py: 0.5,
                                minHeight: 'auto',
                                bgcolor: allSelected ? 'primary.light' : 'transparent',
                                '&:hover': { bgcolor: 'action.hover' },
                              }}
                            >
                              <Checkbox
                                checked={allSelected}
                                indeterminate={group.employeeId.length > 0 && group.employeeId.length < employees.length}
                                size="small"
                                sx={{ p: 0.5 }}
                              />
                              <ListItemText
                                primary={`Select All (${employees.length})`}
                                primaryTypographyProps={{
                                  fontSize: '0.875rem',
                                  fontWeight: 'bold'
                                }}
                              />
                            </MenuItem>
                            <Divider sx={{ my: 0 }} />
                            {sortedEmployees.map((emp) => (
                              <MenuItem
                                key={emp.id}
                                value={emp.id}
                                sx={{
                                  py: 0.5,
                                  minHeight: 'auto'
                                }}
                              >
                                <Checkbox
                                  checked={group.employeeId.includes(emp.id)}
                                  size="small"
                                  sx={{ p: 0.5 }}
                                />
                                <ListItemText
                                  primary={emp.Name}
                                  primaryTypographyProps={{
                                    fontSize: '0.875rem',
                                    fontWeight: group.employeeId.includes(emp.id) ? 'bold' : 'normal',
                                    color: group.employeeId.includes(emp.id) ? 'primary.main' : 'inherit',
                                    noWrap: true
                                  }}
                                />
                              </MenuItem>
                            ))}
                          </Select>
                        )}
                      </FormControl>
                    </Grid>

                    {/* Hours - MEDIUM COMPACT */}
                    <Grid item xs={6} sm={3} md={1.25}>
                      <TextField
                        type="number"
                        size="small"
                        value={group.hours}
                        onChange={(e) => handleGroupChange(idx, "hours", e.target.value)}
                        InputProps={{
                          inputProps: {
                            min: 0,
                            max: 24,
                            style: {
                              textAlign: 'center',
                              MozAppearance: 'textfield'
                            }
                          },
                          sx: {
                            '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': {
                              WebkitAppearance: 'none',
                              margin: 0,
                            },
                            '& input[type=number]': {
                              MozAppearance: 'textfield',
                            },
                          },
                          endAdornment: (
                            <InputAdornment position="end" sx={{ fontSize: '0.75rem' }}>
                              hr
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          maxWidth: 100,
                          width: '100%',
                          mx: 'auto',
                          '& .MuiOutlinedInput-root': {
                            '& fieldset': {
                              border: 'none',
                            },
                            '&:hover fieldset': {
                              border: 'none',
                            },
                            '&.Mui-focused fieldset': {
                              border: 'none',
                            },
                          },
                          '& .MuiOutlinedInput-input': {
                            padding: '4px 6px',
                            fontSize: '0.875rem',
                            textAlign: 'center',
                          },
                        }}
                      />
                    </Grid>

                    {/* Minutes - MEDIUM COMPACT */}
                    <Grid item xs={6} sm={3} md={1.25}>
                      <TextField
                        type="number"
                        size="small"
                        value={group.minutes}
                        onChange={(e) => handleGroupChange(idx, "minutes", e.target.value)}
                        InputProps={{
                          inputProps: {
                            min: 0,
                            max: 59,
                            style: {
                              textAlign: 'center',
                              MozAppearance: 'textfield'
                            }
                          },
                          sx: {
                            '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': {
                              WebkitAppearance: 'none',
                              margin: 0,
                            },
                            '& input[type=number]': {
                              MozAppearance: 'textfield',
                            },
                          },
                          endAdornment: (
                            <InputAdornment position="end" sx={{ fontSize: '0.75rem' }}>
                              min
                            </InputAdornment>
                          ),
                        }}
                        sx={{
                          maxWidth: 100,
                          width: '100%',
                          mx: 'auto',
                          '& .MuiOutlinedInput-root': {
                            '& fieldset': {
                              border: 'none',
                            },
                            '&:hover fieldset': {
                              border: 'none',
                            },
                            '&.Mui-focused fieldset': {
                              border: 'none',
                            },
                          },
                          '& .MuiOutlinedInput-input': {
                            padding: '4px 6px',
                            fontSize: '0.875rem',
                            textAlign: 'center',
                          },
                        }}
                      />
                    </Grid>

                    {/* Actions */}
                    <Grid item xs={12} sm={6} md={1.5}>
                      <Box sx={{ display: "flex", gap: 0.5, justifyContent: 'center' }}>
                        <Tooltip title="Remove activity">
                          <span>
                            <IconButton
                              onClick={() => handleRemoveGroup(idx)}
                              color="error"
                              size="small"
                              disabled={taskGroups.length === 1}
                              sx={{ p: 0.5 }}
                            >
                              <Remove sx={{ fontSize: 18 }} />
                            </IconButton>
                          </span>
                        </Tooltip>

                        <Tooltip title="Add activity">
                          <IconButton
                            onClick={handleAddGroup}
                            color="primary"
                            size="small"
                            sx={{ p: 0.5 }}
                          >
                            <Add sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Grid>
                  </Grid>
                </Paper>
              );
            })}
          </Box>
        </DialogContent>


        <DialogActions
          sx={{
            p: 3,
            borderTop: '1px solid #e0e0e0',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <FormControlLabel
            control={
              <Checkbox
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                color="primary"
              />
            }
            label={
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                Send email notifications
              </Typography>
            }
          />

          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              onClick={handleClose}
              variant="outlined"
              color="error"
              sx={{ px: 4 }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              variant="contained"
              color="success"
              sx={{ px: 4 }}
              disabled={!selectedProject || !selectedTask}
            >
              Assign Tasks
            </Button>
          </Box>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default AssignMultipleTaskDialog;