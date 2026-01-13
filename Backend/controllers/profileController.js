const { Buffer } = require("buffer");
const db = require("../config/db");
const decryptToken = require("../middleware/decryptToken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");
const { resolveSoa } = require("dns");
const { error } = require("console");
const { type } = require("os");
require("dotenv").config();

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID); // Use your actual Google Client ID

exports.googlelogin = async (req, res) => {
  const { token } = req.query;

  if (!token) {
    return res.status(400).json({ error: "Token is required" });
  }

  try {
    // Verify token with Google
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID, // Ensure correct env variable
    });

    // Extract user info
    const payload = ticket.getPayload();
    const email = payload.email;

    if (!email) {
      return res.status(401).json({ error: "Invalid Google token" });
    }

    // Use callback-based MySQL query
    db.query("SELECT * FROM Logincrd WHERE Email = ?", [email], (err, rows) => {
      if (err) {
        console.error("Database query error:", err);
        return res.status(500).json({ error: "Database error" });
      }

      if (!rows) {
        return res.status(401).json({ error: "User not found" });
      }

      // Set secure httpOnly cookie
      res.cookie("username", email, {
        maxAge: 30 * 24 * 3600 * 1000,
        httpOnly: true,
        secure: true,
        sameSite: "Strict",
      });

      return res.json({ message: "Success", user: rows });
    });
  } catch (error) {
    console.error("Google login error:", error);
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

exports.register = (req, res) => {
  const { email, fname, lname, slectedval, passwd } = req.body;
  const password = Buffer.from(passwd).toString("base64"); // Encrypting password

  const selectQuery = "SELECT * FROM Logincrd WHERE Email=? OR Password=?";
  db.query(selectQuery, [email, password], (error, results) => {
    if (error) {
      res.status(500).json({ message: "Error occurred while executing query" });
      return;
    }

    if (results.length > 0) {
      res.status(400).json({ message: "User already exists" });
      return;
    }

    const insertQuery =
      "INSERT INTO Logincrd (Name, Nickname, Email, Password, Type, Location) VALUES (?, ?, ?, ?, ?, ?)";
    db.query(
      insertQuery,
      [fname, lname, email, password, "Employee", slectedval],
      (error, results) => {
        if (error) {
          res
            .status(500)
            .json({ message: "Error occurred while inserting data" });
          return;
        }

        res.status(200).json({ message: "Success" });
      }
    );
  });
};

exports.AES256CBClogin = async (req, res) => {
  const { token } = req.query;

  const secretKey = "741dec342a0cb6cd3a02a28f6bca3eef";

  const decryptAESToken = (encryptedToken, secretKey) => {
    const tokenParts = Buffer.from(encryptedToken, "base64")
      .toString("utf-8")
      .split("::");

    const encryptedData = tokenParts[0];
    const iv = Buffer.from(tokenParts[1], "base64");

    const keyBuffer = Buffer.from(secretKey, "utf-8");

    const decipher = crypto.createDecipheriv("aes-256-cbc", keyBuffer, iv);
    let decrypted = decipher.update(Buffer.from(encryptedData, "base64"));
    decrypted += decipher.final();

    return decrypted.toString("utf-8");
  };

  try {
    const decryptedToken = decryptAESToken(token, secretKey);

    const email = decryptedToken.split("|")[0];

    const selectlogin = `SELECT 
        Logincrd.id, 
        Logincrd.Name, 
        Logincrd.Nickname, 
        Logincrd.Email, 
        Logincrd.Password, 
        Logincrd.Type, 
        Logincrd.Location, 
        Logincrd.loginusinggmail, 
        Logincrd.disableemp, 
        Logincrd.projsorting, 
        Logincrd.projsorting2, 
        Logincrd.projsorting_pv, 
        GROUP_CONCAT(CONCAT(EmpAcess.AcessTo, ' : ', EmpAcess.acesstype) ORDER BY EmpAcess.id DESC SEPARATOR ', ') AS accessdetails 
    FROM 
        Logincrd 
    LEFT JOIN (
        SELECT Empid, AcessTo, acesstype, id 
        FROM EmpAcess 
        WHERE Empid = (
            SELECT id 
            FROM Logincrd 
            WHERE Email = ?
        )
        ORDER BY id DESC 
        LIMIT 3
    ) AS EmpAcess ON EmpAcess.Empid = Logincrd.id 
    WHERE 
        Logincrd.Email = ? 
    GROUP BY 
        Logincrd.id 
    ORDER BY 
        Logincrd.id DESC 
    LIMIT 1`;

    db.query(selectlogin, [email, email], (err, result) => {
      if (err) {
        console.error(err);
        res.status(500).send("Error");
        return;
      }

      if (result.length === 0) {
        return res.status(401).send("Error: User not found");
      }

      res.send({ message: "Success", result: result });
    });
  } catch (error) {
    console.error(error);
    res.status(401).send("Error: Invalid token or decryption failed");
  }
};

exports.register = (req, res) => {
  const { email, fname, lname, slectedval, passwd } = req.body;
  const password = Buffer.from(passwd).toString("base64"); // Encrypting password

  const selectQuery = "SELECT * FROM Logincrd WHERE Email=? OR Password=?";
  db.query(selectQuery, [email, password], (error, results) => {
    if (error) {
      res.status(500).json({ message: "Error occurred while executing query" });
      return;
    }

    if (results.length > 0) {
      res.status(400).json({ message: "User already exists" });
      return;
    }

    const insertQuery =
      "INSERT INTO Logincrd (Name, Nickname, Email, Password, Type, Location) VALUES (?, ?, ?, ?, ?, ?)";
    db.query(
      insertQuery,
      [fname, lname, email, password, "Employee", slectedval],
      (error, results) => {
        if (error) {
          res
            .status(500)
            .json({ message: "Error occurred while inserting data" });
          return;
        }

        res.status(200).json({ message: "Success" });
      }
    );
  });
};

// exports.getLogin = (req, res) => {
//   const { email, pass, rememberMe } = req.body;

//   const selectlogin = `SELECT * FROM Logincrd WHERE Email=? AND Password=?`;

//   db.query(selectlogin, [email, pass], (err, result) => {
//     if (err) {
//       console.error(err);
//       res.status(500).send('Error');
//       return;
//     }

//     if (result.length === 0) {
//       return res.status(401).send('Error: Invalid credentials');
//     }

//     if (rememberMe === 'true') {
//       res.cookie('username', email, { maxAge: 30 * 24 * 3600 * 1000, httpOnly: true });
//       res.cookie('password', pass, { maxAge: 30 * 24 * 3600 * 1000, httpOnly: true });
//     } else {
//       res.clearCookie('username');
//       res.clearCookie('password');
//     }
//     res.send({ message: 'Success', result: result });
//   });
// };

exports.getLogin = (req, res) => {
  const { email, pass, rememberMe } = req.body;

  const selectlogin = `
    SELECT 
      Logincrd.id, 
      Logincrd.Name, 
      Logincrd.Nickname, 
      Logincrd.Email, 
      Logincrd.Password, 
      Logincrd.Type, 
      Logincrd.Offices,
      Logincrd.Location, 
      Logincrd.loginusinggmail, 
      Logincrd.disableemp, 
      Logincrd.projsorting, 
      Logincrd.projsorting2, 
      Logincrd.projsorting_pv, 
      GROUP_CONCAT(CONCAT(EmpAcess.AcessTo, ' : ', EmpAcess.acesstype) ORDER BY EmpAcess.id DESC SEPARATOR ', ') AS accessdetails 
    FROM Logincrd 
    LEFT JOIN (
      SELECT Empid, AcessTo, acesstype, id 
      FROM EmpAcess 
      WHERE Empid = (
        SELECT id 
        FROM Logincrd 
        WHERE Email = ? AND Password = ?
      )
      ORDER BY id DESC 
      LIMIT 3
    ) AS EmpAcess ON EmpAcess.Empid = Logincrd.id 
    WHERE Logincrd.Email = ? AND Logincrd.Password = ? 
    GROUP BY Logincrd.id 
    ORDER BY Logincrd.id DESC 
    LIMIT 1
  `;

  const allRoles = "SELECT DISTINCT(Type) FROM Logincrd";

  db.query(selectlogin, [email, pass, email, pass], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).send("Error: Database query failed");
    }

    if (result.length === 0) {
      return res.status(401).send("Error: Invalid credentials");
    }

    // Check if the employee is disabled
    if (result[0].disableemp === 1) {
      return res.send({ message: "This account is disabled" });
    }

    // Handle "remember me" cookies
    if (rememberMe === "true") {
      res.cookie("username", email, {
        maxAge: 30 * 24 * 3600 * 1000,
        httpOnly: true,
      });
      res.cookie("password", pass, {
        maxAge: 30 * 24 * 3600 * 1000,
        httpOnly: true,
      });
    } else {
      res.clearCookie("username");
      res.clearCookie("password");
    }

    // ✅ Run the roles query correctly
    db.query(allRoles, (err, rolesResult) => {
      if (err) {
        console.error(err);
        return res.status(500).send("Error fetching roles");
      }

      return res.send({
        message: "Success",
        result: result,
        roles: rolesResult,
      });
    });
  });
};

exports.updateUser = (req, res) => {

  const { id, name, Email, Password, location, Offices } = req.body;

  const passwordBase64 = Buffer.from(Password).toString("base64");

  const checkQuery = `SELECT * FROM Logincrd WHERE id=?`;
  db.query(checkQuery, [id], (err, results) => {
    if (err) {
      console.error("Error executing query:", err);
      res.status(500).send("Error");
      return;
    }

    if (results.length > 0) {
      const user = results[0];

      if (
        user.Name === name &&
        user.Email === Email &&
        user.Password === passwordBase64 &&
        user.Location == location &&
        user.Offices === Offices
      ) {
        res.status(400).send("User already exists");
        return;
      }


      const updateQuery = `UPDATE Logincrd SET Name=?, Email=?, Password=?, Location=?, Offices = ? WHERE id=?`;
      db.query(
        updateQuery,
        [name, Email, passwordBase64, location, Offices, id],
        (err, result) => {
          if (err) {
            console.error("Error updating user:", err);
            res.status(500).send("Error");
            return;
          }

          res.status(200).send("Success");
        }
      );


    } else {
      res.status(404).send("User not found");
    }
  });
};

exports.getProfile = (req, res) => {
  const { U_id } = req.body;
  const query = "SELECT * FROM Logincrd WHERE id = ?";
  db.query(query, [U_id], (err, result) => {
    if (err) return res.status(500).send(err);
    if (result.length > 0) {
      const user = result[0];
      user.password = Buffer.from(user.Password, "base64").toString("utf8");
      if (!user.Location) user.Location = "Ratnagiri";
      res.json(user);
    } else {
      res.status(404).send("User not found");
    }
  });
};

exports.empDropdown = (req, res) => {
  const { token } = req.body;
  const userData = decryptToken(token);
  if (userData.Type !== 'Admin' && userData.Type !== 'Team Leader') {
    const query = `SELECT * FROM Logincrd WHERE id='${userData.id}' AND disableemp!='1' ORDER BY TL ASC`;
    db.query(query, (err, result) => {
      if (err) {
        console.error("Error executing query:", err);
        res.status(500).send("Internal Server Error");
      } else {
        res.json(result);
      }
    });
  } else {
    const query = `SELECT * FROM Logincrd WHERE disableemp != '1' ORDER BY TL ASC, (Nickname = TL) DESC, Nickname ASC`;
    db.query(query, (err, result) => {
      if (err) {
        console.error("Error executing query:", err);
        res.status(500).send("Internal Server Error");
      } else {
        res.json(result);
      }
    });
  }
};

//Employee Overview Employee Fetching
exports.allEmployeeOverview = (req, res) => {
  const { token } = req.body;
  const userData = decryptToken(token);
  if (userData.Type !== "Admin" && userData.Type !== "Team Leader") {
    const query = `SELECT * FROM Logincrd WHERE id='${userData.id}'`;
    db.query(query, (err, result) => {
      if (err) {
        console.error("Error executing query:", err);
        res.status(500).send("Internal Server Error");
      } else {
        res.json(result);
      }
    });
  } else {
    const query = `SELECT * FROM Logincrd ORDER BY Name ASC`;
    db.query(query, (err, result) => {
      if (err) {
        console.error("Error executing query:", err);
        res.status(500).send("Internal Server Error");
      } else {
        res.json(result);
      }
    });
  }
};

exports.addemployee = async (req, res) => {
  const {
    Name,
    fname,
    lname,
    Nickname,
    Email,
    Password,
    Type,
    Location,
    loginusinggmail,
    pagename,
    pagevalue,
  } = req.body;

  // Validate and sanitize input if needed (e.g., using a library like validator)

  // Create employee object
  const emp = {
    Name,
    fname,
    lname,
    Nickname,
    Email,
    Password, // The password should be Base64 encoded
    Type,
    Location,
    loginusinggmail,
  };

  // SQL query to insert employee data
  const sql = "INSERT INTO Logincrd SET ?";
  db.query(sql, emp, (err, result) => {
    if (err) {
      console.error("Error inserting employee:", err);
      return res.status(500).json({ message: "Internal server error" });
    }

    // Fetch the ID of the latest created employee
    const fetchLatestId = "SELECT id FROM Logincrd ORDER BY id DESC LIMIT 1";
    db.query(fetchLatestId, (err, result) => {
      if (err) {
        console.error("Error fetching latest employee ID:", err);
        return res.status(500).json({ message: "Internal server error" });
      }

      const latestId = result[0].id;

      // Create an array of promises for inserting access data
      const insertPromises = pagename.map((val, index) => {
        const acessval = pagevalue[index];
        const empAccess = {
          Empid: latestId,
          AcessTo: val,
          acesstype: acessval,
        };

        const insertEmpAccess = "INSERT INTO EmpAcess SET ?";
        return new Promise((resolve, reject) => {
          db.query(insertEmpAccess, empAccess, (err, result) => {
            if (err) {
              reject(err);
            } else {
              resolve(result);
            }
          });
        });
      });

      Promise.all(insertPromises)
        .then(() => {
          res
            .status(200)
            .json({ message: "Employee and access inserted successfully" });
        })

        .catch((err) => {
          console.error("Error inserting access data:", err);
          res.status(500).json({ message: "Internal server error" });
        });
    });
  });
};

exports.editEmpAccessData = (req, res) => {
  const empId = req.query.Empid;

  if (!empId) {
    return res.status(400).json({ error: "Empid query parameter is required" });
  }

  const query =
    "SELECT * FROM EmpAcess WHERE Empid = ? ORDER BY `id` DESC LIMIT 3";
  db.query(query, [empId], (err, results) => {
    if (err) {
      console.error("Error executing query:", err);
      return res.status(500).json({ error: "Database query failed" });
    }

    res.json(results);
  });
};

exports.updateemployee = (req, res) => {
  const {
    Email,
    Password,
    Type,
    selctloc,
    loginusinggmail,
    empid,
    Name,
    Nickname,
    pagename,
    pagevalue,
  } = req.body;
  const password = Buffer.from(Password).toString("base64");

  const updateQuery = `
    UPDATE Logincrd
    SET Name = ?, Email = ?, Password = ?, Type = ?, Location = ?, loginusinggmail = ?, Nickname = ?
    WHERE id = ?
  `;

  const updateValues = [
    Name,
    Email,
    password,
    Type,
    selctloc,
    loginusinggmail,
    Nickname,
    empid,
  ];

  db.query(updateQuery, updateValues, (err, result) => {
    if (err) {
      console.error("Error updating employee:", err);
      return res.status(500).json({ message: "Internal server error" });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const selectQuery = `
      SELECT id
      FROM Logincrd
      WHERE Email = ? AND Password = ? AND Name = ? AND Type = ? AND Location = ?
    `;

    const selectValues = [Email, password, Name, Type, selctloc];

    db.query(selectQuery, selectValues, (err, rows) => {
      if (err) {
        console.error("Error retrieving employee ID:", err);
        return res.status(500).json({ message: "Internal server error" });
      }

      if (rows.length === 0) {
        return res
          .status(404)
          .json({ message: "Employee not found after update" });
      }

      const tempid = rows[0].id;

      const insertPromises = pagename.map((val, index) => {
        const acessval = pagevalue[index];
        const insertQuery = `
          INSERT INTO EmpAcess (Empid, AcessTo, acesstype)
          VALUES (?, ?, ?)
        `;
        return new Promise((resolve, reject) => {
          db.query(insertQuery, [tempid, val, acessval], (err, result) => {
            if (err) {
              reject(err);
            } else {
              resolve(result);
            }
          });
        });
      });

      Promise.all(insertPromises)
        .then(() => {
          res.status(200).json({ message: "Success" });
        })
        .catch((err) => {
          console.error("Error inserting access data:", err);
          res.status(500).json({ message: "Internal server error" });
        });
    });
  });
};
//navbar
// exports.deleteEmployee = (req, res ) => {
//   const empid = req.body.empid;

//   const query1 = 'SELECT DISTINCT taskid FROM `Taskemp` WHERE AssignedTo_emp = ?';

//   db.query(query1, [empid], (err, result) => {
//     if (err) return res.status(500).send(err);

//     const taskIds = result.map(row => row.taskid);

//     const placeholders = taskIds.map(() => '?').join(',');

//     db.query('SELECT * FROM `Logincrd` WHERE `id` = ?', [empid], (error, results) => {
//       if (error) {
//         console.error('Error fetching employee: ' + error);
//         return res.status(500).json({ message: 'Error fetching employee' });
//       }

//       if (results.length === 0) {
//         return res.status(404).json({ message: 'Employee not found' });
//       }

//       db.beginTransaction(error => {
//         if (error) {
//           console.error('Error starting transaction: ' + error);
//           return res.status(500).json({ message: 'Error starting transaction' });
//         }

//         db.query('DELETE FROM `Logincrd` WHERE `id` = ?', [empid], error => {
//           if (error) {
//             return db.rollback(() => {
//               console.error('Error deleting employee: ' + error);
//               res.status(500).json({ message: 'Error deleting employee' });
//             });
//           }

//           // Only attempt to delete related tasks if there are task IDs
//           if (taskIds.length > 0) {
//             db.query(`DELETE FROM Taskemp WHERE taskid IN (${placeholders})`, taskIds, error => {
//               if (error) {
//                 console.error('Error deleting employee tasks: ' + error);
//               }

//               db.query(`DELETE FROM Task WHERE id IN (${placeholders})`, taskIds, error => {
//                 if (error) {
//                   console.error('Error deleting tasks: ' + error);
//                 }

//                 db.commit(error => {
//                   if (error) {
//                     return db.rollback(() => {
//                       console.error('Error committing transaction: ' + error);
//                       res.status(500).json({ message: 'Error committing transaction' });
//                     });
//                   }

//                   res.status(200).json({ message: 'Success' });
//                 });
//               });
//             });
//           } else {
//             // Commit the transaction if there are no tasks to delete
//             db.commit(error => {
//               if (error) {
//                 return db.rollback(() => {
//                   console.error('Error committing transaction: ' + error);
//                   res.status(500).json({ message: 'Error committing transaction' });
//                 });
//               }

//               res.status(200).json({ message: 'Success' });
//             });
//           }
//         });
//       });
//     });
//   });
// };

exports.deleteEmployee = (req, res) => {
  const empid = req.body.empid;

  const query1 =
    "SELECT DISTINCT taskid FROM `Taskemp` WHERE AssignedTo_emp = ?";

  db.query(query1, [empid], (err, result) => {
    if (err) {
      console.error("Error fetching tasks:", err);
      return res.status(500).send(err);
    }

    const taskIds = result.map((row) => row.taskid);

    db.query(
      "SELECT * FROM `Logincrd` WHERE `id` = ?",
      [empid],
      (error, results) => {
        if (error) {
          console.error("Error fetching employee: " + error);
          return res.status(500).json({ message: "Error fetching employee" });
        }

        if (results.length === 0) {
          return res.status(404).json({ message: "Employee not found" });
        }

        // Update employee's disableemp status to 1 (disable the employee)
        db.query(
          "UPDATE `Logincrd` SET `disableemp` = 1 WHERE `id` = ?",
          [empid],
          (error) => {
            if (error) {
              console.error("Error disabling employee:", error);
              return res
                .status(500)
                .json({ message: "Error disabling employee" });
            }

            // At this point, the employee has been successfully disabled
            res.status(200).json({ message: "Success, employee disabled" });
          }
        );
      }
    );
  });
};

exports.getAllEmployees = (req, res) => {
  try {
    const query = `
      SELECT id, TRIM(Name) AS Name
      FROM Logincrd 
      WHERE disableemp != 1 
        AND TRIM(Name) NOT IN ('Bhushan Shitut', 'Makarand Mhaiskar')
      ORDER BY TRIM(Name) ASC
    `;

    db.query(query, (error, results) => {
      if (error) {
        console.error("Error executing query:", error);
        return res.status(404).json({ message: "Employees not found" });
      }

      return res.status(200).json({
        success: true,
        message: "Employees fetched successfully (excluded some names)",
        results,
      });
    });
  } catch (error) {
    console.error("Internal error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// EnableEmployee
exports.enableEmployee = (req, res) => {
  const empid = req.body.empid;

  // First, fetch the employee record
  db.query(
    "SELECT * FROM `Logincrd` WHERE `id` = ?",
    [empid],
    (error, results) => {
      if (error) {
        console.error("Error fetching employee: " + error);
        return res.status(500).json({ message: "Error fetching employee" });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "Employee not found" });
      }

      if (results[0].disableemp === 0) {
        return res.status(400).json({ message: "Employee is already enabled" });
      }

      // If employee exists and is disabled, update the `disableemp` field to 0
      db.query(
        "UPDATE `Logincrd` SET `disableemp` = 0 WHERE `id` = ?",
        [empid],
        (error, updateResults) => {
          if (error) {
            console.error("Error enabling employee: " + error);
            return res.status(500).json({ message: "Error enabling employee" });
          }

          // If the update was successful, send a success response
          res.status(200).json({ message: "Success, employee enabled" });
        }
      );
    }
  );
};

// exports.getLogsData = async (req, res) => {
//   try {
//     const { from_date, to_date, employeeName, projectName } = req.query;
//     console.table({ from_date, to_date, employeeName, projectName });

//     if (!from_date || !to_date || !employeeName || !projectName) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid parameters",
//       });
//     }

//     const query = `
//   SELECT DATE_FORMAT(te.tasktimeemp, '%Y-%m-%d') AS Date,
//          TRIM(lc.Name) AS Employee,
//          t.projectName AS Project,
//          t.TaskName AS Task,
//          te.Activity,
//          te.tasklog AS Logs,
//          ROUND((HOUR(SEC_TO_TIME(te.timetocomplete_emp))
//          + MINUTE(SEC_TO_TIME(te.timetocomplete_emp)) / 60
//          + SECOND(SEC_TO_TIME(te.timetocomplete_emp)) / 3600), 2) AS Required,
//          ROUND((HOUR(SEC_TO_TIME(te.actualtimetocomplete_emp))
//          + MINUTE(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 60
//          + SECOND(SEC_TO_TIME(te.actualtimetocomplete_emp)) / 3600), 2) AS Actual
//   FROM Taskemp te
//   JOIN Task t ON te.taskid = t.id
//   JOIN Logincrd lc ON te.AssignedTo_emp = lc.id
//   WHERE DATE(te.tasktimeemp) BETWEEN ? AND ?
//     AND (? IS NULL OR TRIM(lc.Name) = ?)
//     AND (? IS NULL OR t.projectName = ?)
//   ORDER BY Employee ASC, Date ASC
// `;

//     const params = [
//       from_date,
//       to_date,
//       employeeName.trim() || null,
//       employeeName.trim() || null,
//       projectName.trim() || null,
//       projectName.trim() || null,
//     ];

//     db.query(query, params, (err, results) => {
//       if (err) {
//         console.error("Database error:", err);
//         return res
//           .status(500)
//           .json({ success: false, message: "Internal Server Error" });
//       }

//       return res.status(200).json({
//         success: true,
//         message: "Logs fetched successfully",
//         count: results.length,
//         data: results,
//       });
//     });
//   } catch (error) {
//     console.error("Server error:", error);
//     return res
//       .status(500)
//       .json({ success: false, message: "Internal Server Error" });
//   }
// };

exports.getLogsData = async (req, res) => {
  try {
    const { from_date, to_date, employeeName, projectName } = req.query;

    if (!from_date || !to_date || !employeeName || !projectName) {
      return res.status(400).json({
        success: false,
        message: "Invalid parameters",
      });
    }

    // Build dynamic query based on conditions
    let query = `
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
    `;

    const params = [from_date, to_date];

    // Handle employeeName condition
    if (employeeName.trim().toUpperCase() !== "ALL") {
      query += ` AND TRIM(lc.Name) = ?`;
      params.push(employeeName.trim());
    }

    // Handle projectName condition
    if (projectName.trim().toUpperCase() !== "ALL") {
      query += ` AND t.projectName = ?`;
      params.push(projectName.trim());
    }

    query += ` ORDER BY Employee ASC, Date ASC`;

    db.query(query, params, (err, results) => {
      if (err) {
        console.error("Database error:", err);
        return res
          .status(500)
          .json({ success: false, message: "Internal Server Error" });
      }

      return res.status(200).json({
        success: true,
        message: "Logs fetched successfully",
        count: results.length,
        data: results,
      });
    });
  } catch (error) {
    console.error("Server error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};


exports.addLocation = async (req, res) => {
  try {

    const { locationName } = req.body;

    const query = 'INSERT INTO offices VALUES ()'

    if (!locationName) {
      return res.status(404).json({
        success: "fail",
        message: "Invalid parameters"
      })
    }


  } catch (error) {
    return res.status(500).json({
      success: false, message: "Internal Server Error"
    })
  }
}


exports.profileEmployees = async (req, res) => {
  try {

    const profileEmployeesQuery = `
    SELECT 
        *
    FROM logincrd 
    WHERE is_active_employee = 1 ORDER BY Name ASC;
    `

    db.query(profileEmployeesQuery, (error, results) => {

      if (error) {
        return res.status(404).json({
          success: "fail",
          message: "Resource not found"
        })
      }

      return res.status(200).json({
        success: "success",
        message: "Successfully fetch the employees profile",
        results
      })

    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    })
  }
}


exports.profileLocationOffices = async (request, response) => {
  try {

    const selectOfficeQuery = `
    SELECT * FROM offices
    `

    db.query(selectOfficeQuery, (error, results) => {
      if (error) {
        return res.status(404).json({
          success: "fail",
          message: "Failed to fetch offices"
        })
      }

      return response.status(200).json({
        success: "success",
        message: "Successfully fetched the offices",
        results
      })

    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    })
  }
}

exports.createOfficeAndRole = (request, response) => {
  try {
    const { location, office, role } = request.body;


    const hasRole =
      typeof role === "string" && role.trim() !== "";
    const hasOffice =
      typeof office === "string" && office.trim() !== "";
    const hasLocation =
      typeof location === "string" && location.trim() !== "";



    // ❌ Invalid combinations
    if (
      (!hasRole && !hasOffice && !hasLocation) || // nothing provided
      (hasOffice && !hasLocation) ||               // office without location
      (!hasOffice && hasLocation)                  // location without office
    ) {

      return response.status(400).json({
        success: "fail",
        message: "Invalid input. Empty values are not allowed."
      });
    }

    // ✅ CASE 1: ONLY ROLE
    if (hasRole && !hasOffice && !hasLocation) {
      const createRoleQuery =
        "INSERT INTO roles (name) VALUES (?)";

      return db.query(
        createRoleQuery,
        [role.trim()],
        (error) => {
          if (error) {
            if (error.code === "ER_DUP_ENTRY") {
              return response.status(409).json({
                success: "fail",
                error: `Role ${role} already present`
              });
            }

            return response.status(500).json({
              success: "fail",
              message: "Database error"
            });
          }

          return response.status(200).json({
            success: "success",
            message: "Role created successfully"
          });
        }
      );
    }

    // ✅ CASE 2: OFFICE + LOCATION (NO ROLE)
    if (!hasRole && hasOffice && hasLocation) {
      const createOfficeQuery = `
        INSERT INTO offices (name, nickname)
        VALUES (?, ?)
      `;

      return db.query(
        createOfficeQuery,
        [location.trim(), office.trim()],
        (error) => {
          if (error) {
            if (error.code === "ER_DUP_ENTRY") {
              return response.status(409).json({
                success: "fail",
                error: `Office ${office} and location ${location} already present`
              });
            }

            return response.status(500).json({
              success: "fail",
              message: "Database error"
            });
          }

          return response.status(200).json({
            success: "success",
            message: "Office created successfully"
          });
        }
      );
    }

    // ✅ CASE 3: ROLE + OFFICE + LOCATION
    const createOfficeQuery = `
      INSERT INTO offices (name, nickname)
      VALUES (?, ?)
    `;

    db.query(
      createOfficeQuery,
      [location.trim(), office.trim()],
      (error) => {
        if (error) {
          if (error.code === "ER_DUP_ENTRY") {
            return response.status(409).json({
              success: "fail",
              error: ` Office ${office} and location ${location} already present`
            });
          }

          return response.status(500).json({
            success: "fail",
            message: "Database error"
          });
        }

        const createRoleQuery =
          "INSERT INTO roles (name) VALUES (?)";

        db.query(
          createRoleQuery,
          [role.trim()],
          (error) => {
            if (error) {
              if (error.code === "ER_DUP_ENTRY") {
                return response.status(409).json({
                  success: "fail",
                  error: `Role ${role} already present`
                });
              }

              return response.status(500).json({
                success: "fail",
                message: "Database error"
              });
            }

            return response.status(200).json({
              success: "success",
              message: "Office and role created successfully"
            });
          }
        );
      }
    );

  } catch (error) {
    console.error("Error is", error);
    return response.status(500).json({
      success: "fail",
      message: "Internal Server Error"
    });
  }
};

exports.getAllOffices = (req, res) => {
  try {
    const nameQuery = `SELECT DISTINCT name FROM offices`;
    const nicknameQuery = `SELECT DISTINCT nickname FROM offices`;

    db.query(nameQuery, (err, nameResults) => {
      if (err) {
        return res.status(400).json({
          success: "fail",
          error: "Failed to fetch office names",
        });
      }

      db.query(nicknameQuery, (err, nicknameResults) => {
        if (err) {
          return res.status(400).json({
            success: "fail",
            error: "Failed to fetch nicknames",
          });
        }

        return res.status(200).json({
          success: "success",
          data: {
            names: nameResults,
            nicknames: nicknameResults,
          },
        });
      });
    });
  } catch (error) {
    return res.status(500).json({
      success: "fail",
      error: "Internal Server Error",
    });
  }
};

exports.getAllRoles = (request, response) => {
  try {
    const rolesQuery = `SELECT * FROM roles`;
    
    db.query(rolesQuery, (error, results) => {
      if (error) {
        console.error("Error getting roles");
        return response.status(400).json({
          success: "fail",
          error: "Failed to fetch roles"
        });

      }
      
      return response.status(200).json({
        success: "success",
        data: results
      });
    });
  } catch (error) {
    console.error("Error:", error);
    return response.status(500).json({
      success: "fail",
      error: "Internal Server Error"
    });
  }
};