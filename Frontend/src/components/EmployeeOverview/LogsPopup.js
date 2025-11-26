import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Button,
  TextField,
  FormControl,
  Select,
  MenuItem,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  styled,
  Checkbox,
  FormControlLabel,
  FormLabel,
  InputLabel,
} from "@mui/material";
import DisabledByDefaultIcon from "@mui/icons-material/DisabledByDefault";
import { format, subDays } from "date-fns";
import { ArrowUpward, ArrowDownward } from "@mui/icons-material"; // Import arrow icons for sorting

const LogsPopup = ({ open, handleClose, employee }) => {
  const [fromDate, setFromDate] = useState(
    format(subDays(new Date(), 1), "yyyy-MM-dd")
  );
  const [toDate, setToDate] = useState(
    format(subDays(new Date(), 1), "yyyy-MM-dd")
  );
  const [logs, setLogs] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [noProjectFound, setNoProjectFound] = useState(true);
  const [projectFound, setProjectFound] = useState(false);
  // Actual applied filters
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [selectAllProjects, setSelectAllProjects] = useState(true); // Set to true by default
  const [selectAllTasks, setSelectAllTasks] = useState(true); // Set to true by default
  const [ApplyProject, setApplyProject] = useState(false);
  const [pageLength, setPageLength] = useState(25);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredTasks, setFilteredTasks] = useState([]);
  // Temporary selection states
  const [tempSelectedProjects, setTempSelectedProjects] = useState([]);
  const [tempSelectedTasks, setTempSelectedTasks] = useState([]);
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [taskDropdownOpen, setTaskDropdownOpen] = useState(false);
  const [applyButtonShow, setApplyButtonShow] = useState(false);
  const [applyButtonShowTask, setApplyButtonShowTask] = useState(false);

  const [sortConfig, setSortConfig] = useState({ key: "", direction: "" }); // State for sorting

  const StyledTableContainer = styled(TableContainer)(({ theme }) => ({
    backgroundColor: "#6c6e7e",
    border: "none",
  }));

  const StyledTable = styled(Table)(({ theme }) => ({
    borderCollapse: "collapse",
    border: "none",
    width: "100%",
  }));

  const StyledTableCell = styled(TableCell)(({ theme }) => ({
    padding: "1rem !important",
    backgroundColor: "#6c6e7e", // grey background
    color: "white", // white text color
    border: "none",
    padding: "8px", // padding for better spacing
  }));

  const StyledTableHeadCell = styled(StyledTableCell)(({ theme }) => ({
    fontWeight: "bold",
    fontSize: "1rem", // adjust font size as needed
    textAlign: "center", // center-align text
    borderBottom: "1px solid #ddd", // bottom border for header
    borderColor: "whitesmoke",
  }));

  const StyledTableRow = styled(TableRow)(({ theme }) => ({
    "&:nth-of-type(odd)": {
      backgroundColor: theme.palette.action.hover,
    },
    "&:last-child td, &:last-child th": {
      border: 0,
    },
    borderBottom: "1px solid #ddd", // bottom border for rows
  }));

  const seconds2human = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours}h ${minutes}m ${secs}s`;
  };

  const fetchLogs = async () => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/employeeLogs`,
        {
          employeeId: employee?.id,
          fromDate,
          toDate,
          page: currentPage,
          itemsPerPage: pageLength,
        }
      );

      if (response.data.length === 0) {
        setNoProjectFound(true);
        setProjectFound(false);
        setLogs([]);
        setSelectedProjects([]);
        setSelectAllProjects(false);
      } else {
        setNoProjectFound(false);
        setProjectFound(true);
        setLogs(response.data);
        setTotalItems(response.data.length);
        initializeSelectedItems(response.data);
      }
    } catch (error) {
      console.error("Error fetching employee logs:", error);
      setTimeout(handleClose, 1500);
    }
  };

  useEffect(() => {
    if (open) {
      fetchLogs();
    }
  }, [open, fromDate, toDate, currentPage, employee]);

  const handlePrevious = () => {
    setCurrentPage(Math.max(currentPage - 1, 1));
  };

  const handleNext = () => {
    setCurrentPage(
      Math.min(currentPage + 1, Math.ceil(totalItems / pageLength))
    );
  };

  const initializeSelectedItems = (data) => {
    const projects = [...new Set(data.map((log) => log.projectName))];
    const tasks = [...new Set(data.map((log) => log.taskName))];

    // Initialize temporary selections
    setTempSelectedProjects(projects);
    setTempSelectedTasks(tasks);
  };

  const handleCheckboxChange = (event) => {
    const { value, checked, name } = event.target;

    if (name === "project") {
      if (checked) {
        setApplyButtonShow(true);
        setTempSelectedProjects((prev) => [...prev, value]);
      } else {
        setApplyButtonShow(false);
        setTempSelectedProjects((prev) =>
          prev.filter((item) => item !== value)
        );
      }
    } else if (name === "task") {
      if (checked) {
        setApplyButtonShowTask(true);
        setTempSelectedTasks((prev) => [...prev, value]);
      } else {
        setApplyButtonShowTask(false);
        setTempSelectedTasks((prev) => prev.filter((item) => item !== value));
      }
    }
  };

  const handleApply = () => {
    // Move temporary selections into the actual filter state
    setSelectedProjects(tempSelectedProjects);
    setSelectedTasks(tempSelectedTasks);

    // Filter tasks based on selected projects
    const filtered = logs.filter((log) =>
      tempSelectedProjects.includes(log.projectName)
    );
    setFilteredTasks([...new Set(filtered.map((log) => log.taskName))]);

    setApplyProject(true); // Indicate that filtering has been applied

    // Close the project and task dropdowns manually
    setProjectDropdownOpen(false); // Close the project dropdown
    setTaskDropdownOpen(false); // Close the task dropdown (if opened)
  };

  // Opening/closing the project dropdown
  const handleProjectDropdownToggle = () => {
    setProjectDropdownOpen((prev) => !prev);
  };

  // Opening/closing the task dropdown
  const handleTaskDropdownToggle = () => {
    setTaskDropdownOpen((prev) => !prev);
  };

  // Handle 'Select All' for projects
  const handleSelectAllChange = (e, type) => {
    if (type === "project") {
      if (e.target.checked) {
        const allProjects = [...new Set(logs.map((log) => log.projectName))];
        setTempSelectedProjects(allProjects);
        setSelectAllProjects(true);
        filterTasks(allProjects); // Filter tasks based on all projects
      } else {
        setTempSelectedProjects([]);
        setSelectAllProjects(false);
        setFilteredTasks([]); // Clear tasks when no project is selected
      }
    } else if (type === "task") {
      if (e.target.checked) {
        setTempSelectedTasks(filteredTasks); // Select all tasks in filteredTasks
        setSelectAllTasks(true);
      } else {
        setTempSelectedTasks([]);
        setSelectAllTasks(false);
      }
    }
  };

  // Sync 'Select All' for projects
  useEffect(() => {
    const allProjects = [...new Set(logs.map((log) => log.projectName))];
    if (tempSelectedProjects.length === allProjects.length) {
      setSelectAllProjects(true);
    } else {
      setSelectAllProjects(false);
    }
  }, [tempSelectedProjects]);

  // Sync 'Select All' for tasks
  useEffect(() => {
    const relevantSelectedTasks = tempSelectedTasks.filter((task) =>
      filteredTasks.includes(task)
    );
    if (relevantSelectedTasks.length === filteredTasks.length) {
      setSelectAllTasks(true);
    } else {
      setSelectAllTasks(false);
    }
  }, [tempSelectedTasks, filteredTasks]);

  // Filter tasks based on selected projects
  const filterTasks = (selectedProjects) => {
    const tasksForProjects = logs
      .filter((log) => selectedProjects.includes(log.projectName))
      .map((log) => log.taskName);
    setFilteredTasks([...new Set(tasksForProjects)]);
  };

  const filteredLogs = logs.filter((log) => {
    const searchLowerCase = searchQuery.toLowerCase();
    return (
      log.projectName.toLowerCase().includes(searchLowerCase) ||
      log.taskName.toLowerCase().includes(searchLowerCase) ||
      log.activity.toLowerCase().includes(searchLowerCase) ||
      log.logs.toLowerCase().includes(searchLowerCase)
    );
  });

  // const currentData = filteredLogs
  //   .filter((log) =>
  //     selectedProjects.length === 0
  //       ? true
  //       : selectedProjects.includes(log.projectName)
  //   )
  //   .filter((log) =>
  //     selectedTasks.length === 0 ? true : selectedTasks.includes(log.taskName)
  //   )
  //   .slice((currentPage - 1) * pageLength, currentPage * pageLength);

  const renderSortIcon = (column) => {
    if (sortConfig.key === column) {
      return sortConfig.direction === "asc" ? (
        <ArrowUpward fontSize="small" />
      ) : (
        <ArrowDownward fontSize="small" />
      );
    }
    return null;
  };

  // Sorting logic
  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  // Apply sorting to the filteredLogs array
  const sortedLogs = [...filteredLogs].sort((a, b) => {
    if (sortConfig.key) {
      let compareA = a[sortConfig.key] || ""; // In case of null/undefined values
      let compareB = b[sortConfig.key] || "";

      // Convert date strings to Date objects for comparison
      if (sortConfig.key === "date") {
        compareA = new Date(compareA);
        compareB = new Date(compareB);
      }

      if (sortConfig.direction === "asc") {
        return compareA > compareB ? 1 : -1;
      } else {
        return compareA < compareB ? 1 : -1;
      }
    }
    return 0;
  });

  // Now apply pagination to the sorted data
  const currentData = sortedLogs
    .filter((log) =>
      selectedProjects.length === 0
        ? true
        : selectedProjects.includes(log.projectName)
    )
    .filter((log) =>
      selectedTasks.length === 0 ? true : selectedTasks.includes(log.taskName)
    )
    .slice((currentPage - 1) * pageLength, currentPage * pageLength);

  const firstItem = (currentPage - 1) * pageLength + 1;
  const lastItem = Math.min(currentPage * pageLength, totalItems);

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="xl"
      fullWidth
      scroll="paper"
      PaperProps={{
        style: {
          height: "90vh",
          maxHeight: "90vh",
        },
      }}
    >
      <DialogTitle
        style={{
          padding: "3px",
          textAlign: "left",
          fontFamily: "Nunito",
          color: "#4e73df",
          fontWeight: "500",
          fontSize: "2rem", // Responsive font size
          marginLeft:'10px'
        }}
      >
        {employee && employee.Name}
        <DisabledByDefaultIcon
          onClick={handleClose}
          style={{
            float: "right",
            cursor: "pointer",
            color: "red",
            fontSize: "3rem",
          }}
        />
        <hr style={{ padding: "0", margin: "0" }} />
      </DialogTitle>

      <DialogContent>
        {/* Filters Bar */}
        <Box
          display="flex"
          alignItems="center"
          gap={2}
          sx={{ borderBottom: 1, borderColor: "divider", mb: 1, pb: 1 }}
        >
          <Typography variant="body2" sx={{ pr: 1 }}>
            From<sup style={{ color: "red" }}>*</sup>
          </Typography>

          <TextField
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            InputProps={{
              inputProps: { max: format(new Date(), "yyyy-MM-dd") },
            }}
            size="small"
            sx={{
              mr: 2,
              minWidth: "130px",
              width: "25vw",
              marginBottom: "0.5rem",
            }}
          />

          <Typography variant="body2" sx={{ pr: 1 }}>
            To<sup style={{ color: "red" }}>*</sup>
          </Typography>

          <TextField
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            InputProps={{
              inputProps: { max: format(new Date(), "yyyy-MM-dd") },
            }}
            size="small"
            sx={{
              mr: 2,
              minWidth: "130px",
              width: "25vw",
              marginBottom: "0.5rem",
            }}
          />

          {/* No project found */}
          {noProjectFound && (
            <FormControl size="small" sx={{ mr: 2, minWidth: "11rem" }}>
              <Select
                value=""
                displayEmpty
                inputProps={{ "aria-label": "No Project Found" }}
                style={{
                  backgroundColor: "red",
                  color: "white",
                  fontFamily: "Nunito",
                  width: "100%",
                }}
              >
                <MenuItem value="" disabled>
                  No Project Found
                </MenuItem>
              </Select>
            </FormControl>
          )}

          <Box display="flex" alignItems="center" gap={1}>
            <FormLabel>Show</FormLabel>
            <FormControl size="small" sx={{ minWidth: "80px" }}>
              <Select
                value={pageLength}
                onChange={(e) => setPageLength(e.target.value)}
                displayEmpty
              >
                {[10, 25, 50, 100].map((length) => (
                  <MenuItem key={length} value={length}>
                    {length}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormLabel>entries</FormLabel>
          </Box>

          <TextField
            size="small"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ width: "200px" }}
          />
          {/* Project dropdown */}
          {projectFound && (
            <FormControl size="small" sx={{ mr: 2, minWidth: "11rem" }}>
              <Select
                multiple
                value={tempSelectedProjects}
                open={projectDropdownOpen}
                onClose={() => setProjectDropdownOpen(false)}
                onOpen={handleProjectDropdownToggle}
                displayEmpty
                renderValue={() => "Select project"}
                inputProps={{ "aria-label": "Select Project" }}
                style={{ color: "black", fontFamily: "Nunito", width: "100%" }}
                MenuProps={{
                  PaperProps: { style: { maxHeight: 250, width: "25rem" } },
                }}
              >
                <MenuItem dense>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectAllProjects}
                        onChange={(e) => handleSelectAllChange(e, "project")}
                        size="medium"
                      />
                    }
                    label="All"
                  />
                </MenuItem>

                <hr style={{ margin: "0", width: "100%" }} />

                {[...new Set(logs.map((log) => log.projectName))].map(
                  (project, i) => (
                    <MenuItem key={i} value={project} dense>
                      <FormControlLabel
                        control={
                          <Checkbox
                            name="project"
                            checked={tempSelectedProjects.includes(project)}
                            onChange={handleCheckboxChange}
                            value={project}
                          />
                        }
                        label={project}
                      />
                    </MenuItem>
                  )
                )}

                {(selectAllProjects || applyButtonShow) && (
                  <MenuItem>
                    <Button
                      onClick={handleApply}
                      variant="contained"
                      color="primary"
                    >
                      Apply
                    </Button>
                  </MenuItem>
                )}
              </Select>
            </FormControl>
          )}

          {/* Task dropdown */}
          {ApplyProject && (
            <FormControl size="small" sx={{ mr: 2, minWidth: "11rem" }}>
              <Select
                multiple
                value={tempSelectedTasks}
                open={taskDropdownOpen}
                onClose={() => setTaskDropdownOpen(false)}
                onOpen={handleTaskDropdownToggle}
                displayEmpty
                renderValue={() => "Select Task"}
                inputProps={{ "aria-label": "Select Task" }}
                style={{ color: "black", fontFamily: "Nunito", width: "100%" }}
                MenuProps={{
                  PaperProps: { style: { maxHeight: 250, width: "25rem" } },
                }}
              >
                <MenuItem>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectAllTasks}
                        onChange={(e) => handleSelectAllChange(e, "task")}
                      />
                    }
                    label="All"
                  />
                </MenuItem>

                <hr style={{ margin: "0", width: "100%" }} />

                {filteredTasks.map((task, i) => (
                  <MenuItem key={i} value={task}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          name="task"
                          checked={tempSelectedTasks.includes(task)}
                          onChange={handleCheckboxChange}
                          value={task}
                        />
                      }
                      label={task}
                    />
                  </MenuItem>
                ))}

                {(selectAllTasks || applyButtonShowTask) && (
                  <MenuItem>
                    <Button
                      onClick={handleApply}
                      variant="contained"
                      color="primary"
                    >
                      Apply
                    </Button>
                  </MenuItem>
                )}
              </Select>
            </FormControl>
          )}
        </Box>

        {/* Pagination and Search */}

        <Box sx={{ maxHeight: "50vh", overflowY: "auto" }}>
          <StyledTableContainer
            component={Paper}
            sx={{ maxHeight: "inherit", overflow: "auto" }}
          >
            <StyledTable id="LogTable">
              <TableHead>
                <TableRow>
                  <StyledTableHeadCell onClick={() => handleSort("date")}>
                    Date {renderSortIcon("date")}
                  </StyledTableHeadCell>
                  <StyledTableHeadCell
                    onClick={() => handleSort("projectName")}
                  >
                    Project Name {renderSortIcon("projectName")}
                  </StyledTableHeadCell>
                  <StyledTableHeadCell onClick={() => handleSort("taskName")}>
                    Task Name {renderSortIcon("taskName")}
                  </StyledTableHeadCell>
                  <StyledTableHeadCell
                    onClick={() => handleSort("timeRequired")}
                  >
                    Time Required (Hr:Min) {renderSortIcon("timeRequired")}
                  </StyledTableHeadCell>
                  <StyledTableHeadCell onClick={() => handleSort("timeTaken")}>
                    Time Taken (Hr:Min) {renderSortIcon("timeTaken")}
                  </StyledTableHeadCell>
                  <StyledTableHeadCell onClick={() => handleSort("activity")}>
                    Activity {renderSortIcon("activity")}
                  </StyledTableHeadCell>
                  <StyledTableHeadCell onClick={() => handleSort("logs")}>
                    Logs {renderSortIcon("logs")}
                  </StyledTableHeadCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {currentData && currentData.length > 0 ? (
                  currentData.map((log, index) => {
                    const timeRequired = seconds2human(
                      parseInt(log.timeRequired)
                    );
                    const timeTaken = log.timeTaken
                      ? seconds2human(parseInt(log.timeTaken))
                      : "-";
                    return (
                      <StyledTableRow key={index}>
                        <StyledTableCell>
                          {new Date(log.date).toISOString().split("T")[0]}
                        </StyledTableCell>
                        <StyledTableCell>{log.projectName}</StyledTableCell>
                        <StyledTableCell>{log.taskName}</StyledTableCell>
                        <StyledTableCell>{timeRequired}</StyledTableCell>
                        <StyledTableCell>{timeTaken}</StyledTableCell>
                        <StyledTableCell>
                          {log.activity.split("\n").map((line, lineIndex) => (
                            <span key={lineIndex}>
                              {line}
                              <br />
                            </span>
                          ))}
                        </StyledTableCell>
                        <StyledTableCell>
                          {log.logs.split("\n").map((line, lineIndex) => (
                            <span key={lineIndex}>
                              {line}
                              <br />
                            </span>
                          ))}
                        </StyledTableCell>
                      </StyledTableRow>
                    );
                  })
                ) : (
                  <StyledTableRow>
                    <StyledTableCell
                      colSpan={7}
                      style={{ textAlign: "center" }}
                    >
                      No data available in table.
                    </StyledTableCell>
                  </StyledTableRow>
                )}
              </TableBody>
            </StyledTable>
          </StyledTableContainer>
        </Box>

        {/* Pagination Controls */}
        <Box
          mt={2}
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
        >
          <Typography variant="body2" style={{ marginBottom: "0.5rem" }}>
            Showing {firstItem} to {lastItem} of {totalItems} entries
          </Typography>

          <DialogActions>
            <Button onClick={handlePrevious} disabled={currentPage === 1}>
              Previous
            </Button>
            <Button
              onClick={handleNext}
              disabled={currentPage === Math.ceil(totalItems / pageLength)}
            >
              Next
            </Button>
          </DialogActions>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default LogsPopup;
