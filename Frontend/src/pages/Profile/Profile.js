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
  const [locationsAndOffices, setLocationsAndOffices] = useState([]);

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

      const results = response.data.results;
      const uniqueLocations = [
        ...new Set(results.map(r => r.name.trim()))
      ];

      // offices
      const uniqueOffices = [
        ...new Set(results.map(r => r.nickname.trim()))
      ];


      setLocations(uniqueLocations);


      setOffices(uniqueOffices);
      setLocationsAndOffices(results);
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

      <div className="container-fluid mt-3">
        <div className="row justify-content-center">
          <div className="col-md-8">
            <div className="card shadow-sm">
              <div className="card-header d-flex justify-content-between align-items-center py-2">
                <h5 className="mb-0">Profile Information</h5>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  {isAdmin && (
                    <Button
                      variant="contained"
                      color="secondary"
                      size="small"
                      onClick={handleOpenAdminPanel}
                      disabled={isLoading}
                      sx={{ px: 2, py: 0.5 }}
                    >
                      Open Admin Panel
                    </Button>
                  )}
                  {isEditMode && (
                    <Button
                      variant="contained"
                      onClick={handleEditToggle}
                      disabled={isLoading}
                      sx={{
                        px: 1.5,
                        py: 0.5,
                        minWidth: 30,
                        minHeight: 30,
                        backgroundColor: "#d32f2f",
                        "&:hover": { backgroundColor: "#b71c1c" },
                      }}
                    >
                      <FontAwesomeIcon icon={faTimes} size="sm" />
                    </Button>
                  )}
                </div>

              </div>

              <div className="card-body py-2">
                <div className="row gx-3 gy-2">
                  {/* Left Column */}
                  <div className="col-md-6">
                    {/* Name */}
                    <div style={{ marginBottom: 0 }}>
                      <label
                        className="form-control-label"
                        style={{ marginBottom: "2px", fontSize: "0.85rem" }}
                      >
                        Name
                      </label>
                      {isAdmin ? (
                        <select
                          className="form-control form-control-sm"
                          value={name}
                          onChange={(e) => handleEmployeeChange(e.target.value)}
                          disabled={!isEditMode || isLoading}
                          style={{
                            borderRadius: 0,
                            padding: "4px 8px",
                            fontSize: "0.85rem"
                          }}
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
                          className="form-control form-control-sm"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          disabled={!isEditMode || isLoading}
                          style={{
                            borderRadius: 0,
                            padding: "4px 8px",
                            fontSize: "0.85rem"
                          }}
                        />
                      )}
                    </div>

                    {/* Email */}
                    <div style={{ marginBottom: 0 }}>
                      <label
                        className="form-control-label"
                        style={{ marginBottom: "2px", fontSize: "0.85rem" }}
                      >
                        Email
                      </label>
                      <input
                        type="email"
                        className="form-control form-control-sm"
                        value={email}
                        disabled
                        style={{
                          borderRadius: 0,
                          backgroundColor: "#e9ecef",
                          padding: "4px 8px",
                          fontSize: "0.85rem"
                        }}
                      />
                    </div>

                    {/* Role */}
                    <div style={{ marginBottom: 0 }}>
                      <label
                        className="form-control-label"
                        style={{ marginBottom: "2px", fontSize: "0.85rem" }}
                      >
                        Role
                      </label>
                      {isEditMode && isAdmin && !isOwnProfile() ? (
                        <select
                          className="form-control form-control-sm"
                          value={type}
                          onChange={(e) => setType(e.target.value)}
                          disabled={isLoading}
                          style={{
                            borderRadius: 0,
                            padding: "4px 8px",
                            fontSize: "0.85rem"
                          }}
                        >
                          <option value="">Select Role</option>
                          {roles?.map((role) => (
                            <option key={role.id} value={role.name}>
                              {role.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={type}
                          disabled
                          style={{
                            borderRadius: 0,
                            padding: "4px 8px",
                            fontSize: "0.85rem"
                          }}
                        />
                      )}
                    </div>
                  </div>


                  {/* Right Column */}
                  <div className="col-md-6">

                    <div style={{ marginBottom: 0 }}> {/* removes extra spacing */}
                      <label
                        className="form-control-label"
                        style={{ marginBottom: "2px", fontSize: "0.85rem" }} // tight label
                      >
                        Office
                      </label>
                      {isEditMode && isAdmin ? (
                        <select
                          className="form-control form-control-sm"
                          value={office}
                          onChange={(e) => setOffice(e.target.value)}
                          disabled={isLoading}
                          style={{
                            borderRadius: 0,         // removes rounded corners
                            padding: "4px 8px",      // smaller height
                            fontSize: "0.85rem"      // compact text
                          }}
                        >
                          <option value="">Select Office</option>
                          {offices?.map((o, index) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={office}
                          disabled
                          style={{
                            borderRadius: 0,
                            padding: "4px 8px",
                            fontSize: "0.85rem"
                          }}
                        />
                      )}
                    </div>


                    {/* Location */}
                    {/* Location */}
                    <div style={{ marginBottom: 0 }}> {/* removes extra spacing */}
                      <label
                        className="form-control-label"
                        style={{ marginBottom: "2px", fontSize: "0.85rem" }} // tight label
                      >
                        Location
                      </label>
                      {isEditMode && isAdmin ? (
                        <select
                          className="form-control form-control-sm"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          disabled={isLoading}
                          style={{
                            borderRadius: 0,        // rectangular
                            padding: "4px 8px",     // smaller height
                            fontSize: "0.85rem"     // compact text
                          }}
                        >
                          <option value="">Select Location</option>
                          {locations?.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={location}
                          disabled
                          style={{
                            borderRadius: 0,
                            padding: "4px 8px",
                            fontSize: "0.85rem"
                          }}
                        />
                      )}
                    </div>


                    {/* Password */}
                    {emailuse === 0 && (
                      <>
                        {/* Password */}
                        <div style={{ marginBottom: 0 }}> {/* remove spacing */}
                          <label
                            className="form-control-label"
                            style={{ marginBottom: "2px", fontSize: "0.85rem" }}
                          >
                            Password
                          </label>
                          <div className="input-group input-group-sm">
                            <input
                              type={showPassword ? "text" : "password"}
                              className="form-control form-control-sm"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              disabled={!isEditMode || !isOwnProfile() || isLoading}
                              style={{
                                backgroundColor: !isOwnProfile() ? "#e9ecef" : "white",
                                borderRadius: 0,      // rectangular
                                padding: "4px 8px",
                                fontSize: "0.85rem"
                              }}
                            />
                            <button
                              className="btn btn-outline-secondary btn-sm"
                              type="button"
                              onClick={togglePasswordVisibility}
                              disabled={!isEditMode || !isOwnProfile() || isLoading}
                              style={{ borderRadius: 0 }} // button also rectangular
                            >
                              <FontAwesomeIcon icon={passwordIcon} />
                            </button>
                          </div>
                        </div>

                        {/* Confirm Password */}
                        <div style={{ marginBottom: 0 }}>
                          <label
                            className="form-control-label"
                            style={{ marginBottom: "2px", fontSize: "0.85rem" }}
                          >
                            Confirm Password
                          </label>
                          <div className="input-group input-group-sm">
                            <input
                              type="password"
                              className="form-control form-control-sm"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              disabled={!isEditMode || !isOwnProfile() || isLoading}
                              style={{
                                backgroundColor: !isOwnProfile() ? "#e9ecef" : "white",
                                borderRadius: 0,      // rectangular
                                padding: "4px 8px",
                                fontSize: "0.85rem"
                              }}
                            />
                          </div>
                        </div>
                      </>

                    )}
                  </div>
                </div>
                <div>
                  <h5>Location - Office</h5>

                </div>
                <div className="d-flex flex-wrap gap-1">

                  {locationsAndOffices.length > 0 ? (
                    [...locationsAndOffices]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((item, i) => {
                        const chipColor = chipColors[i % chipColors.length];

                        const isHighlighted =
                          item.name === location && item.nickname === office;

                        return (
                          <Chip
                            key={item.id}
                            label={`${item.name} - ${item.nickname}`}
                            size="small"
                            variant="outlined"
                            sx={{
                              borderColor: chipColor,
                              backgroundColor: isHighlighted ? "#000" : "transparent",
                              color: isHighlighted ? "#fff" : "inherit",
                              m: 0.5,
                              px: 1.2,
                              py: 0.3,
                              fontWeight: 500,
                            }}
                          />
                        );
                      })
                  ) : (
                    <span className="text-muted">No locations/offices assigned</span>
                  )}

                </div>



                {/* Save/Edit Button */}
                <div className="text-center mt-3">
                  <button
                    type="button"
                    onClick={saveProfile}
                    className={`btn ${isEditMode ? "btn-success" : "btn-primary"} btn-sm`}
                    style={{ minWidth: "140px" }}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                    ) : (
                      <FontAwesomeIcon icon={isEditMode ? faSave : faEdit} />
                    )}
                    &nbsp; {isEditMode ? "Save" : "Edit"}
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
        setLocationsAndOffices={setLocationsAndOffices}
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