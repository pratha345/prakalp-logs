import React from 'react';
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

  const handleExclusiveChange = (event) => {
    const { name, checked } = event.target;

    if (checked) {
      setFilterOptions({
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
      setFilterOptions({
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
    setFilterOptions({
      amc: false,
      internal: false,
      lessThanTenTasks: false,
      aToZ: false,
      hrProjects: false,
      inactiveprojects: false,
    });
  };

  const handleSave = () => {
    onSave(filterOptions);
    onClose();
  };

  return (
    <ThemeProvider theme={theme}>
      <Dialog open={open} onClose={onClose}>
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
                  checked={!!filterOptions[name]}
                  onChange={handleExclusiveChange}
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
