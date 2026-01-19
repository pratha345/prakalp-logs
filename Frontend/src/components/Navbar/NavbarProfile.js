import { Link } from "react-router-dom";
import { faRightFromBracket, faUser } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef } from "react";

const NavbarProfile = ({ showProfileDropdown, setShowProfileDropdown, handleOpenlogoutPopup }) => {
  const modalRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        setShowProfileDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div
      ref={modalRef}
      className={`dropdown-profile-content ${showProfileDropdown ? "show" : ""}`}
      style={{ marginTop: "15px" }}
    >
      <div>
        <div title="Profile Page">
          <button>
            <Link to="/profile" style={{ textDecoration: "none", color: "black" }}>
              <FontAwesomeIcon icon={faUser} color="blue" />&emsp; Profile
            </Link>
          </button>
        </div>

        <hr style={{ margin: 0 }} />

        <div title="Logout Dialog" onClick={handleOpenlogoutPopup}>
          <button>
            <FontAwesomeIcon icon={faRightFromBracket} color="red" />&emsp; LogOut
          </button>
        </div>
      </div>
    </div>
  );
};

export default NavbarProfile;
