import React, { useEffect, useState } from 'react';
import { useLocation, Link, } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGear, faSquarePlus, faUser, faUsers, faBars, faCircleUser, faDiagramProject, faRightFromBracket, faHouse, faAngleRight, faAngleLeft, faDownload, faTimes } from '@fortawesome/free-solid-svg-icons';
import './Navbar.css';
import AddTaskModal from '../Navbar/Dropdown/Add Task/AddTask'
import AddNewProject from '../Navbar/Dropdown/Add Project/AddNewProject';
import AssignTaskDialog from '../Navbar/Dropdown/Assign Task/AssignTask';
import SettingsDialog from '../Navbar/Dropdown/Settings/SettingsDialog';
import AddEmployee from '../Navbar/Dropdown/Manage Employee/AddEmployee';
import LogoutPopup from '../../components/Navbar/Dropdown/Logout/LogoutPopup'
import LogsDownloadPopup from '../../components/Navbar/Dropdown/LogsDownload/LogsDownload';
import { getUserDataFromToken } from '../../utils/tokenUtils';
import { useDispatch } from 'react-redux';
import { openAddProjectModal } from '../../services/redux/AddEmployeeSlice';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFnsV3';
import { TextField } from '@mui/material';
import LiveHelpIcon from '@mui/icons-material/LiveHelp';
import Doc from '../../assets/Documentation/Prakalp.pdf';
import AssignMultipleTaskDialog from './Dropdown/AssignMultipleTaskDialog';
import SearchBar from './SearchBar/SearchBar';
import { Search } from '@mui/icons-material';
import NavbarProfile from './NavbarProfile';
import SettingsProfile from './SettingsProfile';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setIsArchiveView, setEmployeeTaskLastDate } from '../../services/redux/taskOverviewSlice';
import ArchiveModal from './ArchiveModal';
import axios from 'axios';
import TaskOverview from '../../pages/TaskOverview/TaskOverview';

function Navbar({ loading, setLoading, onDateChange, onTodayClick, startDate, onNextDayClick, onPreviousDayClick, dates, settingsDialogOpen, onOpenSettingsDialog, onSettingsClose, onSettingsApply, onSaveFetchProjects, onTaskSaved, searchData, setSearchProject }) {


  const navigate = useNavigate();
  const dispatch = useDispatch();



  const [showMenuDropdown, setShowMenuDropdown] = useState(false);
  const [openSearchBar, setOpenSearchBar] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [addProjectDialogOpen, setAddProjectDialogOpen] = useState(false);
  const [assignTaskDialogOpen, setAssignTaskDialogOpen] = useState(false);
  const [multiAssignTaskDialogOpen, setMultiAssignTaskDialogOpen] = useState(false);
  const [addTaskDialogOpen, setAddTaskDialogOpen] = useState(false);
  const [addEmployeeDialogOpen, setAddEmployeeDialogOpen] = useState(false);
  const [logoutPopupOpen, setLogoutPopupOpen] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [selectedDate, setSelectedDate] = useState(startDate);
  const [logsDownloadPopupOpen, setLogsDownloadPopupOpen] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [lastDateEmployeeArchiveProjectTask, setLastTaskDateEmployeeArchiveProjectTask] = useState(null);


  const isArchiveView = useSelector((state) => state.task_overview.isArchiveView);
  const salesOrderNumber = useSelector((state) => state.task_overview.selectedProjectSalesOrder);
  const archiveProjectName = useSelector((state) => state.task_overview.archiveProjectName);


  // Handle date change for the DatePicker
  const handleDateChange = (date) => {
    setSelectedDate(date);
    onDateChange(date);
  };
  const handleTodayClick = () => {
    const today = new Date();
    setSelectedDate(today);
    handleDateChange(today);
    onTodayClick();
  };


  // Sync selectedDate with startDate prop from parent
  useEffect(() => {
    setSelectedDate(startDate);
  }, [startDate]);

  useEffect(() => {
    if (!isArchiveView) {
      // Clear the data when leaving archive view
      dispatch(setEmployeeTaskLastDate(null));
      return;
    }

    const fetchArchiveProjectEmployeeLastTask = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_BASE_URL}/archiveProjectEmployeeLastTask`,
          {
            params: { salesOrderNumber, projectName: archiveProjectName },
          }
        );

        if (response.status === 200) {
          dispatch(setEmployeeTaskLastDate(
            response.data.results.last_created_at
          ));
        }
      } catch (error) {
        console.error("Error", error);
      }
    };

    fetchArchiveProjectEmployeeLastTask();
  }, [isArchiveView, salesOrderNumber, archiveProjectName]);

  const handleOpenAddEmployeeModal = () => {
    setShowMenuDropdown(false);
    dispatch(openAddProjectModal());

  }
  const location = useLocation();

  const handleOpenAddProjectDialog = () => {
    setShowMenuDropdown(!showMenuDropdown);
    setAddProjectDialogOpen(true);
  };
  const handleCloseAddProjectDialog = () => {
    setAddProjectDialogOpen(false);
  };

  const handleCloseAddEmployeeDialog = () => {
    setAddEmployeeDialogOpen();
  };

  const handleOpenAddTaskDialog = () => {
    setShowMenuDropdown(!showMenuDropdown);
    setAddTaskDialogOpen(true);
  };
  const handleCloseAddTaskDialog = () => {
    setAddTaskDialogOpen(false);
  };
  const handleOpenSettingsDialog = () => {
    setShowMenuDropdown(!showMenuDropdown);
  };
  const handleOpenAssignTaskDialog = () => {
    setShowMenuDropdown(!showMenuDropdown);
    setAssignTaskDialogOpen(true);
  };
  const handleCloseAssignTaskDialog = () => {
    setAssignTaskDialogOpen(false);
  };
  const handleOpenMultiAssignTaskDialog = () => {
    setShowMenuDropdown(!showMenuDropdown);
    setMultiAssignTaskDialogOpen(true);
  };
  const handleCloseMultiAssignTaskDialog = () => {
    setMultiAssignTaskDialogOpen(false);
  };
  const handleOpenArchiveModal = () => {
    setShowMenuDropdown(false);
    setArchiveModalOpen(true);
    navigate("/task");
  };
  const handleCloseArchiveModal = () => {
    setArchiveModalOpen(false);
  };

  const userdata = getUserDataFromToken();

  const handleMenuButtonClick = () => {
    setShowMenuDropdown(!showMenuDropdown);
    setShowProfileDropdown(false);
  };
  const handleProfileButtonClick = () => {
    setShowProfileDropdown(!showProfileDropdown);
    setShowMenuDropdown(false);
  };


  const handleOpenlogoutPopup = () => {
    setLogoutPopupOpen(true);
  };

  const handleCloselogoutPopup = () => {
    setLogoutPopupOpen(false);
  };

  const fetchTaskDetails = () => {
    // This function does nothing but prevents errors when passed as a prop
  };

  //Logs Download
  const handleOpenLogsDownloadPopup = () => {
    setLogsDownloadPopupOpen(true);
  };

  const handleCloseLogsDownloadPopup = () => {
    setLogsDownloadPopupOpen(false);
  };

  // New function for updating the date by 7 days
  const handleNext7DaysClick = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 7); // Increment by 7 days
    setSelectedDate(newDate);
    onDateChange(newDate); // Notify parent about the new date
  };

  const handlePrevious7DaysClick = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 7); // Decrement by 7 days
    setSelectedDate(newDate);
    onDateChange(newDate); // Notify parent about the new date
  };


  // New function for updating the date by 1 month
  const handleNextMonthClick = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + 1); // Increment by 1 month
    setSelectedDate(newDate);
    onDateChange(newDate); // Notify parent about the new date
  };

  const handlePreviousMonthClick = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() - 1); // Decrement by 1 month
    setSelectedDate(newDate);
    onDateChange(newDate); // Notify parent about the new date
  };
  // New function for updating the date by 1 one day
  const handleNextOneDayClick = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1); // Increment by 1 day
    setSelectedDate(newDate);
    onDateChange(newDate); // Notify parent about the new date
  };

  const handlePreviousOneDayClick = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1); // Decrement by 1 day
    setSelectedDate(newDate);
    onDateChange(newDate); // Notify parent about the new date
  };


  const handleTaskOverviewNavigate = () => {
    dispatch(setIsArchiveView(false));
    navigate("/task")
  }




  return (
    <div className="App">
      <div className='navbar_bg' style={{ backgroundColor: isArchiveView === true ? "black" : "#ff8f2ef7" }}>
        <div className='title'>
          <Link style={{ fontSize: '1.3rem', color: '#f8f9fc', textDecoration: 'none' }}>
            {location.pathname === "/project" ? "Overview - Project" : location.pathname === "/task" ? (isArchiveView ? "Overview - Task (Archive)" : "Overview - Task") : location.pathname === "/employeeOverview" ? "Overview - Employee" : "Prakalp"}
          </Link>

        </div>
        <button
          className="bento-toggle"
          onClick={() => setShowMobileMenu(prev => !prev)}
        >
          <FontAwesomeIcon
            icon={showMobileMenu ? faTimes : faBars}
            style={{ fontSize: '1.6rem', color: 'white' }}
          />
        </button>
        {
          location.pathname === "/employeeOverview" || location.pathname === "/project" ? undefined :

            (!isArchiveView && <SearchBar data={searchData} loading={loading} setLoading={setLoading} setSearchProject={setSearchProject} openSearchBar={openSearchBar} setOpenSearchBar={setOpenSearchBar} />)
        }

        {showMobileMenu && (
          <div className="mobile-menu">
            {/* Add the navigation buttons */}
            <div className="date-navigation-buttons" style={{ display: 'flex', alignItems: 'center' }}>
              {/* triple-arrow Previous Day */}
              <button
                className="nav-btn prev-month"
                onClick={handlePreviousMonthClick}
                title="Previous Month"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'black',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  marginRight: '0.3rem',
                }}
              >
                <FontAwesomeIcon icon={faAngleLeft} />
                <FontAwesomeIcon icon={faAngleLeft} />
                <FontAwesomeIcon icon={faAngleLeft} />
              </button>

              {/* Double-arrow Previous Month */}
              <button
                className="nav-btn prev-1-days"
                onClick={handlePrevious7DaysClick}
                title="Previous 7 Days"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'black',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  marginRight: '0.3rem',
                }}
              >
                <FontAwesomeIcon icon={faAngleLeft} />
                <FontAwesomeIcon icon={faAngleLeft} />
              </button>

              {/* Single-arrow Previous Week */}
              <button
                className="nav-btn prev-7-days"
                onClick={handlePreviousOneDayClick}
                title="Previous 1 Days"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'black',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                }}
              >
                <FontAwesomeIcon icon={faAngleLeft} />
                {new Date(selectedDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
              </button>

              <samp style={{
                background: 'transparent',
                border: 'none',
                color: 'black',
                fontSize: '0.7rem',
                cursor: 'pointer',
                marginLeft: '0.1rem',
              }}>-</samp>

              {/* Single-arrow Next Week */}
              <button
                className="nav-btn next-1-days"
                onClick={handleNextOneDayClick}
                title="Next 1 Days"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'black',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  marginLeft: '0.1rem',
                }}
              >
                {new Date(new Date(selectedDate).setDate(selectedDate.getDate() + 7)).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
                <FontAwesomeIcon icon={faAngleRight} />
              </button>
              {/* Double-arrow Next Month */}
              <button
                className="nav-btn next-7-days"
                onClick={handleNext7DaysClick}
                title="Next 7 Days"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'black',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  marginLeft: '0.3rem',
                }}
              >
                <FontAwesomeIcon icon={faAngleRight} />
                <FontAwesomeIcon icon={faAngleRight} />
              </button>
              {/* Triple-arrow Next Month */}
              <button
                className="nav-btn next-month"
                onClick={handleNextMonthClick}
                title="Next Month"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'black',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                  marginLeft: '0.3rem',
                }}
              >
                <FontAwesomeIcon icon={faAngleRight} />
                <FontAwesomeIcon icon={faAngleRight} />
                <FontAwesomeIcon icon={faAngleRight} />
              </button>
            </div>

            <li className="today-nav-item dropdown no-arrow mx-1 p-0">
              <Link title='Go to' onClick={handleTodayClick} className="nav-link th1 py-1" style={{ paddingRight: '10px', cursor: 'pointer', fontFamily: 'Nunito', textAlign: 'center', color: 'black' }}>Go to Today</Link>
            </li>
            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <DatePicker
                value={selectedDate}
                onChange={handleDateChange}
                format='dd-MM-yyyy'

                slotProps={{ textField: { size: 'medium' } }}
                sx={{
                  "& .MuiInputBase-input": {
                    height: "2px",
                    width: "5.7rem",
                    color: "black",
                    textAlign: "center",
                  },
                  "& .MuiSvgIcon-root": {
                    color: "black"
                  }
                }}
                renderInput={(params) => <TextField {...params} />}
              />
            </LocalizationProvider>
            {location.pathname === "/task" ? (
              <div className="navbar_icon">
                {

                  isArchiveView === false && (
                    <>
                      <Link title='Employee Overview' to="/employeeOverview"><FontAwesomeIcon icon={faUsers} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>
                      <Link title='Project Overview' to="/project"><FontAwesomeIcon icon={faDiagramProject} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>

                    </>

                  )

                }
              </div>
            ) : location.pathname === "/employeeOverview" ? (

              <div className="navbar_icon">
                <Link title='Project Overview' to="/project"><FontAwesomeIcon icon={faDiagramProject} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>
                <Link title='Task Overview' to="/task"><FontAwesomeIcon icon={faHouse} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>
              </div>


            ) : location.pathname === "/project" ? (
              <div className="navbar_icon">
                <Link title='Employee Overview' to='/employeeOverview'><FontAwesomeIcon icon={faUsers} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>
                <Link title='Task Overview' to='/task'><FontAwesomeIcon icon={faHouse} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>
              </div>
            ) : <div className="placeholder-class"></div>}
            <div className='dropdown'>
              <div className={`mob-dropdown-navbar-content`}>
                {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <button className='dropdown-item d-flex align-items-center' onClick={handleOpenAddProjectDialog} title="Add Project">
                      <div className='mr-3'>
                        <div className='icon-circle bg-primary'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div>
                      </div>
                      <div className='mob-hamburger-menu-btn'>Add Project</div>
                    </button>
                  </div>
                )}
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                {userdata.Type === "Admin" && (
                  <>
                    <button className='dropdown-item d-flex align-items-center' onClick={handleOpenAddEmployeeModal} title="Manage Employee">
                      <div className='mr-3'><div className='icon-circle bg-success'><FontAwesomeIcon icon={faUsers} style={{ color: "white" }} /></div></div>
                      <div className='mob-hamburger-menu-btn'>Manage<br />Employee</div>
                    </button>
                    <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                  </>
                )}
                <div className='mob-ham-dropdown-btn'><button className='dropdown-item d-flex align-items-center' onClick={handleOpenAddTaskDialog} title="Add Task">
                  <div className='mr-3'><div className='icon-circle bg-warning'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div></div><div className='mob-hamburger-menu-btn'>Add Task</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                <div><button className='dropdown-item d-flex align-items-center' onClick={handleOpenAssignTaskDialog} title="Assign Task">
                  <div className='mr-3'><div className='icon-circle bg-warning'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div></div><div className='mob-hamburger-menu-btn'>Assign Task</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                <div><button className='dropdown-item d-flex align-items-center' onClick={handleOpenMultiAssignTaskDialog} title="Assign Many Tasks">
                  <div><div className='icon-circle bg-warning'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div></div><div className='mob-hamburger-menu-btn'>Assign Many Subtasks at Once</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                <div onClick={handleOpenSettingsDialog}><button className="dropdown-item d-flex align-items-center" onClick={onOpenSettingsDialog} title="Setting">
                  <div className="mr-3"><div className="icon-circle bg-secondary"><FontAwesomeIcon icon={faGear} style={{ color: "white" }} /></div></div><div className='mob-hamburger-menu-btn'>Setting</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
                  <>
                    <button className='dropdown-item d-flex align-items-center' onClick={handleOpenLogsDownloadPopup} title="Download Logs">
                      <div className='mr-3'><div className='icon-circle bg-info'><FontAwesomeIcon icon={faDownload} style={{ color: "white" }} /></div></div>
                      <div className='mob-hamburger-menu-btn'>Download Logs</div>
                    </button>
                    <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                  </>
                )}
              </div>
              <AddEmployee openDialog={addEmployeeDialogOpen} handleClose={handleCloseAddEmployeeDialog} />
              <SettingsDialog open={settingsDialogOpen} onClose={onSettingsClose} onApply={onSettingsApply} onSaveFetchProjects={onSaveFetchProjects} />
              <AssignTaskDialog open={assignTaskDialogOpen} onClose={handleCloseAssignTaskDialog} onSaveFetchProjects={onSaveFetchProjects} fetchTaskDetails={fetchTaskDetails} />
              <AssignMultipleTaskDialog open={multiAssignTaskDialogOpen} onClose={handleCloseMultiAssignTaskDialog} onSaveFetchProjects={onSaveFetchProjects} />
              <AddNewProject open={addProjectDialogOpen} onClose={handleCloseAddProjectDialog} onSaveFetchProjects={onSaveFetchProjects} />

              {!isArchiveView && (
                <AddTaskModal open={addTaskDialogOpen} onClose={handleCloseAddTaskDialog} onSaveFetchProjects={onSaveFetchProjects} onTaskSaved={onTaskSaved} />
              )}
              <LogsDownloadPopup open={logsDownloadPopupOpen} handleClose={handleCloseLogsDownloadPopup} />
            </div>
            <div className='dropdown'>
              <div className={`mob-dropdown-profile-content}`}>
                <div>
                  <div title='Profile Page'><button style={{ backgroundColor: 'transparent', border: 'none', padding: '0.6rem 0' }}><Link to="/profile" style={{ textDecoration: 'none', color: 'black' }}><FontAwesomeIcon icon={faUser} color='blue' />&emsp; Profile</Link></button></div>
                  <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                  <div title='Logout Dialog' onClick={handleOpenlogoutPopup}><button style={{ backgroundColor: 'transparent', border: 'none', color: 'black', padding: '0.7rem 0' }}> <FontAwesomeIcon icon={faRightFromBracket} color='red' />&emsp; LogOut</button></div>
                  <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                  <div style={{ padding: '0.7rem 0' }}>
                    <a href={Doc} target='blank' style={{ color: 'black', textDecoration: 'none' }}>
                      <LiveHelpIcon sx={{ color: 'black', fontSize: 27, marginRight: 2 }} />
                      Help
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className='navbar-container'>

          {/* Add the navigation buttons */}
          <div className="date-navigation-buttons" style={{ display: 'flex', alignItems: 'center', marginLeft: '1rem' }}>
            {/* triple-arrow Previous Day */}
            <button
              className="nav-btn prev-month"
              onClick={handlePreviousMonthClick}
              title="Previous Month"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                fontSize: '1rem',
                cursor: 'pointer',
                marginRight: '0.3rem',
              }}
            >
              <FontAwesomeIcon icon={faAngleLeft} />
              <FontAwesomeIcon icon={faAngleLeft} />
              <FontAwesomeIcon icon={faAngleLeft} />
            </button>

            {/* Double-arrow Previous Month */}
            <button
              className="nav-btn prev-1-days"
              onClick={handlePrevious7DaysClick}
              title="Previous 7 Days"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                fontSize: '1rem',
                cursor: 'pointer',
                marginRight: '0.3rem',
              }}
            >
              <FontAwesomeIcon icon={faAngleLeft} />
              <FontAwesomeIcon icon={faAngleLeft} />
            </button>

            {/* Single-arrow Previous Week */}
            <button
              className="nav-btn prev-7-days"
              onClick={handlePreviousOneDayClick}
              title="Previous 1 Days"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                fontSize: '1rem',
                cursor: 'pointer',
              }}
            >
              <FontAwesomeIcon icon={faAngleLeft} />
              {new Date(selectedDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
            </button>

            <samp style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              fontSize: '1.2rem',
              cursor: 'pointer',
              marginLeft: '0.1rem',
            }}>-</samp>

            {/* Single-arrow Next Week */}
            <button
              className="nav-btn next-1-days"
              onClick={handleNextOneDayClick}
              title="Next 1 Days"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                fontSize: '1rem',
                cursor: 'pointer',
                marginLeft: '0.1rem',
              }}
            >
              {new Date(new Date(selectedDate).setDate(selectedDate.getDate() + 7)).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}
              <FontAwesomeIcon icon={faAngleRight} />
            </button>
            {/* Double-arrow Next Month */}
            <button
              className="nav-btn next-7-days"
              onClick={handleNext7DaysClick}
              title="Next 7 Days"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                fontSize: '1rem',
                cursor: 'pointer',
                marginLeft: '0.3rem',
              }}
            >
              <FontAwesomeIcon icon={faAngleRight} />
              <FontAwesomeIcon icon={faAngleRight} />
            </button>
            {/* Triple-arrow Next Month */}
            <button
              className="nav-btn next-month"
              onClick={handleNextMonthClick}
              title="Next Month"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'white',
                fontSize: '1rem',
                cursor: 'pointer',
                marginLeft: '0.3rem',
              }}
            >
              <FontAwesomeIcon icon={faAngleRight} />
              <FontAwesomeIcon icon={faAngleRight} />
              <FontAwesomeIcon icon={faAngleRight} />
            </button>
          </div>

          <li className="today-nav-item dropdown no-arrow mx-1 p-0">
            <Link title='Go to' onClick={handleTodayClick} className="nav-link th1 py-1" style={{ paddingRight: '10px', cursor: 'pointer', fontFamily: 'Nunito', color: 'white' }}>Today</Link>
          </li>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              value={selectedDate}
              onChange={handleDateChange}
              format='dd-MM-yyyy'

              slotProps={{ textField: { size: 'small' } }}
              sx={{
                "& .MuiInputBase-input": {
                  height: "2px",
                  width: "5.7rem",
                  color: "white",
                },
                "& .MuiSvgIcon-root": {
                  color: "white"
                }
              }}
              renderInput={(params) => <TextField {...params} />}
            />
          </LocalizationProvider>

          {
            isArchiveView ? (
              <div className='navbar_icon'>
                <Link title='Task Overview' onClick={handleTaskOverviewNavigate}><FontAwesomeIcon icon={faHouse} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
              </div>

            ) : (

              location.pathname === "/task" ? (
                <div className="navbar_icon">
                  <Link title='Employee Overview' to="/employeeOverview"><FontAwesomeIcon icon={faUsers} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
                  <Link title='Project Overview' to="/project"><FontAwesomeIcon icon={faDiagramProject} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
                </div>
              ) : location.pathname === "/employeeOverview" ? (
                <div className="navbar_icon">
                  <Link title='Project Overview' to="/project"><FontAwesomeIcon icon={faDiagramProject} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
                  <Link title='Task Overview' to="/task" onClick={handleTaskOverviewNavigate}><FontAwesomeIcon icon={faHouse} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
                </div>
              ) : location.pathname === "/project" ? (
                <div className="navbar_icon">
                  <Link title='Employee Overview' to='/employeeOverview'><FontAwesomeIcon icon={faUsers} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
                  <Link title='Task Overview' to='/task'><FontAwesomeIcon icon={faHouse} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
                </div>
              ) : <div className="placeholder-class"></div>

            )
          }

          <div className='dropdown'>
            <button title='Setting Menu' className='home_bg' onClick={() => handleMenuButtonClick('menu')}>
              <FontAwesomeIcon icon={faBars} style={{ fontSize: '1.6rem' }} color='white' />
            </button>
            {showMenuDropdown && (
              <SettingsProfile
                showMenuDropdown={showMenuDropdown}
                setShowMenuDropdown={setShowMenuDropdown}
                userdata={userdata}
                handleOpenAddProjectDialog={handleOpenAddProjectDialog}
                handleOpenAddEmployeeModal={handleOpenAddEmployeeModal}
                handleOpenAddTaskDialog={handleOpenAddTaskDialog}
                handleOpenAssignTaskDialog={handleOpenAssignTaskDialog}
                handleOpenMultiAssignTaskDialog={handleOpenMultiAssignTaskDialog}
                handleOpenSettingsDialog={handleOpenSettingsDialog}
                onOpenSettingsDialog={onOpenSettingsDialog}
                handleOpenLogsDownloadPopup={handleOpenLogsDownloadPopup}
                handleOpenArchiveModal={handleOpenArchiveModal}
              />
            )}
            <AddEmployee openDialog={addEmployeeDialogOpen} handleClose={handleCloseAddEmployeeDialog} />
            <SettingsDialog open={settingsDialogOpen} onClose={onSettingsClose} onApply={onSettingsApply} onSaveFetchProjects={onSaveFetchProjects} />
            {/* <AssignTaskDialog open={assignTaskDialogOpen} onClose={handleCloseAssignTaskDialog} onSaveFetchProjects={onSaveFetchProjects} fetchTaskDetails={fetchTaskDetails} /> */}
            <AssignMultipleTaskDialog open={assignTaskDialogOpen} onClose={handleCloseAssignTaskDialog} onSaveFetchProjects={onSaveFetchProjects} />
            <AddNewProject open={addProjectDialogOpen} onClose={handleCloseAddProjectDialog} onSaveFetchProjects={onSaveFetchProjects} />
            {!isArchiveView && (
              <AddTaskModal open={addTaskDialogOpen} onClose={handleCloseAddTaskDialog} onSaveFetchProjects={onSaveFetchProjects} onTaskSaved={onTaskSaved} />
            )}
            <LogsDownloadPopup open={logsDownloadPopupOpen} handleClose={handleCloseLogsDownloadPopup} />
            <ArchiveModal open={archiveModalOpen} onClose={handleCloseArchiveModal} />
          </div>
          <div className='dropdown'>
            <button title='Profile Menu' className='home_bg' onClick={() => handleProfileButtonClick('profile')}>
              <FontAwesomeIcon icon={faCircleUser} size='2x' color='white' />
              {showProfileDropdown && (
                <NavbarProfile showProfileDropdown={showProfileDropdown} setShowProfileDropdown={setShowProfileDropdown} handleOpenlogoutPopup={handleOpenlogoutPopup} />
              )}
            </button>
          </div>
          {/* <LiveHelpIcon sx={{ color: 'white', fontSize: 37 ,marginLeft:1 }} /> */}
          <a href={Doc} title='Help' target='blank'>
            <LiveHelpIcon sx={{ color: 'white', fontSize: 37, marginLeft: 1 }} />
          </a>
        </div>
      </div>
      {logoutPopupOpen && <LogoutPopup open={logoutPopupOpen} handleClose={handleCloselogoutPopup} />}

 
    </div>
  );
}
export default Navbar; 