import React, { useState, useCallback,useEffect } from 'react';
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, CircularProgress, Grid
} from '@mui/material';
import axios from 'axios';

const LogsDownloadPopup = ({ open, handleClose }) => { 


  // const [fromDate, setFromDate] = useState('');
  // const [toDate, setToDate] = useState('');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  

  const getDefaultDates = () => {
    const currentDate = new Date();
    
    // Get first day of the previous month
    const firstDayLastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    
    // Get last day of the previous month
    const lastDayLastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0);
  
    // Format as YYYY-MM-DD (avoid timezone issues)
    const formatDate = (date) => {
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0'); // Ensure 2-digit month
      const dd = String(date.getDate()).padStart(2, '0'); // Ensure 2-digit day
      return `${yyyy}-${mm}-${dd}`;
    };
  
    return {
      from: formatDate(firstDayLastMonth),
      to: formatDate(lastDayLastMonth),
    };
  };
  
  
  
  const { from, to } = getDefaultDates();
  const [fromDate, setFromDate] = useState(from);
  const [toDate, setToDate] = useState(to);
  

// Set default dates when the component mounts
useEffect(() => {
  const { from, to } = getDefaultDates();
  setFromDate(from);
  setToDate(to);
}, []);

const fetchLogs = useCallback(async () => {
  if (!fromDate || !toDate) {
    alert('Please select both From Date and To Date');
    return;
  }
  if (new Date(fromDate) > new Date(toDate)) {
    alert('From Date cannot be greater than To Date');
    return;
  }
  setLoading(true);
  try {
    const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/logsDownload`, {
      params: { fromDate, toDate },
    });
    setLogs(response.data);
  } catch (error) {
    console.error('Error fetching logs:', error);
    alert('Failed to fetch logs. Please try again.');
  } finally {
    setLoading(false);
  }
}, [fromDate, toDate]);

const handleDownload = useCallback(async () => {
  if (!fromDate || !toDate) {
    alert('Please select both From Date and To Date before downloading');
    return;
  }

  // Extract year and month from fromDate
  const fromMonthYear = new Date(fromDate).toLocaleString('default', { month: 'long', year: 'numeric' });

  setDownloading(true);
  try {
    const response = await axios.get(`${process.env.REACT_APP_API_BASE_URL}/logsDownload`, {
      params: { fromDate, toDate, format: 'excel' },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `logs_${fromMonthYear}.xlsx`); // Naming the file dynamically
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clear logs after download
    setLogs([]);
  } catch (error) {
    console.error('Download failed:', error);
    alert('Failed to download logs');
  } finally {
    setDownloading(false);
  }
}, [fromDate, toDate]);


const handleClosePopup = () => {
  setLogs([]); // Clear logs when closing the popup
  handleClose(); // Call the original close function
};

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="lg" fullWidth>
      <DialogTitle style={{ textAlign: 'center',fontWeight: 'bold' }}>Logs Download</DialogTitle>
      <DialogContent>
        <Paper variant="outlined" sx={{ padding: 2, marginBottom: 2, borderRadius: 2, border: '1px solid #ccc' }}>
        <Grid container spacing={2} alignItems="center">
            <Grid item xs={4}>
              <TextField
                label="From Date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
            </Grid>
            <Grid item xs={4}>
              <TextField
                label="To Date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
            </Grid>
            <Grid item xs={4}>
              <Button 
                variant="contained" 
                onClick={fetchLogs} 
                disabled={loading} 
                sx={{ width: '170px', height: '54px' }} // Fixed size
              >
                {loading ? <CircularProgress size={20} /> : 'Fetch Logs'}
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {/* Table with Sticky Header, Background Color, and Borders */}
        <TableContainer component={Paper} sx={{ maxHeight: 400, overflow: 'auto', marginTop: '20px', border: '1px solid #ccc' }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                {['Date', 'Employee', 'Project', 'Task', 'Activity', 'Logs', 'Required', 'Actual'].map((header) => (
                  <TableCell key={header} sx={{ fontWeight: 'bold', backgroundColor: '#a7d4f3', border: '1px solid #ddd',textAlign:'center' }}>
                    {header}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.length > 0 ? (
                logs.map((log, index) => (
                  <TableRow key={index}>
                   <TableCell sx={{ border: '1px solid #ddd' }}>
                      {new Date(log.Date).toLocaleDateString('en-GB')}
                    </TableCell>
                    <TableCell sx={{ border: '1px solid #ddd' }}>{log.Employee}</TableCell>
                    <TableCell sx={{ border: '1px solid #ddd' }}>{log.Project}</TableCell>
                    <TableCell sx={{ border: '1px solid #ddd' }}>{log.Task}</TableCell>
                    <TableCell sx={{ border: '1px solid #ddd' }}>{log.Activity}</TableCell>
                    <TableCell sx={{ border: '1px solid #ddd' }}>{log.Logs}</TableCell>
                    <TableCell sx={{ border: '1px solid #ddd' }}>{log.Required}</TableCell>
                    <TableCell sx={{ border: '1px solid #ddd' }}>{log.Actual}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    {loading ? <CircularProgress size={24} /> : 'No logs found'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>
      <DialogActions>
        <Button 
          onClick={handleDownload} 
          variant="contained" 
          color="primary" 
          disabled={downloading}
        >
          {downloading ? <CircularProgress size={20} /> : 'Download Excel'}
        </Button>
        <Button onClick={handleClosePopup} variant="outlined" color="danger">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}; 

export default LogsDownloadPopup;
