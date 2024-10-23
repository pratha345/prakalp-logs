import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button,Typography } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import { toast } from 'react-toastify';

const theme = createTheme({
  typography: {
    fontFamily: 'Nunito, sans-serif',
  },
});

const DeleteTaskPopup = ({ open, handleClose, onSaveFetchProjects }) => {


  return (
    <ThemeProvider theme={theme}>
      <Dialog open={open} onClose={handleClose} aria-labelledby="delete-project-title" maxWidth="sm" fullWidth>
      <DialogTitle id="logout" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" component="div" color=" #e74c3c" sx={{ fontWeight: 'bold' }}>
            Ready to Leave?
          </Typography>
          <FontAwesomeIcon onClick={handleClose} icon={faTimes} style={{ color: 'gray', marginLeft: '22rem', cursor: 'pointer' }} />        </DialogTitle>
        <hr style={{ margin: '0', color: '#b2babb', backgroundColor: '#b2babb', }} />
        <DialogContent>
        <div style={{ textAlign: 'center' }}>Are you sure you want to permanetly remove this assign task ?</div>
        <div style={{ fontWeight: '700', textAlign: 'center' }}> ?</div> 
        {/* "{task.taskName || task.TaskName}" */}
        </DialogContent>
        <hr style={{ margin: '0', color: '#b2babb', backgroundColor: '#b2babb', }} />
        <DialogActions>
          <Button style={{ backgroundColor: 'gray', color: 'white' }} onClick={handleClose}>
            Cancel
          </Button>
          <Button style={{ backgroundColor: '#6495ED', color: 'white' }} >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default DeleteTaskPopup;
