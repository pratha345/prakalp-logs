import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress
} from '@mui/material';
import axios from 'axios'
import { toast } from 'react-toastify'


const ArchiveProjectConfirmModal = ({
  isOpen,
  onClose,
  projectDetails,
  salesOrder,
  onSaveFetchProjects,
  setArchiveProjectModal,
  closeEditProjectPopup
}) => {
  const [isArchiving, setIsArchiving] = useState(false);

  const handleConfirm = async () => {
    setIsArchiving(true);
    try {
      await handleArchiveProjectsOnSave();
      onClose();
    } catch (error) {
      console.error('Error archiving project:', error);
    } finally {
      setIsArchiving(false);
    }
  };

  const handleArchiveProjectsOnSave = async () => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/archiveProjects?archive=true`,
        { salesOrderNumber: salesOrder }
      );

      if (response.status === 200) {
        toast.success("Successfully archived the project")
        onSaveFetchProjects();
        handleClose();
        closeEditProjectPopup();
      }

    } catch (error) {

      toast.error("Something went wrong 1");
    }
  }


  const handleClose = () => {
    setArchiveProjectModal(false);
  }





  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      {/* Header */}
      <DialogTitle sx={{ pb: 1 }}>
        Archive Project
      </DialogTitle>

      {/* Content */}
      <DialogContent>
        <Typography variant="body1" color="text.primary" sx={{ mb: 2 }}>
          Are you sure you want to archive this project?
        </Typography>

        {projectDetails && (
          <Box
            sx={{
              bgcolor: 'grey.50',
              borderRadius: 1,
              p: 2,
              mb: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Project Name:
              </Typography>
              <Typography variant="body2" fontWeight={600} color="text.primary">
                {projectDetails.projectName}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                Sales Order:
              </Typography>
              <Typography variant="body2" fontWeight={600} color="text.primary">
                {projectDetails.salesOrder}
              </Typography>
            </Box>
          </Box>
        )}

        <Typography variant="body2" color="text.secondary">
          Archived projects can be restored later from your archive.
        </Typography>
      </DialogContent>

      {/* Footer */}
      <DialogActions sx={{ px: 3, py: 2, bgcolor: 'grey.50' }}>
        <Button
          onClick={onClose}
          disabled={isArchiving}
          variant="outlined"
          color="inherit"
        >
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={isArchiving}
          variant="contained"
          color="error"
          startIcon={isArchiving && <CircularProgress size={16} color="inherit" />}
        >
          {isArchiving ? 'Archiving...' : 'Archive'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ArchiveProjectConfirmModal;