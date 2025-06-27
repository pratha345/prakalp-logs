import React, { useState, useEffect } from 'react';
import {
  Dialog, FormControlLabel, InputAdornment, Checkbox, TextField, DialogTitle, MenuItem,
  FormControl, InputLabel, Select, DialogContent, DialogActions, Button, Typography
} from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import axios from 'axios';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'react-toastify';

const theme = createTheme({
  typography: {
    fontFamily: 'Nunito, sans-serif',
  },
});

const EditTaskPopup = ({ open, handleClose, projectDetails, onSaveFetchProjects, role }) => {
  const [projectName, setProjectName] = useState('');
  const [taskName, setTaskName] = useState('');
  const [originalTaskName, setOriginalTaskName] = useState('');
  const [lastTask, setLastTask] = useState(false);
  const [taskActualTime, setTaskActualTime] = useState('');
  const [taskDetails, setTaskDetails] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [projects, setProjects] = useState([]);
  const [approvalStatus, setApprovalStatus] = useState(null);

  const showMessage = (setMessage, message) => {
    setMessage(message);
    setTimeout(() => {
      setMessage('');
      if (setMessage === setSuccessMessage) handleClose();
    }, 1500);
  };

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/getProjectNames`);
        setProjects(response.data);
      } catch (error) {
        console.error('Error fetching projects:', error);
      }
    };

    fetchProjects();
  }, []);

  useEffect(() => {
    if (projectDetails) {
      setProjectName(projectDetails.projectName || '');
      setTaskName(projectDetails.taskName);
      setOriginalTaskName(projectDetails.taskName); // Store the original task name
      setTaskActualTime(projectDetails.taskActualTime || '');
      setTaskDetails(projectDetails.taskDetails);
      setLastTask((projectDetails.projectLastTask === projectDetails.taskId) || false);
      convertTimeToHoursAndMinutes(projectDetails.taskRequiredTime);
    }
  }, [projectDetails]);

  const convertTimeToHoursAndMinutes = (seconds) => {
    if (seconds) {
      const totalMinutes = Math.floor(seconds / 60);
      const h = Math.floor(totalMinutes / 60);
      const m = totalMinutes % 60;
      setHours(h);
      setMinutes(m);
    }
  };

  const handleSave = async () => {
    const taskData = {
      projectName,
      taskName,
      originalTaskName,
      lastTask,
      taskActualTime: hours * 3600 + minutes * 60,
      taskDetails,
      approvalStatus: (role === 'Admin' || role === 'Team Leader') ? approvalStatus : null, // Only include approval status for team leads
    };

    try {
      const response = await axios.post(`${process.env.REACT_APP_API_BASE_URL}/saveEditTask`, taskData);
      if (response.data === 'Success') {
        toast.success('Task saved successfully!');
        onSaveFetchProjects();
        setTimeout(handleClose, 1500);
      } else {
        toast.error(`Failed to save task: ${response.data}`);
      }
    } catch (error) {
      console.error('Error saving task:', error);
      toast.error(`Error saving task: ${error.response ? error.response.data : error.message}`);
    }
  };

  const handleApprove = () => {
    setApprovalStatus(1);
    toast.success('Task approved!');
  };

  const handleDisapprove = () => {
    setApprovalStatus(0);
    toast.error('Task disapproved!');
  };

  const [windowWidth, setWindowWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <Dialog open={open} onClose={handleClose} aria-labelledby="edit-project-title" maxWidth="sm" fullWidth>
        <DialogTitle
          id="edit-project-title"
          style={{
            textAlign: 'left',
            fontFamily: 'Nunito',
            color: '#4e73df',
            fontWeight: '700',
            fontSize: 'clamp(18px, 2.5vw, 24px)',
            paddingBottom: '0px',
            position: 'relative'
          }}
        >
          Edit Task
          <FontAwesomeIcon
            onClick={handleClose}
            icon={faTimes}
            style={{
              color: 'gray',
              position: 'absolute',
              right: '1rem',
              top: '1.2rem',
              cursor: 'pointer',
              fontSize: '1.2rem'
            }}
          />
          <hr />
        </DialogTitle>

        <DialogContent style={{ padding: '0px 5%' }}>
          <FormControl fullWidth margin="dense">
            <InputLabel style={{ fontFamily: 'Nunito' }}>Select Project</InputLabel>
            <Select
              label="Select Project"
              size="small"
              margin="dense"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              disabled
              style={{
                fontFamily: 'Nunito',
                fontWeight: '700',
              }}
              MenuProps={{
                PaperProps: {
                  style: {
                    maxHeight: 300,
                    width: windowWidth < 600 ? '100%' : '15rem',
                  },
                },
              }}
            >
              {projects.map((project, index) => (
                <MenuItem key={index} value={project} style={{ padding: '0.2rem 1rem' }}>
                  {project}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <InputLabel
            style={{
              fontFamily: 'Nunito',
              color: '#4e73df',
              fontWeight: '700',
              fontSize: 'clamp(14px, 1.5vw, 16px)',
              marginTop: '0.5rem'
            }}
          >
            Task Details
          </InputLabel>

          <TextField
            label="Task Name"
            fullWidth
            size="small"
            margin="dense"
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
            style={{ fontFamily: 'Nunito' }}
          />

          <FormControlLabel
            control={<Checkbox checked={lastTask} onChange={(e) => setLastTask(e.target.checked)} id="islasttask" />}
            label="Last Task"
          />

          <InputLabel
            style={{
              fontFamily: 'Nunito',
              color: 'black',
              fontWeight: '700',
              fontSize: 'clamp(14px, 1.5vw, 16px)',
              marginTop: '0.5rem'
            }}
          >
            Time Required
          </InputLabel>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            alignItems: 'center'
          }}>
            <TextField
              margin="dense"
              id="addprojhr"
              size="small"
              type="number"
              value={hours}
              onChange={(e) => setHours(Number(e.target.value))}
              InputProps={{
                endAdornment: <InputAdornment position="end">Hr</InputAdornment>,
                style: {
                  fontFamily: 'Nunito',
                  color: 'black',
                  fontWeight: '700',
                  fontSize: '1rem'
                },
                inputProps: {
                  min: 0,
                  max: 12,
                  style: { padding: '0.8rem', width: '5rem' }
                }
              }}
            />
            <TextField
              margin="dense"
              id="addprojmin"
              size="small"
              type="number"
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              InputProps={{
                endAdornment: <InputAdornment position="end">Min</InputAdornment>,
                style: {
                  fontFamily: 'Nunito',
                  color: 'black',
                  fontWeight: '700',
                  fontSize: '1rem'
                },
                inputProps: {
                  min: 0,
                  max: 59,
                  style: { padding: '0.8rem', width: '5rem' }
                }
              }}
            />
          </div>

          <TextField
            label="Task Details"
            fullWidth
            size="small"
            margin="dense"
            multiline
            rows={2}
            value={taskDetails}
            onChange={(e) => setTaskDetails(e.target.value)}
            sx={{
              marginTop: '1rem',
              fontFamily: 'Nunito',
              '& .MuiOutlinedInput-root': {
                borderRadius: '4px',
              }
            }}
          />

          {(role === 'Admin' || role === 'Team Leader') && (
            <div style={{
              marginTop: '1.5rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.8rem'
            }}>
              <Button
                style={{
                  fontFamily: 'Nunito',
                  backgroundColor: '#1cc88a',
                  color: 'white',
                  flex: '1'
                }}
                onClick={handleApprove}
              >
                Approve
              </Button>
              <Button
                style={{
                  fontFamily: 'Nunito',
                  backgroundColor: 'red',
                  color: 'white',
                  flex: '1'
                }}
                onClick={handleDisapprove}
              >
                Disapprove
              </Button>
            </div>
          )}
        </DialogContent>

        <DialogActions style={{
          padding: '0.5rem 5%',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.5rem'
        }}>
          <Button
            style={{
              fontFamily: 'Nunito',
              backgroundColor: 'red',
              color: 'white',
              flex: '1'
            }}
            onClick={handleClose}
          >
            Close
          </Button>
          <Button
            style={{
              fontFamily: 'Nunito',
              backgroundColor: '#1cc88a',
              color: 'white',
              flex: '1'
            }}
            onClick={handleSave}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default EditTaskPopup;
