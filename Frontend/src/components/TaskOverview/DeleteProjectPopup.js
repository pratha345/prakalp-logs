import React, { useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'react-toastify';
import { getUserDataFromToken } from '../../utils/tokenUtils';

const theme = createTheme({
  typography: {
    fontFamily: 'Nunito, sans-serif',
  },
});



const DeleteProjectPopup = ({ open, handleClose, selectedProjectId, projectName, onSaveFetchProjects }) => {
  const [isDeleting, setIsDeleting] = useState(false); // New state to track deletion in progress

  const userData = getUserDataFromToken();
  const handleDelete = async () => {
    setIsDeleting(true); // Set to true when delete starts
    try {
      const response = await fetch(`${process.env.REACT_APP_API_BASE_URL}/deleteProject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ projid: selectedProjectId, deletedBy: userData.Name }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.message === 'Success') {
          onSaveFetchProjects();
          toast.success("Project deleted Successfully !");
          setTimeout(handleClose, 1000);
        } else {
          toast.error("Could not delete the project !");
          setTimeout(handleClose, 1500);
        }
      } else {
        toast.error("Could not delete the project !");
        setTimeout(handleClose, 1500);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error("Could not delete the project !");
      setTimeout(handleClose, 1500);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="delete-project-title"
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle
          id="delete-project-title"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: 'red',
            fontWeight: 800,
            fontSize: 'clamp(20px, 4vw, 28px)',
            paddingRight: '16px',
          }}
        >
          <span>Delete Project</span>
          <FontAwesomeIcon
            onClick={handleClose}
            icon={faTimes}
            style={{
              color: 'gray',
              cursor: 'pointer',
              fontSize: 'clamp(16px, 3vw, 22px)',
            }}
          />
        </DialogTitle>

        <hr style={{ margin: 0, color: '#b2babb', backgroundColor: '#b2babb', height: '1px', border: 'none' }} />

        <DialogContent style={{ padding: '16px' }}>
          <div style={{
            textAlign: 'center',
            fontSize: 'clamp(14px, 2.5vw, 18px)',
            marginBottom: '8px'
          }}>
            Are you sure you want to permanently remove the project
          </div>
          <div style={{
            fontWeight: 700,
            textAlign: 'center',
            fontSize: 'clamp(14px, 2.5vw, 18px)'
          }}>
            "{projectName}" ?
          </div>
        </DialogContent>

        <hr style={{ margin: 0, color: '#b2babb', backgroundColor: '#b2babb', height: '1px', border: 'none' }} />

        <DialogActions
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '12px',
            padding: '16px',
            flexWrap: 'wrap',
          }}
        >
          {!isDeleting && (
            <>
              <Button
                style={{
                  backgroundColor: 'gray',
                  color: 'white',
                  minWidth: '100px',
                  fontSize: 'clamp(12px, 2.5vw, 16px)',
                }}
                onClick={handleClose}
              >
                Cancel
              </Button>
              <Button
                style={{
                  backgroundColor: '#6495ED',
                  color: 'white',
                  minWidth: '100px',
                  fontSize: 'clamp(12px, 2.5vw, 16px)',
                }}
                onClick={handleDelete}
              >
                Yes
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default DeleteProjectPopup;
