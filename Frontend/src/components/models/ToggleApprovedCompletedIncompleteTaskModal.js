import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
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
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { setTaskDetailsFilters } from "../../services/redux/taskOverviewSlice";

export default function ToggleApprovedCompletedIncompleteTaskModal({
  isOpen,
  onClose,
  onSaveFetchProjects
}) {
  const dispatch = useDispatch();

  const taskFilterDetails = useSelector(
    (state) => state.task_overview.taskFilterDetails ?? []
  );

  const [localFilters, setLocalFilters] = useState([]);

  // sync redux → local when modal opens
  useEffect(() => {
    if (isOpen) {
      setLocalFilters(taskFilterDetails);
    }
  }, [isOpen, taskFilterDetails]);

  const handleCheckboxChange = (index) => {
    setLocalFilters((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, check: !item.check } : item
      )
    );
  };

  const handleSubmit = () => {
    dispatch(setTaskDetailsFilters(localFilters)); // ✅ correct
    onClose();
    onSaveFetchProjects();
  };

  return (
    <Dialog open={isOpen} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between" }}>
        Select task filter
        <IconButton onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <FormGroup>
          {localFilters.map((item, index) => (
            <FormControlLabel
              key={item.name}
              control={
                <Checkbox
                  checked={item.check}
                  onChange={() => handleCheckboxChange(index)}
                />
              }
              label={item.name.charAt(0).toUpperCase() + item.name.slice(1)}
            />
          ))}
        </FormGroup>
      </DialogContent>

      <DialogActions>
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
