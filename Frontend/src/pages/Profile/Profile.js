import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Chip } from "@mui/material";
import {
  faHouse,
  faCircleUser,
  faUser,
  faRightFromBracket,
  faEye,
  faEyeSlash,
} from "@fortawesome/free-solid-svg-icons";
import { useNavigate, Link } from "react-router-dom";
import Footer from "../../components/Footer";
import "./Profile.css";
import axios from "axios";
import { decryptToken, getUserDataFromToken, generateToken } from "../../utils/tokenUtils";
import { toast } from "react-toastify";
import { Buffer } from "buffer";
import LogoutPopup from "../../components/Navbar/Dropdown/Logout/LogoutPopup";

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
  const [office, setOffice] = useState(false);
  const [rolesPresent, setRolesPresent] = useState("");
  const [type, setType] = useState("");
  const [rememberMe, setRememberMe] = useState(false); // Add rememberMe state
  const userData = getUserDataFromToken();

  const chipColors = [
    "#1E1E1E", // dark neutral
    "#F2F2F2", // light gray
    "#E0E7FF", // soft blue
    "#DCFCE7", // pale green
    "#FEF3C7", // warm cream
    "#FDE2E4", // blush pink
  ];

  useEffect(() => {
    //initial data
    const userRolesLocalStorage =
      JSON.parse(localStorage.getItem("rolesPresent")) || [];

    // console.log("userRolesLocalStorage", userRolesLocalStorage);
    setRolesPresent(userRolesLocalStorage);
  }, []);

   const generateToken = (userData) => {
      const userDataString = JSON.stringify(userData);
      const token = Buffer.from(userDataString).toString("base64");
      localStorage.setItem("token", token);
    };
  

  const fetchUserDataAndGenerateToken = async () => {
    try {
      const encodedPassword = Buffer.from(password).toString("base64");
      const response = await axios.post(
        `${process.env.REACT_APP_API_BASE_URL}/getLogin`,
        {
          email,
          pass: encodedPassword, // Send the encoded password to the backend
          rememberMe: rememberMe.toString(), // Convert rememberMe boolean to string
        }
      );

      if (response.data.message === "Success") {
        const userData = response.data.result;
        
        generateToken(userData);
      
        loadProfileData();
        
      } else {
        toast.error("Failed to fetch updated user data");
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      toast.error("Error refreshing user data after update");
    }
  };

  const loadProfileData = () => {
    const token = localStorage.getItem("token");
    const decodedData = decryptToken(token);
    if (decodedData) {
      const userData = decodedData;
      setOffice(userData.Offices);
      setName(userData.Name);
      setEmail(userData.Email);
      setPassword(atob(userData.Password));
      setConfirmPassword(atob(userData.Password));
      setLocation(userData.Location);
      setEmailuse(userData.loginusinggmail);
      setType(userData.Type);

      // Store initial data
      setInitialData({
        name: userData.Name,
        email: userData.Email,
        password: atob(userData.Password),
        location: userData.Location,
        office: userData.Offices,
      });
    }
  };

  const saveProfile = async () => {
    const token = localStorage.getItem("token");
    const decodedData = JSON.parse(atob(token));

    if (decodedData && decodedData.length > 0) {
      const userData = decodedData[0];
      const userId = userData.id;

      setType(userData.Type);
      const EmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const PassRegex = /^(?=.*[A-Z])(?=.*[@$!%*?&.])[A-Za-z\d@$!%*?&.]{8,}$/;
      const emailDomain = email.split("@")[1];

      if (
        name === "" ||
        email === "" ||
        (emailuse === 0 && (password === "" || confirmPassword === ""))
      ) {
        toast.error("Please enter all fields.");
        return;
      }
      if (!EmailRegex.test(email)) {
        toast.error("Please Enter Valid Email Format<br> eg.Abc@protovec.com");
        return;
      }
      if (emailuse === 0 && !PassRegex.test(password)) {
        toast.error(
          "Password format mismatch. Expected form eg. Abcd@123 <br>1. Atleast one capital letter. <br>2. Password must contain a special character (@, $, !, &, etc).<br>3. Password length must be greater than 8 characters."
        );
        return;
      }
      if (emailuse === 0 && confirmPassword !== password) {
        toast.error("Password and confirm password fields did not match.");
        return;
      }
      if (location === "Select Location") {
        toast.error("Please select a location.");
        return;
      }
      if (emailDomain !== "protovec.com") {
        toast.error("Please Enter Company Provided Email");
        return;
      }


      // Check if data has changed
      if (
        initialData.name === name &&
        initialData.email === email &&
        initialData.location === location &&
        initialData.office === office &&
        (emailuse === 1 || initialData.password === password)
      ) {
        toast.error("User already exists");
        return;
      }

      // Use the provided password or the decoded password from token
      const finalPassword = emailuse === 0 ? password : atob(userData.Password);

      const payload = {
        id: userId,
        name: name,
        Email: email,
        Password: finalPassword,
        location: location,
        Offices: office,
      };

      console.table(payload);

      try {
        // Send POST request to update user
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
          toast.success("User profile updated successfully!");
          
          // Fetch updated data and generate new token
          await fetchUserDataAndGenerateToken();
          
          // Remove the automatic logout and redirect
          // localStorage.removeItem("token");
          // localStorage.removeItem("filterState");
          // if (localStorage.getItem("filterStateAdmin")) {
          //   localStorage.removeItem("filterStateAdmin");
          // }
        }
        if (response.data === "User exists") {
          toast.error("User already exists !");
        }
      } catch (error) {
        console.error("Error:", error);
        toast.error("Error updating profile");
      }
    }
  };

  useEffect(() => {
    loadProfileData();
  }, []);

  const handleProfileButtonClick = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const handleButtonClick = (buttonName) => {
    setActiveButton(buttonName);
    if (buttonName === "home") {
      navigate("/task");
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };
  const passwordIcon = showPassword ? faEyeSlash : faEye;

  const handleOpenlogoutPopup = () => {
    setLogoutPopupOpen(true);
  };

  const handleCloselogoutPopup = () => {
    setLogoutPopupOpen(false);
  };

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
          <div className="col col-md-6 offset-md-3">
            <div className="card shadow">
              <div className="card-body card-block">
                <div>
                  <label
                    htmlFor="name"
                    className="form-control-label text-dark"
                  >
                    Name
                  </label>
                  <input
                    type="text"
                    id="name"
                    placeholder="Enter your name"
                    className="form-control"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ marginBottom: "1rem" }}
                  />
                  <small
                    className="form-text text-danger Empnamemsg"
                    id="Empnamemsgname"
                    style={{ display: "none" }}
                  ></small>
                </div>
                <div className="profile-for-memail mt-2">
                  <label
                    htmlFor="Email"
                    className="form-control-label text-dark"
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    id="Email"
                    placeholder="Abc@protovec.com"
                    className="form-control"
                    value={email}
                    disabled
                    style={{ marginBottom: "1rem" }}
                  />
                  <small
                    className="form-text text-danger Empnamemsg"
                    id="EmpnamemsgEmail"
                    style={{ display: "none" }}
                  ></small>
                </div>

                <div className="mt-2">
                  <label
                    htmlFor="roleInput"
                    className="form-control-label text-dark"
                  >
                    Role
                  </label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control form-control-user"
                      id="roleInput"
                      value={type}
                      disabled
                      placeholder="Role"
                    />
                  </div>
                </div>

                <div className="mt-2">
                  <label
                    htmlFor="officeInput"
                    className="form-control-label text-dark"
                  >
                    Office
                  </label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control form-control-user"
                      id="officeInput"
                      value={office}
                      placeholder="Office"
                      disabled={type !== "Admin" && type !== "Team Leader"}
                      onChange={(e) => setOffice(e.target.value)}
                    />
                  </div>
                </div>

                <div className="mt-2">
                  <label
                    htmlFor="locationInput"
                    className="form-control-label text-dark"
                  >
                    Location
                  </label>
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control form-control-user"
                      id="locationInput"
                      value={location}
                      placeholder="Location"
                      disabled={type !== "Admin" && type !== "Team Leader"}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                </div>

                {emailuse === 0 && (
                  <>
                    <div className="form-group mt-2">
                      <label
                        htmlFor="profileInputPassword"
                        className="form-control-label text-dark"
                      >
                        Password
                      </label>
                      <div className="input-group">
                        <input
                          type={showPassword ? "text" : "password"}
                          className="form-control form-control-user"
                          id="profileInputPassword"
                          placeholder="Password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <div
                          className="input-group-prepend"
                          id="profileInputPrepend"
                        >
                          <span
                            className="profile-input-group-text"
                            id="profileInputEye"
                            onClick={togglePasswordVisibility}
                          >
                            <FontAwesomeIcon icon={passwordIcon} />
                          </span>
                        </div>
                      </div>
                    </div>
                    <small
                      className="form-text text-danger Empnamemsg"
                      id="Empnamemsgpass"
                      style={{ display: "none" }}
                    ></small>
                    <div className="form-group" id="profileRepeatPasswordGroup">
                      <label
                        htmlFor="profileRepeatPassword"
                        className="form-control-label text-dark"
                        id="profileRepeatPasswordLabel"
                      >
                        Confirm Password
                      </label>
                      <input
                        type="password"
                        className="form-control form-control-user"
                        id="profileRepeatPassword"
                        placeholder="Repeat Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                    <small
                      className="form-text text-danger Empnamemsg"
                      id="Empnamemsgcpass"
                      style={{ display: "none" }}
                    ></small>
                  </>
                )}

                <div>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontWeight: "600",
                        color: "#333",
                        marginBottom: "6px",
                      }}
                    >
                      Roles present in protovec
                    </label>

                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "8px", // space between chips
                      }}
                    >
                      {rolesPresent?.length > 0 ? (
                        rolesPresent.map((role, index) => {
                          // Pick a random color for each chip
                          const randomColor =
                            chipColors[
                              Math.floor(Math.random() * chipColors.length)
                            ];

                          return (
                            <Chip
                              key={index}
                              label={role.Type || role}
                              color={randomColor}
                              variant="filled" // looks better for colored chips
                            />
                          );
                        })
                      ) : (
                        <span style={{ color: "#777", fontSize: "14px" }}>
                          No roles found
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    id="save"
                    onClick={saveProfile}
                    className="btn btn-success"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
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