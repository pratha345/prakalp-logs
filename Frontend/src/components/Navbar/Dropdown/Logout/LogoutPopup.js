import React from 'react'
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { resetTaskOverviewState } from '../../../../services/redux/taskOverviewSlice';
function LogoutPopup({ open, handleClose }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const handleLogout = () => {
    const keysToRemove = [
      'token',
      'filterState',
      'showTimeDetails',
      'showCompletedTasks',
      'showEmpCompletedTasks',
      'filterStateAdmin'
    ];
    localStorage.clear();
    dispatch(resetTaskOverviewState);
    keysToRemove.forEach(key => localStorage.removeItem(key));
    navigate(
      "/"
    )
  };

  return (
    <>
      <Dialog open={open} onClose={handleClose} aria-labelledby="logout" maxWidth={'xs'}>
        <DialogTitle id="logout" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" component="div" color=" #e74c3c" sx={{ fontWeight: 'bold' }}>
            Ready to Leave?
          </Typography>
          <CloseIcon edge="end" color="inherit" onClick={handleClose} aria-label="close" />
        </DialogTitle>
        <hr style={{ margin: '0', color: '#b2babb', backgroundColor: '#b2babb', }} />
        <DialogContent>
          <Typography variant="body1" color={'#707b7c'}>
            Select "Logout" below if you are ready to end your current session.
          </Typography>
        </DialogContent>
        <hr style={{ margin: '0', color: '#b2babb', backgroundColor: '#b2babb', }} />
        <DialogActions>
          <Button style={{ backgroundColor: 'gray', color: 'white' }} onClick={handleClose}>
            Cancel
          </Button>
          <Button style={{ backgroundColor: '#6495ED', color: 'white' }} onClick={handleLogout} >
            Logout
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default LogoutPopup;
