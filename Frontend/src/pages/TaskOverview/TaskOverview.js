import React, { useState, useEffect, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Navbar from "../../components/Navbar/Navbar";
import "../../pages/TaskOverview/TaskOverview.css";
import Footer from "../../components/Footer";
import EditProjectPopup from "../../components/TaskOverview/EditProjectPopup";
import DeleteProjectPopup from "../../components/TaskOverview/DeleteProjectPopup";
import AddTaskModal from "../../components/Navbar/Dropdown/Add Task/AddTask";
import ProjectFilter from "../../components/TaskOverview/ProjectFilter";
import AggregateTaskView from "../../components/TaskOverview/AggregateTaskView";
import IndividualTaskView from "../../components/TaskOverview/IndividualTaskView";
import axios from "axios";
import funnel from "../../assets/images/icons/Funnel.svg";
import funnelFilled from "../../assets/images/icons/FunnelFilled.svg";
import { faDownload } from "@fortawesome/free-solid-svg-icons";
import DownloadLogsAllEmployeePerProjectModal from "../../components/TaskOverview/DownloadLogsAllEmployeePerProjectModal.js";
import {
  closeDownloadLogsModal,
  openDownloadLogsModal,
} from "../../services/redux/downloadLogsSlice.js";
import {
  faEye,
  faEyeSlash,
  faTrashAlt,
  faPencilAlt,
  faPlus,
  faMinus,
} from "@fortawesome/free-solid-svg-icons";
import CircularProgress from "@mui/material/CircularProgress";
import { useNavigate } from "react-router-dom";
import { getUserDataFromToken } from "../../utils/tokenUtils";
import PendingTask from "../../components/TaskOverview/PendingTask.js";
import Pagination from '@mui/material/Pagination';

import { istConvertor } from "../../handler.js";
import { useMemo } from "react";
import ToggleApprovedCompletedIncompleteTaskModal from "../../components/models/ToggleApprovedCompletedIncompleteTaskModal.js";
import PaginationFooter from "../../components/Pagination.js";


const today = new Date();
today.setHours(0, 0, 0, 0);

const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const seconds2dayhrmin = (ss) => {
  const s = ss % 60;
  const h = Math.floor((ss % 28800) / 3600);
  const m = Math.floor((ss % 3600) / 60);
  const d = Math.floor((ss % 230400) / 28800);

  const formattedH = h < 10 ? "0" + h : h;
  const formattedM = m < 10 ? "0" + m : m;
  const formattedD = d < 10 ? "0" + d : d;

  return ` ${formattedD} : ${formattedH} : ${formattedM} `;
};

const getBackgroundColor = (proj_status) => {
  switch (proj_status) {
    case 1:
      return "#ADD8E6";
    case 2:
      return "#ffff00ad";
    case 3:
      return "#ff8d00b8";
    case 4:
      return "#04ff00b8";
    default:
      return "#FFFFFF";
  }
};

function TaskOverview() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const isDownloadModalOpen = useSelector(
    (state) => state.downloadLogsReducer.isDownloadModalOpen
  );

  const handleDownloadLogs = useCallback((project) => {
    setProjectName(project);
    dispatch(openDownloadLogsModal());
  }, [dispatch]);

  const handleDownloadModalClose = useCallback(() => {
    dispatch(closeDownloadLogsModal());
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/");
    }
  }, [navigate]);

  const [showComplete, setShowComplete] = useState(false);
  const [showTimeComplete, setShowTimeComplete] = useState(true);
  const [isFunnelFilled, setIsFunnelFilled] = useState(false);
  const [taskDetailsWidth, setTaskDetailsWidth] = useState(0);
  const [expandedProjects, setExpandedProjects] = useState({});
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [editProjectDialogOpen, setEditProjectDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projects, setProjects] = useState([]);
  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false);
  const [filterProjectDialogOpen, setFilterProjectDialogOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [projectName, setProjectName] = useState(null);
  const [showTimeDetails, setShowTimeDetails] = useState(true);
  const [projectTimeDetails, setProjectTimeDetails] = useState({});
  const [loading, setLoading] = useState(true);
  const [showMask, setShowMask] = useState(false);
  const [progress, setProgress] = useState(0);
  const [noTaskMessage, setNoTaskMessage] = useState("");
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState({
    amc: false,
    internal: false,
    lessThanTenTasks: false,
    hrProjects: false,
    inactiveprojects: true,
    aToZ: false,
  });
  const [showPendingTask, setShowPendingTask] = useState(false);
  const [paginationInfo, setPaginationInfo] = useState({});
  const [page, setPage] = useState(1);
  const [searchProject, setSearchProject] = useState("");
  const [isSwitchingArchive, setIsSwitchingArchive] = useState(false);
  const [hasInitialLoadCompleted, setHasInitialLoadCompleted] = useState(false);

  const selectedProjectSalesOrder = useSelector((state) => state.task_overview?.selectedProjectSalesOrder);
  const employeeTaskLastDate = useSelector((state) => state.task_overview?.employeeTaskLastDate);
  const taskFilterDetails = useSelector((state) => state.task_overview?.taskFilterDetails);
  const userData = getUserDataFromToken();
  const isArchiveView = useSelector((state) => state.task_overview?.isArchiveView);
  const userRole = useSelector((state) => state.profile?.profileDetails?.[0]?.Type);




  useEffect(() => {
    const justLoggedIn = sessionStorage.getItem("justLoggedIn");
    if (justLoggedIn) {
      setShowPendingTask(true);
      sessionStorage.removeItem("justLoggedIn");
    }
  }, []);

  const fetchProjects = useCallback(async (filters = filterOptions, currentPage = page) => {
    const superUserRoles = new Set(["Admin", "Team Leader"]);
    const normalizedEmail = userData?.Type;
    const isAdminUser = superUserRoles.has(normalizedEmail);

    setIsFunnelFilled(
      filters.amc ||
      filters.internal ||
      filters.lessThanTenTasks ||
      filters.hrProjects ||
      filters.inactiveprojects
    );

    try {
      const requestBody = {
        token: localStorage.getItem("token"),
        is_complete: "0",
        amc: filters.amc,
        internal: filters.internal,
        hrProjects: filters.hrProjects,
        lessThanTenTasks: filters.lessThanTenTasks,
        inactiveprojects: isAdminUser ? false : filters.inactiveprojects,
        aToZ: filters.aToZ,
        page: currentPage,
        limit: 12,
        project_name: searchProject,
        isArchiveView: isArchiveView,
        selectedProjectSalesOrder: selectedProjectSalesOrder,
        lastDate: employeeTaskLastDate
      };


      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/taskOverview`,
        requestBody
      );

      const data = response.data;

      if (data.message === "No Task Assign") {
        setNoTaskMessage(data.message);
        setProjects([]);
        setPaginationInfo({});
      } else {
        setProjects(data?.projects || []);
        setPaginationInfo(data?.pagination || {});
        setNoTaskMessage("");
      }

    } catch (error) {
      console.error("Error:", error);
      setNoTaskMessage("Error loading projects");
      setProjects([]);
      setPaginationInfo({});
    } finally {
      setLoading(false);
      setIsSwitchingArchive(false);
      setHasInitialLoadCompleted(true);
    }
  }, [userData?.Type, searchProject, isArchiveView, selectedProjectSalesOrder, employeeTaskLastDate]);

  // Initial load effect - only runs once on mount
  useEffect(() => {
    if (!hasInitialLoadCompleted) {
      setLoading(true);
      fetchProjects(filterOptions, 1);
    }
  }, []);

  // Effect for filter/page changes
  useEffect(() => {
    if (hasInitialLoadCompleted) {
      setLoading(true);
      const timer = setTimeout(() => {
        fetchProjects(filterOptions, page);
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [filterOptions, page, searchProject]);

  // Effect for archive view changes
  useEffect(() => {
    if (hasInitialLoadCompleted && isArchiveView !== undefined) {
      setIsSwitchingArchive(true);
      setLoading(true);
      setPage(1);

      const timer = setTimeout(() => {
        fetchProjects(filterOptions, 1);
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [isArchiveView]);

  // Remove the problematic initial loading animation effect
  // This was conflicting with the actual data loading
  useEffect(() => {
    // Set a maximum loading time to prevent infinite loading
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn("Loading timeout - forcing display");
        setLoading(false);
        setHasInitialLoadCompleted(true);
      }
    }, 10000); // 10 second timeout

    return () => clearTimeout(timeout);
  }, [loading]);

  const handlefetchProjects = useCallback(() => {
    setLoading(true);
    fetchProjects(filterOptions, page);
  }, [fetchProjects, filterOptions, page]);

  const toggleShowComplete = useCallback((e) => {
    e.stopPropagation();
    setShowComplete((prevShowComplete) => {
      const newValue = !prevShowComplete;
      localStorage.setItem("showCompletedTasks", JSON.stringify(newValue));
      return newValue;
    });
  }, []);

  const toggleShowTimeComplete = useCallback((projectId) => {
    setProjectTimeDetails((prevState) => ({
      ...prevState,
      [projectId]: !prevState[projectId] || false,
    }));
  }, []);

  useEffect(() => {
    const initialProjectTimeDetails = {};
    projects.forEach((project) => {
      initialProjectTimeDetails[project.projectId] = showTimeDetails;
    });
    setProjectTimeDetails(initialProjectTimeDetails);
  }, [projects, showTimeDetails]);

  const [dates, setDates] = useState([]);
  const [startDateIndex, setStartDateIndex] = useState(0);
  const [startDate, setStartDate] = useState(today);

  const employeeTaskLastDateAsiaFormat = useMemo(() => {
    if (!employeeTaskLastDate) return null;
    return new Date(istConvertor(employeeTaskLastDate));
  }, [employeeTaskLastDate]);

  useEffect(() => {
    if (isArchiveView && employeeTaskLastDateAsiaFormat) {
      setStartDate(employeeTaskLastDateAsiaFormat);
    } else {
      setStartDate(today);
    }
  }, [isArchiveView, employeeTaskLastDateAsiaFormat]);

  useEffect(() => {
    const newDates = [];
    let baseDate;

    if (isArchiveView && employeeTaskLastDateAsiaFormat) {
      baseDate = new Date(employeeTaskLastDateAsiaFormat);
    } else {
      baseDate = new Date(today);
    }

    baseDate.setUTCHours(0, 0, 0, 0);

    for (let i = 0; i < 7; i++) {
      const newDate = new Date(baseDate);
      newDate.setUTCDate(baseDate.getUTCDate() + startDateIndex + i);

      const formattedDate = newDate.toISOString().split("T")[0];

      newDates.push({
        date: newDate,
        ymdDate: formattedDate,
        dateString: newDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
        day: daysOfWeek[newDate.getUTCDay()],
        isSunday: newDate.getUTCDay() === 0,
      });
    }

    setDates(newDates);
  }, [startDateIndex, isArchiveView, employeeTaskLastDateAsiaFormat]);

  const handleExpandTasks = useCallback((projectId) => {
    setExpandedProjects((prevState) => ({
      ...prevState,
      [projectId]: !prevState[projectId],
    }));
    updateTableWidth();
  }, []);

  const handleTodayClick = useCallback(() => {
    showLoadingMask();
    setStartDate(today);
    const indexOffset = Math.floor((today - today) / (1000 * 60 * 60 * 24));
    setStartDateIndex(indexOffset);
  }, []);

  const handleDateChange = useCallback((selectedDate) => {
    showLoadingMask();
    setStartDate(selectedDate);
    const indexOffset = Math.floor(
      (selectedDate - today) / (1000 * 60 * 60 * 24)
    );
    setStartDateIndex(indexOffset);
  }, []);

  const handleNextDayClick = useCallback(() => {
    showLoadingMask();
    const nextIndex = startDateIndex + 7;
    setStartDateIndex(nextIndex);
  }, [startDateIndex]);

  const handlePreviousDayClick = useCallback(() => {
    showLoadingMask();
    const previousIndex = startDateIndex - 7;
    setStartDateIndex(previousIndex);
  }, [startDateIndex]);

  const handleOpenAddTaskModal = useCallback((projectName) => {
    setProjectName(projectName);
    setShowAddTaskModal(true);
  }, []);

  const handleCloseAddTaskModal = useCallback(() => {
    setShowAddTaskModal(false);
  }, []);

  const handleOpenEditProjectDialog = useCallback((project) => {
    setSelectedProject({
      salesOrder: project.projectSalesOrder,
      projectName: project.projectName,
      projectStatus: project.proj_status,
      projectId: project.projectId,
      projectLink: project.projectLink
    });
    setEditProjectDialogOpen(true);
  }, []);

  const handleCloseEditProjectDialog = useCallback(() => {
    setEditProjectDialogOpen(false);
    setSelectedProject(null);
  }, []);

  const handleSaveEditProject = useCallback(async (updatedProject) => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/updateProject`,
        {
          ProjectName: updatedProject.projectName,
          Projectid: updatedProject.projectId,
          projstatus: updatedProject.projectStatus,
          editprojmodalisalesval: updatedProject.salesOrder,
        }
      );

      if (response.data === "Success") {
        setProjects((prevProjects) =>
          prevProjects.map((proj) =>
            proj.projectSalesOrder === updatedProject.salesOrder
              ? {
                ...proj,
                projectName: updatedProject.projectName,
                proj_status: updatedProject.projectStatus,
              }
              : proj
          )
        );
      } else {
        console.error("Failed to update project:", response.data);
      }
    } catch (error) {
      console.error("Error:", error);
    }
  }, []);

  const handleOpenDeleteProjectDialog = useCallback((projectId, projectName) => {
    setSelectedProjectId(projectId);
    setDeleteProjectDialogOpen(true);
    setProjectName(projectName);
  }, []);

  const handleCloseDeleteProjectDialog = useCallback(() => {
    setSelectedProjectId(null);
    setDeleteProjectDialogOpen(false);
  }, []);

  const LoadingMask = useCallback(() => {
    return (
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          color: "white",
          backgroundColor: "rgba(0, 0, 0, 0.6)",
          zIndex: 10,
          fontSize: "1.5rem",
          fontWeight: "700",
        }}
      >
        Loading...
      </div>
    );
  }, []);

  const showLoadingMask = useCallback(() => {
    setShowMask(true);
    setTimeout(() => {
      setShowMask(false);
    }, 1000);
  }, []);

  const [tableWidth, setTableWidth] = useState(0);
  const tableRef = useRef(null);
  const taskDetailsRef = useRef(null);

  const updateTableWidth = useCallback(() => {
    if (tableRef.current) {
      setTableWidth(tableRef.current.getBoundingClientRect().width);
    }
    if (taskDetailsRef.current) {
      setTaskDetailsWidth(taskDetailsRef.current.getBoundingClientRect().width);
    }
  }, []);

  useEffect(() => {
    updateTableWidth();
    window.addEventListener("resize", updateTableWidth);
    return () => {
      window.removeEventListener("resize", updateTableWidth);
    };
  }, [updateTableWidth]);

  const handleOpenSettingsDialog = useCallback(() => {
    setSettingsDialogOpen(true);
  }, []);

  const handleCloseSettingsDialog = useCallback(() => {
    setSettingsDialogOpen(false);
  }, []);

  const handleOpenFilterProjectDialog = useCallback(() => {
    setFilterProjectDialogOpen(true);
  }, []);

  const handleCloseFilterProjectDialog = useCallback(() => {
    setFilterProjectDialogOpen(false);
  }, []);

  const handleFilterSave = useCallback((newFilterOptions) => {
    setPage(1);
    setLoading(true);
    setFilterOptions(newFilterOptions);
    // Fetch will be triggered by useEffect
  }, []);

  const handleTaskSaved = useCallback(() => {
    // This function does nothing but prevents errors when passed as a prop
  }, []);

  const handlePageChange = useCallback((event, value) => {
    setPage(value);
    // Loading will be set by useEffect
  }, []);

  const activeFilters = taskFilterDetails?.filter(item => item.check);

  const getFilteredTasks = (projectTasks) => {
    const enabledFilters = activeFilters?.map(f => f.name);
    const totalFilters = taskFilterDetails?.length;

    if (!projectTasks || projectTasks.length === 0) return [];

    if (totalFilters > 2 && activeFilters?.length === totalFilters) {
      return projectTasks;
    }

    return projectTasks.filter(task => {
      const isIncomplete = task.taskStatus === "2" || task.taskStatus === "";
      const isComplete = task.taskStatus === "1";
      const isApproved = task.taskAproved === 1;

      if (!enabledFilters?.length) {
        return isIncomplete;
      }

      if (
        enabledFilters.includes("complete") &&
        enabledFilters.includes("incomplete")
      ) {
        return true;
      }

      if (
        enabledFilters.includes("complete") &&
        enabledFilters.includes("approved")
      ) {
        return isComplete && isApproved;
      }

      if (enabledFilters.includes("approved")) {
        return isApproved;
      }

      if (enabledFilters.includes("complete")) {
        return isComplete;
      }

      if (enabledFilters.includes("incomplete")) {
        return isIncomplete;
      }

      return false;
    });
  };

  // Add error boundary state
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div style={{ padding: "20px", textAlign: "center" }}>
        <h3>Something went wrong loading the task overview</h3>
        <button onClick={() => window.location.reload()}>Reload Page</button>
      </div>
    );
  }

  return (
    <div>
      {isSwitchingArchive && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(0,0,0,0.7)",
            zIndex: 9999,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            color: "white",
            fontSize: "1.5rem",
            flexDirection: "column",
          }}
        >
          <div style={{ marginBottom: "20px" }}>
            Switching to {isArchiveView ? "Archive" : "Active"} View...
          </div>
          <CircularProgress color="inherit" />
        </div>
      )}

      {loading && !isSwitchingArchive ? (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: "100vh",
          }}
        >
          <svg width={0} height={0}>
            <defs>
              <linearGradient
                id="my_gradient"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#ff9900" />
                <stop offset="50%" stopColor="#0099cc" />
                <stop offset="100%" stopColor="#009933" />
              </linearGradient>
            </defs>
          </svg>
          <CircularProgress
            size={80}
            sx={{ "svg circle": { stroke: "url(#my_gradient)" } }}
          />
        </div>
      ) : (
        <>
          {showMask && <LoadingMask />}
          {dates.length > 0 && (
            <Navbar
              loading={loading}
              setLoading={setLoading}
              setSearchProject={setSearchProject}
              searchData={projects}
              onTodayClick={handleTodayClick}
              onDateChange={handleDateChange}
              startDate={startDate}
              dates={dates}
              onTaskSaved={handleTaskSaved}
              onSaveFetchProjects={handlefetchProjects}
              settingsDialogOpen={settingsDialogOpen}
              onSettingsClose={handleCloseSettingsDialog}
              onOpenSettingsDialog={handleOpenSettingsDialog}
            />
          )}

          {/* Try-catch wrapper for table rendering */}
          {(() => {
            try {
              return (
                <table
                  className="table table-bordered text-dark"
                  width="100%"
                  cellSpacing="0"
                  style={{
                    marginTop: "38px",
                    fontFamily: "Nunito",
                    tableLayout: "fixed",
                  }}
                >
                  <thead
                    className="text-white"
                    id="theader"
                    style={{ fontSize: "13px" }}
                  >
                    <tr
                      className="text-center small"
                      style={{ position: "sticky", top: "2.4rem", zIndex: "5" }}
                    >
                      <th
                        style={{
                          width: "25%",
                          verticalAlign: "revert",
                          color: "white",
                        }}
                      >
                        Projects
                        {!isArchiveView && (
                          <img
                            title="Filter & Sort projects"
                            src={isFunnelFilled ? funnelFilled : funnel}
                            className="taskeye"
                            alt="Funnel Icon"
                            style={{
                              float: "right",
                              zIndex: "2",
                              height: "1.4rem",
                              marginRight: "0.5rem",
                              cursor: "pointer",
                            }}
                            onClick={handleOpenFilterProjectDialog}
                          />
                        )}
                      </th>
                      <th
                        ref={taskDetailsRef}
                        style={{
                          width: "25%",
                          verticalAlign: "revert",
                          color: "white",
                          position: "relative",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            position: "relative",
                          }}
                        >
                          <span style={{ textAlign: "center" }}>Task Details</span>
                          <div
                            className="taskEye"
                            title="Show/Hide Approved Task(s)"
                            style={{ position: "absolute", right: "1rem" }}
                          >
                            <FontAwesomeIcon
                              icon={showComplete ? faEye : faEyeSlash}
                              className="eyeicon"
                              style={{ cursor: "pointer", color: "white" }}
                              onClick={toggleShowComplete}
                            />
                          </div>
                        </div>
                      </th>
                      {dates.map((date, index) => {
                        const currentDate = new Date(date.date);
                        currentDate.setHours(0, 0, 0, 0);
                        const isSunday = currentDate.getDay() === 0;

                        let isHighlightDate = false;
                        if (isArchiveView && employeeTaskLastDateAsiaFormat) {
                          const lastTaskDate = new Date(employeeTaskLastDateAsiaFormat);
                          lastTaskDate.setHours(0, 0, 0, 0);
                          isHighlightDate = currentDate.getTime() === lastTaskDate.getTime();
                        } else {
                          isHighlightDate = currentDate.getTime() === today.getTime();
                        }

                        return (
                          <th
                            ref={tableRef}
                            key={index}
                            className={isSunday ? "th1th" : `th${date.day}`}
                            style={{
                              backgroundColor: isHighlightDate
                                ? "rgba(4, 255, 0, 0.98)"
                                : isSunday
                                  ? "red"
                                  : "",
                              color: "white",
                              width: `${100 / dates.length}%`,
                              minWidth: "80px",
                            }}
                          >
                            {currentDate.toLocaleString("default", {
                              month: "short",
                              day: "numeric",
                            })}
                            <br />[{" "}
                            {currentDate.toLocaleString("default", {
                              weekday: "short",
                            })}{" "}
                            ]
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody id="projectviewtbody">
                    {noTaskMessage ? (
                      <tr>
                        <td
                          colSpan="12"
                          className="text-center"
                          style={{ fontSize: "16px", fontWeight: "400" }}
                        >
                          {noTaskMessage}
                        </td>
                      </tr>
                    ) : (
                      projects.length > 0 &&
                      projects?.map((project, index) => (
                        <tr key={index}>
                          <td
                            className="text-left"
                            style={{
                              backgroundColor: getBackgroundColor(
                                project.proj_status
                              ),
                              color: "black",
                              padding: "0 0 0 0.5rem",
                              fontSize: "13.44px",
                            }}
                          >
                            {project.assigntaskpresent && (
                              <FontAwesomeIcon
                                icon={
                                  expandedProjects[project.projectId]
                                    ? faMinus
                                    : faPlus
                                }
                                style={{ cursor: "pointer" }}
                                title="Expand/Collapse Tasks"
                                onClick={() => handleExpandTasks(project.projectId)}
                              />
                            )}
                            [{project.projectSalesOrder}]
                            {(userData.Type !== "Employee" && isArchiveView === false) && (
                              <a
                                className="deleteproj p-1"
                                style={{ float: "right", cursor: "pointer" }}
                                title="Delete project"
                                name={project.proid}
                                onClick={() =>
                                  handleOpenDeleteProjectDialog(
                                    project.projectId,
                                    project.projectName
                                  )
                                }
                              >
                                <FontAwesomeIcon
                                  icon={faTrashAlt}
                                  className="text-danger"
                                />
                              </a>
                            )}
                            {userData.Type !== "Employee" && (
                              <a
                                className="editproj p-1"
                                style={{ float: "right", cursor: "pointer" }}
                                title="Download Logs"
                                id={project.projectId}
                                onClick={() => handleDownloadLogs(project)}
                              >
                                <FontAwesomeIcon
                                  icon={faDownload}
                                  className="text-success"
                                />
                              </a>
                            )}
                            {
                              (userRole !== "Employee") && (
                                <a
                                  className="editproj p-1"
                                  style={{ float: "right", cursor: "pointer" }}
                                  title="Edit project"
                                  id={project.projectId}
                                  name={project.projectName}
                                  value={project.proj_status}
                                  onClick={() => handleOpenEditProjectDialog(project)}
                                >
                                  <FontAwesomeIcon
                                    icon={faPencilAlt}
                                    className="text-primary"
                                  />
                                </a>
                              )
                            }
                            <br />
                            {
                              project.projectLink ? (
                                <a
                                  href={project?.projectLink}
                                  target="_blank"
                                  style={{
                                    textDecoration: "none",
                                    color: "inherit"
                                  }}
                                >
                                  <u>{project?.projectName}</u>
                                </a>
                              ) : (
                                project?.projectName
                              )
                            }

                          </td>
                          {project.assigntaskpresent && (
                            <>
                              {expandedProjects[project.projectId] ? (
                                getFilteredTasks(project.tasks).map((task) => (
                                  <IndividualTaskView
                                    key={task.taskId}
                                    project={project}
                                    employee={{ id: userData.id }}
                                    task={task}
                                    dates={dates}
                                    toggleShowTimeComplete={toggleShowTimeComplete}
                                    seconds2dayhrmin={seconds2dayhrmin}
                                    tableWidth={tableWidth}
                                    taskDetailsWidth={taskDetailsWidth}
                                    onSaveFetchProjects={handlefetchProjects}
                                    handleNextDayClick={handleNextDayClick}
                                    handlePreviousDayClick={handlePreviousDayClick}

                                  />
                                ))
                              ) : (
                                <AggregateTaskView
                                  project={project}
                                  dates={dates}
                                  toggleShowTimeComplete={() =>
                                    toggleShowTimeComplete(project.projectId)
                                  }
                                  seconds2dayhrmin={seconds2dayhrmin}
                                  showComplete={showComplete}
                                />
                              )}
                            </>
                          )}
                          {!project.assigntaskpresent && (
                            <td
                              title="Create new Task"
                              className="text-center addtask"
                              name={project.projectName}
                              style={{
                                fontSize: "13.44px",
                                verticalAlign: "middle",
                                cursor: "pointer",
                                textDecoration: "none",
                              }}
                              onClick={() =>
                                handleOpenAddTaskModal(project.projectName)
                              }
                              colSpan="9"
                            >
                              No Task Found.
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              );
            } catch (error) {
              console.error("Error rendering table:", error);
              setHasError(true);
              return null;
            }
          })()}

          {showAddTaskModal && !isArchiveView && (
            <AddTaskModal
              open={showAddTaskModal}
              onClose={handleCloseAddTaskModal}
              projectName={projectName}
              onSaveFetchProjects={handlefetchProjects}
              onTaskSaved={handleTaskSaved}
            />
          )}
          {selectedProject && (
            <EditProjectPopup
              open={editProjectDialogOpen}
              handleClose={handleCloseEditProjectDialog}
              projectDetails={selectedProject}
              onSave={handleSaveEditProject}
              onSaveFetchProjects={handlefetchProjects}
            />
          )}
          {selectedProjectId && (
            <DeleteProjectPopup
              open={deleteProjectDialogOpen}
              handleClose={handleCloseDeleteProjectDialog}
              selectedProjectId={selectedProjectId}
              projectName={projectName}
              onSaveFetchProjects={handlefetchProjects}
            />
          )}
          {filterProjectDialogOpen && (
            <ProjectFilter
              setFilterOptions={setFilterOptions}
              filterOptions={filterOptions}
              open={filterProjectDialogOpen}
              onClose={handleCloseFilterProjectDialog}
              onSave={handleFilterSave}
            />
          )}
          {showPendingTask && (
            <PendingTask onClose={() => setShowPendingTask(false)} />
          )}

          {isDownloadModalOpen && (
            <DownloadLogsAllEmployeePerProjectModal
              isOpen={isDownloadModalOpen}
              projectName={projectName.projectName}
              onClose={handleDownloadModalClose}
            />
          )}
        </>
      )}


      {paginationInfo?.totalPages > 1 && (
        <div
          style={{
            position: "sticky",
            bottom: 0,
            left: 0,
            width: "100%",
            backgroundColor: "white",
            zIndex: 10,
            boxShadow: "0 -1px 3px rgba(0,0,0,0.05)",
            padding: "6px 0",
            borderTop: "1px solid #f0f0f0"
          }}
        >
          <div style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            maxWidth: "1200px",
            margin: "0 auto",
            padding: "0 12px"
          }}>
            <PaginationFooter
              count={paginationInfo.totalPages}
              page={page}
              handlePageChange={handlePageChange}
            />
          </div>

          <Footer />
        </div>
      )}


      {showComplete && (
        <ToggleApprovedCompletedIncompleteTaskModal
          isOpen={showComplete}
          onSaveFetchProjects={fetchProjects}
          onClose={() => setShowComplete(false)}
        />
      )}

    </div>
  );
}

export default TaskOverview;