import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Typography,
  Box,
  Autocomplete,
  TextField,
  Paper,
} from "@mui/material";
import { MdClose } from "react-icons/md";
import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { setIsArchiveView, setSelectedProjectSalesOrder } from "../../services/redux/taskOverviewSlice";
import { useDispatch, useSelector } from "react-redux";
import { setArchiveProjectName } from "../../services/redux/taskOverviewSlice";

const ArchiveModal = ({ open, onClose }) => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const dispatch = useDispatch();

  const selectedProjectSalesOrder = useSelector((state) => state.task_overview.selectedProjectSalesOrder);

  /* ---------------- Fetch ---------------- */
  useEffect(() => {
    if (!open) return;

    const fetchProjects = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_BASE_URL}/archiveProjects`
        );
        setProjects(response.data.results);
      } catch (err) {
        console.error(err);
      }
    };

    fetchProjects();
  }, [open]);

  const handleShowArchiveProject = () => {
    if (!selectedProject) {
      toast.warn("Please select a project");
      return;
    }

    dispatch(setArchiveProjectName(selectedProject.ProjectName));
    dispatch(setSelectedProjectSalesOrder(selectedProject.sales_order));
    dispatch(setIsArchiveView(true));
    onClose();
  };

  // Custom filter function to search both ProjectName and sales_order
  const filterOptions = (options, { inputValue }) => {
    const searchTerm = inputValue.toLowerCase();
    return options.filter((option) =>
      option.ProjectName?.toLowerCase().includes(searchTerm) ||
      option.sales_order?.toLowerCase().includes(searchTerm)
    );
  };

  if (!open) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          maxWidth: '420px',
          width: '100%',
          maxHeight: '500px',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '12px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.05)',
          overflow: 'hidden',
          border: '1px solid',
          borderColor: 'divider',
        }
      }}
    >
      {/* Header - Compact */}
      <DialogTitle
        sx={{
          py: 2,
          px: 3,
          borderBottom: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
          position: 'relative',
        }}
      >
        <Typography variant="h6" fontWeight={600} fontSize="1.125rem">
          View Archived Project
        </Typography>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{
            position: 'absolute',
            right: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'text.secondary',
            '&:hover': {
              backgroundColor: 'action.hover',
            }
          }}
        >
          <MdClose size={20} />
        </IconButton>
      </DialogTitle>

      {/* Content - Compact */}
      <DialogContent
        sx={{
          py: 3,
          px: 3,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          overflow: 'hidden',
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Search and select an archived project to view
        </Typography>

        {/* Search Autocomplete */}
        <Box sx={{ flexShrink: 0 }}>
          <Autocomplete
            value={selectedProject}
            onChange={(event, newValue) => {
              setSelectedProject(newValue);
            }}
            inputValue={inputValue}
            onInputChange={(event, newInputValue) => {
              setInputValue(newInputValue);
            }}
            options={projects}
            getOptionLabel={(option) => option.ProjectName || ""}
            filterOptions={filterOptions}
            renderOption={(props, option) => (
              <Box
                component="li"
                {...props}
                sx={{
                  py: 1,
                  px: 1.5,
                  '&:hover': {
                    backgroundColor: 'action.hover',
                  },
                  borderRadius: 0.5,
                  my: 0.25,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={500} noWrap>
                    {option.ProjectName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" noWrap>
                    SO: {option.sales_order}
                  </Typography>
                </Box>
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder="Search project or sales order..."
                size="small"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    fontSize: '0.875rem',
                    borderRadius: '8px',
                  },
                  '& .MuiInputLabel-root': {
                    fontSize: '0.875rem',
                  }
                }}
              />
            )}
            PaperComponent={({ children, ...props }) => (
              <Paper
                {...props}
                elevation={4}
                sx={{
                  mt: 1,
                  borderRadius: '8px',
                  border: '1px solid',
                  borderColor: 'divider',
                  '& .MuiAutocomplete-listbox': {
                    py: 0.5,
                  }
                }}
              >
                {children}
              </Paper>
            )}
            isOptionEqualToValue={(option, value) =>
              option.sales_order === value.sales_order
            }
            noOptionsText={
              <Typography variant="body2" color="text.secondary" sx={{ py: 2, px: 2, textAlign: 'center' }}>
                No projects found
              </Typography>
            }
            fullWidth
          />
        </Box>

        {/* Selected Project Details - Compact */}
        {selectedProject && (
          <Paper
            elevation={0}
            sx={{
              mt: 0.5,
              p: 1.5,
              border: '1px solid',
              borderColor: 'primary.light',
              borderRadius: 1,
              backgroundColor: 'primary.50',
              flexShrink: 0,
              animation: 'fadeIn 0.2s ease-out',
              '@keyframes fadeIn': {
                from: { opacity: 0 },
                to: { opacity: 1 },
              }
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <Typography variant="caption" fontWeight={600} color="primary.main" sx={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Selected Project
              </Typography>
              <Box>
                <Typography variant="body2" fontWeight={500} sx={{ mb: 0.25 }}>
                  {selectedProject.ProjectName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Sales Order: {selectedProject.sales_order}
                </Typography>
              </Box>
            </Box>
          </Paper>
        )}

        {/* Spacer to push button down */}
        <Box sx={{ flex: 1 }} />
      </DialogContent>

      {/* Footer - Single Action Button */}
      <DialogActions
        sx={{
          py: 2,
          px: 3,
          borderTop: '1px solid',
          borderColor: 'divider',
          backgroundColor: 'background.paper',
        }}
      >
        <Button
          onClick={handleShowArchiveProject}
          variant="contained"
          disabled={!selectedProject}
          fullWidth
          sx={{
            py: 1,
            borderRadius: '8px',
            fontWeight: 600,
            textTransform: 'none',
            fontSize: '0.875rem',
            boxShadow: 'none',
            '&:hover': {
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            },
            '&.Mui-disabled': {
              backgroundColor: 'action.disabledBackground',
              color: 'text.disabled',
            }
          }}
        >
          View Archived Project
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ArchiveModal;