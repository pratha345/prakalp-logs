import { useEffect, useRef } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSquarePlus,
  faUsers,
  faGear,
  faDownload
} from '@fortawesome/free-solid-svg-icons';

const SettingsProfile = ({
  showMenuDropdown,
  userdata,
  handleOpenAddProjectDialog,
  handleOpenAddEmployeeModal,
  handleOpenAddTaskDialog,
  handleOpenAssignTaskDialog,
  handleOpenMultiAssignTaskDialog,
  handleOpenSettingsDialog,
  onOpenSettingsDialog,
  handleOpenLogsDownloadPopup,
  setShowMenuDropdown
}) => {
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      // Check if dropdown is open and if click is outside the dropdown
      if (
        showMenuDropdown &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setShowMenuDropdown(false);
      }
    };

    // Add event listener when dropdown is shown
    if (showMenuDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    // Cleanup event listener
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenuDropdown, setShowMenuDropdown]);

  const handleItemClick = (handler) => {
    return () => {
      handler();
      setShowMenuDropdown(false); // Close dropdown when any item is clicked
    };
  };

  return (
    <div
      ref={dropdownRef}
      className={`dropdown-navbar-content ${showMenuDropdown ? 'show' : ''}`}
      style={{ marginTop: '15px' }}
    >
      {/* Add Project Button - Admin & Team Leader */}
      {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <button
            className='dropdown-item d-flex align-items-center'
            onClick={handleItemClick(handleOpenAddProjectDialog)}
            title="Add Project"
          >
            <div className='mr-3'>
              <div className='icon-circle bg-primary'>
                <FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} />
              </div>
            </div>
            <div>Add Project</div>
          </button>
        </div>
      )}
      <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />

      {/* Manage Employee Button - Admin Only */}
      {userdata.Type === "Admin" && (
        <>
          <button
            className='dropdown-item d-flex align-items-center'
            onClick={handleItemClick(handleOpenAddEmployeeModal)}
            title="Manage Employee"
          >
            <div className='mr-3'>
              <div className='icon-circle bg-success'>
                <FontAwesomeIcon icon={faUsers} style={{ color: "white" }} />
              </div>
            </div>
            <div>
              Manage<br />Employee
            </div>
          </button>
          <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
        </>
      )}

      {/* Add Task Button */}
      <div>
        <button
          className='dropdown-item d-flex align-items-center'
          onClick={handleItemClick(handleOpenAddTaskDialog)}
          title="Add Task"
        >
          <div className='mr-3'>
            <div className='icon-circle bg-warning'>
              <FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} />
            </div>
          </div>
          <div>Add Task</div>
        </button>
      </div>
      <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />

      {/* Assign Task Button */}
      <div>
        <button
          className='dropdown-item d-flex align-items-center'
          onClick={handleItemClick(handleOpenAssignTaskDialog)}
          title="Assign Task"
        >
          <div className='mr-3'>
            <div className='icon-circle bg-warning'>
              <FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} />
            </div>
          </div>
          <div>Assign Task</div>
        </button>
      </div>
      <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />

      {/* Assign Many Tasks Button */}
      {/* <div>
        <button
          className='dropdown-item d-flex align-items-center'
          onClick={handleItemClick(handleOpenMultiAssignTaskDialog)}
          title="Assign Many Tasks"
        >
          <div className='mr-3'>
            <div className='icon-circle bg-warning'>
              <FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} />
            </div>
          </div>
          <div>
            Assign Many<br />Subtasks at Once
          </div>
        </button>
      </div> */}
      <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />

      {/* Settings Button */}
      <div onClick={handleItemClick(handleOpenSettingsDialog)}>
        <button
          className="dropdown-item d-flex align-items-center"
          onClick={onOpenSettingsDialog}
          title="Setting"
        >
          <div className="mr-3">
            <div className="icon-circle bg-secondary">
              <FontAwesomeIcon icon={faGear} style={{ color: "white" }} />
            </div>
          </div>
          <div>Setting</div>
        </button>
      </div>
      <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />

      {/* Download Logs Button - Admin & Team Leader */}
      {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
        <>
          <button
            className='dropdown-item d-flex align-items-center'
            onClick={handleItemClick(handleOpenLogsDownloadPopup)}
            title="Download Logs"
          >
            <div className='mr-3'>
              <div className='icon-circle bg-info'>
                <FontAwesomeIcon icon={faDownload} style={{ color: "white" }} />
              </div>
            </div>
            <div>Download Logs</div>
          </button>
          <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
        </>
      )}
    </div>
  );
};

export default SettingsProfile;