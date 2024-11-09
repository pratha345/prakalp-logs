import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Dialog, DialogTitle, DialogContent, DialogActions, TextField, FormControl, InputLabel, Select, MenuItem, Checkbox, FormControlLabel, InputAdornment, IconButton, } from '@mui/material';
import Button from '@mui/material/Button';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { toast } from 'react-toastify';
import DeleteEmployeePopup from '../../../EmployeeOverview/DeleteEmployeePopup'; // Assuming this exists
import { useDispatch } from 'react-redux';
import { openAddProjectModal } from '../../../../services/redux/AddEmployeeSlice';
import { getUserDataFromToken } from '../../../../utils/tokenUtils';

const EditEmployee = ({
  openEditEmployeeModal,
  handleCloseEditEmployeeModal,
  openFromEmployeeOverview,
  handleCloseFromEmployeeOverview,employee
}) => {
  const dispatch = useDispatch();
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [employees, setEmployees] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [showPasswordFields, setShowPasswordFields] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const userData = getUserDataFromToken();
  const [loadingAccessData, setLoadingAccessData] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(0);
  const [openDeletePopup, setOpenDeletePopup] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    Name: '',
    Email: '',
    Type: '',
    Location: '',
    Nickname: '',
    Password: '',
    confirmPassword: '',
    loginusinggmail: 0,
    access: {},
  });

  const pages = [{ PageName: 'Project' }, { PageName: 'Employee' }, { PageName: 'Task' }];

  const handleOpenAddEmployee = () => {
    handleCloseModalForTemplate();
    dispatch(openAddProjectModal(true));
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword); // Toggle the password visibility state
  };

  useEffect(() => {
    // When `employee` prop changes, auto-select and populate the form
    if (employee) {
      setSelectedEmployee(employee.Name);
      setFormData({
        id: employee.id,
        Name: employee.Name,
        Email: employee.Email,
        Type: employee.Type,
        Location: employee.Location,
        Nickname: employee.Nickname,
        Password: employee.loginusinggmail
          ? `${employee.Email.split('@')[0]}@Protovec123`
          : atob(employee.Password),
        confirmPassword: employee.loginusinggmail
          ? `${employee.Email.split('@')[0]}@Protovec123`
          : atob(employee.Password),
        loginusinggmail: employee.loginusinggmail,
        access: {},
      });
      setShowPasswordFields(!employee.loginusinggmail);
    }
  }, [employee]);

  useEffect(() => {
    if (selectedEmployee) {
      const employee = employees.find((emp) => emp.Name === selectedEmployee);
      if (employee) {
        const newPassword = employee.loginusinggmail
          ? `${employee.Email.split('@')[0]}@Protovec123`
          : atob(employee.Password);
        setFormData({
          id: employee.id || '',
          Name: employee.Name || '',
          Email: employee.Email || '',
          Type: employee.Type || '',
          Location: employee.Location || '',
          Nickname: employee.Nickname || '',
          Password: newPassword,
          confirmPassword: newPassword,
          loginusinggmail: employee.loginusinggmail,
          access: {},
        });
        setShowPasswordFields(!employee.loginusinggmail);
      }
    }
  }, [selectedEmployee]);

  useEffect(() => {
    if (formData.id) {
      setLoadingAccessData(true);
      const transformAccessData = (data) => {
        if (!Array.isArray(data)) {
          console.error('Expected data to be an array but received:', data);
          return {};
        }
        return data.reduce((acc, record) => {
          const { AcessTo, acesstype } = record;

          if (!acc[AcessTo]) {
            acc[AcessTo] = { add: false, edit: false, view: false };
          }

          if (acesstype === 0) {
            acc[AcessTo].view = true;
            acc[AcessTo].edit = true;
            acc[AcessTo].add = true;
          } else if (acesstype === 1) {
            acc[AcessTo].view = true;
          } else if (acesstype === 3) {
            acc[AcessTo].edit = true;
            acc[AcessTo].view = true;
          }

          return acc;
        }, {});
      };

      axios
        .get(`${process.env.REACT_APP_API_BASE_URL}/editEmpAccessData`, {
          params: { Empid: formData.id },
        })
        .then((response) => {
          const employeeData = response.data;
          const transformedData = transformAccessData(employeeData);

          setFormData((prevFormData) => ({
            ...prevFormData,
            access: transformedData,
          }));
        })
        .catch((error) => {
          console.error('There was an error fetching the employee access data!', error);
        })
        .finally(() => {
          setLoadingAccessData(false);
        });
    }
  }, [formData.id]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'loginusinggmail') {
      setFormData({
        ...formData,
        [name]: checked ? 1 : 0,
      });
      setShowPasswordFields(!checked);
    } else if (name === 'Type') {
      if (value === 'Admin') {
        const adminAccess = pages.reduce((acc, page) => {
          acc[page.PageName] = { add: true, edit: true, view: true };
          return acc;
        }, {});

        setFormData({
          ...formData,
          [name]: value,
          access: adminAccess,
        });
      } else {
        setFormData({
          ...formData,
          [name]: value,
        });
      }
    } else {
      setFormData({
        ...formData,
        [name]: type === 'checkbox' ? checked : value,
      });
    }
  };

  const handleAccessChange = (pageName, accessType) => {
    setFormData((prevState) => {
      const newAccess = { ...prevState.access };

      if (!newAccess[pageName]) {
        newAccess[pageName] = {};
      }

      const currentStatus = newAccess[pageName][accessType];

      if (accessType === 'add') {
        if (currentStatus) {
          newAccess[pageName].add = false;
        } else {
          newAccess[pageName].add = true;
          newAccess[pageName].edit = true;
          newAccess[pageName].view = true;
        }
      } else if (accessType === 'edit') {
        if (currentStatus) {
          newAccess[pageName].edit = false;
          newAccess[pageName].add = false;
        } else {
          newAccess[pageName].edit = true;
          newAccess[pageName].view = true;
        }
      } else if (accessType === 'view') {
        if (currentStatus) {
          newAccess[pageName].view = false;
          newAccess[pageName].edit = false;
          newAccess[pageName].add = false;
        } else {
          newAccess[pageName].view = true;
        }
      }

      return {
        ...prevState,
        access: newAccess,
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (formData.Password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$.!%*?&])[A-Za-z\d@$!.%*?&]{8,}$/;
    if (!passwordRegex.test(formData.Password)) {
      toast.error(`Password must be in format 'Abc@123'`);
      return;
    }

    const emailDomain = '@protovec.com';
    if (!formData.Email.endsWith(emailDomain)) {
      toast.error(`Email must end with ${emailDomain}`);
      return;
    }

    const pagename = Object.keys(formData.access);
    const pagevalue = pagename.map((page) => {
      if (formData.access[page].add) return 0;
      if (formData.access[page].edit) return 3;
      if (formData.access[page].view) return 1;
      return 2;
    });

    const requestData = {
      Email: formData.Email,
      Password: formData.Password,
      Type: formData.Type,
      selctloc: formData.Location,
      loginusinggmail: formData.loginusinggmail,
      empid: formData.id,
      Name: formData.Name,
      Nickname: formData.Nickname,
      pagename,
      pagevalue,
    };

    axios
      .put(`${process.env.REACT_APP_API_BASE_URL}/updateemployee`, requestData)
      .then(() => {
        toast.success('Employee updated successfully!');
      })
      .catch((error) => {
        toast.error('Employee update failed!');
        console.error('There was an error updating the employee!', error);
      });
  };

  useEffect(() => {
    axios
      .post(`${process.env.REACT_APP_API_BASE_URL}/empDropdown`, {
        token: localStorage.getItem('token'),
      })
      .then((response) => {
        if (Array.isArray(response.data)) {
          setEmployees(response.data);
        } else {
          console.error('Error: Expected an array but got', response.data);
        }
      })
      .catch((error) => {
        console.error('There was an error fetching employees!', error);
      });
  }, []);

  const handleDeletePopup = () => setOpenDeletePopup(true);
  const handleCloseDeletePopup = () => setOpenDeletePopup(false);

  const handleCloseModalForTemplate = () => {
    if (openEditEmployeeModal) {
      handleCloseEditEmployeeModal();
    } else if (openFromEmployeeOverview) {
      handleCloseFromEmployeeOverview();
    }
  };

  return (
    <>
      <Dialog
        open={openEditEmployeeModal || openFromEmployeeOverview}
        onClose={handleCloseModalForTemplate}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Edit Employee</span>
            <Button
              variant="contained"
              color="primary"
              onClick={handleOpenAddEmployee}  // Add your button action here
              style={{ marginLeft: 'auto' }}  // Ensure the button is pushed to the right
            >
              Add Employee
            </Button>
          </div>
        </DialogTitle>
        <DialogContent>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'flex', gap: '2rem', marginTop: '1rem' }}> {/* Parent flex container with gap */}

              {/* Left Column */}
              <div style={{ flex: '1' }}> {/* Left column takes more space */}
                <FormControl fullWidth style={{ marginBottom: '1rem' }}>
                  <InputLabel>Select Employee</InputLabel>
                  <Select
                    label='Select Employee'
                    value={selectedEmployee}
                    onChange={(e) => setSelectedEmployee(e.target.value)}
                    sx={{ '& .MuiSelect-select': { padding: 1 } }}
                  >
                    {employees.map((employee) => (
                      <MenuItem key={employee.id} value={employee.Name}>
                        {employee.Name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  placeholder="Enter Name"
                  variant="outlined"
                  name="Name"
                  label="Name"
                  value={formData.Name}
                  onChange={handleChange}
                  fullWidth
                  required
                  style={{ marginBottom: '1rem' }}
                  InputProps={{
                    inputProps: { style: { padding: '0.6rem' } }
                  }}
                />

                <TextField
                  placeholder="Enter Email"
                  variant="outlined"
                  name="Email"
                  label="Email"
                  value={formData.Email}
                  onChange={handleChange}
                  fullWidth
                  required
                  style={{ marginBottom: '1rem' }}
                  InputProps={{
                    inputProps: { style: { padding: '0.6rem' } }
                  }}
                />

                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <FormControl style={{ flex: 1 }}>
                    <InputLabel>Select Type</InputLabel>
                    <Select label='Select Type' name="Type" value={formData.Type} onChange={handleChange}
                      sx={{ '& .MuiSelect-select': { padding: 1 } }}>
                      <MenuItem value="Admin">Admin</MenuItem>
                      <MenuItem value="Team Leader">Team Leader</MenuItem>
                      <MenuItem value="Employee">Employee</MenuItem>
                    </Select>
                  </FormControl>

                  <FormControl style={{ flex: 1 }}>
                    <InputLabel>Select Location</InputLabel>
                    <Select label='Select Location' name="Location" value={formData.Location} onChange={handleChange}
                      sx={{ '& .MuiSelect-select': { padding: 1 } }}>
                      <MenuItem value="Ratnagiri">Ratnagiri</MenuItem>
                      <MenuItem value="Mumbai">Mumbai</MenuItem>
                    </Select>
                  </FormControl>
                </div>

                <FormControlLabel
                  control={
                    <Checkbox
                      name="loginusinggmail"
                      checked={formData.loginusinggmail === 1}
                      onChange={handleChange}
                    />
                  }
                  label="Login using Gmail"
                  style={{ marginBottom: '1rem' }}
                />

                {showPasswordFields && (
                  <>
                    <TextField
                      placeholder="Enter Password"
                      variant="outlined"
                      name="Password"
                      label="Password"
                      value={formData.Password}
                      onChange={handleChange}
                      fullWidth
                      type={showPassword ? 'text' : 'password'}
                      required
                      style={{ marginBottom: '1rem' }}
                      InputProps={{
                        inputProps: { style: { padding: '0.6rem' } },
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={togglePasswordVisibility}>
                              <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />

                    <TextField
                      placeholder="Confirm Password"
                      variant="outlined"
                      name="confirmPassword"
                      label="Confirm Password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      fullWidth
                      type="password"
                      required
                      style={{ marginBottom: '1rem' }}
                      InputProps={{
                        inputProps: { style: { padding: '0.6rem' } }
                      }}
                    />
                  </>
                )}
              </div>

              {/* Right Column */}
              <div style={{ flex: '1' }}> {/* Right column for Nickname and Access Table */}
                <TextField
                  placeholder="Enter Nickname"
                  variant="outlined"
                  name="Nickname"
                  label="Nickname"
                  value={formData.Nickname}
                  onChange={handleChange}
                  fullWidth
                  required
                  style={{ marginBottom: '1rem' }}
                  InputProps={{
                    inputProps: { style: { padding: '0.6rem' } }
                  }}
                />

                {loadingAccessData ? (
                  <p>Loading Access Data...</p>
                ) : (
                  <>
                    <h6>Access To</h6>
                    <table className="table table-bordered text-dark" id="tableeditsave">
                      <thead className="bg-primary text-white">
                        <tr>
                          <th></th>
                          <th>Add</th>
                          <th>Edit</th>
                          <th>View</th>
                          <th style={{ display: 'none' }}>No Access</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pages.map((page) => (
                          <tr key={page.PageName}>
                            <th className="text-left pagenametable" id={page.PageName}>
                              {page.PageName}
                            </th>
                            <td className="text-center">
                              <input
                                name={page.PageName}
                                className={page.PageName}
                                type="checkbox"
                                value="0"
                                checked={formData.access[page.PageName]?.add || false}
                                onChange={() => handleAccessChange(page.PageName, 'add')}
                                title="add"
                              />
                            </td>
                            <td className="text-center">
                              <input
                                name={page.PageName}
                                className={page.PageName}
                                type="checkbox"
                                value="3"
                                checked={formData.access[page.PageName]?.edit || false}
                                onChange={() => handleAccessChange(page.PageName, 'edit')}
                                title="edit"
                              />
                            </td>
                            <td className="text-center">
                              <input
                                name={page.PageName}
                                className={page.PageName}
                                type="checkbox"
                                value="1"
                                checked={formData.access[page.PageName]?.view || false}
                                onChange={() => handleAccessChange(page.PageName, 'view')}
                                title="view"
                              />
                            </td>
                            <td className="text-center" style={{ display: 'none' }}>
                              <input
                                name={page.PageName}
                                className={page.PageName}
                                type="checkbox"
                                value="2"
                                title="none"
                                checked={!formData.access[page.PageName]?.view &&
                                  !formData.access[page.PageName]?.edit &&
                                  !formData.access[page.PageName]?.add}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            </div>
          </form>
        </DialogContent>
        <DialogActions>
          <Button style={{ backgroundColor: 'red', color: 'white' }} onClick={handleCloseModalForTemplate} color="primary">
            Close
          </Button>
          <Button style={{ backgroundColor: 'red', color: 'white' }} onClick={handleDeletePopup} color="primary">
            Disable
          </Button>
          <Button style={{ backgroundColor: '#1cc88a', color: 'white' }} onClick={handleSubmit} color="primary">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      <DeleteEmployeePopup
        open={openDeletePopup}
        handleClose={handleCloseDeletePopup}
        empid={formData.id}
      />
    </>
  );
};

export default EditEmployee;
