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
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { setIsArchiveView, setSelectedProjectSalesOrder } from "../../services/redux/taskOverviewSlice";
import { useDispatch, useSelector } from "react-redux";
import { setArchiveProjectName } from "../../services/redux/taskOverviewSlice";

const ArchiveModal = ({ open, onClose }) => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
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
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      {/* Header */}
      <DialogTitle
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography fontWeight={600}>Archive Projects</Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* Content */}
      <DialogContent sx={{ pt: 1 }}>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Select the project you want to view from archives.
        </Typography>

        {/* Autocomplete ComboBox */}
        <Autocomplete
          value={selectedProject}
          onChange={(event, newValue) => {
            setSelectedProject(newValue);
          }}
          options={projects}
          getOptionLabel={(option) => option.ProjectName || ""}
          filterOptions={filterOptions}
          renderOption={(props, option) => (
            <Box component="li" {...props}>
              <Box>
                <Typography variant="body2">{option.ProjectName}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {option.sales_order}
                </Typography>
              </Box>
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Search projects"
              placeholder="Search by name or sales order..."
            />
          )}
          isOptionEqualToValue={(option, value) => 
            option.sales_order === value.sales_order
          }
          noOptionsText="No projects found"
          fullWidth
        />
      </DialogContent>

      {/* Footer */}
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button 
          variant="contained" 
          style={{ backgroundColor: "black", color: "white" }} 
          onClick={handleShowArchiveProject}
        >
          Show Archive Project
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ArchiveModal;