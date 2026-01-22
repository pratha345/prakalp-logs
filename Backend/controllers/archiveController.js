const db = require('../config/db');

exports.archiveProjects = (req, res) => {
  const { salesOrderNumber } = req.body;
  const { archive } = req.query;

  if (!salesOrderNumber || typeof salesOrderNumber !== "string") {
    return res.status(400).json({ message: "salesOrderNumber must be a string" });
  }

  if (!["true", "false"].includes(archive)) {
    return res.status(400).json({ message: "Invalid archive flag" });
  }

  const isArchive = archive === "true";

  db.getConnection((err, conn) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "DB connection failed" });
    }

    conn.beginTransaction((err) => {
      if (err) {
        conn.release();
        return res.status(500).json({ message: "Transaction start failed" });
      }

      const queries = isArchive
        ? [
          `INSERT INTO taskemp_archive
             SELECT te.* FROM taskemp te
             JOIN task t ON te.taskid = t.id
             JOIN projects p ON t.projectName = p.ProjectName
             WHERE p.sales_order = ?`,

          `INSERT INTO task_archive
             SELECT t.* FROM task t
             JOIN projects p ON t.projectName = p.ProjectName
             WHERE p.sales_order = ?`,

          `INSERT INTO projects_archive
             SELECT * FROM projects
             WHERE sales_order = ?`,

          `DELETE te FROM taskemp te
             JOIN task t ON te.taskid = t.id
             JOIN projects p ON t.projectName = p.ProjectName
             WHERE p.sales_order = ?`,

          `DELETE t FROM task t
             JOIN projects p ON t.projectName = p.ProjectName
             WHERE p.sales_order = ?`,

          `DELETE FROM projects
             WHERE sales_order = ?`,
        ]
        : [
          `INSERT INTO projects
             SELECT * FROM projects_archive
             WHERE sales_order = ?`,

          `INSERT INTO task
             SELECT t.* FROM task_archive t
             JOIN projects_archive p ON t.projectName = p.ProjectName
             WHERE p.sales_order = ?`,

          `INSERT INTO taskemp
             SELECT te.* FROM taskemp_archive te
             JOIN task_archive t ON te.taskid = t.id
             JOIN projects_archive p ON t.projectName = p.ProjectName
             WHERE p.sales_order = ?`,

          `DELETE FROM taskemp_archive
             WHERE taskid IN (
               SELECT t.id FROM task_archive t
               JOIN projects_archive p ON t.projectName = p.ProjectName
               WHERE p.sales_order = ?
             )`,

          `DELETE FROM task_archive
             WHERE projectName IN (
               SELECT ProjectName FROM projects_archive
               WHERE sales_order = ?
             )`,

          `DELETE FROM projects_archive
             WHERE sales_order = ?`,
        ];

      runSequential(queries, salesOrderNumber, () => {
        conn.commit((err) => {
          if (err) return rollback(err);

          conn.release();
          res.status(200).json({
            message: isArchive ? "Archived successfully" : "Restored successfully",
            salesOrderNumber,
          });
        });
      });

      function runSequential(queue, value, done) {
        if (!queue.length) return done();

        const sql = queue.shift();
        conn.query(sql, [value], (err) => {
          if (err) return rollback(err);
          runSequential(queue, value, done);
        });
      }

      function rollback(error) {
        conn.rollback(() => {
          conn.release();
          console.error(error);
          res.status(500).json({ message: "Operation failed" });
        });
      }
    });
  });
};



exports.getArchivedProjects = (req, res) => {
  const selectQuery = "SELECT sales_order, ProjectName FROM projects_archive";

  db.query(selectQuery, (error, results) => {
    if (error) {
      console.error(error);
      return res.status(500).json({
        success: "fail",
        error: "Database error",
      });
    }

    return res.status(200).json({
      success: "success",
      results, // returns empty array if no records
    });
  });
};



exports.archiveProjectEmployeeLastTask = (req, res) => {
  try {
    const { salesOrderNumber, projectName } = req.query;

    console.log("Sales order number", salesOrderNumber);
    console.log("projectName", projectName);

    if (!salesOrderNumber) {
      return res.status(400).json({
        success: false,
        message: "salesOrderNumber is required",
      });
    }

    const query = `
        SELECT te.created_at
        FROM projects_archive p
          JOIN task_archive t ON t.projectName = p.ProjectName
        JOIN taskemp_archive te
        WHERE p.sales_order = ?
          AND p.ProjectName = ?
        ORDER BY te.created_at DESC
        LIMIT 1;
    `;

    db.query(query, [salesOrderNumber, projectName], (error, results) => {
      if (error) {
        console.error(error);
        return res.status(500).json({
          success: false,
          message: "Database error",
        });
      }

      const lastCreatedAt = results[0]?.created_at;

      if (!lastCreatedAt) {
        return res.status(404).json({
          success: true,
          last_created_at: null,
          message: "No task activity found",
        });
      }

      return res.status(200).json({
        success: true,
        results: {
          salesOrderNumber,
        last_created_at: lastCreatedAt,
        projectName
        }
      });
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
