const express = require("express");
const router = express.Router();
const taskController = require("../controllers/taskController");
const archiveController = require("../controllers/archiveController");


router.post('/createTask', taskController.createTask);
router.post('/taskOverview', taskController.taskOverview);
router.post('/employeeOverview', taskController.taskOverview1);

router.post('/aggViewPATimes', taskController.aggViewPATimes);
router.post('/indViewPATimes', taskController.indViewPATimes);
router.post('/taskInfoDialog', taskController.taskInfoDialog);
router.post('/completeTask', taskController.completeTask);
router.post('/EmpOverviewtaskDtlsAggView', taskController.EmpOverviewtaskDtlsAggView);
router.post('/emptaskDtlsAggTimes', taskController.emptaskDtlsAggTimes);
router.get('/empAggtasktimes', taskController.empAggtasktimes);
router.get('/empOverviewTaskDtlsIndAggView', taskController.empOverviewTaskDtlsIndAggView);
router.get('/empOverviewIndAggPATimes', taskController.empOverviewIndAggPATimes);
router.get('/task', taskController.task);
router.post('/assignTask', taskController.assignTask);
router.post('/employeeLogs', taskController.employeeLogs);
router.get('/empOverviewTaskDtlsIndIndView', taskController.empOverviewTaskDtlsIndIndView);
router.get('/empOverviewIndIndPATimes', taskController.empOverviewIndIndPATimes);
router.post('/deleteTask', taskController.deleteTask);
router.post('/saveEditTask', taskController.saveEditTask);
router.get('/projectOverviewIndAggPATimes', taskController.projectOverviewIndAggPATimes);
router.post('/deleteAssignTask', taskController.deleteAssignTask);
router.get('/getTodaysTasks', taskController.getTodaysTasks);
router.get('/getPendingTasks', taskController.getPendingTasks);
router.get('/logsDownload', taskController.logsDownload);
router.get('/showAssignTask', taskController.showAssignTask);
router.post("/employee_overview/fetchAllProjectLogsPerEmployee", taskController.fetchAllProjectLogsPerEmployee);
router.post("/downloadLogsFromDate", taskController.downloadLogsFromDate);

router.post('/archiveProjects', archiveController.archiveProjects);
router.get("/archiveProjects", archiveController.getArchivedProjects);
router.get("/archiveProjectEmployeeLastTask", archiveController.archiveProjectEmployeeLastTask);



//drag n drop

router.post("/drag-and-drop", taskController.dragAndDropTask);

module.exports = router;
