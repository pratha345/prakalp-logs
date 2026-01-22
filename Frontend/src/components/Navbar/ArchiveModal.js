import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  IconButton,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Checkbox,
  Box,
  TextField,
  Pagination,
  Stack,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useState, useEffect, useMemo } from "react";
import axios from "axios";
import Fuse from "fuse.js";
import { toast } from "react-toastify";
import { setIsArchiveView, setSelectedProjectSalesOrder } from "../../services/redux/taskOverviewSlice";
import { useDispatch, useSelector } from "react-redux";
import { setArchiveProjectName } from "../../services/redux/taskOverviewSlice";
const ITEMS_PER_PAGE = 12;

const ArchiveModal = ({ open, onClose }) => {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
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
        const data = response.data.results.map((p) => ({
          ...p,
          checked: false,
        }));
        setProjects(data);
      } catch (err) {
        console.error(err);
      }
    };

    fetchProjects();
  }, [open]);

  /* ---------------- Fuse ---------------- */
  const fuse = useMemo(
    () =>
      new Fuse(projects, {
        keys: ["ProjectName", "sales_order"],
        threshold: 0.35,
      }),
    [projects]
  );

  const filteredProjects = search
    ? fuse.search(search).map((r) => r.item)
    : projects;

  /* ---------------- Pagination ---------------- */
  const totalPages = Math.ceil(filteredProjects.length / ITEMS_PER_PAGE);

  const paginatedProjects = filteredProjects.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  const handleCheckboxChange = (sales_order) => {
    setProjects((prev) =>
      prev.map((p) => ({
        ...p,
        checked: p.sales_order === sales_order,
      }))
    );
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1);
  };


  const handleShowArchiveProject = () => {
    const selectedProject = projects.find((p) => p.checked === true);
    if (!selectedProject) {
      toast.warn("Please select a project");
      return;
    }
    if (selectedProject) {
   
      dispatch(setArchiveProjectName(selectedProject.ProjectName));
      dispatch(setSelectedProjectSalesOrder(selectedProject.sales_order));
      dispatch(setIsArchiveView(true));
      onClose();
    }
  }

  console.log("selected project", selectedProjectSalesOrder);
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
          Select the projects you want to archive.
        </Typography>

        {/* 🔍 Search */}
        <TextField
          fullWidth
          size="small"
          placeholder="Search projects..."
          value={search}
          onChange={handleSearchChange}
          sx={{ mb: 2 }}
        />

        {/* List */}
        <Box
          sx={{
            maxHeight: 320,
            overflow: "auto",
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 1,
          }}
        >
          <List dense disablePadding>
            {paginatedProjects.map((project) => (
              <ListItem key={project.sales_order} divider disablePadding>
                <ListItemButton
                  onClick={() =>
                    handleCheckboxChange(project.sales_order)
                  }
                >
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <Checkbox size="small" checked={project.checked} />
                  </ListItemIcon>
                  <ListItemText
                    primary={project.ProjectName}
                    secondary={project.sales_order}
                  />
                </ListItemButton>
              </ListItem>
            ))}

            {filteredProjects.length === 0 && (
              <ListItem>
                <ListItemText primary="No projects found" />
              </ListItem>
            )}
          </List>
        </Box>

        {/* Pagination */}
        {totalPages > 1 && (
          <Stack alignItems="center" mt={2}>
            <Pagination
              count={totalPages}
              page={page}
              onChange={(_, value) => setPage(value)}
              size="small"
            />
          </Stack>
        )}
      </DialogContent>

      {/* Footer */}
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" style={{ backgroundColor: "black", color: "white" }} onClick={handleShowArchiveProject}>
          Show Archive Project
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ArchiveModal;
