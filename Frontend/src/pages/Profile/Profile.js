import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Chip, Button, IconButton, Tooltip, Modal, Box, Typography } from "@mui/material";
import {
  faHouse,
  faCircleUser,
  faUser,
  faRightFromBracket,
  faEye,
  faEyeSlash,
  faEdit,
  faSave,
  faTimes,
  faPlus,
  faTrash,
  faXmark
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate, Link } from "react-router-dom";
import Footer from "../../components/Footer";
import "./Profile.css";
import axios from "axios";
import { decryptToken, getUserDataFromToken, generateToken } from "../../utils/tokenUtils";
import { toast } from "react-toastify";
import { Buffer } from "buffer";
import LogoutPopup from "../../components/Navbar/Dropdown/Logout/LogoutPopup";
import AdminManagementModal from "./AdminManagementModal";

const Profile = () => {
  const [activeButton, setActiveButton] = useState(null);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [location, setLocation] = useState("");
  const [emailuse, setEmailuse] = useState(null);
  const [initialData, setInitialData] = useState({});
  const [logoutPopupOpen, setLogoutPopupOpen] = useState(false);
  const [office, setOffice] = useState("");
  const [rolesPresent, setRolesPresent] = useState([]);
  const [type, setType] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [roles, setRoles] = useState([]);

  // Admin management states
  const [allOffices, setAllOffices] = useState([]);
  const [allLocations, setAllLocations] = useState([]);
  const [allRoles, setAllRoles] = useState([]);
  const [newOffice, setNewOffice] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [newRole, setNewRole] = useState("");
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [sortedEmployees, setSortedEmployees] = useState([]);
  const userData = getUserDataFromToken();

  const [offices, setOffices] = useState([]);
  const [locations, setLocations] = useState([]);

  const chipColors = [
    "#F2F2F2",
    "#E0E7FF",
    "#DCFCE7",
    "#FEF3C7",
    "#FDE2E4",
  ];

  useEffect(() => {
    // Check if user is Admin
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const decodedData = decryptToken(token);
        console.log("decodedData", decodedData);

        if (decodedData && decodedData.Type === "Admin") {
          setIsAdmin(true);
        }
      } catch (error) {
        console.error("Error decoding token:", error);
      }
    }

    // Load user roles from localStorage
    const userRolesLocalStorage = JSON.parse(localStorage.getItem("rolesPresent")) || [];
    setRolesPresent(userRolesLocalStorage);

    // Load initial profile data
    loadProfileData();

    // Load admin data if user is admin
    if (isAdmin) {
      loadAdminData();
    }
  }, []);

  useEffect(() => {
    const fetchOfficesLocation = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_BASE_URL}/offices`
        );

        setLocations(response.data.data.names);
        setOffices(response.data.data.nicknames);
      } catch (error) {
        console.error(error);
      }
    };

    fetchOfficesLocation();
  }, []);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_BASE_URL}/roles`
        );

        setRoles(response.data.data);
      } catch (error) {
        console.error(error);
      }
    };

    fetchRoles();
  }, []);

  useEffect(() => {
    const fetchEmployeesResponse = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_BASE_URL}/profile/employees`
        );

        if (response.status === 200) {
          const formattedEmployees = response.data.results.map(emp => ({
            id: emp.id || emp.Id || emp.UserID || Math.random().toString(36).substr(2, 9),
            Name: emp.Name || '',
            Email: emp.Email || '',
            Password: emp.Password || '',
            Location: emp.Location || '',
            Offices: emp.Offices || '',
            Type: emp.Type || emp.Role || '',
            loginusinggmail: emp.loginusinggmail || 0
          }));

          setEmployees(formattedEmployees);
          setSortedEmployees(formattedEmployees);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };

    fetchEmployeesResponse();
  }, []);

  useEffect(() => {
    if (employees.length > 0) {
      const sorted = [...employees].sort((a, b) => {
        const nameA = a.Name.toLowerCase();
        const nameB = b.Name.toLowerCase();
        if (nameA < nameB) return -1;
        if (nameA > nameB) return 1;
        return 0;
      });
      setSortedEmployees(sorted);
    }
  }, [employees]);


  const loadProfileData = () => {
    const token = localStorage.getItem("token");
    const decodedData = decryptToken(token);
    if (decodedData) {
      const userData = decodedData;
      console.log("userData", userData);
      setOffice(userData.Offices || "");
      setName(userData.Name || "");
      setEmail(userData.Email || "");
      setPassword(atob(userData.Password) || "");
      setConfirmPassword(atob(userData.Password) || "");
      setLocation(userData.Location || "");
      setEmailuse(userData.loginusinggmail || 0);
      setType(userData.Type || "");
      setSelectedEmployeeId(userData.id || null);

      setInitialData({
        name: userData.Name,
        email: userData.Email,
        password: atob(userData.Password),
        location: userData.Location,
        office: userData.Offices,
      });
    }
  };

  const handleEmployeeChange = (employeeName) => {
    const selectedEmployee = employees.find(emp => emp.Name === employeeName);

    if (selectedEmployee) {
      setName(selectedEmployee.Name || "");
      setEmail(selectedEmployee.Email || "");
      setLocation(selectedEmployee.Location || "");
      setOffice(selectedEmployee.Offices || "");
      setType(selectedEmployee.Type || "");
      setSelectedEmployeeId(selectedEmployee.id);

      const currentUserEmail = userData?.Email;
      const isOwnProfile = selectedEmployee.Email === currentUserEmail;

      if (isOwnProfile) {
        try {
          const decodedPassword = atob(selectedEmployee.Password || "");
          setPassword(decodedPassword);
          setConfirmPassword(decodedPassword);
        } catch (error) {
          console.error("Error decoding password:", error);
          setPassword("");
          setConfirmPassword("");
        }
      } else {
        setPassword("********");
        setConfirmPassword("********");
      }

      setEmailuse(selectedEmployee.loginusinggmail || 0);

      setInitialData({
        name: selectedEmployee.Name,
        email: selectedEmployee.Email,
        location: selectedEmployee.Location,
        office: selectedEmployee.Offices,
      });
    }
  };

  const isOwnProfile = () => {
    const token = localStorage.getItem("token");
    if (!token) return false;

    try {
      const decodedData = decryptToken(token);
      return decodedData && decodedData.Email === email;
    } catch (error) {
      console.error("Error checking profile ownership:", error);
      return false;
    }
  };

  const handleEditToggle = () => {
    if (isEditMode) {
      const token = localStorage.getItem("token");
      const decodedData = decryptToken(token);
      if (decodedData && decodedData.Email !== email) {
        loadProfileData();
      }
    }
    setIsEditMode(!isEditMode);
  };

  const saveProfile = async () => {
    if (!isEditMode) {
      setIsEditMode(true);
      return;
    }

    const token = localStorage.getItem("token");
    const decodedData = JSON.parse(atob(token));

    if (decodedData && decodedData.length > 0) {
      const userData = decodedData[0];
      const userId = userData.id;
      const currentUserEmail = userData.Email;
      const isOwnProfile = email === currentUserEmail;

      const EmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const PassRegex = /^(?=.*[A-Z])(?=.*[@$!%*?&.])[A-Za-z\d@$!%*?&.]{8,}$/;
      const emailDomain = email.split("@")[1];

      if (name === "" || email === "") {
        toast.error("Please enter all required fields.");
        return;
      }
      if (!EmailRegex.test(email)) {
        toast.error("Please Enter Valid Email Format (e.g., Abc@protovec.com)");
        return;
      }

      if (isOwnProfile && emailuse === 0) {
        if (!PassRegex.test(password)) {
          toast.error(
            "Password must contain at least 8 characters, one uppercase letter, and one special character."
          );
          return;
        }
        if (confirmPassword !== password) {
          toast.error("Password and confirm password do not match.");
          return;
        }
      }

      if (location === "" || location === "Select Location") {
        toast.error("Please select a location.");
        return;
      }
      if (office === "" || office === "Select Office") {
        toast.error("Please select an office.");
        return;
      }
      if (emailDomain !== "protovec.com") {
        toast.error("Please use company email (@protovec.com)");
        return;
      }

      const updateUserId = selectedEmployeeId || userId;

      const payload = {
        id: updateUserId,
        name: name,
        Email: email,
        location: location,
        Offices: office,
        Password: password
      };


      if (isAdmin && !isOwnProfile && type) {
        payload.Type = type;
      }

      if (isOwnProfile && emailuse === 0 && password !== "********") {
        payload.Password = password;
      }

      try {
        const response = await axios.post(
          `${process.env.REACT_APP_API_BASE_URL}/updateUser`,
          payload,
          {
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (response.data === "Success") {
          toast.success("Profile updated successfully!");
          setIsEditMode(false);

          if (isOwnProfile) {
            loadProfileData();
          } else {
            await fetchEmployeesResponse();
            if (isAdmin) {
              await loadAdminData();
            }
          }
        } else if (response.data === "User exists") {
          toast.error("User already exists!");
        }
      } catch (error) {
        if (error.response?.status === 400) {
          toast.warning("Kindly Update the details");
        } else {
          toast.error("Something went wrong");
          console.error("Update error:", error);
        }
      }
    }
  };

  const fetchEmployeesResponse = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/profile/employees`
      );

      if (response.status === 200) {
        const formattedEmployees = response.data.results.map(emp => ({
          id: emp.id || emp.Id || emp.UserID || Math.random().toString(36).substr(2, 9),
          Name: emp.Name || '',
          Email: emp.Email || '',
          Password: emp.Password || '',
          Location: emp.Location || '',
          Offices: emp.Offices || '',
          Type: emp.Type || emp.Role || '',
          loginusinggmail: emp.loginusinggmail || 0
        }));

        const sorted = formattedEmployees.sort((a, b) => {
          const nameA = a.Name.toLowerCase();
          const nameB = b.Name.toLowerCase();
          if (nameA < nameB) return -1;
          if (nameA > nameB) return 1;
          return 0;
        });

        setEmployees(sorted);
        setSortedEmployees(sorted);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const loadAdminData = async () => {
    try {
      const officesResponse = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/profile/getAllOffices`
      );
      if (officesResponse.data) {
        setAllOffices(officesResponse.data);
      }

      const locationsResponse = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/profile/getAllLocations`
      );
      if (locationsResponse.data) {
        setAllLocations(locationsResponse.data);
      }

      const rolesResponse = await axios.get(
        `${process.env.REACT_APP_API_BASE_URL}/profile/getAllRoles`
      );
      if (rolesResponse.data) {
        setAllRoles(rolesResponse.data);
      }
    } catch (error) {
      console.error("Error loading admin data:", error);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleProfileButtonClick = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const handleButtonClick = (buttonName) => {
    setActiveButton(buttonName);
    if (buttonName === "home") {
      navigate("/task");
    }
  };

  const handleOpenlogoutPopup = () => {
    setLogoutPopupOpen(true);
  };

  const handleCloselogoutPopup = () => {
    setLogoutPopupOpen(false);
  };

  const handleOpenAdminPanel = async () => {
    await loadAdminData();
    setShowAdminPanel(true);
  };

  const addOffice = async () => {
    if (!newOffice.trim()) {
      toast.error("Please enter office name");
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/profile/addOffice`,
        { officeName: newOffice }
      );
      if (response.data.success) {
        toast.success("Office added successfully");
        setNewOffice("");
        loadAdminData();
      } else {
        toast.error("Failed to add office");
      }
    } catch (error) {
      console.error("Error adding office:", error);
      toast.error("Error adding office");
    }
  };

  const addLocation = async () => {
    if (!newLocation.trim()) {
      toast.error("Please enter location name");
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/profile/addLocation`,
        { locationName: newLocation }
      );
      if (response.data.success) {
        toast.success("Location added successfully");
        setNewLocation("");
        loadAdminData();
      } else {
        toast.error("Failed to add location");
      }
    } catch (error) {
      console.error("Error adding location:", error);
      toast.error("Error adding location");
    }
  };

  const addRole = async () => {
    if (!newRole.trim()) {
      toast.error("Please enter role name");
      return;
    }

    try {
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/profile/addRole`,
        { roleName: newRole }
      );
      if (response.data.success) {
        toast.success("Role added successfully");
        setNewRole("");
        loadAdminData();
      } else {
        toast.error("Failed to add role");
      }
    } catch (error) {
      console.error("Error adding role:", error);
      toast.error("Error adding role");
    }
  };

  const deleteOffice = async (officeId) => {
    if (window.confirm("Are you sure you want to delete this office?")) {
      try {
        const response = await axios.delete(
          `${process.env.REACT_APP_API_BASE_URL}/profile/deleteOffice/${officeId}`
        );
        if (response.data.success) {
          toast.success("Office deleted successfully");
          loadAdminData();
        } else {
          toast.error("Failed to delete office");
        }
      } catch (error) {
        console.error("Error deleting office:", error);
        toast.error("Error deleting office");
      }
    }
  };

  const deleteLocation = async (locationId) => {
    if (window.confirm("Are you sure you want to delete this location?")) {
      try {
        const response = await axios.delete(
          `${process.env.REACT_APP_API_BASE_URL}/profile/deleteLocation/${locationId}`
        );
        if (response.data.success) {
          toast.success("Location deleted successfully");
          loadAdminData();
        } else {
          toast.error("Failed to delete location");
        }
      } catch (error) {
        console.error("Error deleting location:", error);
        toast.error("Error deleting location");
      }
    }
  };

  const deleteRole = async (roleId) => {
    if (window.confirm("Are you sure you want to delete this role?")) {
      try {
        const response = await axios.delete(
          `${process.env.REACT_APP_API_BASE_URL}/profile/deleteRole/${roleId}`
        );
        if (response.data.success) {
          toast.success("Role deleted successfully");
          loadAdminData();
        } else {
          toast.error("Failed to delete role");
        }
      } catch (error) {
        console.error("Error deleting role:", error);
        toast.error("Error deleting role");
      }
    }
  };

  const passwordIcon = showPassword ? faEyeSlash : faEye;

  console.log("isAdmin", isAdmin);

  return (
    <div>
      <div className="profile_bg">
        <div className="title">
          <div
            style={{
              fontSize: "24px",
              color: "#f8f9fc",
              textDecoration: "none",
            }}
          >
            My Profile
          </div>
        </div>

        <div className="dropdown">
          <button
            className={activeButton === "home" ? "home_bg active" : "home_bg"}
            onClick={() => handleButtonClick("home")}
          >
            <FontAwesomeIcon
              icon={faHouse}
              style={{ fontSize: "1.6rem" }}
              color="white"
            />
          </button>
          <button
            className={
              activeButton === "profile" ? "home_bg active" : "home_bg"
            }
            onClick={() => handleProfileButtonClick()}
          >
            <FontAwesomeIcon
              icon={faCircleUser}
              style={{ fontSize: "1.7rem" }}
              color="white"
            />
            {showProfileDropdown && (
              <div
                className="dropdown-profile-content"
                style={{ marginTop: "15px" }}
              >
                <div>
                  <div>
                    <button>
                      <Link
                        to="/profile"
                        style={{ textDecoration: "none", color: "black" }}
                      >
                        <FontAwesomeIcon icon={faUser} color="blue" />
                        &emsp; Profile
                      </Link>
                    </button>
                  </div>
                  <hr
                    style={{
                      margin: "0",
                      color: "#e5e8e8",
                      backgroundColor: "#e5e8e8",
                    }}
                  />
                  <div onClick={() => handleOpenlogoutPopup()}>
                    <button>
                      <FontAwesomeIcon icon={faRightFromBracket} color="red" />
                      &emsp; LogOut
                    </button>
                  </div>
                </div>
              </div>
            )}
          </button>
        </div>
      </div>

      <div className="container-fluid mt-4">
        <div className="row">
          <div className="col col-md-8 offset-md-2">
            <div className="card shadow mb-4">
              <div className="card-header d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Profile Information</h5>
                <div>
                  <Button
                    variant="contained"
                    color="primary"
                    size="small"
                    onClick={handleEditToggle}
                    startIcon={<FontAwesomeIcon icon={isEditMode ? faTimes : faEdit} />}
                    style={{ marginRight: '10px' }}
                  >
                    {isEditMode ? 'Cancel Edit' : 'Edit Profile'}
                  </Button>
                  {isAdmin && (
                    <Button
                      variant="contained"
                      color="secondary"
                      size="small"
                      onClick={handleOpenAdminPanel}
                    >
                      Open Admin Panel
                    </Button>
                  )}
                </div>
              </div>
              <div className="card-body">
                <div className="row">
                  <div className="col-md-6">
                    <div className="form-group">
                      <label className="form-control-label text-dark">
                        Name
                      </label>
                      {isAdmin ? (
                        <select
                          className="form-control"
                          value={name}
                          onChange={(e) => handleEmployeeChange(e.target.value)}
                          disabled={!isEditMode}
                          style={{ marginBottom: "1rem" }}
                        >
                          <option value="">Select Employee</option>
                          {sortedEmployees?.map((emp) => (
                            <option key={emp.id} value={emp.Name}>
                              {emp.Name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          placeholder="Enter your name"
                          className="form-control"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          disabled={!isEditMode}
                          style={{ marginBottom: "1rem" }}
                        />
                      )}
                    </div>

                    <div className="">
                      <label className="form-control-label text-dark">
                        Email
                      </label>
                      <input
                        type="email"
                        placeholder="Abc@protovec.com"
                        className="form-control"
                        value={email}
                        disabled
                        style={{ marginBottom: "1rem" }}
                      />
                    </div>

                    <div className="">
                      <label className="form-control-label text-dark">
                        Role
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={type}
                        disabled
                        placeholder="Role"
                      />
                    </div>
                  </div>

                  <div className="col-md-6">
                    {/* Office Field - Admin can edit when in edit mode */}
                    <div className="">
                      <label className="form-control-label text-dark">
                        Office
                      </label>
                      {isEditMode && isAdmin ? (
                        <select
                          className="form-control"
                          value={office}
                          onChange={(e) => setOffice(e.target.value)}
                          style={{ marginBottom: "1rem" }}
                        >
                          <option value="">Select Office</option>
                          {offices?.map((officeOption) => (
                            <option key={officeOption.nickname} value={officeOption.nickname}>
                              {officeOption.nickname}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="form-control"
                          value={office}
                          disabled
                          placeholder="Office"
                          style={{ marginBottom: "1rem" }}
                        />
                      )}
                    </div>

                    {/* Location Field - Admin can edit when in edit mode */}
                    <div>
                      <label className="form-control-label text-dark">
                        Location
                      </label>
                      {isEditMode && isAdmin ? (
                        <select
                          className="form-control"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          style={{ marginBottom: "1rem" }}
                        >
                          <option value="">Select Location</option>
                          {locations?.map((locationOption) => (
                            <option key={locationOption.name} value={locationOption.name}>
                              {locationOption.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="form-control"
                          value={location}
                          disabled
                          placeholder="Location"
                          style={{ marginBottom: "1rem" }}
                        />
                      )}
                    </div>

                    {emailuse === 0 && (
                      <>
                        <div>
                          <label className="form-control-label text-dark">
                            Password
                          </label>
                          <div className="input-group">
                            <input
                              type={showPassword ? "text" : "password"}
                              className="form-control"
                              placeholder="Password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              disabled={!isEditMode || !isOwnProfile()}
                              style={{
                                backgroundColor: !isOwnProfile() ? '#e9ecef' : 'white'
                              }}
                            />
                            <div className="input-group-append">
                              <button
                                className="btn btn-outline-secondary"
                                type="button"
                                onClick={togglePasswordVisibility}
                                disabled={!isEditMode || !isOwnProfile()}
                              >
                                <FontAwesomeIcon icon={passwordIcon} />
                              </button>
                            </div>
                          </div>
                          {isAdmin && !isOwnProfile() && (
                            <small className="text-muted">
                              You can only edit your own password. Admins cannot change other users' passwords.
                            </small>
                          )}
                        </div>

                        <div className="">
                          <label className="form-control-label text-dark">
                            Confirm Password
                          </label>
                          <input
                            type="password"
                            className="form-control"
                            placeholder="Repeat Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            disabled={!isEditMode || !isOwnProfile()}
                            style={{
                              backgroundColor: !isOwnProfile() ? '#e9ecef' : 'white'
                            }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className=" mt-3">
                  <label className="form-control-label text-dark">
                    Available Roles
                  </label>
                  <div className="d-flex flex-wrap gap-2">
                    {roles?.length > 0 ? (
                      roles.map((role) => {
                        const colorIndex = role.id % chipColors.length;
                        const chipColor = chipColors[colorIndex];

                        return (
                          <Chip
                            key={role.id}
                            label={role.name}
                            style={{ backgroundColor: chipColor }}
                            size="small"
                            sx={{
                              backgroundColor: chipColor,
                              mr: 1,
                              mb: 1
                            }}
                          />
                        );
                      })
                    ) : (
                      <span className="text-muted">No roles assigned</span>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <label className="form-control-label text-dark">
                    Available Locations
                  </label>
                  <div className="d-flex flex-wrap gap-2">
                    {locations?.length > 0 ? (
                      locations.map((office, index) => {
                        const chipColor = chipColors[index % chipColors.length];
                        return (
                          <Chip
                            key={office.name}
                            label={office.name}
                            size="small"
                            sx={{
                              backgroundColor: chipColor,
                              mr: 1,
                              mb: 1
                            }}
                          />
                        );
                      })
                    ) : (
                      <span className="text-muted">No offices assigned</span>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <label className="form-control-label text-dark">
                    Available Offices
                  </label>
                  <div className="d-flex flex-wrap gap-2">
                    {offices?.length > 0 ? (
                      offices.map((office, index) => {
                        const chipColor = chipColors[index % chipColors.length];
                        return (
                          <Chip
                            key={office.nickname}
                            label={office.nickname}
                            style={{ backgroundColor: chipColor }}
                            size="small"
                            sx={{
                              backgroundColor: chipColor,
                              mr: 1,
                              mb: 1
                            }}
                          />
                        );
                      })
                    ) : (
                      <span className="text-muted">No offices assigned</span>
                    )}
                  </div>
                </div>

                <div className="text-center mt-4">
                  <button
                    type="button"
                    onClick={saveProfile}
                    className={`btn ${isEditMode ? 'btn-success' : 'btn-primary'}`}
                    style={{ minWidth: '150px' }}
                  >
                    <FontAwesomeIcon icon={isEditMode ? faSave : faEdit} />
                    &nbsp; {isEditMode ? 'Save Changes' : 'Edit Profile'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AdminManagementModal
        showAdminPanel={showAdminPanel}
        setShowAdminPanel={setShowAdminPanel}
        allOffices={allOffices}
        allRoles={allRoles}
      />
      {logoutPopupOpen && (
        <LogoutPopup
          open={logoutPopupOpen}
          handleClose={handleCloselogoutPopup}
        />
      )}
      <Footer />
    </div>
  );
};

export default Profile;