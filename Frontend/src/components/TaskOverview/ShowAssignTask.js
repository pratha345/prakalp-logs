import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle
} from '@mui/material';
import { decryptToken } from '../../utils/tokenUtils';
import "../../assets/styles/ShowAssignTask.css";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRectangleXmark } from '@fortawesome/free-solid-svg-icons';

function ShowAssignTask({ projectName, taskDate, onClose }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('');
  const [userId, setUserId] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    
    if (token) {
      const decodedData = decryptToken(token);
      if (decodedData) {
        setUserRole(decodedData.Type);
        setUserId(decodedData.id);
      }
    }
  }, []);

  useEffect(() => {
    const fetchTasks = async () => {
      if (!userRole || !projectName || !taskDate) {
        console.error('Missing required parameters for API request.');
        return;
      }
      try {
        const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/showAssignTask`, {
          params: { 
            role: userRole, 
            projectName, 
            taskDate, 
            ...(userRole === 'Employee' && { id: userId })
          },
        });
        setTasks(response.data.data);
      } catch (error) {
        console.error('Error fetching assigned tasks:', error);
      } finally {
        setLoading(false);
      }
    };

    if (userRole) {
      fetchTasks();
    }
  }, [projectName, userRole, userId, taskDate]);

  return (
    <Dialog open={true} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle className="dialog-title">Assigned Tasks</DialogTitle>
      <DialogContent>
        {loading ? (
          <p>Loading...</p>
        ) : tasks.length === 0 ? (
          <p>No assigned tasks found.</p>
        ) : (
          <div className="table-container1">
                        <FontAwesomeIcon icon={faRectangleXmark} className="close-icon1"onClick={onClose} />
            <table className="custom-table1">
              <thead>
                <tr>
                  {userRole !== 'Employee' && <th>Assigned To</th>}
                  <th>Task</th>
                  <th>Activity</th>
                  <th>Logs</th>
                  <th>Planned</th>
                  <th>Actual</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task, index) => (
                  <tr key={index}>
                    {userRole !== 'Employee' && <td>{task.Nickname}</td>}
                    <td>{task.Task}</td>
                    <td>{task.Activity}</td>
                    <td>{task.Logs}</td>
                    <td>{task.Planned}</td>
                    <td>{task.Actual}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
      {/* <DialogActions>
        <Button onClick={onClose} color="primary">Close</Button>
      </DialogActions> */}
    </Dialog>
  );
}

export default ShowAssignTask;
