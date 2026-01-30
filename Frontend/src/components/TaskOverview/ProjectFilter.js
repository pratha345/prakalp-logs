import React, { useState } from 'react';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Checkbox,
  FormControlLabel,
  Button,
} from '@mui/material';

const ProjectFilter = ({ open, onClose, onSave, filterOptions, setFilterOptions }) => {
  const theme = createTheme({
    typography: {
      fontFamily: 'Nunito, sans-serif',
    },
  });

  // Local state to track checkbox changes before saving
  const [localFilterOptions, setLocalFilterOptions] = useState(filterOptions);

  // Update local state when filterOptions prop changes (when dialog opens)
  React.useEffect(() => {
    setLocalFilterOptions(filterOptions);
  }, [filterOptions]);

  const handleCheckboxChange = (event) => {
    const { name, checked } = event.target;
    
    // For exclusive behavior (only one filter can be selected at a time)
    if (checked) {
      setLocalFilterOptions({
        amc: false,
        internal: false,
        lessThanTenTasks: false,
        aToZ: false,
        hrProjects: false,
        inactiveprojects: false,
        [name]: true,
      });
    } else {
      // Allow clearing all filters if unchecking the currently selected one
      setLocalFilterOptions({
        amc: false,
        internal: false,
        lessThanTenTasks: false,
        aToZ: false,
        hrProjects: false,
        inactiveprojects: false,
      });
    }
  };

  const handleClearAll = () => {
    setLocalFilterOptions({
      amc: false,
      internal: false,
      lessThanTenTasks: false,
      aToZ: false,
      hrProjects: false,
      inactiveprojects: false,
    });
  };

  const handleSave = () => {
    // Apply filters only when Save is clicked
    setFilterOptions(localFilterOptions);
    onSave(localFilterOptions);
    onClose();
  };

  const handleClose = () => {
    // Reset local state to original filterOptions when closing without saving
    setLocalFilterOptions(filterOptions);
    onClose();
  };

  return (
    <ThemeProvider theme={theme}>
      <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Filter projects</DialogTitle>
        <DialogContent>
          {[
            { name: 'amc', label: 'AMC' },
            { name: 'internal', label: 'Internal' },
            { name: 'lessThanTenTasks', label: 'Less than 10 tasks' },
            { name: 'aToZ', label: 'A to Z' },
            { name: 'hrProjects', label: 'HR Projects' },
            { name: 'inactiveprojects', label: 'Hide inactive projects (7+ days)' },
          ].map(({ name, label }) => (
            <FormControlLabel
              key={name}
              control={
                <Checkbox
                  name={name}
                  checked={!!localFilterOptions[name]}
                  onChange={handleCheckboxChange}
                />
              }
              label={label}
            />
          ))}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClearAll} variant="outlined" color="error">
            Clear All
          </Button>
          <Button onClick={handleSave} variant="contained" color="success">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default ProjectFilter;