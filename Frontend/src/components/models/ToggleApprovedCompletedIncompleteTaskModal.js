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
  IconButton,
  Typography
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
    dispatch(setTaskDetailsFilters(localFilters));
    onClose();
    onSaveFetchProjects();
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle
        sx={{
          py: 1,
          px: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between"
        }}
      >
        <Typography variant="subtitle2" fontWeight={600}>
          Task Filters
        </Typography>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ px: 2, py: 1 }}>
        <FormGroup>
          {localFilters.map((item, index) => (
            <FormControlLabel
              key={item.name}
              sx={{ my: 0 }}
              control={
                <Checkbox
                  size="small"
                  checked={item.check}
                  onChange={() => handleCheckboxChange(index)}
                />
              }
              label={
                <Typography variant="body2">
                  {item.name.charAt(0).toUpperCase() + item.name.slice(1)}
                </Typography>
              }
            />
          ))}
        </FormGroup>
      </DialogContent>

      <DialogActions sx={{ px: 2, py: 1 }}>
        <Button size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button size="small" variant="contained" onClick={handleSubmit}>
          Apply
        </Button>
      </DialogActions>
    </Dialog>
  );
}
