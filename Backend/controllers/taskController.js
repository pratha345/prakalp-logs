const db = require("../config/db");
const decryptToken = require("../middleware/decryptToken");
const nodemailer = require("nodemailer");

exports.createTask = (req, res) => {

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
        selectedEmployees
    } = req.body;




    const userData = decryptToken(token);
    const AssignBy = userData.id;
    const taskcompletedat = parseInt(hr) * 3600 + parseInt(min) * 60;
    const taskcompleteat_assign = parseInt(hrAssign) * 3600 + parseInt(minAssign) * 60;



    // Validate selectedEmployees if present
    if (selectedEmployees && selectedEmployees.length > 0) {
    } else if (Empemail === "Selectedemp") {
        return res.status(400).send("No employees selected");
    }

    let sql = `SELECT ProjectName FROM projects WHERE ProjectName = ? AND lasttask = '1'`;
    db.query(sql, [ProjectName], (err, result) => {
        if (err) {
            console.error("Error executing SQL:", err);
            return res.status(500).send("Error");
        } else {
            if (result.length > 0) {
                const lasttaskchange = req.body.lasttaskchange || 0;
                if (lasttaskchange == 1) {
                    let updateProjectSql = `UPDATE projects SET lasttask = ? WHERE ProjectName = ?`;
                    db.query(
                        updateProjectSql,
                        [islasttask, ProjectName],
                        (err, result) => {
                            if (err) {
                                console.error("Error updating project:", err);
                                return res.status(500).send("Error");
                            } else {
                                insertTask();
                            }
                        }
                    );
                } else {
                    return res.send("Last Task exist");
                }
            } else {
                let updateProjectSql = `UPDATE projects SET lasttask = ? WHERE ProjectName = ?`;
                db.query(updateProjectSql, [islasttask, ProjectName], (err, result) => {
                    if (err) {
                        console.error("Error updating project:", err);
                        return res.status(500).send("Error");
                    } else {
                        insertTask();
                    }
                });
            }
        }
    });

    function insertTask() {
        // First, check if the TaskName already exists
        let checkTaskSql = `SELECT TaskName FROM Task WHERE TaskName = ? AND projectName = ?`;
        db.query(checkTaskSql, [TaskName, ProjectName], (err, result) => {
            if (err) {
                console.error("Error checking task existence:", err);
                return res.status(500).send("Error");
            }

            if (result.length > 0) {
                // Task already exists, send response to show Toastify notification
                return res
                    .status(400)
                    .json({ message: "Task with the same name already exists!" });
            }

            // Determine statusby (first employee if multiple)
            let statusbyValue;
            if (selectedEmployees && selectedEmployees.length > 0) {
                statusbyValue = selectedEmployees[0].id;
            } else {
                statusbyValue = AssignTo;
            }

            // If task does not exist, proceed with inserting
            let insertTaskSql = `INSERT INTO Task (projectName, TaskName, TaskTime, taskDetails, AssignBy, statusby, timetocomplete) VALUES (?, ?, NOW(), ?, ?, ?, ?)`;
            db.query(
                insertTaskSql,
                [
                    ProjectName,
                    TaskName,
                    taskdetails,
                    AssignBy,
                    statusbyValue,
                    taskcompletedat,
                ],
                (err, result) => {
                    if (err) {
                        console.error("Error inserting task:", err);
                        return res.status(500).send("Error");
                    }

                    const taskId = result.insertId;

                    if (islasttask == 1) {
                        let updateProjectSql = `UPDATE projects SET lasttask = ?, taskid = ? WHERE ProjectName = ?`;
                        db.query(
                            updateProjectSql,
                            [islasttask, taskId, ProjectName],
                            (err) => {
                                if (err) {
                                    console.error("Error updating project with taskid:", err);
                                    return res.status(500).send("Error");
                                }
                                handleTaskAssignment(taskId);
                                return res.status(200).send("Success")
                            }
                        );
                    } else {
                        let updateProjectSql = `UPDATE projects SET lasttask = 0, taskid = ' ' WHERE ProjectName = ?`;
                        db.query(updateProjectSql, [ProjectName], (err) => {
                            if (err) {
                                console.error("Error updating project without taskid:", err);
                                return res.status(500).send("Error");
                            }
                            handleTaskAssignment(taskId);
                            return res.status(200).send("Success");
                        });
                    }
                }
            );
        });
    }

    function handleTaskAssignment(taskId) {
        // If multiple employees are selected
        if (selectedEmployees && selectedEmployees.length > 0) {
            // Prepare values for batch insert
            const taskEmpValues = selectedEmployees.map(emp => [
                taskId,
                assignDate,
                emp.id, // Using employee id as AssignTo
                taskcompleteat_assign
            ]);

            // Batch insert for all selected employees
            let insertBatchSql = `INSERT INTO Taskemp (taskid, tasktimeemp, AssignedTo_emp, timetocomplete_emp) VALUES ?`;
            db.query(insertBatchSql, [taskEmpValues], (err, result) => {
                if (err) {
                    console.error("Error inserting task for multiple employees:", err);
                    return res.status(500).send("Error");
                }

                // Send email notifications if requested
                if (sendEmail) {
                    const employeeEmails = selectedEmployees.map(emp => emp.Email);
                    sendEmailNotification(employeeEmails, TaskName, taskdetails, ProjectName, assignDate, hrAssign, minAssign, selectedEmployees);
                }


            });
        }
        // Original single employee logic (for backward compatibility)
        else if (Empemail !== "Selectedemp") {
            let insertTaskEmpSql = `INSERT INTO Taskemp (taskid, tasktimeemp, AssignedTo_emp, timetocomplete_emp) VALUES (?, ?, ?, ?)`;
            db.query(
                insertTaskEmpSql,
                [taskId, assignDate, AssignTo, taskcompleteat_assign],
                (err, result) => {
                    if (err) {
                        console.error("Error inserting task employee:", err);
                        res.status(500).send("Error");
                    } else {
                        if (sendEmail) {
                            sendEmailNotification([Empemail], TaskName, taskdetails, ProjectName, assignDate, hrAssign, minAssign);
                        }
                        res.send("Success");
                    }
                }
            );
        } else {
            // If Empemail is "Selectedemp" but no selectedEmployees array
            return res.status(400).send("No employees selected");
        }
    }

    function sendEmailNotification(emails, taskName, taskDetails, projectName, assignDate, hrAssign, minAssign, selectedEmployees = []) {
        let transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD,
            },
        });

        // Prepare email list
        const emailList = Array.isArray(emails) ? emails.join(', ') : emails;

        // Prepare assigned employees list for email body
        let assignedEmployeesHtml = '';
        if (selectedEmployees && selectedEmployees.length > 0) {
            assignedEmployeesHtml = `
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee; vertical-align: top;"><strong>Assigned To:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">
<ul style="margin: 0; padding-left: 15px;">
${selectedEmployees.map(emp => `<li>${emp.Name || `${emp.fname} ${emp.lname}`} (${emp.Nickname || 'No Nickname'})</li>`).join('')}
</ul>
</td>
</tr>
`;
        }

        let mailOptions = {
            from: `Prakalp <${process.env.EMAIL_USER}>`,
            to: emailList,
            subject: `New Task Assigned : "${taskName}"`,
            html: `
<div style="font-family: Arial, sans-serif; color: #333;">
<p>Dear Team Member${selectedEmployees.length > 1 ? 's' : ''},</p>

<p>You have been assigned a new task. Below are the details:</p>

<hr style="border:none; border-top:1px solid #ccc;" />

<table style="width: 100%; border-collapse: collapse;">
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Task Name:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${taskName}</td>
</tr>
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Project Name:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${projectName}</td>
</tr>
${assignedEmployeesHtml}
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Task Details:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${taskDetails}</td>
</tr>
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Task Completion Deadline:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${assignDate}</td>
</tr>
<tr>
<td style="padding: 8px;"><strong>Expected Completion Time:</strong></td>
<td style="padding: 8px;">${hrAssign} hour(s) and ${minAssign} minute(s)</td>
</tr>
</table>

<hr style="border:none; border-top:1px solid #ccc;" />

<p>Do not reply to this automated message.</p>

<br>

<!-- Centered Company Name -->
<div style="font-family: &quot;Trebuchet MS&quot;, Verdana, Arial, Helvetica, sans-serif;text-align:center;font-size: 2rem;font-weight:bold;color:rgb(80,0,80);margin-top:20px">
<div id="logo">
<span class="style1" style="
color: #FF9900;
">Pro</span><span class="style2" style="
color: #0099CC;
">to</span><span class="style3" style="
color: #009933;
">vec</span>

</div> </div>

<div style="text-align: center; font-size: 12px; color: #999; margin-top: 10px;">
Copyright © ${new Date().getFullYear()} Protovec Technologies Pvt. Ltd. All rights reserved | Prakalp v 2.0
</div>
</div>`,
        };

        transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
                return console.error("Error sending email:", error);
            }
            console.log("Email sent successfully:", info.messageId);
        });
    }
};

// Enhanced email notification function
async function sendEmailNotification(emails, taskName, taskDetails, projectName, assignDate, hrAssign, minAssign, selectedEmployees) {
    try {
        let transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD,
            },
        });

        // Create comma-separated list for TO field
        const emailList = Array.isArray(emails) ? emails.join(', ') : emails;

        // Create list of assigned employees for the email body
        const assignedEmployeesList = selectedEmployees.map(emp =>
            `<li>${emp.Name || `${emp.fname} ${emp.lname}`} (${emp.Nickname || emp.Email})</li>`
        ).join('');

        let mailOptions = {
            from: `Prakalp <${process.env.EMAIL_USER}>`,
            to: emailList,
            cc: process.env.EMAIL_CC || '', // Add CC if needed
            subject: `New Task Assigned: "${taskName}"`,
            html: `
<div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
<div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center; color: white;">
<h1 style="margin: 0;">Task Assigned</h1>
</div>

<div style="padding: 20px; background-color: #f9f9f9;">
<p>Dear Team Member(s),</p>
<p>You have been assigned a new task. Below are the details:</p>

<div style="background: white; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0;">
<h3 style="color: #667eea; margin-top: 0;">Task Information</h3>
<table style="width: 100%; border-collapse: collapse;">
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Task Name:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${taskName}</td>
</tr>
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Project Name:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${projectName}</td>
</tr>
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Task Details:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${taskDetails}</td>
</tr>
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Assigned To:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">
<ul style="margin: 0; padding-left: 20px;">
${assignedEmployeesList}
</ul>
</td>
</tr>
<tr>
<td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Deadline:</strong></td>
<td style="padding: 8px; border-bottom: 1px solid #eee;">${assignDate}</td>
</tr>
<tr>
<td style="padding: 8px;"><strong>Expected Time:</strong></td>
<td style="padding: 8px;">${hrAssign} hour(s) and ${minAssign} minute(s)</td>
</tr>
</table>
</div>

<p style="color: #666; font-size: 14px;">
Please log into the system to acknowledge and start working on this task.
</p>

<div style="text-align: center; margin: 30px 0;">
<a href="${process.env.APP_URL || '#'}"
style="background: #667eea; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
View Task in System
</a>
</div>

<hr style="border: none; border-top: 1px solid #ddd;">

<div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
<div style="font-family: 'Trebuchet MS', Verdana, Arial, Helvetica, sans-serif; font-size: 24px; font-weight: bold;">
<span style="color: #FF9900;">Pro</span>
<span style="color: #0099CC;">to</span>
<span style="color: #009933;">vec</span>
</div>
<div style="font-size: 12px; color: #999; margin-top: 10px;">
Copyright © ${new Date().getFullYear()} Protovec Technologies Pvt. Ltd. All rights reserved<br>
Prakalp Task Management System v2.0
</div>
</div>
</div>
</div>`,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully to ${emails.length} recipient(s):`, info.messageId);

    } catch (error) {
        console.error("Error sending email:", error);
        throw error; // Re-throw to handle in caller if needed
    }
}


exports.taskOverview = (req, res) => {

    const token = req.body.token;
    const is_complete = req.body.is_complete;
    const amc = req.body.amc;
    const internal = req.body.internal;
    const hrProjects = req.body.hrProjects;
    const lessThanTenTasks = req.body.lessThanTenTasks;
    const inactiveprojects = req.body.inactiveprojects;
    const aToZ = req.body.aToZ;
    const isArchiveView = req.body.isArchiveView || false; // Get archive view flag
    const selectedProjectSalesOrder = req.body.selectedProjectSalesOrder;
    const lastDate = req.body.lastDate;


    

    // Pagination parameters
    const page = parseInt(req.body.page) || 1;
    const limit = parseInt(req.body.limit) || 12;
    const offset = (page - 1) * limit;

    const project_name = req.body.project_name;

    if (!token) {
        return res.status(400).send("Token is required");
    }

    const userData = decryptToken(token);
    const U_type = userData.Type;
    const u_id = userData.id;
    let arrselectemptask = [];

    // Determine table names based on archive view
    const projectsTable = isArchiveView ? 'projects_archive' : 'projects';
    const taskTable = isArchiveView ? 'task_archive' : 'Task';
    const taskempTable = isArchiveView ? 'taskemp_archive' : 'Taskemp';

    if (U_type === "Admin") {
        taskCount = 1;
        proceedWithTasks();
    } else {
        const taskCountQuery = `SELECT COUNT(*) AS taskCount FROM ${taskTable} t
JOIN ${taskempTable} te ON t.id = te.taskid
WHERE (t.AssignBy = ? OR t.statusBy = ?)
OR te.AssignedTo_emp = ?`;

        db.query(taskCountQuery, [u_id, u_id, u_id], (err, countResults) => {
            if (err) {
                console.error("Error executing task count query:", err.stack);
                return res.status(500).send("Database query error");
            }

            const taskCount = countResults[0].taskCount;

            if (taskCount === 0) {
                return res.status(200).json({
                    message: "No Task Assign",
                    pagination: {
                        currentPage: page,
                        totalPages: 0,
                        totalItems: 0,
                        hasNext: false,
                        hasPrev: false
                    }
                });
            }

            if (taskCount > 0) {
                proceedWithTasks();
            }
        });
    }

    function proceedWithTasks() {
        let selectTaskEmpQuery;
        const queryParams = [];

        if (U_type === "Employee") {
            selectTaskEmpQuery = `SELECT DISTINCT taskid FROM ${taskempTable} WHERE AssignedTo_emp = ?`;
            queryParams.push(u_id);
        } else {
            selectTaskEmpQuery = `SELECT DISTINCT taskid FROM ${taskempTable}`;
        }

        db.query(selectTaskEmpQuery, queryParams, (err, taskResults) => {
            if (err) {
                console.error("Error executing task query:", err.stack);
                return res.status(500).send("Database query error");
            }

            arrselectemptask = taskResults.map((row) => row.taskid);
            getProjSortingAndProjects();
        });
    }

    function getProjSortingAndProjects() {
        const loginQuerySort = `SELECT projsorting FROM Logincrd WHERE id = ?`;
        db.query(loginQuerySort, [u_id], (err, loginResults) => {
            if (err) {
                console.error("Error executing login query:", err.stack);
                return res.status(500).send("Database query error");
            }

            const proj_sort_str = loginResults.length > 0 ? loginResults[0].projsorting : "";
            const proj_sort = proj_sort_str ? proj_sort_str.split(" ") : [];

            let selectProjectQuery;
            let countQuery;
            let projectFilter = [];
            let projectFilterParams = [];
            let countParams = [];
            let filterParams = [];

            // Apply filters based on AMC and Internal
            if (amc) {
                projectFilter.push("p.ProjectName LIKE '%AMC%'");
            }
            if (internal) {
                projectFilter.push("p.sales_order LIKE 'IO%'");
            }
            // HR Projects filter
            if (hrProjects) {
                projectFilter.push("p.ProjectName LIKE 'HR %'");
            }

            if (project_name) {
                projectFilter.push(
                    `(p.ProjectName LIKE '%${project_name}%' OR p.sales_order LIKE '%${project_name}%')`
                );
            }

            // ADDED: Filter by selectedProjectSalesOrder when isArchiveView is true
            if (isArchiveView && selectedProjectSalesOrder) {
                projectFilter.push("p.sales_order = ?");
                filterParams.push(selectedProjectSalesOrder);
            }

            let filterClause = "";
            if (projectFilter.length > 0) {
                filterClause = `(${projectFilter.join(" OR ")})`;
            }

            // Build count query to get total number of projects
            if (U_type === "Admin" || U_type === "Team Leader") {
                countQuery = `
SELECT COUNT(*) as total
FROM ${projectsTable} p
LEFT JOIN (
SELECT t.projectName, COUNT(t.id) as task_count
FROM ${taskTable} t
GROUP BY t.projectName
) task_counts ON p.ProjectName = task_counts.projectName
LEFT JOIN (
SELECT t.projectName, MAX(te.tasktimeemp) as latest_task_date
FROM ${taskTable} t
JOIN ${taskempTable} te ON t.id = te.taskid
GROUP BY t.projectName
) latest_dates ON p.ProjectName = latest_dates.projectName
WHERE 1=1
`;

                if (proj_sort_str === "") {
                    if (filterClause) {
                        countQuery += ` AND ${filterClause}`;
                        countParams.push(...filterParams);
                    }
                } else {
                    const sort_Status = proj_sort.map((status) => `'${status}'`).join(",");
                    countQuery += ` AND p.Status IN (${sort_Status})`;
                    if (filterClause) {
                        countQuery += ` AND ${filterClause}`;
                        countParams.push(...filterParams);
                    }
                }

                // Less than 10 tasks filter
                if (lessThanTenTasks) {
                    countQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
                }

                // Inactive projects filter (no activity in last 7 days)
                if (inactiveprojects) {
                    countQuery += ` AND (latest_dates.latest_task_date IS NULL OR latest_dates.latest_task_date >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
                }

            } else {
                countQuery = `
SELECT COUNT(DISTINCT p.id) as total
FROM ${projectsTable} p
JOIN ${taskTable} t ON p.ProjectName = t.projectName
JOIN ${taskempTable} te ON te.taskid = t.id
LEFT JOIN (
SELECT t.projectName, COUNT(t.id) as task_count
FROM ${taskTable} t
JOIN ${taskempTable} te ON t.id = te.taskid
WHERE te.AssignedTo_emp = ?
GROUP BY t.projectName
) task_counts ON p.ProjectName = task_counts.projectName
LEFT JOIN (
SELECT t.projectName, MAX(te.tasktimeemp) as latest_task_date
FROM ${taskTable} t
JOIN ${taskempTable} te ON t.id = te.taskid
WHERE te.AssignedTo_emp = ?
GROUP BY t.projectName
) latest_dates ON p.ProjectName = latest_dates.projectName
WHERE te.AssignedTo_emp = ?
`;
                countParams = [u_id, u_id, u_id];

                if (filterClause) {
                    countQuery += ` AND ${filterClause}`;
                    countParams.push(...filterParams);
                }

                if (proj_sort_str !== "") {
                    const placeholders = proj_sort.map(() => "?").join(", ");
                    countQuery += ` AND p.Status IN (${placeholders})`;
                    countParams.push(...proj_sort);
                }

                // Less than 10 tasks filter for employees
                if (lessThanTenTasks) {
                    countQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
                }

                // Inactive projects filter for employees
                if (inactiveprojects) {
                    countQuery += ` AND (latest_dates.latest_task_date IS NULL OR latest_dates.latest_task_date >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
                }
            }

            // First get total count for pagination
            db.query(countQuery, countParams, (err, countResults) => {
                if (err) {
                    console.error("Error executing count query:", err.stack);
                    return res.status(500).send("Database query error");
                }

                const totalItems = countResults[0].total;
                const totalPages = Math.ceil(totalItems / limit);

                // Build main project query with pagination
                if (U_type === "Admin" || U_type === "Team Leader") {
                    selectProjectQuery = `
SELECT p.*,
task_counts.task_count,
latest_dates.latest_task_date as max_subtask_date
FROM ${projectsTable} p
LEFT JOIN (
SELECT t.projectName, COUNT(t.id) as task_count
FROM ${taskTable} t
GROUP BY t.projectName
) task_counts ON p.ProjectName = task_counts.projectName
LEFT JOIN (
SELECT t.projectName, MAX(te.tasktimeemp) as latest_task_date
FROM ${taskTable} t
JOIN ${taskempTable} te ON t.id = te.taskid
GROUP BY t.projectName
) latest_dates ON p.ProjectName = latest_dates.projectName
WHERE 1=1
`;

                    if (proj_sort_str === "") {
                        if (filterClause) {
                            selectProjectQuery += ` AND ${filterClause}`;
                            projectFilterParams.push(...filterParams);
                        }
                    } else {
                        const sort_Status = proj_sort
                            .map((status) => `'${status}'`)
                            .join(",");

                        selectProjectQuery += ` AND p.Status IN (${sort_Status})`;

                        if (filterClause) {
                            selectProjectQuery += ` AND ${filterClause}`;
                            projectFilterParams.push(...filterParams);
                        }
                    }

                    // Apply additional filters for main query
                    if (lessThanTenTasks) {
                        selectProjectQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
                    }

                    if (inactiveprojects) {
                        selectProjectQuery += ` AND (latest_dates.latest_task_date IS NULL OR latest_dates.latest_task_date >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
                    }

                    // Apply sorting based on aToZ flag
                    if (aToZ) {
                        selectProjectQuery += ` ORDER BY p.ProjectName ASC`;
                    } else {
                        selectProjectQuery += ` ORDER BY p.sales_order ASC`;
                    }

                } else {
                    selectProjectQuery = `
SELECT DISTINCT
p.*,
latest_te.latest_tasktimeemp as max_subtask_date,
task_counts.task_count
FROM ${projectsTable} p
JOIN ${taskTable} t ON p.ProjectName = t.projectName
JOIN ${taskempTable} te ON te.taskid = t.id
JOIN (
SELECT
t.projectName,
MAX(te.tasktimeemp) AS latest_tasktimeemp
FROM ${taskTable} t
JOIN ${taskempTable} te ON te.taskid = t.id
WHERE te.AssignedTo_emp = ?
GROUP BY t.projectName
) AS latest_te ON latest_te.projectName = t.projectName
LEFT JOIN (
SELECT t.projectName, COUNT(t.id) as task_count
FROM ${taskTable} t
JOIN ${taskempTable} te ON t.id = te.taskid
WHERE te.AssignedTo_emp = ?
GROUP BY t.projectName
) task_counts ON p.ProjectName = task_counts.projectName
WHERE te.AssignedTo_emp = ?
`;
                    projectFilterParams = [u_id, u_id, u_id];

                    if (filterClause) {
                        selectProjectQuery += ` AND ${filterClause}`;
                        projectFilterParams.push(...filterParams);
                    }

                    if (proj_sort_str !== "") {
                        const placeholders = proj_sort.map(() => "?").join(", ");
                        sort_Status = ` AND p.Status IN (${placeholders})`;
                        selectProjectQuery += sort_Status;
                        projectFilterParams.push(...proj_sort);
                    }

                    // Apply additional filters for employees
                    if (lessThanTenTasks) {
                        selectProjectQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
                    }

                    if (inactiveprojects) {
                        selectProjectQuery += ` AND (latest_te.latest_tasktimeemp IS NULL OR latest_te.latest_tasktimeemp >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
                    }

                    // Apply sorting based on aToZ flag for employees
                    if (aToZ) {
                        selectProjectQuery += ` ORDER BY p.ProjectName ASC`;
                    } else {
                        selectProjectQuery += ` ORDER BY p.sales_order ASC`;
                    }
                }

                // Add pagination to main query
                selectProjectQuery += ` LIMIT ? OFFSET ?`;
                projectFilterParams.push(limit, offset);

                db.query(
                    selectProjectQuery,
                    projectFilterParams,
                    (err, projectResults) => {
                        if (err) {
                            console.error("Error executing project query:", err.stack);
                            return res.status(500).send("Database query error");
                        }

                        // If no projects found for current page
                        if (projectResults.length === 0) {
                            return res.json({
                                projects: [],
                                pagination: {
                                    currentPage: page,
                                    totalPages: totalPages,
                                    totalItems: totalItems,
                                    hasNext: page < totalPages,
                                    hasPrev: page > 1
                                }
                            });
                        }

                        let response = [];
                        let count = 0;

                        projectResults.forEach((project) => {
                            // Fix date handling
                            let maxSubtaskDate = "No tasks";
                            if (project.max_subtask_date) {
                                try {
                                    const utcDate = new Date(project.max_subtask_date);
                                    if (!isNaN(utcDate.getTime())) {
                                        maxSubtaskDate = utcDate.toLocaleDateString("en-CA");
                                    }
                                } catch (error) {
                                    console.error("Invalid date:", project.max_subtask_date);
                                }
                            }

                            const projectId = project.id;
                            const projectName = project.ProjectName;
                            const projectSalesOrder = project.sales_order;
                            const proj_status = project.Status;
                            const projectLastTask = project.lasttask;
                            const exactLastTask = project.taskid;

                            let selcttask;
                            let queryParams;

                            if (U_type === "Admin" || U_type === "Team Leader") {
                                selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE p.ProjectName = ?
GROUP BY te.taskid, p.TaskName
ORDER BY te.taskid;`;
                                queryParams = [projectName];
                            } else {
                                selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?
GROUP BY te.taskid, p.TaskName
ORDER BY te.taskid;`;
                                queryParams = [u_id, projectName];
                            }

                            db.query(selcttask, queryParams, (err, taskResults) => {
                                if (err) {
                                    console.error("Error executing task query:", err.stack);
                                    return res.status(500).send("Database query error");
                                }

                                let assigntaskpresent = taskResults.length > 0;
                                let noofassigntasks = taskResults.length;

                                const tasks = taskResults.map((task) => ({
                                    taskId: task.taskid,
                                    taskempId: task.id,
                                    taskName: task.TaskName,
                                    taskGivenTime: task.timetocomplete_emp,
                                    taskRequiredTime: task.timetocomplete,
                                    taskActualTime: task.total_actual_time,
                                    taskDetails: task.taskDetails,
                                    taskStatus: task.Status,
                                    taskAproved: task.aproved,
                                }));

                                let timeQuery;
                                let timeQueryParams;

                                if (U_type === "Admin" || U_type === "Team Leader") {
                                    timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE p.ProjectName = ?`;
                                    timeQueryParams = [projectName];
                                } else {
                                    timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?`;
                                    timeQueryParams = [u_id, projectName];
                                }

                                db.query(timeQuery, timeQueryParams, (err, timeResults) => {
                                    if (err) {
                                        console.error("Error executing time query:", err.stack);
                                        return res.status(500).send("Database query error");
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
                                        maxSubtaskDate,
                                        requiredTime,
                                        takenTime,
                                        tasks,
                                        isArchived: isArchiveView // Add flag to indicate if project is from archive
                                    });

                                    count++;
                                    if (count === projectResults.length) {

                                        if (aToZ === true) {
                                            response.sort((a, b) => a.projectName.localeCompare(b.projectName));
                                        }

                                        if (aToZ === false) {
                                            response.sort((a, b) =>
                                                b.projectSalesOrder.localeCompare(a.projectSalesOrder)
                                            );
                                        }

                                        res.json({
                                            projects: response,
                                            pagination: {
                                                currentPage: page,
                                                totalPages: totalPages,
                                                totalItems: totalItems,
                                                hasNext: page < totalPages,
                                                hasPrev: page > 1
                                            }
                                        });
                                    }
                                });
                            });
                        });
                    }
                );
            });
        });
    }
};


// exports.taskOverview = (req, res) => {
//     const token = req.body.token;
//     const is_complete = req.body.is_complete;
//     const amc = req.body.amc;
//     const internal = req.body.internal;
//     const hrProjects = req.body.hrProjects;
//     const lessThanTenTasks = req.body.lessThanTenTasks;
//     const inactiveprojects = req.body.inactiveprojects;
//     const aToZ = req.body.aToZ;
//     const isArchiveView = req.body.isArchiveView || false; // Get archive view flag
//     const selectedProjectSalesOrder = req.body.selectedProjectSalesOrder;

//     // Pagination parameters
//     const page = parseInt(req.body.page) || 1;
//     const limit = parseInt(req.body.limit) || 12;
//     const offset = (page - 1) * limit;

//     const project_name = req.body.project_name;

//     if (!token) {
//         return res.status(400).send("Token is required");
//     }

//     const userData = decryptToken(token);
//     const U_type = userData.Type;
//     const u_id = userData.id;
//     let arrselectemptask = [];

//     // Determine table names based on archive view
//     const projectsTable = isArchiveView ? 'projects_archive' : 'projects';
//     const taskTable = isArchiveView ? 'task_archive' : 'Task';
//     const taskempTable = isArchiveView ? 'taskemp_archive' : 'Taskemp';

//     if (U_type === "Admin") {
//         taskCount = 1;
//         proceedWithTasks();
//     } else {
//         const taskCountQuery = `SELECT COUNT(*) AS taskCount FROM ${taskTable} t
// JOIN ${taskempTable} te ON t.id = te.taskid
// WHERE (t.AssignBy = ? OR t.statusBy = ?)
// OR te.AssignedTo_emp = ?`;

//         db.query(taskCountQuery, [u_id, u_id, u_id], (err, countResults) => {
//             if (err) {
//                 console.error("Error executing task count query:", err.stack);
//                 return res.status(500).send("Database query error");
//             }

//             const taskCount = countResults[0].taskCount;

//             if (taskCount === 0) {
//                 return res.status(200).json({
//                     message: "No Task Assign",
//                     pagination: {
//                         currentPage: page,
//                         totalPages: 0,
//                         totalItems: 0,
//                         hasNext: false,
//                         hasPrev: false
//                     }
//                 });
//             }

//             if (taskCount > 0) {
//                 proceedWithTasks();
//             }
//         });
//     }

//     function proceedWithTasks() {
//         let selectTaskEmpQuery;
//         const queryParams = [];

//         if (U_type === "Employee") {
//             selectTaskEmpQuery = `SELECT DISTINCT taskid FROM ${taskempTable} WHERE AssignedTo_emp = ?`;
//             queryParams.push(u_id);
//         } else {
//             selectTaskEmpQuery = `SELECT DISTINCT taskid FROM ${taskempTable}`;
//         }

//         db.query(selectTaskEmpQuery, queryParams, (err, taskResults) => {
//             if (err) {
//                 console.error("Error executing task query:", err.stack);
//                 return res.status(500).send("Database query error");
//             }

//             arrselectemptask = taskResults.map((row) => row.taskid);
//             getProjSortingAndProjects();
//         });
//     }

//     function getProjSortingAndProjects() {
//         const loginQuerySort = `SELECT projsorting FROM Logincrd WHERE id = ?`;
//         db.query(loginQuerySort, [u_id], (err, loginResults) => {
//             if (err) {
//                 console.error("Error executing login query:", err.stack);
//                 return res.status(500).send("Database query error");
//             }

//             const proj_sort_str = loginResults.length > 0 ? loginResults[0].projsorting : "";
//             const proj_sort = proj_sort_str ? proj_sort_str.split(" ") : [];

//             let selectProjectQuery;
//             let countQuery;
//             let projectFilter = [];
//             let projectFilterParams = [];
//             let countParams = [];

//             // Apply filters based on AMC and Internal
//             if (amc) {
//                 projectFilter.push("p.ProjectName LIKE '%AMC%'");
//             }
//             if (internal) {
//                 projectFilter.push("p.sales_order LIKE 'IO%'");
//             }
//             // HR Projects filter
//             if (hrProjects) {
//                 projectFilter.push("p.ProjectName LIKE 'HR %'");
//             }

//             if (project_name) {
//                 projectFilter.push(
//                     `(p.ProjectName LIKE '%${project_name}%' OR p.sales_order LIKE '%${project_name}%')`
//                 );
//             }

//             let filterClause = "";
//             if (projectFilter.length > 0) {
//                 filterClause = projectFilter.length > 0 ? `(${projectFilter.join(" OR ")})` : "";
//             }

//             // Build count query to get total number of projects
//             if (U_type === "Admin" || U_type === "Team Leader") {
//                 countQuery = `
// SELECT COUNT(*) as total
// FROM ${projectsTable} p
// LEFT JOIN (
// SELECT t.projectName, COUNT(t.id) as task_count
// FROM ${taskTable} t
// GROUP BY t.projectName
// ) task_counts ON p.ProjectName = task_counts.projectName
// LEFT JOIN (
// SELECT t.projectName, MAX(te.tasktimeemp) as latest_task_date
// FROM ${taskTable} t
// JOIN ${taskempTable} te ON t.id = te.taskid
// GROUP BY t.projectName
// ) latest_dates ON p.ProjectName = latest_dates.projectName
// WHERE 1=1
// `;

//                 if (proj_sort_str === "") {
//                     if (filterClause) {
//                         countQuery += ` AND ${filterClause}`;
//                     }
//                 } else {
//                     const sort_Status = proj_sort.map((status) => `'${status}'`).join(",");
//                     countQuery += ` AND p.Status IN (${sort_Status})`;
//                     if (filterClause) {
//                         countQuery += ` AND ${filterClause}`;
//                     }
//                 }

//                 // Less than 10 tasks filter
//                 if (lessThanTenTasks) {
//                     countQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
//                 }

//                 // Inactive projects filter (no activity in last 7 days)
//                 if (inactiveprojects) {
//                     countQuery += ` AND (latest_dates.latest_task_date IS NULL OR latest_dates.latest_task_date >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
//                 }

//             } else {
//                 countQuery = `
// SELECT COUNT(DISTINCT p.id) as total
// FROM ${projectsTable} p
// JOIN ${taskTable} t ON p.ProjectName = t.projectName
// JOIN ${taskempTable} te ON te.taskid = t.id
// LEFT JOIN (
// SELECT t.projectName, COUNT(t.id) as task_count
// FROM ${taskTable} t
// JOIN ${taskempTable} te ON t.id = te.taskid
// WHERE te.AssignedTo_emp = ?
// GROUP BY t.projectName
// ) task_counts ON p.ProjectName = task_counts.projectName
// LEFT JOIN (
// SELECT t.projectName, MAX(te.tasktimeemp) as latest_task_date
// FROM ${taskTable} t
// JOIN ${taskempTable} te ON t.id = te.taskid
// WHERE te.AssignedTo_emp = ?
// GROUP BY t.projectName
// ) latest_dates ON p.ProjectName = latest_dates.projectName
// WHERE te.AssignedTo_emp = ?
// `;
//                 countParams = [u_id, u_id, u_id];

//                 let sort_Status = "";
//                 if (proj_sort_str !== "") {
//                     const placeholders = proj_sort.map(() => "?").join(", ");
//                     sort_Status = ` AND p.Status IN (${placeholders})`;
//                     countParams.push(...proj_sort);
//                 }

//                 if (filterClause) {
//                     countQuery += ` AND ${filterClause}`;
//                 }

//                 countQuery += sort_Status;

//                 // Less than 10 tasks filter for employees
//                 if (lessThanTenTasks) {
//                     countQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
//                 }

//                 // Inactive projects filter for employees
//                 if (inactiveprojects) {
//                     countQuery += ` AND (latest_dates.latest_task_date IS NULL OR latest_dates.latest_task_date >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
//                 }
//             }

//             // First get total count for pagination
//             db.query(countQuery, countParams, (err, countResults) => {
//                 if (err) {
//                     console.error("Error executing count query:", err.stack);
//                     return res.status(500).send("Database query error");
//                 }

//                 const totalItems = countResults[0].total;
//                 const totalPages = Math.ceil(totalItems / limit);

//                 // Build main project query with pagination
//                 if (U_type === "Admin" || U_type === "Team Leader") {
//                     selectProjectQuery = `
// SELECT p.*,
// task_counts.task_count,
// latest_dates.latest_task_date as max_subtask_date
// FROM ${projectsTable} p
// LEFT JOIN (
// SELECT t.projectName, COUNT(t.id) as task_count
// FROM ${taskTable} t
// GROUP BY t.projectName
// ) task_counts ON p.ProjectName = task_counts.projectName
// LEFT JOIN (
// SELECT t.projectName, MAX(te.tasktimeemp) as latest_task_date
// FROM ${taskTable} t
// JOIN ${taskempTable} te ON t.id = te.taskid
// GROUP BY t.projectName
// ) latest_dates ON p.ProjectName = latest_dates.projectName
// WHERE 1=1
// `;

//                     if (proj_sort_str === "") {
//                         if (filterClause) {
//                             selectProjectQuery += ` AND ${filterClause}`;
//                         }
//                     } else {
//                         const sort_Status = proj_sort
//                             .map((status) => `'${status}'`)
//                             .join(",");

//                         selectProjectQuery += ` AND p.Status IN (${sort_Status})`;

//                         if (filterClause) {
//                             selectProjectQuery += ` AND ${filterClause}`;
//                         }
//                     }

//                     // Apply additional filters for main query
//                     if (lessThanTenTasks) {
//                         selectProjectQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
//                     }

//                     if (inactiveprojects) {
//                         selectProjectQuery += ` AND (latest_dates.latest_task_date IS NULL OR latest_dates.latest_task_date >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
//                     }

//                     // Apply sorting based on aToZ flag
//                     if (aToZ) {
//                         selectProjectQuery += ` ORDER BY p.ProjectName ASC`;
//                     } else {
//                         selectProjectQuery += ` ORDER BY p.sales_order ASC`;
//                     }

//                 } else {
//                     selectProjectQuery = `
// SELECT DISTINCT
// p.*,
// latest_te.latest_tasktimeemp as max_subtask_date,
// task_counts.task_count
// FROM ${projectsTable} p
// JOIN ${taskTable} t ON p.ProjectName = t.projectName
// JOIN ${taskempTable} te ON te.taskid = t.id
// JOIN (
// SELECT
// t.projectName,
// MAX(te.tasktimeemp) AS latest_tasktimeemp
// FROM ${taskTable} t
// JOIN ${taskempTable} te ON te.taskid = t.id
// WHERE te.AssignedTo_emp = ?
// GROUP BY t.projectName
// ) AS latest_te ON latest_te.projectName = t.projectName
// LEFT JOIN (
// SELECT t.projectName, COUNT(t.id) as task_count
// FROM ${taskTable} t
// JOIN ${taskempTable} te ON t.id = te.taskid
// WHERE te.AssignedTo_emp = ?
// GROUP BY t.projectName
// ) task_counts ON p.ProjectName = task_counts.projectName
// WHERE te.AssignedTo_emp = ?
// `;
//                     projectFilterParams = [u_id, u_id, u_id];

//                     let sort_Status = "";
//                     if (proj_sort_str !== "") {
//                         const placeholders = proj_sort.map(() => "?").join(", ");
//                         sort_Status = ` AND p.Status IN (${placeholders})`;
//                         projectFilterParams.push(...proj_sort);
//                     }

//                     if (filterClause) {
//                         selectProjectQuery += ` AND ${filterClause}`;
//                     }

//                     selectProjectQuery += sort_Status;

//                     // Apply additional filters for employees
//                     if (lessThanTenTasks) {
//                         selectProjectQuery += ` AND (task_counts.task_count <= 12 AND task_counts.task_count > 0)`;
//                     }

//                     if (inactiveprojects) {
//                         selectProjectQuery += ` AND (latest_te.latest_tasktimeemp IS NULL OR latest_te.latest_tasktimeemp >= DATE_SUB(NOW(), INTERVAL 7 DAY))`;
//                     }

//                     // Apply sorting based on aToZ flag for employees
//                     if (aToZ) {
//                         selectProjectQuery += ` ORDER BY p.ProjectName ASC`;
//                     } else {
//                         selectProjectQuery += ` ORDER BY p.sales_order ASC`;
//                     }
//                 }

//                 // Add pagination to main query
//                 selectProjectQuery += ` LIMIT ? OFFSET ?`;
//                 projectFilterParams.push(limit, offset);

//                 db.query(
//                     selectProjectQuery,
//                     projectFilterParams,
//                     (err, projectResults) => {
//                         if (err) {
//                             console.error("Error executing project query:", err.stack);
//                             return res.status(500).send("Database query error");
//                         }

//                         // If no projects found for current page
//                         if (projectResults.length === 0) {
//                             return res.json({
//                                 projects: [],
//                                 pagination: {
//                                     currentPage: page,
//                                     totalPages: totalPages,
//                                     totalItems: totalItems,
//                                     hasNext: page < totalPages,
//                                     hasPrev: page > 1
//                                 }
//                             });
//                         }

//                         let response = [];
//                         let count = 0;

//                         projectResults.forEach((project) => {
//                             // Fix date handling
//                             let maxSubtaskDate = "No tasks";
//                             if (project.max_subtask_date) {
//                                 try {
//                                     const utcDate = new Date(project.max_subtask_date);
//                                     if (!isNaN(utcDate.getTime())) {
//                                         maxSubtaskDate = utcDate.toLocaleDateString("en-CA");
//                                     }
//                                 } catch (error) {
//                                     console.error("Invalid date:", project.max_subtask_date);
//                                 }
//                             }

//                             const projectId = project.id;
//                             const projectName = project.ProjectName;
//                             const projectSalesOrder = project.sales_order;
//                             const proj_status = project.Status;
//                             const projectLastTask = project.lasttask;
//                             const exactLastTask = project.taskid;

//                             let selcttask;
//                             let queryParams;

//                             if (U_type === "Admin" || U_type === "Team Leader") {
//                                 selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
// SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
// FROM ${taskempTable} te
// JOIN ${taskTable} p ON te.taskid = p.id
// WHERE p.ProjectName = ?
// GROUP BY te.taskid, p.TaskName
// ORDER BY te.taskid;`;
//                                 queryParams = [projectName];
//                             } else {
//                                 selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
// SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
// FROM ${taskempTable} te
// JOIN ${taskTable} p ON te.taskid = p.id
// WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?
// GROUP BY te.taskid, p.TaskName
// ORDER BY te.taskid;`;
//                                 queryParams = [u_id, projectName];
//                             }

//                             db.query(selcttask, queryParams, (err, taskResults) => {
//                                 if (err) {
//                                     console.error("Error executing task query:", err.stack);
//                                     return res.status(500).send("Database query error");
//                                 }

//                                 let assigntaskpresent = taskResults.length > 0;
//                                 let noofassigntasks = taskResults.length;

//                                 const tasks = taskResults.map((task) => ({
//                                     taskId: task.taskid,
//                                     taskempId: task.id,
//                                     taskName: task.TaskName,
//                                     taskGivenTime: task.timetocomplete_emp,
//                                     taskRequiredTime: task.timetocomplete,
//                                     taskActualTime: task.total_actual_time,
//                                     taskDetails: task.taskDetails,
//                                     taskStatus: task.Status,
//                                     taskAproved: task.aproved,
//                                 }));

//                                 let timeQuery;
//                                 let timeQueryParams;

//                                 if (U_type === "Admin" || U_type === "Team Leader") {
//                                     timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
// FROM ${taskempTable} te
// JOIN ${taskTable} p ON te.taskid = p.id
// WHERE p.ProjectName = ?`;
//                                     timeQueryParams = [projectName];
//                                 } else {
//                                     timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
// FROM ${taskempTable} te
// JOIN ${taskTable} p ON te.taskid = p.id
// WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?`;
//                                     timeQueryParams = [u_id, projectName];
//                                 }

//                                 db.query(timeQuery, timeQueryParams, (err, timeResults) => {
//                                     if (err) {
//                                         console.error("Error executing time query:", err.stack);
//                                         return res.status(500).send("Database query error");
//                                     }

//                                     const requiredTime = timeResults[0].required || 0;
//                                     const takenTime = timeResults[0].taken || 0;

//                                     response.push({
//                                         projectId,
//                                         projectName,
//                                         projectSalesOrder,
//                                         assigntaskpresent,
//                                         noofassigntasks,
//                                         proj_status,
//                                         projectLastTask,
//                                         exactLastTask,
//                                         maxSubtaskDate,
//                                         requiredTime,
//                                         takenTime,
//                                         tasks,
//                                         isArchived: isArchiveView // Add flag to indicate if project is from archive
//                                     });

//                                     count++;
//                                     if (count === projectResults.length) {

//                                         if (aToZ === true) {
//                                             response.sort((a, b) => a.projectName.localeCompare(b.projectName));
//                                         }

//                                         if (aToZ === false) {
//                                             response.sort((a, b) =>
//                                                 b.projectSalesOrder.localeCompare(a.projectSalesOrder)
//                                             );
//                                         }

//                                         res.json({
//                                             projects: response,
//                                             pagination: {
//                                                 currentPage: page,
//                                                 totalPages: totalPages,
//                                                 totalItems: totalItems,
//                                                 hasNext: page < totalPages,
//                                                 hasPrev: page > 1
//                                             }
//                                         });
//                                     }
//                                 });
//                             });
//                         });
//                     }
//                 );
//             });
//         });
//     }
// };

// exports.taskOverview = (req, res) => {
// const token = req.body.token;
// const is_complete = req.body.is_complete;
// const amc = req.body.amc;
// const internal = req.body.internal;

// // Pagination parameters
// const page = parseInt(req.query.page) || 1;
// const limit = parseInt(req.query.limit) || 10;
// const offset = (page - 1) * limit;

// console.log("Pagination - page:", page, "limit:", limit, "offset:", offset);

// if (!token) {
// return res.status(400).send("Token is required");
// }

// const userData = decryptToken(token);
// const U_type = userData.Type;
// const u_id = userData.id;
// let arrselectemptask = [];

// if (U_type === "Admin") {
// taskCount = 1;
// proceedWithTasks();
// } else {
// const taskCountQuery = `SELECT COUNT(*) AS taskCount FROM Task t
// JOIN Taskemp te ON t.id = te.taskid
// WHERE (t.AssignBy = ? OR t.statusBy = ?)
// OR te.AssignedTo_emp = ?`;

// db.query(taskCountQuery, [u_id, u_id, u_id], (err, countResults) => {
// if (err) {
// console.error("Error executing task count query:", err.stack);
// return res.status(500).send("Database query error");
// }

// const taskCount = countResults[0].taskCount;

// if (taskCount === 0) {
// return res.status(200).json({
// message: "No Task Assign",
// pagination: {
// currentPage: page,
// totalPages: 0,
// totalItems: 0,
// hasNext: false,
// hasPrev: false
// }
// });
// }

// if (taskCount > 0) {
// proceedWithTasks();
// }
// });
// }

// function proceedWithTasks() {
// let selectTaskEmpQuery;
// const queryParams = [];

// if (U_type === "Employee") {
// selectTaskEmpQuery = `SELECT DISTINCT taskid FROM Taskemp WHERE AssignedTo_emp = ?`;
// queryParams.push(u_id);
// } else {
// selectTaskEmpQuery = `SELECT DISTINCT taskid FROM Taskemp`;
// }

// db.query(selectTaskEmpQuery, queryParams, (err, taskResults) => {
// if (err) {
// console.error("Error executing task query:", err.stack);
// return res.status(500).send("Database query error");
// }

// arrselectemptask = taskResults.map((row) => row.taskid);
// getProjSortingAndProjects();
// });
// }

// function getProjSortingAndProjects() {
// const loginQuerySort = `SELECT projsorting FROM Logincrd WHERE id = ?`;
// db.query(loginQuerySort, [u_id], (err, loginResults) => {
// if (err) {
// console.error("Error executing login query:", err.stack);
// return res.status(500).send("Database query error");
// }

// const proj_sort_str = loginResults.length > 0 ? loginResults[0].projsorting : "";
// const proj_sort = proj_sort_str ? proj_sort_str.split(" ") : [];

// let selectProjectQuery;
// let countQuery;
// let projectFilter = [];
// let projectFilterParams = [];
// let countParams = [];

// // Apply filters based on AMC and Internal
// if (amc) {
// projectFilter.push("ProjectName LIKE '%AMC%'");
// }
// if (internal) {
// projectFilter.push("sales_order LIKE 'IO%'");
// }

// let filterClause = "";
// if (projectFilter.length > 0) {
// filterClause = projectFilter.length > 0 ? `(${projectFilter.join(" OR ")})` : "";
// }

// // Build count query to get total number of projects
// if (U_type === "Admin" || U_type === "Team Leader") {
// countQuery = "SELECT COUNT(*) as total FROM projects WHERE 1=1";

// if (proj_sort_str === "") {
// if (filterClause) {
// countQuery += ` AND ${filterClause}`;
// }
// } else {
// const sort_Status = proj_sort.map((status) => `'${status}'`).join(",");
// countQuery += ` AND Status IN (${sort_Status})`;
// if (filterClause) {
// countQuery += ` AND ${filterClause}`;
// }
// }
// } else {
// countQuery = `SELECT COUNT(DISTINCT p.id) as total
// FROM projects p
// JOIN Task t ON p.ProjectName = t.projectName
// JOIN Taskemp te ON te.taskid = t.id
// WHERE te.AssignedTo_emp = ?`;
// countParams = [u_id];

// let sort_Status = "";
// if (proj_sort_str !== "") {
// const placeholders = proj_sort.map(() => "?").join(", ");
// sort_Status = ` AND p.Status IN (${placeholders})`;
// countParams.push(...proj_sort);
// }

// if (filterClause) {
// countQuery += ` AND ${filterClause}`;
// }

// countQuery += sort_Status;
// }

// // First get total count for pagination
// db.query(countQuery, countParams, (err, countResults) => {
// if (err) {
// console.error("Error executing count query:", err.stack);
// return res.status(500).send("Database query error");
// }

// const totalItems = countResults[0].total;
// const totalPages = Math.ceil(totalItems / limit);

// // Build main project query with pagination
// if (U_type === "Admin" || U_type === "Team Leader") {
// selectProjectQuery = "SELECT * FROM projects";
// if (proj_sort_str === "") {
// if (filterClause) {
// selectProjectQuery += ` WHERE ${filterClause} ORDER BY ProjectName ASC, id ASC, sales_order ASC`;
// } else {
// selectProjectQuery += ` ORDER BY ProjectName ASC, id ASC, sales_order ASC`;
// }
// } else {
// const sort_Status = proj_sort
// .map((status) => `'${status}'`)
// .join(",");

// selectProjectQuery += ` WHERE Status IN (${sort_Status})`;

// if (filterClause) {
// selectProjectQuery += ` AND ${filterClause}`;
// }

// selectProjectQuery += ` ORDER BY ProjectName ASC, id ASC, sales_order ASC`;
// }
// } else {
// selectProjectQuery = `SELECT DISTINCT
// p.*,
// latest_te.latest_tasktimeemp as max_subtask_date
// FROM
// projects p
// JOIN Task t ON p.ProjectName = t.projectName
// JOIN Taskemp te ON te.taskid = t.id
// JOIN (
// SELECT
// t.projectName,
// MAX(te.tasktimeemp) AS latest_tasktimeemp
// FROM
// Task t
// JOIN Taskemp te ON te.taskid = t.id
// WHERE
// te.AssignedTo_emp = ?
// GROUP BY
// t.projectName
// ) AS latest_te ON latest_te.projectName = t.projectName
// WHERE
// te.AssignedTo_emp = ?`;
// projectFilterParams = [u_id, u_id];

// let sort_Status = "";
// if (proj_sort_str !== "") {
// const placeholders = proj_sort.map(() => "?").join(", ");
// sort_Status = ` AND p.Status IN (${placeholders})`;
// projectFilterParams.push(...proj_sort);
// }

// if (filterClause) {
// selectProjectQuery += ` AND ${filterClause}`;
// }

// selectProjectQuery += sort_Status;
// selectProjectQuery += ` ORDER BY p.ProjectName ASC, p.id ASC, p.sales_order ASC`;
// }

// // Add pagination to main query
// selectProjectQuery += ` LIMIT ? OFFSET ?`;
// projectFilterParams.push(limit, offset);

// db.query(
// selectProjectQuery,
// projectFilterParams,
// (err, projectResults) => {
// if (err) {
// console.error("Error executing project query:", err.stack);
// return res.status(500).send("Database query error");
// }

// // If no projects found for current page
// if (projectResults.length === 0) {
// return res.json({
// projects: [],
// pagination: {
// currentPage: page,
// totalPages: totalPages,
// totalItems: totalItems,
// hasNext: page < totalPages,
// hasPrev: page > 1
// }
// });
// }

// let response = [];
// let count = 0;

// projectResults.forEach((project) => {
// // Fix date handling
// let maxSubtaskDate = "No tasks";
// if (project.max_subtask_date) {
// try {
// const utcDate = new Date(project.max_subtask_date);
// if (!isNaN(utcDate.getTime())) {
// maxSubtaskDate = utcDate.toLocaleDateString("en-CA");
// }
// } catch (error) {
// console.error("Invalid date:", project.max_subtask_date);
// }
// }

// const projectId = project.id;
// const projectName = project.ProjectName;
// const projectSalesOrder = project.sales_order;
// const proj_status = project.Status;
// const projectLastTask = project.lasttask;
// const exactLastTask = project.taskid;

// let selcttask;
// let queryParams;

// if (U_type === "Admin" || U_type === "Team Leader") {
// selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
// SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
// FROM Taskemp te
// JOIN Task p ON te.taskid = p.id
// WHERE p.ProjectName = ?
// GROUP BY te.taskid, p.TaskName
// ORDER BY te.taskid;`;
// queryParams = [projectName];
// } else {
// selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
// SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
// FROM Taskemp te
// JOIN Task p ON te.taskid = p.id
// WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?
// GROUP BY te.taskid, p.TaskName
// ORDER BY te.taskid;`;
// queryParams = [u_id, projectName];
// }

// db.query(selcttask, queryParams, (err, taskResults) => {
// if (err) {
// console.error("Error executing task query:", err.stack);
// return res.status(500).send("Database query error");
// }

// let assigntaskpresent = taskResults.length > 0;
// let noofassigntasks = taskResults.length;

// const tasks = taskResults.map((task) => ({
// taskId: task.taskid,
// taskempId: task.id,
// taskName: task.TaskName,
// taskGivenTime: task.timetocomplete_emp,
// taskRequiredTime: task.timetocomplete,
// taskActualTime: task.total_actual_time,
// taskDetails: task.taskDetails,
// taskStatus: task.Status,
// taskAproved: task.aproved,
// }));

// let timeQuery;
// let timeQueryParams;

// if (U_type === "Admin" || U_type === "Team Leader") {
// timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
// FROM Taskemp te
// JOIN Task p ON te.taskid = p.id
// WHERE p.ProjectName = ?`;
// timeQueryParams = [projectName];
// } else {
// timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
// FROM Taskemp te
// JOIN Task p ON te.taskid = p.id
// WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?`;
// timeQueryParams = [u_id, projectName];
// }

// db.query(timeQuery, timeQueryParams, (err, timeResults) => {
// if (err) {
// console.error("Error executing time query:", err.stack);
// return res.status(500).send("Database query error");
// }

// const requiredTime = timeResults[0].required || 0;
// const takenTime = timeResults[0].taken || 0;

// response.push({
// projectId,
// projectName,
// projectSalesOrder,
// assigntaskpresent,
// noofassigntasks,
// proj_status,
// projectLastTask,
// exactLastTask,
// maxSubtaskDate,
// requiredTime,
// takenTime,
// tasks,
// });

// count++;
// if (count === projectResults.length) {
// // Send response with pagination info
// console.log("projects", response);
// res.json({
// projects: response,
// pagination: {
// currentPage: page,
// totalPages: totalPages,
// totalItems: totalItems,
// hasNext: page < totalPages,
// hasPrev: page > 1
// }
// });
// }
// });
// });
// });
// }
// );
// });
// });
// }
// };

exports.taskOverview1 = (req, res) => {
    const token = req.body.token;
    const is_complete = req.body.is_complete;
    const amc = req.body.amc;
    const internal = req.body.internal;
    const isArchiveView = req.body.isArchiveView || false; // Get archive view flag

    if (!token) {
        return res.status(400).send("Token is required");
    }

    const userData = decryptToken(token);
    const U_type = userData.Type;
    const u_id = userData.id;
    let arrselectemptask = [];

    // Determine table names based on archive view
    const projectsTable = isArchiveView ? 'projects_archive' : 'projects';
    const taskTable = isArchiveView ? 'task_archive' : 'Task';
    const taskempTable = isArchiveView ? 'taskemp_archive' : 'Taskemp';

    if (U_type === "Admin") {
        taskCount = 1;
        proceedWithTasks();
    } else {
        // SQL to check if the user has any assigned tasks
        const taskCountQuery = `SELECT COUNT(*) AS taskCount FROM ${taskTable} t
JOIN ${taskempTable} te ON t.id = te.taskid
WHERE (t.AssignBy = ? OR t.statusBy = ?)
OR te.AssignedTo_emp = ?`;

        db.query(taskCountQuery, [u_id, u_id, u_id], (err, countResults) => {
            if (err) {
                console.error("Error executing task count query:", err.stack);
                return res.status(500).send("Database query error");
            }

            const taskCount = countResults[0].taskCount;

            if (taskCount === 0) {
                return res.status(200).send({ message: "No Task Assign" });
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

        if (U_type === "Employee") {
            selectTaskEmpQuery = `SELECT DISTINCT taskid FROM ${taskempTable} WHERE AssignedTo_emp = ?`;
            queryParams.push(u_id);
        } else {
            selectTaskEmpQuery = `SELECT DISTINCT taskid FROM ${taskempTable}`;
        }

        db.query(selectTaskEmpQuery, queryParams, (err, taskResults) => {
            if (err) {
                console.error("Error executing task query:", err.stack);
                return res.status(500).send("Database query error");
            }

            arrselectemptask = taskResults.map((row) => row.taskid);
            getProjSortingAndProjects();
        });
    }

    function getProjSortingAndProjects() {
        const loginQuerySort = `SELECT projsorting FROM Logincrd WHERE id = ?`;
        db.query(loginQuerySort, [u_id], (err, loginResults) => {
            if (err) {
                console.error("Error executing login query:", err.stack);
                return res.status(500).send("Database query error");
            }

            const proj_sort_str = loginResults.length > 0 ? loginResults[0].projsorting : "";
            const proj_sort = proj_sort_str ? proj_sort_str.split(" ") : [];

            let selectProjectQuery;
            let projectFilter = [];
            let projectFilterParams = [];

            // Apply filters based on AMC and Internal
            if (amc) {
                projectFilter.push("p.ProjectName LIKE '%AMC%'");
            }
            if (internal) {
                projectFilter.push("p.sales_order LIKE 'IO%'");
            }

            // Construct the project query with filters
            let filterClause = "";
            if (projectFilter.length > 0) {
                filterClause = projectFilter.length > 0 ? `(${projectFilter.join(" OR ")})` : "";
            }

            if (U_type === "Admin" || U_type === "Team Leader") {
                selectProjectQuery = `SELECT * FROM ${projectsTable} p`;

                // Check if there are any sorting conditions
                if (proj_sort_str === "") {
                    // If no sorting, just add the filter clause if it exists
                    if (filterClause) {
                        selectProjectQuery += ` WHERE ${filterClause} ORDER BY p.ProjectName ASC, p.id ASC, p.sales_order ASC`;
                    } else {
                        // If no filter, just add default ordering
                        selectProjectQuery += ` ORDER BY p.ProjectName ASC, p.id ASC, p.sales_order ASC`;
                    }
                } else {
                    // Prepare the status condition
                    const sort_Status = proj_sort
                        .map((status) => `'${status}'`)
                        .join(",");

                    // Always include the status filter
                    selectProjectQuery += ` WHERE p.Status IN (${sort_Status})`;

                    // If there's an additional filter, combine it with AND
                    if (filterClause) {
                        selectProjectQuery += ` AND ${filterClause}`;
                    }

                    // Add the default ordering at the end
                    selectProjectQuery += ` ORDER BY p.ProjectName ASC, p.id ASC, p.sales_order ASC`;
                }
            } else {
                // Base query for employee: only include projects where the user is assigned
                selectProjectQuery = `SELECT DISTINCT
p.*,
latest_te.latest_tasktimeemp as max_subtask_date
FROM
${projectsTable} p
JOIN ${taskTable} t ON p.ProjectName = t.projectName
JOIN ${taskempTable} te ON te.taskid = t.id
JOIN (
SELECT
t.projectName,
MAX(te.tasktimeemp) AS latest_tasktimeemp
FROM
${taskTable} t
JOIN ${taskempTable} te ON te.taskid = t.id
WHERE
te.AssignedTo_emp = ?
GROUP BY
t.projectName
) AS latest_te ON latest_te.projectName = t.projectName
WHERE
te.AssignedTo_emp = ?`;
                projectFilterParams = [u_id, u_id];

                let sort_Status = "";
                if (proj_sort_str !== "") {
                    const placeholders = proj_sort.map(() => "?").join(", ");
                    sort_Status = ` AND p.Status IN (${placeholders})`;
                    projectFilterParams.push(...proj_sort);
                }

                if (filterClause) {
                    selectProjectQuery += ` AND ${filterClause}`;
                }

                selectProjectQuery += sort_Status;
                selectProjectQuery += ` ORDER BY p.ProjectName ASC, p.id ASC, p.sales_order ASC`;
            }

            db.query(
                selectProjectQuery,
                projectFilterParams,
                (err, projectResults) => {
                    if (err) {
                        console.error("Error executing project query:", err.stack);
                        return res.status(500).send("Database query error");
                    }

                    let response = [];
                    let count = 0;

                    if (projectResults.length === 0) {
                        return res.json(response);
                    }

                    projectResults.forEach((project) => {
                        // Handle date formatting safely
                        let maxSubtaskDate = "No tasks";
                        if (project.max_subtask_date) {
                            try {
                                const utcDate = new Date(project.max_subtask_date);
                                if (!isNaN(utcDate.getTime())) {
                                    maxSubtaskDate = utcDate.toLocaleDateString("en-CA");
                                }
                            } catch (error) {
                                console.error("Invalid date:", project.max_subtask_date);
                            }
                        }

                        const projectId = project.id;
                        const projectName = project.ProjectName;
                        const projectSalesOrder = project.sales_order;
                        const proj_status = project.Status;
                        const projectLastTask = project.lasttask;
                        const exactLastTask = project.taskid;

                        let selcttask;
                        let queryParams;

                        if (U_type === "Admin" || U_type === "Team Leader") {
                            selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE p.ProjectName = ?
GROUP BY te.taskid, p.TaskName
ORDER BY te.taskid;`;
                            queryParams = [projectName];
                        } else {
                            selcttask = `SELECT te.id, te.taskid, p.TaskName, te.timetocomplete_emp, p.timetocomplete,
SUM(te.actualtimetocomplete_emp) AS total_actual_time, p.taskDetails, p.Status, p.aproved
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?
GROUP BY te.taskid, p.TaskName
ORDER BY te.taskid;`;
                            queryParams = [u_id, projectName];
                        }

                        db.query(selcttask, queryParams, (err, taskResults) => {
                            if (err) {
                                console.error("Error executing task query:", err.stack);
                                return res.status(500).send("Database query error");
                            }

                            let assigntaskpresent = taskResults.length > 0;
                            let noofassigntasks = taskResults.length;

                            const tasks = taskResults.map((task) => ({
                                taskId: task.taskid,
                                taskempId: task.id,
                                taskName: task.TaskName,
                                taskGivenTime: task.timetocomplete_emp,
                                taskRequiredTime: task.timetocomplete,
                                taskActualTime: task.total_actual_time,
                                taskDetails: task.taskDetails,
                                taskStatus: task.Status,
                                taskAproved: task.aproved,
                            }));

                            let timeQuery;
                            let timeQueryParams;

                            if (U_type === "Admin" || U_type === "Team Leader") {
                                timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE p.ProjectName = ?`;
                                timeQueryParams = [projectName];
                            } else {
                                timeQuery = `SELECT sum(p.timetocomplete) as required, sum(te.actualtimetocomplete_emp) as taken
FROM ${taskempTable} te
JOIN ${taskTable} p ON te.taskid = p.id
WHERE te.AssignedTo_emp = ? AND p.ProjectName = ?`;
                                timeQueryParams = [u_id, projectName];
                            }

                            db.query(timeQuery, timeQueryParams, (err, timeResults) => {
                                if (err) {
                                    console.error("Error executing time query:", err.stack);
                                    return res.status(500).send("Database query error");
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
                                    maxSubtaskDate,
                                    requiredTime,
                                    takenTime,
                                    tasks,
                                    isArchived: isArchiveView // Add flag to indicate archive status
                                });

                                count++;
                                if (count === projectResults.length) {
                                    res.json(response);
                                }
                            });
                        });
                    });
                }
            );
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
            res.status(500).json({ error: "Error executing task ID query" });
            return;
        }

        // Extract task IDs from the results
        const taskIds = taskResults.map((result) => result.id);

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
                res.status(500).json({ error: "Error executing SUM query" });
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
    const role = req.body.role || "Employee"; // Default to 'Employee' if not provided
    const id = req.body.id; // Employee's ID for filtering
    const isArchiveValue = req.body.isArchiveValue;




    // Determine table names based on archive flag
    const taskTable = isArchiveValue ? "task_archive" : "task";
    const taskempTable = isArchiveValue ? "taskemp_archive" : "taskemp";

    const sqlGetTaskIds = `
        SELECT id
        FROM ${taskTable}
        WHERE projectName = ?
    `;

    db.query(sqlGetTaskIds, projectName, (err, taskResults) => {
        if (err) {
            // console.log('Error executing task ID query:', err);
            res.status(500).json({ error: "Error executing task ID query" });
            return;
        }

        const taskIds = taskResults.map((result) => result.id);

        if (taskIds.length === 0) {
            res.status(404).json({ error: "No tasks found for the given project" });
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
                ${taskempTable} te
            JOIN
                ${taskTable} t ON te.taskid = t.id
            WHERE
                DATE(tasktimeemp) IN (?) AND taskid IN (?)
        `;

        const queryParams = [dates, taskIds];
        if (role === "Employee") {
            sqlGetSums += ` AND AssignedTo_emp = ?`;
            queryParams.push(id);
        }

        db.query(sqlGetSums, queryParams, (err, sumResults) => {
            if (err) {
                // console.log('Error executing ind query:', err);
                res.status(500).json({ error: "Error executing SUM query" });
                return;
            }

            const empIds = sumResults.map((result) => result.empid);

            if (empIds.length === 0) {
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
                    res.status(500).json({ error: "Error executing Nickname query" });
                    return;
                }

                const nicknameMap = {};
                nicknameResults.forEach((row) => {
                    nicknameMap[row.id] = row.Nickname;
                });

                const finalResults = sumResults.map((result) => ({
                    ...result,
                    nickname: nicknameMap[result.empid] || null,
                }));

                res.json(finalResults);
            });
        });
    });
};
// exports.indViewPATimes = (req, res) => {
//     const projectName = req.body.projectName;
//     const dates = req.body.dates;
//     const role = req.body.role || "Employee"; // Default to 'Employee' if not provided
//     const id = req.body.id; // Employee's ID for filtering
//     const isArchiveValue = req.body.isArchiveValue
//     const sqlGetTaskIds = `
// SELECT id
// FROM Task
// WHERE projectName = ?
// `;

//     db.query(sqlGetTaskIds, projectName, (err, taskResults) => {
//         if (err) {
//             // console.log('Error executing task ID query:', err);
//             res.status(500).json({ error: "Error executing task ID query" });
//             return;
//         }

//         const taskIds = taskResults.map((result) => result.id);

//         if (taskIds.length === 0) {
//             res.status(404).json({ error: "No tasks found for the given project" });
//             return;
//         }

//         let sqlGetSums = `
// SELECT
// te.id,
// DATE(te.tasktimeemp) AS tasktimeemp,
// te.taskid,
// te.AssignedTo_emp AS empid,
// te.timetocomplete_emp AS planned,
// te.actualtimetocomplete_emp AS actual,
// te.tasklog AS tasklog,
// t.Status AS Status,
// te.Activity AS Activity
// FROM
// Taskemp te
// JOIN
// Task t ON te.taskid = t.id
// WHERE
// DATE(tasktimeemp) IN (?) AND taskid IN (?)
// `;

//         const queryParams = [dates, taskIds];
//         if (role === "Employee") {
//             sqlGetSums += ` AND AssignedTo_emp = ?`;
//             queryParams.push(id);
//         }

//         db.query(sqlGetSums, queryParams, (err, sumResults) => {
//             if (err) {
//                 // console.log('Error executing ind query:', err);
//                 res.status(500).json({ error: "Error executing SUM query" });
//                 return;
//             }

//             const empIds = sumResults.map((result) => result.empid);

//             if (empIds.length === 0) {
//                 res.json(sumResults); // No results, return empty array
//                 return;
//             }

//             const sqlGetNicknames = `
// SELECT id, Nickname
// FROM Logincrd
// WHERE id IN (?)
// `;

//             db.query(sqlGetNicknames, [empIds], (err, nicknameResults) => {
//                 if (err) {
//                     // console.log('Error executing nickname query:', err);
//                     res.status(500).json({ error: "Error executing Nickname query" });
//                     return;
//                 }

//                 const nicknameMap = {};
//                 nicknameResults.forEach((row) => {
//                     nicknameMap[row.id] = row.Nickname;
//                 });

//                 const finalResults = sumResults.map((result) => ({
//                     ...result,
//                     nickname: nicknameMap[result.empid] || null,
//                 }));

//                 res.json(finalResults);
//             });
//         });
//     });
// };
exports.taskInfoDialog = (req, res) => {
    const { token, taskId } = req.body;

    if (!token || !taskId) {
        return res.status(400).json({ error: "Token and taskId are required" });
    }

    try {
        const userData = decryptToken(token);
        const userId = userData.id;
        const userType = userData.Type;

        let query = "";

        if (userType == "Employee") {
            query = `SELECT Taskemp.*, Logincrd.Name AS Name FROM Taskemp JOIN Logincrd ON Taskemp.AssignedTo_emp = Logincrd.id WHERE Taskemp.taskid =${taskId} AND AssignedTo_emp=${userId};`;
        } else {
            query = `SELECT Taskemp.*, Logincrd.Name AS Name FROM Taskemp JOIN Logincrd ON Taskemp.AssignedTo_emp = Logincrd.id WHERE Taskemp.taskid =${taskId}`;
        }

        db.query(query, (error, results) => {
            if (error) {
                return res.status(500).json({ error: "Database query failed" });
            }
            return res.status(200).json({ results });
        });
    } catch (err) {
        return res.status(400).json({ error: "Invalid token" });
    }
};

exports.completeTask = (req, res) => {
    const { id, min, hr, msg, tid, isChecked, isChecked2, isChecked3, token } =
        req.body;

    let userData;
    try {
        userData = decryptToken(token);
    } catch (err) {
        return res.status(400).send("Invalid token");
    }

    const AssignBy = userData.id;

    let checkval = "";
    const taskcomleteat = parseInt(hr) * 3600 + parseInt(min) * 60;

    if (isChecked) {
        checkval = "1";
    } else if (isChecked2) {
        checkval = "2";
    } else if (isChecked3) {
        checkval = "0";
    }

    const updateTaskQuery = `UPDATE Task SET Status=?, statusby=? WHERE id=?`;
    const updateTaskValues = [checkval, AssignBy, tid];

    db.query(updateTaskQuery, updateTaskValues, (err, result) => {
        if (err) {
            return res.status(500).send("Error updating task");
        }

        let updateTaskEmpQuery = "";
        if (msg === "") {
            updateTaskEmpQuery = `UPDATE Taskemp SET actualtimetocomplete_emp=? WHERE id=?`;
        } else {
            updateTaskEmpQuery = `UPDATE Taskemp SET actualtimetocomplete_emp=?, tasklog=? WHERE id=?`;
        }
        const updateTaskEmpValues =
            msg === "" ? [taskcomleteat, id] : [taskcomleteat, msg, id];

        db.query(updateTaskEmpQuery, updateTaskEmpValues, (err, result) => {
            if (err) {
                // console.log(err);
                return res.status(500).send("Error");
            }
            res.send("Success");
        });
    });
};
//original api

exports.EmpOverviewtaskDtlsAggView = async (req, res) => {
    const { empid, iscomplete, status } = req.body; // 'status' provided by the user

    try {
        // Get the distinct task IDs
        const taskIdsResult = await query(
            `SELECT DISTINCT taskid FROM Taskemp WHERE AssignedTo_emp = ?`,
            [empid]
        );

        if (!Array.isArray(taskIdsResult) || taskIdsResult.length === 0) {
            return res.status(200).send([]);
        }

        const taskIds = taskIdsResult.map((row) => row.taskid);

        // Get the distinct project names from Task table based on task IDs
        const projectNamesResult = await query(
            `SELECT DISTINCT projectName FROM Task WHERE id IN (?)`,
            [taskIds]
        );

        if (!Array.isArray(projectNamesResult) || projectNamesResult.length === 0) {
            return res.status(200).send([]);
        }

        const projectNames = projectNamesResult.map((row) => row.projectName);

        // Filter project names based on the 'status' and selected project names
        const filteredProjectNamesResult = await query(
            `SELECT ProjectName FROM projects WHERE Status IN (?) AND ProjectName IN (?)`,
            [status, projectNames]
        );

        if (
            !Array.isArray(filteredProjectNamesResult) ||
            filteredProjectNamesResult.length === 0
        ) {
            return res.status(200).send([]);
        }

        const filteredProjectNames = filteredProjectNamesResult.map(
            (row) => row.ProjectName
        );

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
        console.error("Error fetching tasks:", error);
        res.status(500).send("Internal server error");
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
            return res.status(400).send("Invalid status provided");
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
            throw new TypeError("Expected taskRows to be an array");
        }

        const assignedTaskIds = taskRows.map((row) => row.taskid);

        if (assignedTaskIds.length === 0) {
            return res
                .status(200)
                .send("No tasks found for the given employee and statuses");
        }

        // Step 2: Get filtered task IDs based on completion status
        let filteredTaskQuery = "SELECT id FROM Task WHERE id IN (?)";
        if (!iscomplete) {
            filteredTaskQuery += " AND aproved = 0";
        }
        const [filteredTaskRows] = await db
            .promise()
            .query(filteredTaskQuery, [assignedTaskIds]);

        if (!Array.isArray(filteredTaskRows)) {
            throw new TypeError("Expected filteredTaskRows to be an array");
        }

        const filteredTaskIds = filteredTaskRows.map((row) => row.id);

        if (filteredTaskIds.length === 0) {
            return res.status(404).send("No matching tasks found");
        }

        // Step 3: Get the required time to complete
        const [requiredTimeRows] = await db
            .promise()
            .query(
                "SELECT SUM(timetocomplete) AS required FROM Task WHERE id IN (?)",
                [filteredTaskIds]
            );

        if (!Array.isArray(requiredTimeRows)) {
            throw new TypeError("Expected requiredTimeRows to be an array");
        }

        const requiredTime = requiredTimeRows[0]?.required || 0;

        // Step 4: Get the actual time taken to complete
        const [actualTimeRows] = await db.promise().query(
            "SELECT SUM(actualtimetocomplete_emp) AS taken FROM Taskemp WHERE taskid IN (?)",
            [filteredTaskIds] // Ensure we're using taskid here instead of id
        );

        if (!Array.isArray(actualTimeRows)) {
            throw new TypeError("Expected actualTimeRows to be an array");
        }

        const actualTime = actualTimeRows[0]?.taken || 0;

        // Respond with the calculated times
        res.json({ required: requiredTime, taken: actualTime });
    } catch (error) {
        console.error("Database query error:", error);
        res.status(500).send("Internal server error");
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

    db.query(
        query,
        [startDate, endDate, assignedToEmp, status],
        (err, results) => {
            if (err) {
                console.error(err);
                res.status(500).json({ error: "Internal Server Error" });
            } else {
                res.json(results);
            }
        }
    );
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
        const taskIds = resultsInitial.map((task) => task.tasks).join(",");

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
                    taken: results2[0].Taken,
                });
            });
        });
    });
};

// add admin and employee side completed and nickname is inprocess
exports.empOverviewIndAggPATimes = (req, res) => {
    const { projectName, userId, assignRole, startDate, sourcePage, isArchiveView } = req.query;

    const taskTable = isArchiveView === 'true' ? 'task_archive' : 'Task';
    const taskempTable = isArchiveView === 'true' ? 'taskemp_archive' : 'Taskemp';

    const taskIdQuery = `
SELECT id
FROM ${taskTable}
WHERE projectName = ?
`;

    db.query(taskIdQuery, [projectName], (err, taskIds) => {
        if (err) {
            console.error("Error executing task ID query:", err);
            return res
                .status(500)
                .json({ message: "Internal server error", error: err.message });
        }

        const taskIdList = taskIds.map((task) => task.id);

        if (taskIdList.length === 0) {
            return res
                .status(200)
                .json({ message: "No tasks found for the given criteria", data: [] });
        }

        const startDateObj = new Date(startDate);
        if (isNaN(startDateObj)) {
            return res.status(400).json({ message: "Invalid start date" });
        }

        const dateArray = [];
        for (let i = 0; i < 7; i++) {
            const date = new Date(startDateObj);
            date.setDate(date.getDate() + i);
            dateArray.push(date.toISOString().split("T")[0]);
        }

        let taskDataQuery;
        let queryParams = [];

        if (sourcePage === "Employee" || assignRole === "Employee") {
            // Use "Employee" role condition if accessed via Employee page or role is Employee
            taskDataQuery = `
SELECT
DATE(te.tasktimeemp) AS date,
t.projectName,
SUM(te.timetocomplete_emp) AS planned,
SUM(te.actualtimetocomplete_emp) AS actual
FROM ${taskempTable} te
INNER JOIN ${taskTable} t ON te.taskid = t.id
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
FROM ${taskempTable} te
INNER JOIN ${taskTable} t ON te.taskid = t.id
WHERE te.taskid IN (?)
AND DATE(te.tasktimeemp) IN (?)
GROUP BY DATE(te.tasktimeemp), t.projectName
`;
            queryParams = [taskIdList, dateArray];
        }

        db.query(taskDataQuery, queryParams, (err, taskData) => {
            if (err) {
                console.error("Error executing task data query:", err);
                return res
                    .status(500)
                    .json({ message: "Internal server error", error: err.message });
            }

            const formattedData = taskData.map((row) => {
                const taskDate = new Date(row.date);
                const adjustedDate = new Date(
                    taskDate.getTime() - taskDate.getTimezoneOffset() * 60000
                );
                const formattedDate = adjustedDate.toISOString().split("T")[0];

                return {
                    taskDate: formattedDate,
                    projectName: row.projectName,
                    planned: row.planned,
                    actual: row.actual,
                };
            });

            res.status(200).json({ message: "Success", data: formattedData });
        });
    });
};

exports.task = (req, res) => {
    const projectName = req.query.projectName;

    if (!projectName) {
        return res.status(400).send("Project name is required");
    }

    const query =
        "SELECT * FROM `Task` WHERE `projectName` = ? ORDER BY TaskName ASC";
    db.query(query, [projectName], (err, results) => {
        if (err) {
            console.error("Error fetching tasks:", err);
            return res.status(500).send("Error fetching tasks");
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
        oldAssignDate, // Store old assigned date
        newAssignDate, // New assigned date
        oldActivity, // Store old activity
        newActivity, // New activity
    } = req.body;

    const empids = Array.isArray(employeeId) ? employeeId : [employeeId]; // Ensure it's always an array
    const newAssignedDatetime = `${newAssignDate} 00:00:01`;

    if (updateTask) {
        // For UPDATE operations, we should handle one employee at a time
        // (since we're updating specific existing records)
        if (empids.length > 1) {
            return res.status(400).send("Cannot update multiple employees at once. Please update one at a time.");
        }

        const empid = empids[0]; // Get single ID for update

        // **Step 1: Fetch Task Count from Task Table**
        const fetchTaskCountQuery = `
            SELECT id AS taskCount FROM Task
            WHERE projectName = ? AND TaskName = ?
        `;

        db.query(
            fetchTaskCountQuery,
            [projectName, taskName],
            (err, countResult) => {
                if (err) {
                    console.error("Error fetching task count:", err);
                    return res.status(500).send("Failed to fetch task count.");
                }

                const taskCount = countResult[0]?.taskCount;
                if (!taskCount) {
                    return res.status(404).send("No matching task found in task table.");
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

                db.query(
                    fetchTaskIdQuery,
                    [empid, oldAssignDate, taskCount, oldTiming, oldActivity],
                    (err, results) => {
                        if (err) {
                            console.error("Error fetching task ID:", err);
                            return res.status(500).send("Failed to fetch task ID.");
                        }

                        if (results.length === 0) {
                            return res.status(404).send("Task not found in Taskemp.");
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

                        db.query(
                            updateQuery,
                            [
                                newAssignedDatetime,
                                newTiming,
                                newActivity,
                                taskIdToUpdate,
                                empid,
                            ],
                            (err, result) => {
                                if (err) {
                                    console.error("Error updating task:", err);
                                    return res.status(500).send("Failed to update task.");
                                }
                                res.send("Task updated successfully.");
                            }
                        );
                    }
                );
            }
        );
    } else {
        // **INSERT new tasks for multiple employees**
        // First, fetch task count if needed
        const fetchTaskCountQuery = `
            SELECT id AS taskCount FROM Task
            WHERE projectName = ? AND TaskName = ?
        `;

        db.query(
            fetchTaskCountQuery,
            [projectName, taskName],
            (err, countResult) => {
                if (err) {
                    console.error("Error fetching task count:", err);
                    return res.status(500).send("Failed to fetch task count.");
                }

                const taskCount = countResult[0]?.taskCount || valuetask; // Use valuetask as fallback

                // Process all employees
                const insertPromises = empids.map(empid => {
                    return new Promise((resolve, reject) => {
                        const insertQuery = `
                            INSERT INTO Taskemp (taskid, tasktimeemp, timetocomplete_emp, taskDetails_emp, AssignedTo_emp, Activity)
                            VALUES (?, ?, ?, ?, ?, ?)
                        `;

                        db.query(
                            insertQuery,
                            [taskCount, newAssignedDatetime, newTiming, "", empid, newActivity],
                            (err, result) => {
                                if (err) {
                                    return reject(err);
                                }
                                resolve({ empid, result });
                            }
                        );
                    });
                });

                Promise.all(insertPromises)
                    .then(async (results) => {
                        const employeeDetails = [];

                        // Fetch details for all employees to send emails
                        const fetchDetailsPromises = results.map(({ empid }) => {
                            return new Promise((resolve, reject) => {
                                const query = `SELECT * FROM Logincrd WHERE id = ?`;
                                db.query(query, [empid], (err, queryResult) => {
                                    if (err) {
                                        console.error(`Error fetching employee data for ID ${empid}:`, err);
                                        resolve(null); // Continue even if one fails
                                    } else {
                                        resolve(queryResult[0]);
                                    }
                                });
                            });
                        });

                        const detailsResults = await Promise.all(fetchDetailsPromises);

                        // Filter out null results and collect names
                        const successfulEmployees = detailsResults.filter(detail => detail !== null);

                        if (successfulEmployees.length === 0) {
                            return res.status(500).send("Failed to fetch any employee details.");
                        }

                        // Prepare response message
                        const employeeNames = successfulEmployees.map(emp => emp.Name);
                        const finalmsg = `Task assigned successfully to ${employeeNames.join(', ')}.`;

                        // Send emails if requested
                        if (sendEmail) {
                            const hours = Math.floor(newTiming / 3600);
                            const minutes = Math.floor((newTiming % 3600) / 60);

                            // Send email to each employee
                            successfulEmployees.forEach(emp => {
                                sendEmailNotification(
                                    projectName,
                                    emp.Email,
                                    hours,
                                    minutes,
                                    taskName,
                                    newAssignDate,
                                    newActivity
                                );
                            });
                        }

                        res.send(finalmsg);
                    })
                    .catch(err => {
                        console.error("Error inserting tasks:", err);
                        res.status(500).send("Failed to assign tasks to one or more employees.");
                    });
            }
        );
    }
};


function sendEmailNotification(
    projectName,
    empEmail,
    inputhraray,
    inputminaray,
    taskName,
    Dateassign,
    activity
) {
    let transporter = nodemailer.createTransport({
        service: "gmail",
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

</div> </div>

<div style="text-align: center; font-size: 12px; color: #999; margin-top: 10px;">
Copyright © ${new Date().getFullYear()} Protovec Technologies Pvt. Ltd. All rights reserved | Prakalp v 2.0
</div>
</div>`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.error("Error sending email:", error);
        }
    });
}

exports.employeeLogs = async (req, res) => {
    const { employeeId, fromDate, toDate } = req.body;

    // Validate input
    if (!employeeId || !fromDate || !toDate) {
        return res.status(400).json({ error: "Missing required parameters" });
    }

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
        const [results] = await db
            .promise()
            .query(query, [employeeId, fromDate, toDate]);

        // Log raw results
        //// console.log('Raw results length:', results.length);
        //// console.log('Raw results:', results);

        // Map results to the final structure
        const finalResults = results.map((row) => ({
            results: results.length,
            date: row.tasktimeemp,
            projectName: row.projectName || "Unknown",
            taskName: row.TaskName || "Unknown",
            timeRequired: row.timetocomplete_emp,
            timeTaken: row.actualtimetocomplete_emp,
            activity: row.Activity,
            logs: row.tasklog,
        }));

        // Log final mapped results

        res.json(finalResults);
    } catch (error) {
        console.error("Error:", error);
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
        const taskIds = taskIdsResult.map((task) => task.id).join(",");

        // 1b. Use the task IDs to query taskemp for distinct task IDs assigned to a specific employee
        const distinctTaskIdsQuery = `SELECT DISTINCT(taskid) FROM Taskemp WHERE taskid IN (${taskIds}) AND AssignedTo_emp = ?`;
        const distinctTaskIdsResult = await new Promise((resolve, reject) => {
            db.query(distinctTaskIdsQuery, [assignBy], (error, results) => {
                if (error) return reject(error);
                resolve(results);
            });
        });

        // Extract distinct task IDs and join them into a string
        const distinctTaskIds = distinctTaskIdsResult
            .map((task) => task.taskid)
            .join(",");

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
            taskemps,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
exports.empOverviewIndIndPATimes = (req, res) => {
    const { projectName, assignedTo, taskDates } = req.query;

    // Validate taskDates format (assume it's a comma-separated list of dates)
    if (!taskDates || !Array.isArray(taskDates.split(","))) {
        return res.status(400).json({ error: "Invalid taskDates format" });
    }

    // Convert taskDates to array (no need to convert to UTC here)
    const dateArray = taskDates.split(",").map((date) => date.trim());

    // Query 1: Fetch all tasks for the given project
    const query1 = `
SELECT id
FROM Task
WHERE projectName = ?;
`;

    db.query(query1, [projectName], (err, tasks) => {
        if (err) {
            return res.status(500).json({ error: "Error executing query1" });
        }

        // Extract task IDs
        const taskIds = tasks.map((task) => task.id);

        if (taskIds.length === 0) {
            return res.status(200).json([]);
        }

        // Create a comma-separated list of IDs for the SQL query
        const taskIdsList = taskIds.join(",");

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
                return res.status(500).json({ error: "Error executing query2" });
            }

            // Create a map for easy lookup
            const empDetailsMap = taskEmpDetails.reduce((acc, curr) => {
                const options = {
                    timeZone: "Asia/Kolkata",
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                };
                const istDate = new Intl.DateTimeFormat("en-GB", options).format(
                    curr.tasktimeemp_date
                );
                const [day, month, year] = istDate.split("/");
                const formattedDate = `${year}-${month}-${day}`;
                acc[curr.taskid] = {
                    id: curr.id, // Store the id from taskemp
                    actualtimetocomplete_emp: curr.actualtimetocomplete_emp,
                    tasktimeemp_date: formattedDate, // Already formatted as YYYY-MM-DD
                    timetocomplete_emp: curr.timetocomplete_emp,
                };
                return acc;
            }, {});

            // Combine the results
            const combinedResults = tasks.map((task) => ({
                taskid: task.id,
                id: empDetailsMap[task.id] ? empDetailsMap[task.id].id : null, // Add id to combinedResults
                planned: empDetailsMap[task.id]
                    ? empDetailsMap[task.id].timetocomplete_emp
                    : null,
                actual: empDetailsMap[task.id]
                    ? empDetailsMap[task.id].actualtimetocomplete_emp
                    : null,
                taskDate: empDetailsMap[task.id]
                    ? empDetailsMap[task.id].tasktimeemp_date
                    : null,
            }));

            res.json(combinedResults);
        });
    });
};
exports.deleteTask = (req, res) => {
    const { taskId, deletedBy } = req.body;

    if (!taskId) {
        return res.status(400).send("Task ID is required");
    }

    // Fetch task details before deletion
    const fetchTaskQuery = "SELECT * FROM `Task` WHERE id = ?";
    const fetchTaskEmpQuery = "SELECT * FROM `Taskemp` WHERE taskid = ?";

    db.query(fetchTaskQuery, [taskId], (err, taskResults) => {
        if (err) {
            console.error("Error fetching task:", err);
            return res.status(500).send("Error fetching task.");
        }

        db.query(fetchTaskEmpQuery, [taskId], (err, taskEmpResults) => {
            if (err) {
                console.error("Error fetching task employees:", err);
                return res.status(500).send("Error fetching task employees.");
            }

            // Insert fetched task data INTO deletion_logs before deleting
            if (taskResults.length > 0) {
                const deletedTaskData = JSON.stringify(taskResults[0]);
                db.query(
                    "INSERT INTO deletion_logs (table_name, deleted_by, deleted_data) VALUES (?, ?, ?)",
                    ["Task", deletedBy, deletedTaskData],
                    (logErr) => {
                        if (logErr) {
                            console.error("Error logging task deletion:", logErr);
                            return res.status(500).send("Error logging task deletion.");
                        }
                    }
                );
            }

            // Insert fetched taskemp data INTO deletion_logs before deleting
            if (taskEmpResults.length > 0) {
                const deletedTaskEmpData = JSON.stringify(taskEmpResults);
                db.query(
                    "INSERT INTO deletion_logs (table_name, deleted_by, deleted_data) VALUES (?, ?, ?)",
                    ["Taskemp", deletedBy, deletedTaskEmpData],
                    (logErr) => {
                        if (logErr) {
                            console.error("Error logging task employee deletion:", logErr);
                            return res
                                .status(500)
                                .send("Error logging task employee deletion.");
                        }
                    }
                );
            }

            // Delete from Taskemp table first
            db.query("DELETE FROM `Taskemp` WHERE taskid = ?", [taskId], (err) => {
                if (err) {
                    return res.status(500).send("Error deleting from Taskemp table.");
                }

                // Then delete from Task table
                db.query("DELETE FROM `Task` WHERE id = ?", [taskId], (err) => {
                    if (err) {
                        return res.status(500).send("Error deleting from Task table.");
                    }

                    res.send("Success");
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
        approvalStatus = 0, // Set default value for approvalStatus
    } = req.body;

    const isLast = lastTask ? 1 : 0;

    // Fetch the task ID before performing updates
    const getTaskIdQuery = `SELECT id FROM Task WHERE projectName = ? AND TaskName = ?`;
    db.query(getTaskIdQuery, [projectName, originalTaskName], (err, results) => {
        if (err) {
            console.error("Error fetching task ID:", err);
            return res.status(500).send("Error fetching task ID");
        }

        if (results.length > 0) {
            const taskId = results[0].id;

            if (isLast === 1) {
                const isLastTaskExistQuery = `SELECT ProjectName FROM projects WHERE ProjectName = ? AND lasttask = '1'`;
                db.query(isLastTaskExistQuery, [projectName], (err, result) => {
                    if (err) {
                        console.error("Error checking last task existence:", err);
                        return res.status(500).send("Error checking last task existence");
                    }

                    if (result.length > 0) {
                        res.send("Last Task exists");
                    } else {
                        updateProjectAndTask(
                            projectName,
                            taskId,
                            taskName,
                            taskDetails,
                            taskActualTime,
                            approvalStatus,
                            res
                        );
                    }
                });
            } else {
                const updateProjectQuery = `UPDATE projects SET lasttask = '0', taskid=' ' WHERE ProjectName = ?`;
                db.query(updateProjectQuery, [projectName], (err) => {
                    if (err) {
                        console.error("Error updating project:", err);
                        return res.status(500).send("Error updating project");
                    }
                    updateTask(
                        projectName,
                        taskId,
                        taskName,
                        taskDetails,
                        taskActualTime,
                        approvalStatus,
                        res
                    );
                });
            }
        } else {
            // console.log('Task not found for project:', projectName, 'and original task name:', originalTaskName);
            return res.status(404).send("Task not found");
        }
    });
};
const updateProjectAndTask = (
    projectName,
    taskId,
    taskName,
    taskDetails,
    taskActualTime,
    approvalStatus,
    res
) => {
    // Update the project to set the last task flag
    const updateProjectQuery = `UPDATE projects SET lasttask = '1', taskid = ? WHERE ProjectName = ?`;
    db.query(updateProjectQuery, [taskId, projectName], (err) => {
        if (err) {
            console.error("Error updating project:", err);
            return res.status(500).send("Error updating project");
        }

        // Proceed to update the task
        updateTask(
            projectName,
            taskId,
            taskName,
            taskDetails,
            taskActualTime,
            approvalStatus,
            res
        );
    });
};
const updateTask = (
    projectName,
    taskId,
    taskName,
    taskDetails,
    taskActualTime,
    approvalStatus,
    res
) => {
    // Update the task with the new details
    const updateTaskQuery = `
UPDATE Task
SET projectName = ?, TaskName = ?, taskDetails = ?, timetocomplete = ?, aproved = ?
WHERE id = ?`;

    db.query(
        updateTaskQuery,
        [
            projectName,
            taskName,
            taskDetails,
            taskActualTime,
            approvalStatus,
            taskId,
        ],
        (err) => {
            if (err) {
                console.error("Error updating task:", err);
                return res.status(500).send("Error updating task");
            }
        }
    );
    res.send("Success");
};
const updateTaskEmp = (taskId, taskDetails, taskActualTime, res) => {
    const updateTaskEmpQuery = `UPDATE Taskemp SET taskDetails_emp = ?, timetocomplete_emp = ? WHERE taskid = ?`;
    db.query(updateTaskEmpQuery, [taskDetails, taskActualTime, taskId], (err) => {
        if (err) {
            console.error("Error updating Taskemp:", err);
            return res.status(500).send("Error updating Taskemp");
        }
        res.send("Success");
    });
};
exports.projectOverviewIndAggPATimes = (req, res) => {
    const { projectNames, userId, assignRole, startDate, endDate } = req.query;

    // Check if the required parameters are provided
    if (
        !projectNames ||
        !Array.isArray(projectNames) ||
        projectNames.length === 0
    ) {
        return res
            .status(400)
            .json({ message: "Project names are required and must be an array." });
    }

    if (!userId) {
        return res.status(400).json({ message: "User ID is required." });
    }

    const taskIdQuery = `
SELECT id
FROM Task
WHERE projectName IN (?)
`;

    db.query(taskIdQuery, [projectNames], (err, taskIds) => {
        if (err) {
            console.error("Error executing task ID query:", err);
            return res
                .status(500)
                .json({ message: "Internal server error", error: err.message });
        }

        const taskIdList = taskIds.map((task) => task.id);

        if (taskIdList.length === 0) {
            return res
                .status(200)
                .json({ message: "No tasks found for the given criteria", data: [] });
        }

        // Validate and parse the start and end dates
        const startDateObj = new Date(startDate);
        const endDateObj = new Date(endDate);
        if (isNaN(startDateObj) || isNaN(endDateObj)) {
            return res.status(400).json({ message: "Invalid start or end date" });
        }

        // Generate an array of dates between startDate and endDate
        const dateArray = [];
        for (
            let d = new Date(startDateObj);
            d <= endDateObj;
            d.setDate(d.getDate() + 1)
        ) {
            dateArray.push(d.toISOString().split("T")[0]);
        }

        let taskDataQuery;
        let queryParams = [];

        // Build the SQL query based on the user role
        if (assignRole === "Employee") {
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
                console.error("Error executing task data query:", err);
                return res
                    .status(500)
                    .json({ message: "Internal server error", error: err.message });
            }

            // Format the results
            const formattedData = taskData.map((row) => {
                const taskDate = new Date(row.date);
                const adjustedDate = new Date(
                    taskDate.getTime() - taskDate.getTimezoneOffset() * 60000
                );
                const formattedDate = adjustedDate.toISOString().split("T")[0];

                return {
                    taskDate: formattedDate,
                    projectName: row.projectName,
                    planned: row.planned || 0,
                    actual: row.actual || 0,
                };
            });

            res.status(200).json({ message: "Success", data: formattedData });
        });
    });
};
// Route to delete an assigned task based on project, task, employee, date, and activity
exports.deleteAssignTask = (req, res) => {
    const {
        taskid,
        AssignedTo_emp,
        tasktimeemp,
        Activity,
        timetocomplete_emp,
        deletedBy,
    } = req.body;

    // Fetch the task details before deletion
    const fetchQuery = `SELECT * FROM Taskemp
WHERE taskid = ?
AND AssignedTo_emp = ?
AND DATE(tasktimeemp) = ?
AND Activity = ?
AND timetocomplete_emp = ?`;

    const queryParams = [
        taskid,
        AssignedTo_emp,
        tasktimeemp,
        Activity,
        timetocomplete_emp,
    ];

    db.query(fetchQuery, queryParams, (error, results) => {
        if (error) {
            console.error("Error fetching assigned task:", error);
            return res.status(500).json({ message: "Error fetching assigned task" });
        }

        if (results.length === 0) {
            return res.status(404).json({ message: "Assigned task not found" });
        }

        const deletedData = JSON.stringify(results[0]);

        // Insert INTO deletion_logs
        const logQuery = `INSERT INTO deletion_logs (table_name, deleted_by, deleted_data) VALUES (?, ?, ?)`;

        db.query(logQuery, ["Taskemp", deletedBy, deletedData], (logError) => {
            if (logError) {
                console.error("Error logging deletion:", logError);
                return res.status(500).json({ message: "Error logging deletion" });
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
                    console.error("Error deleting assigned task:", deleteError);
                    return res
                        .status(500)
                        .json({ message: "Failed to delete assigned task" });
                }

                if (result.affectedRows > 0) {
                    res
                        .status(200)
                        .json({ message: "Assigned task deleted successfully" });
                } else {
                    res.status(404).json({ message: "Assigned task not found" });
                }
            });
        });
    });
};
// Today's Tasks
exports.getTodaysTasks = (req, res) => {
    // Extract token from headers
    const token = req.headers.authorization; // Support both body and headers

    if (!token) {
        // console.error("Token is missing from request");
        return res.status(400).json({ error: "Token is required" });
    }

    let userData;
    try {
        userData = decryptToken(token);
    } catch (err) {
        console.error("Token decryption failed:", err);
        return res.status(400).json({ error: "Invalid token" });
    }

    if (!userData || !userData.Name) {
        console.error("Invalid user data from token");
        return res.status(400).json({ error: "Invalid user data" });
    }

    const employeeName = userData.Name;

    const query = `
SELECT
DATE(te.tasktimeemp) as Date,
lc.Name as Employee,
t.projectName as Project,
t.TaskName as Task,
te.Activity,
te.tasklog as Logs,
TIME_FORMAT(SEC_TO_TIME(te.timetocomplete_emp), '%H:%i:%s') AS Required,
TIME_FORMAT(SEC_TO_TIME(te.actualtimetocomplete_emp), '%H:%i:%s') AS Actual
FROM Taskemp te
JOIN Task t ON te.taskid = t.id
JOIN Logincrd lc ON te.AssignedTo_emp = lc.id
WHERE DATE(te.tasktimeemp) = CURDATE()
AND lc.Name = ?
ORDER BY Employee ASC, Date ASC;
`;

    db.query(query, [employeeName], (err, results) => {
        if (err) {
            console.error("Database error:", err);
            return res
                .status(500)
                .json({ error: "Database query failed", details: err });
        }
        res.json(results);
    });
};
// Pending Tasks
exports.getPendingTasks = (req, res) => {
    const token = req.headers.authorization; // Support both body and headers

    if (!token) {
        return res.status(400).json({ error: "Token is required" });
    }

    let userData;
    try {
        userData = decryptToken(token);
    } catch (err) {
        console.error("Token decryption failed:", err);
        return res.status(400).json({ error: "Invalid token" });
    }

    const employeeId = userData.id;

    const query = `
SELECT
t.id,
t.projectName,
t.TaskName,
t.Status,
DATE_FORMAT(te.tasktimeemp, '%d/%m/%Y') AS Assigned_Date, -- Date in dd/mm/yyyy format
TIME_FORMAT(SEC_TO_TIME(te.timetocomplete_emp), '%H:%i:%s') AS Required_Time,
TIME_FORMAT(SEC_TO_TIME(te.actualtimetocomplete_emp), '%H:%i:%s') AS Actual_Time
FROM Task t
JOIN Taskemp te ON t.id = te.taskid
WHERE te.AssignedTo_emp = ?
AND (te.actualtimetocomplete_emp = '' OR te.actualtimetocomplete_emp IS NULL)
AND (te.tasktimeemp < CURDATE() OR te.tasktimeemp >= CURDATE()) -- Include today & future
ORDER BY te.tasktimeemp DESC;
`;

    db.query(query, [employeeId], (err, results) => {
        if (err) {
            console.error("Database error:", err);
            return res
                .status(500)
                .json({ error: "Database query failed", details: err });
        }
        res.json(results);
    });
};
//Logs Download
const ExcelJS = require("exceljs");

exports.logsDownload = (req, res) => {
    const { fromDate, toDate, format } = req.query; // Changed from req.body to req.query

    if (!fromDate || !toDate) {
        return res
            .status(400)
            .json({ message: "From Date and To Date are required" });
    }
    // Optimized query with indexing on tasktimeemp
    const query = `
    SELECT 
      DATE(te.tasktimeemp) AS Date,
      lc.Name AS Employee,
      t.projectName AS Project,
      t.TaskName AS Task,
      te.Activity,
      te.tasklog AS Logs,
      ROUND((HOUR(SEC_TO_TIME(te.timetocomplete_emp)) + 
             MINUTE(SEC_TO_TIME(te.timetocomplete_emp)) / 60 + 
             SECOND(SEC_TO_TIME(te.timetocomplete_emp)) / 3600), 2) AS Required,
      ROUND((HOUR(SEC_TO_TIME(te.actualtimetocomplete_emp)) + 
             MINUTE(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 60 + 
             SECOND(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 3600), 2) AS Actual
    FROM Taskemp te
    JOIN Task t ON te.taskid = t.id
    JOIN Logincrd lc ON te.AssignedTo_emp = lc.id
    WHERE te.tasktimeemp >= CONCAT(?, ' 00:00:00') 
    AND te.tasktimeemp <= CONCAT(?, ' 23:59:59')
    ORDER BY Employee ASC, Date ASC;
  `;

    db.query(query, [fromDate, toDate], async (error, results) => {
        if (error) {
            console.error("Error fetching logs:", error);
            return res.status(500).json({ message: "Error fetching logs" });
        }

        if (results.length === 0) {
            return res
                .status(404)
                .json({ message: "No logs found for the selected date range" });
        }

        if (format === "excel") {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet("Logs");

            // Define columns and apply header styling
            worksheet.columns = Object.keys(results[0]).map((key) => ({
                header: key,
                key,
                width: 20, // Adjust column width as needed
            }));

            // Apply background color and text formatting to the header row
            worksheet.getRow(1).eachCell((cell) => {
                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: { argb: "FFD700" }, // Change this to any color (this is Gold)
                };
                cell.font = { bold: true, color: { argb: "000000" } }; // Black text
                cell.alignment = { horizontal: "center" };
                cell.border = {
                    top: { style: "thin" },
                    left: { style: "thin" },
                    bottom: { style: "thin" },
                    right: { style: "thin" },
                };
            });

            // Add rows
            results.forEach((row) => {
                worksheet.addRow({
                    ...row,
                    Required: parseFloat(row.Required),
                    Actual: parseFloat(row.Actual),
                });
            });

            res.setHeader(
                "Content-Type",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            );
            res.setHeader("Content-Disposition", "attachment; filename=logs.xlsx");

            return workbook.xlsx.write(res).then(() => res.end());
        }

        return res.status(200).json(results);
    });
};

exports.showAssignTask = (req, res) => {
    const { role, projectName, taskDate, id } = req.query;
    console.error("Missing required parameters:", {
        role,
        projectName,
        taskDate,
    }); // Validate required parameters
    if (!role || !projectName || !taskDate) {
        return res.status(400).json({ message: "Missing required parameters" });
    }

    let taskQuery;
    let queryParams = [projectName, taskDate];

    if (role === "Admin" || role === "Team Leader") {
        // Query for Admin or Team Leader
        taskQuery = `
SELECT
t.TaskName AS Task,
te.Activity,
te.tasklog AS Logs,
ROUND((HOUR(SEC_TO_TIME(te.timetocomplete_emp)) +
MINUTE(SEC_TO_TIME(te.timetocomplete_emp)) / 60 +
SECOND(SEC_TO_TIME(te.timetocomplete_emp)) / 3600), 2) AS Planned,
ROUND((HOUR(SEC_TO_TIME(te.actualtimetocomplete_emp)) +
MINUTE(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 60 +
SECOND(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 3600), 2) AS Actual,
te.AssignedTo_emp,
lc.Nickname
FROM Taskemp te
INNER JOIN Task t ON te.taskid = t.id
INNER JOIN Logincrd lc ON te.AssignedTo_emp = lc.id
WHERE t.projectName = ?
AND DATE(te.tasktimeemp) = ?`;
    } else if (role === "Employee") {
        // Validate ID for Employee role
        if (!id) {
            return res
                .status(400)
                .json({ message: "Employee ID is required for role Employee" });
        }

        // Adjust query and parameters for Employee role
        taskQuery = `
SELECT
t.TaskName AS Task,
te.Activity,
te.tasklog AS Logs,
ROUND((HOUR(SEC_TO_TIME(te.timetocomplete_emp)) +
MINUTE(SEC_TO_TIME(te.timetocomplete_emp)) / 60 +
SECOND(SEC_TO_TIME(te.timetocomplete_emp)) / 3600), 2) AS Planned,
ROUND((HOUR(SEC_TO_TIME(te.actualtimetocomplete_emp)) +
MINUTE(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 60 +
SECOND(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 3600), 2) AS Actual,
lc.Nickname
FROM Taskemp te
INNER JOIN Task t ON te.taskid = t.id
INNER JOIN Logincrd lc ON te.AssignedTo_emp = lc.id
WHERE t.projectName = ?
AND te.AssignedTo_emp = ?
AND DATE(te.tasktimeemp) = ?`;

        queryParams = [projectName, id, taskDate]; // Ensure correct parameter order
    } else {
        return res.status(400).json({ message: "Invalid role" });
    }

    // Execute query
    db.query(taskQuery, queryParams, (err, results) => {
        if (err) {
            console.error("Error executing task query:", err);
            return res
                .status(500)
                .json({ message: "Internal server error", error: err.message });
        }
        res.status(200).json({ message: "Success", data: results });
    });
};

exports.fetchAllProjectLogsPerEmployee = async (req, res) => {
    try {
        const { from_date, to_date, employeeName } = req.body;



        if (!from_date || !to_date) {
            return res.status(400).json({
                message:
                    "Missing required parameters: from_date and to_date are required",
            });
        }

        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(from_date) || !dateRegex.test(to_date)) {
            return res.status(400).json({
                message: "Invalid date format. Please use YYYY-MM-DD format",
            });
        }

        const fromDate = new Date(from_date);
        const toDate = new Date(to_date);
        const today = new Date();

        if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
            return res.status(400).json({ message: "Invalid date values provided" });
        }

        if (fromDate > toDate) {
            return res
                .status(400)
                .json({ message: "from_date cannot be after to_date" });
        }

        if (fromDate > today || toDate > today) {
            return res.status(400).json({ message: "Dates cannot be in the future" });
        }

        const query = `
SELECT DATE_FORMAT(te.tasktimeemp, '%Y-%m-%d') AS Date,
TRIM(lc.Name) AS Employee,
t.projectName AS Project,
t.TaskName AS Task,
te.Activity,
te.tasklog AS Logs,
ROUND((HOUR(SEC_TO_TIME(te.timetocomplete_emp))
+ MINUTE(SEC_TO_TIME(te.timetocomplete_emp)) / 60
+ SECOND(SEC_TO_TIME(te.timetocomplete_emp)) / 3600), 2) AS Required,
ROUND((HOUR(SEC_TO_TIME(te.actualtimetocomplete_emp))
+ MINUTE(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 60
+ SECOND(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 3600), 2) AS Actual
FROM Taskemp te
JOIN Task t ON te.taskid = t.id
JOIN Logincrd lc ON te.AssignedTo_emp = lc.id
WHERE DATE(te.tasktimeemp) BETWEEN ? AND ?
AND (? IS NULL OR TRIM(lc.Name) = ?)
ORDER BY Employee ASC, Project ASC, Date ASC;
`;

        db.query(
            query,
            [from_date, to_date, employeeName, employeeName],
            (error, results) => {
                if (error) {
                    console.error("Error fetching logs:", error);
                    return res
                        .status(500)
                        .json({ message: "Error fetching logs", error: error.message });
                }

                return res.status(200).json({
                    success: "success",
                    message: "Logs fetched successfully",
                    results,
                    length: results.length,
                });
            }
        );
    } catch (error) {
        console.error("Server Error in fetchAllProjectLogsPerEmployee:", error);
        return res.status(500).json({
            message: "Internal server error",
            error: error.message,
        });
    }
};