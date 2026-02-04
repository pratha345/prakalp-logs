import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import TaskInfoDialog from "./TaskInfoPopup";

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


function getTaskStatusColor(status, approved) {
  if (approved === 1) {
    return "bg-success border border-success";
  } else if (status === "2") {
    return "bg-warning border border-warning";
  } else {
    return "bg-warning border border-warning";
  }
}

const IndividualTaskView = ({
  project,
  employee,
  dates,
  task,
  toggleShowTimeComplete,
  seconds2dayhrmin,
  tableWidth,
  taskDetailsWidth,
  onSaveFetchProjects,
}) => {

  const [localShowTimeDetails, setLocalShowTimeDetails] = useState(false);
  const [taskInfoDialogOpen, setTaskInfoDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState({});
  const [deleteTaskDialogOpen, setDeleteTaskDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [editTaskDialogOpen, setEditTaskDialogOpen] = useState(false);
  const [taskDetails, setTaskDetails] = useState(null);
  const [taskCompleteOpen, setTaskCompleteOpen] = useState(false);
  const [timingId, setTimingId] = useState(null);
  const [taskTimings, setTaskTimings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskCompletionTime, setTaskCompletionTime] = useState(null);
  const [taskCompletionLog, setTaskCompletionLog] = useState("");
  const [taskCompletionStatus, setTaskCompletionStatus] = useState("");
  const [assignTaskDialogOpen, setAssignTaskDialogOpen] = useState(false);
  const [assignProject, setAssignProject] = useState({});
  const [assignTask, setAssignTask] = useState({});
  const [assignEmpName, setAssignEmpName] = useState({});
  const [assignDate, setAssignDate] = useState({});
  const [assignActivity, setAssignActivity] = useState({});
  const [assignTime, setAssignTime] = useState("");

  const { allProjects } = useSelector((state) => state.task_overview);

  const isArchiveValue = useSelector((state) => state.task_overview.isArchiveView);

  const editAssignTaskMode = useSelector((state) => state.task_overview.editAssignTask);

  const dispatch = useDispatch();

  const location = useLocation();
  const currentPage =
    location.pathname === "/employeeOverview" ? "employee" : "task";

  const handleAssignTaskModal = () => {
    setAssignTaskDialogOpen(true);
  };



  const seconds2hrmin = (ss) => {
    const h = Math.floor(ss / 3600); // Total hours
    const m = Math.floor((ss % 3600) / 60); // Remaining minutes

    const formattedH = h < 10 ? "0" + h : h;
    const formattedM = m < 10 ? "0" + m : m;

    return `${formattedH} : ${formattedM}`;
  };
  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    const offset = date.getTimezoneOffset(); // Get time zone offset in minutes
    const adjustedDate = new Date(date.getTime() - offset * 60000); // Adjust date for time zone offset
    return adjustedDate.toISOString().split("T")[0];
  };

  const userData = getUserDataFromToken();



  const fetchTaskDetails = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/taskInfoDialog`,
        {
          token,
          taskId: task.taskId,
        }
      );
      setTaskDetails(response.data);
    } catch (error) {
      console.error("Failed to fetch task details:", error);
    }
  }, []);

  useEffect(() => {
    fetchTaskDetails();
  }, []);

  const fetchTaskTimings = useCallback(async () => {
    try {
      const formattedDates = dates.map((item) =>
        format(new Date(item.date), "yyyy-MM-dd")
      );
      const role = currentPage === "employee" ? "Employee" : userData.Type;
      const responses = await Promise.all(
        formattedDates.map((formattedDate) =>
          axios.post(`${process.env.REACT_APP_API_BASE_URL}/indViewPATimes`, {
            projectName: project.projectName,
            dates: [formattedDate],
            role,
            id: employee.id ?? userData.id,
            isArchiveValue: isArchiveValue
          })
        )
      );
      const responseData = responses.map((response) => response.data);

      setTaskTimings(responseData);
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch task timings:", error);
    }
  }, []);

  useEffect(() => {
    fetchTaskTimings();
  }, [dates]);

  const handleTaskInfoDialogOpen = () => {
    setTaskInfoDialogOpen(true);
  };

  const handleTaskInfoDialogClose = () => {
    setTaskInfoDialogOpen(false);
  };

  const handleOpenEditTaskDialog = () => {
    setSelectedProject({
      projectName: project.projectName,
      projectLastTask: project.exactLastTask,
      taskName: task.taskName,
      taskRequiredTime: task.taskRequiredTime,
      taskDetails: task.taskDetails,
      taskId: task.taskId,
    });
    setEditTaskDialogOpen(true);
  };

  const handleCloseEditTaskDialog = () => {
    setSelectedProject(null);
    setEditTaskDialogOpen(false);
  };

  const handleToggleShowTimeComplete = (e) => {
    e.stopPropagation();
    setLocalShowTimeDetails((prev) => !prev);
  };

  const handleOpenDeleteTaskDialog = () => {
    setTaskToDelete({ taskId: task.taskId, taskName: task.taskName });
    setDeleteTaskDialogOpen(true);
  };

  const handleCloseDeleteTaskDialog = () => {
    setTaskToDelete(null);
    setDeleteTaskDialogOpen(false);
  };

  const handleOpenTaskCompleteDialog = (time, timingId, logs, Status) => {
    setTaskCompletionTime(time);
    setTaskCompletionLog(logs);
    setTimingId(timingId);
    setTaskCompletionStatus(Status);
    setTaskCompleteOpen(true);
  };

  const handleCloseTaskCompleteDialog = () => {
    setTaskCompleteOpen(false);
  };

  const handleOpenAssignTaskDialog = (
    empid = "",
    tasktimeemp = null,
    Activity = "",
    timingId = "",
    currentDate = null
  ) => {


    if (tasktimeemp !== null) {
      dispatch(setEditAssignTask(true));
    }


    setAssignTaskDialogOpen(true);
    setAssignProject(project.projectName);
    setAssignTask(task.taskId);
    setAssignEmpName(empid);

    // Use the provided currentDate if available, otherwise use tasktimeemp or first date
    if (currentDate) {
      setAssignDate(formatDate(currentDate));
    } else if (tasktimeemp) {
      setAssignDate(formatDate(tasktimeemp));
    } else {
      setAssignDate(formatDate(dates[0].date));
    }

    setAssignActivity(Activity);
    setAssignTime(timingId);
  };

  const handleCloseAssignTaskDialog = () => {
    dispatch(setEditAssignTask(false));
    setAssignTaskDialogOpen(false);
  };

  console.log("TASK IS", task);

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
          border: "none",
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
            marginLeft: "0",
          }}
        >
          <div
            style={{
              height: "5rem",
              width: `${taskDetailsWidth * 0.9}px`,
              border: "none",
            }}
          >
            <h6
              className={`m-0 py-1 text-center font-weight-bold text-white ${getTaskStatusColor(
                task.taskStatus,
                task.taskApproved
              )}`}
              style={{
                marginTop: "0.5rem",
                fontSize: "11px",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {task.taskName.length > 39
                ? `${task.taskName.slice(0, 39)}...`
                : task.taskName}
            </h6>
            {(userData.Type === "Admin" || userData.Type === "Team Leader") && (!isArchiveValue) && (
              <FontAwesomeIcon
                icon={faTrashAlt}
                title="Delete Task"
                style={{
                  float: "right",
                  cursor: "pointer",
                  color: "red",
                  paddingTop: "0.2rem",
                  paddingLeft: "0.5rem",
                  paddingRight: "0.4rem",
                }}
                onClick={handleOpenDeleteTaskDialog}
              />
            )}

            {
              !isArchiveValue && (<FontAwesomeIcon
                icon={faPencilAlt}
                title="Edit Task"
                style={{
                  float: "right",
                  cursor: "pointer",
                  color: "#4e73df",
                  paddingTop: "0.2rem",
                  paddingLeft: "0.5rem",
                }}
                onClick={handleOpenEditTaskDialog}
              />
              )
            }



            {task.taskAproved === 1 ? (
              <FontAwesomeIcon
                icon={faCopyright}
                color="#1cc88a"
                title="Marked as Complete"
                style={{
                  float: "right",
                  paddingTop: "0.2rem",
                  marginLeft: "0.4rem",
                  verticalAlign: "middle",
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
                  verticalAlign: "middle",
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
                paddingLeft: "0.5rem",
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
                  paddingLeft: "0.5rem",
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
                paddingTop: "0.2rem",
              }}
            />
          </div>

          <TaskInfoDialog
            key={task.taskId}
            open={taskInfoDialogOpen}
            project={project}
            task={task}
            taskDetails={taskDetails}
            handleClose={handleTaskInfoDialogClose}
          />

          <EditTaskPopup
            open={editTaskDialogOpen}
            handleClose={handleCloseEditTaskDialog}
            projectDetails={selectedProject}
            onSaveFetchProjects={onSaveFetchProjects}
            role={userData.Type}
          />

          {deleteTaskDialogOpen && (
            <DeleteTaskPopup
              task={taskToDelete}
              open={deleteTaskDialogOpen}
              handleClose={handleCloseDeleteTaskDialog}
              onSaveFetchProjects={onSaveFetchProjects}
            />
          )}

          {taskCompleteOpen && !isArchiveValue && (
            <TaskCompletePopup
              onSaveFetchProjects={onSaveFetchProjects}
              open={taskCompleteOpen}
              task={task}
              handleClose={handleCloseTaskCompleteDialog}
              completionTime={taskCompletionTime}
              completionLog={taskCompletionLog}
              completionStatus={taskCompletionStatus}
              timingId={timingId}
              fetchTaskTimings={fetchTaskTimings}
            />
          )}
          {assignTaskDialogOpen && !isArchiveValue && editAssignTaskMode === true ? (
            <AssignTaskDialog
              open={assignTaskDialogOpen}
              onClose={handleCloseAssignTaskDialog}
              projectData={assignProject}
              taskData={assignTask}
              empid={assignEmpName}
              tasktimeemp={assignDate}
              Activity={assignActivity}
              timingId={assignTime}
              onSaveFetchProjects={onSaveFetchProjects}
              task={task}
            />
          ) : (
            <AssignMultipleTaskDialog
              open={assignTaskDialogOpen}
              onClose={handleCloseAssignTaskDialog}
              projectData={assignProject}
              taskData={assignTask}
              empid={assignEmpName}
              tasktimeemp={assignDate}
              Activity={assignActivity}
              timingId={assignTime}
              onSaveFetchProjects={onSaveFetchProjects}
              task={task}
            />
          )}


          {localShowTimeDetails && (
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
                backgroundColor:
                  task.taskActualTime > task.taskRequiredTime
                    ? "#f3493e"
                    : "transparent", // Apply red background if actual > required
                color:
                  task.taskActualTime > task.taskRequiredTime
                    ? "white"
                    : "black", // Change text color for readability
                border: "0",
              }}
            >
              R: {seconds2dayhrmin(task.taskRequiredTime)}
              <br />
              T: {seconds2dayhrmin(task.taskActualTime)}
            </div>
          )}
        </div>

        <div
          style={{
            flex: 1,
            marginLeft: `${[taskDetailsWidth] - taskDetailsWidth * 0.1}px`,
          }}
        >
          {" "}
          {/* Adjust margin as needed */}
          <table style={{ tableLayout: "fixed", borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td
                  title="Planned Timings"
                  style={{
                    padding: "0.73rem 0.5rem",
                    display: "block",
                    backgroundColor: "gray",
                    color: "white",
                    fontSize: "13.44px",
                    borderStyle: "none solid none none",
                  }}
                >
                  P
                </td>
                {dates.map((date, i) => (
                  <td
                    key={i}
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
                    }}
                    onClick={() => {
                      // Get the first timing entry for this date and task
                      const timingsForThisDate = taskTimings[i]?.filter((timing) => timing.taskid === task.taskId) || [];
                      const firstTiming = timingsForThisDate[0];

                      if (firstTiming) {
                        // If timing exists, open dialog with existing assignment data
                        handleOpenAssignTaskDialog(
                          firstTiming.empid,
                          firstTiming.tasktimeemp,
                          firstTiming.Activity,
                          firstTiming.planned
                        );
                      } else {
                        // If no timing exists, open dialog with project/task info and CURRENT DATE
                        handleOpenAssignTaskDialog(
                          "", // empty empid
                          null, // no tasktimeemp
                          "", // empty activity
                          "", // empty timingId
                          date.date // pass the current column date
                        );
                      }
                    }}
                  >
                    {loading && (
                      <div
                        style={{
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
                          fontWeight: "600",
                        }}
                      >
                        Loading...
                      </div>
                    )}
                    {!loading &&
                      taskTimings[i]
                        ?.filter((timing) => timing.taskid === task.taskId)
                        .reduce((acc, timing, index, arr) => {
                          acc.push(
                            <span
                              key={timing.id}
                              style={{ cursor: "pointer" }}
                              onClick={(e) => {
                                e.stopPropagation(); // Prevent triggering the TD click

                                setAssignTaskDialogOpen(true);
                                handleOpenAssignTaskDialog(
                                  timing.empid,
                                  timing.tasktimeemp,
                                  timing.Activity,
                                  timing.planned
                                );
                              }}
                            >
                              <span>{timing.nickname}</span>
                              <span
                                style={{
                                  color: "inherit",
                                  cursor: "default",
                                  marginLeft: 4,
                                }}
                              >
                                {seconds2hrmin(timing.planned)}
                              </span>
                            </span>
                          );
                          if (index < arr.length - 1) {
                            acc.push(
                              <span
                                key={`sep-${index}`}
                                style={{ margin: "0 2px" }}
                              >
                                |
                              </span>
                            );
                          }
                          return acc;
                        }, [])}
                  </td>
                ))}
              </tr>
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
                    style={{
                      width: `${100 / dates.length}%`,
                      minWidth: tableWidth * 0.99,
                      backgroundColor: "white",
                      border: "1px solid gray",
                      textAlign: "center",
                      fontWeight: "800",
                      fontSize: "13px",
                      position: "relative",
                    }}
                  >
                    {loading && (
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          backgroundColor: "rgba(0, 0, 0, 0.4)",
                          color: "black",
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          zIndex: 10,
                          fontSize: "16px",
                          fontWeight: "600",
                        }}
                      >
                        Loading...
                      </div>
                    )}
                    {!loading &&
                      taskTimings[i]
                        ?.filter((timing) => timing.taskid === task.taskId)
                        .map((timing, index, arr) => (
                          <React.Fragment key={timing.id}>
                            <span
                              onClick={() =>
                                handleOpenTaskCompleteDialog(
                                  timing.actual,
                                  timing.id,
                                  timing.tasklog,
                                  timing.Status
                                )
                              }
                              style={{ cursor: "pointer" }}
                            >
                              <span style={{ color: "#1cc88a" }}>
                                {timing.nickname}
                              </span>{" "}
                              :{" "}
                              <span
                                style={{ color: "inherit", cursor: "default" }}
                              >
                                {seconds2hrmin(timing.actual)}
                              </span>
                            </span>
                            {/* Separator if not last element */}
                            {index < arr.length - 1 && (
                              <span style={{ margin: "0 8px" }}>|</span>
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

export default IndividualTaskView;