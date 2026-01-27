import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, FormControlLabel, Checkbox, Button, Grid, Box, Typography } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { toast } from 'react-toastify';
import { useSelector } from 'react-redux';
import { useDispatch } from 'react-redux';
import ArchiveProjectConfirmModal from './ArchiveProjectConfirmModal';
import axios from 'axios';
import UnArchiveProjectConfirmModal from './UnArchiveProjectConfirmModal';

const theme = createTheme({
  typography: {
    fontFamily: 'Nunito, sans-serif',
  },
});

const EditProjectPopup = ({ open, handleClose, projectDetails, onSave, onSaveFetchProjects }) => {
  const [salesOrder, setSalesOrder] = useState('');
  const [projectName, setProjectName] = useState('');
  const [projectId, setProjectId] = useState('');

  const [archiveProjectModal, setArchiveProjectModal] = useState(false);
  const [unarchiveProjectModal, setUnarchiveProjectModal] = useState(false);
  const [projectStatus, setProjectStatus] = useState({
    planning: false,
    execution: false,
    lastLap: false,
    complete: false,
  });


  const isArchiveView = useSelector((state) => state.task_overview.isArchiveView);
  const isAdmin = useSelector((state) => state.task_overview.isAdmin);




  useEffect(() => {
    if (projectDetails) {
      setSalesOrder(projectDetails.salesOrder);
      setProjectName(projectDetails.projectName);
      setProjectId(projectDetails.projectId);
      setProjectStatus({
        planning: projectDetails.projectStatus === 1,
        execution: projectDetails.projectStatus === 2,
        lastLap: projectDetails.projectStatus === 3,
        complete: projectDetails.projectStatus === 4,
      });
    }
  }, [projectDetails]);

  const handleStatusChange = (event) => {
    const { name, checked } = event.target;

    // If the clicked checkbox is being checked
    if (checked) {
      // Set the state for the clicked checkbox to true
      setProjectStatus({
        planning: name === 'planning' ? true : false,
        execution: name === 'execution' ? true : false,
        lastLap: name === 'lastLap' ? true : false,
        complete: name === 'complete' ? true : false
      });
    } else {
      // If the clicked checkbox is being unchecked, set its state to false
      setProjectStatus({
        ...projectStatus,
        [name]: false
      });
    }
  };


  const handleSave = async () => {
    const payload = {
      ProjectName: projectName,
      Projectid: projectId,
      projstatus: projectStatus,
      editprojmodalisalesval: salesOrder,
    };

    // Validation checks
    if (!projectName || !salesOrder) {
      toast.error("Please enter all credentials.");
      return;
    }
    if (salesOrder.charAt(0) !== '2' && salesOrder.charAt(0) !== 'I') {
      toast.error("Please enter project sales order with the first letter must be '2' or 'I'.");
      return;
    }
    if (salesOrder.length !== 6) {
      toast.error("Sales order length must be equal to 6 characters.");
      return;
    }
    // Check if project details are unchanged
    if (
      projectName === projectDetails.projectName &&
      salesOrder === projectDetails.salesOrder &&
      JSON.stringify(projectStatus) === JSON.stringify({
        planning: projectDetails.projectStatus === 1,
        execution: projectDetails.projectStatus === 2,
        lastLap: projectDetails.projectStatus === 3,
        complete: projectDetails.projectStatus === 4,
      })
    ) {
      toast.error("Project details are unchanged.");
      return;
    }

    fetch(`${process.env.REACT_APP_API_BASE_URL}/updateProject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
      .then(response => response.text())
      .then(data => {
        if (data === 'Success') {
          onSave({
            projectName,
            projectId,
            projectStatus,
            salesOrder
          });
          onSaveFetchProjects();
          toast.success("Project updated Successfully !");
          setTimeout(handleClose, 2000);
        }
      })
      .catch((error) => {
        toast.error("Could not update the project !");
        setTimeout(handleClose, 2000);
        console.error('Error:', error);
      });



  };



  console.log("Project Details", projectDetails);


  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="edit-project-title"
        maxWidth="sm"
        fullWidth
        PaperProps={{
          style: {
            maxHeight: '80vh',
            overflow: 'auto',
            margin: window.innerWidth < 600 ? '1rem' : '2rem',
            padding: window.innerWidth < 600 ? '0.5rem' : '1rem',
          },
        }}
      >
        <DialogTitle
          id="edit-project-title"
          style={{
            textAlign: 'left',
            fontFamily: 'Nunito',
            color: '#4e73df',
            fontWeight: 700,
            fontSize: window.innerWidth < 600 ? '22px' : '30px',
          }}
        >
          Edit Project
          <hr />
        </DialogTitle>


        {

          isArchiveView === false ?
            <DialogContent>
              <Grid container spacing={2}>
                <Grid item xs={12} style={{ marginTop: '0.4rem' }}>
                  <TextField
                    fullWidth
                    id="editprojmodalisalesval"
                    variant="outlined"
                    label="Sales Order"
                    placeholder="Enter Sales order"
                    value={salesOrder}
                    onChange={(e) => setSalesOrder(e.target.value)}
                    InputLabelProps={{
                      className: 'text-dark font-weight-bold',
                      sx: {
                        fontFamily: 'Nunito, sans-serif',
                        fontSize: window.innerWidth < 600 ? '14px' : '18px',
                      },
                    }}
                    InputProps={{
                      sx: { fontFamily: 'Nunito, sans-serif' },
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    id="editprojmodalinput"
                    variant="outlined"
                    label="Project Name"
                    placeholder="Enter Project Name"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    InputLabelProps={{
                      className: 'text-dark font-weight-bold',
                      sx: {
                        fontFamily: 'Nunito, sans-serif',
                        fontSize: window.innerWidth < 600 ? '14px' : '18px',
                      },
                    }}
                    InputProps={{
                      sx: { fontFamily: 'Nunito, sans-serif' },
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    hidden
                    value={projectId}
                    InputProps={{
                      readOnly: true,
                      sx: { fontFamily: 'Nunito, sans-serif' },
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Grid container spacing={1}>
                    {[
                      { label: 'Planning', color: '#ADD8E6', name: 'planning' },
                      { label: 'Execution', color: '#FFFF00', name: 'execution' },
                      { label: 'Last Lap', color: '#FF8D00', name: 'lastLap' },
                      { label: 'Complete', color: '#04FF00', name: 'complete' },
                    ].map(({ label, color, name }) => (
                      <Grid item xs={6} sm={3} key={name}>
                        <Box display="flex" justifyContent="center">
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={projectStatus[name]}
                                onChange={handleStatusChange}
                                name={name}
                                color="primary"
                                size={window.innerWidth < 600 ? 'small' : 'medium'}
                              />
                            }
                            label={label}
                            sx={{
                              backgroundColor: color,
                              borderRadius: '6rem',
                              padding: '0.1rem',
                              pr: 2,
                              fontFamily: 'Nunito, sans-serif',
                              fontSize: window.innerWidth < 600 ? '12px' : '14px',
                            }}
                          />
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </Grid>
              </Grid>
            </DialogContent>
            : <Grid item xs={12}>
              <Box
                sx={{
                  border: '1px solid #e0e0e0',
                  borderRadius: 2,
                  p: 1.5,
                  backgroundColor: '#fafafa',
                  fontFamily: 'Nunito, sans-serif',
                }}
              >
                {/* Project Info */}
                <Grid container spacing={1} alignItems="center">
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" fontWeight={700}>
                      {projectName}
                    </Typography>
                  </Grid>

                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">
                      Sales Order
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {salesOrder}
                    </Typography>
                  </Grid>

                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">
                      Project ID
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {projectId}
                    </Typography>
                  </Grid>


                </Grid>
              </Box>
            </Grid>

        }


        <DialogActions
          style={{
            flexDirection: window.innerWidth < 500 ? 'column' : 'row',
            alignItems: window.innerWidth < 500 ? 'stretch' : 'center',
            gap: '0.5rem',
          }}
        >
          <Button
            style={{
              fontFamily: 'Nunito',
              backgroundColor: 'red',
              color: 'white',
              width: window.innerWidth < 500 ? '100%' : 'auto',
            }}
            onClick={handleClose}
            color="primary"
          >
            Close
          </Button>



          {
            !isArchiveView && (


              isAdmin && (
                <Button
                  style={{
                    fontFamily: 'Nunito',
                    backgroundColor: 'black',
                    color: 'white',
                    width: window.innerWidth < 500 ? '100%' : 'auto',
                  }}
                  onClick={() => setArchiveProjectModal(true)}
                  color="primary"
                >
                  Archive Project
                </Button>
              )

            )
          }


          {isArchiveView ? (
            isAdmin && (
              <Button
                id="editprojsave"
                style={{
                  fontFamily: "Nunito",
                  backgroundColor: "#d7c418",
                  color: "white",
                  width: window.innerWidth < 500 ? "100%" : "auto",
                }}
                onClick={() => setUnarchiveProjectModal(true)}
              >
                Unarchive Project
              </Button>
            )
          ) : (
            <Button
              id="editprojsave"
              style={{
                fontFamily: "Nunito",
                backgroundColor: "#1cc88a",
                color: "white",
                width: window.innerWidth < 500 ? "100%" : "auto",
              }}
              onClick={handleSave}
            >
              Save
            </Button>
          )}


          {
            archiveProjectModal && (
              <ArchiveProjectConfirmModal
                isOpen={archiveProjectModal}
                onClose={() => setArchiveProjectModal(false)}
                projectDetails={projectDetails}
                salesOrder={salesOrder}
                onSaveFetchProjects={onSaveFetchProjects}
                setArchiveProjectModal={setArchiveProjectModal}
                closeEditProjectPopup={handleClose}
              />
            )
          }


          {
            unarchiveProjectModal && (
              <UnArchiveProjectConfirmModal
                isOpen={unarchiveProjectModal}
                onClose={() => setUnarchiveProjectModal(false)}
                projectDetails={projectDetails}
                salesOrder={salesOrder}
                setUnarchiveProjectModal={setUnarchiveProjectModal}
                onSaveFetchProjects={onSaveFetchProjects}
                closeEditProjectPopup={handleClose}
              />
            )
          }


        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default EditProjectPopup;
