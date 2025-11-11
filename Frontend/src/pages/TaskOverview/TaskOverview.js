import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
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
import { useSelector } from "react-redux";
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

  const handleDownloadLogs = (project) => {
    setProjectName(project);
    dispatch(openDownloadLogsModal());
  };

  const handleDownloadModalClose = () => {
    dispatch(closeDownloadLogsModal());
  };

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/");
    }
  }, [navigate]);

  const [showComplete, setShowComplete] = useState(() => {
    // Get initial state from localStorage or set default value to true
    const storedValue = localStorage.getItem("showComplete");
    return storedValue ? JSON.parse(storedValue) : true;
  });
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
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false); // Manage dialog open/close
  const [filterOptions, setFilterOptions] = useState({
    amc: false,
    internal: false,
    lessThanTenTasks: false,
    hrProjects: false,
    inactiveprojects: true,
  });
  const [showPendingTask, setShowPendingTask] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  var userData = getUserDataFromToken();

  useEffect(() => {
    // Check if user just logged in
    const justLoggedIn = sessionStorage.getItem("justLoggedIn");
    if (justLoggedIn) {
      setShowPendingTask(true);
      sessionStorage.removeItem("justLoggedIn"); // Prevent it from opening again on refresh
    }
  }, []);

  useEffect(() => {
    fetchProjects();

    const timer = setInterval(() => {
      setProgress((prevProgress) => {
        const nextProgress = prevProgress + 10;
        return nextProgress > 100 ? 100 : nextProgress;
      });
    }, 600);

    const timeout = setTimeout(() => {
      setLoading(false);
      clearInterval(timer);
    }, 7000);

    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
    };
  }, []);

  // Infinite scroll observer
  useEffect(() => {
    if (!hasMore || isLoadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          loadMoreProjects();
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, isLoadingMore]);

  const loadMoreProjects = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    await fetchProjects(currentPage + 1, false);
    setIsLoadingMore(false);
  }, [currentPage, isLoadingMore, hasMore]);

  const handlefetchProjects = () => {
    setCurrentPage(1);
    setProjects([]);
    setHasMore(true);
    fetchProjects(1, true);
  };

  // ... (keep all your existing handler functions as they are)

  const toggleShowComplete = (e) => {
    e.stopPropagation();
    setShowComplete((prevShowComplete) => {
      const newValue = !prevShowComplete;
      localStorage.setItem("showCompletedTasks", JSON.stringify(newValue));
      return newValue;
    });
  };

  const toggleShowTimeComplete = (projectId) => {
    setProjectTimeDetails((prevState) => ({
      ...prevState,
      [projectId]: !prevState[projectId] || false,
    }));
  };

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

  useEffect(() => {
    const newDates = [];
    const baseDate = new Date(today);
    baseDate.setUTCHours(0, 0, 0, 0);

    for (let i = 0; i < 7; i++) {
      const newDate = new Date(baseDate);
      newDate.setUTCDate(baseDate.getUTCDate() + startDateIndex + i);

      const formattedDate = newDate.toISOString().split("T")[0]; // YYYY-MM-DD

      newDates.push({
        date: newDate,
        ymdDate: formattedDate,
        dateString: newDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          timeZone: "UTC", // Ensure UTC formatting
        }),
        day: daysOfWeek[newDate.getUTCDay()],
        isSunday: newDate.getUTCDay() === 0,
      });
    }

    setDates(newDates);
  }, [startDateIndex]);

  const handleExpandTasks = (projectId) => {
    setExpandedProjects((prevState) => ({
      ...prevState,
      [projectId]: !prevState[projectId],
    }));
    updateTableWidth();
  };

  const handleTodayClick = () => {
    showLoadingMask();
    setStartDate(today);
    const indexOffset = Math.floor((today - today) / (1000 * 60 * 60 * 24));
    setStartDateIndex(indexOffset);
  };

  const handleDateChange = (selectedDate) => {
    showLoadingMask();
    setStartDate(selectedDate);
    const indexOffset = Math.floor(
      (selectedDate - today) / (1000 * 60 * 60 * 24)
    );
    setStartDateIndex(indexOffset);
  };

  const handleNextDayClick = () => {
    showLoadingMask();
    const nextIndex = startDateIndex + 7;
    setStartDateIndex(nextIndex);
  };

  const handlePreviousDayClick = () => {
    showLoadingMask();
    const previousIndex = startDateIndex - 7;
    setStartDateIndex(previousIndex);
  };

  const handleOpenAddTaskModal = (projectName) => {
    setProjectName(projectName);
    setShowAddTaskModal(true);
  };

  const handleCloseAddTaskModal = () => {
    setShowAddTaskModal(false);
  };

  const fetchProjects = async (
    filters = {
      amc: false,
      internal: false,
      lessThanTenTasks: false,
      aToZ: false,
      hrProjects: false,
      inactiveprojects: true,
    }
  ) => {
    const superUserRoles = new Set(["Admin", "Team Leader"]);

    const normalizedEmail = userData?.Type;
    const isAdminUser = superUserRoles.has(normalizedEmail);

    if (isAdminUser) {
      filters.inactiveprojects = false;
    }

    setIsFunnelFilled(
      filters.amc ||
        filters.internal ||
        filters.lessThanTenTasks ||
        filters.hrProjects ||
        filters.inactiveprojects
    );

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_BASE_URL}/taskOverview`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token: localStorage.getItem("token"),
            is_complete: "0",
            amc: filters.amc,
            internal: filters.internal,
          }),
        }
      );

      const contentType = response.headers.get("Content-Type");
      const data =
        contentType && contentType.includes("application/json")
          ? await response.json()
          : await response.text();

      if (data.message === "No Task Assign") {
        setNoTaskMessage(data.message);
        setProjects([]);
      } else {
        let filteredProjects = data;

        // ✅ inactive Projects filter
        if (filters.inactiveprojects) {
          filteredProjects = filteredProjects.filter((project) => {
            const maxDate = new Date(project.maxSubtaskDate);
            const today = new Date();

            const timeDiff = today.getTime() - maxDate.getTime();
            const dayDiff = timeDiff / (1000 * 3600 * 24);
            return dayDiff <= 7;
          });
        }

        // ✅ HR Projects filter
        if (filters.hrProjects) {
          filteredProjects = filteredProjects.filter((project) =>
            project.projectName?.startsWith("HR ")
          );
        }

        // ✅ A-Z or Sales Order sorting
        if (filters.aToZ) {
          filteredProjects.sort((a, b) =>
            a.projectName.localeCompare(b.projectName)
          );
        } else {
          filteredProjects.sort((a, b) =>
            a.projectSalesOrder.localeCompare(b.projectSalesOrder)
          );
        }

        // ✅ Filter projects with less than 10 tasks
        if (filters.lessThanTenTasks) {
          filteredProjects = filteredProjects.filter(
            (project) => project.tasks.length < 10 && project.tasks.length > 0
          );
        }

        setProjects(filteredProjects);
        setNoTaskMessage("");
      }

      setLoading(false);
    } catch (error) {
      console.error("Error:", error);
      setLoading(false);
    }
  };

  const handleOpenEditProjectDialog = (project) => {
    setSelectedProject({
      salesOrder: project.projectSalesOrder,
      projectName: project.projectName,
      projectStatus: project.proj_status,
      projectId: project.projectId,
    });
    setEditProjectDialogOpen(true);
  };

  const handleCloseEditProjectDialog = () => {
    setEditProjectDialogOpen(false);
    setSelectedProject(null);
  };

  const handleSaveEditProject = async (updatedProject) => {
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
        // Update the projects state after saving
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
  };

  const handleOpenDeleteProjectDialog = (projectId, projectName) => {
    setSelectedProjectId(projectId);
    setDeleteProjectDialogOpen(true);
    setProjectName(projectName);
  };

  const handleCloseDeleteProjectDialog = () => {
    setSelectedProjectId(null);
    setDeleteProjectDialogOpen(false);
  };

  const LoadingMask = () => {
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
  };

  const showLoadingMask = () => {
    setShowMask(true);
    setTimeout(() => {
      setShowMask(false);
    }, 1000);
  };

  const [tableWidth, setTableWidth] = useState(0);
  const tableRef = useRef(null);
  const taskDetailsRef = useRef(null);

  const updateTableWidth = () => {
    if (tableRef.current) {
      setTableWidth(tableRef.current.getBoundingClientRect().width);
    }
    if (taskDetailsRef.current) {
      setTaskDetailsWidth(taskDetailsRef.current.getBoundingClientRect().width);
    }
  };

  useEffect(() => {
    updateTableWidth();

    // Add resize event listener
    window.addEventListener("resize", updateTableWidth);

    // Clean up event listener on component unmount
    return () => {
      window.removeEventListener("resize", updateTableWidth);
    };
  }, []);

  const handleOpenSettingsDialog = () => {
    setSettingsDialogOpen(true);
  };

  const handleCloseSettingsDialog = () => {
    setSettingsDialogOpen(false);
  };

  const handleOpenFilterProjectDialog = () => {
    setFilterProjectDialogOpen(true);
  };

  const handleCloseFilterProjectDialog = () => {
    setFilterProjectDialogOpen(false);
  };

  const handleFilterSave = (newFilterOptions) => {
    setLoading(true);
    setFilterOptions(newFilterOptions);
    setCurrentPage(1);
    setProjects([]);
    setHasMore(true);
    fetchProjects(1, true, newFilterOptions);
  };

  const handleTaskSaved = () => {
    // This function does nothing but prevents errors when passed as a prop
  };

  return (
    <div>
      {loading ? (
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
                  <img
                    title="Filter & Sort projects"
                    src={isFunnelFilled ? funnelFilled : funnel} // Use state to toggle the icon
                    className="taskeye"
                    alt="Funnel Icon"
                    style={{
                      float: "right",
                      zIndex: "2",
                      height: "1.4rem",
                      marginRight: "0.5rem",
                      cursor: "pointer",
                    }}
                    onClick={handleOpenFilterProjectDialog} // Call the toggle function when the icon is clicked
                  />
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
                  const isToday = currentDate.getTime() === today.getTime();

                  return (
                    <th
                      ref={tableRef}
                      key={index}
                      className={isSunday ? "th1th" : `th${date.day}`}
                      style={{
                        backgroundColor: isToday
                          ? "rgba(4, 255, 0, 0.98)" // Apply orange for today's date
                          : isSunday
                          ? "red" // Apply red for Sundays
                          : "", // Default background for other days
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
                projects.map((project, index) => (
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
                      {userData.Type !== "Employee" && (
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
                      <br />
                      {project.projectName}
                    </td>
                    {project.assigntaskpresent && (
                      <>
                        {expandedProjects[project.projectId] ? (
                          project.tasks
                            // Filter out tasks with approved value equal to 1 if showComplete is false
                            .filter(
                              (task) => showComplete || task.taskAproved !== 1
                            )
                            .map((task) => (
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

          {/* Rest of your modal components remain the same */}
          {showAddTaskModal && (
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
          <Footer />

          {isDownloadModalOpen && (
            <DownloadLogsAllEmployeePerProjectModal
              isOpen={isDownloadModalOpen}
              projectName={projectName.projectName}
              onClose={handleDownloadModalClose}
            />
          )}
        </>
      )}
    </div>
  );
}

export default TaskOverview;
