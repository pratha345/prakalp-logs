import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import axios from 'axios';
import { toast } from 'react-toastify';
import { getUserDataFromToken } from '../../utils/tokenUtils';

const theme = createTheme({
  typography: {
    fontFamily: 'Nunito, sans-serif',
  },
});

const DeleteTaskPopup = ({ open, handleClose, task, onSaveFetchProjects }) => {

  const userData = getUserDataFromToken();

  const handleDelete = async () => {
    try {
      const token = localStorage.getItem('token'); // Assuming you store your token in localStorage
      const response = await axios.post(`${process.env.REACT_APP_API_BASE_URL}/deleteTask`, { taskId: task.taskId ?? task.id, deletedBy: userData.Name });

      if (response.data === 'Success') {
        onSaveFetchProjects();
        toast.success('Task deleted successfully.');
        setTimeout(() => {
          handleClose();
          // Optionally, trigger a refresh of the task list or redirect the user
        }, 1500);
      }
    } catch (error) {
      console.error('Failed to delete task:', error);
      toast.error('Failed to delete task.');
    }
  };

  const [screenWidth, setScreenWidth] = useState(window.innerWidth);

  useEffect(() => {
    const handleResize = () => setScreenWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = screenWidth <= 480;

  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="delete-project-title"
        maxWidth="sm"
        fullWidth
        PaperProps={{
          style: {
            margin: isMobile ? '1rem' : 'auto',
            width: isMobile ? '95%' : '100%',
            boxSizing: 'border-box',
          },
        }}
      >
        <DialogTitle
          id="delete-project-title"
          style={{
            textAlign: 'left',
            color: 'red',
            fontWeight: 700,
            fontSize: isMobile ? '20px' : '28px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          Delete Task
          <FontAwesomeIcon
            onClick={handleClose}
            icon={faTimes}
            style={{
              color: 'gray',
              cursor: 'pointer',
              fontSize: isMobile ? '18px' : '20px',
            }}
          />
        </DialogTitle>

        <hr style={{ margin: 0, color: '#b2babb', backgroundColor: '#b2babb' }} />

        <DialogContent>
          <div
            style={{
              textAlign: 'center',
              fontSize: isMobile ? '14px' : '16px',
              marginTop: isMobile ? '0.5rem' : '1rem',
            }}
          >
            Are you sure you want to permanently remove the task
          </div>
          <div
            style={{
              fontWeight: 700,
              textAlign: 'center',
              fontSize: isMobile ? '14px' : '16px',
              marginTop: '0.5rem',
            }}
          >
            "{task.taskName || task.TaskName}" ?
          </div>
        </DialogContent>

        <hr style={{ margin: 0, color: '#b2babb', backgroundColor: '#b2babb' }} />

        <DialogActions
          style={{
            justifyContent: 'space-between',
            padding: isMobile ? '0.5rem 1rem' : '1rem 2rem',
          }}
        >
          <Button
            style={{
              backgroundColor: 'gray',
              color: 'white',
              width: isMobile ? '45%' : 'auto',
              fontSize: isMobile ? '13px' : '14px',
            }}
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            style={{
              backgroundColor: '#6495ED',
              color: 'white',
              width: isMobile ? '45%' : 'auto',
              fontSize: isMobile ? '13px' : '14px',
            }}
            onClick={handleDelete}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default DeleteTaskPopup;
