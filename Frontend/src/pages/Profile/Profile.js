import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Chip, Button } from "@mui/material";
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
import { decryptToken } from "../../utils/tokenUtils";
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
  const [currentUserEmail, setCurrentUserEmail] = useState("");
  const [currentUserType, setCurrentUserType] = useState("");

  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [sortedEmployees, setSortedEmployees] = useState([]);

  const [offices, setOffices] = useState([]);
  const [locations, setLocations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const chipColors = [
    "#E0E7FF", // indigo
    "#DCFCE7", // green
    "#FEF3C7", // yellow
    "#FDE2E4", // rose
    "#E0F2FE", // sky
    "#F3E8FF", // purple
    "#FFF7ED", // orange
    "#ECFEFF", // cyan
    "#F1F5F9", // slate
    "#FAE8FF", // pink
  ];


  useEffect(() => {
    initializeProfile();
  }, []);

  const initializeProfile = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (token) {
        try {
          const decodedData = decryptToken(token);

          // Extract user data from token
          const userData = Array.isArray(decodedData) ? decodedData[0] : decodedData;

          if (userData) {
            setCurrentUserEmail(userData.Email || "");
            setCurrentUserType(userData.Type || "");

            if (userData.Type === "Admin") {
              setIsAdmin(true);
            }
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

      // Fetch offices, locations, and roles
      await Promise.all([
        fetchOfficesLocation(),
        fetchRoles(),
        fetchEmployeesResponse()
      ]);
    } catch (error) {
      console.error("Error initializing profile:", error);
      toast.error("Failed to load profile data");
    } finally {
      setIsLoading(false);
    }
  };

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
    if (!token) {
      toast.error("No authentication token found. Please log in again.");
      navigate("/login");
      return;
    }

    try {
      const decodedData = decryptToken(token);
      if (decodedData) {

        // Extract user data from token
        const userData = Array.isArray(decodedData) ? decodedData[0] : decodedData;

        setOffice(userData.Offices || "");
        setName(userData.Name || "");
        setEmail(userData.Email || "");

        // Decode and set password
        const decodedPassword = atob(userData.Password || "");
        setPassword(decodedPassword || "");
        setConfirmPassword(decodedPassword || "");

        setLocation(userData.Location || "");
        setEmailuse(userData.loginusinggmail || 0);
        setType(userData.Type || "");
        setSelectedEmployeeId(userData.id || userData.Id || userData.UserID || null);

        setInitialData({
          name: userData.Name,
          email: userData.Email,
          password: decodedPassword,
          location: userData.Location,
          office: userData.Offices,
        });
      } else {
        toast.error("Invalid token. Please log in again.");
        navigate("/login");
      }
    } catch (error) {
      console.error("Error loading profile data:", error);
      toast.error("Failed to load profile. Please log in again.");
      navigate("/login");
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
        setPassword("");
        setConfirmPassword("");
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
    return email === currentUserEmail;
  };



  const handleEditToggle = () => {
    if (isEditMode) {
      const token = localStorage.getItem("token");
      const decodedData = decryptToken(token);
      const userData = Array.isArray(decodedData) ? decodedData[0] : decodedData;
      if (userData && userData.Email !== email) {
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
    if (!token) {
      toast.error("Authentication error. Please log in again.");
      return;
    }

    const decodedData = decryptToken(token);
    if (!decodedData) {
      toast.error("Authentication error. Please log in again.");
      return;
    }

    // Check if decodedData is an array or object
    const userData = Array.isArray(decodedData) ? decodedData[0] : decodedData;

    if (!userData) {
      toast.error("User data not found");
      return;
    }

    const userId = userData.id || userData.Id || userData.UserID;
    const isOwnProfile = email === currentUserEmail;

    // Prevent admin from changing their own role
    if (isAdmin && isOwnProfile) {
      const originalType = userData.Type || "";
      if (type !== "" && type !== originalType) {
        toast.error("Admins cannot change their own role. Please contact another admin.");
        return;
      }
    }

    const EmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const PassRegex = /^(?=.*[A-Z])(?=.*[@$!%*?&.])[A-Za-z\d@$!%*?&.]{8,}$/;
    const emailDomain = email.split("@")[1];

    // Validation
    if (name === "" || email === "") {
      toast.error("Please enter all required fields.");
      return;
    }
    if (!EmailRegex.test(email)) {
      toast.error("Please Enter Valid Email Format (e.g., Abc@protovec.com)");
      return;
    }

    if (isOwnProfile && emailuse === 0) {
      if (password !== "") { // Only validate if password is not masked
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


    if (type === "") {
      toast.error("Invalid Role");
      return;
    }

    const updateUserId = selectedEmployeeId || userId;

    const payload = {
      id: updateUserId,
      name: name,
      Email: email,
      location: location,
      Offices: office,
      Type: type
    };

    // Only include password if it's changed (not the masked version)
    if (isOwnProfile && emailuse === 0 && password !== "") {
      payload.Password = password;
    }


    setIsLoading(true);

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

        // Refresh the token with updated user data

        // Refresh employees list
        await fetchEmployeesResponse();

        // Update "Remember Me" credentials if applicable
        updateRememberMeCredentials(email, password);

      } else if (response.data === "User exists") {
        toast.error("User already exists!");
      } else {
        toast.error("Update failed: " + response.data);
      }
    } catch (error) {
      console.error("Update error:", error);
      if (error.response?.status === 400) {
        toast.warning("Kindly Update the details");
      } else if (error.response?.data) {
        toast.error("Error: " + error.response.data);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };


  const updateRememberMeCredentials = (email, password) => {
    const rememberMeStatus = localStorage.getItem("rememberMe") === "true";
    if (rememberMeStatus) {
      const savedEmail = localStorage.getItem("savedEmail");
      if (savedEmail === email) {
        const encodedPassword = Buffer.from(password).toString("base64");
        localStorage.setItem("savedPassword", encodedPassword);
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

        setEmployees(formattedEmployees);
        setSortedEmployees(formattedEmployees);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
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
    setShowAdminPanel(true);
  };

  // ... rest of the admin functions remain the same ...

  const passwordIcon = showPassword ? faEyeSlash : faEye;

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: "100vh" }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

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
                    disabled={isLoading}
                  >
                    {isEditMode ? 'Cancel Edit' : 'Edit Profile'}
                  </Button>
                  {isAdmin && (
                    <Button
                      variant="contained"
                      color="secondary"
                      size="small"
                      onClick={handleOpenAdminPanel}
                      disabled={isLoading}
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
                          disabled={!isEditMode || isLoading}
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
                          disabled={!isEditMode || isLoading}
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
                      {isEditMode && isAdmin && !isOwnProfile() ? (
                        <>
                          <select
                            className="form-control"
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            disabled={isLoading}
                            style={{ marginBottom: "1rem" }}
                          >
                            <option value="">Select Role</option>
                            {roles?.map((role) => (
                              <option key={role.id} value={role.name}>
                                {role.name}
                              </option>
                            ))}
                          </select>
                          <small className="text-muted">
                            You can change other users' roles
                          </small>
                        </>
                      ) : isEditMode && isAdmin && isOwnProfile() ? (
                        <>
                          <input
                            type="text"
                            className="form-control"
                            value={type}
                            disabled
                            placeholder="Role"
                            style={{ marginBottom: "1rem" }}
                          />
                          <small className="text-warning">
                            Admins cannot change their own role
                          </small>
                        </>
                      ) : (
                        <input
                          type="text"
                          className="form-control"
                          value={type}
                          disabled
                          placeholder="Role"
                          style={{ marginBottom: "1rem" }}
                        />
                      )}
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
                          disabled={isLoading}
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
                          disabled={isLoading}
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
                              placeholder="************"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              disabled={!isEditMode || !isOwnProfile() || isLoading}
                              style={{
                                backgroundColor: !isOwnProfile() ? '#e9ecef' : 'white'
                              }}
                            />
                            <div className="input-group-append">
                              <button
                                className="btn btn-outline-secondary"
                                type="button"
                                onClick={togglePasswordVisibility}
                                disabled={!isEditMode || !isOwnProfile() || isLoading}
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
                            placeholder="************"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            disabled={!isEditMode || !isOwnProfile() || isLoading}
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
                            size="small"
                            variant="outlined"
                            sx={{
                              borderColor: chipColor,
                              m: 0.5,          // proper margin (8px system)
                              px: 1.5,         // horizontal padding
                              py: 0.5,         // vertical padding
                              fontWeight: 500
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
                            variant="outlined"
                            sx={{
                              borderColor: chipColor,
                              m: 0.5,          // proper margin (8px system)
                              px: 1.5,         // horizontal padding
                              py: 0.5,         // vertical padding
                              fontWeight: 500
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
                            size="small"
                            variant="outlined"
                            sx={{
                              borderColor: chipColor,
                              m: 0.5,          // proper margin (8px system)
                              px: 1.5,         // horizontal padding
                              py: 0.5,         // vertical padding
                              fontWeight: 500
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
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Saving...
                      </>
                    ) : (
                      <>
                        <FontAwesomeIcon icon={isEditMode ? faSave : faEdit} />
                        &nbsp; {isEditMode ? 'Save Changes' : 'Edit Profile'}
                      </>
                    )}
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

        locations={locations}
        setLocations={setLocations}

        offices={offices}
        setOffices={setOffices}

        roles={roles}
        setRoles={setRoles}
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