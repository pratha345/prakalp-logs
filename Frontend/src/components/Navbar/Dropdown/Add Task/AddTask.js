import React, { useState, useEffect } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import {
  Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputAdornment, FormControlLabel, InputLabel, MenuItem, Select,
  TextField, ListItemText,
} from '@mui/material';
import './AddTask.css'
import axios from 'axios';
import { toast } from 'react-toastify';

const theme = createTheme({
  typography: {
    fontFamily: 'Nunito, sans-serif',
  },
});

const AddTaskModal = ({ projectName, open, onClose, onSaveFetchProjects, onTaskSaved }) => {
  const [taskName, setTaskName] = useState('');
  const [lastTask, setLastTask] = useState(false);
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [minAssign, setMinAssign] = useState(0);
  const [assignDate, setAssignDate] = useState(new Date().toISOString().substr(0, 10));
  const [hrAssign, setHrAssign] = useState(0);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(projectName || '');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [employees, setEmployees] = useState([]);
  const [sendEmail, setSendEmail] = useState(false);
  const [taskDetails, setTaskDetails] = useState('');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState([]);
  const [selectedEmployees, setSelectedEmployees] = useState([]); // array of ids



  const handleClose = () => {
    onClose();
  };

  // const handleSave = async () => {
  // // Validation checks
  // if (selectedProject === '') {
  // toast.error('Select at least one project');
  // return;
  // }
  // if (hours === 0 && minutes === 0) {
  // toast.error('Please enter time required to complete the task');
  // return;
  // }
  // if (hours > 99 || minutes > 59) {
  // toast.error('Hours limit must be less than 100 and minutes limit must be less than 60');
  // return;
  // }
  // if (!selectedEmployee.id) {
  // toast.error('Select an employee');
  // return;
  // }
  // if (taskName === '') {
  // toast.error('Please enter task name');
  // return;
  // }
  // if (taskDetails === '') {
  // toast.error('Please enter task Description');
  // return;
  // }
  // if ((!hours && !minutes)) {
  // toast.error("Required Time is mandatory.");
  // return;
  // }
  // if ((!hrAssign && !minAssign)) {
  // toast.error("Planned Time is required.");
  // return;
  // }

  // try {
  // const response = await axios.post(`${process.env.REACT_APP_API_BASE_URL}/createTask`, {
  // ProjectName: selectedProject,
  // TaskName: taskName,
  // Empemail: selectedEmployee.Email,
  // AssignTo: selectedEmployee.id,
  // islasttask: lastTask ? 1 : 0,
  // taskdetails: taskDetails,
  // hr: hours,
  // min: minutes,
  // assignDate: assignDate,
  // hrAssign: hrAssign,
  // minAssign: minAssign,
  // sendEmail,
  // token: localStorage.getItem('token'),
  // });


  // if (response.data === 'Success') {
  // onSaveFetchProjects();
  // onTaskSaved();
  // toast.success('Task added successfully!');
  // setTimeout(onClose, 2500);
  // } else if (response.data === 'Last Task exist') {
  // toast.warning('Already Last Task exist');
  // }

  // } catch (error) {
  // console.error('Error saving task:', error);
  // toast.error('Error saving task');
  // } finally {
  // setTaskName('');
  // setLastTask(false);
  // setHours(0);
  // setMinutes(0);
  // setMinAssign(0);
  // setAssignDate(new Date().toISOString().substr(0, 10));
  // setHrAssign(0);
  // setSelectedProject(projectName || '');
  // setSelectedEmployee('');
  // setTaskDetails('');
  // setSendEmail(false);
  // }

  // };
  const handleSave = async () => {
    if (selectedProject === '') {
      toast.error('Select at least one project');
      return;
    }
    if (taskName === '') {
      toast.error('Please enter task name');
      return;
    }
    if (taskDetails === '') {
      toast.error('Please enter task description');
      return;
    }
    if (hours === 0 && minutes === 0) {
      toast.error('Please enter time required to complete the task');
      return;
    }
    if (hours > 99 || minutes > 59) {
      toast.error('Hours must be < 100 and minutes must be < 60');
      return;
    }

    try {

      const response = await axios.post(`${process.env.REACT_APP_API_BASE_URL}/createTask`, {
        ProjectName: selectedProject,
        TaskName: taskName,
        Empemail: selectedEmployee.Email,
        AssignTo: selectedEmployee.id,
        islasttask: lastTask ? 1 : 0,
        taskdetails: taskDetails,
        hr: hours,
        min: minutes,
        assignDate,
        hrAssign,
        minAssign,
        sendEmail,
        token: localStorage.getItem('token'),
        selectedEmployees: selectedEmployees
      });


      if (response.data === 'Success') {
        onSaveFetchProjects();
        onTaskSaved();
        toast.success('Task added successfully!');
      } else if (response.data === 'Last Task exist') {
        toast.warning('Already Last Task exists');
      }

    } catch (error) {
      if (error.response && error.response.status === 400) {
        toast.warning(error.response.data.message); // Show duplicate task warning
      } else {
        toast.error('Error saving task');
      }
      console.error('Error saving task:', error);
    } finally {
      resetForm();
      onClose();
    }
  };

  const resetForm = () => {
    setTaskName('');
    setLastTask(false);
    setHours(0);
    setMinutes(0);
    setMinAssign(0);
    setAssignDate(new Date().toISOString().substr(0, 10));
    setHrAssign(0);
    setSelectedProject(projectName || '');
    setSelectedEmployee('');
    setTaskDetails('');
    setSendEmail(false);
  };

  useEffect(() => {
    fetchProjects();
    fetchEmployees();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/getProjectNames`);
      setProjects(response.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };

  //Select Employee api
  const fetchEmployees = async () => {
    try {
      const response = await axios.post(`${process.env.REACT_APP_API_BASE_URL}/empDropdown`, {
        token: localStorage.getItem('token'),
      });
      setSelectedEmployee('');

      setEmployees([
        ...response?.data
      ]);

    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);


  const handleEmployeeChange = (e) => {
    const value = e.target.value;
    const hasAll = value.includes(-1);
    const isAllSelected =
      selectedEmployeeIds.length === employees.length - 1;

    // Clicked "All"
    if (hasAll) {
      if (isAllSelected) {
        // Uncheck All → clear everything
        setSelectedEmployeeIds([]);
      } else {
        // Check All → select everyone
        const allIds = employees
          .filter(emp => emp.id !== -1)
          .map(emp => emp.id);

        setSelectedEmployeeIds(allIds);
      }
      return;
    }

    setSelectedEmployeeIds(value);
  };






  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="addnewTitle"
        fullWidth
        maxWidth={viewportWidth < 600 ? 'sm' : 'md'}
      >
        <DialogTitle
          id="addnewtask"
          style={{
            textAlign: 'left',
            fontFamily: 'Nunito',
            color: '#4e73df',
            fontWeight: '700',
            fontSize: '30px'
          }}
        >
          Add New Task
        </DialogTitle>
        <hr style={{ margin: '0', color: '#b2babb', backgroundColor: '#b2babb' }} />
        <DialogContent style={{ overflowY: 'auto', maxHeight: '80vh', paddingBottom: '1rem' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '1rem'
            }}
          >
            <FormControl style={{ minWidth: '45%', flex: 1 }}>
              <InputLabel>Select Project</InputLabel>
              <Select
                label="Select Project"
                id="addprojdrop"
                size="small"
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                style={{ fontFamily: 'Nunito', width: '100%' }}
                MenuProps={{ PaperProps: { style: { maxHeight: 400, width: '25rem' } } }}
              >
                {projects.map((project, index) => (
                  <MenuItem key={index} value={project} dense>
                    {project}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel id="selempdrop-label">Select Employees</InputLabel>

              <Select
                labelId="selempdrop-label"
                id="selempdrop"
                multiple
                value={selectedEmployees}
                label="Select Employees"
                onChange={(e) => {
                  const value = e.target.value;

                  if (value.includes(-1)) {
                    setSelectedEmployees(
                      selectedEmployees.length === employees.length ? [] : employees
                    );
                    return;
                  }

                  setSelectedEmployees(value);
                }}
                renderValue={(selected) =>
                  employees.length > 1 && selected.length === employees.length
                    ? "All Employees"
                    : selected.map((emp) => emp.Name).join(", ")
                }
              >
                {employees.length > 1 && (
                  <MenuItem value={-1}>
                    <Checkbox checked={selectedEmployees.length === employees.length} />
                    <ListItemText primary="Select All" />
                  </MenuItem>
                )}

                {employees
                  .slice()
                  .sort((a, b) => {
                    const aSelected = selectedEmployees.some((emp) => emp.id === a.id);
                    const bSelected = selectedEmployees.some((emp) => emp.id === b.id);
                    return aSelected === bSelected ? 0 : aSelected ? -1 : 1;
                  })
                  .map((employee) => (
                    <MenuItem key={employee.id} value={employee}>
                      {employees.length > 1 && (
                        <Checkbox
                          checked={selectedEmployees.some((emp) => emp.id === employee.id)}
                        />
                      )}
                      <ListItemText primary={employee.Name} />
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>




            {/* <FormControl style={{ minWidth: "45%", flex: 1 }}>
              <InputLabel>Select Employees</InputLabel>

              <Select
                id="selempdrop"
                multiple
                size="small"
                value={selectedEmployees}
                label="Select Employees"
                onChange={(e) => {
                  const selectedIds = e.target.value;
                  setSelectedEmployees(selectedIds);
                }}
                renderValue={(selected) =>
                  employees
                    .filter((emp) => selected.includes(emp.id))
                    .map((emp) => emp.Name)
                    .join(", ")
                }
                style={{ fontFamily: "Nunito", width: "100%" }}
                MenuProps={{
                  PaperProps: { style: { maxHeight: 400, width: "15rem" } },
                }}
              >
                {employees.map((employee) => (
                  <MenuItem key={employee.id} value={employee.id} dense>
                    <Checkbox checked={selectedEmployees.includes(employee.id)} />
                    <ListItemText primary={employee.Name} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl> */}

            {/* <FormControl style={{ minWidth: "45%", flex: 1 }}>
              <InputLabel>Select Employee</InputLabel>

              <Select
                multiple
                size="small"
                value={selectedEmployeeIds}
                onChange={handleEmployeeChange}
                renderValue={(selected) => {
                  if (selected.length === 0) return <em>Select employees</em>;
                  if (selected.length === employees.length - 1)
                    return "All employees selected";
                  return `${selected.length} employee(s) selected`;
                }}
              >
                {employees.map((employee) => (
                  <MenuItem key={employee.id} value={employee.id} dense>
                    <Checkbox
                      checked={
                        employee.id === -1
                          ? selectedEmployeeIds.length === employees.length - 1
                          : selectedEmployeeIds.includes(employee.id)
                      }
                    />
                    {employee.Name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl> */}




          </div>

          <InputLabel
            style={{
              fontFamily: 'Nunito',
              color: '#4e73df',
              fontWeight: '700',
              fontSize: '18px',
              marginTop: '1rem'
            }}
          >
            Task Details
          </InputLabel>

          <InputLabel
            style={{ fontFamily: 'Nunito', color: 'Black', fontWeight: '700', fontSize: '18px' }}
          >
            Task Name
          </InputLabel>
          <TextField
            autoFocus
            margin="dense"
            id="addtaskname"
            type="text"
            placeholder="Task Name Enter"
            fullWidth
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
            inputProps={{ style: { padding: '0.5rem', fontFamily: 'Nunito' } }}
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={lastTask}
                onChange={(e) => setLastTask(e.target.checked)}
                id="islasttask"
              />
            }
            label="Last Task"
          />

          <InputLabel
            style={{ fontFamily: 'Nunito', color: 'Black', fontWeight: '700', fontSize: '18px' }}
          >
            Required Time
          </InputLabel>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
            <TextField
              margin="dense"
              id="addprojhr"
              type="number"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              InputProps={{
                endAdornment: <InputAdornment position="end">Hr</InputAdornment>,
                style: {
                  fontFamily: 'Nunito',
                  color: 'black',
                  fontWeight: '700',
                  fontSize: '18px'
                },
                inputProps: { min: 0, max: 12, style: { padding: '1.3rem' } }
              }}
              style={{ flex: '1 1 40%' }}
            />

            <TextField
              margin="dense"
              id="addprojmin"
              type="number"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              InputProps={{
                endAdornment: <InputAdornment position="end">Min</InputAdornment>,
                style: {
                  fontFamily: 'Nunito',
                  color: 'black',
                  fontWeight: '700',
                  fontSize: '18px'
                },
                inputProps: { min: 0, max: 59, style: { padding: '1.3rem' } }
              }}
              style={{ flex: '1 1 40%' }}
            />
          </div>

          {selectedEmployees.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ flex: '1 1 40%' }}>
                <InputLabel
                  style={{
                    fontFamily: 'Nunito',
                    color: 'Black',
                    fontWeight: '700',
                    fontSize: '18px',
                    marginTop: '0.5rem'
                  }}
                >
                  Assign Date
                </InputLabel>
                <TextField
                  type="date"
                  value={assignDate}
                  onChange={(e) => setAssignDate(e.target.value)}
                  size="small"
                  InputLabelProps={{ shrink: true }}
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ flex: '1 1 50%' }}>
                <InputLabel
                  style={{
                    fontFamily: 'Nunito',
                    color: 'Black',
                    fontWeight: '700',
                    fontSize: '18px',
                    marginTop: '0.25rem'
                  }}
                >
                  Planned Time
                </InputLabel>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                  <TextField
                    margin="dense"
                    id="addprojhr_emp_assign"
                    type="number"
                    value={hrAssign}
                    onChange={(e) => setHrAssign(e.target.value)}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">Hr</InputAdornment>,
                      style: {
                        fontFamily: 'Nunito',
                        color: 'black',
                        fontWeight: '700',
                        fontSize: '18px'
                      },
                      inputProps: { min: 0, max: 12, style: { padding: '1.3rem' } }
                    }}
                    style={{ flex: '1 1 45%' }}
                  />
                  <TextField
                    margin="dense"
                    size="small"
                    id="addprojmin_emp_assign"
                    type="number"
                    value={minAssign}
                    onChange={(e) => setMinAssign(e.target.value)}
                    InputProps={{
                      endAdornment: <InputAdornment position="end">Min</InputAdornment>,
                      style: {
                        fontFamily: 'Nunito',
                        color: 'black',
                        fontWeight: '700',
                        fontSize: '18px'
                      },
                      inputProps: { min: 0, max: 59, style: { padding: '1.3rem' } }
                    }}
                    style={{ flex: '1 1 45%' }}
                  />
                </div>
              </div>
            </div>
          )}

          <TextField
            margin="dense"
            id="addtaskdetails"
            label="Description"
            multiline
            fullWidth
            value={taskDetails}
            onChange={(e) => setTaskDetails(e.target.value)}
          />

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
        </DialogContent>

        <DialogActions>
          <Button
            style={{ fontFamily: 'Nunito', backgroundColor: 'red', color: 'white' }}
            onClick={handleClose}
          >
            Close
          </Button>
          <Button
            style={{ fontFamily: 'Nunito', backgroundColor: '#1cc88a', color: 'white' }}
            onClick={handleSave}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default AddTaskModal;