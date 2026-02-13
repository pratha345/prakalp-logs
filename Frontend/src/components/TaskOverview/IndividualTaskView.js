import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import TaskInfoDialog from "./TaskInfoPopup";
import { throttle } from "lodash";

import {
  faEye,
  faEyeSlash,
  faCopyright,
  faPencilAlt,
  faCircleInfo,
  faTrashAlt,
  faL,
} from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import EditTaskPopup from "./EditTaskPopup";
import DeleteTaskPopup from "./DeleteTaskPopup";
import TaskCompletePopup from "./TaskCompletePopup";
import AssignTaskDialog from "../Navbar/Dropdown/Assign Task/AssignTask";
import { format } from "date-fns";
import { getUserDataFromToken } from "../../utils/tokenUtils";
import { useSelector } from "react-redux";
import { useDispatch } from "react-redux";
import { setEditAssignTask } from "../../services/redux/taskOverviewSlice";
import AssignMultipleTaskDialog from "../Navbar/Dropdown/AssignMultipleTaskDialog";
import { toast } from "react-toastify";

// Memoized status color function
const getTaskStatusColor = (status, approved) => {
  if (approved === 1) return "bg-success border border-success";
  return "bg-warning border border-warning";
};

// Custom hook for dialog management
const useDialogState = () => {
  const [dialogs, setDialogs] = useState({
    taskInfo: false,
    editTask: false,
    deleteTask: false,
    taskComplete: false,
    assignTask: false
  });

  const toggleDialog = useCallback((dialogName, value) => {
    setDialogs(prev => ({ ...prev, [dialogName]: value }));
  }, []);

  return [dialogs, toggleDialog];
};

// Custom hook for drag and drop with throttling
const useDragAndDrop = (taskTimings, setTaskTimings, dates, fetchTaskTimings) => {
  const dispatch = useDispatch();
  const dragStateRef = useRef({
    isDragging: false,
    dragData: null
  });

  // Use refs to track if we've already triggered navigation
  const navigationTriggeredRef = useRef({
    previous: false,
    next: false
  });

  // Throttled navigation handler
  const handleDragNavigation = useMemo(
    () =>
      throttle((direction, handleDayClick) => {
        // Check if navigation was already triggered
        if (direction === 'previous' && navigationTriggeredRef.current.previous) return;
        if (direction === 'next' && navigationTriggeredRef.current.next) return;

        // Mark as triggered
        if (direction === 'previous') {
          navigationTriggeredRef.current.previous = true;
        } else {
          navigationTriggeredRef.current.next = true;
        }

        // Call the navigation handler
        handleDayClick();

        // Reset after a delay
        setTimeout(() => {
          if (direction === 'previous') {
            navigationTriggeredRef.current.previous = false;
          } else {
            navigationTriggeredRef.current.next = false;
          }
        }, 500);
      }, 300),
    []
  );

  const seconds2hrmin = useCallback((ss) => {
    const h = Math.floor(ss / 3600);
    const m = Math.floor((ss % 3600) / 60);
    return `${h < 10 ? "0" + h : h} : ${m < 10 ? "0" + m : m}`;
  }, []);

  const dragAndDropApi = useCallback(async (existingTaskId, existingActivity, newDate) => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/drag-and-drop`,
        {
          taskId: existingTaskId,
          activity: existingActivity,
          targetDate: newDate
        }
      );
      return response;
    } catch (error) {
      return error;
    }
  }, []);

  const movePlannedTiming = useCallback((dragData, targetDateIndex) => {
    setTaskTimings(prevTimings => {
      const updatedTimings = JSON.parse(JSON.stringify(prevTimings));
      const sourceDateIndex = dragData.sourceDateIndex;
      const sourceDateTimings = updatedTimings[sourceDateIndex];

      const timingIndex = sourceDateTimings.findIndex(
        t => t.id === dragData.timing.id
      );

      if (timingIndex !== -1) {
        const [movedTiming] = sourceDateTimings.splice(timingIndex, 1);
        movedTiming.tasktimeemp = dates[targetDateIndex].date;

        if (!updatedTimings[targetDateIndex]) {
          updatedTimings[targetDateIndex] = [];
        }
        updatedTimings[targetDateIndex].push(movedTiming);
        updatedTimings[targetDateIndex].sort((a, b) =>
          a.nickname?.localeCompare(b.nickname || '') || 0
        );
      }
      return updatedTimings;
    });
  }, [dates, setTaskTimings]);

  const handlePlannedDragStart = useCallback((e, timing, dateIndex) => {
    e.stopPropagation();
    const dragData = {
      type: "planned",
      timing: {
        id: timing.id,
        nickname: timing.nickname,
        planned: timing.planned,
        formattedTime: seconds2hrmin(timing.planned),
        empid: timing.empid,
        taskid: timing.taskid,
        Activity: timing.Activity
      },
      sourceDate: dates[dateIndex].date,
      sourceDateIndex: dateIndex,
      taskId: timing.taskid,
    };

    dragStateRef.current = { isDragging: true, dragData };
    e.dataTransfer.setData("application/json", JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = "move";

    if (e.target.style) {
      e.target.style.opacity = "0.5";
      e.target.style.backgroundColor = "#666";
    }
  }, [dates, seconds2hrmin]);

  const handlePlannedDragEnd = useCallback((e) => {
    if (e.target.style) {
      e.target.style.opacity = "1";
      e.target.style.backgroundColor = "";
    }
    dragStateRef.current = { isDragging: false, dragData: null };
  }, []);

  const handlePlannedDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  // Throttled drag handler for edge detection - FIXED VERSION
  const handleDragging = useMemo(
    () =>
      throttle((e, handlePreviousDayClick, handleNextDayClick) => {
        e.preventDefault();
        const xPosition = e.screenX;

        // Only trigger navigation, don't fetch timings here
        // The parent component will handle fetching when dates change
        if (xPosition >= 252 && xPosition <= 482) {
          handleDragNavigation('previous', handlePreviousDayClick);
        }

        if (xPosition > 1489) {
          handleDragNavigation('next', handleNextDayClick);
        }
      }, 300),
    [handleDragNavigation]
  );

  const handlePlannedDrop = useCallback(async (e, targetDate, targetDateIndex, handlePreviousDayClick, handleNextDayClick) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const dragDataString = e.dataTransfer.getData("application/json");
      const dragData = JSON.parse(dragDataString);

      const newDate = targetDate.ymdDate;
      const existingActivity = dragData.timing.Activity;
      const existingTaskId = dragData.timing.taskid;


      if(existingActivity.length === 0)
      {
        toast.warn("Enter the activity for this task");
        return;
      }

      if (dragData.type === "planned") {
        if (dragData.sourceDateIndex === targetDateIndex) {
          return;
        }



        const dragAndDropResponse = await dragAndDropApi(
          existingTaskId,
          existingActivity,
          newDate
        );

        if (dragAndDropResponse.status !== 200) {
          toast.error(dragAndDropResponse?.data?.message);
          return;
        }

        movePlannedTiming(dragData, targetDateIndex);

        // Fetch timings after successful drop
        await fetchTaskTimings();
      }

      dragStateRef.current = { isDragging: false, dragData: null };
    } catch (error) {
      console.error("Error handling planned drop:", error);
      toast.error("Error moving timing. Please try again.");
    }
  }, [dragAndDropApi, movePlannedTiming, fetchTaskTimings]);

  return {
    handlePlannedDragStart,
    handlePlannedDragEnd,
    handlePlannedDragOver,
    handlePlannedDrop,
    handleDragging,
    seconds2hrmin,
    isDragging: dragStateRef.current.isDragging
  };
};

const IndividualTaskView = ({
  project,
  employee,
  dates,
  task,
  seconds2dayhrmin,
  tableWidth,
  taskDetailsWidth,
  onSaveFetchProjects,
  handleNextDayClick,
  handlePreviousDayClick
}) => {
  const [localShowTimeDetails, setLocalShowTimeDetails] = useState(false);
  const [dialogs, toggleDialog] = useDialogState();
  const [selectedProject, setSelectedProject] = useState({});
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [taskDetails, setTaskDetails] = useState(null);
  const [timingId, setTimingId] = useState(null);
  const [taskTimings, setTaskTimings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskCompletionTime, setTaskCompletionTime] = useState(null);
  const [taskCompletionLog, setTaskCompletionLog] = useState("");
  const [taskCompletionStatus, setTaskCompletionStatus] = useState("");
  const [assignState, setAssignState] = useState({
    project: "",
    task: "",
    empName: "",
    date: "",
    activity: "",
    time: ""
  });

  const isArchiveValue = useSelector(
    state => state.task_overview.isArchiveView
  );
  const editAssignTaskMode = useSelector(
    state => state.task_overview.editAssignTask
  );
  const dispatch = useDispatch();
  const userData = useMemo(() => getUserDataFromToken(), []);

  // Ref to track if initial fetch is done
  const initialFetchDoneRef = useRef(false);

  // Format date utility
  const formatDate = useCallback((timestamp) => {
    const date = new Date(timestamp);
    const offset = date.getTimezoneOffset();
    const adjustedDate = new Date(date.getTime() - offset * 60000);
    return adjustedDate.toISOString().split("T")[0];
  }, []);

  // Fetch task details with useCallback
  const fetchTaskDetails = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/taskInfoDialog`,
        { token, taskId: task.taskId }
      );
      setTaskDetails(response.data);
    } catch (error) {
      console.error("Failed to fetch task details:", error);
      toast.error("Failed to fetch task details");
    }
  }, [task.taskId]);

  // Fetch task timings with useCallback
  const fetchTaskTimings = useCallback(async () => {
    try {
      setLoading(true);
      const formattedDates = dates.map(item =>
        format(new Date(item.date), "yyyy-MM-dd")
      );
      const role = userData.Type;

      const responses = await Promise.all(
        formattedDates.map(formattedDate =>
          axios.post(`${process.env.REACT_APP_API_BASE_URL}/indViewPATimes`, {
            projectName: project.projectName,
            dates: [formattedDate],
            role,
            id: employee.id ?? userData.id,
            isArchiveValue
          })
        )
      );

      const responseData = responses.map(response => response.data);
      setTaskTimings(responseData);
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch task timings:", error);
      toast.error("Failed to fetch task timings");
      setLoading(false);
    }
  }, [dates, project.projectName, employee.id, userData.id, userData.Type, isArchiveValue]);

  // Initialize drag and drop hook
  const {
    handlePlannedDragStart,
    handlePlannedDragEnd,
    handlePlannedDragOver,
    handlePlannedDrop,
    handleDragging,
    seconds2hrmin
  } = useDragAndDrop(taskTimings, setTaskTimings, dates, fetchTaskTimings);

  // Memoized filtered timings
  const filteredTimingsByDate = useMemo(() => {
    return dates.map((_, index) => {
      const timings = taskTimings[index] || [];
      return timings.filter(timing => timing.taskid === task.taskId);
    });
  }, [taskTimings, dates, task.taskId]);

  // Effects
  useEffect(() => {
    fetchTaskDetails();
  }, [fetchTaskDetails]);

  // Only fetch timings when dates actually change, not on every render
  useEffect(() => {
    // Skip initial fetch if already done
    if (!initialFetchDoneRef.current) {
      initialFetchDoneRef.current = true;
      fetchTaskTimings();
    } else {
      // This will run when dates change
      fetchTaskTimings();
    }
  }, [fetchTaskTimings, dates]); // Add dates to dependency array

  // Memoized handlers
  const handleToggleShowTimeComplete = useCallback((e) => {
    e.stopPropagation();
    setLocalShowTimeDetails(prev => !prev);
  }, []);

  const handleTaskInfoDialogOpen = useCallback(() => toggleDialog("taskInfo", true), [toggleDialog]);
  const handleTaskInfoDialogClose = useCallback(() => toggleDialog("taskInfo", false), [toggleDialog]);

  const handleOpenEditTaskDialog = useCallback(() => {
    setSelectedProject({
      projectName: project.projectName,
      projectLastTask: project.exactLastTask,
      taskName: task.taskName,
      taskRequiredTime: task.taskRequiredTime,
      taskDetails: task.taskDetails,
      taskId: task.taskId
    });
    toggleDialog("editTask", true);
  }, [project, task, toggleDialog]);

  const handleCloseEditTaskDialog = useCallback(() => {
    setSelectedProject(null);
    toggleDialog("editTask", false);
  }, [toggleDialog]);

  const handleOpenDeleteTaskDialog = useCallback(() => {
    setTaskToDelete({ taskId: task.taskId, taskName: task.taskName });
    toggleDialog("deleteTask", true);
  }, [task, toggleDialog]);

  const handleCloseDeleteTaskDialog = useCallback(() => {
    setTaskToDelete(null);
    toggleDialog("deleteTask", false);
  }, [toggleDialog]);

  const handleOpenTaskCompleteDialog = useCallback((time, timingId, logs, Status) => {
    setTaskCompletionTime(time);
    setTaskCompletionLog(logs);
    setTimingId(timingId);
    setTaskCompletionStatus(Status);
    toggleDialog("taskComplete", true);
  }, [toggleDialog]);

  const handleCloseTaskCompleteDialog = useCallback(() => {
    toggleDialog("taskComplete", false);
  }, [toggleDialog]);

  const handleOpenAssignTaskDialog = useCallback((
    empid = "",
    tasktimeemp = null,
    Activity = "",
    timingId = "",
    currentDate = null
  ) => {
    if (tasktimeemp !== null) {
      dispatch(setEditAssignTask(true));
    }

    setAssignState({
      project: project.projectName,
      task: task.taskId,
      empName: empid,
      date: formatDate(currentDate || (tasktimeemp || dates[0]?.date)),
      activity: Activity,
      time: timingId
    });

    toggleDialog("assignTask", true);
  }, [project.projectName, task.taskId, dates, dispatch, formatDate, toggleDialog]);

  const handleCloseAssignTaskDialog = useCallback(() => {
    dispatch(setEditAssignTask(false));
    toggleDialog("assignTask", false);
  }, [dispatch, toggleDialog]);

  // Memoized task header class
  const taskHeaderClass = useMemo(() =>
    `m-0 py-1 text-center font-weight-bold text-white ${getTaskStatusColor(
      task.taskStatus,
      task.taskApproved
    )}`,
    [task.taskStatus, task.taskApproved]
  );

  // Memoized task name display
  const displayTaskName = useMemo(() =>
    task.taskName.length > 39
      ? `${task.taskName.slice(0, 39)}...`
      : task.taskName,
    [task.taskName]
  );

  // Memoized time details display
  const timeDetailsDisplay = useMemo(() => {
    if (!localShowTimeDetails) return null;

    const isOverTime = task.taskActualTime > task.taskRequiredTime;
    return (
      <div
        className="card"
        style={{
          padding: "0",
          fontSize: "11px",
          height: "auto",
          width: "13rem",
          textAlign: "left",
          marginTop: "0.1rem",
          marginLeft: "0.2rem",
          marginBottom: "0.2rem",
          backgroundColor: isOverTime ? "#f3493e" : "transparent",
          color: isOverTime ? "white" : "black",
          border: "0"
        }}
      >
        R: {seconds2dayhrmin(task.taskRequiredTime)}
        <br />
        T: {seconds2dayhrmin(task.taskActualTime)}
      </div>
    );
  }, [localShowTimeDetails, task.taskRequiredTime, task.taskActualTime, seconds2dayhrmin]);

  return (
    <div
      className="task-container"
      style={{ width: "86.5%", display: "flex", flexDirection: "column" }}
    >
      <div
        className="p-0"
        style={{
          verticalAlign: "top",
          height: "100%",
          display: "flex",
          border: "none"
        }}
      >
        <div
          className="card"
          style={{
            flex: "1",
            height: "2rem",
            display: "flex",
            flexDirection: "column",
            width: "11rem",
            marginLeft: "0"
          }}
        >
          <div
            style={{
              height: "5rem",
              width: `${taskDetailsWidth * 0.9}px`,
              border: "none"
            }}
          >
            <h6
              className={taskHeaderClass}
              style={{
                marginTop: "0.5rem",
                fontSize: "11px",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis"
              }}
            >
              {displayTaskName}
            </h6>

            {(userData.Type === "Admin" || userData.Type === "Team Leader") && !isArchiveValue && (
              <FontAwesomeIcon
                icon={faTrashAlt}
                title="Delete Task"
                style={{
                  float: "right",
                  cursor: "pointer",
                  color: "red",
                  paddingTop: "0.2rem",
                  paddingLeft: "0.5rem",
                  paddingRight: "0.4rem"
                }}
                onClick={handleOpenDeleteTaskDialog}
              />
            )}

            {!isArchiveValue && (
              <FontAwesomeIcon
                icon={faPencilAlt}
                title="Edit Task"
                style={{
                  float: "right",
                  cursor: "pointer",
                  color: "#4e73df",
                  paddingTop: "0.2rem",
                  paddingLeft: "0.5rem"
                }}
                onClick={handleOpenEditTaskDialog}
              />
            )}

            {task.taskAproved === 1 ? (
              <FontAwesomeIcon
                icon={faCopyright}
                color="#1cc88a"
                title="Marked as Complete"
                style={{
                  float: "right",
                  paddingTop: "0.2rem",
                  marginLeft: "0.4rem",
                  verticalAlign: "middle"
                }}
              />
            ) : task.taskStatus === "1" ? (
              <FontAwesomeIcon
                icon={faCopyright}
                color="#f6c23e"
                title="In Progress"
                style={{
                  float: "right",
                  paddingTop: "0.2rem",
                  marginLeft: "0.4rem",
                  verticalAlign: "middle"
                }}
              />
            ) : null}

            <FontAwesomeIcon
              icon={faCircleInfo}
              title="Task Info"
              style={{
                float: "right",
                cursor: "pointer",
                color: "#4e73df",
                paddingTop: "0.2rem",
                paddingLeft: "0.5rem"
              }}
              onClick={handleTaskInfoDialogOpen}
            />

            {project.exactLastTask == task.taskId && (
              <FontAwesomeIcon
                icon={faL}
                title="Last Task"
                style={{
                  color: "#36b9cc",
                  paddingTop: "0.2rem",
                  paddingLeft: "0.5rem"
                }}
              />
            )}

            <FontAwesomeIcon
              title="Show/Hide Time"
              icon={localShowTimeDetails ? faEyeSlash : faEye}
              onClick={handleToggleShowTimeComplete}
              style={{
                float: "right",
                cursor: "pointer",
                color: "#4e73df",
                paddingTop: "0.2rem"
              }}
            />
          </div>

          {timeDetailsDisplay}

          {/* Dialogs */}
          <TaskInfoDialog
            key={task.taskId}
            open={dialogs.taskInfo}
            project={project}
            task={task}
            taskDetails={taskDetails}
            handleClose={handleTaskInfoDialogClose}
          />

          <EditTaskPopup
            open={dialogs.editTask}
            handleClose={handleCloseEditTaskDialog}
            projectDetails={selectedProject}
            onSaveFetchProjects={onSaveFetchProjects}
            role={userData.Type}
          />

          {dialogs.deleteTask && (
            <DeleteTaskPopup
              task={taskToDelete}
              open={dialogs.deleteTask}
              handleClose={handleCloseDeleteTaskDialog}
              onSaveFetchProjects={onSaveFetchProjects}
            />
          )}

          {dialogs.taskComplete && !isArchiveValue && (
            <TaskCompletePopup
              onSaveFetchProjects={onSaveFetchProjects}
              open={dialogs.taskComplete}
              task={task}
              handleClose={handleCloseTaskCompleteDialog}
              completionTime={taskCompletionTime}
              completionLog={taskCompletionLog}
              completionStatus={taskCompletionStatus}
              timingId={timingId}
              fetchTaskTimings={fetchTaskTimings}
            />
          )}

          {dialogs.assignTask && !isArchiveValue && editAssignTaskMode ? (
            <AssignTaskDialog
              open={dialogs.assignTask}
              onClose={handleCloseAssignTaskDialog}
              projectData={assignState.project}
              taskData={assignState.task}
              empid={assignState.empName}
              tasktimeemp={assignState.date}
              Activity={assignState.activity}
              timingId={assignState.time}
              onSaveFetchProjects={onSaveFetchProjects}
              task={task}
            />
          ) : (
            dialogs.assignTask && !isArchiveValue && (
              <AssignMultipleTaskDialog
                open={dialogs.assignTask}
                onClose={handleCloseAssignTaskDialog}
                projectData={assignState.project}
                taskData={assignState.task}
                empid={assignState.empName}
                tasktimeemp={assignState.date}
                Activity={assignState.activity}
                timingId={assignState.time}
                onSaveFetchProjects={onSaveFetchProjects}
                task={task}
              />
            )
          )}
        </div>

        <div
          style={{
            flex: 1,
            marginLeft: `${taskDetailsWidth - taskDetailsWidth * 0.1}px`
          }}
        >
          <table style={{ tableLayout: "fixed", borderCollapse: "collapse" }}>
            <tbody>
              {/* Planned Timings Row */}
              <tr>
                <td
                  title="Planned Timings"
                  style={{
                    padding: "0.73rem 0.5rem",
                    display: "block",
                    backgroundColor: "gray",
                    color: "white",
                    fontSize: "13.44px",
                    borderStyle: "none solid none none"
                  }}
                >
                  P
                </td>
                {dates.map((date, i) => (
                  <td
                    key={i}
                    onDragOver={handlePlannedDragOver}
                    onDrop={(e) => handlePlannedDrop(e, date, i, handlePreviousDayClick, handleNextDayClick)}
                    style={{
                      width: `${100 / dates.length}%`,
                      minWidth: tableWidth * 0.99,
                      backgroundColor: "gray",
                      color: "white",
                      borderStyle: "none solid solid none",
                      textAlign: "center",
                      fontWeight: "800",
                      fontSize: "13px",
                      position: "relative",
                      userSelect: "none"
                    }}
                    onClick={() => {
                      const timingsForThisDate = filteredTimingsByDate[i];
                      const firstTiming = timingsForThisDate[0];

                      if (firstTiming) {
                        handleOpenAssignTaskDialog(
                          firstTiming.empid,
                          firstTiming.tasktimeemp,
                          firstTiming.Activity,
                          firstTiming.planned
                        );
                      } else {
                        handleOpenAssignTaskDialog("", null, "", "", date.date);
                      }
                    }}
                  >
                    {loading && (
                      <div style={loadingOverlayStyle}>
                        Loading...
                      </div>
                    )}
                    {!loading && filteredTimingsByDate[i].map((timing, index, arr) => (
                      <React.Fragment key={timing.id}>
                        <span
                          style={plannedTimingStyle}
                          draggable={!loading}
                          onDrag={(e) => handleDragging(e, handlePreviousDayClick, handleNextDayClick)}
                          onDragStart={(e) => handlePlannedDragStart(e, timing, i)}
                          onDragEnd={handlePlannedDragEnd}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenAssignTaskDialog(
                              timing.empid,
                              timing.tasktimeemp,
                              timing.Activity,
                              timing.planned
                            );
                          }}
                        >
                          <span>{timing.nickname}</span>
                          <span style={plannedTimeStyle}>
                            {seconds2hrmin(timing.planned)}
                          </span>
                        </span>
                        {index < arr.length - 1 && (
                          <span style={separatorStyle}>|</span>
                        )}
                      </React.Fragment>
                    ))}
                  </td>
                ))}
              </tr>

              {/* Actual Timings Row */}
              <tr>
                <td
                  title="Actual Timings"
                  style={{ padding: "0.6rem 0.5rem", fontSize: "13.44px" }}
                >
                  A
                </td>
                {dates.map((date, i) => (
                  <td
                    key={i}
                    onDragOver={handlePlannedDragOver}
                    onDrop={(e) => handlePlannedDrop(e, date, i, handlePreviousDayClick, handleNextDayClick)}
                    style={actualTimingCellStyle(tableWidth, dates.length)}
                  >
                    {loading && (
                      <div style={loadingOverlayStyle}>
                        Loading...
                      </div>
                    )}
                    {!loading && filteredTimingsByDate[i].map((timing, index, arr) => (
                      <React.Fragment key={timing.id}>
                        <span
                          draggable={!loading}
                          onDragStart={(e) => handlePlannedDragStart(e, timing, i)}
                          onDragEnd={handlePlannedDragEnd}
                          onDragOver={handlePlannedDragOver}
                          onClick={() =>
                            handleOpenTaskCompleteDialog(
                              timing.actual,
                              timing.id,
                              timing.tasklog,
                              timing.Status
                            )
                          }
                          style={actualTimingSpanStyle}
                        >
                          <span style={{ color: "#1cc88a", fontWeight: "600" }}>
                            {timing.nickname}
                          </span>
                          :{" "}
                          <span style={actualTimeStyle}>
                            {seconds2hrmin(timing.actual)}
                          </span>
                        </span>
                        {index < arr.length - 1 && (
                          <span style={actualSeparatorStyle}>|</span>
                        )}
                      </React.Fragment>
                    ))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// Extracted styles for better performance
const loadingOverlayStyle = {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "rgba(0, 0, 0, 0.4)",
  color: "white",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 10,
  fontSize: "16px",
  fontWeight: "600"
};

const plannedTimingStyle = {
  display: "inline-block",
  padding: "2px 6px",
  borderRadius: "4px",
  backgroundColor: "rgba(255,255,255,0.15)",
  margin: "2px",
  border: "1px solid rgba(255,255,255,0.2)",
  transition: "all 0.2s",
  cursor: "grab"
};

const plannedTimeStyle = {
  color: "#fff",
  cursor: "default",
  marginLeft: 6,
  fontWeight: "bold",
  backgroundColor: "rgba(0,0,0,0.3)",
  padding: "1px 4px",
  borderRadius: "3px"
};

const separatorStyle = {
  margin: "0 4px",
  color: "rgba(255,255,255,0.5)"
};

const actualTimingCellStyle = (tableWidth, datesLength) => ({
  width: `${100 / datesLength}%`,
  minWidth: tableWidth * 0.99,
  backgroundColor: "white",
  border: "1px solid gray",
  textAlign: "center",
  fontWeight: "800",
  fontSize: "13px",
  position: "relative"
});

const actualTimingSpanStyle = {
  display: "inline-block",
  padding: "2px 6px",
  borderRadius: "4px",
  backgroundColor: "rgba(0,0,0,0.03)",
  margin: "2px",
  border: "1px solid rgba(0,0,0,0.1)",
  transition: "all 0.2s",
  cursor: "pointer"
};

const actualTimeStyle = {
  color: "#333",
  fontWeight: "bold",
  backgroundColor: "rgba(28,200,138,0.1)",
  padding: "1px 4px",
  borderRadius: "3px"
};

const actualSeparatorStyle = {
  margin: "0 8px",
  color: "#999"
};

export default IndividualTaskView;