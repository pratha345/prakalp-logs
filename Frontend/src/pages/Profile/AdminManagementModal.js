import React, { useState, useMemo } from "react";
import {
  Modal,
  Box,
  Typography,
  IconButton,
  Button,
  TextField,
  Autocomplete,
  Tabs,
  Tab,
} from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faTrash } from "@fortawesome/free-solid-svg-icons";
import { useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const modalStyle = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "90%",
  maxWidth: "600px",
  maxHeight: "90vh",
  overflowY: "auto",
  bgcolor: "background.paper",
  borderRadius: "8px",
  boxShadow: 24,
  p: 4,
};

const AdminManagementModal = ({
  showAdminPanel,
  setShowAdminPanel,
  allOffices,
  deleteOffice,
  allRoles,
}) => {
  const [newLocation, setNewLocation] = useState("");
  const [selectedLocation, setSelectedLocation] = useState('');
  const [newOffice, setNewOffice] = useState("");
  const [newRole, setNewRole] = useState("");
  const [offices, setOffices] = useState([]);
  const [locations, setLocations] = useState([]);
  const [hasLocationInput, setHasLocationInput] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState(0); // 0: Office, 1: Role

  const filteredOffices = useMemo(() => {
    if (!selectedLocation) return [];
    return allOffices.filter(
      (office) => office.locationId === selectedLocation.id
    );
  }, [allOffices, selectedLocation]);

  const handleCloseAdminPanel = () => {
    setNewOffice("");
    setNewLocation("");
    setNewRole("");
    setSelectedLocation('');
    setShowAdminPanel(false);
    setActiveTab(0);
  };

  useEffect(() => {
    const fetchOffices = async () => {
      try {
        const response = await axios.get(
          `${process.env.REACT_APP_API_BASE_URL}/profile/offices`
        );

        if (response.status === 200) {
          const data = response.data.results;
          const uniqueNicknames = [...new Set(data?.map(o => o.nickname.trim()))];
          const uniqueLocations = [...new Set(data?.map(element => element.name.trim()))];

          setOffices(uniqueNicknames);
          setLocations(uniqueLocations);
        }
      } catch (error) {
        console.error("Error fetching offices:", error);
      }
    };

    fetchOffices();
  }, []);

  // Handle location input change
  const handleLocationInputChange = (e) => {
    const value = e.target.value;
    setNewLocation(value);
    setHasLocationInput(value.trim().length > 0);

    // If user starts typing in location input, clear dropdown selection
    if (value.trim().length > 0 && selectedLocation) {
      setSelectedLocation(null);
    }
  };

  // Handle dropdown selection
  const handleDropdownSelect = (event, newValue) => {
    setSelectedLocation(newValue);

    // If a value is selected from dropdown, clear the location input
    if (newValue) {
      setNewLocation("");
      setHasLocationInput(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (activeTab === 0) {
        // Office tab submission
        if (!selectedLocation && !newLocation.trim()) {
          toast.error("Please select or enter a location first");
          setIsSubmitting(false);
          return;
        }

        if (!newOffice.trim()) {
          toast.error("Please enter an office name");
          setIsSubmitting(false);
          return;
        }

        const locationValue = selectedLocation || newLocation.trim();
        const apiData = {
          location: typeof locationValue === 'string' ? locationValue : locationValue.name,
          office: newOffice.trim(),
        };

        const response = await axios.post(
          `${process.env.REACT_APP_API_BASE_URL}/profile/create-office-and-role`,
          apiData
        );

        if (response.status === 200) {
          const message = response.data?.message ||
            response.data?.msg ||
            response.message ||
            "Office added successfully!";
          toast.success(message);
          setNewOffice("");
          setNewLocation("");
          setSelectedLocation(null);
          setHasLocationInput(false);
        }

      } else if (activeTab === 1) {
        // Role tab submission
        if (!newRole.trim()) {
          toast.error("Please enter a role name");
          setIsSubmitting(false);
          return;
        }

        // Check if role already exists
        const roleExists = allRoles.some(role =>
          role.name.toLowerCase() === newRole.trim().toLowerCase()
        );

        if (roleExists) {
          toast.error("This role already exists. Please enter a unique role name.");
          setIsSubmitting(false);
          return;
        }

        const apiData = {
          role: newRole.trim(),
        };

        const response = await axios.post(
          `${process.env.REACT_APP_API_BASE_URL}/profile/create-office-and-role`,
          apiData
        );

        if (response.status === 200) {
          const message = response.data?.message ||
            response.data?.msg ||
            response.message ||
            "Role added successfully!";
          toast.success(message);
          setNewRole("");
        }
      }

    } catch (error) {
      console.error("Error submitting data:", error);
      const errorMessage = error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Failed to submit data";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderOfficeTab = () => (
    <div className="mb-4">
      <Typography variant="h6" gutterBottom>Add Office to Location</Typography>

      <div className="mb-3">
        <label className="form-label fw-bold">Select or Enter Location</label>

        <div className="mb-3">
          <label className="form-label">Enter New Location</label>
          <input
            type="text"
            className="form-control"
            placeholder="Enter new location name"
            value={newLocation}
            onChange={handleLocationInputChange}
            disabled={!!selectedLocation || isSubmitting}
          />
          <small className="text-muted">Enter a new location if it doesn't exist in the dropdown</small>
        </div>

        <div className="mb-3">
          <label className="form-label">Or Select Existing Location</label>
          <Autocomplete
            options={locations}
            value={selectedLocation}
            getOptionLabel={(option) => option || ""}
            onChange={handleDropdownSelect}
            disabled={hasLocationInput || isSubmitting}
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={hasLocationInput ?
                  "Clear location input to enable selection" :
                  "Search / Select Location"}
                size="small"
                fullWidth
              />
            )}
          />
          <small className="text-muted">Select from existing locations</small>
        </div>
      </div>

      <div className="mb-4">
        <label className="form-label fw-bold">Office Name</label>
        <input
          type="text"
          className="form-control mb-3"
          placeholder="Enter office name"
          value={newOffice}
          onChange={(e) => setNewOffice(e.target.value)}
          disabled={isSubmitting}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting || !newOffice.trim() || (!selectedLocation && !newLocation.trim())}
          fullWidth
          sx={{ mt: 2 }}
        >
          {isSubmitting ? "Adding..." : "Add Office"}
        </Button>
      </div>

      {selectedLocation && (
        <div className="mt-4">
          <Typography variant="h6" gutterBottom>
            Offices in {selectedLocation.name}
          </Typography>
          {filteredOffices.length === 0 ? (
            <Typography color="text.secondary">No offices in this location yet</Typography>
          ) : (
            filteredOffices.map((office) => (
              <div
                key={office.id}
                className="d-flex justify-content-between align-items-center mb-2 p-2 border rounded"
              >
                <span>{office.name}</span>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={() => deleteOffice(office.id)}
                  disabled={isSubmitting}
                >
                  <FontAwesomeIcon icon={faTrash} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderRoleTab = () => (
    <div className="mb-4">
      <Typography variant="h6" gutterBottom>Add New Role</Typography>

      <div className="mb-4">
        <label className="form-label fw-bold">Role Name</label>
        <input
          type="text"
          className="form-control mb-2"
          placeholder="Enter role name (e.g., Admin, Manager, Staff)"
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          disabled={isSubmitting}
        />
        <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
          Role must be unique
        </Typography>
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting || !newRole.trim()}
          fullWidth
          sx={{ mt: 2 }}
        >
          {isSubmitting ? "Adding..." : "Add Role"}
        </Button>
      </div>


    </div>
  );



  console.log("locations are", locations);

  return (
    <Modal open={showAdminPanel} onClose={handleCloseAdminPanel}>
      <Box sx={modalStyle}>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <Typography variant="h5">Admin Management</Typography>
          <IconButton onClick={handleCloseAdminPanel}>
            <FontAwesomeIcon icon={faXmark} />
          </IconButton>
        </div>

        {/* TABS */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            aria-label="admin management tabs"
            centered
          >
            <Tab label="Office" />
            <Tab label="Role" />
          </Tabs>
        </Box>

        <form onSubmit={handleSubmit}>
          {activeTab === 0 && renderOfficeTab()}
          {activeTab === 1 && renderRoleTab()}
        </form>
      </Box>
    </Modal>
  );
};

export default AdminManagementModal;