const express = require('express');

const router = express.Router();
const archiveController = require('../controllers/archiveController');
router.post('/archiveProjects', archiveController.archiveProjects);
router.get("/archiveProjects", archiveController.getArchivedProjects);
router.get("/archiveProjectEmployeeLastTask", archiveController.archiveProjectEmployeeLastTask);
module.exports = router;