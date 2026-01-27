import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Button,
  IconButton
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

export default function ToggleApprovedCompletedIncompleteTaskModal({ isOpen, onClose }) {
  const [items, setItems] = useState([
    { value: "approved", check: false },
    { value: "completed", check: false },
    { value: "incomplete", check: false }
  ]);

  const handleCheckboxChange = (index) => {
    const newItems = [...items];
    newItems[index].check = !newItems[index].check;
    setItems(newItems);
  };

  const handleSubmit = () => {
    console.log('Selected items:', items.filter(item => item.check));
    onClose();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        Select task filter
        <IconButton
          aria-label="close"
          onClick={onClose}
          sx={{ color: 'grey.500' }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <FormGroup>
          {items.map((item, index) => (
            <FormControlLabel
              key={index}
              control={
                <Checkbox
                  checked={item.check}
                  onChange={() => handleCheckboxChange(index)}
                />
              }
              label={item.value.charAt(0).toUpperCase() + item.value.slice(1)}
            />
          ))}
        </FormGroup>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="outlined">
          Cancel
        </Button>
        <Button onClick={handleSubmit} variant="contained">
          Apply
        </Button>
      </DialogActions>
    </Dialog>
  );
}