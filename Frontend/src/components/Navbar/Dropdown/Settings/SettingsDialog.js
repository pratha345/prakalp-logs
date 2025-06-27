import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Dialog, DialogTitle, DialogContent, Button } from '@mui/material';
import './SettingsDialog.css';
import { Buffer } from 'buffer';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import DisabledByDefaultIcon from '@mui/icons-material/DisabledByDefault';
import axios from 'axios';
import { toast } from 'react-toastify';
import { getUserDataFromToken } from '../../../../utils/tokenUtils';

const SettingsDialog = ({ open, onClose, onApply, onSaveFetchProjects }) => {
    const location = useLocation();
    const currentRoute = location.pathname;
    const [activeLink, setActiveLink] = useState('pv');
    const [checkedValues, setCheckedValues] = useState([0, 1, 2, 3, 4]);


    const token = localStorage.getItem('token');
    const userData = getUserDataFromToken();


    useEffect(() => {
        if (open) {
            const savedFilter = JSON.parse(localStorage.getItem('filterState')) || { pv: [0, 1, 2, 3, 4] };
            setCheckedValues(savedFilter[activeLink] || []);


        }
    }, [open, activeLink]);

    const handleClose = () => {
        onClose();
    };

    const handleClick = (id) => {
        setActiveLink(id);
    };

    const handleCheckboxChange = (value) => {
        const index = checkedValues.indexOf(value);
        if (index === -1) {
            setCheckedValues([...checkedValues, value]); // Add to checkedValues if not already present
        } else {
            setCheckedValues(checkedValues.filter((val) => val !== value)); // Remove from checkedValues if already present
        }
    };

    const handleSave = () => {

        const token = localStorage.getItem('token');
        const data = {
            token: token,
            projshowval: activeLink === 'pv' ? checkedValues : null,
            projshowval2: activeLink === 'pv2' ? checkedValues.filter(v => v !== 0) : null,
            projshowval_pv: activeLink === 'ev' ? checkedValues : null
        };
        axios.post(`${process.env.REACT_APP_API_BASE_URL}/updateProjectSorting`, data)
            .then(response => {
                if (response.data.message === 'Success') {
                    const filterState = JSON.parse(localStorage.getItem('filterState')) || {};
                    filterState[activeLink] = checkedValues;
                    localStorage.setItem('filterState', JSON.stringify(filterState));
                    if (userData.Type !== 'Employee') {
                        localStorage.setItem('filterStateAdmin', JSON.stringify(filterState));
                    }
                    setTimeout(() => toast.success('Projects sorted successfully !'), 1700);
                    setTimeout(onClose, 2500);
                }
            })
            .catch(error => {
                console.error('Error updating project sorting:', error);
                toast.error('Error in updating project sorting.');
            });


        onSaveFetchProjects();

    };

    const [selectedValue, setSelectedValue] = useState('no'); // Default value

    if (!open) return null; // Don't render the dialog if it's not open

    const handleRadioChange = (event) => {
        setSelectedValue(event.target.value); // Update selected value on radio button change
    };

    const handleApplyClick = () => {
        onApply(selectedValue); // Call the onApply handler with the selected value
    };


    return (
        <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
            <DialogTitle
                id="addnewtask"
                style={{
                    textAlign: "left",
                    fontFamily: "Nunito",
                    color: "#4e73df",
                    fontWeight: 700,
                    fontSize: "30px",
                    padding: "0",
                }}
            >
                <span style={{ marginLeft: "15px" }}>Setting</span>
                <DisabledByDefaultIcon
                    onClick={handleClose}
                    style={{
                        float: "right",
                        cursor: "pointer",
                        color: "red",
                        fontSize: "40px",
                    }}
                />
                <hr
                    style={{
                        marginLeft: "0",
                        color: "#e5e8e8",
                        backgroundColor: "#e5e8e8",
                    }}
                />
            </DialogTitle>

            <DialogContent style={{ padding: 0 }}>
                <div
                    className="modal-body"
                    style={{
                        display: "flex",
                        flexWrap: "wrap",
                        flexDirection: "row",
                        width: "100%",
                    }}
                >
                    {/* Sidebar */}
                    <div
                        style={{
                            flex: "0 0 100%",
                            maxWidth: "100%",
                            padding: "0.5rem",
                            background: "#f8f9fa",
                            borderBottom: "1px solid #ffc107",
                        }}
                    >
                        <ul
                            style={{
                                display: "flex",
                                flexDirection: "row",
                                flexWrap: "wrap",
                                gap: "1rem",
                                listStyle: "none",
                                margin: 0,
                                padding: 0,
                            }}
                        >
                            {[
                                { id: "pv", label: "Overview - Task" },
                                { id: "ev", label: "Overview - Employee" },
                                { id: "pv2", label: "Overview - Project" },
                            ].map(({ id, label }) => (
                                <li key={id}>
                                    <a
                                        href={`#${id}`}
                                        className={`nav-link pge ${activeLink === id ? "active" : ""
                                            }`}
                                        onClick={() => handleClick(id)}
                                        style={{
                                            padding: "0.5rem 1rem",
                                            backgroundColor: activeLink === id ? "#ffc107" : "#e9ecef",
                                            borderRadius: "5px",
                                            textDecoration: "none",
                                            fontWeight: 500,
                                            color: "#000",
                                            fontSize: "14px",
                                        }}
                                    >
                                        {label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Content Panel */}
                    <div
                        style={{
                            flex: "1 1 100%",
                            maxHeight: "70vh",
                            overflowY: "auto",
                            padding: "1rem",
                        }}
                    >
                        {["pv", "ev", "pv2"].map((sectionId) => (
                            <div
                                key={sectionId}
                                id={sectionId}
                                style={{
                                    display: activeLink === sectionId ? "block" : "none",
                                }}
                            >
                                {/* Card: Show Projects */}
                                <div
                                    className="card"
                                    style={{
                                        border: "1px solid #ffc107",
                                        marginBottom: "1rem",
                                    }}
                                >
                                    <div
                                        className="card-header"
                                        style={{ padding: "0.5rem", fontWeight: "bold" }}
                                    >
                                        Show projects by
                                    </div>
                                    <div className="card-body" style={{ padding: "1rem" }}>
                                        <div
                                            style={{
                                                display: "flex",
                                                flexWrap: "wrap",
                                                gap: "0.5rem",
                                            }}
                                        >
                                            {[
                                                { label: "New", color: "white", value: 0 },
                                                { label: "Planning", color: "#ADD8E6", value: 1 },
                                                { label: "Execution", color: "#ffff00ad", value: 2 },
                                                { label: "Last Lap", color: "#ff8d00b8", value: 3 },
                                                { label: "Complete", color: "#04ff00b8", value: 4 },
                                            ].map(({ label, color, value }) => (
                                                <div className="form-check" key={`${sectionId}_${value}`}>
                                                    <input
                                                        className="form-check-input"
                                                        type="checkbox"
                                                        value={value}
                                                        id={`${sectionId}_checkbox_${value}`}
                                                        checked={checkedValues.includes(value)}
                                                        onChange={() => handleCheckboxChange(value)}
                                                        style={{ marginTop: "0.5rem" }}
                                                    />
                                                    <label
                                                        className="form-check-label"
                                                        htmlFor={`${sectionId}_checkbox_${value}`}
                                                        style={{
                                                            backgroundColor: color,
                                                            padding: "0.25rem 0.5rem",
                                                            borderRadius: "1rem",
                                                            marginLeft: "0.25rem",
                                                            fontSize: "14px",
                                                        }}
                                                    >
                                                        {label}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                        <button
                                            onClick={handleSave}
                                            style={{
                                                marginTop: "1rem",
                                                backgroundColor: "green",
                                                color: "white",
                                                border: "none",
                                                padding: "0.5rem 1rem",
                                                borderRadius: "5px",
                                                cursor: "pointer",
                                            }}
                                        >
                                            Apply
                                        </button>
                                    </div>
                                </div>

                                {/* Optional Section */}
                                {sectionId === "ev" &&
                                    userData.Type !== "Employee" &&
                                    currentRoute === "/employeeOverview" && (
                                        <div
                                            className="card"
                                            style={{
                                                border: "1px solid #ffc107",
                                                marginBottom: "1rem",
                                            }}
                                        >
                                            <div
                                                className="card-header"
                                                style={{ padding: "0.5rem", fontWeight: "bold" }}
                                            >
                                                Show Disabled Employee
                                            </div>
                                            <div className="card-body" style={{ padding: "1rem" }}>
                                                <div style={{ display: "flex", gap: "1rem" }}>
                                                    {["yes", "no"].map((val) => (
                                                        <div key={val} className="form-check">
                                                            <input
                                                                className="form-check-input"
                                                                type="radio"
                                                                name="employeeShowAll"
                                                                value={val}
                                                                id={`employeeShowAll_${val}`}
                                                                onChange={handleRadioChange}
                                                                checked={selectedValue === val}
                                                            />
                                                            <label
                                                                className="form-check-label"
                                                                htmlFor={`employeeShowAll_${val}`}
                                                                style={{
                                                                    backgroundColor: "#e9ecef",
                                                                    padding: "0.25rem 0.5rem",
                                                                    borderRadius: "1rem",
                                                                    marginLeft: "0.25rem",
                                                                    fontSize: "14px",
                                                                }}
                                                            >
                                                                {val.toUpperCase()}
                                                            </label>
                                                        </div>
                                                    ))}
                                                </div>
                                                <button
                                                    onClick={handleApplyClick}
                                                    style={{
                                                        marginTop: "1rem",
                                                        backgroundColor: "green",
                                                        color: "white",
                                                        border: "none",
                                                        padding: "0.5rem 1rem",
                                                        borderRadius: "5px",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    Apply
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                {/* Placeholder Section */}
                                <div
                                    className="card"
                                    style={{ border: "1px solid #ffc107", marginBottom: "1rem" }}
                                >
                                    <div
                                        className="card-header"
                                        style={{ padding: "0.5rem", fontWeight: "bold" }}
                                    >
                                        Process to create project
                                    </div>
                                    <div className="card-body" style={{ minHeight: "3rem" }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default SettingsDialog;
