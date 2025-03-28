import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, IconButton } from '@mui/material';
import { Card, CardContent, CircularProgress, Typography } from '@mui/material';
import { getUserDataFromToken } from '../../utils/tokenUtils';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRectangleXmark } from '@fortawesome/free-solid-svg-icons';
import "./PendingTask.css"; // Importing CSS for styling

const PendingTask = ({ onClose }) => {
    const [todaysTasks, setTodaysTasks] = useState([]);
    const [pendingTasks, setPendingTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const navigate = useNavigate();

    const userData = getUserDataFromToken();
    const userId = userData?.id;
    const Name = userData?.Name;

    useEffect(() => {
        const fetchTasks = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) throw new Error("Token is missing");

                const [todaysResponse, pendingResponse] = await Promise.all([
                    fetch(`${process.env.REACT_APP_API_BASE_URL}/getTodaysTasks`, {
                        method: "GET",
                        headers: { "Content-Type": "application/json", "Authorization": token }
                    }),
                    fetch(`${process.env.REACT_APP_API_BASE_URL}/getPendingTasks`, {
                        method: "GET",
                        headers: { "Content-Type": "application/json", "Authorization": token }
                    })
                ]);

                if (!todaysResponse.ok || !pendingResponse.ok) throw new Error("Failed to fetch tasks");

                setTodaysTasks(await todaysResponse.json());
                setPendingTasks(await pendingResponse.json());
            } catch (err) {
                setError("Failed to fetch tasks: " + err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchTasks();
    }, [userId, Name]);

    if (loading) return <CircularProgress style={{ display: 'block', margin: '20px auto' }} />;
    if (error) return <Typography color="error" align="center" mt={2}>{error}</Typography>;

    return (
        <div className="popup-overlay">
            <div className="popup-container">
            <div className="popup-close-container">
                    {/* <IconButton className="popup-close" onClick={onClose}>
                        <FontAwesomeIcon icon={faTimes} size="lg" />
                    </IconButton> */}
                        <FontAwesomeIcon icon={faRectangleXmark} className="close-icon2"onClick={onClose} />
                </div>

                {/* Today's Tasks */}
                <Card variant="outlined" className="popup-card">
                    <CardContent>
                        <Typography variant="h6" gutterBottom>Today's Tasks</Typography>
                        <TableContainer component={Paper} className="scrollable-table">
                            <Table className="custom-table">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Project</TableCell>
                                        <TableCell>Task</TableCell>
                                        <TableCell>Activity</TableCell>
                                        <TableCell>Required Time</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {todaysTasks.map((task, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{task.Project}</TableCell>
                                            <TableCell>{task.Task}</TableCell>
                                            <TableCell>{task.Activity}</TableCell>
                                            <TableCell>{task.Required}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>

                {/* Pending Tasks */}
                <Card variant="outlined" className="popup-card">
                    <CardContent>
                        <Typography variant="h6" gutterBottom>Pending Tasks</Typography>
                        <TableContainer component={Paper} className="scrollable-table">
                            <Table className="custom-table">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Date</TableCell>
                                        <TableCell>Project Name</TableCell>
                                        <TableCell>Task Name</TableCell>
                                        <TableCell>Required Time</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {pendingTasks.map((task, index) => (
                                        <TableRow key={index}>
                                            <TableCell>{task.Assigned_Date}</TableCell>
                                            <TableCell>{task.projectName}</TableCell>
                                            <TableCell>{task.TaskName}</TableCell>
                                            <TableCell>{task.Required_Time}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default PendingTask;
