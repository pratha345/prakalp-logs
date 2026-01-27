import React, { useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { getUserDataFromToken } from "../../utils/tokenUtils";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import AddTaskModal from "../Navbar/Dropdown/Add Task/AddTask";
import { useSelector } from "react-redux";
function AggregateTaskDetailsView({
  project,
  employee,
  dates,
  localShowTimeDetails,
  handleToggleShowTimeComplete,
  seconds2dayhrmin,
  columnWidths,
  fetchProjects,
}) {
  const [addTaskDialogOpen, setAddTaskDialogOpen] = useState(false);
  const [projectTimeDetails, setProjectTimeDetails] = useState({});
  const [taskDetails, setTaskDetails] = useState({
    tasks: 0,
    required: 0,
    taken: 0,
  });

  const user = useMemo(() => getUserDataFromToken(), []);

  const isArchiveView = useSelector((state) => state.task_overview.isArchiveView);


  // same UI — just helper is outside return so ESLint stops crying
  const seconds2hrmin = useCallback((ss) => {
    if (!ss) return ` `;
    const h = Math.floor(ss / 3600);
    const m = Math.floor((ss % 3600) / 60);

    return `${String(h).padStart(2, "0")} : ${String(m).padStart(2, "0")}`;
  }, []);

  const fetchTaskDetails = useCallback(async (assignBy, projectName) => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/empOverviewTaskDtlsIndAggView`,
        {
          params: { assignBy, projectName },
        }
      );
      setTaskDetails(response.data);
    } catch (error) {
      console.error("Error fetching task details:", error);
    }
  }, []);

  const fetchProjectTimeDetails = useCallback(
    async (projectName, userId, assignRole, startDate) => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_BASE_URL}/empOverviewIndAggPATimes`,
          {
            params: {
              projectName,
              userId,
              assignRole,
              startDate,
              sourcePage: "Employee",
            },
          }
        );

        const updated = {
          planned: {},
          actual: {},
          projectName: response.data.data[0]?.projectName || "",
        };

        response.data.data.forEach((row) => {
          updated.planned[row.taskDate] = row.planned || 0;
          updated.actual[row.taskDate] = row.actual || 0;
        });

        setProjectTimeDetails((prev) => ({
          ...prev,
          [project.projectId]: updated,
        }));
      } catch (error) {
        console.error("Error fetching employee time details:", error);
      }
    },
    [project.projectId]
  );

  useEffect(() => {
    if (!project.projectId || dates.length === 0) return;

    const assignBy = employee.id;
    const assignRole = employee.Type;
    const projectName = project.projectName;
    const startDate = dates[0]?.ymdDate;

    fetchTaskDetails(assignBy, projectName);
    fetchProjectTimeDetails(projectName, assignBy, assignRole, startDate);
  }, [
    project.projectId,
    project.projectName,
    dates,
    employee.id,
    employee.Type,
    fetchTaskDetails,
    fetchProjectTimeDetails,
  ]);

  const handleOpenAddTaskDialog = () => setAddTaskDialogOpen(true);
  const handleCloseAddTaskDialog = () => setAddTaskDialogOpen(false);

  const handleTaskSaved = () => {
    const assignBy = user.id;
    const assignRole = user.Type;
    const projectName = project.projectName;
    const startDate = dates[0]?.ymdDate;

    fetchProjectTimeDetails(projectName, assignBy, assignRole, startDate);
  };

  const getTaskStatusColor = (requiredTime, takenTime) => {
    if (requiredTime < takenTime) {
      return "bg-danger border border-danger";
    } else if (takenTime === 0) {
      return "bg-warning border border-warning";
    } else {
      return "bg-success border border-success";
    }
  };

  return (
    <div style={{ width: "100%" }}>
      {/* MAIN CARD */}
      <td
        style={{
          minWidth: `${columnWidths.taskDetailsWidth * 0.93}px`,
          padding: "0",
          border: "none",
        }}
      >
        <div className="card" style={{ overflow: "hidden" }}>
          <div
            className={`text-center ${getTaskStatusColor(
              project.requiredTime,
              project.takenTime
            )}`}
          >
            <div
              style={{ fontSize: "14px" }}
              className="m-0 font-weight-bold text-left text-light"
            >
              Total Task Assign: {taskDetails.tasks}
              <a
                className="show p-0"
                style={{ float: "right" }}
                title="Show/Hide Time"
              >
                <div
                  className="taskEye"
                  style={{ position: "absolute", right: "0.5rem" }}
                >
                  <FontAwesomeIcon
                    icon={localShowTimeDetails ? faEyeSlash : faEye}
                    className="eyeicon"
                    style={{ cursor: "pointer", color: "#1e7ee4" }}
                    onClick={handleToggleShowTimeComplete}
                  />
                </div>
              </a>
            </div>
          </div>

          <div className="card-body text-left p-1">
            {localShowTimeDetails && (
              <>
                <div title="Required">
                  R: {seconds2dayhrmin(taskDetails.required) || "00 : 00 : 00"}
                </div>
                <div title="Taken">
                  T: {seconds2dayhrmin(taskDetails.taken) || "00 : 00 : 00"}
                </div>
              </>
            )}
          </div>
        </div>
      </td>

      {/* P / A Labels */}
      <td
        style={{
          padding: "0",
          minWidth: `${columnWidths.taskDetailsWidth * 0.1}px`,
        }}
      >
        <div
          style={{
            verticalAlign: "middle",
            height: "auto",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            title="Planned Timings"
            style={{
              padding: "0.4rem 0.4rem",
              display: "block",
              backgroundColor: "gray",
              color: "white",
              fontSize: "13.44px",
              borderStyle: "none none none solid",
            }}
          >
            P
          </div>
          <div
            title="Actual Timings"
            style={{
              padding: "0.4rem 0.4rem",
              fontSize: "13.44px",
              borderStyle: "solid none none none",
              borderWidth: "thin",
            }}
          >
            A
          </div>
        </div>
      </td>

      {/* DATE ROWS */}
      {dates.map((date, i) => (
        <td
          key={i}
          style={{
            padding: "0",
            fontSize: "15px",
            width: `${columnWidths.dateWidth * 0.99}px`,
            overflow: "hidden",
          }}
        >
          {/* PLANNED */}
          <div
            title="Create New Task"
            style={{
              cursor: "pointer",
              paddingTop: "0.2rem",
              width: `${columnWidths.dateWidth * 0.99}px`,
              display: "block",
              backgroundColor: "gray",
              color: "white",
              border: "none",
              textAlign: "center",
              height: "2rem",
              verticalAlign: "middle",
            }}
            onClick={handleOpenAddTaskDialog}
          >
            {seconds2hrmin(
              projectTimeDetails[project.projectId]?.planned[date.ymdDate] || 0
            )}
          </div>

          {/* ACTUAL */}
          <div
            style={{
              paddingTop: "0.2rem",
              width: `${columnWidths.dateWidth * 0.99}px`,
              display: "block",
              borderStyle: "solid none none none",
              textAlign: "center",
              height: "2rem",
              verticalAlign: "middle",
              borderWidth: "thin",
            }}
            onClick={handleOpenAddTaskDialog}
          >
            {seconds2hrmin(
              projectTimeDetails[project.projectId]?.actual[date.ymdDate] || 0
            )}
          </div>
        </td>
      ))}


      {!isArchiveView && (
        <AddTaskModal
          projectName={project.projectName}
          open={addTaskDialogOpen}
          onClose={handleCloseAddTaskDialog}
          onSaveFetchProjects={fetchProjects}
          onTaskSaved={handleTaskSaved}
        />
      )}


    </div>
  );
}

export default AggregateTaskDetailsView;
