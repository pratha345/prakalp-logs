import { useState } from "react";
import {
  Modal,
  Box,
  Typography,
  IconButton,
  Button,
  TextField,
  Chip,
  Stack,
  Tabs,
  Tab,
} from "@mui/material";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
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
  locations,
  setLocations,
  offices,
  setOffices,
  roles,
  setRoles
}) => {
  const [newLocation, setNewLocation] = useState("");
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [newOffice, setNewOffice] = useState("");
  const [newRole, setNewRole] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  // Ensure locations is always an array of objects with name property
  const normalizedLocations = Array.isArray(locations)
    ? locations.map(loc => typeof loc === 'string' ? { name: loc } : loc)
    : [];

  const handleCloseAdminPanel = () => {
    setNewOffice("");
    setNewLocation("");
    setNewRole("");
    setSelectedLocation(null);
    setShowAdminPanel(false);
    setActiveTab(0);
  };

  // Handle chip selection
  const handleChipSelect = (location) => {
    if (selectedLocation?.name === location.name) {
      // Deselect if same chip is clicked
      setSelectedLocation(null);
      setNewLocation(""); // Clear input field when deselecting
    } else {
      setSelectedLocation(location);
      setNewLocation(location.name); // Display selected location in input field
    }
  };

  // Handle custom location input change
  const handleCustomLocationChange = (e) => {
    const value = e.target.value;
    setNewLocation(value);

    // Check if the typed value matches any existing location
    const matchingLocation = normalizedLocations.find(
      location => location.name.toLowerCase() === value.trim().toLowerCase()
    );

    if (matchingLocation) {
      // If typing matches an existing location, select it
      setSelectedLocation(matchingLocation);
    } else {
      // If not matching or empty, clear selection
      setSelectedLocation(null);
    }
  };

  // Check if the input value matches any existing location
  const isExistingLocation = newLocation.trim() !== "" &&
    normalizedLocations.some(location =>
      location.name.toLowerCase() === newLocation.trim().toLowerCase()
    );

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (activeTab === 0) {
        // Office tab submission
        const locationToUse = newLocation.trim();

        if (!locationToUse) {
          toast.error("Please select or enter a location first");
          setIsSubmitting(false);
          return;
        }

        if (!newOffice.trim()) {
          toast.error("Please enter an office name");
          setIsSubmitting(false);
          return;
        }

        const apiData = {
          location: locationToUse,
          office: newOffice.trim(),
        };

        const response = await axios.post(
          `${process.env.REACT_APP_API_BASE_URL}/profile/create-office-and-role`,
          apiData
        );

        if (response.status === 200) {
          const { location, office } = apiData;

          // Check if location already exists (case insensitive)
          const locationExists = normalizedLocations.some(
            loc => loc.name.toLowerCase() === location.toLowerCase()
          );

          // Add location if new
          if (!locationExists) {
            setLocations(prev => {
              const newLocations = [...prev];
              // Handle both string and object formats
              if (newLocations.length > 0 && typeof newLocations[0] === 'string') {
                newLocations.push(location);
              } else {
                newLocations.push({ name: location });
              }
              return newLocations;
            });
          }

          const officeExists = offices.some(
            o => (typeof o === 'string' ? o.toLowerCase() : o.nickname.toLowerCase()) === newOffice.trim().toLowerCase()
          );

          if (!officeExists) {
            setOffices(prev => [...prev, { nickname: newOffice.trim() }]);
          }

          toast.success("Office added successfully!");
          setNewOffice("");
          setNewLocation("");
          setSelectedLocation(null);
        }

      } else if (activeTab === 1) {
        // Role tab submission
        if (!newRole.trim()) {
          toast.error("Please enter a role name");
          setIsSubmitting(false);
          return;
        }

        // Check if role already exists (case insensitive)
        const roleExists = roles.some(role => {
          const roleName = typeof role === 'string' ? role : role.name;
          return roleName.toLowerCase() === newRole.trim().toLowerCase();
        });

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
          setRoles(prev => [
            ...prev,
            { id: Date.now(), name: newRole.trim() }
          ]);

          toast.success("Role added successfully!");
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
      <Typography
        variant="h6"
        gutterBottom
        sx={{ textAlign: 'center', fontWeight: 'semi-bold' }}
      >
        Add Office to Location
      </Typography>

      <div className="mb-3">
        <div className="mb-4">
          <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
            Enter Location
          </Typography>

          <TextField
            fullWidth
            size="small"
            placeholder="Type a location name or select from below"
            value={newLocation}
            onChange={handleCustomLocationChange}
            disabled={isSubmitting}
            error={isExistingLocation && !selectedLocation}
            helperText={isExistingLocation && !selectedLocation ?
              "This location already exists. Please select it from the chips below or use a different name." :
              ""}
            sx={{ mb: 2 }}
          />

          {normalizedLocations.length > 0 && (
            <>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Existing Locations (Click to select):
              </Typography>
              <Stack direction="row" spacing={0} sx={{ mb: 1, flexWrap: 'wrap', gap: 1 }}>
                {normalizedLocations.map((location, index) => (
                  <Chip
                    key={index}
                    label={location.name}
                    onClick={() => handleChipSelect(location)}
                    color={selectedLocation?.name === location.name ? "primary" : "default"}
                    variant={selectedLocation?.name === location.name ? "filled" : "outlined"}
                    disabled={isSubmitting}
                    sx={{
                      cursor: 'pointer',
                      '&:hover': {
                        backgroundColor: selectedLocation?.name === location.name ?
                          'primary.main' : 'action.hover'
                      }
                    }}
                  />
                ))}
              </Stack>
            </>
          )}
        </div>
      </div>

      <div>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
          Office Name
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="Enter office name"
          value={newOffice}
          onChange={(e) => setNewOffice(e.target.value)}
          disabled={isSubmitting}
          sx={{ mb: 1 }}
        />

        <Button
          type="submit"
          variant="contained"
          disabled={
            isSubmitting ||
            !newOffice.trim() ||
            !newLocation.trim() ||
            (isExistingLocation && !selectedLocation)
          }
          fullWidth
          size="large"
        >
          {isSubmitting ? "Adding..." : "Add Office"}
        </Button>
      </div>
    </div>
  );

  const renderRoleTab = () => (
    <div className="mb-4">
      <Typography
        variant="h6"
        gutterBottom
        sx={{ textAlign: 'center', fontWeight: 'bold' }}
      >
        Add New Role
      </Typography>

      <div className="mb-4">
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
          Role Name
        </Typography>
        <TextField
          fullWidth
          size="small"
          placeholder="Enter role name (e.g., Admin, Manager, Staff)"
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          disabled={isSubmitting}
          sx={{ mb: 1 }}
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

  return (
    <Modal open={showAdminPanel} onClose={handleCloseAdminPanel}>
      <Box sx={modalStyle}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', mb: 0, position: 'relative' }}>
          <Typography
            variant="h4"
            sx={{
              textAlign: 'center',
              flex: 1,
            }}
          >
            Admin Management
          </Typography>
          <IconButton
            onClick={handleCloseAdminPanel}
            sx={{
              position: 'absolute',
              right: 0,
              top: '50%',
              transform: 'translateY(-50%)'
            }}
          >
            <FontAwesomeIcon icon={faXmark} />
          </IconButton>
        </Box>

        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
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