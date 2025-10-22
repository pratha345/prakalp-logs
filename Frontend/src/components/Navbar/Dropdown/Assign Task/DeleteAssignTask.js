import React from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
} from "@mui/material";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { toast } from "react-toastify";
import { getUserDataFromToken } from "../../../../utils/tokenUtils";

const theme = createTheme({
  typography: {
    fontFamily: "Nunito, sans-serif",
  },
});

const DeleteAssignTask = ({
  open,
  handleClose,
  task,
  taskData,
  empid,
  tasktimeemp,
  Activity,
  timingId,
  onSaveFetchProjects,
}) => {
  const userData = getUserDataFromToken();

  const handleDeleteAssignTask = async () => {
    try {
      const token = localStorage.getItem("token"); // Assuming token is stored in localStorage for auth
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/deleteAssignTask`,
        {
          taskid: taskData,
          AssignedTo_emp: empid,
          tasktimeemp: tasktimeemp,
          Activity: Activity,
          timetocomplete_emp: timingId,
          deletedBy: userData.Name,
        }
      );

      if (response.status === 200) {
        toast.success("Assigned task deleted successfully.");
        onSaveFetchProjects(); // Call the function to refetch updated project data
        handleClose(); // Close the assign task dialog
      } else {
        console.error("Failed to delete assigned task:", response.data.message);
        toast.error("Failed to delete assigned task.");
      }
    } catch (error) {
      console.error("Error deleting assigned task:", error);
      toast.error("Error deleting assigned task.");
    }
  };
  return (
    <ThemeProvider theme={theme}>
      <Dialog
        open={open}
        onClose={handleClose}
        aria-labelledby="delete-project-title"
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle
          id="delete-project-title"
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography
            variant="h6"
            component="div"
            color="#e74c3c"
            sx={{ fontWeight: "bold" }}
          >
            Delete Subtask?
          </Typography>
          <FontAwesomeIcon
            onClick={handleClose}
            icon={faTimes}
            style={{ color: "gray", cursor: "pointer" }}
          />
        </DialogTitle>
        <hr
          style={{ margin: "0", color: "#b2babb", backgroundColor: "#b2babb" }}
        />
        <DialogContent>
          <div style={{ textAlign: "center" }}>
            Are you sure you want to permanently remove this assigned task?
          </div>
          <div style={{ fontWeight: "700", textAlign: "center" }}>
            "{task.taskName || taskData.taskId}" ?
          </div>
        </DialogContent>
        <hr
          style={{ margin: "0", color: "#b2babb", backgroundColor: "#b2babb" }}
        />
        <DialogActions>
          <Button
            style={{ backgroundColor: "gray", color: "white" }}
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            style={{ backgroundColor: "#6495ED", color: "white" }}
            onClick={handleDeleteAssignTask}
          >
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </ThemeProvider>
  );
};

export default DeleteAssignTask;
