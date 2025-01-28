import React, { useState, useEffect } from 'react';
import { Dialog, DialogActions, DialogContent, DialogTitle, Button, TextField, InputLabel, Select, FormControl, MenuItem, Checkbox, FormControlLabel } from '@mui/material';
import './CreateCopyProject.css';
import axios from 'axios';
import { toast } from 'react-toastify';


function CreateCopyProject({ open, onClose, onBack, onSaveFetchProjects }) {
  const [projectName, setProjectName] = useState('');
  const [salesOrder, setSalesOrder] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [checkedTasks, setCheckedTasks] = useState({});
  const [allChecked, setAllChecked] = useState(true);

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
          console.error('Error fetching tasks:', error);
        });
    }
  }, [selectedProject]);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/getProjectNames`);
      setProjects(response.data);
    } catch (error) {
      console.error('Error fetching projects:', error);
    }
  };


  //Save button
  const handleSubmit = async (event) => {
    event.preventDefault();

    const taskNames = [];
    const taskValues = [];

    tasks.forEach(task => {
      if (checkedTasks[task.TaskName]) {
        taskNames.push(task.TaskName);
        taskValues.push(task.timetocomplete); // Assuming each task has a TaskValue field
      }
    });

    // Validation checks
    const firstchar = salesOrder.charAt(0);
    const withSpace = salesOrder.length;

    if (salesOrder === '') {
      toast.error("Please enter project sales order");
      return;
    } else if (firstchar !== '2' && firstchar !== "I") {
      toast.error("Please enter project sales order with first letter must be '2' or 'I'");
      return;
    } else if (withSpace !== 6) {
      toast.error("Sales order length must be equal to 6 characters");
      return;
    } else if (projectName === '') {
      toast.error("Please enter project name");
      return;
    }

    try {
      const response = await axios.post(`${process.env.REACT_APP_API_BASE_URL}/createCopyProject`, {
        projectName,
        salesOrder,
        taskNames,
        taskValues,
      });

      if (response.data === 'Project exist') {
        toast.error('Project already exists');
      } else if (response.data === 'Duplicate sales order') {
        toast.error('Sales order already exists');
      } else if (response.data === 'Success') {
        onSaveFetchProjects();
        toast.success('Project created successfully');
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        toast.error('Error creating project');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      if (error.response && error.response.status === 409) {
        toast.error("Sales order already exists.");
      } else {
        toast.error("Error: Unable to create a new project");
      }
    }
  };

  const handleAllChange = (event) => {
    const checked = event.target.checked;
    setAllChecked(checked);
    const updatedCheckedTasks = tasks.reduce((acc, task) => {
      acc[task.TaskName] = checked;
      return acc;
    }, {});
    setCheckedTasks(updatedCheckedTasks);
  };

  const handleTaskChange = (event) => {
    const { name, checked } = event.target;
    setCheckedTasks((prev) => ({
      ...prev,
      [name]: checked,
    }));

    if (!checked) {
      setAllChecked(false);
    } else {
      const allCheckedNow = tasks.every((task) => checkedTasks[task.TaskName] || task.TaskName === name);
      setAllChecked(allCheckedNow);
    }
  };



  return (
    <Dialog open={open} onClose={onClose} maxWidth="100%">
      <DialogTitle style={{ textAlign: 'left', fontFamily: 'Nunito', color: '#4e73df', fontWeight: '700', fontSize: '30px' }}>
        Create Copy Project
        <Button style={{ float: 'right', backgroundColor: '#858796', color: 'white', fontFamily: 'Nunito', textTransform: 'capitalize', marginLeft: '10rem' }} onClick={onBack} color="primary">
          Back
        </Button>
      </DialogTitle>
      <hr style={{ margin: '0', color: '#b2babb', backgroundColor: '#b2babb' }} />
      <DialogContent>
        <div className='row'>
          <div className='col-md-6'>
            <div className="col-12 col-md-12">
              <InputLabel style={{ fontFamily: 'Nunito', color: 'black', fontWeight: '700', fontSize: '18px' }}>Sales Order</InputLabel>
              <TextField
                id='outlined-salesorder'
                placeholder='Enter Sales Order'
                autoFocus
                margin="dense"
                type="text"
                fullWidth
                value={salesOrder}
                onChange={(e) => setSalesOrder(e.target.value)}
                inputProps={{ style: { padding: '0.5rem', fontFamily: 'Nunito' } }}
              />

              <InputLabel style={{ fontFamily: 'Nunito', color: 'black', fontWeight: '700', fontSize: '18px' }}>Project Name</InputLabel>
              <TextField
                id='outlined-projname'
                placeholder='Enter Project Name'
                autoFocus
                margin="dense"
                type="text"
                fullWidth
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                inputProps={{ style: { padding: '0.5rem', fontFamily: 'Nunito' } }}
              />
            </div>
          </div>
          <div className='col-md-6'>
            <div className="col-12 col-md-12">
              <FormControl style={{ marginTop: '0.5rem', marginRight: '3rem' }}>
                <InputLabel style={{ color: 'black' }}>Select Project</InputLabel>
                <Select
                  label="Select Project"
                  id="addprojdrop"
                  size='small'
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  style={{ fontFamily: 'Nunito', width: '15rem' }}
                  MenuProps={{
                    PaperProps: {
                      style: {
                        maxHeight: 400,
                        width: '25rem',
                      },
                    },
                  }}
                >
                  {projects.map((project, index) => (
                    <MenuItem key={index} value={project} dense>
                      {project}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {selectedProject && (
                <FormControl className="m-2 border border-primary rounded" style={{ maxHeight: '12rem', maxWidth: '20rem', overflow: 'auto', paddingLeft: '1rem' }}>
                  <FormControlLabel
                    control={<Checkbox checked={allChecked} onChange={handleAllChange} />}
                    label="All"
                  />
                  {tasks.map((task, index) => (
                    <FormControlLabel
                      key={index}
                      control={
                        <Checkbox
                          checked={checkedTasks[task.TaskName] || false}
                          onChange={handleTaskChange}
                          name={task.TaskName}
                        />
                      }
                      label={task.TaskName}
                    />
                  ))}
                </FormControl>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
      <DialogActions>
        <Button style={{ fontFamily: 'Nunito', backgroundColor: 'red', color: 'white' }} onClick={onClose} color="primary">
          Close
        </Button>
        {selectedProject && (
          <Button style={{ fontFamily: 'Nunito', backgroundColor: '#1cc88a', color: 'white' }} onClick={handleSubmit} color="primary">
            Save
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default CreateCopyProject;
