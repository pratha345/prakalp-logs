const db = require('../config/db');
const decryptToken = require('../middleware/decryptToken');
const nodemailer = require('nodemailer');


exports.createTask = (req, res) => {
  // console.log("Received request body:", req.body);

  const {
    ProjectName,
    TaskName,
    Empemail,
    AssignTo,
    islasttask,
    taskdetails,
    hr,
    min,
    assignDate,
    hrAssign,
    minAssign,
    token,
    sendEmail,
  } = req.body;

  if (!ProjectName || !TaskName || !AssignTo || !taskdetails || !token) {
    console.error("Missing required fields:", req.body);
    return res.status(400).json({ message: "Missing required fields" });
  }

  const userData = decryptToken(token);
  //// console.log("Decrypted user data:", userData);

  const AssignBy = userData.id;
  const taskcompletedat = parseInt(hr) * 3600 + parseInt(min) * 60;
  const taskcompleteat_assign = parseInt(hrAssign) * 3600 + parseInt(minAssign) * 60;

  //// console.log("Checking if task already exists...");
  let checkTaskSql = `SELECT TaskName FROM Task WHERE TaskName = ? AND projectName = ?`;

  db.query(checkTaskSql, [TaskName, ProjectName], (err, result) => {
    if (err) {
      console.error("Error checking task existence:", err);
      return res.status(500).json({ message: "Database error", error: err });
    }
    if (result.length > 0) {
      //// console.log("Task with this name already exists in the project.");
      return res.status(400).json({ message: "Task with this name already exists in the project." });
    }
    //// console.log("Task does not exist, proceeding with insertion...");
    checkLastTaskAndInsert();
  });

  function checkLastTaskAndInsert() {
    //// console.log("Checking if last task exists...");
    let sql = `SELECT ProjectName FROM projects WHERE ProjectName = ? AND lasttask = '1'`;

    db.query(sql, [ProjectName], (err, result) => {
      if (err) {
        console.error("Error executing SQL:", err);
        return res.status(500).json({ message: "Database error", error: err });
      }

      if (result.length > 0) {
        const lasttaskchange = req.body.lasttaskchange || 0;
        if (lasttaskchange == 1) {
          //// console.log("Updating last task status...");
          let updateProjectSql = `UPDATE projects SET lasttask = ? WHERE ProjectName = ?`;
          db.query(updateProjectSql, [islasttask, ProjectName], (err, result) => {
            if (err) {
              console.error("Error updating project:", err);
              return res.status(500).json({ message: "Database error", error: err });
            }
            insertTask();
          });
        } else {
          //// console.log("Last Task already exists.");
          return res.status(400).json({ message: "Last Task already exists." });
        }
      } else {
        //// console.log("Updating last task status and inserting task...");
        let updateProjectSql = `UPDATE projects SET lasttask = ? WHERE ProjectName = ?`;
        db.query(updateProjectSql, [islasttask, ProjectName], (err, result) => {
          if (err) {
            console.error("Error updating project:", err);
            return res.status(500).json({ message: "Database error", error: err });
          }
          insertTask();
        });
      }
    });
  }

  function insertTask() {
    //// console.log("Inserting task into database...");
    let insertTaskSql = `INSERT INTO Task (projectName, TaskName, TaskTime, taskDetails, AssignBy, statusby, timetocomplete) VALUES (?, ?, NOW(), ?, ?, ?, ?)`;

    db.query(insertTaskSql, [ProjectName, TaskName, taskdetails, AssignBy, AssignTo, taskcompletedat], (err, result) => {
      if (err) {
        console.error("Error inserting task:", err);
        return res.status(500).json({ message: "Database error", error: err });
      }

      const taskId = result.insertId;
      //// console.log("Task inserted successfully with ID:", taskId);

      let updateProjectSql = `UPDATE projects SET lasttask = ?, taskid = ? WHERE ProjectName = ?`;
      db.query(updateProjectSql, [islasttask, taskId, ProjectName], (err, result) => {
        if (err) {
          console.error("Error updating project with taskid:", err);
          return res.status(500).json({ message: "Database error", error: err });
        }
        handleTaskAssignment(taskId);
      });
    });
  }

  function handleTaskAssignment(taskId) {
    //// console.log("Assigning task to employee...");
    if (Empemail !== "Selectedemp") {
      let insertTaskEmpSql = `INSERT INTO Taskemp (taskid, tasktimeemp, AssignedTo_emp, timetocomplete_emp) VALUES (?, ?, ?, ?)`;
      db.query(insertTaskEmpSql, [taskId, assignDate, AssignTo, taskcompleteat_assign], (err, result) => {
        if (err) {
          console.error("Error inserting task employee:", err);
          return res.status(500).json({ message: "Database error", error: err });
        }
        //// console.log("Task assigned successfully.");
        if (sendEmail) {
          sendEmailNotification(Empemail, TaskName, taskdetails);
        }
        res.json({ message: "Success" });
      });
    } else {
     // console.log("No specific employee assigned.");
      if (sendEmail) {
        sendEmailNotification(Empemail, TaskName, taskdetails);
      }
      res.json({ message: "Success" });
    }
  }

  function sendEmailNotification(Empemail, taskName, taskDetails) {
    //// console.log("Sending email notification to:", Empemail);

    let transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    let mailOptions = {
      from: `Prakalp <${process.env.EMAIL_USER}>`,
      to: `${Empemail}`,
      subject: `New Task Assigned : "${taskName}"`,
      html: `
        <p>Dear Team Member,</p>
        <p>You have been assigned a new task: <strong>${taskName}</strong></p>
        <p><strong>Project Name:</strong> ${ProjectName}</p>
        <p><strong>Task Details:</strong> ${taskDetails}</p>
        <p><strong>Task Completion Deadline:</strong> ${assignDate}</p>
        <p><strong>Expected Completion Time:</strong> ${hrAssign} hour(s) and ${minAssign} minute(s)</p>
        <p>Do not reply to this automated message.</p>
      `,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error("Error sending email:", error);
      } else {
        //// console.log("Email sent:", info.response);
      }
    });
  }
};


exports.taskOverview = (req, res) => {
  const token = req.body.token;
  const is_complete = req.body.is_complete;
  const amc = req.body.amc; // Get the 'amc' filter from the request body
  const internal = req.body.internal; // Get the 'internal' filter from the request body

  if (!token) {
    return res.status(400).send('Token is required');
  }

  const userData = decryptToken(token);
  const U_type = userData.Type;
  const u_id = userData.id;
  let arrselectemptask = [];

  if (U_type === 'Admin') {
    taskCount = 1;
    proceedWithTasks();
  } else {
    // SQL to check if the user has any assigned tasks
    const taskCountQuery = `SELECT COUNT(*) AS taskCount FROM Task t 
                              JOIN Taskemp te ON t.id = te.taskid 
                              WHERE (t.AssignBy = ? OR t.statusBy = ?) 
                              OR te.AssignedTo_emp = ?`;

    db.query(taskCountQuery, [u_id, u_id, u_id], (err, countResults) => {
      if (err) {
        console.error('Error executing task count query:', err.stack);
        return res.status(500).send('Database query error');
      }

      const taskCount = countResults[0].taskCount;

      if (taskCount === 0) {
        return res.status(200).send({ message: 'No Task Assign' }); // If no task assigned
      }

      if (taskCount > 0) {
        proceedWithTasks();
      }
    });
  }

  // Function to get task information based on user type
  function proceedWithTasks() {
    let selectTaskEmpQuery;
    const queryParams = [];

    if (U_type === 'Employee') {
      selectTaskEmpQuery = `SELECT DISTINCT taskid FROM Taskemp WHERE AssignedTo_emp = ?`;
      queryParams.push(u_id);  // Add the user ID only for employees
    } else {
      selectTaskEmpQuery = `SELECT DISTINCT taskid FROM Taskemp`;
    }

    db.query(selectTaskEmpQuery, queryParams, (err, taskResults) => {
      if (err) {
        console.error('Error executing task query:', err.stack);
        return res.status(500).send('Database query error');
      }

      // Map over taskResults to get the taskid array
      arrselectemptask = taskResults.map(row => row.taskid);

      // Call the next function to get project sorting and projects
      getProjSortingAndProjects();
    });
  }

  function getProjSortingAndProjects() {
    const loginQuerySort = `SELECT projsorting FROM Logincrd WHERE id = ?`;
    db.query(loginQuerySort, [u_id], (err, loginResults) => {
      if (err) {
        console.error('Error executing login query:', err.stack);
        return res.status(500).send('Database query error');
      }

      const proj_sort_str = loginResults.length > 0 ? loginResults[0].projsorting : '';
      const proj_sort = proj_sort_str ? proj_sort_str.split(' ') : [];

      let selectProjectQuery;
      let projectFilter = [];

      // Apply filters based on AMC and Internal
      if (amc) {
        projectFilter.push("ProjectName LIKE '%AMC%'"); // Projects where ProjectName contains "AMC"
      }
      if (internal) {
        projectFilter.push("sales_order LIKE 'IO%'"); // Projects where sales_order starts with "IO"
      }

      // Construct the project query with filters
      let filterClause = '';
      if (projectFilter.length > 0) {
        // Combine filters with OR if filters are provided
        filterClause = projectFilter.length > 0 ? `(${projectFilter.join(' OR ')})` : '';
      }

      // Start building the query
      selectProjectQuery = 'SELECT * FROM projects';

      // Check if there are any sorting conditions
      if (proj_sort_str === '') {
        // If no sorting, just add the filter clause if it exists
        if (filterClause) {
          selectProjectQuery += ` WHERE ${filterClause} ORDER BY ProjectName ASC, id ASC, sales_order ASC`;
        } else {
          // If no filter, just add default ordering
          selectProjectQuery += ` ORDER BY ProjectName ASC, id ASC, sales_order ASC`;
        }
      } else {
        // Prepare the status condition
        const sort_Status = proj_sort.map(status => `'${status}'`).join(',');

        // Always include the status filter
        selectProjectQuery += ` WHERE Status IN (${sort_Status})`;

        // If there's an additional filter, combine it with AND
        if (filterClause) {
          selectProjectQuery += ` AND ${filterClause}`;
        }

        // Add the default ordering at the end
        selectProjectQuery += ` ORDER BY ProjectName ASC, id ASC, sales_order ASC`;
      }

      db.query(selectProjectQuery, (err, projectResults) => {
        if (err) {
          console.error('Error executing project query:', err.stack);
          return res.status(500).send('Database query error');
        }

        let response = [];
        let count = 0;
        projectResults.forEach(project => {
          const projectId = project.id;
          const projectName = project.ProjectName;
          const projectSalesOrder = project.sales_order;
          const proj_status = project.Status;
          const projectLastTask = project.lasttask;
          const exactLastTask = project.taskid;

          let selcttask;
          let queryParams;

          // Determine the logic based on role (Admin/Team Leader vs. Employee)
          if (U_type === 'Admin' || U_type === 'Team Leader') {
            // Admin/Team Leader logic
            selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete, 
                                   SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved 
                                   FROM Taskemp te 
                                   JOIN Task p ON te.taskid = p.id 
                                   WHERE p.ProjectName = ? 
                                   GROUP BY te.taskid, p.TaskName 
                                   ORDER BY te.taskid;`;
            queryParams = [projectName]; // Only project name is needed for Admin/Team Leader
          } else {
            // Employee logic
            selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete, 
                                   SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved 
                                   FROM Taskemp te 
                                   JOIN Task p ON te.taskid = p.id 
                                   WHERE te.AssignedTo_emp = ? AND p.ProjectName = ? 
                                   GROUP BY te.taskid, p.TaskName 
                                   ORDER BY te.taskid;`;
            queryParams = [u_id, projectName]; // Both user ID and project name are needed for Employees
          }

          db.query(selcttask, queryParams, (err, taskResults) => {
            if (err) {
              console.error('Error executing task query:', err.stack);
              return res.status(500).send('Database query error');
            }

            let assigntaskpresent = taskResults.length > 0;
            let noofassigntasks = taskResults.length;

            // Prepare task details for each task
            const tasks = taskResults.map(task => ({
              taskId: task.taskid,
              taskempId: task.id,
              taskName: task.TaskName,
              taskGivenTime: task.timetocomplete_emp,
              taskRequiredTime: task.timetocomplete,
              taskActualTime: task.total_actual_time,
              taskDetails: task.taskDetails,
              taskStatus: task.Status,
              taskAproved: task.aproved
            }));

            // Adjust timeQuery based on role
            let timeQuery;
            let timeQueryParams;

            if (U_type === 'Admin' || U_type === 'Team Leader') {
              // Admin/Team Leader logic
              timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken 
                                        FROM Taskemp te 
                                        JOIN Task p ON te.taskid = p.id 
                                        WHERE p.ProjectName = ?`;
              timeQueryParams = [projectName]; // Only project name is needed for Admin/Team Leader
            } else {
              // Employee logic
              timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken 
                                        FROM Taskemp te 
                                        JOIN Task p ON te.taskid = p.id 
                                        WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?`;
              timeQueryParams = [u_id, projectName]; // Both user ID and project name are needed for Employees
            }

            db.query(timeQuery, timeQueryParams, (err, timeResults) => {
              if (err) {
                console.error('Error executing time query:', err.stack);
                return res.status(500).send('Database query error');
              }

              const requiredTime = timeResults[0].required || 0;
              const takenTime = timeResults[0].taken || 0;

              response.push({
                projectId,
                projectName,
                projectSalesOrder,
                assigntaskpresent,
                noofassigntasks,
                proj_status,
                projectLastTask,
                exactLastTask,
                requiredTime,
                takenTime,
                tasks
              });

              count++;
              if (count === projectResults.length) {
                res.json(response);
              }
            });
          });
        });
      });
    });
  }
};

exports.aggViewPATimes = (req, res) => {
  const projectName = req.body.projectName;
  const dates = req.body.dates;

  const sqlGetTaskIds = `
    SELECT id
    FROM Task
    WHERE projectName = ?
  `;

  db.query(sqlGetTaskIds, projectName, (err, taskResults) => {
    if (err) {
     // console.log('Error executing task ID query:', err);
      res.status(500).json({ error: 'Error executing task ID query' });
      return;
    }

    // Extract task IDs from the results
    const taskIds = taskResults.map(result => result.id);

    // Query to get SUMs from Taskemp table based on dates and task IDs
    const sqlGetSums = `
      SELECT SUM(timetocomplete_emp) AS planned,
             SUM(actualtimetocomplete_emp) AS actual
      FROM Taskemp
      WHERE DATE(tasktimeemp) IN (?)
        AND taskid IN (?)
    `;

    db.query(sqlGetSums, [dates, taskIds], (err, sumResults) => {
      if (err) {
       // console.log('Error executing SUM query:', err);
        res.status(500).json({ error: 'Error executing SUM query' });
        return;
      }

      const summary = sumResults[0];
      res.json(summary);
    });
  });
};

exports.indViewPATimes = (req, res) => {
  const projectName = req.body.projectName;
  const dates = req.body.dates;
  const role = req.body.role || 'Employee'; // Default to 'Employee' if not provided
  const id = req.body.id; // Employee's ID for filtering

  const sqlGetTaskIds = `
    SELECT id
    FROM Task
    WHERE projectName = ?
  `;

  db.query(sqlGetTaskIds, projectName, (err, taskResults) => {
    if (err) {
     // console.log('Error executing task ID query:', err);
      res.status(500).json({ error: 'Error executing task ID query' });
      return;
    }

    const taskIds = taskResults.map(result => result.id);

    if (taskIds.length === 0) {
      res.status(404).json({ error: 'No tasks found for the given project' });
      return;
    }

    let sqlGetSums = `
      SELECT 
        te.id, 
        DATE(te.tasktimeemp) AS tasktimeemp, 
        te.taskid, 
        te.AssignedTo_emp AS empid, 
        te.timetocomplete_emp AS planned, 
        te.actualtimetocomplete_emp AS actual,
        te.tasklog AS tasklog,
        t.Status AS Status,
        te.Activity AS Activity
      FROM 
        Taskemp te
      JOIN 
        Task t ON te.taskid = t.id 
      WHERE 
        DATE(tasktimeemp) IN (?) AND taskid IN (?)
    `;

    const queryParams = [dates, taskIds];
    if (role === 'Employee') {
      sqlGetSums += ` AND AssignedTo_emp = ?`;
      queryParams.push(id);
    }

    db.query(sqlGetSums, queryParams, (err, sumResults) => {
      if (err) {
       // console.log('Error executing ind query:', err);
        res.status(500).json({ error: 'Error executing SUM query' });
        return;
      }

      const empIds = sumResults.map(result => result.empid);

      if (empIds.length === 0) {
       // console.log('No employee data found for the given filter');
        res.json(sumResults); // No results, return empty array
        return;
      }

      const sqlGetNicknames = `
        SELECT id, Nickname
        FROM Logincrd
        WHERE id IN (?)
      `;

      db.query(sqlGetNicknames, [empIds], (err, nicknameResults) => {
        if (err) {
         // console.log('Error executing nickname query:', err);
          res.status(500).json({ error: 'Error executing Nickname query' });
          return;
        }

        const nicknameMap = {};
        nicknameResults.forEach(row => {
          nicknameMap[row.id] = row.Nickname;
        });

        const finalResults = sumResults.map(result => ({
          ...result,
          nickname: nicknameMap[result.empid] || null
        }));
        
        res.json(finalResults);
      });
    });
  });
};




//new chatgpt
// exports.indViewPATimes = (req, res) => {
//   const projectName = req.body.projectName;
//   const dates = req.body.dates;

//   const sqlGetTaskIds = `
//     SELECT id
//     FROM Task
//     WHERE projectName = ?
//   `;

//   db.query(sqlGetTaskIds, projectName, (err, taskResults) => {
//     if (err) {
//      // console.log('Error executing task ID query:', err);
//       res.status(500).json({ error: 'Error executing task ID query' });
//       return;
//     }

//     const taskIds = taskResults.map(result => result.id);

//     const sqlGetSums = `
//       SELECT t.taskid, t.timetocomplete_emp AS planned,
//              t.actualtimetocomplete_emp AS actual, e.nickname AS planned_nickname
//       FROM Taskemp t
//       JOIN Employees e ON t.employee_id = e.id
//       WHERE DATE(t.tasktimeemp) IN (?)
//         AND t.taskid IN (?)
//     `;

//     db.query(sqlGetSums, [dates, taskIds], (err, sumResults) => {
//       if (err) {
//        // console.log('Error executing ind query:', err);
//         res.status(500).json({ error: 'Error executing SUM query' });
//         return;
//       }

//       res.json(sumResults);
//     });
//   });
// };

exports.taskInfoDialog = (req, res) => {
  const { token, taskId } = req.body;

  if (!token || !taskId) {
    return res.status(400).json({ error: 'Token and taskId are required' });
  }

  try {
    const userData = decryptToken(token);
    const userId = userData.id;
    const userType = userData.Type;

    let query = '';

    if (userType == 'Employee') {
      query = `SELECT Taskemp.*, Logincrd.Name AS Name FROM Taskemp JOIN Logincrd ON Taskemp.AssignedTo_emp = Logincrd.id WHERE Taskemp.taskid =${taskId} AND AssignedTo_emp=${userId};`;
    } else {
      query = `SELECT Taskemp.*, Logincrd.Name AS Name FROM Taskemp JOIN Logincrd ON Taskemp.AssignedTo_emp = Logincrd.id WHERE Taskemp.taskid =${taskId}`;
    }

    db.query(query, (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Database query failed' });
      }
      return res.status(200).json({ results });
    });
  } catch (err) {
    return res.status(400).json({ error: 'Invalid token' });
  }
};

exports.completeTask = (req, res) => {
  const { id, min, hr, msg, tid, isChecked, isChecked2, isChecked3, token } = req.body;

  let userData;
  try {
    userData = decryptToken(token);
  } catch (err) {
    return res.status(400).send('Invalid token');
  }

  const AssignBy = userData.id;

  let checkval = '';
  const taskcomleteat = (parseInt(hr) * 3600) + (parseInt(min) * 60);

  if (isChecked) {
    checkval = '1';
  } else if (isChecked2) {
    checkval = '2';
  } else if (isChecked3) {
    checkval = '0';
  }

  const updateTaskQuery = `UPDATE Task SET Status=?, statusby=? WHERE id=?`;
  const updateTaskValues = [checkval, AssignBy, tid];

  db.query(updateTaskQuery, updateTaskValues, (err, result) => {
    if (err) {
      return res.status(500).send('Error updating task');
    }

    let updateTaskEmpQuery = '';
    if (msg === '') {
      updateTaskEmpQuery = `UPDATE Taskemp SET actualtimetocomplete_emp=? WHERE id=?`;
    } else {
      updateTaskEmpQuery = `UPDATE Taskemp SET actualtimetocomplete_emp=?, tasklog=? WHERE id=?`;
    }
    const updateTaskEmpValues = msg === '' ? [taskcomleteat, id] : [taskcomleteat, msg, id];

    db.query(updateTaskEmpQuery, updateTaskEmpValues, (err, result) => {
      if (err) {
       // console.log(err);
        return res.status(500).send('Error');
      }
      res.send('Success');
    });
  });
};


//original api 

exports.EmpOverviewtaskDtlsAggView = async (req, res) => {
  const { empid, iscomplete, status } = req.body; // 'status' provided by the user

  try {
    // Get the distinct task IDs
    const taskIdsResult = await query(`SELECT DISTINCT taskid FROM Taskemp WHERE AssignedTo_emp = ?`, [empid]);

    if (!Array.isArray(taskIdsResult) || taskIdsResult.length === 0) {
      return res.status(200).send([]);
    }

    const taskIds = taskIdsResult.map(row => row.taskid);

    // Get the distinct project names from Task table based on task IDs
    const projectNamesResult = await query(`SELECT DISTINCT projectName FROM Task WHERE id IN (?)`, [taskIds]);

    if (!Array.isArray(projectNamesResult) || projectNamesResult.length === 0) {
      return res.status(200).send([]);
    }

    const projectNames = projectNamesResult.map(row => row.projectName);

    // Filter project names based on the 'status' and selected project names
    const filteredProjectNamesResult = await query(
      `SELECT ProjectName FROM projects WHERE Status IN (?) AND ProjectName IN (?)`,
      [status, projectNames]
    );

    if (!Array.isArray(filteredProjectNamesResult) || filteredProjectNamesResult.length === 0) {
      return res.status(200).send([]);
    }

    const filteredProjectNames = filteredProjectNamesResult.map(row => row.ProjectName);

    // Create the base query using the filtered project names
    let sql = `SELECT COUNT(*) AS taskCount FROM Task WHERE projectName IN (?) AND id IN (?)`;
    const params = [filteredProjectNames, taskIds];

    if (!iscomplete) {
      sql += ` AND aproved = '0'`;
    }

    // Execute the final query
    const tasksResult = await query(sql, params);

    // Only send the task count in the response
    res.status(200).send({ taskCount: tasksResult[0].taskCount });
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).send('Internal server error');
  }
};


function query(sql, params) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (error, results) => {
      if (error) {
        return reject(error);
      }
      resolve(results);
    });
  });
}

exports.emptaskDtlsAggTimes = async (req, res) => {
  const { empid, iscomplete, status } = req.body; // status is now an array

  try {
    if (!Array.isArray(status) || status.length === 0) {
      return res.status(400).send('Invalid status provided');
    }

    // Step 1: Get assigned task IDs for the projects that have a status in the provided status array
    const [taskRows] = await db.promise().query(
      `SELECT DISTINCT te.taskid 
       FROM Taskemp te
       JOIN Task t ON te.taskid = t.id
       JOIN projects p ON t.projectName = p.ProjectName
       WHERE te.AssignedTo_emp = ? AND p.Status IN (?)`, // filter by multiple project statuses using IN clause
      [empid, status] // status array will be used in the IN clause
    );

    if (!Array.isArray(taskRows)) {
      throw new TypeError('Expected taskRows to be an array');
    }

    const assignedTaskIds = taskRows.map(row => row.taskid);

    if (assignedTaskIds.length === 0) {
      return res.status(200).send('No tasks found for the given employee and statuses');
    }

    // Step 2: Get filtered task IDs based on completion status
    let filteredTaskQuery = 'SELECT id FROM Task WHERE id IN (?)';
    if (!iscomplete) {
      filteredTaskQuery += ' AND aproved = 0';
    }
    const [filteredTaskRows] = await db.promise().query(filteredTaskQuery, [assignedTaskIds]);

    if (!Array.isArray(filteredTaskRows)) {
      throw new TypeError('Expected filteredTaskRows to be an array');
    }

    const filteredTaskIds = filteredTaskRows.map(row => row.id);

    if (filteredTaskIds.length === 0) {
      return res.status(404).send('No matching tasks found');
    }

    // Step 3: Get the required time to complete
    const [requiredTimeRows] = await db.promise().query(
      'SELECT SUM(timetocomplete) AS required FROM Task WHERE id IN (?)',
      [filteredTaskIds]
    );

    if (!Array.isArray(requiredTimeRows)) {
      throw new TypeError('Expected requiredTimeRows to be an array');
    }

    const requiredTime = requiredTimeRows[0]?.required || 0;

    // Step 4: Get the actual time taken to complete
    const [actualTimeRows] = await db.promise().query(
      'SELECT SUM(actualtimetocomplete_emp) AS taken FROM Taskemp WHERE taskid IN (?)',
      [filteredTaskIds] // Ensure we're using taskid here instead of id
    );

    if (!Array.isArray(actualTimeRows)) {
      throw new TypeError('Expected actualTimeRows to be an array');
    }

    const actualTime = actualTimeRows[0]?.taken || 0;

    // Respond with the calculated times
    res.json({ required: requiredTime, taken: actualTime });
  } catch (error) {
    console.error('Database query error:', error);
    res.status(500).send('Internal server error');
  }
};

exports.empAggtasktimes = (req, res) => {
  const { startDate, endDate, assignedToEmp, status } = req.query;

  const query = `
    WITH RECURSIVE date_range AS (
      SELECT DATE(?) AS taskDate
      UNION ALL
      SELECT taskDate + INTERVAL 1 DAY
      FROM date_range
      WHERE taskDate + INTERVAL 1 DAY <= DATE(?)
    )
    SELECT
      dr.taskDate,
      COALESCE(SUM(te.timetocomplete_emp), 0) AS planned,
      COALESCE(SUM(te.actualtimetocomplete_emp), 0) AS actual
    FROM date_range dr
    LEFT JOIN Taskemp te ON dr.taskDate = DATE(te.tasktimeemp) AND te.AssignedTo_emp = ?
    LEFT JOIN Task t ON te.taskid = t.id
    LEFT JOIN projects p ON t.projectName = p.ProjectName
    WHERE p.Status IN (?)
    GROUP BY dr.taskDate;
  `;

  db.query(query, [startDate, endDate, assignedToEmp, status], (err, results) => {
    if (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal Server Error' });
    } else {
      res.json(results);
    }
  });
};


exports.empOverviewTaskDtlsIndAggView = (req, res) => {
  const assignBy = req.query.assignBy;
  const projectName = req.query.projectName;

  // First query to get task IDs for the given project name
  const initialQuery = `
    SELECT id as tasks 
    FROM Task 
    WHERE projectName = ?;
  `;

  // Third query to sum up time to complete and actual time taken for tasks assigned to a specific employee
  const query2 = `
    SELECT SUM(p.timetocomplete) as Required, SUM(te.actualtimetocomplete_emp) as Taken 
    FROM Taskemp te 
    JOIN Task p ON te.taskid = p.id 
    WHERE te.AssignedTo_emp = ? 
      AND p.ProjectName = ?;
  `;

  // Execute the initial query
  db.query(initialQuery, [projectName], (errorInitial, resultsInitial) => {
    if (errorInitial) {
      return res.status(500).json({ error: errorInitial.message });
    }

    // Extract task IDs and format them as a comma-separated string
    const taskIds = resultsInitial.map(task => task.tasks).join(',');

    const query1 = `
      SELECT COUNT(DISTINCT taskid) as tasks
      FROM Taskemp
      WHERE taskid IN (${taskIds}) 
        AND AssignedTo_emp = ?;
    `;

    // Execute the first query using the obtained task IDs
    db.query(query1, [assignBy], (error1, results1) => {
      if (error1) {
        return res.status(500).json({ error: error1.message });
      }

      // Execute the second query
      db.query(query2, [assignBy, projectName], (error2, results2) => {
        if (error2) {
          return res.status(500).json({ error: error2.message });
        }

        res.json({
          tasks: results1[0].tasks,
          required: results2[0].Required,
          taken: results2[0].Taken
        });
      });
    });
  });
};




//original api 
// exports.empOverviewIndAggPATimes = (req, res) => {
//   const { projectName, userId, startDate ,userRole} = req.query;
//  //// console.log(`Received request with params: projectName=${projectName}, startDate=${startDate},u_type=${userRole}, employeeId=${userId}`);

//   const taskIdQuery = `
//     SELECT id 
//     FROM Task 
//     WHERE projectName = ?
//   `;

//   db.query(taskIdQuery, [projectName], (err, taskIds) => {
//     if (err) {
//       console.error('Error executing task ID query:', err);
//       return res.status(500).json({ message: 'Internal server error', error: err.message });
//     }

//     const taskIdList = taskIds.map(task => task.id);

//     if (taskIdList.length === 0) {
//       return res.status(200).json({ message: 'No tasks found for the given criteria', data: [] });
//     }

//     // Convert taskIdList to a comma-separated string
//     const taskIdString = taskIdList.join(', ');

//     // Generate the array of dates within the range
//     const startDateObj = new Date(startDate);
//     const dateArray = [];
//     for (let i = 0; i < 7; i++) {
//       const date = new Date(startDateObj);
//       date.setDate(date.getDate() + i);
//       dateArray.push(date.toISOString().split('T')[0]);
//     }

//     // Convert dateArray to a comma-separated string for the SQL query
//     const dateArrayString = dateArray.map(date => `'${date}'`).join(', ');

//     // Step 2: Get planned and actual time data within the date range
//     const taskDataQuery = `
//       SELECT 
//         DATE(tasktimeemp) AS date, 
//         SUM(timetocomplete_emp) AS planned, 
//         SUM(actualtimetocomplete_emp) AS actual 
//       FROM Taskemp 
//       WHERE taskid IN (${taskIdString}) 
//       AND AssignedTo_emp = ? 
//       AND DATE(tasktimeemp) IN (${dateArrayString}) 
//       GROUP BY DATE(tasktimeemp)
//     `;

//     db.query(taskDataQuery, [userId], (err, taskData) => {
//       if (err) {
//         console.error('Error executing task data query:', err);
//         return res.status(500).json({ message: 'Internal server error', error: err.message });
//       }

//       // Format the dates to local date format
//         const formattedData = taskData.map(row => {
//         const taskDate = new Date(row.date);
//         // Adjust the date for the desired output format (DD-MM-YYYY)
//         const adjustedDate = new Date(taskDate.getTime() - taskDate.getTimezoneOffset() * 60000); // Adjust for timezone offset
//         const day = String(adjustedDate.getDate()).padStart(2, '0');
//         const month = String(adjustedDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
//         const year = adjustedDate.getFullYear();
//         return {
//           taskDate: `${year}-${month}-${day}`,
//           planned: row.planned,
//           actual: row.actual
//         };
//       });

//       res.status(200).json({ message: 'Success', data: formattedData });
//     });
//   });
// };

// add admin and employee side completed and nickname is inprocess
exports.empOverviewIndAggPATimes = (req, res) => {
  const { projectName, userId, assignRole, startDate, sourcePage } = req.query;

  const taskIdQuery = `
    SELECT id 
    FROM Task 
    WHERE projectName = ?
  `;

  db.query(taskIdQuery, [projectName], (err, taskIds) => {
    if (err) {
      console.error('Error executing task ID query:', err);
      return res.status(500).json({ message: 'Internal server error', error: err.message });
    }

    const taskIdList = taskIds.map(task => task.id);

    if (taskIdList.length === 0) {
      return res.status(200).json({ message: 'No tasks found for the given criteria', data: [] });
    }

    const startDateObj = new Date(startDate);
    if (isNaN(startDateObj)) {
      return res.status(400).json({ message: 'Invalid start date' });
    }

    const dateArray = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startDateObj);
      date.setDate(date.getDate() + i);
      dateArray.push(date.toISOString().split('T')[0]);
    }

    let taskDataQuery;
    let queryParams = [];

    if (sourcePage === 'Employee' || assignRole === 'Employee') {
      // Use "Employee" role condition if accessed via Employee page or role is Employee
      taskDataQuery = `
        SELECT 
          DATE(te.tasktimeemp) AS date, 
          t.projectName, 
          SUM(te.timetocomplete_emp) AS planned, 
          SUM(te.actualtimetocomplete_emp) AS actual 
        FROM Taskemp te
        INNER JOIN Task t ON te.taskid = t.id
        WHERE te.taskid IN (?) 
        AND te.AssignedTo_emp = ? 
        AND DATE(te.tasktimeemp) IN (?)
        GROUP BY DATE(te.tasktimeemp), t.projectName
      `;
      queryParams = [taskIdList, userId, dateArray];
    } else {
      // Default condition for other pages
      taskDataQuery = `
        SELECT 
          DATE(te.tasktimeemp) AS date, 
          t.projectName, 
          SUM(te.timetocomplete_emp) AS planned, 
          SUM(te.actualtimetocomplete_emp) AS actual 
        FROM Taskemp te
        INNER JOIN Task t ON te.taskid = t.id
        WHERE te.taskid IN (?) 
        AND DATE(te.tasktimeemp) IN (?)
        GROUP BY DATE(te.tasktimeemp), t.projectName
      `;
      queryParams = [taskIdList, dateArray];
    }

    db.query(taskDataQuery, queryParams, (err, taskData) => {
      if (err) {
        console.error('Error executing task data query:', err);
        return res.status(500).json({ message: 'Internal server error', error: err.message });
      }

      const formattedData = taskData.map(row => {
        const taskDate = new Date(row.date);
        const adjustedDate = new Date(taskDate.getTime() - taskDate.getTimezoneOffset() * 60000);
        const formattedDate = adjustedDate.toISOString().split('T')[0];

        return {
          taskDate: formattedDate,
          projectName: row.projectName,
          planned: row.planned,
          actual: row.actual
        };
      });

      res.status(200).json({ message: 'Success', data: formattedData });
    });
  });
};



// testing new query add 
// exports.empOverviewIndAggPATimes = (req, res) => {
//   const { projectName, startDate } = req.query;

//   const taskIdQuery = `
//     SELECT id 
//     FROM Task 
//     WHERE projectName = ?
//   `;

//   db.query(taskIdQuery, [projectName], (err, taskIds) => {
//     if (err) {
//       console.error('Error executing task ID query:', err);
//       return res.status(500).json({ message: 'Internal server error', error: err.message });
//     }

//     const taskIdList = taskIds.map(task => task.id);

//     if (taskIdList.length === 0) {
//       return res.status(200).json({ message: 'No tasks found for the given criteria', data: [] });
//     }

//     // Convert taskIdList to a comma-separated string
//     const taskIdString = taskIdList.join(', ');

//     // Generate the array of dates within the range
//     const startDateObj = new Date(startDate);
//     const dateArray = [];
//     for (let i = 0; i < 7; i++) {
//       const date = new Date(startDateObj);
//       date.setDate(date.getDate() + i);
//       dateArray.push(date.toISOString().split('T')[0]);
//     }

//     // Convert dateArray to a comma-separated string for the SQL query
//     const dateArrayString = dateArray.map(date => `'${date}'`).join(', ');

//     // Step 2: Get planned and actual time data within the date range for all employees
//     const taskDataQuery = `
//       SELECT 
//         AssignedTo_emp AS employeeId,
//         DATE(tasktimeemp) AS date, 
//         SUM(timetocomplete_emp) AS planned, 
//         SUM(actualtimetocomplete_emp) AS actual 
//       FROM Taskemp 
//       WHERE taskid IN (${taskIdString}) 
//       AND DATE(tasktimeemp) IN (${dateArrayString}) 
//       GROUP BY AssignedTo_emp, DATE(tasktimeemp)
//     `;

//     db.query(taskDataQuery, (err, taskData) => {
//       if (err) {
//         console.error('Error executing task data query:', err);
//         return res.status(500).json({ message: 'Internal server error', error: err.message });
//       }

//       // Format the dates to local date format
//       const formattedData = taskData.map(row => {
//         const taskDate = new Date(row.date);
//         // Adjust the date for the desired output format (DD-MM-YYYY)
//         const adjustedDate = new Date(taskDate.getTime() - taskDate.getTimezoneOffset() * 60000); // Adjust for timezone offset
//         const day = String(adjustedDate.getDate()).padStart(2, '0');
//         const month = String(adjustedDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
//         const year = adjustedDate.getFullYear();
//         return {
//           employeeId: row.employeeId,
//           taskDate: `${year}-${month}-${day}`,
//           planned: row.planned,
//           actual: row.actual
//         };
//       });

//       res.status(200).json({ message: 'Success', data: formattedData });
//     });
//   });
// };

//role ways query

// exports.empOverviewIndAggPATimes = (req, res) => {
//   const { projectName, userId, startDate, userRole } = req.query;

//  // console.log(`Received request with params: projectName=${projectName}, startDate=${startDate}, userRole=${userRole}, employeeId=${userId}`);

//   const taskIdQuery = `
//     SELECT id 
//     FROM Task 
//     WHERE projectName = ?
//   `;

//   db.query(taskIdQuery, [projectName], (err, taskIds) => {
//     if (err) {
//       console.error('Error executing task ID query:', err);
//       return res.status(500).json({ message: 'Internal server error', error: err.message });
//     }

//     const taskIdList = taskIds.map(task => task.id);

//     if (taskIdList.length === 0) {
//       return res.status(200).json({ message: 'No tasks found for the given criteria', data: [] });
//     }

//     // Convert taskIdList to a comma-separated string
//     const taskIdString = taskIdList.join(', ');

//     // Generate the array of dates within the range
//     const startDateObj = new Date(startDate);
//     const dateArray = [];
//     for (let i = 0; i < 7; i++) {
//       const date = new Date(startDateObj);
//       date.setDate(date.getDate() + i);
//       dateArray.push(date.toISOString().split('T')[0]);
//     }

//     // Convert dateArray to a comma-separated string for the SQL query
//     const dateArrayString = dateArray.map(date => `'${date}'`).join(', ');

//     // Determine whether to query data for an individual employee or all employees
//     let taskDataQuery;

//     if (userId) {
//       // Employee-specific query
//       taskDataQuery = `
//         SELECT 
//           DATE(tasktimeemp) AS date, 
//           SUM(timetocomplete_emp) AS planned, 
//           SUM(actualtimetocomplete_emp) AS actual 
//         FROM Taskemp 
//         WHERE taskid IN (${taskIdString}) 
//         AND AssignedTo_emp = ? 
//         AND DATE(tasktimeemp) IN (${dateArrayString}) 
//         GROUP BY DATE(tasktimeemp)
//       `;
//     } else {
//       // Admin query for all employees
//       taskDataQuery = `
//         SELECT 
//           AssignedTo_emp AS employeeId,
//           DATE(tasktimeemp) AS date, 
//           SUM(timetocomplete_emp) AS planned, 
//           SUM(actualtimetocomplete_emp) AS actual 
//         FROM Taskemp 
//         WHERE taskid IN (${taskIdString}) 
//         AND DATE(tasktimeemp) IN (${dateArrayString}) 
//         GROUP BY AssignedTo_emp, DATE(tasktimeemp)
//       `;
//     }

//     // Execute the query with the appropriate parameters
//     db.query(taskDataQuery, userId ? [userId] : [], (err, taskData) => {
//       if (err) {
//         console.error('Error executing task data query:', err);
//         return res.status(500).json({ message: 'Internal server error', error: err.message });
//       }

//       // Format the dates to local date format
//       const formattedData = taskData.map(row => {
//         const taskDate = new Date(row.date);
//         // Adjust the date for the desired output format (DD-MM-YYYY)
//         const adjustedDate = new Date(taskDate.getTime() - taskDate.getTimezoneOffset() * 60000); // Adjust for timezone offset
//         const day = String(adjustedDate.getDate()).padStart(2, '0');
//         const month = String(adjustedDate.getMonth() + 1).padStart(2, '0'); // Months are zero-based
//         const year = adjustedDate.getFullYear();
//         const formattedDate = `${year}-${month}-${day}`;

//         return userId
//           ? {
//               taskDate: formattedDate,
//               planned: row.planned,
//               actual: row.actual
//             }
//           : {
//               employeeId: row.employeeId,
//               taskDate: formattedDate,
//               planned: row.planned,
//               actual: row.actual
//             };
//       });

//       res.status(200).json({ message: 'Success', data: formattedData });
//     });
//   });
// };
exports.task = (req, res) => {
  const projectName = req.query.projectName;

  if (!projectName) {
    return res.status(400).send('Project name is required');
  }

  const query = 'SELECT * FROM `Task` WHERE `projectName` = ? ORDER BY TaskName ASC';
  db.query(query, [projectName], (err, results) => {
    if (err) {
      console.error('Error fetching tasks:', err);
      return res.status(500).send('Error fetching tasks');
    }

    res.json(results);
  });
};

exports.assignTask = (req, res) => {
  const {
    valuetask, 
    projectName,
    taskName,
    employeeId,
    sendEmail,
    updateTask, 
    oldTiming,  
    newTiming,
    oldAssignDate,  // Store old assigned date
    newAssignDate,  // New assigned date
    oldActivity,    // Store old activity
    newActivity     // New activity
  } = req.body;

  const empid = employeeId;
  const newAssignedDatetime = `${newAssignDate} 00:00:01`;

  if (updateTask) {
    // **Step 1: Fetch Task Count from Task Table**
    const fetchTaskCountQuery = `
      SELECT id AS taskCount FROM Task 
      WHERE projectName = ? AND TaskName = ?
    `;

    db.query(fetchTaskCountQuery, [projectName, taskName], (err, countResult) => {
      if (err) {
        console.error('Error fetching task count:', err);
        return res.status(500).send('Failed to fetch task count.');
      }

      const taskCount = countResult[0]?.taskCount;
      if (!taskCount) {
        return res.status(404).send('No matching task found in task table.');
      }

      // **Step 2: Fetch Task ID using old values**
      const fetchTaskIdQuery = `
        SELECT id, tasktimeemp, Activity FROM Taskemp 
        WHERE AssignedTo_emp = ? 
          AND DATE(tasktimeemp) = ? 
          AND taskid = ? 
          AND timetocomplete_emp = ? 
          AND Activity = ?
      `;

      db.query(fetchTaskIdQuery, [empid, oldAssignDate, taskCount, oldTiming, oldActivity], (err, results) => {
        if (err) {
          console.error('Error fetching task ID:', err);
          return res.status(500).send('Failed to fetch task ID.');
        }

        if (results.length === 0) {
          return res.status(404).send('Task not found in Taskemp.');
        }

        const taskIdToUpdate = results[0].id;
        const oldAssignedDate = results[0].tasktimeemp;
        const oldActivityStored = results[0].Activity;

        // **Step 3: Update Task with new values**
        const updateQuery = `
          UPDATE Taskemp
          SET tasktimeemp = ?, timetocomplete_emp = ?, Activity = ?
          WHERE id = ? AND AssignedTo_emp = ?
        `;

        db.query(updateQuery, [newAssignedDatetime, newTiming, newActivity, taskIdToUpdate, empid], (err, result) => {
          if (err) {
            console.error('Error updating task:', err);
            return res.status(500).send('Failed to update task.');
          }
          res.send('Task updated successfully.');
        });
      });
    });
  } else {
    // **INSERT new task**
    const insertQuery = `
      INSERT INTO Taskemp (taskid, tasktimeemp, timetocomplete_emp, taskDetails_emp, AssignedTo_emp, Activity)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.query(insertQuery, [valuetask, newAssignedDatetime, newTiming, '', empid, newActivity], (err, result) => {
      if (err) {
        console.error('Error inserting task:', err);
        return res.status(500).send('Failed to assign task.');
      }

      const query = `SELECT * FROM Logincrd WHERE id = ?`;
      db.query(query, [empid], (err, queryResult) => {
        if (err) {
          console.error('Error fetching employee data:', err);
          return res.status(500).send('Error fetching employee details.');
        }

        const rowqueryResult = queryResult[0];
        const finalmsg = `Task assigned successfully to ${rowqueryResult.Name}.`;

        if (sendEmail) {
          sendEmailNotification(rowqueryResult.Email, valuetask, newActivity);
        }

        res.send(finalmsg);
      });
    });
  }
};

  function sendEmailNotification(empEmail, taskId, activity) {
    let transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    let mailOptions = {
      from: `Prakalp <${process.env.EMAIL_USER}>`,
      to: empEmail,
      subject: `New Subtask Assigned`,
      html: `
      <div style="font-family: Arial, sans-serif; color: #333;">
        <p>Dear Team Member,</p>
        <p>Here are your assigned subtask details:</p>
        <hr style="border:none; border-top:1px solid #ccc;" />
        <p><strong>Project Name:</strong> ${projectName}</p>
        <p><strong>Main Task Name:</strong> ${taskName}</p>
        <p><strong>Subtask Activities:</strong> ${activity}</p>
        <p><strong>Assigned Date:</strong> ${Dateassign}</p>
        <p><strong>Expected Completion Time:</strong> ${inputhraray} hour(s) and ${inputminaray} minute(s)</p>
        <hr style="border:none; border-top:1px solid #ccc;" />
        <p>Do not reply to this automated message.</p>
        <br>
        <div style="font-family: &quot;Trebuchet MS&quot;, Verdana, Arial, Helvetica, sans-serif;text-align:center;font-size: 2rem;font-weight:bold;color:rgb(80,0,80);margin-top:20px">
      <div id="logo">
        <span class="style1" style="
        color: #FF9900;
    ">Pro</span><span class="style2" style="
        color: #0099CC;
    ">to</span><span class="style3" style="
        color: #009933;
    ">vec</span>
        
        </div>  </div>

        <div style="text-align: center; font-size: 12px; color: #999; margin-top: 10px;">
          Copyright © ${new Date().getFullYear()} Protovec Technologies Pvt. Ltd. All rights reserved.
        </div>
      </div>`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error('Error sending email:', error);
      }
    });
  };

exports.employeeLogs = async (req, res) => {
  const { employeeId, fromDate, toDate } = req.body;

  // Validate input
  if (!employeeId || !fromDate || !toDate) {
    return res.status(400).json({ error: 'Missing required parameters' });
  }

  // Log input values
  //// console.log('Employee ID:', employeeId);
  //// console.log('From Date:', fromDate);
  //// console.log('To Date:', toDate);

  const query = `
        SELECT te.*, t.projectName, t.TaskName
        FROM Taskemp te
        JOIN Task t ON te.taskid = t.id
        WHERE te.AssignedTo_emp = ?
          AND DATE(te.tasktimeemp) BETWEEN ? AND ?
        ORDER BY te.tasktimeemp DESC
      `;

  try {
    // Execute the combined query
    const [results] = await db.promise().query(query, [employeeId, fromDate, toDate]);

    // Log raw results
    //// console.log('Raw results length:', results.length);
    //// console.log('Raw results:', results);

    // Map results to the final structure
    const finalResults = results.map(row => ({
      results: results.length,
      date: row.tasktimeemp,
      projectName: row.projectName || 'Unknown',
      taskName: row.TaskName || 'Unknown',
      timeRequired: row.timetocomplete_emp,
      timeTaken: row.actualtimetocomplete_emp,
      activity: row.Activity,
      logs: row.tasklog
    }));

    // Log final mapped results
    //// console.log('Final results length:', finalResults.length);
    //// console.log('Final results:', finalResults);

    res.json(finalResults);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: error.message });
  }
};
exports.empOverviewTaskDtlsIndIndView = async (req, res) => {
  const { assignBy, projectName } = req.query;

  try {
    // 1a. Get task IDs based on the projectName
    const taskIdsQuery = `SELECT id FROM Task WHERE projectName = ?`;
    const taskIdsResult = await new Promise((resolve, reject) => {
      db.query(taskIdsQuery, [projectName], (error, results) => {
        if (error) return reject(error);
        resolve(results);
      });
    });

    // Extract task IDs and join them into a string
    const taskIds = taskIdsResult.map(task => task.id).join(',');

    // 1b. Use the task IDs to query taskemp for distinct task IDs assigned to a specific employee
    const distinctTaskIdsQuery = `SELECT DISTINCT(taskid) FROM Taskemp WHERE taskid IN (${taskIds}) AND AssignedTo_emp = ?`;
    const distinctTaskIdsResult = await new Promise((resolve, reject) => {
      db.query(distinctTaskIdsQuery, [assignBy], (error, results) => {
        if (error) return reject(error);
        resolve(results);
      });
    });

    // Extract distinct task IDs and join them into a string
    const distinctTaskIds = distinctTaskIdsResult.map(task => task.taskid).join(',');

    // 1c. Use the distinct task IDs to get the task details
    const tasksQuery = `SELECT * FROM Task WHERE id IN (${distinctTaskIds})`;
    const tasks = await new Promise((resolve, reject) => {
      db.query(tasksQuery, (error, results) => {
        if (error) return reject(error);
        resolve(results);
      });
    });

    const taskempQuery = `
      SELECT t.*, total.actual FROM Taskemp t JOIN ( SELECT taskid, SUM(actualtimetocomplete_emp) AS actual FROM Taskemp WHERE taskid IN (${taskIds}) GROUP BY taskid ) total ON t.taskid = total.taskid WHERE t.taskid IN (${taskIds});
    `;
    const taskemps = await new Promise((resolve, reject) => {
      db.query(taskempQuery, (error, results) => {
        if (error) return reject(error);
        resolve(results);
      });
    });

    res.json({
      tasks,
      taskemps
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
exports.empOverviewIndIndPATimes = (req, res) => {
  const { projectName, assignedTo, taskDates } = req.query;

  // Validate taskDates format (assume it's a comma-separated list of dates)
  if (!taskDates || !Array.isArray(taskDates.split(','))) {
    return res.status(400).json({ error: 'Invalid taskDates format' });
  }

  // Convert taskDates to array (no need to convert to UTC here)
  const dateArray = taskDates.split(',').map(date => date.trim());

  // Query 1: Fetch all tasks for the given project
  const query1 = `
    SELECT id
    FROM Task 
    WHERE projectName = ?;
  `;

  db.query(query1, [projectName], (err, tasks) => {
    if (err) {
      return res.status(500).json({ error: 'Error executing query1' });
    }

    // Extract task IDs
    const taskIds = tasks.map(task => task.id);

    if (taskIds.length === 0) {
      return res.status(200).json([]);
    }

    // Create a comma-separated list of IDs for the SQL query
    const taskIdsList = taskIds.join(',');

    // Query 2: Fetch details from taskemp for the given tasks and assigned employee
    const query2 = `
      SELECT id, taskid, actualtimetocomplete_emp, DATE(tasktimeemp) as tasktimeemp_date, timetocomplete_emp
      FROM Taskemp 
      WHERE taskid IN (${taskIdsList})
        AND AssignedTo_emp = ?
        AND DATE(tasktimeemp) IN (?);
    `;

    // Use a prepared statement for query2
    db.query(query2, [assignedTo, dateArray], (err, taskEmpDetails) => {
      if (err) {
        return res.status(500).json({ error: 'Error executing query2' });
      }

      // Create a map for easy lookup
      const empDetailsMap = taskEmpDetails.reduce((acc, curr) => {
        const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
        const istDate = new Intl.DateTimeFormat('en-GB', options).format(curr.tasktimeemp_date);
        const [day, month, year] = istDate.split('/');
        const formattedDate = `${year}-${month}-${day}`;
        acc[curr.taskid] = {
          id: curr.id, // Store the id from taskemp
          actualtimetocomplete_emp: curr.actualtimetocomplete_emp,
          tasktimeemp_date: formattedDate, // Already formatted as YYYY-MM-DD
          timetocomplete_emp: curr.timetocomplete_emp
        };
        return acc;
      }, {});

      // Combine the results
      const combinedResults = tasks.map(task => ({
        taskid: task.id,
        id: empDetailsMap[task.id] ? empDetailsMap[task.id].id : null, // Add id to combinedResults
        planned: empDetailsMap[task.id] ? empDetailsMap[task.id].timetocomplete_emp : null,
        actual: empDetailsMap[task.id] ? empDetailsMap[task.id].actualtimetocomplete_emp : null,
        taskDate: empDetailsMap[task.id] ? empDetailsMap[task.id].tasktimeemp_date : null,
      }));

      res.json(combinedResults);
    });
  });
};


exports.deleteTask = (req, res) => {
  const { taskId, deletedBy } = req.body;

  if (!taskId) {
    return res.status(400).send('Task ID is required');
  }

  // Fetch task details before deletion
  const fetchTaskQuery = 'SELECT * FROM `Task` WHERE id = ?';
  const fetchTaskEmpQuery = 'SELECT * FROM `Taskemp` WHERE taskid = ?';

  db.query(fetchTaskQuery, [taskId], (err, taskResults) => {
    if (err) {
      console.error('Error fetching task:', err);
      return res.status(500).send('Error fetching task.');
    }

    db.query(fetchTaskEmpQuery, [taskId], (err, taskEmpResults) => {
      if (err) {
        console.error('Error fetching task employees:', err);
        return res.status(500).send('Error fetching task employees.');
      }

      // Insert fetched task data INTO deletion_logs before deleting
      if (taskResults.length > 0) {
        const deletedTaskData = JSON.stringify(taskResults[0]);
        db.query(
          'INSERT INTO deletion_logs (table_name, deleted_by, deleted_data) VALUES (?, ?, ?)',
          ['Task', deletedBy, deletedTaskData],
          (logErr) => {
            if (logErr) {
              console.error('Error logging task deletion:', logErr);
              return res.status(500).send('Error logging task deletion.');
            }
          }
        );
      }

      // Insert fetched taskemp data INTO deletion_logs before deleting
      if (taskEmpResults.length > 0) {
        const deletedTaskEmpData = JSON.stringify(taskEmpResults);
        db.query(
          'INSERT INTO deletion_logs (table_name, deleted_by, deleted_data) VALUES (?, ?, ?)',
          ['Taskemp', deletedBy, deletedTaskEmpData],
          (logErr) => {
            if (logErr) {
              console.error('Error logging task employee deletion:', logErr);
              return res.status(500).send('Error logging task employee deletion.');
            }
          }
        );
      }

      // Delete from Taskemp table first
      db.query('DELETE FROM `Taskemp` WHERE taskid = ?', [taskId], (err) => {
        if (err) {
          return res.status(500).send('Error deleting from Taskemp table.');
        }

        // Then delete from Task table
        db.query('DELETE FROM `Task` WHERE id = ?', [taskId], (err) => {
          if (err) {
            return res.status(500).send('Error deleting from Task table.');
          }

          res.send('Success');
        });
      });
    });
  });
};


exports.saveEditTask = (req, res) => {
  const {
    projectName,
    taskName,
    originalTaskName,
    lastTask,
    taskActualTime,
    taskDetails,
    approvalStatus = 0 // Set default value for approvalStatus
  } = req.body;

  const isLast = lastTask ? 1 : 0;

  // Fetch the task ID before performing updates
  const getTaskIdQuery = `SELECT id FROM Task WHERE projectName = ? AND TaskName = ?`;
  db.query(getTaskIdQuery, [projectName, originalTaskName], (err, results) => {
    if (err) {
      console.error('Error fetching task ID:', err);
      return res.status(500).send('Error fetching task ID');
    }

    if (results.length > 0) {
      const taskId = results[0].id;

      if (isLast === 1) {
        const isLastTaskExistQuery = `SELECT ProjectName FROM projects WHERE ProjectName = ? AND lasttask = '1'`;
        db.query(isLastTaskExistQuery, [projectName], (err, result) => {
          if (err) {
            console.error('Error checking last task existence:', err);
            return res.status(500).send('Error checking last task existence');
          }

          if (result.length > 0) {
            res.send('Last Task exists');
          } else {
            updateProjectAndTask(projectName, taskId, taskName, taskDetails, taskActualTime, approvalStatus, res);
          }
        });
      } else {
        const updateProjectQuery = `UPDATE projects SET lasttask = '0', taskid=' ' WHERE ProjectName = ?`;
        db.query(updateProjectQuery, [projectName], (err) => {
          if (err) {
            console.error('Error updating project:', err);
            return res.status(500).send('Error updating project');
          }
          updateTask(projectName, taskId, taskName, taskDetails, taskActualTime, approvalStatus, res);
        });
      }
    } else {
     // console.log('Task not found for project:', projectName, 'and original task name:', originalTaskName);
      return res.status(404).send('Task not found');
    }
  });
};
const updateProjectAndTask = (projectName, taskId, taskName, taskDetails, taskActualTime, approvalStatus, res) => {
  // Update the project to set the last task flag
  const updateProjectQuery = `UPDATE projects SET lasttask = '1', taskid = ? WHERE ProjectName = ?`;
  db.query(updateProjectQuery, [taskId, projectName], (err) => {
    if (err) {
      console.error('Error updating project:', err);
      return res.status(500).send('Error updating project');
    }

    // Proceed to update the task
    updateTask(projectName, taskId, taskName, taskDetails, taskActualTime, approvalStatus, res);
  });
};
const updateTask = (projectName, taskId, taskName, taskDetails, taskActualTime, approvalStatus, res) => {
  // Update the task with the new details
  const updateTaskQuery = `
    UPDATE Task
    SET projectName = ?, TaskName = ?, taskDetails = ?, timetocomplete = ?, aproved = ?
    WHERE id = ?`;

  db.query(updateTaskQuery, [projectName, taskName, taskDetails, taskActualTime, approvalStatus, taskId], (err) => {
    if (err) {
      console.error('Error updating task:', err);
      return res.status(500).send('Error updating task');
    }
  });
  res.send('Success');
};
const updateTaskEmp = (taskId, taskDetails, taskActualTime, res) => {
  const updateTaskEmpQuery = `UPDATE Taskemp SET taskDetails_emp = ?, timetocomplete_emp = ? WHERE taskid = ?`;
  db.query(updateTaskEmpQuery, [taskDetails, taskActualTime, taskId], (err) => {
    if (err) {
      console.error('Error updating Taskemp:', err);
      return res.status(500).send('Error updating Taskemp');
    }
    res.send('Success');
  });
};


exports.projectOverviewIndAggPATimes = (req, res) => {
  const { projectNames, userId, assignRole, startDate, endDate } = req.query;

  // Check if the required parameters are provided
  if (!projectNames || !Array.isArray(projectNames) || projectNames.length === 0) {
    return res.status(400).json({ message: 'Project names are required and must be an array.' });
  }

  if (!userId) {
    return res.status(400).json({ message: 'User ID is required.' });
  }

  const taskIdQuery = `
    SELECT id 
    FROM Task 
    WHERE projectName IN (?)
  `;

  db.query(taskIdQuery, [projectNames], (err, taskIds) => {
    if (err) {
      console.error('Error executing task ID query:', err);
      return res.status(500).json({ message: 'Internal server error', error: err.message });
    }

    const taskIdList = taskIds.map(task => task.id);

    if (taskIdList.length === 0) {
      return res.status(200).json({ message: 'No tasks found for the given criteria', data: [] });
    }

    // Validate and parse the start and end dates
    const startDateObj = new Date(startDate);
    const endDateObj = new Date(endDate);
    if (isNaN(startDateObj) || isNaN(endDateObj)) {
      return res.status(400).json({ message: 'Invalid start or end date' });
    }

    // Generate an array of dates between startDate and endDate
    const dateArray = [];
    for (let d = new Date(startDateObj); d <= endDateObj; d.setDate(d.getDate() + 1)) {
      dateArray.push(d.toISOString().split('T')[0]);
    }

    let taskDataQuery;
    let queryParams = [];

    // Build the SQL query based on the user role
    if (assignRole === 'Employee') {
      taskDataQuery = `
        SELECT 
          DATE(te.tasktimeemp) AS date, 
          t.projectName, 
          SUM(te.timetocomplete_emp) AS planned, 
          SUM(te.actualtimetocomplete_emp) AS actual 
        FROM Taskemp te
        INNER JOIN Task t ON te.taskid = t.id
        WHERE te.taskid IN (?) 
        AND te.AssignedTo_emp = ? 
        AND DATE(te.tasktimeemp) IN (?)
        GROUP BY DATE(te.tasktimeemp), t.projectName
      `;
      queryParams = [taskIdList, userId, dateArray];
    } else {
      // Admin role - allow multiple employee IDs
      taskDataQuery = `
        SELECT 
          DATE(te.tasktimeemp) AS date, 
          t.projectName, 
          SUM(te.timetocomplete_emp) AS planned, 
          SUM(te.actualtimetocomplete_emp) AS actual 
        FROM Taskemp te
        INNER JOIN Task t ON te.taskid = t.id
        WHERE te.taskid IN (?) 
        AND DATE(te.tasktimeemp) IN (?)
        GROUP BY DATE(te.tasktimeemp), t.projectName
      `;
      queryParams = [taskIdList, dateArray];
    }

    // Execute the task data query
    db.query(taskDataQuery, queryParams, (err, taskData) => {
      if (err) {
        console.error('Error executing task data query:', err);
        return res.status(500).json({ message: 'Internal server error', error: err.message });
      }

      // Format the results
      const formattedData = taskData.map(row => {
        const taskDate = new Date(row.date);
        const adjustedDate = new Date(taskDate.getTime() - taskDate.getTimezoneOffset() * 60000);
        const formattedDate = adjustedDate.toISOString().split('T')[0];

        return {
          taskDate: formattedDate,
          projectName: row.projectName,
          planned: row.planned || 0,
          actual: row.actual || 0
        };
      });

      res.status(200).json({ message: 'Success', data: formattedData });
    });
  });
};

// Route to delete an assigned task based on project, task, employee, date, and activity
exports.deleteAssignTask = (req, res) => {
  const { taskid, AssignedTo_emp, tasktimeemp, Activity, timetocomplete_emp, deletedBy } = req.body;

  // Fetch the task details before deletion
  const fetchQuery = `SELECT * FROM Taskemp 
                      WHERE taskid = ? 
                      AND AssignedTo_emp = ? 
                      AND DATE(tasktimeemp) = ? 
                      AND Activity = ? 
                      AND timetocomplete_emp = ?`;

  const queryParams = [taskid, AssignedTo_emp, tasktimeemp, Activity, timetocomplete_emp];

  db.query(fetchQuery, queryParams, (error, results) => {
    if (error) {
      console.error('Error fetching assigned task:', error);
      return res.status(500).json({ message: 'Error fetching assigned task' });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: 'Assigned task not found' });
    }

    const deletedData = JSON.stringify(results[0]);

    // Insert INTO deletion_logs
    const logQuery = `INSERT INTO deletion_logs (table_name, deleted_by, deleted_data) VALUES (?, ?, ?)`;

    db.query(logQuery, ['Taskemp', deletedBy, deletedData], (logError) => {
      if (logError) {
        console.error('Error logging deletion:', logError);
        return res.status(500).json({ message: 'Error logging deletion' });
      }

      // Proceed with deletion
      const deleteQuery = `DELETE FROM Taskemp 
                           WHERE taskid = ? 
                           AND AssignedTo_emp = ? 
                           AND DATE(tasktimeemp) = ? 
                           AND Activity = ? 
                           AND timetocomplete_emp = ?`;

      db.query(deleteQuery, queryParams, (deleteError, result) => {
        if (deleteError) {
          console.error('Error deleting assigned task:', deleteError);
          return res.status(500).json({ message: 'Failed to delete assigned task' });
        }

        if (result.affectedRows > 0) {
          res.status(200).json({ message: 'Assigned task deleted successfully' });
        } else {
          res.status(404).json({ message: 'Assigned task not found' });
        }
      });
    });
  });
};



