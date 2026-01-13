import React, { useState } from 'react';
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


function Navbar({ onDateChange, onTodayClick, startDate, onNextDayClick, onPreviousDayClick, dates, settingsDialogOpen, onOpenSettingsDialog, onSettingsClose, onSettingsApply, onSaveFetchProjects, onTaskSaved, searchData, setSearchProject }) {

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

  // Handle date change for the DatePicker
  const handleDateChange = (date) => {
    setSelectedDate(date);
    onDateChange(date);
  };
  const handleTodayClick = () => {
    const today = new Date();  // or receive `today` as a prop if it's calculated in the parent
    setSelectedDate(today);    // Update local `selectedDate` state for DatePicker
    handleDateChange(today);    // Trigger onDateChange for parent component
    onTodayClick();             // Call parent `onTodayClick` if needed for additional logic
  };
  const projectList = [
    {
      projectSalesOrder: "ORD-001",
      projectName: "Website Redesign",
      status: "In Progress"
    },
    {
      projectSalesOrder: "ORD-002",
      projectName: "Mobile App Development",
      status: "Completed"
    },
    {
      projectSalesOrder: "ORD-003",
      projectName: "E-commerce Platform",
      status: "Planning"
    },
    {
      projectSalesOrder: "ORD-004",
      projectName: "CRM System Implementation",
      status: "In Progress"
    },
    {
      projectSalesOrder: "ORD-005",
      projectName: "Data Analytics Dashboard",
      status: "Completed"
    },
    {
      projectSalesOrder: "ORD-006",
      projectName: "Cloud Migration Project",
      status: "Planning"
    },
    {
      projectSalesOrder: "ORD-007",
      projectName: "API Integration Service",
      status: "In Progress"
    },
    {
      projectSalesOrder: "ORD-008",
      projectName: "Security Audit",
      status: "Completed"
    },
    {
      projectSalesOrder: "ORD-009",
      projectName: "UI/UX Design System",
      status: "Planning"
    },
    {
      projectSalesOrder: "ORD-010",
      projectName: "DevOps Pipeline Setup",
      status: "In Progress"
    }
  ];


  const dispatch = useDispatch();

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


  return (
    <div className="App">
      <div className='navbar_bg'>
        <div className='title'>
          <Link style={{ fontSize: '1.3rem', color: '#f8f9fc', textDecoration: 'none' }}>
            {location.pathname === "/project" ? "Overview - Project" : location.pathname === "/task" ? "Overview - Task" : location.pathname === "/employeeOverview" ? "Overview - Employee" : "Prakalp"}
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
          location.pathname === "/employeeOverview" ? undefined :
            <SearchBar data={searchData} setSearchProject={setSearchProject} openSearchBar = {openSearchBar} setOpenSearchBar={setOpenSearchBar} />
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
                <Link title='Employee Overview' to="/employeeOverview"><FontAwesomeIcon icon={faUsers} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>
                <Link title='Project Overview' to="/project"><FontAwesomeIcon icon={faDiagramProject} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='black' /></Link>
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
              <AddTaskModal open={addTaskDialogOpen} onClose={handleCloseAddTaskDialog} onSaveFetchProjects={onSaveFetchProjects} onTaskSaved={onTaskSaved} />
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
          {location.pathname === "/task" ? (
            <div className="navbar_icon">
              <Link title='Employee Overview' to="/employeeOverview"><FontAwesomeIcon icon={faUsers} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
              <Link title='Project Overview' to="/project"><FontAwesomeIcon icon={faDiagramProject} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
            </div>
          ) : location.pathname === "/employeeOverview" ? (
            <div className="navbar_icon">
              <Link title='Project Overview' to="/project"><FontAwesomeIcon icon={faDiagramProject} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
              <Link title='Task Overview' to="/task"><FontAwesomeIcon icon={faHouse} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
            </div>
          ) : location.pathname === "/project" ? (
            <div className="navbar_icon">
              <Link title='Employee Overview' to='/employeeOverview'><FontAwesomeIcon icon={faUsers} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
              <Link title='Task Overview' to='/task'><FontAwesomeIcon icon={faHouse} style={{ fontSize: '1.6rem', paddingLeft: '1rem' }} color='white' /></Link>
            </div>
          ) : <div className="placeholder-class"></div>}
          <div className='dropdown'>
            <button title='Setting Menu' className='home_bg' onClick={() => handleMenuButtonClick('menu')}>
              <FontAwesomeIcon icon={faBars} style={{ fontSize: '1.6rem' }} color='white' />
            </button>
            {showMenuDropdown && (
              <div className={`dropdown-navbar-content ${showMenuDropdown ? 'show' : ''}`} style={{ marginTop: '15px' }}>
                {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <button className='dropdown-item d-flex align-items-center' onClick={handleOpenAddProjectDialog} title="Add Project">
                      <div className='mr-3'>
                        <div className='icon-circle bg-primary'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div>
                      </div>
                      <div>Add Project</div>
                    </button>
                  </div>
                )}
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                {userdata.Type === "Admin" && (
                  <>
                    <button className='dropdown-item d-flex align-items-center' onClick={handleOpenAddEmployeeModal} title="Manage Employee">
                      <div className='mr-3'><div className='icon-circle bg-success'><FontAwesomeIcon icon={faUsers} style={{ color: "white" }} /></div></div>
                      <div>Manage<br />Employee</div>
                    </button>
                    <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                  </>
                )}
                <div><button className='dropdown-item d-flex align-items-center' onClick={handleOpenAddTaskDialog} title="Add Task">
                  <div className='mr-3'><div className='icon-circle bg-warning'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div></div><div>Add Task</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                <div><button className='dropdown-item d-flex align-items-center' onClick={handleOpenAssignTaskDialog} title="Assign Task">
                  <div className='mr-3'><div className='icon-circle bg-warning'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div></div><div>Assign Task</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                <div><button className='dropdown-item d-flex align-items-center' onClick={handleOpenMultiAssignTaskDialog} title="Assign Many Tasks">
                  <div className='mr-3'><div className='icon-circle bg-warning'><FontAwesomeIcon icon={faSquarePlus} style={{ color: "white" }} /></div></div><div>Assign Many<br></br>Subtasks at Once</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                <div onClick={handleOpenSettingsDialog}><button className="dropdown-item d-flex align-items-center" onClick={onOpenSettingsDialog} title="Setting">
                  <div className="mr-3"><div className="icon-circle bg-secondary"><FontAwesomeIcon icon={faGear} style={{ color: "white" }} /></div></div><div>Setting</div></button></div>
                <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                {(userdata.Type === "Admin" || userdata.Type === "Team Leader") && (
                  <>
                    <button className='dropdown-item d-flex align-items-center' onClick={handleOpenLogsDownloadPopup} title="Download Logs">
                      <div className='mr-3'><div className='icon-circle bg-info'><FontAwesomeIcon icon={faDownload} style={{ color: "white" }} /></div></div>
                      <div>Download Logs</div>
                    </button>
                    <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                  </>
                )}
              </div>
            )}
            <AddEmployee openDialog={addEmployeeDialogOpen} handleClose={handleCloseAddEmployeeDialog} />
            <SettingsDialog open={settingsDialogOpen} onClose={onSettingsClose} onApply={onSettingsApply} onSaveFetchProjects={onSaveFetchProjects} />
            <AssignTaskDialog open={assignTaskDialogOpen} onClose={handleCloseAssignTaskDialog} onSaveFetchProjects={onSaveFetchProjects} fetchTaskDetails={fetchTaskDetails} />
            <AssignMultipleTaskDialog open={multiAssignTaskDialogOpen} onClose={handleCloseMultiAssignTaskDialog} onSaveFetchProjects={onSaveFetchProjects} />
            <AddNewProject open={addProjectDialogOpen} onClose={handleCloseAddProjectDialog} onSaveFetchProjects={onSaveFetchProjects} />
            <AddTaskModal open={addTaskDialogOpen} onClose={handleCloseAddTaskDialog} onSaveFetchProjects={onSaveFetchProjects} onTaskSaved={onTaskSaved} />
            <LogsDownloadPopup open={logsDownloadPopupOpen} handleClose={handleCloseLogsDownloadPopup} />
          </div>
          <div className='dropdown'>
            <button title='Profile Menu' className='home_bg' onClick={() => handleProfileButtonClick('profile')}>
              <FontAwesomeIcon icon={faCircleUser} size='2x' color='white' />
              {showProfileDropdown && (
                <div className={`dropdown-profile-content ${showProfileDropdown ? 'show' : ''}`} style={{ marginTop: '15px' }}>
                  <div>
                    <div title='Profile Page'><button><Link to="/profile" style={{ textDecoration: 'none', color: 'black' }}><FontAwesomeIcon icon={faUser} color='blue' />&emsp; Profile</Link></button></div>
                    <hr style={{ margin: '0', color: '#e5e8e8', backgroundColor: '#e5e8e8' }} />
                    <div title='Logout Dialog' onClick={handleOpenlogoutPopup}><button><FontAwesomeIcon icon={faRightFromBracket} color='red' />&emsp; LogOut</button></div>
                  </div>
                </div>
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