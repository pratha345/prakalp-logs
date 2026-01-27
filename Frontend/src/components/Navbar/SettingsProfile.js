import React, { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSquarePlus,
  faUsers,
  faGear,
  faDownload,
  faBoxArchive,
  faTasksAlt,
} from "@fortawesome/free-solid-svg-icons";
import { useSelector, useDispatch } from "react-redux";
import { setIsArchiveView } from "../../services/redux/taskOverviewSlice";
import { useNavigate } from "react-router-dom";
import ArchiveModal from "./ArchiveModal";
import { setIsAdmin } from "../../services/redux/taskOverviewSlice";

const SettingsProfile = ({
  showMenuDropdown,
  userdata,
  handleOpenAddProjectDialog,
  handleOpenAddEmployeeModal,
  handleOpenAddTaskDialog,
  handleOpenAssignTaskDialog,
  handleOpenSettingsDialog,
  onOpenSettingsDialog,
  handleOpenLogsDownloadPopup,
  setShowMenuDropdown,
  handleOpenArchiveModal,
}) => {
  const dropdownRef = useRef(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isAdmin = useSelector((state) => state.task_overview.isAdmin);

  const isArchiveView = useSelector(
    (state) => state.task_overview.isArchiveView
  );

  /* ---------------- Close dropdown on outside click ---------------- */
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        showMenuDropdown &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setShowMenuDropdown(false);
      }
    };

    if (showMenuDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showMenuDropdown, setShowMenuDropdown]);

  /* ---------------- Handlers ---------------- */

  const handleItemClick = (handler) => {
    return () => {
      handler();
      setShowMenuDropdown(false);
    };
  };

  const handleTaskOverviewSection = () => {
    dispatch(setIsArchiveView(false));
    navigate("/task");
    setShowMenuDropdown(false);
  };

  /* ---------------- JSX ---------------- */
  return (
    <>
      <div
        ref={dropdownRef}
        className={`dropdown-navbar-content ${showMenuDropdown ? "show" : ""}`}
        style={{ marginTop: "15px" }}
      >
        {/* Add Project */}
        {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
          <>
            <button
              className="dropdown-item d-flex align-items-center"
              onClick={handleItemClick(handleOpenAddProjectDialog)}
            >
              <div className="mr-3">
                <div className="icon-circle bg-primary">
                  <FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} />
                </div>
              </div>
              <div>Add Project</div>
            </button>
            <hr />
          </>
        )}

        {/* Manage Employee */}
        {userdata.Type === "Admin" && (
          <>
            <button
              className="dropdown-item d-flex align-items-center"
              onClick={handleItemClick(handleOpenAddEmployeeModal)}
            >
              <div className="mr-3">
                <div className="icon-circle bg-success">
                  <FontAwesomeIcon icon={faUsers} style={{ color: "white" }} />
                </div>
              </div>
              <div>Manage Employee</div>
            </button>
            <hr />
          </>
        )}

        {/* Add Task */}

        {!isArchiveView && (
          <>
            <button
              className="dropdown-item d-flex align-items-center"
              onClick={handleItemClick(handleOpenAddTaskDialog)}
            >
              <div className="mr-3">
                <div className="icon-circle bg-warning">
                  <FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} />
                </div>
              </div>
              <div>Add Task</div>
            </button>
            <hr />


            {/* Assign Task */}


            <button
              className="dropdown-item d-flex align-items-center"
              onClick={handleItemClick(handleOpenAssignTaskDialog)}
            >
              <div className="mr-3">
                <div className="icon-circle bg-warning">
                  <FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} />
                </div>
              </div>
              <div>Assign Task</div>
            </button>
            <hr />
          </>
        )}



        {/* Task Overview */}
        <button
          className="dropdown-item d-flex align-items-center"
          onClick={handleTaskOverviewSection}
        >
          <div className="mr-3">
            <div className="icon-circle bg-warning">
              <FontAwesomeIcon icon={faTasksAlt} style={{ color: "white" }} />
            </div>
          </div>
          <div>Task Overview</div>
        </button>
        <hr />

        {/* Archive Projects */}


        {
          isAdmin && (
            <>
              <button
                className="dropdown-item d-flex align-items-center"
                onClick={handleOpenArchiveModal}
              >
                <div className="mr-3">
                  <div className="icon-circle bg-danger">
                    <FontAwesomeIcon icon={faBoxArchive} style={{ color: "white" }} />
                  </div>
                </div>
                <div>Archive Projects</div>
              </button>
              <hr />
            </>

          )
        }



        {/* Settings */}
        <button
          className="dropdown-item d-flex align-items-center"
          onClick={handleItemClick(handleOpenSettingsDialog)}
        >
          <div className="mr-3">
            <div className="icon-circle bg-secondary">
              <FontAwesomeIcon icon={faGear} style={{ color: "white" }} />
            </div>
          </div>
          <div>Setting</div>
        </button>
        <hr />

        {/* Download Logs */}
        {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
          <>
            <button
              className="dropdown-item d-flex align-items-center"
              onClick={handleItemClick(handleOpenLogsDownloadPopup)}
            >
              <div className="mr-3">
                <div className="icon-circle bg-info">
                  <FontAwesomeIcon icon={faDownload} style={{ color: "white" }} />
                </div>
              </div>
              <div>Download Logs</div>
            </button>
            <hr />
          </>
        )}
      </div>
    </>
  );
};

export default SettingsProfile;
