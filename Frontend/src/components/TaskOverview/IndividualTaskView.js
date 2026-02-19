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
import { secondsToRoundedHours } from "../../handler";

// Memoized status color function
const getTaskStatusColor = (status, approved) => {
  if (approved === 1) return "bg-success border border-success";
  return "bg-warning border border-warning";
};

// Generate consistent color for activity based on activity name
const getActivityColor = (activity) => {
  if (!activity) return "#ffd700";

  const colors = [
    "#ffd700",
    "#ff6b6b",
    "#4ecdc4",
    "#45b7d1",
    "#96ceb4",
    "#ffeaa7",
    "#dfe6e9",
    "#74b9ff",
    "#a29bfe",
    "#fd79a8",
    "#fdcb6e",
    "#6c5ce7",
    "#00b894",
    "#e17055",
    "#fab1a0",
  ];

  let hash = 0;
  for (let i = 0; i < activity.length; i++) {
    hash = activity.charCodeAt(i) + ((hash << 5) - hash);
  }

  const index = Math.abs(hash) % colors.length;
  return colors[index];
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
const useDragAndDrop = (taskTimings, setTaskTimings, dates, fetchTaskTimings, filteredTimingsByDate) => {
  const dragStateRef = useRef({
    isDragging: false,
    dragData: null
  });

  const navigationTriggeredRef = useRef({
    previous: false,
    next: false
  });

  const handleDragNavigation = useMemo(
    () =>
      throttle((direction, handleDayClick) => {
        if (direction === 'previous' && navigationTriggeredRef.current.previous) return;
        if (direction === 'next' && navigationTriggeredRef.current.next) return;

        if (direction === 'previous') {
          navigationTriggeredRef.current.previous = true;
        } else {
          navigationTriggeredRef.current.next = true;
        }

        handleDayClick();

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

  const seconds2decimalHours = useCallback((ss) => {
    const hours = ss / 3600;
    return hours.toFixed(1);
  }, []);

  const dragAndDropApi = async (existingTaskId, existingActivity, newDate, shouldExtend, employeeId, sourceDate) => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/drag-and-drop`,
        {
          taskId: existingTaskId,
          activity: existingActivity,
          targetDate: newDate,
          extend: shouldExtend,
          employeeId: employeeId,
          sourceDate: sourceDate
        }
      );
      return response;
    } catch (error) {
      return error.response;
    }
  };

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

  const handleDragging = useMemo(
    () =>
      throttle((e, handlePreviousDayClick, handleNextDayClick) => {
        e.preventDefault();
        const xPosition = e.screenX;

        if (xPosition >= 252 && xPosition <= 482) {
          handleDragNavigation('previous', handlePreviousDayClick);
        }

        if (xPosition > 1489) {
          handleDragNavigation('next', handleNextDayClick);
        }
      }, 300),
    [handleDragNavigation]
  );

  const handlePlannedDrop = async (e, targetDate, targetDateIndex, handlePreviousDayClick, handleNextDayClick) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const dragDataString = e.dataTransfer.getData("application/json");
      const dragData = JSON.parse(dragDataString);

      const newDate = targetDate.ymdDate;
      const existingActivity = dragData.timing.Activity;
      const existingTaskId = dragData.timing.taskid;
      const employeeId = dragData.timing.empid;

      if (existingActivity.length === 0) {
        toast.warn("Enter the activity for this task");
        return;
      }

      const sourceDate = dragData.sourceDate;
      let selectTask = {};
      let shouldExtend = false;
      let dragDataTaskId = dragData.timing.id;

      for (let i = 0; i < taskTimings.length; i++) {
        const taskTimingsTaskId = taskTimings[i][0]?.id;
        if (taskTimingsTaskId === dragDataTaskId) {
          selectTask = taskTimings[i][0];
        }
      }

      const taskLog = selectTask?.tasklog;

      if (dragData.type === "planned") {
        if (dragData.sourceDateIndex === targetDateIndex) {
          return;
        }

        if (taskLog?.length > 0) {
          shouldExtend = window.confirm("Do you want to extend this task?");
        }

        let dragAndDropResponse;
        if (shouldExtend) {
          dragAndDropResponse = await dragAndDropApi(
            existingTaskId,
            existingActivity,
            newDate,
            shouldExtend,
            employeeId,
            sourceDate
          );

          if (dragAndDropResponse?.status === 201) {
            toast.success(dragAndDropResponse?.data?.message);
            await fetchTaskTimings();
            return;
          }

          if (dragAndDropResponse?.status === 409) {
            toast.warn(dragAndDropResponse?.data?.message);
            await fetchTaskTimings();
            return;
          }
        } else {
          dragAndDropResponse = await dragAndDropApi(
            existingTaskId,
            existingActivity,
            newDate,
            shouldExtend,
            employeeId,
            sourceDate
          );
          if (dragAndDropResponse?.status === 200) {
            toast.success(dragAndDropResponse?.data?.message);
            await fetchTaskTimings();
            return;
          }

          if (dragAndDropResponse?.status === 409) {
            toast.warn(dragAndDropResponse?.data?.message);
            await fetchTaskTimings();
            return;
          }
        }
      }

      dragStateRef.current = { isDragging: false, dragData: null };
    } catch (error) {
      toast.error("Error moving timing. Please try again.");
    }
  };

  return {
    handlePlannedDragStart,
    handlePlannedDragEnd,
    handlePlannedDragOver,
    handlePlannedDrop,
    handleDragging,
    seconds2hrmin,
    seconds2decimalHours,
    isDragging: dragStateRef.current.isDragging
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// STAGGERED SPAN LAYOUT HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const SPAN_HEIGHT = 20;
const SPAN_GAP = 4;
const SPAN_ROW_STRIDE = SPAN_HEIGHT + SPAN_GAP;

function computeSpanRows(activitySpans) {
  const allSpans = [];

  activitySpans.forEach((dateSpans, dateIndex) => {
    dateSpans.forEach((span) => {
      if (!span.isStart) return;
      allSpans.push({
        dateIndex,
        activity: span.activity,
        end: dateIndex + span.spanLength - 1,
        spanLength: span.spanLength
      });
    });
  });

  allSpans.sort((a, b) => {
    if (a.dateIndex !== b.dateIndex) return a.dateIndex - b.dateIndex;
    return a.end - b.end;
  });

  const rowEndAt = [];
  const rowMap = new Map();

  allSpans.forEach(({ dateIndex, activity, end }) => {
    let assigned = -1;
    for (let row = 0; row < rowEndAt.length; row++) {
      if (rowEndAt[row] < dateIndex) {
        assigned = row;
        break;
      }
    }
    if (assigned === -1) {
      assigned = rowEndAt.length;
      rowEndAt.push(-1);
    }
    rowEndAt[assigned] = end;
    rowMap.set(`${dateIndex}__${activity}`, assigned);
  });

  return rowMap;
}

function maxRowCount(rowMap) {
  let max = 0;
  rowMap.forEach((row) => { if (row + 1 > max) max = row + 1; });
  return max;
}

// ─────────────────────────────────────────────────────────────────────────────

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

  const location = useLocation();

  const isEmployeeOverviewTab = location.pathname.startsWith("/employeeOverview");
  const employeeNickname = employee.Nickname;
  const isArchiveValue = useSelector(state => state.task_overview.isArchiveView);
  const editAssignTaskMode = useSelector(state => state.task_overview.editAssignTask);
  const dispatch = useDispatch();
  const userData = useMemo(() => getUserDataFromToken(), []);

  const initialFetchDoneRef = useRef(false);

  // ── FIX 1: Reset editAssignTask on mount so no stale Redux state
  //    carries over from a previous interaction or navigation. ──
  useEffect(() => {
    dispatch(setEditAssignTask(false));
  }, [dispatch]);

  const formatDate = useCallback((timestamp) => {
    const date = new Date(timestamp);
    const offset = date.getTimezoneOffset();
    const adjustedDate = new Date(date.getTime() - offset * 60000);
    return adjustedDate.toISOString().split("T")[0];
  }, []);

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

  // All timings filtered by taskId
  const filteredTimingsByDate = useMemo(() => {
    return dates.map((_, index) => {
      const timings = taskTimings[index] || [];
      return timings.filter(timing => timing.taskid === task.taskId);
    });
  }, [taskTimings, dates, task.taskId]);

  // Timings further filtered by employeeNickname when on employee overview tab
  const displayTimingsByDate = useMemo(() => {
    if (!isEmployeeOverviewTab) return filteredTimingsByDate;
    return filteredTimingsByDate.map(timings =>
      timings.filter(timing => timing.nickname === employeeNickname)
    );
  }, [filteredTimingsByDate, isEmployeeOverviewTab, employeeNickname]);

  const {
    handlePlannedDragStart,
    handlePlannedDragEnd,
    handlePlannedDragOver,
    handlePlannedDrop,
    handleDragging,
    seconds2hrmin,
    seconds2decimalHours
  } = useDragAndDrop(taskTimings, setTaskTimings, dates, fetchTaskTimings, filteredTimingsByDate);

  const activitySpans = useMemo(() => {
    const spansByDate = [];

    for (let i = 0; i < displayTimingsByDate.length; i++) {
      const timings = displayTimingsByDate[i];
      const dateSpans = [];

      if (timings.length === 0) {
        spansByDate.push([]);
        continue;
      }

      const activitiesInDate = {};
      timings.forEach(timing => {
        if (!activitiesInDate[timing.Activity]) {
          activitiesInDate[timing.Activity] = [];
        }
        activitiesInDate[timing.Activity].push(timing);
      });

      Object.keys(activitiesInDate).forEach(activity => {
        const prevDateTimings = i > 0 ? displayTimingsByDate[i - 1] : [];
        const prevHasSameActivity = prevDateTimings.some(t => t.Activity === activity);

        if (!prevHasSameActivity) {
          let spanLength = 1;
          let totalPlanned = 0;
          let totalActual = 0;

          activitiesInDate[activity].forEach(timing => {
            totalPlanned += timing.planned || 0;
            totalActual += secondsToRoundedHours(timing.actual) || 0;
          });

          for (let j = i + 1; j < displayTimingsByDate.length; j++) {
            const nextActivityTimings = displayTimingsByDate[j].filter(t => t.Activity === activity);

            if (nextActivityTimings.length > 0) {
              spanLength++;
              nextActivityTimings.forEach(timing => {
                totalPlanned += timing.planned || 0;
                totalActual += secondsToRoundedHours(timing.actual) || 0;
              });
            } else {
              break;
            }
          }

          if (spanLength > 1) {
            dateSpans.push({
              activity,
              spanLength,
              isStart: true,
              totalPlanned,
              totalActual,
              color: getActivityColor(activity)
            });
          }
        } else {
          dateSpans.push({
            activity,
            spanLength: 0,
            isStart: false,
            totalPlanned: 0,
            totalActual: 0,
            color: getActivityColor(activity)
          });
        }
      });

      spansByDate.push(dateSpans);
    }

    return spansByDate;
  }, [displayTimingsByDate]);

  const spanRowMap = useMemo(() => computeSpanRows(activitySpans), [activitySpans]);
  const totalSpanRows = useMemo(() => maxRowCount(spanRowMap), [spanRowMap]);

  const spansAreaHeight = totalSpanRows > 0
    ? totalSpanRows * SPAN_ROW_STRIDE + 4
    : 0;

  useEffect(() => {
    fetchTaskDetails();
  }, [fetchTaskDetails]);

  useEffect(() => {
    if (!initialFetchDoneRef.current) {
      initialFetchDoneRef.current = true;
      fetchTaskTimings();
    } else {
      fetchTaskTimings();
    }
  }, [fetchTaskTimings, dates]);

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

  // ── FIX 2: Single open handler with explicit isEdit flag.
  //    dispatch(setEditAssignTask(isEdit)) always sets the value explicitly —
  //    true for chip clicks (edit mode), false for cell clicks (new assignment).
  //    This prevents stale true state from persisting after closing AssignTaskDialog. ──
  const handleOpenAssignTaskDialog = useCallback((
    empid = "",
    tasktimeemp = null,
    Activity = "",
    timingId = "",
    currentDate = null,
    isEdit = false
  ) => {
    dispatch(setEditAssignTask(isEdit)); // always set explicitly — never just conditionally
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

  // ── FIX 3: Single close handler for both dialogs.
  //    Always resets Redux editAssignTask to false on close. ──
  const handleCloseAssignTaskDialog = useCallback(() => {
    dispatch(setEditAssignTask(false));
    toggleDialog("assignTask", false);
  }, [dispatch, toggleDialog]);

  const taskHeaderClass = useMemo(() =>
    `m-0 py-1 text-center font-weight-bold text-white ${getTaskStatusColor(
      task.taskStatus,
      task.taskApproved
    )}`,
    [task.taskStatus, task.taskApproved]
  );

  const displayTaskName = useMemo(() =>
    task.taskName.length > 39
      ? `${task.taskName.slice(0, 39)}...`
      : task.taskName,
    [task.taskName]
  );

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

          {/* ── FIX 4: Both blocks correctly gate on dialogs.assignTask.
               - editAssignTaskMode=true  → chip was clicked → open AssignTaskDialog (edit existing)
               - editAssignTaskMode=false → cell was clicked → open AssignMultipleTaskDialog (new)
               - One shared close handler resets Redux state to false every time. ── */}
          {dialogs.assignTask && !isArchiveValue && editAssignTaskMode && (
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
          )}

          {dialogs.assignTask && !isArchiveValue && !editAssignTaskMode && (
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
              {/* ── Planned Timings Row ─────────────────────────────────── */}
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

                {dates.map((date, i) => {
                  const spans = activitySpans[i] || [];
                  const startSpans = spans.filter(s => s.isStart);

                  return (
                    <td
                      key={i}
                      onDragOver={handlePlannedDragOver}
                      onDrop={(e) =>
                        handlePlannedDrop(
                          e, date, i,
                          handlePreviousDayClick,
                          handleNextDayClick
                        )
                      }
                      style={{
                        width: `${100 / dates.length}%`,
                        minWidth: tableWidth * 0.99,
                        backgroundColor: "gray",
                        color: "white",
                        borderStyle: "none solid solid none",
                        textAlign: "center",
                        fontWeight: "800",
                        fontSize: "13px",
                        paddingTop: spansAreaHeight > 0
                          ? `${spansAreaHeight}px`
                          : "0px",
                        position: "relative",
                        userSelect: "none",
                        verticalAlign: "top"
                      }}
                      onClick={() => {
                        // ── Cell click: isEdit=false → always opens AssignMultipleTaskDialog ──
                        const timingsForThisDate = displayTimingsByDate[i];
                        const firstTiming = timingsForThisDate[0];

                        if (firstTiming) {
                          handleOpenAssignTaskDialog(
                            firstTiming.empid,
                            firstTiming.tasktimeemp,
                            firstTiming.Activity,
                            firstTiming.planned,
                            null,
                            false // isEdit=false → AssignMultipleTaskDialog
                          );
                        } else {
                          handleOpenAssignTaskDialog("", null, "", "", date.date, false);
                        }
                      }}
                    >
                      {loading && (
                        <div style={loadingOverlayStyle}>Loading...</div>
                      )}

                      {/* ── Staggered span bars ── */}
                      {!loading && startSpans.map((span, spanIndex) => {
                        const row = spanRowMap.get(`${i}__${span.activity}`) ?? spanIndex;
                        const topOffset = row * SPAN_ROW_STRIDE;

                        let remainingDays = 1;
                        for (let j = i + 1; j < i + span.spanLength; j++) {
                          if (j >= displayTimingsByDate.length) break;

                          const hasActivity = displayTimingsByDate[j].some(
                            t => t.Activity === span.activity
                          );

                          if (hasActivity) {
                            remainingDays++;
                          } else {
                            break;
                          }
                        }

                        if (remainingDays <= 1) return null;

                        const width = `${remainingDays * 100}%`;

                        return (
                          <div
                            key={`span-${i}-${spanIndex}-${span.activity}`}
                            title={`Activity: ${span.activity} (${span.spanLength} days) — Planned: ${seconds2decimalHours(span.totalPlanned)}h | Actual: ${span.totalActual}h`}
                            style={{
                              position: "absolute",
                              left: 0,
                              top: topOffset,
                              height: `${SPAN_HEIGHT}px`,
                              width: width,
                              backgroundColor: span.color || getActivityColor(span.activity),
                              borderRadius: "9px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "flex-start",
                              padding: "0 8px",
                              overflow: "hidden",
                              color: "white",
                              fontSize: "10px",
                              fontWeight: "bold",
                              textShadow: "0 0 2px rgba(0,0,0,0.5)",
                              boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                              zIndex: 3,
                              pointerEvents: "none",
                              animation: "spanFadeIn 0.2s ease-out",
                              borderRight: remainingDays > 1 ? "1px dashed rgba(255,255,255,0.5)" : "none",
                              opacity: 1
                            }}
                          >
                            <span style={{
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              maxWidth: "100%"
                            }}>
                              ({span.totalActual}h) {span.activity?.split(" ").length > 6
                                ? span.activity.split(" ").slice(0, 6).join(" ") + "..."
                                : span.activity}

                              {remainingDays > 1 && (
                                <span style={{ marginLeft: "4px", fontSize: "8px", opacity: 0.8 }}>
                                  → {remainingDays}d
                                </span>
                              )}
                            </span>
                          </div>
                        );
                      })}

                      {/* ── Per-timing drag handles ── */}
                      {!loading &&
                        displayTimingsByDate[i].map((timing, index, arr) => (
                          <div
                            key={timing.id}
                            style={{ position: "relative", zIndex: 2 }}
                          >
                            <span
                              style={plannedTimingStyle}
                              draggable={!loading}
                              onDrag={(e) =>
                                handleDragging(
                                  e,
                                  handlePreviousDayClick,
                                  handleNextDayClick
                                )
                              }
                              onDragStart={(e) =>
                                handlePlannedDragStart(e, timing, i)
                              }
                              onDragEnd={handlePlannedDragEnd}
                              onClick={(e) => {
                                e.stopPropagation();
                                // ── Chip click: isEdit=true → opens AssignTaskDialog ──
                                handleOpenAssignTaskDialog(
                                  timing.empid,
                                  timing.tasktimeemp,
                                  timing.Activity,
                                  timing.planned,
                                  null,
                                  true // isEdit=true → AssignTaskDialog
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
                          </div>
                        ))}
                    </td>
                  );
                })}
              </tr>

              {/* ── Actual Timings Row ──────────────────────────────────── */}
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
                    onDrop={(e) =>
                      handlePlannedDrop(
                        e, date, i,
                        handlePreviousDayClick,
                        handleNextDayClick
                      )
                    }
                    style={{
                      width: `${100 / dates.length}%`,
                      minWidth: tableWidth * 0.99,
                      backgroundColor: "white",
                      border: "1px solid gray",
                      textAlign: "center",
                      fontWeight: "800",
                      fontSize: "13px",
                      position: "relative"
                    }}
                  >
                    {loading && (
                      <div style={loadingOverlayStyle}>Loading...</div>
                    )}
                    {!loading &&
                      displayTimingsByDate[i].map((timing, index, arr) => (
                        <React.Fragment key={timing.id}>
                          <span
                            draggable={!loading}
                            onDragStart={(e) =>
                              handlePlannedDragStart(e, timing, i)
                            }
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
                            style={{
                              display: "inline-block",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              backgroundColor: "rgba(0,0,0,0.03)",
                              margin: "2px",
                              border: "1px solid rgba(0,0,0,0.1)",
                              transition: "all 0.2s",
                              cursor: "pointer"
                            }}
                          >
                            <span style={{ color: "#1cc88a", fontWeight: "600" }}>
                              {timing.nickname}
                            </span>
                            :{" "}
                            <span style={{
                              color: "#333",
                              fontWeight: "bold",
                              backgroundColor: "rgba(28,200,138,0.1)",
                              padding: "1px 4px",
                              borderRadius: "3px"
                            }}>
                              {seconds2hrmin(timing.actual)}
                            </span>
                          </span>
                          {index < arr.length - 1 && (
                            <span style={{ margin: "0 8px", color: "#999" }}>|</span>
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

      <style>{`
        @keyframes spanFadeIn {
          from { opacity: 0; transform: scaleX(0.95); }
          to   { opacity: 1; transform: scaleX(1); }
        }
      `}</style>
    </div>
  );
};

// ── Extracted styles ─────────────────────────────────────────────────────────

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

export default IndividualTaskView;