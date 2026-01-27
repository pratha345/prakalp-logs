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

const UnArchiveProjectConfirmModal = ({
    isOpen,
    onClose,
    projectDetails,
    onSaveFetchProjects,
    salesOrder,
    setUnarchiveProjectModal,
    closeEditProjectPopup

}) => {
    const [isUnarchiving, setIsUnarchiving] = useState(false);

    const handleConfirm = async () => {
        setIsUnarchiving(true);

        try {
            await handleUnArchiveProjectsOnSave();
            onClose();
        } catch (error) {
            console.error('Error unarchiving project:', error);
        } finally {
            setIsUnarchiving(false);
        }
    };



    const handleClose = () => {
        setUnarchiveProjectModal(false);
        closeEditProjectPopup()
    }


    const handleUnArchiveProjectsOnSave = async () => {
        try {
            const response = await axios.post(
                `${process.env.REACT_APP_API_BASE_URL}/archiveProjects?archive=false`,
                { salesOrderNumber: salesOrder }
            );



            if (response.status === 200) {
                toast.success("Successfully unarchived the project");
                onSaveFetchProjects();
                handleClose();
            }

        } catch (error) {
            console.error("Error is", error);
            toast.error("Something went wrong 2");
        }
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
                Restore Project
            </DialogTitle>

            {/* Content */}
            <DialogContent>
                <Typography variant="body1" color="text.primary" sx={{ mb: 2 }}>
                    Are you sure you want to restore this project?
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
                    This project will be restored to your active projects list.
                </Typography>
            </DialogContent>

            {/* Footer */}
            <DialogActions sx={{ px: 3, py: 2, bgcolor: 'grey.50' }}>
                <Button
                    onClick={onClose}
                    disabled={isUnarchiving}
                    variant="outlined"
                    color="inherit"
                >
                    Cancel
                </Button>
                <Button
                    onClick={handleConfirm}
                    disabled={isUnarchiving}
                    variant="contained"
                    color="primary"
                    startIcon={isUnarchiving && <CircularProgress size={16} color="inherit" />}
                >
                    {isUnarchiving ? 'Restoring...' : 'Restore'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default UnArchiveProjectConfirmModal;